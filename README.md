# Moon Index

A Gemini Kinetics project. Private until Madam says to publish.

One interactive page showing the whole Moon in 3D. Turn data layers on and off, and click any spot to see what it is like there and how to recreate it in a test chamber.

- `site/` is the page and its data files. Serve the folder with any static server, for example `python3 -m http.server -d site`.
- `pipeline/fetch.sh` downloads the NASA source files into `raw/` (about 2.8 GB, not committed).
- `pipeline/build.py` turns them into `site/data/`. Needs numpy, scipy, pandas, pillow, tifffile and imagecodecs.
- `DATASETS.md` lists each dataset, its size and its terms of use.
