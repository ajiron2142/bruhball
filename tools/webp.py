# Converts the Blender renders to web files:
#   table.webp  - the playfield, with a soft shadow of the ramps baked in
#   ramps.webp  - the raised wire ramps, drawn over the balls on the floor
#   atlas.webp  - the sprite sheet, and shadow.webp (soft shadows for every sprite)
import sys
from PIL import Image, ImageFilter, ImageChops
d = sys.argv[1]
t = Image.open(f'{d}/table.png').convert('RGBA')
r = Image.open(f'{d}/ramps.png').convert('RGBA')
# ramp shadow: blurred ramp alpha, pushed down-right as if lit from the top-left
ra = r.split()[3].filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * .42))
sa = Image.new('L', r.size, 0); sa.paste(ra, (40, 56))
sh = Image.new('RGBA', r.size, (20, 0, 30, 0)); sh.putalpha(sa)
t.alpha_composite(sh)
t.convert('RGB').save('table.webp', quality=86, method=6)
r.save('ramps.webp', quality=90, method=6)
a = Image.open(f'{d}/atlas.png')
a.save('atlas.webp', quality=92, method=6)
al = a.split()[3].filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * .5))
sh = Image.new('RGBA', a.size, (20, 0, 30, 0)); sh.putalpha(al); sh.save('shadow.webp', quality=80, method=6)
