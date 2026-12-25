"""Shading tiles for the poles, from LOLA polar height maps (raw/poles/, polar stereographic, true scale at the pole).

site/tiles/p/SET_ROW_COL.webp  one tile, two grey images side by side: height gradient to the right, then gradient up the map
                               value = 128 + 127 * gradient, clipped at +-1
Sets: s960 and n960 cover 60 to 90 degrees at 960 m per pixel, s240 and n240 the same at 240 m, s80 and n80 cover 80 to 90 at 80 m, s40 and n40 cover 85 to 90 at 40 m.
In both maps x = rho sin(lon). Up is rho cos(lon) in the south and -rho cos(lon) in the north.
"""
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site/tiles/p"
SETS = {"s960": ("LDEM_60S_240M", 1940, 960, 1), "n960": ("LDEM_60N_240M", 1940, 960, 1), "s240": ("LDEM_60S_240M", 7760, 240, 4), "n240": ("LDEM_60N_240M", 7760, 240, 4), "s80": ("LDEM_80S_80M", 7600, 80, 4), "n80": ("LDEM_80N_80M", 7600, 80, 4), "s40": ("LDEM_85S_40M", 7584, 40, 4), "n40": ("LDEM_85N_40M", 7584, 40, 4)}


def check(name, z, n, m):
    """Correlation with the page's global height grid at 4,000 points, so a flipped or rotated map cannot slip through."""
    g = np.asarray(Image.open(ROOT / "site/data/height.png")).astype(float) - 10000
    i, j = np.random.default_rng(1).integers(n // 8, n - n // 8, (2, 4000))
    x, y = (j - (n - 1) / 2) * m / 1737400, ((n - 1) / 2 - i) * m / 1737400
    lat = 90 - 2 * np.degrees(np.arctan(np.hypot(x, y) / 2))
    lon = np.degrees(np.arctan2(x, y if name[0] == "s" else -y))
    lat = -lat if name[0] == "s" else lat
    h = g[np.clip(((90 - lat) * 8).astype(int), 0, 1439), np.clip(((lon + 180) * 8).astype(int), 0, 2879)]
    return float(np.corrcoef(h, z[i, j])[0, 1])


def build(name):
    f, n, m, k = SETS[name]
    z = np.fromfile(ROOT / f"raw/poles/{f}.IMG", "<i2").astype(np.float32) * .5
    q = round(len(z) ** .5); z = z.reshape(q, q)
    if q != n: z = z.reshape(n, q // n, n, q // n).mean((1, 3))
    r = check(name, z, n, m); assert r > .97, (name, r)
    dy, dx = np.gradient(z, m)
    enc = [np.clip(128.5 + 127 * d, 1, 255).astype(np.uint8) for d in (dx, -dy)]
    s = n // k
    for a in range(k):
        for b in range(k):
            Image.fromarray(np.hstack([e[a * s:(a + 1) * s, b * s:(b + 1) * s] for e in enc])).save(OUT / f"{name}_{a}_{b}.webp", quality=80, method=3)
    return name, round(r, 4), round(sum(p.stat().st_size for p in OUT.glob(f"{name}_*.webp")) / 1e6, 1), [float(z.min()), float(z.max())]


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as x:
        for r in x.map(build, SETS): print(json.dumps(r), flush=True)
