#!/bin/sh
# Re-renders the gas station table's art with Blender 4.x and converts it for the web, into gas/.
# Run from the repo root: sh tools/render-gas.sh [px_per_unit]
set -e
PPU=${1:-4}
mkdir -p gas/art/out
python3 tools/make-gas.py
node tools/export-geom.js gas/index.html gas/art/geom.json
EGL_PLATFORM=surfaceless blender -b -P tools/gasgame.py -- table gas/art/geom.json gas/art/out/table.png "$PPU"
for L in lo hi; do RAMP_LAYER=$L EGL_PLATFORM=surfaceless blender -b -P tools/gasgame.py -- ramps gas/art/geom.json gas/art/out/ramps-$L.png "$PPU"; done
EGL_PLATFORM=surfaceless blender -b -P tools/gasgame.py -- atlas gas/art/geom.json gas/art/out/atlas.png "$PPU"
(cd gas && python3 ../tools/webp.py art/out)
python3 tools/make-gas.py
echo "Done: gas/index.html and its art are up to date."
