"""Turn the NASA source files in raw/ into the small files the page loads from site/data/.

All grids are simple cylindrical, north up, first column at 180 W, east positive.
  height.png  16-bit, 8 px/deg   value - 10000 = metres relative to a 1737.4 km sphere
  slope.png    8-bit, 8 px/deg   value / 4 = degrees, measured across about 4 km
  relief.jpg  RGB,   4096 wide  east and north height gradient, for shading only
  temp.png    16-bit, 2 px/deg   24 hourly maps stacked top to bottom; value / 10 = K, 0 = no data
  tmin/tmax   16-bit, 2 px/deg   lowest and highest quarter-hour mean; value / 10 = K, 0 = no data
  feo.png     16-bit, 2 px/deg   value / 100 = FeO wt%
  lp2deg.csv  Lunar Prospector archived abundances with 1-sigma, wt%
  temp_fill.png 16-bit, 2 px/deg Surface temperature estimated from Chang'e-2, only where temp.png has a gap; value / 10 = K
  feo_jp.png  16-bit, 2 px/deg   Kaguya FeO, value / 100 = wt%, 0 = no data (beyond 50 N/S)
  ce2.png     16-bit, 2 px/deg   Chang'e-2 37 GHz, 12 two-hour maps stacked; value / 10 = K, 0 = no data
  ce2_diff.png 8-bit, 1 px/deg   Chang'e-2 minus the archive's thermal model, 12 maps; value / 2 - 60 = K, 0 = no data
  places.csv                     IAU names: kind, name, lat, lon, km, origin
  color.jpg   4096 wide          LROC natural-colour mosaic
"""
import csv, json, sys
from pathlib import Path
import numpy as np, tifffile
from PIL import Image
from scipy.ndimage import zoom

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "raw", ROOT / "site" / "data"
Image.MAX_IMAGE_PIXELS = None
R_KM = 1737.4
MISSING = -9999


def save16(name, a):
    a = np.rint(a)
    assert a.min() >= 0 and a.max() < 65536, (name, a.min(), a.max())
    Image.fromarray(a.astype(np.uint16)).save(OUT / name, compress_level=9)


def terrain():
    # PDS image: half-metres, 16 px/deg, starting at 0 E; roll it to start at 180 W.
    z = np.fromfile(RAW / "ldem_16.img", "<i2").reshape(2880, 5760).astype(np.float32) / 2000  # km
    z = np.roll(z, 2880, 1)
    lat = np.deg2rad(90 - (np.arange(2880) + .5) / 16)
    step = np.deg2rad(1 / 16) * R_KM
    pad = np.pad(z, ((0, 0), (1, 1)), "wrap")
    # East-west pixels shrink toward the poles, so widen the stencil there to keep about 4 km.
    dzdx = (pad[:, 2:] - pad[:, :-2]) / (2 * step * np.maximum(np.cos(lat), .02))[:, None]
    for i in np.where(np.cos(lat) < .7)[0]:
        k = min(int(round(1 / np.cos(lat[i]))), 1440)
        dzdx[i] = (np.roll(z[i], -k) - np.roll(z[i], k)) / (2 * k * step * np.cos(lat[i]))
    dzdy = np.empty_like(z)
    dzdy[1:-1] = (z[:-2] - z[2:]) / (2 * step)
    dzdy[0], dzdy[-1] = dzdy[1], dzdy[-2]
    slope = np.rad2deg(np.arctan(np.hypot(dzdx, dzdy)))
    half = lambda a: a.reshape(1440, 2, 2880, 2).mean((1, 3))
    save16("height.png", half(z) * 1000 + 10000)
    Image.fromarray(np.clip(np.rint(half(slope) * 4), 0, 255).astype(np.uint8)).save(OUT / "slope.png")
    g = [np.asarray(Image.fromarray(d.astype(np.float32)).resize((4096, 2048), Image.BOX)) for d in (dzdx, dzdy)]
    enc = [np.clip(128 + d * 254, 0, 255).astype(np.uint8) for d in g]  # +-0.5 gradient
    Image.fromarray(np.dstack([*enc, np.full_like(enc[0], 128)])).save(OUT / "relief.jpg", quality=90, subsampling=0)
    return dict(height_m=[float(z.min() * 1000), float(z.max() * 1000)], slope_max=float(slope.max()))


def photo():
    a = tifffile.imread(RAW / "lroc_color_16bit_srgb_4k.tif")[..., :3]
    a = (a / 257).round().astype(np.uint8)  # 16-bit sRGB
    Image.fromarray(a).save(OUT / "color.jpg", quality=88)
    return dict(photo=list(a.shape))


def diviner():
    """Read one 10-degree band at a time: clon, clat, ltim, t3..t9, tbol."""
    import pandas as pd
    t = np.full((96, 360, 720), np.nan, np.float32)
    for f in sorted((RAW / "diviner").glob("*.tab")):
        for d in pd.read_csv(f, header=None, skiprows=1, usecols=[0, 1, 2, 10], dtype=np.float32, chunksize=400_000):
            lon, lat, h, k = d.to_numpy().T
            ok = k > 0
            i = np.clip(((90 - lat) * 2).astype(int), 0, 359)
            j = np.clip(((lon + 180) * 2).astype(int), 0, 719)
            b = np.floor(h * 4).astype(int) % 96
            t[b[ok], i[ok], j[ok]] = k[ok]
    fill = float(np.isfinite(t).mean())
    with np.errstate(all="ignore"):
        import warnings; warnings.simplefilter("ignore")
        lo, hi = np.nanmin(t, 0), np.nanmax(t, 0)
        # Hour h averages the four quarter-hour bins centred on h (h-0.5 to h+0.5).
        r = np.roll(t, 2, 0).reshape(24, 4, 360, 720)
        hourly = np.nanmean(r, 1)
    z = lambda a: np.nan_to_num(np.where(np.isfinite(a), np.rint(a * 2) * 5, 0))
    save16("temp.png", z(hourly).reshape(24 * 360, 720))
    save16("tmin.png", np.nan_to_num(lo * 10)); save16("tmax.png", np.nan_to_num(hi * 10))
    return dict(bins_filled=fill, hours_filled=float(np.isfinite(hourly).mean()), temp_k=[float(np.nanmin(t)), float(np.nanmax(t))])


def iron():
    rows = [r for r in (RAW / "ironhd.txt").read_text(errors="replace").splitlines() if r.strip() and not r.startswith("#")]
    a = np.array([[float(x) for x in r.replace(",", " ").split()[:5]] for r in rows if r.lstrip()[0] in "-+.0123456789"])
    g = np.full((360, 720), np.nan)
    lat, lon = a[:, :2].mean(1), (a[:, 2:4].mean(1) + 180) % 360
    g[np.clip(((90 - lat) * 2).astype(int), 0, 359), np.clip((lon * 2).astype(int), 0, 719)] = a[:, 4]
    assert np.isfinite(g).all(), np.isnan(g).sum()
    save16("feo.png", np.maximum(g, 0) * 100)
    t = np.loadtxt(RAW / "lpgrs_2deg.tab", )
    E = lambda i: 16 + sum(9 - k for k in range(i))  # diagonal of the packed upper-triangle error matrix
    assert t.shape == (11306, 61) and all((t[:, E(i)] > 0).all() for i in (0, 1, 3, 4, 5)), "unexpected error matrix"
    with open(OUT / "lp2deg.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow("lat0 lat1 lon0 lon1 feo feo_sd tio2 tio2_sd al2o3 al2o3_sd mgo mgo_sd cao cao_sd".split())
        for r in t:
            v = lambda col, i: (round(r[col] * 100, 2), round(max(r[E(i)], 0) ** .5 * 100, 2))
            w.writerow([*(round(x, 3) for x in r[1:5]), *v(12, 5), *v(11, 4), *v(8, 1), *v(7, 0), *v(10, 3)])
    return dict(feo_hd=[float(g.min()), float(g.max())], lp_rows=len(t), lp_feo=[float(t[:, 12].min()), float(t[:, 12].max())])


def change():
    """Chang'e-2 microwave maps (PDS4 FITS, scaled big-endian int16), averaged to half and one degree."""
    def load(kind, step, ny, res):
        f = RAW / "change" / f"ce2_t4_{kind}_32ppd.fits"
        size = f.stat().st_size
        ax = 5760 + 12 * step * (2 if kind == "temp" else 1)  # LATITUDE follows the last map
        lat = np.fromfile(f, ">f4", ny, offset=ax)
        lon = np.fromfile(f, ">f4", 11520, offset=ax + (ny * 4 + 2879) // 2880 * 2880 + 2880)
        assert abs(lat[0] + lat[-1]) < .1 and lon[0] == -180 and size > ax, (lat[[0, -1]], lon[0])
        h, w = 180 * res, 360 * res
        i = np.clip(((90 - lat) * res).astype(int), 0, h - 1)
        j = np.clip(((lon + 180) * res).astype(int), 0, w - 1)
        cell = i[:, None] * w + j[None]
        out = np.full((12, h, w), np.nan)
        for k in range(12):
            with open(f, "rb") as b:
                b.seek(5760 + k * step - 2880)
                head = b.read(2880).decode("latin1")
            cards = {head[c:c + 8].strip(): head[c + 10:c + 80].split("/")[0].strip(" '") for c in range(0, 2880, 80)}
            assert cards["EXTNAME"].endswith(f"_{2 * k}_{2 * k + 2}"), cards["EXTNAME"]
            a = np.fromfile(f, ">i2", ny * 11520, offset=5760 + k * step).reshape(ny, 11520)
            ok = a != -32768
            v = a[ok] * float(cards["BSCALE"]) + float(cards["BZERO"])
            n = np.bincount(cell[ok], minlength=h * w)
            t = np.bincount(cell[ok], v, h * w)
            out[k] = np.where(n > 0, t / np.maximum(n, 1), np.nan).reshape(h, w)
        return out
    t = load("temp", 110617920, 4801, 2)
    save16("ce2.png", np.where(np.isfinite(t), np.rint(np.nan_to_num(t) * 2) * 5, 0).reshape(-1, 720))
    d = load("datminus", 103222080, 4480, 1)
    e = np.where(np.isfinite(d), np.clip(np.rint((np.nan_to_num(d) + 60) * 2), 1, 255), 0)
    Image.fromarray(e.astype(np.uint8).reshape(-1, 360)).save(OUT / "ce2_diff.png")
    pct = [[round(float(x), 1) for x in np.nanpercentile(m, [16, 50, 84])] for m in d]
    return dict(k=[float(np.nanmin(t)), float(np.nanmax(t))], filled=float(np.isfinite(t).mean()), diff_16_50_84=pct)


def kaguya():
    """Repair faulty camera strips: cells well above both side neighbours, in a run of at least two rows."""
    g = np.load(RAW / "kaguya_feo.npy")
    left, right = np.roll(g, 1, 1), np.roll(g, -1, 1)
    hot = (g - left > 1.8) & (g - right > 1.8)
    up, down = np.vstack([hot[:1] * False, hot[:-1]]), np.vstack([hot[1:], hot[:1] * False])
    bad = hot & (up | down)
    g = np.where(bad, (left + right) / 2, g)
    full = np.zeros((360, 720)); full[80:280] = g * 100
    save16("feo_jp.png", full)
    return dict(repaired=int(bad.sum()), share=float(bad.mean()), wt=[float(g.min()), float(g.max())])


def fill():
    """Estimate missing Diviner hours from Chang'e-2. Run after diviner and change.

    Chang'e-2 senses below the surface, so its reading is shifted by the usual surface-minus-Chang'e-2 gap for that hour and
    5-degree latitude band. Bands where that recipe misses known Diviner values by more than 15 K (68% of cells) stay empty.
    """
    n = np.asarray(Image.open(OUT / "temp.png")).reshape(24, 360, 720) / 10
    c = np.asarray(Image.open(OUT / "ce2.png")).reshape(12, 360, 720) / 10
    n[n == 0] = np.nan; c[c == 0] = np.nan
    out, err = np.zeros((24, 360, 720)), []
    for h in range(24):
        k = h // 2  # Chang'e-2 bins are centred on odd hours, so even hours use both neighbours, or one if the other is empty
        for cn in ([c[k]] if h % 2 else [(c[k - 1] + c[k]) / 2, c[k - 1], c[k]]):
            for b in range(0, 360, 10):
                s = slice(b, b + 10); d = n[h, s] - cn[s]
                if np.isfinite(d).sum() < 200: continue
                off = np.nanmedian(d); e = np.nanpercentile(np.abs(d - off), 68)
                if e > 15: continue
                gap = np.isnan(n[h, s]) & np.isfinite(cn[s]) & (out[h, s] == 0)
                out[h, s][gap] = (cn[s] + off)[gap]; err.append((gap.sum(), e))
    save16("temp_fill.png", np.rint(out * 2).reshape(-1, 720) * 5)
    w, e = np.array(err).T
    return dict(gaps=float(np.isnan(n).mean()), share_of_gaps_filled=float((out > 0).sum() / np.isnan(n).sum()), typical_error_k=float((w * e).sum() / w.sum()))


KINDS = {"Crater, craters": "crater", "Astronaut-named features": "crater", "Dorsum, dorsa": "ridge", "Mons, montes": "mountain", "Vallis, valles": "valley",
         "Rima, rimae": "rille", "Rupes, rupēs": "cliff", "Promontorium, promontoria": "headland", "Catena, catenae": "chain", "Mare, maria": "sea", "Oceanus, oceani": "sea",
         "Lacus, lacūs": "lake", "Sinus, sinūs": "bay", "Palus, paludes": "marsh", "Planitia, planitiae": "plain"}


def places():
    import struct, zipfile
    b = zipfile.ZipFile(RAW / "names.zip").read("MOON_nomenclature_center_pts.dbf")
    n, head, size = struct.unpack("<IHH", b[4:12])
    cols, p = [], 32
    while b[p] != 13:
        cols.append((b[p:p + 11].split(b"\0")[0].decode(), b[p + 16])); p += 32
    rows = []
    for i in range(n):
        q, d = head + i * size + 1, {}
        for name, width in cols:
            d[name] = b[q:q + width].decode("utf8", "replace").strip(); q += width
        if d["type"] in KINDS and d["approval"] == "Adopted by IAU":
            lon = (float(d["center_lon"]) + 180) % 360 - 180
            rows.append([KINDS[d["type"]], d["name"], round(float(d["center_lat"]), 2), round(lon, 2), round(float(d["diameter"]), 1), d["origin"]])
    rows.sort(key=lambda r: -r[4])
    with open(OUT / "places.csv", "w", newline="", encoding="utf8") as f:
        csv.writer(f).writerows([["kind", "name", "lat", "lon", "km", "origin"], *rows])
    from collections import Counter
    return dict(total=len(rows), **Counter(r[0] for r in rows))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    steps = dict(terrain=terrain, photo=photo, diviner=diviner, iron=iron, change=change, fill=fill, kaguya=kaguya, places=places)
    for s in sys.argv[1:] or steps:
        print(s, json.dumps(steps[s]()), flush=True)
