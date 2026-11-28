#!/bin/sh
# Re-renders the gym table's art with Blender 4.x and converts it for the web, into gym/
# Run from the repo root: sh tools/render-gym.sh [px_per_unit]
set -e
PPU=${1:-4}
export GYM_THEME=commercial GYM_LAYOUT=A
mkdir -p gym/art/out
python3 tools/make-gym.py
node tools/export-geom.js gym/index.html gym/art/geom.json
EGL_PLATFORM=surfaceless blender -b -P tools/gymmezz.py -- table gym/art/geom.json gym/art/out/table.png "$PPU"
for L in lo hi; do RAMP_LAYER=$L EGL_PLATFORM=surfaceless blender -b -P tools/gymmezz.py -- ramps gym/art/geom.json gym/art/out/ramps-$L.png "$PPU"; done
EGL_PLATFORM=surfaceless blender -b -P tools/gymmezz.py -- atlas gym/art/geom.json gym/art/out/atlas.png "$PPU"
(cd gym && python3 ../tools/webp.py art/out)
python3 tools/make-gym.py
echo "Done: gym/index.html and its art are up to date."
