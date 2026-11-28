# make-gym.py: builds gym/index.html (the gym table) from index.html with its own layout, rules and theme.
# A parody of internet gym culture with original characters only: Sir Lightweight, the Aesthetic Prince,
# Chicken Legs Chad, CrushFit, Planet Chillness, Gymshork. No real people, logos or likenesses.
# Usage: python3 tools/make-gym.py   (run from the repo root; re-run after changing the main game)
import re, sys, os, json
src = open('index.html').read()
def sub(old, new, count=1):
    global src
    n = src.count(old)
    if n < count or (count == 1 and n != 1): sys.exit(f'patch failed ({n} hits): {old[:70]!r}')
    src = src.replace(old, new)

# ---------- page ----------
sub('<title>Bruhball 3D</title>', '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Bruhball Gym</title>')
sub('<div id="stage"><canvas id="cv" aria-label="Bruhball 3D pinball table">', '</head>\n<body>\n<div id="stage"><canvas id="cv" aria-label="Bruhball gym pinball table">')
sub('<div class="eyebrow">3D Edition</div>', '<div class="eyebrow">Gym Edition · do you even lift?</div>')
sub('<p>Fresh out the box. Microwave it to deep fry the whole table.</p>', "<p>Spell G-A-I-N-S, chase the pump at the pre-workout scoop, and whatever you do, never skip leg day.</p>")
sub('<div class="emo" aria-hidden="true">😂🔥💯💀</div>', '<div class="emo" aria-hidden="true">💪🏋️🦵🥤</div>')
sub('<li class="more"><b>Microwave the ball</b> (left side) to deep fry the table. More fry, more aura.</li>',
    '<li class="more"><b>Pre-workout scoop</b> (left, at the end of the BULK ramp): every scoop raises the pump. More pump, more aura.</li>\n'
    '      <li class="more"><b>LEG DAY ramp</b> (left): hit it every ball, or the table counts it as a skipped leg day. Light L-E-G for Never Skip Leg Day mode.</li>\n'
    '      <li class="more"><b>Knock down all three plates</b> (right) for Sir Lightweight. Cardio is the left orbit, CrushFit is the right orbit, and the treadmill in the middle drags you left.</li>')
sub('<li class="more"><b>Spell B-R-U-H</b> up top to raise your multiplier.</li>', '<li class="more"><b>Spell G-A-I-N-S</b> up top to raise your multiplier. We\'re all gonna make it, bruh.</li>')
sub('<a class="btn dim tableLink" href="gas/index.html">Gas station table</a><a class="btn dim tableLink" href="stonks/index.html">Stonks table</a><a class="btn dim tableLink" href="gym/index.html">Gym table</a>',
    '<a class="btn dim tableLink" href="../index.html">Classic table</a><a class="btn dim tableLink" href="../gas/index.html">Gas station table</a><a class="btn dim tableLink" href="../stonks/index.html">Stonks table</a>')
sub("const FONT = \"Anton", "const TABLE = 'gym';\nconst FONT = \"Anton")
src = src.replace("'bruhball3d-best'", "'bruhgym-best'")

# ---------- layout: a fresh plan, two orbits, a center scoop, pops up and right, plates on the left ----------
a = src.index('const ARC = [...arcPts'); b = src.index('\n\n/* ================= game state')
old = src[a:b]
ramp_fns = old[old.index('// ramps: a mouth on the playfield'):old.index('const RAMPS = [')]
src = src[:a] + """const ARC = [...arcPts(102, 110, 90, Math.PI, 1.5 * Math.PI, 22), ...arcPts(358, 110, 90, 1.5 * Math.PI, 2 * Math.PI, 22)];
chain([[XL, 560], [XL, 110]], { t: 3 });
chain(ARC, { t: 3, e: 0.45 });
chain([[XR, 110], [XR, 690]], { t: 3 });
chain([[XLANE, 672], [XLANE, 140]], { t: 2 });                  // plunger lane wall
const GATE = seg(XLANE, 140, XR, 126, { oneway: true, kind: 'gate', t: 1, e: 0.2 });
const plSeg = seg(XLANE, 664, XR, 664, { kind: 'plunger', e: 0.05, t: 2, draw: false });
chain([[XL, 560], [158, 634]], { t: 3 });                      // inlane slopes down to the flippers
chain([[XLANE, 560], [278, 634]], { t: 3 });
// bridge from each inlane onto the top of its flipper pivot, so a slow ball can't sit in the crease between them
seg(158, 634, 169.8, 636.4, { t: 3 }); seg(278, 634, 266.2, 636.4, { t: 3 });
// left orbit (CARDIO): a running track split off the left wall; right orbit (CRUSHFIT): a box floor split off the right
const ORBIT = { x: 54, y0: 430, cy: 110, r: 48, a1: 1.32 * Math.PI, sense: [214, 300] };
chain([[ORBIT.x, ORBIT.y0], [ORBIT.x, ORBIT.cy], ...arcPts(102, ORBIT.cy, ORBIT.r, Math.PI, ORBIT.a1, 10).slice(1)], { t: 2.5, e: .4 });
const ORBIT_R = { x: 392, y0: 456, cy: 150, r: 34, sense: [236, 300] };
chain([[ORBIT_R.x, ORBIT_R.y0], [ORBIT_R.x, ORBIT_R.cy], ...arcPts(358, ORBIT_R.cy, ORBIT_R.r, 0, -.45 * Math.PI, 8).slice(1)], { t: 2.5, e: .4 });
// top lanes: G A I N S, centred over the kettlebells
const LANE_X = [150, 184, 218, 252, 286], LANE_Y = 62, LETTERS = 'GAINS';
for (const x of [133, 167, 201, 235, 269, 303]) seg(x, 48, x, 76, { t: 2.5, e: 0.5, kind: 'post' });
// slingshots (kick edge last): foam pads
const SLING = [
  { A: [54, 488], B: [54, 552], C: [118, 585] },
  { A: [382, 488], B: [382, 552], C: [318, 585] },
];
SLING.forEach((s, i) => { seg(...s.A, ...s.B, { e: .4 }); seg(...s.B, ...s.C, { e: .4 }); s.kick = seg(...s.C, ...s.A, { kind: 'sling', id: i, e: 0.5 }); s.flash = 0; s.cool = 0; });
// kettlebell pop bumpers: one nest under the top lanes, in front of the sunset
const BUMPERS = [{ x: 180, y: 140, r: 17 }, { x: 256, y: 140, r: 17 }, { x: 218, y: 198, r: 17 }];
BUMPERS.forEach((b, i) => { b.flash = 0; b.cool = 0; b.ring = 0; b.blink = Math.random() * 4; circs.push({ x: b.x, y: b.y, r: b.r, e: 0.5, kind: 'bumper', id: i }); });
// pre-workout scoop: the tub lies on its side against the cardio wall, open to the right, the saucer at its mouth
const MW = { x: 92, y: 330, bx0: 57, bx1: 80, by0: 314, by1: 346 };
chain([[MW.bx0, MW.by0], [MW.bx1, MW.by0], [MW.bx1, MW.by1 - 20]], { t: 2, kind: 'mwbox', e: .3 });
chain([[MW.bx1, MW.by1 - 4], [MW.bx1, MW.by1], [MW.bx0, MW.by1]], { t: 2, kind: 'mwbox', e: .3 });
// 45 plate drop targets on the inside of the CrushFit wall
const NPCS = [292, 316, 340].map((y, i) => ({ y, fall: 0, s: seg(387, y - 10, 387, y + 10, { kind: 'drop', id: i, t: 2, e: .35, draw: false }) }));
// standups: the guy staring on the cardio wall, the mirror on the CrushFit wall
const STANDS = [
  { x: 59, y: 398, k: 'STARE' }, { x: 387, y: 404, k: 'MIRROR' },
].map((st, i) => Object.assign(st, { cool: 0, flash: 0, s: seg(st.x, st.y - 8, st.x, st.y + 8, { kind: 'stand', id: i, t: 2, e: .45, draw: false }) }));
// no spinner on this table (the treadmill takes the middle)
const SPIN = { x: -999, y: -999, a: 0, w: 0, base: 0, len: 27, t: 4.5, hub: 9, cool: 0 };
// treadmill belt across the middle: drags the ball left, toward the LEG DAY ramp; the gym TV below it
const TREAD = { x0: 160, x1: 276, y0: 346, y1: 372, push: -650 };
const TV = { x: 218, y: 452, w: 150, h: 40 };
// the poster: horizon line and sun behind the kettlebells, the statue on the right, the two bros on their plinths
const POSTER = { horizon: 250, sun: [218, 250, 92], statue: [346, 186], chad: [94, 466], knight: [334, 466] };
// flippers
const FLIP = [
  { px: 168, py: 640, L0: 42, len: 42, r1: 7, r2: 4, rest: 0.5, up: -0.5, a: 0.5, w: 0, side: 0 },
  { px: 268, py: 640, L0: 42, len: 42, r1: 7, r2: 4, rest: Math.PI - 0.5, up: Math.PI + 0.5, a: Math.PI - 0.5, w: 0, side: 1 },
];
""" + ramp_fns + """const RAMPS = [
  // LEG DAY (high): up the left, over the top lanes and down the right side onto the right inlane
  mkRamp({ name: 'LEG DAY', mx0: 118, mx1: 154, my: 300, h: 50, zEnd: 3, drop: 170, out: 'inlane', layer: 'hi',
    ctrl: [[136, 300], [136, 252], [137, 204], [139, 160], [146, 126], [162, 102], [196, 90], [270, 88], [330, 90], [366, 100], [390, 124], [399, 160], [399, 240], [399, 340], [399, 440], [398, 500], [394, 540], [384, 564]] }),
  // BULK (low): under the kettlebells and down into the pre-workout scoop
  mkRamp({ name: 'BULK', mx0: 300, mx1: 336, my: 276, h: 22, zEnd: 14, drop: 110, out: 'mw', layer: 'lo',
    ctrl: [[318, 276], [320, 254], [312, 238], [290, 234], [240, 235], [170, 236], [132, 240], [110, 254], [98, 276], [94, 300], [92, 318]] }),
];
for (const R of RAMPS) { seg(R.mx0, R.my, R.mx0 - 6, R.my + 26, { t: 2 }); seg(R.mx1, R.my, R.mx1 + 6, R.my + 26, { t: 2 }); }
// inlane rollovers: rolling one lights the ramp on the other side
const INLANES = [{ x: 97, y: 591, ramp: 1, flash: 0 }, { x: 339, y: 591, ramp: 0, flash: 0 }];
// L E G standups under the kettlebells (the squat rack)
const SUS = [190, 218, 246].map((x, i) => ({ x, y: 258, ch: 'LEG'[i], on: 0, flash: 0, cool: 0, s: seg(x - 8, 258, x + 8, 258, { kind: 'sus', id: i, t: 3, e: .45, draw: false }) }));
const DRAIN_Y = 684, TOILET = { x: 218, y: 676 };
const X_MIN = -10, X_MAX = 470, Y_MIN = -40, Y_MAX = 720, VIEW_W = X_MAX - X_MIN;
const PF = [[158, 634], [XL, 560], [XL, 110], ...ARC, [XR, 110], [XR, 700], [XLANE, 700], [XLANE, 560], [278, 634], [268, 716], [168, 716]];
const GEOX = { TABLE: 'gym', ORBIT, ORBIT_R, TREAD, TV, POSTER, NPCS: NPCS.map(n => n.y), STANDS: STANDS.map(st => ({ x: st.x, y: st.y, k: st.k })), RAMPS: RAMPS.map(R => ({ name: R.name, mx0: R.mx0, mx1: R.mx1, my: R.my, h: R.h, out: R.out, layer: R.layer, pts: R.pts })), INLANES: INLANES.map(q => ({ x: q.x, y: q.y })), SUS: SUS.map(q => ({ x: q.x, y: q.y, ch: q.ch })) };""" + src[b:]

# five top lanes
src = src.replace('[0, 0, 0, 0]', '[0, 0, 0, 0, 0]')
sub("G.lanes = [G.lanes[1], G.lanes[2], G.lanes[3], G.lanes[0]];", "G.lanes = [...G.lanes.slice(1), G.lanes[0]];")
sub("G.lanes = [G.lanes[3], G.lanes[0], G.lanes[1], G.lanes[2]];", "G.lanes = [G.lanes[4], ...G.lanes.slice(0, 4)];")
sub("for (let i = 0; i < 4; i++) { const inside = Math.abs(b.x - LANE_X[i]) < 12", "for (let i = 0; i < 5; i++) { const inside = Math.abs(b.x - LANE_X[i]) < 12")
sub("for (let i = 0; i < 4; i++) if (G.lanes[i]) { glow(LANE_X[i]", "for (let i = 0; i < 5; i++) if (G.lanes[i]) { glow(LANE_X[i]")
sub("const b = mkBall(436, 650)", "const b = mkBall(436, 650)") if "const b = mkBall(436, 650)" in src else None

# ---------- skins: leg flippers and a 45 plate ball by default ----------
sub("""    { id: 'clean', name: 'Clean', L: 'flipCleanL', R: 'flipCleanR' },""", """    { id: 'legs', name: 'Legs', L: 'flipLegL', R: 'flipLegR' },\n    { id: 'clean', name: 'Clean', L: 'flipCleanL', R: 'flipCleanR' },""")
sub("""    { id: 'pearl', name: 'Pearl', spr: 'ballPearl', face: false },""", """    { id: 'plate', name: '45 plate', spr: 'ballPlate', face: false, spin: true },\n    { id: 'pearl', name: 'Pearl', spr: 'ballPearl', face: false },""")
sub("const skinPick = { flip: lsGet('bruhball3d-skin-flip') || 'clean', ball: lsGet('bruhball3d-skin-ball') || 'pearl' };",
    "const skinPick = { flip: lsGet('bruhgym-skin-flip') || 'legs', ball: lsGet('bruhgym-skin-ball') || 'plate' };")
sub("lsSet('bruhball3d-skin-' + kind, skinPick[kind]);", "lsSet('bruhgym-skin-' + kind, skinPick[kind]);")
sub('<button class="btn dim" id="flipSkin" type="button">Flippers: Clean</button>', '<button class="btn dim" id="flipSkin" type="button">Flippers: Legs</button>')
sub('<button class="btn dim" id="ballSkin" type="button">Ball: Pearl</button>', '<button class="btn dim" id="ballSkin" type="button">Ball: 45 plate</button>')
# the plate rolls: it turns with the ball's travel, so its 45 spins
sub("  spr(bs.spr, 0, 0, 0, k, k);\n", "  if (bs.spin) b.rot = (b.rot || 0) + (b.vx * .0007 + b.vy * .0002); spr(bs.spr, 0, 0, bs.spin ? b.rot : 0, k, k);\n")

# ---------- physics hooks: treadmill, orbits ----------
sub("  b.x += b.vx * dt; b.y += b.vy * dt;\n  const R0 = b.r;", "  treadmill(b, dt);\n  b.x += b.vx * dt; b.y += b.vy * dt;\n  const R0 = b.r;")
sub("  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;",
    "  if (G.mode === 'play' && b.x < ORBIT.x && py >= ORBIT.sense[0] && b.y < ORBIT.sense[0] && b.vy < -120) cardio(b);\n"
    "  if (G.mode === 'play' && b.x > ORBIT_R.x && py >= ORBIT_R.sense[0] && b.y < ORBIT_R.sense[0] && b.vy < -120) crushfit(b);\n"
    "  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;")

# ---------- ramps ----------
sub("addScore(2500 * (lit ? 2 : 1) * G.combo, end[0], end[1] - 20);",
    "addScore(2500 * (lit ? 2 : 1) * G.combo * (G.windowT > 0 ? 2 : 1), end[0], end[1] - 20); if (G.windowT > 0) { G.windowT = 0; float(end[0], end[1] - 40, 'made the anabolic window', '#ffe100'); }\n"
    "    if (R.name === 'LEG DAY') legDayDone(R, lit); else bulkDone(R, lit);\n    if (G.combo === 3) nattyOrNot(end[0], end[1]);")
sub("if (G.combo > 1) { cap('COMBO x' + G.combo, '🔥', '#39ff14',", "if (G.combo > 1) { cap('SUPERSET x' + G.combo, '🔥', '#39ff14',")
sub("else cap(R.name + (lit ? ' (LIT)' : ''), R.out === 'mw' ? '☢️' : '🚀', lit ? '#ffe100' : '#00e5ff', .95, 1.2);",
    "else if (R.name !== 'LEG DAY') cap('BULK SEASON' + (lit ? ' (LIT)' : ''), '🍕', lit ? '#ffe100' : '#ffb84a', .95, 1.2);")
sub("else { b.x = 48; b.y = 284; b.vx = 0; b.vy = 40; }", "else { b.x = MW.x; b.y = MW.y - 14; b.vx = 0; b.vy = 40; }")
sub("if (G.mode === 'play') float(b.x, b.y - 14, pick(['fumbled 💀', 'not enough aura', 'weak ahh shot', 'ramp said no']), '#fff');",
    "if (G.mode === 'play') float(b.x, b.y - 14, R.name === 'LEG DAY' ? pick(LEG_EXCUSES) : pick(['failed the rep', 'one more rep', 'no spotter', 'ego lifted it']), '#fff');")

# ---------- plates, standups, LEG, lanes, bumpers, slings ----------
sub("""      const n = NPCS[s.id]; s.on = false; n.fall = .001; addScore(750, 400, n.y); SFX.oof(); shake(3); vibrate(14);
      burst(408, n.y, 8, ['#cfcfcf', '#fff'], 60, 160, .5); float(390, n.y - 14, pick(['NPC down', 'oof', 'ragdolled', 'touch grass']), '#ddd');
      if (NPCS.every(q => !q.s.on)) { addScore(7500, 380, 300); cap('NPC SPEEDRUN ANY%', '🏃', '#ffe100', 1, 1.8); SFX.airhorn(); G.npcReset = 2.2; flash(.25); }""",
"""      const n = NPCS[s.id]; s.on = false; n.fall = .001; plateHit(n, b);""")
sub("""        SUS.forEach(t => { t.on = 0; t.flash = .6; }); addScore(7500, 218, 240); cap('KINDA SUS', '🤨', '#ff4fb0', 1.1, 1.8); SFX.airhorn(); shake(5); chromaT = .25;""",
    """        SUS.forEach(t => { t.on = 0; t.flash = .6; }); neverSkip();""")
sub("q.cool = .3; q.flash = .3; vibrate(12); SFX.tick(.8); addScore(q.on ? 250 : 1000, q.x, q.y + 16); q.on = 1;",
    "q.cool = .3; q.flash = .3; vibrate(12); SFX.clank(); addScore(q.on ? 250 : 1000, q.x, q.y + 16); q.on = 1; if (Math.random() < .3) float(q.x, q.y + 26, pick(['curling in the squat rack?!', 'quarter squat', 'ass to grass', 'below parallel', 'knees over toes']), '#bfffbf');")
sub("""      if (st.k === 'W') { addScore(1000, 40, st.y); SFX.win(); float(50, st.y - 10, 'W 🏆', '#39ff14'); }
      else if (st.k === 'L') { addScore(1000, 40, st.y); SFX.lose(); float(50, st.y - 10, 'L + RATIO', '#ff4d4d'); }
      else { addScore(2000, 390, st.y); SFX.shutter(); cap('CAUGHT IN 4K', '📸', '#fff', .95, 1.4); flash(.3); }""",
"""      if (st.k === 'STARE') stareHit(st); else mirrorHit(st);""")
sub("cap('BRUH MOMENT x' + G.mult, '😐', '#ffe100', 1.15, 2); SFX.airhorn(); say('bruh', .2, .7);", "wagmi();")
sub("""  shake(4.5); addScore(100, B.x, B.y); SFX.shutter(); if (Math.random() < .3) SFX.fart(); emojiPuff(B.x + nx * 14, B.y + ny * 14, Math.random() < .5 ? '📸' : '✨', 1, 70);
  burst(B.x + nx * 14, B.y + ny * 14, 8, ['#fffaf0', '#ffe9b0', '#fff'], 90, 0, .4);
  if (Math.random() < .22) float(B.x, B.y - 26, pick(['content', 'pov: bounce', 'lighting is giving', 'main character', 'no filter', 'bro 💀', 'sheesh']), '#fff');""",
"""  shake(4.5); addScore(100, B.x, B.y); SFX.clank(); burst(B.x + nx * 14, B.y + ny * 14, 8, ['#ffffff', '#ffd23a', '#c9ccd8'], 90, 0, .4);
  if (Math.random() < .14) { SFX.fart(); burst(B.x, B.y + 12, 16, ['#9fdc5a', '#c8f07a', '#6aa83a'], 40, -30, 1.2); float(B.x, B.y - 26, pick(['protein fart 💨', 'who did that', 'cleared the squat rack', 'whey too much whey']), '#b8f07a'); }
  else if (Math.random() < .2) float(B.x, B.y - 26, pick(['clank', 'rerack your weights', 'grunting intensifies', 'one more rep', 'light weight', 'chalk up', 'swole', 'broscience', 'we go jim', 'come at me bro', 'sleeve flex']), '#fff');""")
sub("""      if (Math.random() < .35) float(b.x, b.y - 16, pick(['YEET', 'yeeted', 'get yeeted', 'bye 👋']), '#ffe100');""",
    """      if (Math.random() < .35) float(b.x, b.y - 16, pick(["it's all you bro", 'spotted', 'all you', 'up up up', 'actually bro, your form']), '#ffe100');""")
sub("    } else if (vn < -760 && G.boomCool <= 0) { SFX.boom(); G.boomCool = 1.3; shake(5); vibrate(22); }",
    "    } else if (vn < -760 && G.boomCool <= 0) { SFX.boom(); G.boomCool = 1.3; shake(5); vibrate(22); if (Math.random() < .4) gruntCheck(b, vn); }")

# ---------- pre-workout scoop ----------
sub("SFX.hum(1.3); cap('MICROWAVING', '📡', '#ff9a00', .9, 1.3);",
    "SFX.hum(1.3); cap(pick(['DRY SCOOPING', 'PRE-WORKOUT', 'SCOOP OF CREATINE']), '🥄', '#ff4fd8', .9, 1.3); G.creatine += 5; if (G.creatine === 25) { cap('CREATINE SATURATED', '💧', '#7fe8ff', 1, 1.6); addScore(10000, MW.x, MW.y - 30); float(MW.x, MW.y - 46, 'water weight +5 lb', '#bfefff'); }")
sub("const a = Math.atan2(250, 170) + rnd(-.15, .15), s = rnd(320, 380); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s;",
    "const a = Math.atan2(250, 170) + rnd(-.15, .15), s = rnd(320, 380); b.x = MW.x; b.y = MW.y + 4; b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; G.windowT = 6; float(MW.x, MW.y + 30, 'anabolic window: 6 s', '#ffe100');")
# no deep fry: the pump levels are the same aura multiplier, with a clean picture and sound
sub("const PPU_BY_FRY = [4, 2.6, 1.9, 1.4, 1.05];", "const PPU_BY_FRY = [4, 4, 4, 4, 4];")
sub("  const d = f - 1;   // fry 1 is the clean 3D look; every level after adds the deep fry back", "  const d = 0 * f;   // the gym table stays clean at every pump level")
sub("const P = FRY_SND[G.fry - 1], n = 2048,", "const P = FRY_SND[0], n = 2048,")
sub("bass.gain.value = 8 + G.fry * 1.6;", "bass.gain.value = 9.6;")
sub("c.imageSmoothingEnabled = G.fry < 4;", "c.imageSmoothingEnabled = true;")
sub("  const f = G.fry, kk = chill ? .5 : 1;\n  c.globalCompositeOperation = 'overlay';", "  const f = 1, kk = chill ? .5 : 1;\n  c.globalCompositeOperation = 'overlay';")
sub("c.globalAlpha = (.025 + .05 * fd) * kk; c.fillStyle = noisePat; c.fillRect(0, 0, devW, devH);", "")
sub("gr.addColorStop(0, 'rgba(255,120,0,0)'); gr.addColorStop(.55, 'rgba(255,80,0,.12)'); gr.addColorStop(.85, 'rgba(150,20,0,.55)'); gr.addColorStop(1, 'rgba(60,0,0,.85)');",
    "gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.6, 'rgba(0,0,8,.06)'); gr.addColorStop(.88, 'rgba(0,0,12,.3)'); gr.addColorStop(1, 'rgba(0,0,12,.5)');")
sub("  if (G.fry >= 3 && !chill) {", "  if (false) {   // no laser eyes on this table", 2)
sub("cg.fillText('🔥', bx - (4 - i) * 16 * u, T + 26 * u); }", "cg.fillText('💪', bx - (4 - i) * 16 * u, T + 26 * u); }")
sub("outlined(cg, 'FRY', bx - 5 * 16 * u - 2 * u, T + 26 * u, 12 * u, '#ff9a00', 'right', FONT, .25);", "outlined(cg, 'PUMP', bx - 5 * 16 * u - 2 * u, T + 26 * u, 12 * u, '#ff4fd8', 'right', FONT, .25);")
sub("cap('DEEP FRY LV ' + G.fry + ' · x' + fryX() + ' AURA', '🔥', '#ff4d00', 1.1, 1.8);", "cap('PUMP LV ' + G.fry + ' · x' + fryX() + ' AURA', '💪', '#ff4fd8', 1.1, 1.8); float(MW.x, MW.y + 46, pick(['the tingles', 'chase the pump', 'face is itchy', 'heart rate: yes']), '#ffb3f0');")
sub("cap('MAXIMUM FRY', '💀🔥', '#ff4d00', 1.2, 2.2);", "cap('SKIN SPLITTING PUMP', '💪🔥', '#ff4fd8', 1.2, 2.2);")
sub("SFX.eject(); burst(MW.x, MW.y, 14, ['#ff9a00', '#ffe100', '#fff'], 90, 120, .6); emojiPuff(MW.x, MW.y, '🔥', 2, 60);",
    "SFX.eject(); burst(MW.x, MW.y, 14, ['#ff4fd8', '#7fe8ff', '#fff'], 90, 120, .6); emojiPuff(MW.x, MW.y + 10, '💪', 2, 60);")
sub("<span>Fry level reached</span>", "<span>Pump level reached</span>")
sub("if (!chill) { cg.shadowColor = 'rgba(255,0,0,.9)'; cg.shadowBlur = size * .35; }", "cg.shadowColor = 'rgba(0,0,0,.65)'; cg.shadowBlur = size * .25;")
sub("cg.translate(x + (Math.random() - .5) * (chill ? 0 : 2 * u), y);", "cg.translate(x, y);")

# ---------- events, launch, start, save, drain, game over ----------
sub("{ id: 'lowg', name: 'LOW GRAVITY', e: '🌙',", "{ id: 'lowg', name: 'DELOAD WEEK', e: '🪶',")
sub("{ id: 'antig', name: 'GRAVITY SAID NAH', e: '🙃',", "{ id: 'antig', name: 'BAR SLIPPED', e: '🙃',")
sub("{ id: 'unit', name: 'ABSOLUTE UNIT', e: '🗿',", "{ id: 'unit', name: 'DIRTY BULK', e: '🍔',")
sub("{ id: 'smol', name: 'SMOL BALL', e: '🤏',", "{ id: 'smol', name: 'CUTTING SEASON', e: '🥦',")
sub("{ id: 'bouncy', name: 'BOUNCY CASTLE', e: '🏰',", "{ id: 'bouncy', name: 'BOX JUMPS', e: '📦',")
sub("{ id: 'zoom', name: 'ZOOMIES', e: '⚡',", "{ id: 'zoom', name: 'TREN HARD (JK, NATTY)', e: '⚡',")
sub("{ id: 'buff', name: 'FLIPPERS HIT THE GYM', e: '💪',", "{ id: 'buff', name: 'SLEEPER BUILD ACTIVATED', e: '💪',")
sub("{ id: 'ohio', name: 'OHIO GRAVITY', e: '🌀',", "{ id: 'ohio', name: 'GYM CRUSH WALKED BY', e: '😳',")
sub("{ id: 'mitosis', name: 'MITOSIS', e: '🦠', dur: 0, on() { spawnMulti(2); } },", "{ id: 'mitosis', name: 'SPOT ME BRO', e: '🤝', dur: 0, on() { spawnMulti(2); } },")
sub("if (p > .97) cap('FULL SEND', '🚀', '#ffe100', .9, 1);", "if (p > .97) cap('LIGHT WEIGHT!', '🏋️', '#ffe100', .9, 1);")
sub("""cap("WE'RE SO BACK", '😤', '#39ff14', 1, 1.4);""", """cap(new Date().getDay() === 1 ? 'INTERNATIONAL CHEST DAY' : "WE'RE ALL GONNA MAKE IT", '💪', '#39ff14', 1, 1.4);""")
sub("""cap("NAH YOU'RE GOOD", '🫡', '#00e5ff', 1, 1.6);""", "cap('SPOTTER GOT YOU', '🤝', '#00e5ff', 1, 1.6);")
sub("float(b.x, 640, 'one down 🫡', '#00e5ff');", "float(b.x, 640, 'set done 🫡', '#00e5ff');")
sub("""  SFX.flush(); say('bruh', .2, .7); vibrate(70);""", """  SFX.flush(); say(G.legDay ? 'do you even lift' : 'you skipped leg day', .3, .85); vibrate(70);""")
sub("""  cap(pick(['FLUSHED', "IT'S SO OVER", 'SKILL ISSUE', 'BRO GOT FLUSHED', "THAT'S CRAZY", 'NAH']), pick(['💀', '😭', '🚽', '💀']), '#fff', 1.2, 1.8);""",
"""  if (!G.legDay) { G.skipped++; cap('SKIPPED LEG DAY', '🐔', '#ff6b6b', 1.2, 1.8); float(TOILET.x, 600, 'chicken legs +1', '#ffb0b0'); }
  else cap(pick(['DO YOU EVEN LIFT?', 'REST DAY', 'FAILED THE REP', 'NO SPOTTER', 'NGMI', 'DROPPED THE BAR']), pick(['💀', '😭', '🥤', '🏋️']), '#fff', 1.2, 1.8);
  G.legDay = false; G.neverT = 0;""")
sub("$('#overHead').textContent = pick(['GG GO NEXT', 'SKILL ISSUE', \"IT'S SO OVER\", 'BRO GOT COOKED', 'NOT THE BALLS']);",
    "$('#overHead').textContent = G.skipped >= 2 ? 'SKIPPED LEG DAY x' + G.skipped : pick(['DO YOU EVEN LIFT?', 'NGMI', 'REST DAY FOREVER', 'CARDIO WON', 'BACK TO BRO SPLIT']);")
sub("G.combo = 0; G.comboT = 0; G.rampsHit = 0;", "G.combo = 0; G.comboT = 0; G.rampsHit = 0; gymReset();")
sub("  SPIN.cool -= dt; G.mwCool -= dt;", "  gymTick(dt);\n  SPIN.cool -= dt; G.mwCool -= dt;")
sub("float(b.x, b.y - 14, 'unstuck 🙏', '#fff');", "float(b.x, b.y - 14, 'get off your phone bro', '#fff');")
sub("float(436, 600, 'weak 💀', '#fff');", "float(436, 600, 'quarter rep 💀', '#fff');")
sub("  oneDown() { tone(660, 330, .25, 'square', .07); },",
    "  oneDown() { tone(660, 330, .25, 'square', .07); },\n"
    "  clank() { tone(1760, 1650, .16, 'square', .05); tone(2490, 2400, .12, 'triangle', .05, .01); noise(.05, .2, 'highpass', 3000, 3000, 1); },\n"
    "  whoosh() { noise(.35, .25, 'bandpass', 600, 2200, 1.4); },\n"
    "  siren() { for (let i = 0; i < 3; i++) { tone(700, 1100, .22, 'sawtooth', .05, i * .44); tone(1100, 700, .22, 'sawtooth', .05, .22 + i * .44); } },\n"
    "  shuffle() { for (let i = 0; i < 16; i++) { tone(140, 45, .12, 'sine', .22, i * .25); if (i % 2) noise(.05, .12, 'highpass', 7000, 7000, 1, i * .25); } [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .2, 'square', .04, 2 + i * .25)); },")
sub("function unlock(id) {", open('tools/gym.js').read() + "function unlock(id) {")

# ---------- drawing ----------
sub("  // gate into the plunger lane\n", "  drawGym();\n  // gate into the plunger lane\n")
sub("""    const k = .5 + .5 * Math.sin(G.time * 30), cx = MW.bx0 + 9.5, cy = MW.y;
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${120 + k * 70 | 0},20,.75)`; g.fillRect(cx - 7.5, cy - 13, 15, 26); g.restore();
    glow(cx, cy, 34, 'rgba(255,140,0,.6)');
    g.save(); g.translate(cx, cy); g.scale(1, .5); g.rotate(G.time * 6); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 5, 0, 4); g.stroke(); g.restore();""",
"""    const k = .5 + .5 * Math.sin(G.time * 30), cx = MW.x, cy = MW.y - 4;
    glow(cx, cy, 30 + k * 6, 'rgba(255,80,220,.55)'); if (Math.random() < .25) burst(cx, cy, 2, ['#ff4fd8', '#7fe8ff', '#fff'], 40, -20, .5);""")
sub("""  for (const n of NPCS) {
    const f = n.fall;
    g.save(); g.globalAlpha = 1 - f * .5; g.translate(417, n.y + 10); g.rotate(f * Math.PI / 2);
    if (f < .05) sprS('npc', -4, -10, 0, 1, 1, .5);
    spr('npc', -4, -10); g.restore();
  }""", """  for (const n of NPCS) {
    const f = n.fall;
    g.save(); g.globalAlpha = 1 - f * .5; g.translate(390, n.y + 10); g.rotate(f * Math.PI / 2);
    if (f < .05) sprS('npc', -4, -10, 0, 1, 1, .5);
    spr('npc', -4, -10); g.restore();
  }""")
sub("    const n = 'stand' + st.k, x = st.k === 'CAM' ? st.x - 2 : st.x + 1.5;\n    sprS(n, x, st.y, 0, 1, 1, .5); spr(n, x, st.y);",
    "    const n = 'stand' + st.k, fl = st.x < 218 ? -1 : 1, x = st.x - 2 * fl;\n    sprS(n, x, st.y, 0, fl, 1, .5); spr(n, x, st.y, 0, fl);")
sub("st.k === 'W' ? 'rgba(80,255,80,.7)' : st.k === 'L' ? 'rgba(255,80,80,.7)' : 'rgba(60,230,255,.7)'", "st.k === 'STARE' ? 'rgba(255,120,220,.7)' : 'rgba(200,240,255,.8)'")
sub("if (hot) glow(q.x, q.y, 20, 'rgba(200,90,255,.6)');", "if (hot) glow(q.x, q.y, 20, 'rgba(90,255,120,.6)');")
sub("glow(B.x, B.y, B.r * 1.7, 'rgba(255,246,228,.22)');", "glow(B.x, B.y, B.r * 1.5, 'rgba(255,220,120,.14)');")
sub("glow(B.x, B.y, B.r * (2.4 + f), `rgba(255,252,240,${.5 + f * .45})`);", "glow(B.x, B.y, B.r * (2.2 + f), `rgba(255,214,90,${.45 + f * .4})`);")
sub("""  sprS('spinner', SPIN.x, SPIN.y, SPIN.a);
  if (Math.abs(SPIN.w) > 6 && !chill) { g.globalAlpha = .35; spr('spinner', SPIN.x, SPIN.y, SPIN.a - SPIN.w * .025); g.globalAlpha = 1; }
  spr('spinner', SPIN.x, SPIN.y, SPIN.a);
""", "")
# drain: the protein shaker's chocolate shake swirls instead of toilet water
sub("    if (fl > 0) { g.fillStyle = 'rgba(120,230,255,.35)'; g.fillRect(x - 36, y - 12, 72, 28); }\n    g.strokeStyle = 'rgba(255,255,255,.55)';",
    "    if (fl > 0) { g.fillStyle = 'rgba(160,110,70,.35)'; g.fillRect(x - 36, y - 12, 72, 28); }\n    g.strokeStyle = 'rgba(240,215,190,.5)';")
sub("    sprS(n, f.px, f.py, rot, sx, 1, .7); spr(n, f.px, f.py, rot, sx, 1);", "    const wb = jelly(f); sprS(n, f.px, f.py, rot + wb, sx, 1, .7); spr(n, f.px, f.py, rot + wb, sx, 1);")
sub("  // pause\n  pauseBtn.x", "  if (G.mode === 'play' || G.mode === 'plunger' || G.mode === 'drain') drawGymHud(L, T);\n  // pause\n  pauseBtn.x")
# the 2D fallback art gets the new words
sub("decal(t, 'DEEP FRIED', 120, 250, 30, -.32, 'rgba(255,225,0,.5)', 'rgba(0,0,0,.45)');", "decal(t, 'NEVER SKIP LEG DAY', 218, 470, 20, -.08, 'rgba(80,255,120,.55)', 'rgba(0,0,0,.45)');")
sub("decal(t, 'deep fry edition', 352, 645, 11, 0, '#ff8fd0', null, 1, GOOF);", "decal(t, 'gym edition', 352, 645, 11, 0, '#ff8fd0', null, 1, GOOF);")
sub("decal(t, 'NUKE IT', 34, 272, 9, 0, '#fff', '#000', 1, GOOF);", "decal(t, 'PRE', 218, 212, 9, 0, '#fff', '#000', 1, GOOF);")
sub("decal(t, 'NPC', 394, 252, 10, 0, '#ddd', '#000', .95);", "decal(t, 'CARDIO', 33, 300, 9, -Math.PI / 2, '#7fe8ff', '#000', .95);")
sub("decal(t, 'SKILL ISSUE ZONE', 218, 604, 13, 0, '#ffe100', '#000', .95);", "decal(t, 'DO YOU EVEN LIFT?', 218, 604, 12, 0, '#ffe100', '#000', .95);")
# the gym table's own sprite sheet map (from tools/gymgame.py atlas), when it has been rendered
if os.path.exists('gym/art/out/atlas.json'):
    man = json.load(open('gym/art/out/atlas.json'))
    src, n = re.subn(r'const MAN = \{.*?\};\n', lambda m: 'const MAN = ' + json.dumps(man, separators=(',', ':')) + ';\n', src, count=1)
    if n != 1: sys.exit('MAN not found')
src = src.replace("</script>\n", "</script>\n</body>\n</html>\n") if src.rstrip().endswith('</script>') else src
os.makedirs('gym', exist_ok=True)
open('gym/index.html', 'w').write(src)
print('gym/index.html written', len(src))
