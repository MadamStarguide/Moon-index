"""Turn the NASA source files in raw/ into the small files the page loads from site/data/.

All grids are simple cylindrical, north up, first column at 180 W, east positive.
  height.png  16-bit, 8 px/deg   value - 10000 = metres relative to a 1737.4 km sphere
  slope.png    8-bit, 8 px/deg   value / 4 = degrees, measured across about 4 km
  relief.jpg  RGB,   4096 wide  east and north height gradient, for shading only
  temp.png    16-bit, 2 px/deg   24 hourly maps stacked top to bottom; value / 10 = K, 0 = no data
  tmin/tmax   16-bit, 2 px/deg   lowest and highest quarter-hour mean; value / 10 = K, 0 = no data
  feo.png     16-bit, 2 px/deg   value / 100 = FeO wt%
  lp2deg.csv  Lunar Prospector archived abundances with 1-sigma, wt%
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
    assert t.shape == (11306, 61) and all((t[:, E(i)] > 0).all() for i in (1, 4, 5)), "unexpected error matrix"
    with open(OUT / "lp2deg.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow("lat0 lat1 lon0 lon1 feo feo_sd tio2 tio2_sd al2o3 al2o3_sd".split())
        for r in t:
            v = lambda col, i: (round(r[col] * 100, 2), round(max(r[E(i)], 0) ** .5 * 100, 2))
            w.writerow([*(round(x, 3) for x in r[1:5]), *v(12, 5), *v(11, 4), *v(8, 1)])
    return dict(feo_hd=[float(g.min()), float(g.max())], lp_rows=len(t), lp_feo=[float(t[:, 12].min()), float(t[:, 12].max())])


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    steps = dict(terrain=terrain, photo=photo, diviner=diviner, iron=iron)
    for s in sys.argv[1:] or steps:
        print(s, json.dumps(steps[s]()), flush=True)
