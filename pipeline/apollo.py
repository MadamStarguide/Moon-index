"""Close-up photos of the six Apollo landing sites, in three nested squares centred on the lander.

site/tiles/s/NN_1.webp   1.0 km wide, 0.25 m per pixel: LRO's low passes of August and November 2011 (about 0.25 x 0.56 m on the ground)
site/tiles/s/NN_2.webp   4.1 km wide, 1 m per pixel: LRO photo maps, 0.5 to 1.2 m per pixel
site/tiles/s/NN_3.webp  30.7 km wide, 7.5 m per pixel: Japan's Kaguya Terrain Camera, 4 to 10 m per pixel (LRO photo maps for Apollo 16 and 17)
Where a photo does not reach the edge of its square, the next coarser one fills in, and the 100 m mosaic fills the widest square.

The low-pass photos have no map projection. Each one is placed with its corner coordinates, then matched feature by feature to the photo map.
Where the Sun stood on the other side, the photo is inverted for the matching only. Everything is then moved so that the lander sits at its published position.

Needs rasterio and opencv-python-headless. Reads only the windows it needs, about 700 MB in all.
"""
import json, math, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np, rasterio
from PIL import Image
from rasterio.transform import Affine
from rasterio.warp import Resampling, reproject
from rasterio.windows import Window

ROOT = Path(__file__).resolve().parent.parent
RAW, SITE = ROOT / "raw/apollo", ROOT / "site"
PDS = "/vsicurl/https://pds.mcp.nasa.gov/data/store/img/lunar_reconnaissance_orbiter/pds4/lroc/"
DTM = PDS + "lro-l-lroc-5-rdr/LROLRC_2001/EXTRAS/BROWSE/NAC_DTM/"
TC = "/vsicurl/https://astrogeo-ard.s3.us-west-2.amazonaws.com/moon/kaguya/terrain_camera/monoscopic/uncontrolled/"
R = 1737400
M = math.radians(1) * R  # metres per degree
# lat, lon of the lander; photo map; low-pass photo, archive volume, day; inverted for matching; lander found at (east, north) metres before the final shift
JOBS = {
    11: (.67416, 23.47314, "APOLLO11/NAC_DTM_APOLLO11_M150361817_50CM", "M175124932R", 1009, 2011309, True, (1.6, 0)),
    12: (-3.01239, -23.42157, "APOLLO12/NAC_DTM_APOLLO12_M120005333_50CM", "M168353795R", 1008, 2011231, False, (-12, -12)),
    14: (-3.64530, -17.47136, "APOLLO14/NAC_DTM_APOLLO14_M150633128_50CM", "M168319885L", 1008, 2011230, False, (-17, -17)),
    15: (26.13222, 3.63386, "APOLLO15/NAC_DTM_APOLLO15_M111571816_50CM", "M175252641R", 1009, 2011310, False, (-15, 5)),
    16: (-8.97301, 15.50019, "APOLLO16_2/NAC_DTM_APOLLO16_2_M152770233_50CM", "M175179080L", 1009, 2011310, True, (25, -11)),
    17: (20.19080, 30.77168, "APOLLO17/NAC_DTM_APOLLO17_MOSAIC_120CM", "M168000580R", 1008, 2011226, False, (14, 12)),
}
KAGUYA = {
    11: ["TC1S2B0_01_05504N007E0232", "TC1S2B0_01_05168N005E0237", "TC1S2B0_01_05674N012E0235"],
    12: ["TC1S2B0_01_05212S025E3370", "TC1S2B0_01_07112S031E3362", "TC1S2B0_01_05213S025E3359"],
    14: ["TC1S2B0_01_07106S042E3423", "TC1S2B0_01_07106S027E3424"],
    15: ["TC1S2B0_01_05522N265E0036", "TC1S2B0_01_05186N265E0040"],
}
MOSAIC = {16: "APOLLO16/NAC_DTM_APOLLO16_MOSAIC_2M", 17: "APOLLO17/NAC_DTM_APOLLO17_MOSAIC_5M"}  # Kaguya saw these two with the Sun almost down


def grid(size, px):
    g = (np.arange(size) - size / 2 + .5) * px
    return np.meshgrid(g, -g)  # metres east and north of the lander


def take(a, x, y, how=cv2.INTER_LINEAR): return cv2.remap(a, x.astype("f4"), y.astype("f4"), how, borderValue=0)


def cached(name, make):
    f = RAW / f"{name}.npz"
    if not f.exists(): RAW.mkdir(parents=True, exist_ok=True); np.savez(f, **make())
    return np.load(f)


def photo_map(n):
    lat, lon, path = JOBS[n][:3]
    def make():
        with rasterio.open(DTM + path + ".PYR.TIF") as d:
            ts = float(re.search(r"lat_ts=(-?[\d.]+)", d.crs.to_proj4()).group(1)); k = math.cos(math.radians(ts))
            c = (math.radians((lon + 360) % 360 - 180) * R * k * 1 - (d.bounds.left)) / d.res[0]; l = (d.bounds.top - math.radians(lat) * R) / d.res[1]; h = int(2300 / d.res[0])
            return dict(a=d.read(1, window=Window(int(c) - h, int(l) - h, 2 * h, 2 * h), boundless=True, fill_value=0), c=c - int(c) + h, l=l - int(l) + h, res=d.res[0], k=k / math.cos(math.radians(lat)))
    d = cached(f"map{n}", make); a, res = d["a"], float(d["res"])
    def at(E, N, px):
        x, y = d["c"] + E * d["k"] / res - .5, d["l"] - N / res - .5; b = cv2.GaussianBlur(a, (0, 0), px / res / 2.4) if px > res * 1.2 else a
        return take(b, x, y), take((a > 0).astype("u1") * 255, x, y)
    return at


def low_pass(n):
    lat, lon, _, name, vol, day = JOBS[n][:6]
    def make():
        t = urllib.request.urlopen(f"https://data.lroc.im-ldi.com/lroc/view_lroc/LRO-L-LROC-2-EDR-V1.0/{name}E", timeout=60).read().decode()
        t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)); g = lambda k: float(re.search(k + r" (-?[\d.]+)", t, re.I).group(1))
        cor = [(g(f"{a} {b} latitude"), (g(f"{a} {b} longitude") + 180) % 360 - 180) for a in ("upper", "lower") for b in ("left", "right")]
        with rasterio.open(PDS + f"lro-l-lroc-3-cdr/LROLRC_{vol}/EXTRAS/BROWSE/{day}/{name}C_pyr.tif") as d:
            l = int((cor[0][0] - lat) / (cor[0][0] - cor[2][0]) * d.height) - 3600
            return dict(a=d.read(1, window=Window(0, l, d.width, 7200)), l=l, cor=cor, h=d.height)
    d = cached(name, make); a, ((t, w0), (_, e0), (b, w1), (_, e1)), h = d["a"], d["cor"], int(d["h"]); W = a.shape[1]
    f = (t - lat) / (t - b); west, east = w0 + (w1 - w0) * f, e0 + (e1 - e0) * f; k = math.cos(math.radians(lat)); lean = ((w1 - w0) + (e1 - e0)) / 2 / (b - t) * k
    def at(E, N, how=cv2.INTER_LINEAR):  # by corner coordinates alone, which are good to a few hundred metres
        x = (lon - west) / (east - west) * W + W / ((east - west) * M * k) * (E - lean * N); y = f * h - int(d["l"]) - h / ((t - b) * M) * N
        return take(a, x, y, how), take((a > 0).astype("u1") * 255, x, y)
    return at


def match(a, b, near=4, sharp=.015):
    """Affine that takes pixels of a to pixels of b."""
    c, s = cv2.createCLAHE(3, (8, 8)), cv2.SIFT_create(12000, contrastThreshold=sharp)
    (k1, d1), (k2, d2) = (s.detectAndCompute(c.apply(i), cv2.erode((i > 0).astype("u1"), np.ones((15, 15), "u1"))) for i in (a, b))
    m = [p[0] for p in cv2.BFMatcher().knnMatch(d1, d2, 2) if len(p) == 2 and p[0].distance < .8 * p[1].distance]
    P, Q = np.float32([k1[x.queryIdx].pt for x in m]), np.float32([k2[x.trainIdx].pt for x in m])
    A, ok = cv2.estimateAffine2D(P, Q, ransacReprojThreshold=near, maxIters=20000, confidence=.999); ok = ok.ravel() > 0
    return A, int(ok.sum()), float(np.median(np.linalg.norm(P[ok] @ A[:, :2].T + A[:, 2] - Q[ok], axis=1)))


def drift(a, b, far=45, block=70):
    """Affine from a to b when the Sun may stand on opposite sides: compares how rough the ground is, not how bright."""
    def rough(i, ok): i = i.astype("f4"); d = np.abs(i - cv2.GaussianBlur(i, (0, 0), 3)); d = cv2.GaussianBlur(d, (0, 0), 1.2) * ok; return np.log1p(d / (d[ok > 0].mean() + 1e-6)).astype("f4")
    ok = cv2.erode((a > 0).astype("u1"), np.ones((13, 13), "u1")); p, q = rough(a, ok), rough(b, np.ones_like(ok)); P, Q = [], []
    ys, xs = np.nonzero(ok); y0, y1, x0, x1 = max(ys.min(), far), min(ys.max(), a.shape[0] - far), max(xs.min(), far), min(xs.max(), a.shape[1] - far)
    m = cv2.matchTemplate(q[y0 - far:y1 + far, x0 - far:x1 + far], p[y0:y1, x0:x1], cv2.TM_CCOEFF_NORMED); _, _, _, (dx, dy) = cv2.minMaxLoc(m); dx, dy, r = dx - far, dy - far, 12
    for y in range(y0, y1 - block, block // 2):
        for x in range(x0, x1 - block, block // 2):
            if ok[y:y + block, x:x + block].min() == 0 or min(y + dy, x + dx) < r or max(y + dy, x + dx) + block + r > a.shape[0]: continue
            t = cv2.matchTemplate(q[y + dy - r:y + dy + block + r, x + dx - r:x + dx + block + r], p[y:y + block, x:x + block], cv2.TM_CCOEFF_NORMED); _, v, _, (u, w) = cv2.minMaxLoc(t)
            if v > .35 and 0 < u < 2 * r and 0 < w < 2 * r: P.append((x, y)); Q.append((x + dx + u - r, y + dy + w - r))
    if len(P) < 8: return None, len(P), 0
    P, Q = np.float32(P), np.float32(Q); A, g = cv2.estimateAffinePartial2D(P, Q, ransacReprojThreshold=2.5, maxIters=5000); g = g.ravel() > 0
    return A, int(g.sum()) if abs(math.hypot(A[0, 0], A[1, 0]) - 1) < .04 else 0, float(np.median(np.linalg.norm(P[g] @ A[:, :2].T + A[:, 2] - Q[g], axis=1)))


def place(low, ref, n):
    """Affine from true metres to the metres of the corner coordinates, found at 1 m and then at 0.5 m."""
    T = np.eye(3)
    for px, size in ((1., 3000), (.5, 2400)):
        E, N = grid(size, px); X, Y = T[0, 0] * E + T[0, 1] * N + T[0, 2], T[1, 0] * E + T[1, 1] * N + T[1, 2]
        a, ok = low(X, Y); a = np.where(ok > 200, 255 - a if JOBS[n][6] else a, 0).astype("u1"); b = ref(E, N, px)[0]
        A, hits, err = match(a, b); print(f"Apollo {n}: {hits} matching features at {px} m, typical miss {err * px:.1f} m, stretch {A[0, 0]:.3f} {A[1, 1]:.3f}", flush=True)
        if hits < 14 or not .85 < A[0, 0] < 1.2 or not .95 < A[1, 1] < 1.05:
            if px == 1.: continue  # the finer pass can still succeed
            raise SystemExit(f"Apollo {n}: not enough matches")
        P = np.array([[px, 0, (.5 - size / 2) * px], [0, -px, (size / 2 - .5) * px], [0, 0, 1]])  # pixel to metres
        T = T @ P @ np.linalg.inv(np.vstack([A, [0, 0, 1]])) @ np.linalg.inv(P)
    return T


def wide(n, size=4096, px=7.5):
    """Kaguya photos over the 100 m mosaic. The mosaic sets the position and the overall brightness."""
    lat, lon = JOBS[n][:2]; E, N = grid(size, px); u, v = (lon + E / M / math.cos(math.radians(lat)) + 180) / 5.625, (90 - lat - N / M) / 5.625; base = np.zeros((size, size), "f4")
    for r in range(int(v.min()), int(v.max()) + 1):
        for c in range(int(u.min()), int(u.max()) + 1):
            f = SITE / f"tiles/b/{r}_{c}.webp"
            if f.exists(): t = np.asarray(Image.open(f).convert("L")).astype("f4"); q = (u >= c) & (u < c + 1) & (v >= r) & (v < r + 1); base[q] = cv2.remap(t, ((u - c) * 1706 - .5).astype("f4"), ((v - r) * 1706 - .5).astype("f4"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)[q]
    def read(x):
        def make():
            a = np.zeros((size, size), "f4"); T = Affine(px, 0, -size / 2 * px, 0, -px, math.radians(lat) * R + size / 2 * px)
            with rasterio.open(f"{TC}{x}/{x}.tif") as d: reproject(rasterio.band(d, 1), a, dst_transform=T, dst_crs=f"+proj=eqc +lat_ts={lat} +lat_0=0 +lon_0={lon} +R={R} +units=m +no_defs", resampling=Resampling.average if d.res[0] < px else Resampling.bilinear, src_nodata=d.nodata, dst_nodata=0)
            return dict(a=a)
        return cached(x + f"_{n}", make)["a"]
    def mosaic():
        a = np.zeros((size, size), "f4"); T = Affine(px, 0, -size / 2 * px, 0, -px, math.radians(lat) * R + size / 2 * px)
        with rasterio.open(DTM + MOSAIC[n] + ".TIF") as d: reproject(rasterio.band(d, 1), a, dst_transform=T, dst_crs=f"+proj=eqc +lat_ts={lat} +lat_0=0 +lon_0={lon} +R={R} +units=m +no_defs", resampling=Resampling.average if d.res[0] < px else Resampling.bilinear, src_nodata=0, dst_nodata=0)
        return dict(a=a)
    if n in MOSAIC: shots, names = [cached(f"mosaic{n}", mosaic)["a"]], [MOSAIC[n]]
    else:
        names = KAGUYA[n]
        with ThreadPoolExecutor(4) as ex: shots = list(ex.map(read, names))
    out, wt = base.copy(), np.zeros_like(base); small = cv2.resize(base, None, fx=.2, fy=.2, interpolation=cv2.INTER_AREA)
    for x, a in zip(names, shots):
        ok = a > (0 if n in MOSAIC else .15 * np.median(a[a > 0])); lo, hi = np.percentile(a[ok], (1, 99.5)); g = np.where(a > 0, np.clip((a - lo) / (hi - lo) * 240 + 8, 1, 255), 0).astype("u1")
        A, hits, err = (np.eye(2, 3), 99, 0) if n in MOSAIC else drift(cv2.resize(g, None, fx=.2, fy=.2, interpolation=cv2.INTER_AREA), small)
        good = hits >= 8; print(f"Apollo {n}: {x} {hits} matching blocks, typical miss {err * 37.5:.0f} m{'' if good else ', NOT USED'}", flush=True)
        if not good: continue
        B = A.copy(); B[:, 2] = (A[:, 2] + (A[:, :2] @ [-.4, -.4]) + .4) * 5; a, ok = cv2.warpAffine(a, B, (size, size)), cv2.warpAffine(ok.astype("u1") * 255, B, (size, size)); ok = cv2.erode(cv2.medianBlur(ok, 5), np.ones((9, 9), "u1")) > 250
        w = ok.astype("f4"); s = 90; ratio = cv2.GaussianBlur(base * w, (0, 0), s) / (cv2.GaussianBlur(a * w, (0, 0), s) + 1e-3)
        mid = np.median(ratio[ok]); t = np.clip(a * np.clip(ratio, .65 * mid, 1.5 * mid), 0, 255); f = np.clip(cv2.distanceTransform(ok.astype("u1"), cv2.DIST_L2, 5) / 60, 0, 1) * (1 - wt); out = out * (1 - f) + t * f; wt = np.maximum(wt, f)
    return out, wt


def inside(outer, size, px, OUT):
    """The part of a wider square that a narrower one covers."""
    k = px / OUT; c = outer.shape[0] / 2 - .5; g = ((np.arange(size) - size / 2 + .5) * k + c).astype("f4"); return cv2.remap(outer, *np.meshgrid(g, g), cv2.INTER_CUBIC)


def lay(top, ok, under, soft, spread):
    """Put a photo on a coarser one, matching the brightness and contrast over the shared ground."""
    q = ok > 250; v = top[q].astype("f4"); lo, hi = np.percentile(v, (.5, 99.95)); mid = float(np.median(v)); sd = float(np.std(np.clip(v, lo, hi)))
    x = (top.astype("f4") - mid) / sd * spread; x = np.where(x > 0, 95 * np.tanh(x / 95), 105 * np.tanh(x / 105)) + min(float(np.median(under[q])), 150)  # bright highlands need headroom
    f = np.clip((cv2.distanceTransform(q.astype("u1"), cv2.DIST_L2, 5) - 4) / soft, 0, 1); return np.clip(under * (1 - f) + x * f, 0, 255), f


def main(n):
    e, u = JOBS[n][7]; ref, low = photo_map(n), low_pass(n); T = place(low, ref, n); out = {}
    big, _ = wide(n); out[3] = big
    E, N = grid(4096, 1.); a, ok = ref(E + e, N + u, 1.); out[2], _ = lay(a, ok, inside(big, 4096, 1., 7.5), 120, 26)
    E, N = grid(4096, .25); E, N = E + e, N + u; a, ok = low(T[0, 0] * E + T[0, 1] * N + T[0, 2], T[1, 0] * E + T[1, 1] * N + T[1, 2], cv2.INTER_CUBIC); out[1], f = lay(a, ok, inside(out[2], 4096, .25, 1.), 160, 26)
    d = SITE / "tiles/s"; d.mkdir(exist_ok=True)
    for k, v in out.items(): Image.fromarray(v.clip(0, 255).astype("u1")).save(d / f"{n}_{k}.webp", quality=78 if k == 1 else 72, method=5)
    print(f"Apollo {n}: low pass covers {(f > .5).mean():.0%} of the innermost square", flush=True)


if __name__ == "__main__":
    for n in map(int, sys.argv[1:] or JOBS): main(n)
