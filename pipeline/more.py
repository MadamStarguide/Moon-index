"""Seven more kinds of data for the page. Steps:

light      Average sunlight and permanent shadow within 15 degrees of each pole, 480 m (LOLA team, MIT)
rocks      Share of the ground covered by boulders, and how warm the soil stays at night against other ground at the same latitude (LRO Diviner, NASA PDS)
geology    Unified Geologic Map of the Moon, 1:5,000,000 (USGS, 2020)
gravity    Gravity disturbance at 1,738 km (GRAIL, model GRGM1200A to degree 660, NASA PDS)
crust      Crust thickness, the lowest and highest of four models (Wieczorek et al. 2013, Zenodo 997347)
quakes     Deep and shallow moonquakes from the Apollo seismometers (NASA PDS event catalog)
radar      How evenly the ground scatters radar: circular polarization ratio (LRO Mini-RF, NASA PDS)
radiation  Cosmic-ray dose in lunar orbit since 2009 (LRO CRaTER, Zenodo 22883077) and solar storms (Chandrayaan-2 CLASS, Zenodo 20751435)
india      Magnesium and aluminum against silicon (Chandrayaan-2 CLASS, Zenodo 25574239), and L-band radar around Cabeus crater (DFSAR, Zenodo 15737532)

Global grids are simple cylindrical, 180 W and 90 N first. Polar grids are polar stereographic, with 0 degrees east down in the north and up in the south.
Downloads go to raw/more. Bytes start at 1, and 0 is a gap, except in light.png, where 0 is permanent shadow.
"""
import datetime, io, json, re, sys, time, urllib.request, warnings, zipfile
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "raw/more", ROOT / "site/data"
WUSTL, ZEN = "https://pds-geosciences.wustl.edu/", "https://zenodo.org/api/records/"
warnings.simplefilter("ignore")


def get(url, name=None, tries=4):
    f = RAW / (name or url.split("/")[-1])
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True); part = f.with_suffix(f.suffix + ".part")
        for t in range(tries):
            try: urllib.request.urlretrieve(url, part); part.rename(f); break
            except OSError:
                if t == tries - 1: raise
                time.sleep(3 * 2 ** t)
    return f


def save8(name, a): Image.fromarray(np.clip(np.rint(a), 0, 255).astype(np.uint8)).save(OUT / name, compress_level=9)


def cells(a, h, w, least=0.):
    """Mean over blocks, ignoring gaps. A block with less than the given share of readings is a gap."""
    k, l = a.shape[0] // h, a.shape[1] // w; b = a[:h * k, :w * l].reshape(h, k, w, l); ok = np.isfinite(b); n = ok.sum((1, 3))
    return np.where(n > least * k * l, np.where(ok, b, 0).sum((1, 3)) / np.maximum(n, 1), np.nan)


def spread(a): return [round(float(x), 3) for x in np.nanpercentile(a, (0, 1, 50, 99, 100))]


def light():
    both, info = [], {}
    for p in "NS":
        r = lambda k: np.fromfile(get(f"https://imbrium.mit.edu/EXTRAS/ILLUMINATION/IMG/{k}_65{p}_240M_201608.IMG"), "<i2").reshape(6420, 6420)[1290:5130, 1290:5130]  # 921.6 km square around the pole
        sun = cells(r("AVGVISIB") * .00004 * 100., 1920, 1920); dark = cells((r("LPSR") > 0).astype("f4"), 1920, 1920) >= .5
        both.append(np.where(dark, 0, 1 + sun * 2)); y, x = np.mgrid[-959.5:960, -959.5:960] * .48; rho = np.hypot(x, y); area = 1 / (1 + (rho / 2 / 1737.4) ** 2) ** 2 * .48 ** 2  # square kilometers on the ground
        c = rho < 2 * 1737.4 * np.tan(np.radians(5)); info[p] = dict(dark_km2_within_10deg=round(float((dark * area)[c].sum())), best=round(float(sun.max()), 1), median=round(float(np.median(sun[c])), 1))
    save8("light.png", np.hstack(both)); return info


def rocks():
    B = WUSTL + "lro/urn-nasa-pds-lro_diviner_derived1/data_derived_gdr_l3/cylindrical/img/dgdr_{}_avg_cyl_032_img.img"
    def read(k, s):
        a = np.fromfile(get(B.format(k)), "<i2").reshape(3840, 11520).astype("f4"); a[a == -32768] = np.nan; full = np.full((5760, 11520), np.nan, "f4"); full[960:4800] = np.roll(a * s, 5760, 1); return full
    r = cells(read("ra", .1), 1440, 2880, .03); save8("rocks.png", np.where(np.isfinite(r), 1 + np.sqrt(np.clip(np.nan_to_num(r), 0, 25)) * 50, 0))  # percent = ((byte - 1) / 50) squared
    s = cells(read("st", .02), 360, 720, .2); mid = np.array([np.nanmedian(s[max(0, i - 2):i + 3]) if np.isfinite(s[i]).any() else np.nan for i in range(360)]); s -= mid[:, None]  # the archive's average is for all latitudes together, and nights are colder away from the equator, so compare with ground at the same latitude
    save8("soil.png", np.where(np.isfinite(s), 128 + np.nan_to_num(s) * 8, 0).clip(np.isfinite(s) * 1, 255))  # kelvin against the same latitude = (byte - 128) / 8
    area = np.cos(np.radians(np.arange(89.75, -90, -.5)))[:, None] * np.isfinite(s); o = np.argsort(np.where(np.isfinite(s), s, 1e9).ravel()); w = np.cumsum(area.ravel()[o]); w /= w[-1]; at = lambda q: round(float(s.ravel()[o][np.searchsorted(w, q)]), 1)
    ar = np.cos(np.radians(np.arange(90 - .0625, -90, -.125)))[:, None] * np.isfinite(r); o2 = np.argsort(np.where(np.isfinite(r), r, 1e9).ravel()); w2 = np.cumsum(ar.ravel()[o2]); w2 /= w2[-1]; ar_ = lambda q: round(float(r.ravel()[o2][np.searchsorted(w2, q)]), 2)
    return dict(boulders_percent={q: ar_(q) for q in (.05, .2, .5, .8, .95, .99)}, soil_kelvin={q: at(q) for q in (.05, .2, .5, .8, .95)})


KIND = {  # our own groups of the map's 49 units, by what made the ground
    1: "Em Im1 Im2 Imd Id EIp", 2: "Cc Ccc Csc Ec Ecc Esc", 3: "Ic Ic1 Ic2 Icc Icf Isc Iic", 4: "Nc pNc", 5: "Ip INp Np",
    6: "Iia Iiap Iif Iohi Ioho Iohs Iom Iork Iorm Ib Ibm Ig Nb Nbl Nbm Nbsc Nnj pNb pNbm", 7: "Nt Ntp pNt INt It Itd"}


def geology():
    import shapefile
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    z = zipfile.ZipFile(get("https://asc-astropedia.s3.us-west-2.amazonaws.com/Moon/Geology/Unified_Geologic_Map_of_the_Moon_GIS_v2.zip")); part = lambda e: io.BytesIO(z.read(f"Unified_Geologic_Map_of_the_Moon_GIS/Lunar_GIS/Shapefiles/GeoUnits.{e}"))
    s = shapefile.Reader(shp=part("shp"), shx=part("shx"), dbf=part("dbf")); rec = [r[:3] for r in s.iterRecords()]; code = sorted({r[0] for r in rec}); kind = {u: k for k, v in KIND.items() for u in v.split()}; assert set(code) == set(kind), set(code) ^ set(kind)
    named = {r[0]: [r[0], r[1], re.sub(" Unit$", "", r[2]), kind[r[0]]] for r in rec}; step = 1737400 * np.pi / 180 / 8
    a = rasterize(((g.__geo_interface__, code.index(r[0]) + 1) for g, r in zip(s.iterShapes(), rec)), (1440, 2880), 0, transform=from_origin(-1440 * step, 720 * step, step, step), dtype="u1")
    save8("geology.png", a); (OUT / "geology.json").write_text(json.dumps([named[c] for c in code], separators=(",", ":"))); w = np.cos(np.radians(np.arange(90 - .0625, -90, -.125)))[:, None] * np.ones(2880); k = np.array([0] + [kind[c] for c in code])[a]
    return dict(units=len(code), gap=round(float((a == 0).mean()), 5), share={i: round(float(w[k == i].sum() / w.sum() * 100), 1) for i in range(1, 8)})


def gravity():
    import rasterio
    with rasterio.open(get(WUSTL + "grail/grail-l-lgrs-5-rdr-v1/grail_1001/extras/geotiff/gggrx_1200a_dist_l660.tif")) as d: a = d.read(1)
    g = cells(a, 360, 720); save8("gravity.png", 1 + (g + 1270) / 10); return dict(mgal=spread(g))  # milligals = (byte - 1) * 10 - 1270


def crust():
    z = zipfile.ZipFile(get(ZEN + "997347/files/GRAILCrustalThicknessArchive.zip/content", "crust.zip")); m = []
    for k in "1234":
        a = np.array(z.read(f"GRAILCrustalThicknessArchive/Data/Model{k}_thick.dat").split(), "f4"); n = round(((8 * a.size + 1) ** .5 - 1) / 4 - .5); h, w = next((h, 2 * h - 1) for h in (n, n + 1, n - 1) if h * (2 * h - 1) == a.size)
        a = a.reshape(h, w); lat, lon = np.arange(89.75, -90, -.5), np.arange(-179.75, 180, .5) % 360; m.append(a[np.rint((90 - lat) / 180 * (h - 1)).astype(int)][:, np.rint(lon / 360 * (w - 1)).astype(int)])
    save8("crust.png", 1 + np.clip(np.vstack([np.min(m, 0), np.max(m, 0)]), 0, 84) * 3); w = np.cos(np.radians(np.arange(89.75, -90, -.5)))[:, None]; return dict(shape=[h, 2 * h - 1], means=[round(float((x * w).sum() / w.sum() / 720), 1) for x in m], low=spread(np.min(m, 0)), high=spread(np.max(m, 0)))


def quakes():
    B = WUSTL + "Lunar/urn-nasa-pds-apollo_seismic_event_catalog/data/"; rows = lambda n: [l.split(",") for l in get(B + n).read_text(encoding="utf-8-sig").splitlines()[1:] if l.strip()]; num = lambda x: float(x) if re.match(r"^-?[\d.]+$", x.strip()) else None
    deep = [[f"A{r[0].strip()}", num(r[2]), num(r[4]), num(r[6]), num(r[3]), num(r[5]), r[8].strip() == "Y"] for r in rows("nakamura_2005_dm_locations.csv")]
    shallow = [[(datetime.date(int(r[0]), 1, 1) + datetime.timedelta(int(r[1]) - 1)).isoformat(), num(r[5]), num(r[6]), num(r[7]), (r[8].strip() if len(r) > 8 else "")] for r in rows("nakamura_1979_sm_locations.csv")]
    (OUT / "quakes.json").write_text(json.dumps(dict(deep=[r for r in deep if None not in r[1:3]], shallow=[r for r in shallow if None not in r[1:3]]), separators=(",", ":"))); return dict(deep=len(deep), no_place=sum(None in r[1:3] for r in deep), assumed=sum(r[6] for r in deep), far_side=sum(r[2] is not None and abs(r[2]) > 90 for r in deep), shallow=len(shallow), biggest=max(r[3] for r in shallow if r[3]))


def radar():
    a = np.fromfile(get(WUSTL + "lro/lro-l-mrflro-5-global-mosaic-v1/lromrf_1001/data/32ppd/global_cpr_32ppd_simp_0c.img"), "<f4").reshape(5760, 11520); a = np.where((a > 0) & (a < 5), a, np.nan)
    g = cells(a, 720, 1440, .1); save8("radar.png", np.where(np.isfinite(g), 1 + np.clip(np.nan_to_num(g), 0, 2) * 125, 0)); return dict(ratio=spread(g), covered=round(float(np.isfinite(g).mean()), 3))  # ratio = (byte - 1) / 125


def radiation():
    import openpyxl
    t = [l.split(",") for l in get(ZEN + "22883077/files/CRaTER_GCR_LET_spectra.txt/content", "crater_let.txt").read_text().strip().splitlines()]; a = np.array([[float(x) for x in r] for r in t[1:]]); let = a[:, 0]
    # dose goes as the sum of energy times count over the spectrum; one factor turns it into cGy per year, set from the first bar of figure 4 in the data's own notes (13.87)
    d = np.trapezoid(a[:, 1:] * let[:, None], let, axis=0); d = d / d[0] * 13.87; day = lambda s: int(s[:4]) + (int(s[4:]) - 1) / 365.25
    w = openpyxl.load_workbook(get(ZEN + "20751435/files/SEP_CLASS_Catalogue.xlsx/content", "sep.xlsx"), data_only=True).active; ev = [(r[2], (r[10] or "").strip().upper()) for r in w.iter_rows(min_row=2, values_only=True) if r[0]]
    out = dict(orbit=[[round(day(h.split("-")[0]), 2), round(day(h.split("-")[1]), 2), round(float(x), 2)] for h, x in zip(t[0][1:], d)], storms=[str(e)[:10] for e, c in ev if c == "HIGH"]); (OUT / "radiation.json").write_text(json.dumps(out, separators=(",", ":")))
    return dict(dose=[r[2] for r in out["orbit"]], events=len(ev), chance={c: sum(c == k for _, k in ev) for c in {c for _, c in ev}}, first=out["storms"][:1], last=out["storms"][-1:])


def india():
    import rasterio
    from rasterio.enums import Resampling
    z = zipfile.ZipFile(get(ZEN + "25574239/files/GeeteshPaidi/SomaDhatuNirupana-v2.2.0.zip/content", "class2.zip")); n = np.load(io.BytesIO(z.read(next(x for x in z.namelist() if x.endswith("products/maps/maps_2deg.npz")))), allow_pickle=False)
    np.save(RAW / "class2.npy", np.stack([np.where(n[k + "_n"] >= 5, n[k + "_mean"], np.nan)[::-1] for k in ("Mg", "Al")])); f = RAW / "dfsar/Cabeus_DFSAR_data"; get(ZEN + "15737532/files/Cabeus_DFSAR_data.7z/content", "dfsar.7z")
    if not f.exists(): import py7zr; py7zr.SevenZipFile(RAW / "dfsar.7z").extractall(RAW / "dfsar")
    r = {}
    for k in ("SC", "OC"):
        with rasterio.open(f / f"{k}.tif") as d:
            a = d.read(1).astype("f8"); a[~((a > 0) & (a < 1e3))] = np.nan; l, t = d.bounds.left, d.bounds.top; r[k] = cells(a, d.height // 40, d.width // 40, .3)  # 1 km cells
    c = r["SC"] / r["OC"]; save8("radar_in.png", np.where(np.isfinite(c), 1 + np.clip(np.nan_to_num(c), 0, 2) * 125, 0)); return dict(ratio=spread(c), shape=c.shape, left_km=round(l / 1e3, 3), top_km=round(t / 1e3, 3), covered=round(float(np.isfinite(c).mean()), 2))


if __name__ == "__main__":
    steps = dict(light=light, rocks=rocks, geology=geology, gravity=gravity, crust=crust, quakes=quakes, radar=radar, radiation=radiation, india=india)
    for s in sys.argv[1:] or steps: t = time.time(); print(s, json.dumps(steps[s](), default=float), f"{time.time() - t:.0f} s", flush=True)
