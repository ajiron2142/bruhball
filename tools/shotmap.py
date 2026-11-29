"""Greybox shot maps: a flat top-down block-out of a table, before any art. Plain grey blocks for walls, lanes,
ramps and targets, purple blocks for the table's own signature toys, blue arrows for what the left flipper can aim
at, orange arrows for the right flipper, and dashed green lines for where each shot sends the ball back.
Usage: python3 tools/shotmap.py <variant A|B> <out.png>   (needs Pillow)"""
import sys, math
from PIL import Image, ImageDraw, ImageFont

SS = 2                      # supersample
SC = 1.75                   # px per table unit
OX, OY = 40, 96             # table origin in the image
W, H = 1860, 1400
F = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
def font(sz, w='Medium'): return ImageFont.truetype(F % w, int(sz * SS))
BG, PF, WALL, BLOCK, RAMP, INK, MUTED = '#f3f2ee', '#e4e3de', '#5d6068', '#9b9ea6', '#c4c7ce', '#1d1f24', '#5c6068'
TOY, LCOL, RCOL, RET = '#8a4fd6', '#2f6fde', '#e06a1f', '#2e9e5b'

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
def head(a, b, col, s=9):
    ang = math.atan2(b[1] - a[1], b[0] - a[0]); x, y = b
    pts = [(x, y), (x - s * math.cos(ang - .45), y - s * math.sin(ang - .45)), (x - s * math.cos(ang + .45), y - s * math.sin(ang + .45))]
    poly(pts, col)
def arrow(a, b, col, bend=0, w=3.2, dash=None):
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy)
    c = (mx - dy / L * bend, my + dx / L * bend); pts = bez(a, c, b); line(pts[:-2], col, w, dash); head(pts[-4], pts[-1], col)
def text(x, y, s, sz=11, col=INK, w='SemiBold', anchor='mm'): d.text(P(x, y), s, fill=col, font=font(sz * SC / 1.75, w), anchor=anchor)
def itext(x, y, s, sz=15, col=INK, w='Medium', anchor='la'): d.text((x * SS, y * SS), s, fill=col, font=font(sz, w), anchor=anchor)
def badge(x, y, n, col=INK):
    r = 9; cx, cy = P(x, y); d.ellipse([cx - r * SS * SC / 1.75, cy - r * SS * SC / 1.75, cx + r * SS * SC / 1.75, cy + r * SS * SC / 1.75], fill=col)
    text(x, y + .5, str(n), 10, '#ffffff', 'Bold')
def rect(x0, y0, x1, y1, fill=BLOCK, label=None, lc='#ffffff', sz=9): poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill); label and text((x0 + x1) / 2, (y0 + y1) / 2, label, sz, lc)
def circle(x, y, r, fill=BLOCK, label=None, lc='#ffffff', sz=8):
    cx, cy = P(x, y); R = r * SC * SS; d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=fill); label and text(x, y, label, sz, lc)
def ramp(pts, label=None, w=26):
    line(pts, '#8f939c', w + 3); line(pts, RAMP, w)
    if label:
        (x0, y0), (x1, y1) = pts[len(pts) // 2 - 1], pts[len(pts) // 2]; text((x0 + x1) / 2, (y0 + y1) / 2, label, 9, INK, 'Bold')

# ---------------------------------------------------------------- the cabinet, flippers and slings (both variants)
CX, XR, LANE0 = 208, 402, 404        # playfield centre, right wall, plunger lane
def cabinet():
    top = [(14, 150)] + [(208 - 194 * math.cos(a), 150 - 140 * math.sin(a)) for a in (i / 40 * math.pi for i in range(41))] + [(426, 150)]
    poly([(0, 700)] + [(-2, 150)] + top[1:-1] + [(440, 150), (440, 700)], WALL)
    poly([(14, 700), (14, 150)] + top[1:-1] + [(XR, 150)] + [(XR, 700)], PF)
    line(top[1:-1], WALL, 6)
    rect(LANE0, 150, 426, 700, '#d3d2cc'); text(415, 560, 'PLUNGER', 8, MUTED, 'Bold')
def skill_shot(to):
    line([(415, 170), (412, 110), (380, 70), to], RET, 3, (9, 7)); head((380, 70), to, RET); text(394, 136, 'SKILL', 7, RET, 'Bold'); text(394, 146, 'SHOT', 7, RET, 'Bold')
    line([(XR + 1, 160), (XR + 1, 700)], WALL, 3)
    for sx in (1, -1):                                # inlane guides, slings, flippers
        m = (lambda x: x) if sx > 0 else (lambda x: 416 - x)
        line([(m(38), 470), (m(38), 598), (m(134), 632)], WALL, 4)
        poly([(m(64), 512), (m(64), 584), (m(122), 606)], BLOCK)
        line([(m(142), 632), (m(192), 654)], '#3b3e45', 13)
        circle(m(142), 632, 5, '#3b3e45')
    text(CX, 690, 'DRAIN', 9, MUTED, 'Bold')
    text(25, 660, 'OUT', 7, MUTED, 'Bold'); text(391, 660, 'OUT', 7, MUTED, 'Bold')
LF, RF = (180, 646), (236, 646)       # where the arrows leave each flipper

# ---------------------------------------------------------------- variant A: one floor, classic flow
def variant_a():
    cabinet()
    # orbit loop: left mouth (33,300), up and around the top, right mouth (383,300)
    loop = [(33, 330), (33, 170)] + [(208 - 175 * math.cos(a), 170 - 120 * math.sin(a)) for a in (i / 30 * math.pi for i in range(31))] + [(383, 170), (383, 330)]
    line(loop, '#b8bbc2', 26); line([(52, 330), (52, 180)], WALL, 3); line([(364, 330), (364, 180)], WALL, 3)
    text(33, 345, 'L ORBIT', 8, INK, 'Bold'); text(383, 345, 'R ORBIT', 8, INK, 'Bold')
    rect(22, 236, 44, 246, TOY); text(78, 241, 'DUMBBELL', 8, TOY, 'Bold'); text(78, 252, 'SPINNER', 8, TOY, 'Bold')
    # top lanes and pops
    for i, c in enumerate('GAIN'): rect(150 + i * 34, 62, 166 + i * 34, 92, BLOCK); text(158 + i * 34, 104, c, 9, INK, 'Bold')
    skill_shot((262, 60))
    for x, y in ((180, 150), (236, 150), (208, 190)): circle(x, y, 15, BLOCK, 'POP', sz=7)
    text(208, 222, 'PLATE STACK POPS', 8, MUTED, 'Bold')
    # ramps: LEG DAY (left) returns to the LEFT inlane, BULK (right) returns to the RIGHT inlane: a superset loop
    ramp([(110, 330), (104, 240), (120, 140)], 'LEG DAY')
    ramp([(306, 330), (312, 240), (296, 140)], 'BULK')
    rect(96, 330, 124, 338, '#8f939c'); rect(292, 330, 320, 338, '#8f939c')
    # centre: bench plate drop targets with the bench scoop behind
    for i in range(3): rect(170 + i * 26, 350, 192 + i * 26, 360, BLOCK)
    text(208, 372, 'BENCH PLATES (drop)', 8, INK, 'Bold')
    circle(208, 318, 13, '#6d7078', 'SCOOP', sz=7)
    # treadmill lane, right of the bench
    rect(244, 250, 276, 330, TOY); text(260, 290, 'TREAD', 8, '#ffffff', 'Bold')
    for k in range(4): text(260, 262 + k * 18, '▼', 7, '#e8dcff', 'Bold')
    # speed bag: left, above the sling
    circle(98, 440, 11, TOY, 'BAG', sz=7); line([(52, 440), (86, 440)], TOY, 3)
    # what each flipper can aim at
    for tgt, bend in (((383, 335), -40), ((306, 338), -14), ((260, 334), 0), ((216, 362), 6)): arrow(LF, tgt, LCOL, bend)
    for tgt, bend in (((33, 335), 40), ((110, 338), 14), ((200, 362), -6), ((106, 446), 10)): arrow(RF, tgt, RCOL, bend)
    # returns
    line([(120, 140), (60, 120), (24, 260), (24, 470), (40, 520)], RET, 3, (9, 7)); head((24, 470), (40, 520), RET)
    line([(296, 140), (356, 120), (392, 260), (392, 470), (376, 520)], RET, 3, (9, 7)); head((392, 470), (376, 520), RET)
    line([(208, 318), (150, 420), (162, 600)], RET, 3, (9, 7)); head((150, 420), (162, 600), RET)
    line([(260, 250), (240, 215)], RET, 3, (9, 7)); head((260, 250), (240, 215), RET)
    for n, (x, y) in enumerate(((33, 360), (110, 360), (208, 392), (306, 360), (383, 360), (276, 236), (98, 466)), 1): badge(x, y, n)
    return [
        ('1', 'Left orbit + DUMBBELL SPINNER', 'Right flipper', 'Loops round the top and down the right, back to the right flipper. Shoot it again for CURLS: each lap in a row pays more.'),
        ('2', 'LEG DAY ramp', 'Right flipper', 'Returns to the LEFT inlane, so the left flipper is set up for BULK.'),
        ('3', 'Bench plates, then the scoop', 'Either flipper', 'Knock down the 3 plates, then the scoop behind them opens: a REP. Kicks out to the left flipper.'),
        ('4', 'BULK ramp', 'Left flipper', 'Returns to the RIGHT inlane, set up for LEG DAY. LEG DAY, BULK, LEG DAY in a row is a SUPERSET.'),
        ('5', 'Right orbit', 'Left flipper', 'The same loop the other way, back to the left flipper.'),
        ('6', 'TREADMILL lane', 'Left flipper', 'The belt runs against the ball. A clean, hard shot runs the whole belt into the pops (10K STEPS); a weak or off-centre shot gets thrown back out.'),
        ('7', 'SPEED BAG', 'Right flipper', 'A short shot to the left. It rattles back at the ball, so a good catch-and-repeat keeps it going: 4 hits is a FLURRY.'),
    ]

# ---------------------------------------------------------------- variant B: two floors (keeps the upstairs deck)
def variant_b():
    cabinet()
    # upstairs deck across the back
    poly([(14, 150)] + [(208 - 194 * math.cos(a), 150 - 140 * math.sin(a)) for a in (i / 40 * math.pi for i in range(41))] + [(XR, 150), (XR, 236), (14, 236)], '#d6d1c4')
    text(150, 228, 'UPSTAIRS DECK', 8, MUTED, 'Bold')
    for i, c in enumerate('GAIN'): rect(150 + i * 34, 52, 166 + i * 34, 80, BLOCK); text(158 + i * 34, 92, c, 9, INK, 'Bold')
    skill_shot((262, 50))
    for x, y in ((250, 128), (300, 116), (284, 168)): circle(x, y, 14, BLOCK, 'POP', sz=7)
    # no upper flipper: the LUNK target sits on the deck edge at the top of the treadmill, facing down the belt
    rect(184, 238, 232, 250, '#c0392b', 'LUNK', sz=8)
    rect(330, 196, 386, 206, '#8f939c'); text(358, 186, 'COOL DOWN', 7, INK, 'Bold')
    # floor shots
    line([(33, 330), (33, 220)], '#b8bbc2', 26); line([(52, 330), (52, 236)], WALL, 3); text(33, 345, 'SLED', 8, INK, 'Bold')
    ramp([(112, 330), (104, 270), (96, 210)], 'LEG DAY')
    rect(186, 258, 230, 330, TOY); text(208, 294, 'TREAD', 8, '#ffffff', 'Bold')
    for k in range(4): text(208, 270 + k * 18, '▼', 7, '#e8dcff', 'Bold')
    ramp([(304, 330), (312, 270), (300, 180)], 'BULK')
    line([(383, 330), (383, 250)], '#b8bbc2', 26); line([(364, 330), (364, 250)], WALL, 3); text(383, 345, 'R LANE', 8, INK, 'Bold')
    for i in range(3): poly([(120 + i * 20, 400 - i * 10), (136 + i * 20, 392 - i * 10), (140 + i * 20, 400 - i * 10), (124 + i * 20, 408 - i * 10)], BLOCK)
    text(150, 422, 'DEADLIFT PLATES', 8, INK, 'Bold')
    circle(330, 420, 11, TOY, 'BAG', sz=7); line([(XR - 2, 420), (342, 420)], TOY, 3)
    # BULK wireform back down to the right inlane; the COOL DOWN rail crosses over to the left inlane
    line([(300, 180), (340, 160), (392, 240), (392, 470), (376, 520)], RET, 3, (9, 7)); head((392, 470), (376, 520), RET)
    line([(96, 210), (150, 186), (236, 146)], RET, 3, (9, 7)); head((150, 186), (236, 146), RET)
    line([(33, 220), (60, 200)], RET, 3, (9, 7)); head((33, 220), (60, 200), RET)
    line([(240, 252), (246, 330), (232, 600)], RET, 3, (9, 7)); head((246, 330), (232, 600), RET)
    line([(334, 206), (240, 236), (60, 380), (40, 520)], RET, 3, (9, 7)); head((60, 380), (40, 520), RET)
    line([(383, 250), (360, 236), (300, 236)], RET, 3, (9, 7)); head((360, 236), (300, 236), RET)
    for tgt, bend in (((383, 335), -40), ((304, 338), -14), ((212, 334), 0), ((330, 432), -10)): arrow(LF, tgt, LCOL, bend)
    for tgt, bend in (((33, 335), 40), ((112, 338), 14), ((204, 334), 0), ((150, 410), 10)): arrow(RF, tgt, RCOL, bend)
    for n, (x, y) in enumerate(((33, 360), (112, 360), (208, 350), (304, 360), (383, 360), (330, 446), (150, 438), (166, 244)), 1): badge(x, y, n)
    return [
        ('1', 'SLED PUSH lane', 'Right flipper', 'Up the left side onto the deck. Short of the top, it rolls back down to you.'),
        ('2', 'LEG DAY ramp', 'Right flipper', 'Up onto the deck and down into the pops. Everything on the deck leaves by the COOL DOWN rail, which crosses to the left inlane, set up for BULK.'),
        ('3', 'TREADMILL (centre)', 'Either flipper', 'The belt runs against the ball. A clean, hard shot runs the whole belt and hits the LUNK target at the top; a weak one is thrown back.'),
        ('4', 'BULK ramp', 'Left flipper', 'Over the deck and back down to the RIGHT inlane, so the right flipper is set up for LEG DAY. BULK, LEG DAY in a row is a SUPERSET.'),
        ('5', 'Right lane', 'Left flipper', 'Up the right side into the pops.'),
        ('6', 'SPEED BAG', 'Left flipper', 'Right side, under the COOL DOWN exit. It rattles back at the ball; 4 hits is a FLURRY.'),
        ('7', 'DEADLIFT plates', 'Right flipper', 'Three drop plates angled across from the right flipper. All three down lights the LUNK target.'),
        ('8', 'LUNK target (top of the treadmill)', 'Either flipper', 'The hardest shot on the table: only a full treadmill run reaches it. Lit by the DEADLIFT plates, it starts LUNK ALARM, and the ball comes back down the belt to the flippers.'),
    ]

variant = sys.argv[1].upper(); out = sys.argv[2]
shots = variant_a() if variant == 'A' else variant_b()
title = {'A': 'Gym table greybox, variant A: one floor, classic flow', 'B': 'Gym table greybox, variant B: two floors, two flippers'}[variant]
itext(40, 30, title, 26, INK, 'SemiBold')
itext(40, 64, 'Plain blocks, no art. Purple is this table\'s own toys. Mark it up: move, cut or add anything.', 15, MUTED)
LX = 860; y = 120
for col, s in ((LCOL, 'Left flipper can aim at it'), (RCOL, 'Right flipper can aim at it'), (RET, 'Where the ball goes next (dashed)'), (TOY, 'Signature gym toy')):
    d.rectangle([LX * SS, (y + 4) * SS, (LX + 30) * SS, (y + 12) * SS], fill=col); itext(LX + 42, y - 2, s, 15, INK); y += 28
y += 18
import textwrap
for n, name, frm, note in shots:
    cx, cy = (LX + 13) * SS, (y + 12) * SS; d.ellipse([cx - 13 * SS, cy - 13 * SS, cx + 13 * SS, cy + 13 * SS], fill=INK)
    d.text((cx, cy + SS), n, fill='#fff', font=font(14, 'Bold'), anchor='mm')
    fc = LCOL if frm.startswith('Left') else RCOL if frm.startswith('Right') else (INK if frm.startswith('Either') else '#3b3e45')
    itext(LX + 40, y, name, 17, INK, 'SemiBold'); itext(LX + 40, y + 24, frm, 14, fc, 'SemiBold')
    for k, ln in enumerate(textwrap.wrap(note, 78)): itext(LX + 40, y + 46 + k * 21, ln, 14, '#3a3d44')
    y += 54 + 21 * len(textwrap.wrap(note, 78)) + 14
img.resize((W, H), Image.LANCZOS).save(out)
print('wrote', out)
