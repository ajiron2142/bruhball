# Sketches cleaner ramp layouts over the real table render, as flat diagrams (not final art).
import math, sys
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]
base = Image.open(f'{S}/mock/base.png').convert('RGBA'); base.alpha_composite(Image.open(f'{S}/rails/parts-cushion-jelly.png'))
K = 4  # supersample
def px(x, y): return ((x + 10)*2*K, (y + 40)*2*K)
def cr(pts, n=24):
    P = [pts[0]] + pts + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i-1], P[i], P[i+1], P[i+2]
        for t in range(n):
            t /= n; t2, t3 = t*t, t*t*t
            out.append(tuple(.5*((2*p1[k]) + (-p0[k] + p2[k])*t + (2*p0[k] - 5*p1[k] + 4*p2[k] - p3[k])*t2 + (-p0[k] + 3*p1[k] - 3*p2[k] + p3[k])*t3) for k in (0, 1)))
    out.append(pts[-1]); return out
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15*K)
except Exception: F = ImageFont.load_default()
def ramp(d, pts, col, label, end):
    c = cr(pts); P = [px(*p) for p in c]
    d.line(P, fill=(255, 255, 255, 235), width=50*K, joint='curve')
    d.line(P, fill=col + (215,), width=40*K, joint='curve')
    d.line(P, fill=(255, 255, 255, 120), width=4*K, joint='curve')
    for f in (.3, .55, .8):  # chevrons showing the direction of travel
        i = int(len(P)*f); (x0, y0), (x1, y1) = P[i - 2], P[i + 2]; a = math.atan2(y1 - y0, x1 - x0); x, y = P[i]; s = 12*K
        d.polygon([(x + math.cos(a)*s, y + math.sin(a)*s), (x + math.cos(a + 2.4)*s, y + math.sin(a + 2.4)*s), (x + math.cos(a - 2.4)*s, y + math.sin(a - 2.4)*s)], fill=(255, 255, 255, 255))
    for (x, y), t in ((P[0], label), (P[-1], end)):
        w = d.textlength(t, font=F); d.rounded_rectangle([x - w/2 - 8*K, y + 22*K, x + w/2 + 8*K, y + 46*K], 8*K, fill=(18, 8, 20, 230))
        d.text((x - w/2, y + 24*K), t, font=F, fill=(255, 255, 255, 255))
PINK, CYAN = (255, 95, 174), (64, 214, 255)
SEND_BIG = [(118, 276), (120, 170), (140, 92), (218, 50), (300, 64), (380, 96), (406, 170), (408, 300), (404, 440), (388, 530), (339, 591)]
L = {
 'A': [ (SEND_BIG[:1] and [(318, 276), (322, 176), (338, 102), (372, 76), (402, 104), (409, 200), (408, 360), (402, 470), (384, 540), (339, 591)], PINK, 'SEND IT', 'right inlane'),
        ([(118, 276), (112, 180), (98, 110), (66, 80), (38, 110), (32, 200), (44, 290)], CYAN, 'NUKE', 'microwave') ],
 'B': [ (SEND_BIG, PINK, 'SEND IT', 'right inlane') ],
 'C': [ (SEND_BIG, PINK, 'SEND IT', 'right inlane'),
        ([(318, 276), (320, 190), (300, 108), (218, 96), (150, 112), (146, 200), (120, 262), (60, 292)], CYAN, 'NUKE', 'microwave') ],
}
for k, rs in L.items():
    big = base.resize((base.width*K, base.height*K)); lay = Image.new('RGBA', big.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for pts, col, a, b in rs: ramp(d, pts, col, a, b)
    big.alpha_composite(lay); im = big.resize(base.size, Image.LANCZOS)
    im.crop((0, 40, 960, 1300)).convert('RGB').save(f'{S}/mock3/layout-{k}.webp', quality=84)
print('ok')
