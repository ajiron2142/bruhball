# Converts the Blender renders to web files: table.webp, atlas.webp, and shadow.webp (soft shadows for every sprite).
import sys
from PIL import Image, ImageFilter
d = sys.argv[1]
Image.open(f'{d}/table.png').convert('RGB').save('table.webp', quality=86, method=6)
a = Image.open(f'{d}/atlas.png')
a.save('atlas.webp', quality=92, method=6)
al = a.split()[3].filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * .5))
sh = Image.new('RGBA', a.size, (20, 0, 30, 0)); sh.putalpha(al); sh.save('shadow.webp', quality=80, method=6)
