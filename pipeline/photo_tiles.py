"""Cut zoom-in photo tiles from the 6 GB LROC WAC 100 m mosaic without keeping it on disk.

site/tiles/a/ROW_COL.webp  whole Moon, 8 x 4 tiles of 45 degrees, 2048 px (667 m per pixel at the equator)
site/tiles/b/ROW_COL.webp  close-ups, 5.625-degree tiles, 1706 px (100 m per pixel), at landing sites and well-studied places
site/tiles/b.json         list of the close-up tiles

Brightness over areas wider than about 3 degrees is matched to site/data/color.jpg, so zooming in does not change the tone.
Steps: `read` downloads and shrinks, `cut` writes the tiles. Run papers.py first, because it decides which places count as well studied.
"""
import csv, json, math, re, sys, time, urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
RAW, SITE = ROOT / "raw/wac", ROOT / "site"
URL = "https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Lunar_LRO_LROC-WAC_Mosaic_global_100m_June2013.tif"
W, H, START, ROWS, COLS, STEP = 109164, 54582, 874303, 32, 64, 5.625


def wanted():
    """Close-up tiles within 35 km of each landing, and over each place with three or more studies (up to 60 km from its centre)."""
    js = (SITE / "app.js").read_text(encoding="utf8"); js = js[js.index("const SITES"):js.index("const LAB")]
    spots = [(float(a), float(b), 35) for a, b in re.findall(r'\["[^"]+",(-?[\d.]+),(-?[\d.]+),"\d{4}', js)]
    by = json.loads((SITE / "data/papers.json").read_text(encoding="utf8"))["by"]
    for p in csv.DictReader((SITE / "data/places.csv").open(encoding="utf8")):
        if by.get(p["name"], [0])[0] >= 3 and float(p["km"]) < 400: spots.append((float(p["lat"]), float(p["lon"]), min(float(p["km"]) / 2 + 8, 60)))
    out = set()
    for lat, lon, km in spots:
        dy = km / 30.32; dx = min(dy / max(math.cos(math.radians(lat)), .02), 180)
        for r in range(int((90 - min(lat + dy, 89.99)) / STEP), int((90 - max(lat - dy, -89.99)) / STEP) + 1):
            for c in range(math.floor((lon - dx + 180) / STEP), math.floor((lon + dx + 180) / STEP) + 1):
                if abs(lat) < 77:  # the page fades to its polar view beyond this
                    out.add((r, c % COLS))
    return out


def fetch(a, n):
    q = urllib.request.Request(URL, headers={"Range": f"bytes={a}-{a + n - 1}"})
    for t in range(4):
        try:
            with urllib.request.urlopen(q, timeout=60) as f: b = f.read()
            if len(b) == n: return b
        except OSError:
            if t == 3: raise
        time.sleep(1 + t)
    raise OSError("short read")


def band(job):
    r, cols = job
    if (RAW / f"{r}.npy").exists(): return r
    y0, y1 = round(r * H / ROWS), round((r + 1) * H / ROWS)
    a = np.frombuffer(fetch(START + y0 * W, (y1 - y0) * W), np.uint8).reshape(-1, W)
    for c in cols:
        x0, x1 = round(c * W / COLS), round((c + 1) * W / COLS)
        Image.fromarray(a[:, x0:x1]).resize((1706, 1706), Image.BILINEAR).save(RAW / f"{r}_{c}.png", compress_level=1)
    np.save(RAW / f"{r}.npy", np.asarray(Image.fromarray(a).resize((16384, 256), Image.BOX)))
    return r


def read():
    RAW.mkdir(parents=True, exist_ok=True); w = wanted()
    with ProcessPoolExecutor(6) as x: list(x.map(band, [(r, [c for q, c in w if q == r]) for r in range(ROWS)]))
    return dict(closeups=len(w))


def blur(a):
    """Gaussian-like blur of a 512 x 1024 map, about 3 degrees wide, wrapping in longitude."""
    from scipy.ndimage import gaussian_filter
    return gaussian_filter(a, 4, mode=("nearest", "wrap"))


def save(job):
    a, gain, box, path = job
    if isinstance(a, Path): a = np.asarray(Image.open(a))
    v = a * np.asarray(gain.resize(a.shape[::-1], Image.BICUBIC, box=box))
    v = np.where(v > 140, 140 + 105 * np.tanh((v - 140) / 105), v)  # roll off highlights so bright craters keep their detail
    Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)).save(path, quality=62, method=4)


def cut():
    big = np.concatenate([np.load(RAW / f"{r}.npy") for r in range(ROWS)])
    base = np.asarray(Image.open(SITE / "data/color.jpg").convert("L").resize((1024, 512), Image.BOX)).astype(float)
    small = np.asarray(Image.fromarray(big).resize((1024, 512), Image.BOX)).astype(float)
    gain = Image.fromarray(np.clip(blur(base) / np.maximum(blur(small), 4), .4, 3).astype(np.float32))

    for d in "ab": (SITE / "tiles" / d).mkdir(parents=True, exist_ok=True)
    jobs = [(big[r * 2048:(r + 1) * 2048, c * 2048:(c + 1) * 2048], gain, (c * 128, r * 128, c * 128 + 128, r * 128 + 128), SITE / f"tiles/a/{r}_{c}.webp") for r in range(4) for c in range(8)]
    names = sorted(f"{r}_{c}" for r, c in wanted())
    for n in names:
        r, c = map(int, n.split("_")); jobs.append((RAW / f"{n}.png", gain, (c * 16, r * 16, c * 16 + 16, r * 16 + 16), SITE / f"tiles/b/{n}.webp"))
    with ProcessPoolExecutor(4) as x: list(x.map(save, jobs, chunksize=2))
    (SITE / "tiles/b.json").write_text(json.dumps(names, separators=(",", ":")))
    return {d: [len(list((SITE / "tiles" / d).glob("*.webp"))), round(sum(f.stat().st_size for f in (SITE / "tiles" / d).glob("*.webp")) / 1e6, 1)] for d in "ab"}


if __name__ == "__main__":
    for s in sys.argv[1:] or ["read", "cut"]: print(s, json.dumps({"read": read, "cut": cut}[s]()), flush=True)
