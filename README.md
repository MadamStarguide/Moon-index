# Moon Index

A Gemini Kinetics project. Private until Madam says to publish.

One interactive page showing the whole Moon in 3D. Turn data layers on and off, and click any spot to see what it is like there and how to recreate it in a test chamber.

- `site/` is the page and its data files. Serve the folder with any static server, for example `python3 -m http.server -d site`.
- `pipeline/fetch.sh` downloads the source files into `raw/` (about 7.4 GB, not committed). All of those come from US sites.
- `pipeline/kaguya_feo.py` samples Japan's 41 GB iron map without downloading all of it. `fetch.sh` runs it.
- `pipeline/build.py` turns them into `site/data/`. Needs numpy, scipy, pandas, pillow, tifffile and imagecodecs.
- `pipeline/papers_fetch.py` and `pipeline/papers.py` download paper records from OpenAlex and match them to places by title.
- `pipeline/photo_tiles.py` cuts the zoom-in photo tiles. Run it after `papers.py`.
- `pipeline/pole_tiles.py` makes the shaded views of the poles from NASA's polar height maps.
- `pipeline/apollo.py` makes the close-ups of the six Apollo sites from NASA and Kaguya photos. It needs `rasterio` and `opencv-python-headless`. Run it after `photo_tiles.py`.
- `pipeline/robots.py` makes the close-ups of four places where robot rovers drove. Run it after `apollo.py`.
- `pipeline/travel.py` makes the astronaut and rover paths from files in `raw/travel`. It needs `pyshp` and `opencv-python-headless`.
- `site/data/missions.json` holds the Apollo briefings, written by hand with a source for each highlight.
- `pipeline/more.py` makes the polar sunlight, boulder, geologic, gravity, crust, moonquake and radar maps and the radiation chart. It downloads about 2 GB into `raw/more` and needs `rasterio`, `openpyxl` and `py7zr`. Run it before `world.py`, which uses India's element maps from it.
- `pipeline/korea.py` makes the 6 km ShadowCam close-up of Cabeus B, read over HTTP from NASA's PDS archive.
- `pipeline/india.py` makes the Chandrayaan-3 close-up and the rover photos. The Indian files go to `site/data/ask-first/`.
- `pipeline/world.py` makes the maps from other countries' orbiters: minerals, water, magnetic field, rock chemistry, element ranks and temperature below the surface. It downloads about 9 GB into `raw/world` and also needs `rasterio` and `openpyxl`. The rock chemistry step reads Zenodo slowly on purpose and takes about 20 minutes.
- `site/data/ask-first/` holds data whose owners have not agreed to sharing. Git ignores it.
- `DATASETS.md` lists each dataset, its size, its terms of use, and whose permission is needed before this goes public.
