"""Sample the 41 GB Kaguya FeO map (USGS, from JAXA data) into a half-degree grid without downloading it all.

Reads 4 of the 256 pixel rows in every half-degree band, so each cell is the median of about 1,000 of its 65,536 pixels.
The median matters: single image strips in the source read several wt% high.
Writes raw/kaguya_feo.npy: 200 x 720, 50 N to 50 S, 180 W first, wt% FeO.
"""
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

URL = "https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Lunar_MI_mineral_maps/Lunar_Kaguya_MIMap_MineralDeconv_FeOWeightPercent_50N50S.tif"
W, H, ROW = 184320, 51200, 184320 * 4


def get(a, n):
    r = urllib.request.Request(URL, headers={"Range": f"bytes={a}-{a + n - 1}"})
    for t in range(4):
        try:
            with urllib.request.urlopen(r, timeout=60) as f:
                assert f.status == 206
                b = f.read()
                assert len(b) == n
                return b, int(f.headers["Content-Range"].split("/")[1])
        except (OSError, AssertionError):
            if t == 3:
                raise


def tiff_strips():
    """Strip offsets from the (Big)TIFF directory, one strip per row."""
    head, _ = get(0, 16)
    e = "<" if head[:2] == b"II" else ">"
    big = int.from_bytes(head[2:4], "little" if e == "<" else "big") == 43
    u = lambda b: int.from_bytes(b, "little" if e == "<" else "big")
    ifd = u(head[8:16]) if big else u(head[4:8])
    cnt, size, w = (8, 20, 8) if big else (2, 12, 4)
    n = u(get(ifd, cnt)[0])
    d, _ = get(ifd + cnt, n * size)
    for i in range(n):
        t = d[i * size:(i + 1) * size]
        if u(t[:2]) == 273:
            typ, c, p = u(t[2:4]), u(t[4:4 + w]), u(t[4 + w:])
            k = {4: 4, 16: 8}[typ]
            assert c == H
            return np.frombuffer(get(p, c * k)[0], f"{e}u{k}"), e
    raise ValueError("no strips")


if __name__ == "__main__":
    off, e = tiff_strips()

    def band(i):
        v = np.stack([np.frombuffer(get(int(off[i * 256 + r]), ROW)[0], e + "f4").reshape(720, 256) for r in (32, 96, 160, 224)], 1).reshape(720, -1)
        return np.nanmedian(np.where((v > -1) & (v < 40), v, np.nan), 1)

    with ThreadPoolExecutor(12) as x:
        g = np.array(list(x.map(band, range(H // 256))))
    np.save(Path(__file__).resolve().parent.parent / "raw" / "kaguya_feo.npy", g)
    print(g.shape, "filled", np.isfinite(g).mean(), "wt%", np.nanpercentile(g, [0, 1, 50, 99, 100]))
