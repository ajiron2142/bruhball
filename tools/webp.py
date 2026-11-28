# Converts the Blender renders to web files:
#   table.webp  - the playfield
#   ramps-<skin>.webp - the raised ramps for each rail skin (cable, copper, wire), with their soft
#                 shadow on the floor baked in, drawn over the balls on the floor
#   atlas.webp  - the sprite sheet, and shadow.webp (soft shadows for every sprite)
import sys
from PIL import Image, ImageFilter, ImageChops
d = sys.argv[1]
t = Image.open(f'{d}/table.png').convert('RGBA')
t.convert('RGB').save('table.webp', quality=86, method=6)
import glob, os
for f in sorted(glob.glob(f'{d}/ramps-*.png')):
    r = Image.open(f).convert('RGBA')
    # ramp shadow: blurred ramp alpha, pushed down-right as if lit from the top-left
    ra = r.split()[3].filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * .42))
    sa = Image.new('L', r.size, 0); sa.paste(ra, (40, 56))
    out = Image.new('RGBA', r.size, (20, 0, 30, 0)); out.putalpha(sa); out.alpha_composite(r)
    out.save(os.path.basename(f)[:-4] + '.webp', quality=88, method=6)
a = Image.open(f'{d}/atlas.png')
a.save('atlas.webp', quality=92, method=6)
al = a.split()[3].filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * .5))
sh = Image.new('RGBA', a.size, (20, 0, 30, 0)); sh.putalpha(al); sh.save('shadow.webp', quality=80, method=6)
