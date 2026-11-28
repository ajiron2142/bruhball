# Converts the Blender renders to web files:
#   table.webp  - the playfield
#   ramps-lo.webp, ramps-hi.webp - the low and high ramps (clear plastic and wireform), each with
#                 its own baked shadow
#   atlas.webp  - the sprite sheet, and shadow.webp (soft shadows for every sprite)
import sys
from PIL import Image, ImageFilter, ImageChops
d = sys.argv[1]
import os
t = Image.open(f'{d}/table.png').convert('RGBA') if os.path.exists(f'{d}/table.png') else None
if os.path.exists(f'{d}/table.png'): t.convert('RGB').save('table.webp', quality=86, method=6)
import glob, os, json
# each ramp layer gets its own soft shadow, cast further the higher the ramp is, as if lit from the top-left;
# the game draws ramps-lo, then balls on it, then ramps-hi, so the high ramp's shadow falls on the low ramp too
geo = json.load(open('art/geom.json')); ppu = Image.open(f'{d}/table.png').size[0] / (geo['X_MAX'] - geo['X_MIN']) if os.path.exists(f'{d}/table.png') else 4
for L in ('lo', 'hi'):
    f = f'{d}/ramps-{L}.png'
    if not os.path.exists(f): continue
    r = Image.open(f).convert('RGBA'); k = max(R['h'] for R in geo['RAMPS'] if R.get('layer') == L) / 30
    ra = r.split()[3].filter(ImageFilter.GaussianBlur(ppu * (2 + k * 1.5))).point(lambda v: int(v * .45))
    sa = Image.new('L', r.size, 0); sa.paste(ra, (round(10 * k * ppu), round(14 * k * ppu)))
    out = Image.new('RGBA', r.size, (20, 0, 30, 0)); out.putalpha(sa); out.alpha_composite(r)
    out.save(f'ramps-{L}.webp', quality=88, method=6)
a = Image.open(f'{d}/atlas.png')
a.save('atlas.webp', quality=92, method=6)
al = a.split()[3].filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * .5))
sh = Image.new('RGBA', a.size, (20, 0, 30, 0)); sh.putalpha(al); sh.save('shadow.webp', quality=80, method=6)
