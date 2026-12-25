"""Maps from other countries' orbiters, reduced to half-degree or one-degree grids for the page. Steps:

minerals  Japan    Kaguya Multiband Imager: plagioclase, olivine, two pyroxenes (USGS, 4 px/deg)
gamma     Japan    Kaguya gamma-ray counts for ten elements (JAXA, 1 px/deg), used by the ranks step
xray      India    Chandrayaan-2 CLASS X-ray line ratios, Mg/Si, Al/Si and Ca/Si (Zenodo 16726151), used by the ranks step
ranks     three    Aluminum, magnesium and thorium as ranks, compared with NASA's Lunar Prospector
water     India    NASA's Moon Mineralogy Mapper on Chandrayaan-1: OH and H2O near the surface, near side only (USGS)
magnet    Japan    Surface field from Kaguya and Lunar Prospector, spherical harmonics to degree 450 (Zenodo 13352680)
korea     S Korea  Danuri magnetometer passes over five areas (Figshare 28031462). NO LICENCE STATED: ask before going public
deep      China    Chang'e-2 microwave temperatures at 3.0, 7.8 and 19.35 GHz (NASA PDS)
rock      China    Oxides calibrated with Chang'e-5 samples, from Kaguya pictures (Zenodo, Zhang et al. 2023)

All grids are simple cylindrical, 180 W and 90 N first. Downloads go to raw/world.
"""
import http.client, json, math, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "raw/world", ROOT / "site/data"
R = 1737.4


def get(url, name, tries=4):
    f = RAW / name
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True); part = f.with_suffix(f.suffix + ".part")
        for t in range(tries):
            try: urllib.request.urlretrieve(url, part); part.rename(f); break
            except OSError:
                if t == tries - 1: raise
                time.sleep(3 * 2 ** t)
    return f


def save8(name, a): Image.fromarray(np.clip(np.rint(a), 0, 255).astype(np.uint8)).save(OUT / name, compress_level=9)


def cells(a, h, w):
    """Mean over blocks, ignoring gaps."""
    k, l = a.shape[0] // h, a.shape[1] // w; b = a[:h * k, :w * l].reshape(h, k, w, l)
    with np.errstate(invalid="ignore"): import warnings; warnings.simplefilter("ignore"); return np.nanmean(b, (1, 3))


MIN = ["PlagioclasePercent", "OlivinePercent", "OrthopyroxenePercent", "ClinopyroxenePercent"]


def minerals():
    import tifffile
    out, fixed = np.zeros((4, 360, 720)), {}
    for i, m in enumerate(MIN):
        a = tifffile.imread(get(f"https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Lunar_MI_mineral_maps/4ppd/Lunar_Kaguya_MIMap_MineralDeconv_{m}_50N50S.tif", f"{m}.tif")).astype("f8"); a[(a < 0) | (a > 1e6)] = np.nan
        g = cells(a, 200, 720); w = np.stack([np.roll(g, k, 1) for k in range(-4, 5)]); import warnings; warnings.simplefilter("ignore"); mid = np.nanmedian(w, 0); odd = np.sign(g - mid) * (np.abs(g - mid) > .06)
        # faulty camera strips: a narrow column off by the same sign for at least five rows (2.5 degrees); fill from the cells beside it, then blend each cell with its neighbours to hide what is left
        run = np.zeros_like(odd)
        for sg in (1, -1):
            on = odd == sg; five = np.logical_and.reduce([on[k:196 + k] for k in range(5)])
            for k in range(5): run[k:196 + k] += five
        g = np.where(run > 0, mid, g); three = np.stack([np.roll(g, 1, 1), g, g, np.roll(g, -1, 1)]); g = np.where(np.isfinite(g), np.nanmean(three, 0), np.nan); fixed[m] = round(float((run > 0).mean()), 4); out[i, 80:280] = np.where(np.isfinite(g), 1 + g * 200, 0)  # percent in half steps
    save8("minerals.png", out.reshape(-1, 720)); return dict(repaired=fixed, bytes={m: [round(float(x), 3) for x in np.percentile(o[o > 0], (1, 50, 99))] for m, o in zip(MIN, out)})


ELS = "Al Ca Fe K Mg O Si Th Ti U".split()


def gamma():
    out, base = [], "https://data.darts.isas.jaxa.jp/pub/pds3/sln-l-grs-5-gamma-ray-map-v1.0/data/GRS_IMAP_{}_071214_081216.{}"
    for e in ELS:
        t = get(base.format(e, "lbl"), f"grs_{e}.lbl").read_text(errors="replace"); g = lambda k: float(re.search(r"\n\s*" + k + r"\s*=\s*([-\d.E+]+)", t).group(1))
        n = np.fromfile(get(base.format(e, "img"), f"grs_{e}.img"), ">u2").reshape(180, 360); out.append(np.where((n == 65535) | (n == 0), np.nan, n * g("SCALING_FACTOR") + g("OFFSET")))
    np.save(RAW / "gamma.npy", out); return dict(elements=ELS)


def xray():
    import zipfile, io, tifffile
    z = zipfile.ZipFile(get("https://zenodo.org/api/records/16726151/files/maps.zip/content", "class.zip")); out, info = [], {}
    for k in ("Mg_Si", "Al_Si", "CaKa_Si"):
        a = tifffile.imread(io.BytesIO(z.read(f"maps/96s/{k}.tiff"))); a = (a[..., 0] if a.ndim == 3 and a.shape[-1] == 2 else a[0] if a.ndim == 3 else a).astype("f8"); a[(a >= 9998) | (a <= 0)] = np.nan
        b = np.asarray(Image.fromarray(np.where(np.isfinite(a), a, 0).astype("f4")).resize((720, 360), Image.BOX)); w = np.asarray(Image.fromarray(np.isfinite(a).astype("f4")).resize((720, 360), Image.BOX)); g = np.where(w > .3, b / np.maximum(w, .01), np.nan)
        info[k] = [round(float(x), 3) for x in np.nanpercentile(g, (1, 50, 99))] + [round(float(np.isfinite(g).mean()), 2)]; out.append(g)
    np.save(RAW / "xray.npy", out); return info


def ranks():
    """Aluminum, magnesium and thorium from three countries, each smoothed over about 250 km and turned into its rank on the Moon.
    Counts (Japan) and line ratios (India) are not amounts, so only their order can be compared. Only maps whose order follows NASA's across the Moon (correlation above 0.5) are used, which leaves out calcium, titanium and India's magnesium (0.34)."""
    t = np.loadtxt(ROOT / "raw/lpgrs_2deg.tab"); j = dict(zip(ELS, np.load(RAW / "gamma.npy"))); i = np.load(RAW / "xray.npy")
    la, lo = np.arange(89, -90, -2.), np.arange(-179, 180, 2.); y, x = (v.ravel() for v in np.meshgrid(np.radians(la), np.radians(lo), indexing="ij")); P = np.c_[np.cos(y) * np.cos(x), np.cos(y) * np.sin(x), np.sin(y)].astype("f4"); area = np.cos(y).astype("f4")
    def nasa(col):
        g = np.full((180, 360), np.nan)
        for r in t: g[round(90 - r[2]):round(90 - r[1]), round(r[3] + 180):round(r[4] + 180)] = r[col]
        return g
    def smooth(g):
        v = cells(g, 90, 180).ravel(); ok = np.isfinite(v); o = np.empty(v.size)
        for a in range(0, v.size, 1800): c = P[a:a + 1800] @ P.T; k = np.where(c > .966, np.exp((c - 1) / .0038), 0) * area; w = k @ ok.astype("f4"); o[a:a + 1800] = np.where(w > .3 * k.sum(1), k @ np.where(ok, v, 0).astype("f4") / np.maximum(w, 1e-9), np.nan)
        return o
    def share(v):  # percent of the Moon's mapped area that is lower
        ok = np.flatnonzero(np.isfinite(v)); s = ok[np.argsort(v[ok])]; o = np.full(v.size, np.nan); c = np.cumsum(area[s]); o[s] = (c - area[s] / 2) / c[-1] * 100; return o
    maps = {"Al NASA": nasa(8), "Al Japan": j["Al"], "Al India": i[1], "Mg NASA": nasa(7), "Mg Japan": j["Mg"], "Th NASA": nasa(14), "Th Japan": j["Th"]}; r = {k: share(smooth(g)) for k, g in maps.items()}
    save8("ranks.png", np.vstack([np.where(np.isfinite(v), 1 + np.nan_to_num(v), 0).reshape(90, 180) for v in r.values()]))  # percent = byte - 1
    same = lambda a, b: round(float(np.corrcoef(*(v[np.isfinite(r[a]) & np.isfinite(r[b])] for v in (r[a], r[b])))[0, 1]), 2)
    return {f"{k} vs NASA": same(k, k[:2] + " NASA") for k in r if "NASA" not in k}


def water():
    import rasterio
    from rasterio.windows import Window
    B = "/vsicurl/https://asc-pds-individual-investigations.s3.us-west-2.amazonaws.com/moon_m3_lunarwater_li_2023/data/WaterMaps/M3_ppmWater_{}.tif"
    names = ["BeforeDuskMagnetosheath", "DuskMagnetosheath", "FirstHalfCentralMagnetotail", "SecondHalfCentralMagnetotail", "DawnMagnetosheath", "ExitDawnMagnetosheath"]
    def one(n):
        f = RAW / f"water_{n}.npy"
        if f.exists(): return np.load(f)
        g = np.full((360, 360), np.nan)
        with rasterio.open(B.format(n)) as d:
            for i in range(360):  # five neighbouring rows from the middle of each half degree, all columns
                a = d.read(1, window=Window(0, int((i + .5) / 2 * 108.2978) - 2, 19495, 5)); a = np.where((a > 0) & (a < 5000), a, np.nan); c = (np.arange(19495) / 108.2978 * 2).astype(int).clip(0, 359)
                for j in range(360):
                    v = a[:, c == j]; v = v[np.isfinite(v)]
                    if v.size > 25: g[i, j] = np.median(v)
        np.save(f, g); return g
    with ThreadPoolExecutor(6) as ex: g = np.stack(list(ex.map(one, names)))
    import warnings; warnings.simplefilter("ignore")
    m = np.nanmedian(g, 0); m[:20] = m[340:] = np.nan  # beyond 80 degrees the readings sit on a constant floor
    full = np.zeros((360, 720)); full[:, 180:540] = np.where(np.isfinite(m), 1 + m / 8, 0); save8("water.png", full)  # 8 ppm steps
    return dict(ppm=[round(float(x)) for x in np.nanpercentile(m, (1, 50, 99))], covered=round(float(np.isfinite(m).mean()), 2), each={n: round(float(np.isfinite(x).mean()), 2) for n, x in zip(names, g)})


SVM = None


def field(lat, lon, alt=0., top=450):
    """Field in nT (north, east, down) on a lat x lon grid, from Schmidt semi-normalised coefficients."""
    global SVM
    if SVM is None: SVM = np.array([[float(x) for x in l.split()] for l in get("https://zenodo.org/api/records/13352680/files/LunarSVM_SHC_v01.dat/content", "svm.dat").read_text().splitlines() if re.match(r"\s*\d+\s+\d+\s+-?\d", l)])
    c = SVM
    c = c[c[:, 0] <= top]; g, h = np.zeros((2, top + 1, top + 1)); n, m = c[:, 0].astype(int), c[:, 1].astype(int); g[n, m], h[n, m] = c[:, 2], c[:, 3]
    L = np.radians(lon); cm, sm = np.cos(np.outer(np.arange(top + 1), L)), np.sin(np.outer(np.arange(top + 1), L)); ns = np.arange(top + 1); att = (R / (R + alt)) ** (ns + 2)
    out = np.zeros((3, len(lat), len(lon)))
    for i, a in enumerate(np.radians(lat)):
        s, x = math.cos(a), math.sin(a); P = np.zeros((top + 2, top + 1)); P[0, 0] = 1  # x = cos(colatitude)
        for k in range(1, top + 1): P[k, k] = P[k - 1, k - 1] * s * (1 if k == 1 else math.sqrt((2 * k - 1) / (2 * k)))
        for k in range(1, top + 1):
            q = np.arange(k); P[k, q] = ((2 * k - 1) * x * P[k - 1, q] - (np.sqrt(np.maximum((k - 1) ** 2 - q ** 2, 0)) * P[k - 2, q] if k > 1 else 0)) / np.sqrt(k * k - q * q)
        q = np.arange(top + 1); N = ns[:, None]; prev = np.vstack([np.zeros(top + 1), P[:top]]); dP = (N * x * P[:top + 1] - np.sqrt(np.maximum(N ** 2 - q ** 2, 0)) * prev) / s  # d/d(colatitude)
        A = att[:, None]; up = (A * (N + 1) * P[:top + 1]); G, H = g, h
        out[2, i] = -((up * G).sum(0) @ cm + (up * H).sum(0) @ sm); out[0, i] = (A * dP * G).sum(0) @ cm + (A * dP * H).sum(0) @ sm; out[1, i] = ((A * P[:top + 1] * q * G).sum(0) @ sm - (A * P[:top + 1] * q * H).sum(0) @ cm) / s
    return out


def magnet():
    la, lo = 90 - (np.arange(720) + .5) / 4, (np.arange(1440) + .5) / 4 - 180; b = np.sqrt((field(la, lo) ** 2).sum(0)); m = b.reshape(360, 2, 720, 2).mean((1, 3))
    save8("magnet.png", np.sqrt(np.maximum(m, 0)) * 10); i = np.unravel_index(m.argmax(), m.shape)  # value = (byte / 10) squared
    return dict(nT=[round(float(x), 2) for x in np.percentile(m, (1, 50, 99, 100))], strongest=[90 - (i[0] + .5) / 2, (i[1] + .5) / 2 - 180])


def korea():
    top = 100  # finer detail has died away at 100 km up
    import openpyxl, zipfile, io
    out = {}
    for i, area in ((51203528, "Abel"), (51203534, "Abel"), (51203537, "Serenitatis antipode"), (51203543, "Crisium"), (51203546, "Crisium"), (51203549, "Gerasimovich"), (51203552, "Gerasimovich"), (51203555, "Hayford")):
        z = zipfile.ZipFile(get(f"https://ndownloader.figshare.com/files/{i}", f"kr{i}.zip"))
        for n in z.namelist():
            if n.endswith(".xlsx") and "._" not in n: out.setdefault(area, []).append([r for r in openpyxl.load_workbook(io.BytesIO(z.read(n)), read_only=True, data_only=True).active.iter_rows(values_only=True)])
    # average the background-free field in one-degree cells, and set the Japan and NASA model at the same height beside it
    rows = []
    for area, passes in out.items():
        c = {}
        for p in passes:
            k = {str(n).strip().lower(): i for i, n in enumerate(p[0])}
            if "b_ns_poly" not in k: continue  # two of the 166 passes name their axes differently, so their directions are unclear
            for r in p[1:]:
                v = [r[k[n]] for n in ("lat", "lon", "alt", "b_ns_poly", "b_ew_poly", "b_rad_poly")]
                if all(isinstance(x, (int, float)) for x in v): c.setdefault((math.floor(v[0]), math.floor((v[1] + 180) % 360 - 180)), []).append(v)
        for (la, lo), v in sorted(c.items()):
            if len(v) < 20: continue
            m = np.mean(v, 0); rows.append([la + .5, lo + .5, area, round(float(np.hypot(np.hypot(m[3], m[4]), m[5])), 2), round(float(np.sqrt((field([la + .5], [lo + .5], m[2], top)[:, 0, 0] ** 2).sum())), 2), round(float(m[2])), len(v)])
    (OUT / "ask-first").mkdir(exist_ok=True); json.dump(rows, open(OUT / "ask-first/korea.json", "w"), separators=(",", ":")); a = np.array([[r[3], r[4]] for r in rows])
    return dict(cells=len(rows), median=np.median(a, 0).round(2).tolist(), correlation=round(float(np.corrcoef(a.T)[0, 1]), 2), areas={k: sum(r[2] == k for r in rows) for k in out})


def deep():
    """Midday (12 to 14 h) and pre-dawn (4 to 6 h) temperatures at each frequency, to one degree."""
    out, info = [], {}
    for t, ghz in ((1, 3.0), (2, 7.8), (3, 19.35), (4, 37)):
        f = ROOT / "raw/change/ce2_t4_temp_32ppd.fits" if t == 4 else get(f"https://pds-geosciences.wustl.edu/Lunar/urn-nasa-pds-chang_e_microwave_processed/data/maps/ce2_t{t}_temp_32ppd.fits", f"ce2_t{t}.fits")
        step, ny = 110617920, 4801; ax = 5760 + 24 * step; lat = np.fromfile(f, ">f4", ny, offset=ax); lon = np.fromfile(f, ">f4", 11520, offset=ax + (ny * 4 + 2879) // 2880 * 2880 + 2880); assert abs(lat[0] + lat[-1]) < .1 and lon[0] == -180, (t, lat[[0, -1]], lon[0])
        cell = np.clip((90 - lat).astype(int), 0, 179)[:, None] * 360 + np.clip((lon + 180).astype(int), 0, 359)[None]
        for k in (6, 2):
            with open(f, "rb") as b: b.seek(2880 + k * step); head = b.read(2880).decode("latin1")
            c = {head[i:i + 8].strip(): head[i + 10:i + 80].split("/")[0].strip(" '") for i in range(0, 2880, 80)}; assert c["EXTNAME"].endswith(f"_{2 * k}_{2 * k + 2}"), c["EXTNAME"]
            a = np.fromfile(f, ">i2", ny * 11520, offset=5760 + k * step).reshape(ny, 11520); ok = a != -32768; v = a[ok] * float(c["BSCALE"]) + float(c["BZERO"]); n = np.bincount(cell[ok], minlength=64800); g = np.where(n > 20, np.bincount(cell[ok], v, 64800) / np.maximum(n, 1), np.nan).reshape(180, 360)
            info[f"{ghz} GHz, {2 * k} h"] = [round(float(x), 1) for x in np.nanpercentile(g, (1, 50, 99))]; out.append(np.where(np.isfinite(g), np.clip((g - 60) * .85 + 1, 1, 255), 0))  # K = (byte - 1) / 0.85 + 60
    save8("deep_cn.png", np.vstack(out)); return info


def rock():
    """One pixel row in the upper and lower half of every half-degree cell, all columns; the full files are 49 GB each."""
    out, info, W = [], {}, 184320
    for rec, ox in ((7264329, "TiO2"), (7263426, "FeO"), (7263319, "Al2O3"), (7263593, "MgO"), (7263325, "CaO")):
        f = RAW / f"rock_{ox}.npy"
        if not f.exists():
            url = f"https://zenodo.org/api/records/{rec}/files/{ox}.tif/content"
            def fetch(a, n):
                for t in range(9):
                    try:
                        with urllib.request.urlopen(urllib.request.Request(url, headers={"Range": f"bytes={a}-{a + n - 1}"}), timeout=60) as r: b = r.read()
                        if len(b) == n: return b
                    except (OSError, http.client.HTTPException): pass
                    time.sleep(min(3 * 2 ** t, 60))
                raise OSError("no answer")
            import rasterio
            ys = [round((i + .5) * 128) for i in range(520)]  # rows are not stored in order, so ask the file where each one starts
            with rasterio.open("/vsicurl/" + url) as d: where = [int(d.get_tag_item(f"BLOCK_OFFSET_0_{y}", "TIFF", bidx=1)) for y in ys]
            def row(i):
                a = np.frombuffer(fetch(where[i], W * 4), "<f4").reshape(720, 256).astype("f8"); a = np.where((a > 0) & (a < 60), a, np.nan); return np.nanmedian(a, 1) if np.isfinite(a).any() else np.full(720, np.nan)
            with ThreadPoolExecutor(3) as ex: g = np.array(list(ex.map(row, range(520)))); np.save(f, g); print(ox, "read", flush=True)
        import warnings; warnings.simplefilter("ignore"); g = np.nanmean(np.load(f).reshape(260, 2, 720), 1); k = np.zeros((360, 720)); s = 15 if ox == "TiO2" else 8; k[50:310] = np.where(np.isfinite(g), 1 + g * s, 0); out.append(k); info[ox] = [round(float(x), 2) for x in np.nanpercentile(g, (1, 50, 99))]
    save8("rock_cn.png", np.vstack(out)); return info  # wt% = (byte - 1) / 15 for TiO2, / 8 for the rest


if __name__ == "__main__":
    for s in sys.argv[1:] or "minerals gamma xray ranks water magnet korea deep rock".split(): t = time.time(); print(s, json.dumps(globals()[s]()), f"{time.time() - t:.0f} s", flush=True)
