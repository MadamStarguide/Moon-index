# Moon Index

A Gemini Kinetics project.

One interactive page showing the whole Moon in 3D. Turn data layers on and off, and click any spot to see what it is like there.

## Status

- **Done:** the data catalogue (`data/layers.json`) and a first viewer page (`index.html`). The viewer lists every layer with an on/off switch and shows each layer's details.
- **Not yet:** the 3D Moon, the layer images, and the click-a-spot conditions panel.

## Layers

Each entry in `data/layers.json` has an agency, resolution, coverage, format, source, and status. Entries marked `verify: true` have a source that still needs to be confirmed.

Planned categories: topography, thermal (surface temperature), imagery, and surface material.

## Run the viewer

The page loads the catalogue with `fetch`, so it needs a local web server. From this folder:

    python3 -m http.server 8000

Then open http://localhost:8000 in a browser.

## Next steps

1. Confirm the `verify` sources.
2. Build preview images from the data we already have (LOLA 20 m south pole).
3. Add the 3D Moon view and the click-a-spot panel.
