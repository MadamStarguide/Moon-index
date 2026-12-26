"""Chandrayaan-3's landing site: a close-up, and photos taken by the Pragyan rover.

site/tiles/s/ch3_3.webp             30.7 km wide, 7.5 m per pixel: NASA's 1 m photo map in the middle 12 km, the 100 m mosaic around it
site/tiles/s/ch3_2.webp              4.1 km wide, 1 m per pixel: NASA's photo map (LRO Narrow Angle Camera, NAC_DTM_VIKRAMSITE1)
site/data/ask-first/ch3_1.webp       1.0 km wide, 0.25 m per pixel: a 112 x 103 m piece of a Chandrayaan-2 photo (0.28 m per pixel) in the middle
site/data/ask-first/ch3/*.webp       Rover photos

India's files are on Figshare without a license (24762141 and 24762162, R. Sinha), so they stay out of git. ASK BEFORE GOING PUBLIC.
All photos from above were taken before the landing, so the lander is not in them.
India's photo is matched to NASA's by its pattern of shadows (score 0.55; the next best place scores 0.18), which moves it 16 m west and 15 m south.
"""
import json, math, re, urllib.request
import cv2, numpy as np, rasterio
from PIL import Image
from rasterio.windows import Window
from apollo import DTM, R, ROOT, SITE, inside, lay
from robots import base

RAW, ASK = ROOT / "raw/india", SITE / "data/ask-first"
LAT, LON = -69.3741, 32.32
SHOW = {  # file, what we see in it
    "NCBXXD32C3R0018000NNNN23238150238001_V1_1_L_rad": "A crater ahead of the rover, with small stones along its rim",
    "NCBXXGNHC3R0018000NNNN23242001701130_V1_1_R_rad": "The Vikram lander, seen from the rover",
    "NCBXXGNHC3R0018000NNNN23243001028071_V1_1_L_rad": "Rocks on open ground, with the lander on the horizon",
    "NCBXXGNHC3R0018000NNNN23243011125007_V1_1_R_rad": "Wheel tracks in the soil, with the lander on the horizon",
    "NCBXXD32C3R0018000NNNN23243174115008_V1_1_R_rad": "Soil pushed up by a wheel, and the rover's own shadow",
    "NCBXXGNHC3R0018000NNNN23244024927003_V1_1_L_rad": "A boulder close to the rover, with the lander far behind",
    "NCBXXKRUC3R0018000NNNN23243081710025_V1_1_L_rad": "Scattered stones on rolling ground"}


def figshare(n):
    RAW.mkdir(parents=True, exist_ok=True)
    for f in json.load(urllib.request.urlopen(f"https://api.figshare.com/v2/articles/{n}"))["files"]:
        p = RAW / ("ohrc.tif" if f["name"].endswith("822.tif") else f["name"])
        if not p.exists() and p.suffix in (".png", ".tif"): urllib.request.urlretrieve(f["download_url"], p)


def nasa(half=6144):
    """NASA's 1 m map, a square of 2 x half metres centred on the lander. Its own projection has north up here to within 0.02 degrees."""
    f = RAW / "ch3_1m.npy"
    if not f.exists():
        with rasterio.open(DTM + "VIKRAMSITE1/NAC_DTM_VIKRAMSITE1_M1442997156_100CM.PYR.TIF") as d:
            rho = R * (1 + math.sin(math.radians(69.3))) * math.tan(math.radians(90 + LAT) / 2); a = math.radians(LON - 32.3); c, r = int(rho * math.sin(a) - d.bounds.left), int(d.bounds.top - rho * math.cos(a))
            np.save(f, np.vstack([d.read(1, window=Window(c - half, r - half + i, 2 * half, 1024), boundless=True, fill_value=0) for i in range(0, 2 * half, 1024)]))
    return np.load(f)


def main():
    for n in (24762141, 24762162): figshare(n)
    near = nasa(); has = cv2.morphologyEx((near > 0).astype("u1") * 255, cv2.MORPH_CLOSE, np.ones((151, 151), "u1")); has = cv2.erode(has, np.ones((9, 9), "u1"))  # shadows are 0 too, so close the holes
    dark = ((near == 0) & (has > 0)).astype("u1") * 255; near = np.maximum(near, dark // 40); n = round(12288 / 7.5); small = lambda i: cv2.resize(i, (n, n), interpolation=cv2.INTER_AREA); pad = (4096 - n) // 2; wide = [cv2.copyMakeBorder(small(i), pad, 4096 - n - pad, pad, 4096 - n - pad, cv2.BORDER_CONSTANT) for i in (near, has, dark)]
    shade = lambda i, d: i * (1 - .9 * cv2.GaussianBlur(d, (0, 0), 1.2).astype("f4") / 255)
    out = {3: lay(wide[0], (wide[1] > 250).astype("u1") * 255, base(LAT, LON), 60, 48)[0]}; out[3] = shade(out[3], wide[2]); mid = slice(4096, 8192)
    out[2] = lay(near[mid, mid], has[mid, mid], inside(out[3], 4096, 1., 7.5), 120, 26)[0]; out[2] = shade(out[2], dark[mid, mid])
    with rasterio.open(RAW / "ohrc.tif") as d: a = d.read(1); kx, ky = d.res[0] * math.radians(1) * R * math.cos(math.radians(LAT)), d.res[1] * math.radians(1) * R
    under = inside(out[2], 4096, .25, 1.); w, h = round(a.shape[1] * kx / .25), round(a.shape[0] * ky / .25); x, y = 2048 + round(-21 / .25) - w // 2, 2048 - round(5.5 / .25) - h // 2  # middle of the photo, metres east and north of the lander
    top, ok = np.zeros((4096, 4096), "u1"), np.zeros((4096, 4096), "u1"); top[y:y + h, x:x + w] = cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC); ok[y + 4:y + h - 4, x + 4:x + w - 4] = 255
    out[1] = lay(top, ok, under, 24, 26)[0]; ASK.mkdir(exist_ok=True)
    for k, v in out.items(): Image.fromarray(v.clip(0, 255).astype("u1")).save(ASK / "ch3_1.webp" if k == 1 else SITE / f"tiles/s/ch3_{k}.webp", quality=74, method=5)
    (ASK / "ch3").mkdir(exist_ok=True); rows = []
    for i, (f, t) in enumerate(SHOW.items()):
        im = Image.open(RAW / f"{f}.png").convert("L"); im.save(ASK / f"ch3/{i}.webp", quality=80, method=5); y, d, hh, mm = re.search(r"NNNN(\d\d)(\d{3})(\d\d)(\d\d)", f).groups(); rows.append([i, 2000 + int(y), int(d), f"{hh}:{mm}", t])
    (ASK / "ch3.json").write_text(json.dumps(rows, separators=(",", ":"))); print({k: v.shape for k, v in out.items()}, rows[:2])


if __name__ == "__main__": main()
