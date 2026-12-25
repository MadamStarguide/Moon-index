"""Close-up photos of the four places where a robot rover drove and NASA has a photo map: Luna 17, Luna 21, Chang'e 3 and Chang'e 4.

site/tiles/s/<name>_2.webp   4.1 km wide, 1 m per pixel
site/tiles/s/<name>_3.webp  30.7 km wide, 7.5 m per pixel
Both come from LRO Narrow Angle Camera photo maps in NASA's archive, 0.5 to 1.6 m per pixel. Where a map ends, the 100 m mosaic fills in.
Each square is centred on the lander's published position. The maps' own positions are up to 60 m off, so each one is
moved until the lander sits where LROC's 2016 list puts it. Luna 21 is not moved, because its lander could not be picked out for certain. At Chang'e 3 the rover's shadow then falls within 1 m of the end of the published path.
"""
import math, re, sys
import numpy as np, rasterio
from PIL import Image
from rasterio.windows import Window
from apollo import DTM, M, PDS, R, RAW, SITE, cached, grid, inside, lay
import cv2

ROI = PDS + "lro-l-lroc-5-rdr/LROLRC_2001/EXTRAS/BROWSE/NAC_ROI/"
JOBS = {  # lat, lon of the lander; photo maps, the preferred one last; where the lander shows in them, metres east and north of that position
    "luna17": (38.23764, -35.00163, [ROI + "LUNOKOD1LOA/NAC_ROI_LUNOKOD1LOA_E381N3246"], (51, -25)),
    "luna21": (25.9994, 30.4076, [ROI + "LUNOKOD2LOA/NAC_ROI_LUNOKOD2LOA_E259N0306", DTM + "LUNOKHOD2/NAC_DTM_LUNOKHOD2_MOSAIC_150CM"], (0, 0)),
    "change3": (44.1214, -19.5117, [DTM + "CHANGE3/NAC_DTM_CHANGE3_M1144922100_160CM"], (11, -9)),
    "change4": (-45.4562, 177.5886, [DTM + "CHANGE4/NAC_DTM_CHANGE4_M1303619844_140CM"], (-4, 0))}


def cut(path, lat, lon, size, px):
    """A square of a photo map, centred on the lander and resampled to px metres. 0 where the map has nothing."""
    if px > 5: path = re.sub(r"_\d+CM$|$", "_5M", path, count=1)  # the archive also keeps small copies at 5 m
    with rasterio.open(path + (".TIF" if px > 5 else ".PYR.TIF")) as d:
        q = d.crs.to_proj4(); ts, l0 = (float(re.search(k + r"=(-?[\d.]+)", q).group(1)) for k in ("lat_ts", "lon_0")); k = math.cos(math.radians(ts)); s = k / math.cos(math.radians(lat)); h = size * px / 2
        x, y, turn = R * math.radians(lon - l0) * k, R * math.radians(lat), 2 * math.pi * R * k; mid = (d.bounds.left + d.bounds.right) / 2; x += round((mid - x) / turn) * turn
        W, H, res, out = d.width, d.height, d.res[0], np.zeros((size, size), "u1"); c0, r0, step = (x - h * s - d.bounds.left) / res, (d.bounds.top - y - h) / res, px / res  # read only the part inside the map, so that its smaller copies are used
        a, b = max(0, math.ceil(-c0 / (step * s))), min(size, int((W - c0) / (step * s))); t, u = max(0, math.ceil(-r0 / step)), min(size, int((H - r0) / step))
        if b <= a or u <= t: return out
        out[t:u, a:b] = d.read(1, window=Window(c0 + a * step * s, r0 + t * step, (b - a) * step * s, (u - t) * step), out_shape=(u - t, b - a), resampling=rasterio.enums.Resampling.average); return out


def base(lat, lon, size=4096, px=7.5):
    E, N = grid(size, px); u, v = (lon + E / M / math.cos(math.radians(lat)) + 180) / 5.625, (90 - lat - N / M) / 5.625; out = np.zeros((size, size), "f4")
    for r in range(int(v.min()), int(v.max()) + 1):
        for c in range(int(u.min()), int(u.max()) + 1):
            f = SITE / f"tiles/b/{r}_{c % 64}.webp"
            if f.exists(): t = np.asarray(Image.open(f).convert("L")).astype("f4"); q = (u >= c) & (u < c + 1) & (v >= r) & (v < r + 1); out[q] = cv2.remap(t, ((u - c) * 1706 - .5).astype("f4"), ((v - r) * 1706 - .5).astype("f4"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)[q]
            else: print("no 100 m photo", f.name)
    return out


def main(n):
    lat, lon, maps, (e, u) = JOBS[n]; big = base(lat, lon); out = {}
    for k, px, soft in ((3, 7.5, 60), (2, 1., 120)):
        under = big if k == 3 else inside(out[3], 4096, 1., 7.5)
        for i, p in enumerate(maps):
            a = cached(f"{n}_{k}_{i}", lambda: dict(a=cut(p, lat + u / M, lon + e / M / math.cos(math.radians(lat)), 4096, px)))["a"]; ok = cv2.erode(cv2.medianBlur((a > 0).astype("u1") * 255, 5), np.ones((5, 5), "u1")); ok = cv2.morphologyEx(ok, cv2.MORPH_CLOSE, np.ones((41, 41), "u1")) if k == 3 else cv2.morphologyEx(ok, cv2.MORPH_CLOSE, np.ones((101, 101), "u1"))
            print(n, k, p.split("/")[-1], f"covers {(ok > 0).mean():.0%}", flush=True); under, _ = lay(a, ok, under, soft, 26)
        out[k] = under
    for k, v in out.items(): Image.fromarray(v.clip(0, 255).astype("u1")).save(SITE / f"tiles/s/{n}_{k}.webp", quality=72, method=5)


if __name__ == "__main__":
    for n in sys.argv[1:] or JOBS: main(n)
