"""Greybox shot maps, round 2, drawn in the game's own coordinates (the playable greybox's cabinet, slings and
flippers), so a picked map can be built as drawn. Same key as tools/shotmap.py: grey blocks, purple gym toys,
blue arrows for the left flipper, orange for the right, dashed green for where the ball goes next.
Usage: python3 tools/shotmap2.py <variant C|D|E|F|H> <out.png>   (needs Pillow)"""
import sys, math, textwrap
from PIL import Image, ImageDraw, ImageFont

SS = 2
SC = 1.62                   # px per table unit
OX, OY = 36, 104
W, H = 1880, 1300
F = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
def font(sz, w='Medium'): return ImageFont.truetype(F % w, int(sz * SS))
BG, PF, WALL, BLOCK, RAMP, INK, MUTED = '#f3f2ee', '#e4e3de', '#5d6068', '#9b9ea6', '#c4c7ce', '#1d1f24', '#5c6068'
TOY, LCOL, RCOL, RET, LOFT, LAMP = '#8a4fd6', '#2f6fde', '#e06a1f', '#2e9e5b', '#d6d1c4', '#e9c46a'

img = Image.new('RGB', (W * SS, H * SS), BG); d = ImageDraw.Draw(img)
def P(x, y): return ((OX + x * SC) * SS, (OY + y * SC) * SS)
def poly(pts, fill, outline=None, w=2): d.polygon([P(*p) for p in pts], fill=fill, outline=outline, width=w * SS)
def line(pts, col, w, dash=None):
    pts = [P(*p) for p in pts]
    if not dash: d.line(pts, fill=col, width=int(w * SS), joint='curve'); return
    on, off = dash[0] * SS, dash[1] * SS
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); t = 0
        while t < L:
            t1 = min(L, t + on); d.line([(x0 + (x1 - x0) * t / L, y0 + (y1 - y0) * t / L), (x0 + (x1 - x0) * t1 / L, y0 + (y1 - y0) * t1 / L)], fill=col, width=int(w * SS)); t += on + off
def bez(a, c, b, n=40): return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]) for t in (i / n for i in range(n + 1))]
def catmull(P0, n=12):
    pts = [P0[0]] + P0 + [P0[-1]]; out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    return out + [P0[-1]]
def head(a, b, col, s=9):
    ang = math.atan2(b[1] - a[1], b[0] - a[0]); x, y = b
    poly([(x, y), (x - s * math.cos(ang - .45), y - s * math.sin(ang - .45)), (x - s * math.cos(ang + .45), y - s * math.sin(ang + .45))], col)
def arrow(a, b, col, bend=0, w=3.2):
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy)
    pts = bez(a, (mx - dy / L * bend, my + dx / L * bend), b); line(pts[:-2], col, w); head(pts[-4], pts[-1], col)
def ret(pts, smooth=True):
    if smooth and len(pts) > 2: pts = catmull(pts)
    else: pts = [(a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12) for a, b in zip(pts, pts[1:]) for k in range(12)] + [pts[-1]]
    line(pts[:-3], RET, 3, (9, 7)); head(pts[-4], pts[-1], RET, 8)
def text(x, y, s, sz=11, col=INK, w='SemiBold', anchor='mm'): d.text(P(x, y), s, fill=col, font=font(sz * SC / 1.75 * 1.3, w), anchor=anchor)
def itext(x, y, s, sz=15, col=INK, w='Medium', anchor='la'): d.text((x * SS, y * SS), s, fill=col, font=font(sz, w), anchor=anchor)
def badge(x, y, n):
    r = 9 * SC / 1.75; cx, cy = P(x, y); d.ellipse([cx - r * SS, cy - r * SS, cx + r * SS, cy + r * SS], fill=INK); text(x, y + .5, str(n), 8, '#ffffff', 'Bold')
def rect(x0, y0, x1, y1, fill=BLOCK, label=None, lc='#ffffff', sz=9): poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill); label and text((x0 + x1) / 2, (y0 + y1) / 2, label, sz, lc)
def circle(x, y, r, fill=BLOCK, label=None, lc='#ffffff', sz=8):
    cx, cy = P(x, y); R = r * SC * SS; d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=fill); label and text(x, y, label, sz, lc)
def ramp(pts, label=None, w=28, lab_at=.5):
    """A ramp drawn as one clean strip: its side rails run right down to the floor, with no guide posts at the mouth."""
    pts = catmull(pts); line(pts, '#8f939c', w + 4); line(pts, RAMP, w)
    for k in range(6, len(pts) - 4, 9): head(pts[k - 2], pts[k], '#9fa3ab', 6)
    if label: x, y = pts[int(len(pts) * lab_at)]; text(x, y, label, 9, INK, 'Bold')
def lamp(x, y, ang, col=LAMP):
    """An insert arrow on the playfield floor, pointing at the shot it lights."""
    a = math.radians(ang); s = 9
    pts = [(x + math.cos(a) * s, y + math.sin(a) * s), (x + math.cos(a + 2.5) * s, y + math.sin(a + 2.5) * s), (x + math.cos(a - 2.5) * s, y + math.sin(a - 2.5) * s)]
    poly(pts, col, '#b8952e', 1)

# ---------------------------------------------------------------- cabinet: the playable greybox's walls, slings and flippers
XL, XLANE, XR = 12, 424, 448
def arc(cx, cy, r, a0, a1, n=22): return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
ARC = arc(102, 110, 90, math.pi, 1.5 * math.pi) + arc(358, 110, 90, 1.5 * math.pi, 2 * math.pi)
def cabinet():
    poly([(XL - 12, 700), (XL - 12, 110)] + [(x, y - 12) for x, y in ARC] + [(XR + 12, 110), (XR + 12, 700)], WALL)
    poly([(XL, 690), (XL, 110)] + ARC + [(XR, 110), (XR, 690)], PF)
    rect(XLANE, 140, XR, 690, '#d3d2cc'); line([(XLANE, 672), (XLANE, 140)], WALL, 3); text(436, 600, 'PLUNGER', 7, MUTED, 'Bold')
    for m in ((lambda x: x), (lambda x: 436 - x)):
        line([(m(40), 468), (m(40), 574), (m(158), 634)], WALL, 4)
        poly([(m(54), 488), (m(54), 552), (m(118), 585)], BLOCK)
    for px, a in ((168, .5), (268, math.pi - .5)):
        line([(px, 640), (px + 42 * math.cos(a), 640 + 42 * math.sin(a))], '#3b3e45', 12); circle(px, 640, 6, '#3b3e45')
    for x in (97, 339): circle(x, 597, 4, '#bdbbb4')
    text(218, 684, 'DRAIN', 9, MUTED, 'Bold'); text(26, 650, 'OUT', 7, MUTED, 'Bold'); text(410, 650, 'OUT', 7, MUTED, 'Bold')
LF, RF = (186, 628), (250, 628)

def lower_half():
    """Shared by both maps: the lower half gets its own toys, so the table reads full top to bottom."""
    # DEADLIFT: three drop plates across the front of the treadmill. Drop them all to open the run to LUNK.
    for i in range(3): rect(190 + i * 19, 424, 205 + i * 19, 432, '#6e7079')
    text(218, 444, 'DEADLIFT (drop)', 8, INK, 'Bold')
    # speed bag (left) and kettlebell (right) hang off the side walls, where lane rejects and pop spill come down
    line([(XL, 396), (52, 396)], TOY, 3); circle(64, 396, 12, TOY, 'BAG', sz=7)
    line([(XLANE, 380), (372, 404)], TOY, 3); circle(366, 408, 13, TOY, 'BELL', sz=7)
    text(64, 418, 'SPEED BAG', 7, TOY, 'Bold'); text(368, 432, 'KETTLEBELL', 7, TOY, 'Bold')
    # kickback in the left outlane
    rect(16, 600, 36, 612, '#2e9e5b'); text(26, 622, 'SPOTTER', 6, '#2e9e5b', 'Bold')
    # insert arrows in front of every shot
    for x, y, a in ((60, 372, -100), (128, 380, -98), (218, 400, -90), (308, 380, -82), (376, 372, -80), (218, 470, -90), (64, 436, -90), (366, 452, -90)): lamp(x, y, a)

def common_floor():
    # treadmill: centre, LUNK at the top of the belt
    rect(196, 252, 240, 372, TOY); text(218, 312, 'TREAD', 8, '#ffffff', 'Bold')
    for k in range(4): text(218, 268 + k * 26, '▼', 7, '#e8dcff', 'Bold')
    rect(194, 240, 242, 252, '#c0392b', 'LUNK', sz=7)

# ---------------------------------------------------------------- shared shapes, mirrored about the centre line
M = lambda x: 436 - x
def both(fn): fn(lambda x: x); fn(M)
# the aim points stay where greybox B put them: SLED and R LANE at the flipper tips, LEG DAY and BULK just inside
SLED_X, LEG_X = 44, 114          # lane centre, ramp mouth centre (mirrored for R LANE and BULK)
def side_lanes(top, names=('SLED', 'R LANE')):
    for m, nm in ((lambda x: x), names[0]), ((M), names[1]):
        line([(m(SLED_X), 346), (m(SLED_X), top)], '#c9ccd2', 56)
        line([(m(76), 346), (m(76), top + 30)], WALL, 3)
        text(m(SLED_X), 358, nm, 8, INK, 'Bold')

# ---------------------------------------------------------------- variant C: two lofts, each with two ways up
def variant_c():
    cabinet()
    # two small lofts in the back corners instead of one long deck; each floor tips hard toward a chute into the pops
    for m in ((lambda x: x), M):
        poly([(m(x), y) for x, y in arc(102, 110, 90, math.pi, 1.5 * math.pi)] + [(m(150), 20), (m(150), 180), (m(XL), 180)], LOFT)
        rect(min(m(146), m(156)), 118, max(m(146), m(156)), 168, '#8f939c')
        for k in range(3): head((m(52 + 30 * k), 150), (m(64 + 30 * k), 150), '#b8ae95', 7)
    text(84, 132, 'SQUAT LOFT', 7, MUTED, 'Bold'); text(352, 132, 'CARDIO LOFT', 7, MUTED, 'Bold')
    text(151, 108, 'CHUTE', 6, MUTED, 'Bold'); text(285, 108, 'CHUTE', 6, MUTED, 'Bold')
    rect(36, 70, 72, 80, TOY); text(54, 60, 'PR BELL', 7, TOY, 'Bold')
    rect(364, 70, 400, 78, TOY); text(382, 60, 'ROWER', 7, TOY, 'Bold'); text(382, 90, 'spinner', 6, TOY, 'Medium')
    # open main floor between the lofts: GAIN lanes and three pops
    for i, c in enumerate('GAIN'): rect(170 + i * 28, 34, 178 + i * 28, 60, BLOCK); text(188 + i * 28, 70, c, 8, INK, 'Bold')
    for x, y in ((190, 132), (246, 132), (218, 178)): circle(x, y, 15, BLOCK, 'POP', sz=7)
    common_floor()
    side_lanes(182)
    # each ramp rises straight from its mouth, then sweeps out in one curve onto its own side's loft: two mirrored horns
    for m, nm in ((lambda x: x), 'LEG DAY'), (M, 'BULK'):
        ramp([(m(LEG_X), 346), (m(LEG_X), 272), (m(110), 228), (m(96), 196), (m(78), 172)], nm, lab_at=.3)
    lower_half()
    ret([(156, 146), (174, 140), (186, 148)], False); ret([(280, 146), (262, 140), (250, 148)], False)
    ret([(218, 238), (218, 198)], False)
    ret([(30, 340), (40, 362), (52, 384)], False); ret([(406, 340), (396, 368), (380, 392)], False)
    for tgt, bend in (((M(SLED_X), 350), -36), ((M(LEG_X), 350), -12), ((228, 436), 0)): arrow(LF, tgt, LCOL, bend)
    for tgt, bend in (((SLED_X, 350), 36), ((LEG_X, 350), 12), ((208, 436), 0)): arrow(RF, tgt, RCOL, bend)
    for n, (x, y) in enumerate(((SLED_X, 374), (LEG_X, 370), (218, 458), (M(LEG_X), 370), (M(SLED_X), 374), (54, 92), (382, 104), (82, 396), (366, 386)), 1): badge(x, y, n)
    return [
        ('1', 'SLED lane, onto the SQUAT LOFT', 'Right flipper', 'Up the left side onto the left loft. A short shot falls back down onto the speed bag.'),
        ('2', 'LEG DAY ramp, onto the SQUAT LOFT', 'Right flipper', 'Straight up from its mouth, then one sweep out to the left loft. Its rails run down to the floor: no posts at the mouth.'),
        ('3', 'DEADLIFT plates, then the treadmill', 'Either flipper', 'Drop all three plates to open the treadmill. A clean, hard run up the belt hits LUNK for LUNK ALARM; a weak one is carried back down.'),
        ('4', 'BULK ramp, onto the CARDIO LOFT', 'Left flipper', 'The mirror image of LEG DAY. LEG DAY then BULK (or the other way) is a SUPERSET.'),
        ('5', 'R LANE, onto the CARDIO LOFT', 'Left flipper', 'Up the right side. A short shot falls back onto the kettlebell. The plunger feeds this loft too.'),
        ('6', 'PR BELL (squat loft)', 'Up top', 'Ring it from the loft. Each loft is small and tips hard toward its chute, so the ball drops into the pops in about a second.'),
        ('7', 'ROWER spinner (cardio loft)', 'Up top', 'Spins as the ball crosses the loft; fast spins count strokes.'),
        ('8', 'SPEED BAG', 'Lower left', 'Hangs off the left wall where SLED rejects and pop spill come down, and punches the ball back. 4 quick hits is a FLURRY.'),
        ('9', 'KETTLEBELL', 'Lower right', 'Swings off the right wall the same way. Floor lamps show which shots are lit, and the left outlane has a SPOTTER kickback.'),
    ]

# ---------------------------------------------------------------- variant D: one open floor, one orbit, two framing ramps
def variant_d():
    cabinet()
    # orbit: one clean arch that follows the cabinet's own curve, from the SLED lane round to the R LANE
    loop = [(SLED_X, 346), (SLED_X, 140)] + arc(102, 110, 58, math.pi, 1.5 * math.pi) + arc(334, 110, 58, 1.5 * math.pi, 2 * math.pi) + [(M(SLED_X), 140), (M(SLED_X), 346)]
    line(loop, '#c9ccd2', 56)
    inner = [(76, 346), (76, 140)] + arc(102, 110, 26, math.pi + .26, 1.5 * math.pi) + arc(334, 110, 26, 1.5 * math.pi, 2 * math.pi - .26) + [(360, 140), (360, 346)]
    line(inner, WALL, 3)
    text(SLED_X, 358, 'L ORBIT', 8, INK, 'Bold'); text(M(SLED_X), 358, 'R ORBIT', 8, INK, 'Bold')
    rect(24, 236, 64, 244, TOY); text(SLED_X, 226, 'CURL', 7, TOY, 'Bold'); text(SLED_X, 254, 'spinner', 6, TOY, 'Medium')
    # inside the arch: GAIN lanes and pops, then the treadmill
    for i, c in enumerate('GAIN'): rect(170 + i * 28, 96, 178 + i * 28, 118, BLOCK); text(188 + i * 28, 128, c, 8, INK, 'Bold')
    for x, y in ((190, 168), (246, 168), (218, 210)): circle(x, y, 14, BLOCK, 'POP', sz=7)
    common_floor()
    # LEG DAY and BULK: mirrored ramps that rise inside the orbit and fall back down the outside as wire rails,
    # framing the whole table. Each lands in its own side's inlane, which feeds the other ramp's flipper.
    for m, nm in ((lambda x: x), 'LEG DAY'), (M, 'BULK'):
        ramp([(m(LEG_X), 346), (m(LEG_X), 250), (m(124), 190), (m(150), 156)], nm, lab_at=.3)
        rail = catmull([(m(150), 156), (m(130), 128), (m(90), 120), (m(30), 160), (m(22), 260), (m(22), 420), (m(30), 520), (m(50), 566)])
        line(rail, '#aeb2ba', 7)
    lower_half()
    for m in ((lambda x: x), M):
        ret([(m(150), 156), (m(130), 128), (m(90), 120), (m(30), 160), (m(22), 260), (m(22), 420), (m(30), 520), (m(50), 566)])
    ret([(218, 238), (218, 226)], False)
    for tgt, bend in (((M(SLED_X), 350), -36), ((M(LEG_X), 350), -12), ((228, 436), 0)): arrow(LF, tgt, LCOL, bend)
    for tgt, bend in (((SLED_X, 350), 36), ((LEG_X, 350), 12), ((208, 436), 0)): arrow(RF, tgt, RCOL, bend)
    for n, (x, y) in enumerate(((SLED_X, 374), (LEG_X, 370), (218, 458), (M(LEG_X), 370), (M(SLED_X), 374), (82, 396), (366, 386)), 1): badge(x, y, n)
    return [
        ('1', 'Left orbit through the CURL spinner', 'Right flipper', 'One arch round the whole top and down the right side, back to the flippers in about two seconds. Back-to-back orbits are CURLS.'),
        ('2', 'LEG DAY ramp', 'Right flipper', 'Rises inside the orbit, then a wire rail runs back down the left wall to the LEFT inlane, set up for BULK. No posts at the mouth.'),
        ('3', 'DEADLIFT plates, then the treadmill', 'Either flipper', 'Drop all three plates to open the treadmill. A clean, hard run hits LUNK for LUNK ALARM.'),
        ('4', 'BULK ramp', 'Left flipper', 'The mirror image: rail down the right wall to the RIGHT inlane, set up for LEG DAY. The two ramps chained are a SUPERSET.'),
        ('5', 'Right orbit', 'Left flipper', 'The same arch the other way.'),
        ('6', 'SPEED BAG', 'Lower left', 'Off the left wall, where orbit and pop spill comes down. 4 quick hits is a FLURRY.'),
        ('7', 'KETTLEBELL', 'Lower right', 'Swings off the right wall. Floor lamps show lit shots. One floor and nothing to wait for: every shot comes straight back.'),
    ]

# ---------------------------------------------------------------- variant E: balanced, not mirrored
def variant_e():
    """One loft on the left with LEG DAY wrapping up and round it; the right side is the treadmill lane and a short
    BULK ramp into a scoop. The weight is even, the pieces are not."""
    cabinet()
    # left: the squat loft, tipped toward its chute into the pops
    poly(arc(102, 110, 90, math.pi, 1.5 * math.pi) + [(150, 20), (150, 186), (XL, 186)], LOFT)
    rect(146, 118, 156, 172, '#8f939c'); text(151, 108, 'CHUTE', 6, MUTED, 'Bold')
    for k in range(3): head((52 + 30 * k, 158), (64 + 30 * k, 158), '#b8ae95', 7)
    text(84, 140, 'SQUAT LOFT', 7, MUTED, 'Bold')
    rect(48, 92, 84, 102, TOY); text(66, 82, 'PR BELL', 7, TOY, 'Bold')
    # top centre-right: GAIN lanes and the pops sit a little right of centre, opposite the loft
    for i, c in enumerate('GAIN'): rect(196 + i * 28, 34, 204 + i * 28, 60, BLOCK); text(214 + i * 28, 70, c, 8, INK, 'Bold')
    for x, y in ((214, 132), (270, 124), (250, 182)): circle(x, y, 15, BLOCK, 'POP', sz=7)
    # left lane up onto the loft
    line([(SLED_X, 346), (SLED_X, 190)], '#c9ccd2', 56); line([(76, 346), (76, 216)], WALL, 3); text(SLED_X, 358, 'SLED', 8, INK, 'Bold')
    # LEG DAY: climbs, wraps up and round the back of the loft, and rails down the left wall to the left inlane
    ramp([(LEG_X, 346), (LEG_X, 262), (126, 200), (150, 150), (148, 96)], 'LEG DAY', lab_at=.25)
    wrap = catmull([(148, 96), (126, 50), (76, 36), (34, 70), (22, 150), (20, 300), (24, 460), (46, 566)])
    line(wrap, '#aeb2ba', 7)
    # right: the TREADMILL is the right lane. Its belt runs down, against the ball.
    poly([(362, 346), (418, 346), (418, 172), (362, 172)], TOY)
    for k in range(5): text(390, 190 + k * 28, '▼', 8, '#e8dcff', 'Bold')
    text(390, 330, 'TREADMILL', 7, '#ffffff', 'Bold'); line([(360, 346), (360, 176)], WALL, 3)
    line([(418, 172), (396, 120), (350, 86), (306, 72)], '#c9ccd2', 30)
    rect(372, 300, 408, 308, LAMP); text(390, 290, 'PACER', 6, INK, 'Bold')
    # BULK: a short, steep ramp into the PRE-WORKOUT scoop
    ramp([(M(LEG_X), 346), (M(LEG_X), 270), (326, 226)], 'BULK', lab_at=.4)
    circle(326, 214, 12, '#3b3e45', 'SCOOP', sz=6); text(326, 236, 'PRE-WORKOUT', 6, INK, 'Bold')
    # centre: the deadlift bank with LUNK standing behind it, open floor around both
    for i in range(3): rect(190 + i * 19, 412, 205 + i * 19, 420, '#6e7079')
    text(218, 402, 'DEADLIFT (drop)', 8, INK, 'Bold')
    rect(198, 300, 238, 310, '#c0392b', 'LUNK', sz=7)
    # lower half
    line([(XL, 396), (52, 396)], TOY, 3); circle(64, 396, 12, TOY, 'BAG', sz=7); text(64, 418, 'SPEED BAG', 7, TOY, 'Bold')
    rect(382, 400, 410, 470, '#cfd1d6'); circle(396, 456, 8, '#3b3e45'); rect(380, 392, 412, 400, TOY); text(396, 482, 'BENCH', 7, TOY, 'Bold')
    rect(16, 600, 36, 612, '#2e9e5b'); text(26, 622, 'SPOTTER', 6, '#2e9e5b', 'Bold')
    for x, y, a in ((60, 372, -100), (128, 380, -98), (218, 450, -90), (308, 380, -82), (390, 372, -84), (64, 436, -90)): lamp(x, y, a)
    # where the ball goes next
    ret([(148, 96), (126, 50), (76, 36), (34, 70), (22, 150), (20, 300), (24, 460), (46, 566)])
    ret([(156, 146), (176, 140), (198, 136)], False)
    ret([(306, 72), (270, 96), (256, 106)], False)
    ret([(326, 202), (300, 186), (266, 182)], False)
    ret([(218, 296), (218, 200)], False)
    for tgt, bend in (((390, 350), -36), ((M(LEG_X), 350), -12), ((228, 424), 0)): arrow(LF, tgt, LCOL, bend)
    for tgt, bend in (((SLED_X, 350), 36), ((LEG_X, 350), 12), ((208, 424), 0)): arrow(RF, tgt, RCOL, bend)
    for n, (x, y) in enumerate(((SLED_X, 374), (LEG_X, 370), (252, 444), (M(LEG_X), 370), (390, 374), (66, 114), (82, 396), (368, 436)), 1): badge(x, y, n)
    return [
        ('1', 'SLED lane, onto the SQUAT LOFT', 'Right flipper', 'Up the left side onto the loft, which tips hard toward its chute: back in the pops in about a second. A short shot falls back onto the speed bag.'),
        ('2', 'LEG DAY ramp, up and round', 'Right flipper', 'The one big wireform: it climbs, wraps round the back of the loft and rails all the way down the left wall to the LEFT inlane, set up for BULK.'),
        ('3', 'DEADLIFT plates, then LUNK', 'Either flipper', 'Drop all three plates and LUNK stands behind them in the open. Hit it for LUNK ALARM; the ball carries on up into the pops.'),
        ('4', 'BULK ramp into the PRE-WORKOUT scoop', 'Left flipper', 'Short and steep. The scoop holds the ball a beat, then kicks it into the pops. BULK then LEG DAY is a SUPERSET.'),
        ('5', 'TREADMILL lane (right side)', 'Left flipper', 'The belt runs down, against the ball: only a clean, hard shot gets to the top and round into the GAIN lanes. Light PACER and the belt flips to run with you for a while: easy, fast laps for MILES.'),
        ('6', 'PR BELL (on the loft)', 'Up top', 'Ring it from the loft.'),
        ('7', 'SPEED BAG', 'Lower left', 'Off the left wall, under the SLED lane. Punches the ball back; 4 quick hits is a FLURRY and lights PACER.'),
        ('8', 'BENCH (captive ball)', 'Lower right', 'A captive ball in a short slot above the right sling. Each knock up the slot is a rep; 10 is a BENCH PR. Floor lamps show lit shots, and the left outlane has a SPOTTER kickback.'),
    ]

# ---------------------------------------------------------------- variant F: orbits, crossing ramps, pops in the line of fire
def variant_f():
    """No treadmill and no loft. Two orbit lanes join over the top, the two ramps cross over the pops, and the pops,
    plates and LUNK all sit right on flipper lines. Each ramp's mouth is one solid block with its lane wall."""
    cabinet()
    # the orbit: a playfield lane up one side, round under the cabinet roof and down the other (no ramp, no box)
    orbit = catmull([(SLED_X, 346), (SLED_X, 190), (40, 120), (62, 58), (120, 30), (218, 25), (316, 30), (374, 58), (396, 120), (392, 190), (M(SLED_X), 346)])
    line(orbit, '#dcdee2', 40)
    line(orbit, MUTED, 1.5, (5, 5))
    line([(76, 346), (76, 186)], WALL, 3); line([(360, 346), (360, 186)], WALL, 3)
    text(SLED_X, 358, 'SLED', 8, INK, 'Bold'); text(M(SLED_X), 358, 'SPIN', 8, INK, 'Bold')
    # SPIN BIKE: a spinner across the right lane
    rect(370, 246, 414, 252, TOY); circle(370, 249, 3, '#3b3e45'); circle(414, 249, 3, '#3b3e45')
    text(390, 266, 'SPIN BIKE', 6, TOY, 'Bold')
    # GAIN lanes under the orbit
    for i in range(5): rect(184 + i * 28, 48, 188 + i * 28, 74, BLOCK)
    for i, c in enumerate('GAIN'): text(200 + i * 28, 66, c, 8, INK, 'Bold')
    # pops straight up the middle, where a clean centre hit goes
    for x, y in ((218, 252), (190, 206), (246, 206)): circle(x, y, 15, BLOCK, 'POP', sz=7)
    # built-in ramp mouths: one solid block from the lane wall to each mouth, and a wedge on the inside; no gap, no loose posts
    for pts in ([(76, 346), (96, 346), (96, 300), (76, 290)], [(132, 346), (146, 346), (132, 304)],
                [(360, 346), (340, 346), (340, 300), (360, 290)], [(304, 346), (290, 346), (304, 304)]):
        poly(pts, '#7d8089')
    # LEG DAY: a tight hook up the left, round over the top-left and back down the left lane wall to the left inlane
    ramp([(LEG_X, 346), (LEG_X, 262), (124, 196), (136, 146), (124, 108), (98, 98), (80, 118), (76, 180), (76, 420), (80, 520), (94, 572)], 'LEG DAY', w=24, lab_at=.04)
    # BULK: the long one, a big lasso round the pops, across the top and down the right lane wall to the right inlane
    ramp([(M(LEG_X), 346), (M(LEG_X), 270), (306, 206), (268, 160), (214, 148), (168, 162), (152, 132), (176, 102), (240, 94), (316, 100), (352, 124), (360, 190), (360, 420), (356, 520), (342, 572)], 'BULK', w=24, lab_at=.04)
    # DEADLIFT plates on the right flipper's mid line, LUNK on the left flipper's mid line
    for x, y in ((158, 393), (172, 386), (186, 379)):
        line([(x - 5.4, y + 2.7), (x + 5.4, y - 2.7)], '#6e7079', 7)
    text(166, 412, 'DEADLIFT', 8, INK, 'Bold')
    line([(254, 381), (274, 391)], '#c0392b', 8); text(294, 392, 'LUNK', 8, '#c0392b', 'Bold')
    # lower half
    line([(XL, 404), (27, 404)], TOY, 3); circle(40, 404, 13, TOY, 'BAG', sz=7); text(44, 428, 'SPEED BAG', 7, TOY, 'Bold')
    circle(398, 428, 11, TOY, 'BENCH', sz=6); line([(398, 440), (398, 456)], '#6e7079', 3)
    rect(16, 616, 36, 624, '#2e9e5b'); text(26, 606, 'SPOTTER', 6, '#2e9e5b', 'Bold')
    for x, y, a in ((44, 378, -90), (114, 378, -92), (218, 300, -90), (172, 428, -120), (264, 428, -60), (322, 378, -88), (392, 378, -90)): lamp(x, y, a)
    # where the ball goes next
    ret([(398, 366), (398, 410)], False)
    ret([(40, 366), (40, 384)], False)
    ret([(236, 270), (246, 330), (238, 410)], False)
    for tgt, bend in (((376, 350), -36), ((M(LEG_X), 350), -12), ((218, 330), 0), ((264, 400), -6)): arrow(LF, tgt, LCOL, bend)
    for tgt, bend in (((SLED_X, 350), 36), ((LEG_X, 350), 12), ((210, 330), 0), ((172, 400), 6)): arrow(RF, tgt, RCOL, bend)
    for n, (x, y) in enumerate(((SLED_X, 326), (LEG_X, 394), (196, 282), (144, 374), (258, 366), (M(LEG_X), 394), (M(SLED_X), 326), (112, 470)), 1): badge(x, y, n)
    return [
        ('1', 'SLED orbit', 'Right flipper', 'Up the left lane, round under the roof and down the right lane through the SPIN BIKE, onto the BENCH. No box to drain out of.'),
        ('2', 'LEG DAY ramp', 'Right flipper', 'A tight hook round the top-left, then down the left lane wall to the LEFT inlane, which sets up BULK on the left flipper.'),
        ('3', 'Pops, straight up the middle', 'Either flipper', 'Three pops right in front of a clean centre hit. Part of the normal loop now, and they spill straight back down to the flippers.'),
        ('4', 'DEADLIFT plates', 'Right flipper', 'Three drop plates on the right flipper\'s mid line. Drop all three to light LUNK.'),
        ('5', 'LUNK', 'Left flipper', 'On the left flipper\'s mid line, so lighting it and cashing it uses both flippers. Lit LUNK starts LUNK ALARM.'),
        ('6', 'BULK ramp, the long one', 'Left flipper', 'The long one: a big lasso round the pops, across the top and down the right lane wall to the RIGHT inlane, which sets up LEG DAY. Alternating is a SUPERSET.'),
        ('7', 'SPIN CLASS orbit and the SPIN BIKE', 'Left flipper', 'The treadmill\'s replacement: a spinner across the right lane. A hard shot spins it fast for RPM, goes round the top and drops onto the speed bag.'),
        ('8', 'SPEED BAG, BENCH, SPOTTER', 'Lower half', 'The orbits drop onto the bag and the bench. A FLURRY doubles SPIN BIKE for a while, a BENCH PR relights the SPOTTER.'),
    ]

# ---------------------------------------------------------------- variant H: greybox G cleaned up, laid out like a gym
def variant_h():
    """Same flippers, middle and lower half as G. The top is one tidy CARDIO DECK with a straight front edge, no tire and
    no deck pop. Ramps never cross: two go up the left side (short CALF RAISE, long LEG DAY), one up the right (BULK).
    Floor signs name each zone, and every shot has a named lamp in front of it that the TV lights."""
    cabinet()
    ZONE = '#ece6d6'
    # zone floors: CARDIO DECK (upstairs, across the back), FREE WEIGHTS (middle), FRONT DESK (TV)
    # the front edge is angled like the gym table's deck: every stretch slopes down into an opening, so a ball
    # upstairs rolls straight to a GAP or the STAIRS and drops through fast
    EDGE = [(76, 178), (150, 210), 'GAP', (180, 210), (189, 196), (198, 210), 'STAIRS', (238, 210), (247, 196), (256, 210), 'GAP', (286, 210), (360, 178)]
    poly([(76, 40), (360, 40)] + [p for p in EDGE[::-1] if p not in ('GAP', 'STAIRS')], LOFT)
    for x0, x1, y, nm in ((150, 180, 210, 'GAP'), (198, 238, 210, 'STAIRS'), (256, 286, 210, 'GAP')):
        rect(x0, y - 6, x1, y + 8, '#f6f3ea'); text((x0 + x1) / 2, y + 1, nm, 6, MUTED, 'Bold')
        if nm == 'STAIRS':
            for k in range(3): line([(x0 + 4, y - 3 + k * 4), (x1 - 4, y - 3 + k * 4)], '#c4bfb2', 1)
    run = []
    for p in EDGE + ['END']:
        if isinstance(p, tuple): run.append(p)
        else:
            if len(run) > 1: line(run, WALL, 4)
            run = []
    text(218, 172, 'CARDIO DECK (upstairs)', 10, '#8d8676', 'Bold')
    # MIRROR along the back wall: no shot, just makes it read as a gym
    rect(150, 42, 286, 48, '#cfe3ea'); text(218, 45, 'MIRROR', 5.5, '#6b8a96', 'Bold')
    # DUMBBELL RACK on the left of the deck: three dumbbells as stand-up targets facing the scale
    rect(126, 146, 186, 150, '#9a9ca5')
    for x in (136, 156, 176):
        line([(x - 6, 140), (x + 6, 140)], '#3b3e45', 2); rect(x - 8, 136, x - 5, 144, TOY); rect(x + 5, 136, x + 8, 144, TOY)
    text(156, 158, 'DUMBBELLS', 7, TOY, 'Bold')
    # the orbits: unchanged from G, one lane up each side, joined under the roof
    orbit = catmull([(44, 346), (40, 150), (32, 110), (50, 58), (102, 36), (218, 30), (334, 36), (386, 58), (404, 110), (396, 150), (392, 346)])
    line(orbit, '#dcdee2', 34); line(orbit, MUTED, 1.5, (5, 5))
    line([(76, 346), (76, 196)], WALL, 3); line([(360, 346), (360, 196)], WALL, 3)
    text(44, 300, 'TURF', 7, '#2e9e5b', 'Bold'); text(44, 358, 'SLED', 8, INK, 'Bold'); text(392, 358, 'SPIN', 8, INK, 'Bold')
    rect(362, 246, 422, 252, TOY); text(392, 264, 'SPIN BIKE', 6, TOY, 'Bold')
    # GYM SCALE under the plunge (replaces the tire): a platform the ball rolls over and a big dial whose needle climbs
    rect(190, 84, 246, 100, '#bfbab0'); text(218, 92, 'STEP ON', 6, INK, 'Bold')
    circle(218, 64, 17, '#ffffff'); circle(218, 64, 17, None)
    d.arc([P(201, 47)[0], P(201, 47)[1], P(235, 81)[0], P(235, 81)[1]], 180, 360, fill=INK, width=2 * SS)
    for k in range(7):
        a = math.pi + k * math.pi / 6; line([(218 + 13 * math.cos(a), 64 + 13 * math.sin(a)), (218 + 16 * math.cos(a), 64 + 16 * math.sin(a))], INK, 1.5)
    line([(218, 64), (218 + 13 * math.cos(-.9), 64 + 13 * math.sin(-.9))], '#c0392b', 2.5); circle(218, 64, 2.5, INK)
    text(218, 76, 'LBS', 6, MUTED, 'Bold'); text(218, 112, 'GYM SCALE', 8, INK, 'Bold')
    # ROWER on the right end of the deck: rail, seat, flywheel
    ax, ay = .25, -.968; nx, ny = -ay, ax
    a0, a1 = (300 - ax * 8, 122 - ay * 8), (300 + ax * 42, 122 + ay * 42)
    poly([(a0[0] + nx * 12, a0[1] + ny * 12), (a1[0] + nx * 12, a1[1] + ny * 12), (a1[0] - nx * 12, a1[1] - ny * 12), (a0[0] - nx * 12, a0[1] - ny * 12)], '#d6d4cd')
    line([a0, a1], '#9a9ca5', 2); circle(a1[0] + ax * 3, a1[1] + ay * 3, 7, TOY); rect(292, 114, 308, 130, TOY, 'ROW', sz=6)
    text(334, 150, 'ROWER', 8, TOY, 'Bold')
    # ramps, none crossing: LEG DAY up the left wall to the top of the REP lanes, CALF RAISE a short hop onto the
    # deck's left end, BULK up the right side into the ROWER
    for pts in ([(76, 346), (82, 346), (82, 320), (76, 316)], [(124, 346), (132, 346), (124, 330)], [(334, 380), (346, 380), (360, 330), (360, 320)]):
        poly(pts, '#7d8089')
    ramp([(102, 330), (98, 260), (96, 190), (104, 120), (124, 96), (152, 88), (186, 92)], 'LEG DAY', w=22, lab_at=.18)
    ramp([(140, 290), (138, 250), (134, 214), (132, 170)], None, w=20)
    text(156, 262, 'CALF', 8, INK, 'Bold'); text(156, 272, 'RAISE', 8, INK, 'Bold')
    ramp([(316, 370), (326, 320), (338, 268), (344, 222), (336, 190), (318, 176), (305, 160)], 'BULK', w=22, lab_at=.3)
    # FREE WEIGHTS: pops (the gym bros) under the stairs, SHAKER bar, DEADLIFT plates, BAG, BENCH; as in G
    for x, y in ((202, 284), (174, 236), (230, 236)): circle(x, y, 15, BLOCK, 'POP', sz=7)
    # CHALK BUCKET (replaces the shaker) at the foot of a squat rack with a loaded bar, where you'd chalk up to lift
    # the rack stands just left of the bucket, the bar racked on it; the bucket sits at its side, where you chalk up
    for x in (254, 278): rect(x - 2, 244, x + 2, 296, '#6e7079')
    line([(246, 254), (286, 254)], '#3b3e45', 3)
    for x in (249, 283): rect(x - 2.5, 246, x + 2.5, 262, '#3b3e45')
    text(266, 304, 'SQUAT RACK', 6, MUTED, 'Bold')
    circle(300, 286, 11, '#ffffff'); circle(300, 286, 7, '#3b3e45'); text(304, 304, 'CHALK', 7, INK, 'Bold')
    for x, y in ((92, 440), (106.5, 436.1), (121, 432.2)): line([(x - 2, y - 7.5), (x + 2, y + 7.5)], '#6e7079', 6)
    text(106, 458, 'DEADLIFT', 8, INK, 'Bold')
    text(218, 396, 'FREE WEIGHTS', 11, '#8d8676', 'Bold')
    line([(XL, 398), (27, 398)], TOY, 3); circle(40, 398, 13, TOY, 'BAG', sz=7)
    circle(397, 424, 11, TOY, 'BENCH', sz=6); line([(397, 436), (397, 454)], '#6e7079', 3)
    rect(16, 616, 36, 624, '#2e9e5b'); text(26, 606, 'SPOTTER', 6, '#2e9e5b', 'Bold')
    # FRONT DESK: START and the TV, which names the next shot and lights its lamp
    circle(218, 448, 7, '#c9c5bb'); text(218, 462, 'START', 7, INK, 'Bold')
    rect(170, 483, 266, 531, '#24262c'); text(218, 500, 'HIT: BULK', 9, '#ffe100', 'Bold'); text(218, 516, '0:14', 8, '#ffffff', 'Bold')
    text(218, 546, 'FRONT DESK', 8, '#8d8676', 'Bold')
    # one named lamp in front of every shot; the TV lights the one it calls
    for x, y, a, nm in ((44, 380, -90, 'SLED'), (102, 352, -92, 'LEG'), (140, 312, -90, 'CALF'), (316, 392, -80, 'BULK'),
                        (276, 324, -60, 'CHALK'), (392, 380, -90, 'SPIN'), (106, 474, -110, ''), (397, 470, -90, '')):
        lamp(x, y, a)
        if nm: text(x, y + 14, nm, 5.5, '#8a6d16', 'Bold')
    # where the ball goes next: plunge into the lanes, deck back down through the gaps and stairs
    ret([(436, 140), (430, 70), (380, 44), (300, 60), (250, 86)])
    ret([(165, 186), (165, 222)], False); ret([(218, 186), (218, 220)], False); ret([(271, 186), (271, 226)], False)
    for tgt, bend in (((376, 350), -36), ((316, 380), -10), ((276, 330), -4)): arrow(LF, tgt, LCOL, bend)
    for tgt, bend in (((SLED_X, 350), 36), ((102, 340), 14), ((140, 300), 8)): arrow(RF, tgt, RCOL, bend)
    # the front desk goes on top of the aim arrows, so the TV stays readable
    rect(170, 483, 266, 531, '#24262c'); text(218, 500, 'HIT: BULK', 9, '#ffe100', 'Bold'); text(218, 516, '0:14', 8, '#ffffff', 'Bold')
    for n, (x, y) in enumerate(((84, 236), (152, 240), (352, 300), (252, 66), (322, 104), (236, 318), (44, 330), (68, 470)), 1): badge(x, y, n)
    return [
        ('1', 'LEG DAY ramp, the long one', 'Right flipper', 'Highest ramp. Straight up the left wall onto the CARDIO DECK and drops the ball onto the GYM SCALE.'),
        ('2', 'CALF RAISE ramp, the short one', 'Right flipper', 'Lowest ramp. A quick hop onto the left end of the deck, then back down the left gap in about a second.'),
        ('3', 'BULK ramp', 'Left flipper', 'The only ramp on the right. Climbs the right side and drops you onto the ROWER for a stroke.'),
        ('4', 'GYM SCALE (replaces the tire)', 'Plunger and LEG DAY', 'Every ball over the platform pushes the needle up. A full needle is the next multiplier, up to 5x. A soft plunge that stops on it is the skill shot.'),
        ('5', 'ROWER and DUMBBELLS', 'Via BULK, and balls on the deck', 'ROWER stays on the right end of the deck, above the SPIN BIKE. Three full strokes light the SPOTTER. A DUMBBELL RACK fills the left end: three stand-up dumbbells, and knocking all three is a DROP SET bonus.'),
        ('6', 'Pops and the CHALK BUCKET', 'Left flipper', 'The bucket replaces the shaker, in the same spot, beside a squat rack. It catches the ball, puffs chalk and fires it through the pops; it still starts multiball.'),
        ('7', 'SLED and SPIN CLASS orbits, SPIN BIKE', 'Either flipper', 'Unchanged from G.'),
        ('8', 'DEADLIFT, BAG, BENCH, SPOTTER, TV', 'Lower half', 'Unchanged from G. The TV names a shot, and that shot\'s lamp flashes so you can see where to aim.'),
    ]

variant = sys.argv[1].upper(); out = sys.argv[2]
shots = {'C': variant_c, 'D': variant_d, 'E': variant_e, 'F': variant_f, 'H': variant_h}[variant]()
title = {'C': 'Gym greybox C: two small lofts, mirrored ramps', 'D': 'Gym greybox D: one open floor, orbit and ramps', 'E': 'Gym greybox E: balanced, not mirrored', 'F': 'Gym greybox F: an orbit, two built-in ramps, pops in the line of fire', 'H': 'Gym greybox H: G cleaned up, laid out like a gym'}[variant]
itext(36, 28, title, 26, INK, 'SemiBold')
itext(36, 64, 'Plain blocks, no art, two flippers. Purple is this table\'s own toys, yellow arrows are floor lamps.', 15, MUTED)
LX = 830; y = 112
for col, s in ((LCOL, 'Left flipper can aim at it'), (RCOL, 'Right flipper can aim at it'), (RET, 'Where the ball goes next (dashed)'), (TOY, 'Signature gym toy'), (LAMP, 'Floor lamp: lights when that shot is worth more')):
    d.rectangle([LX * SS, (y + 4) * SS, (LX + 30) * SS, (y + 12) * SS], fill=col); itext(LX + 42, y - 2, s, 15, INK); y += 28
y += 14
for n, name, frm, note in shots:
    cx, cy = (LX + 13) * SS, (y + 12) * SS; d.ellipse([cx - 13 * SS, cy - 13 * SS, cx + 13 * SS, cy + 13 * SS], fill=INK)
    d.text((cx, cy + SS), n, fill='#fff', font=font(14, 'Bold'), anchor='mm')
    fc = LCOL if frm.startswith('Left') else RCOL if frm.startswith('Right') else INK
    itext(LX + 40, y, name, 17, INK, 'SemiBold'); itext(LX + 40, y + 23, frm, 14, fc, 'SemiBold')
    wr = textwrap.wrap(note, 84)
    for k, ln in enumerate(wr): itext(LX + 40, y + 44 + k * 20, ln, 14, '#3a3d44')
    y += 50 + 20 * len(wr) + 10
img.resize((W, H), Image.LANCZOS).save(out)
print('wrote', out, 'panel ends at', y)
