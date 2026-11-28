#!/bin/sh
# Re-renders the stonks table's art with Blender 4.x and converts it for the web, into stonks/
# Run from the repo root: sh tools/render-stonks.sh [px_per_unit]
set -e
PPU=${1:-4}
mkdir -p stonks/art/out
python3 tools/make-stonks.py
node tools/export-geom.js stonks/index.html stonks/art/geom.json
EGL_PLATFORM=surfaceless blender -b -P tools/stonkgame.py -- table stonks/art/geom.json stonks/art/out/table.png "$PPU"
for L in lo hi; do RAMP_LAYER=$L EGL_PLATFORM=surfaceless blender -b -P tools/stonkgame.py -- ramps stonks/art/geom.json stonks/art/out/ramps-$L.png "$PPU"; done
EGL_PLATFORM=surfaceless blender -b -P tools/stonkgame.py -- atlas stonks/art/geom.json stonks/art/out/atlas.png "$PPU"
(cd stonks && python3 ../tools/webp.py art/out)
python3 tools/make-stonks.py
echo "Done: stonks/index.html and its art are up to date."
