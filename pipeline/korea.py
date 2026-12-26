"""A ShadowCam close-up of Cabeus B crater, from South Korea's Danuri orbiter (NASA's camera).

site/tiles/s/shc_cabeus.webp   6 km across at 5 m per pixel, from the center of NASA's ShadowCam controlled mosaic
                               cabeusb01 (2 and 3 September 2023, 10 am local lunar time)

The mosaic is 51 by 39 km. We read only the middle 1,200 by 1,200 pixels over HTTP, so no large file is kept.
The archive asks for this citation: Collins et al. 2026, Remote Sensing, doi 10.3390/rs18030525.
PDS data is public domain, so this tile is not in site/data/ask-first/.
"""
import os
import numpy as np
import rasterio
from PIL import Image
from rasterio.windows import Window
from apollo import SITE

URL = "https://pds.shadowcam.im-ldi.com/derived/cmosaic/cabeusb01/shadowcam_cmosaic_cabeusb01_p820s3048_winter_10am_5m_cog.tif"
LEFT_KM, TOP_KM, KM, N = -201.701, 141.251, 6.0, 1200  # polar stereographic km, as in app.js polar()


def run():
    os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif", GDAL_HTTP_MULTIRANGE="SERIAL", GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="NO", GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="3")
    with rasterio.open("/vsicurl/" + URL) as d:
        r0, c0 = d.height // 2 - N // 2, d.width // 2 - N // 2
        a = d.read(1, window=Window(c0, r0, N, N)).astype("f8")
    v = a[a > 0]; lo, hi = np.percentile(v, [1, 99.7])
    g = np.clip((a - lo) / (hi - lo), 0, 1) ** 0.6; g[a <= 0] = 0
    Image.fromarray((g * 255).astype("uint8")).save(SITE / "tiles/s/shc_cabeus.webp", quality=86, method=6)
    return dict(valid=round(float((a > 0).mean()), 3))


if __name__ == "__main__":
    print(run())
