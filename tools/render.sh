#!/bin/sh
# Re-renders all game art with Blender 4.x (no GPU needed) and converts it for the web.
# Needs: blender, python3 with Pillow, node. Run from the repo root: sh tools/render.sh [px_per_unit]
set -e
PPU=${1:-4}
mkdir -p art/out
node tools/export-geom.js index.html art/geom.json
EGL_PLATFORM=surfaceless blender -b -P tools/bbgame.py -- table art/geom.json art/out/table.png "$PPU"
for R in cable copper wire; do RAIL=$R EGL_PLATFORM=surfaceless blender -b -P tools/bbgame.py -- ramps art/geom.json art/out/ramps-$R.png "$PPU"; done
EGL_PLATFORM=surfaceless blender -b -P tools/bbgame.py -- atlas art/geom.json art/out/atlas.png "$PPU"
cp art/out/atlas.json art/atlas.json
python3 tools/webp.py art/out
echo "Done. Paste art/atlas.json into MAN in index.html if sprite cells changed."
