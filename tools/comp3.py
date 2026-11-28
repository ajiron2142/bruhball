import sys
from PIL import Image, ImageFilter
S = sys.argv[1]; names = sys.argv[2:]
base = Image.open(f'{S}/mock/base.png'); parts = Image.open(f'{S}/rails/parts-cushion-jelly.png')
def shadow(L):
    a = L.split()[3].filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v*.42))
    sh = Image.new('RGBA', L.size, (20, 0, 40, 0)); sh.putalpha(a); out = Image.new('RGBA', L.size, (0, 0, 0, 0)); out.paste(sh, (20, 28), sh); return out
for r in names:
    L = Image.open(f'{S}/r3/rail-{r}.png'); c = base.copy(); c.alpha_composite(shadow(L)); c.alpha_composite(parts); c.alpha_composite(L)
    c.crop((0, 40, 960, 1300)).convert('RGB').save(f'{S}/mock3/rail-{r}.webp', quality=84)
    c.crop((0, 40, 960, 1300)).resize((480, 630)).save(f'{S}/mock3/prev-{r}.png')
