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
    '<li class="more"><b>Two floors.</b> LEG DAY (left ramp), the turf sled lane and the plunger take the ball upstairs. It comes back down the stairs, the turf lane or the COOL DOWN rail, which drops it onto the speed bag.</li>\n'
    '      <li class="more"><b>LEG DAY ramp</b>: hit it every ball, or the table counts it as a skipped leg day. Light L-E-G on the deck front for Never Skip Leg Day mode.</li>\n'
    '      <li class="more"><b>START</b> (centre) loads a PR attempt on the TV. Three referee lights, one timed shot each: two whites is a GOOD LIFT, two reds is NO LIFT. Hit the plates on the racked bench bar for reps (10 is a bench PR), knock down the three deadlift plates (left), and the BULK ramp feeds the pre-workout scoop upstairs.</li>\n'
    '      <li class="more"><b>Treadmill</b> (under the bench): the belt grabs the ball and throws it sideways, flips every ride and speeds up as the rides add up. <b>Speed bag</b> (right wall, under the COOL DOWN rail): hit it to set it rattling, and it can punch the ball back. Four quick hits is a FLURRY.</li>\n'
    '      <li class="more"><b>LUNK target</b> (upstairs, under the alarm): knock it down for LUNK ALARM mode: 15 s of double aura with the alarm sounding, and every ramp climbs the LUNK jackpot and adds 3 s.</li>')
sub('<li class="more"><b>Spell B-R-U-H</b> up top to raise your multiplier.</li>', '<li class="more"><b>Spell G-A-I-N-S</b> up top to raise your multiplier. We\'re all gonna make it, bruh.</li>')
sub('<a class="btn dim tableLink" href="gas/index.html">Gas station table</a><a class="btn dim tableLink" href="stonks/index.html">Stonks table</a><a class="btn dim tableLink" href="gym/index.html">Gym table</a>',
    '<a class="btn dim tableLink" href="../index.html">Classic table</a><a class="btn dim tableLink" href="../gas/index.html">Gas station table</a><a class="btn dim tableLink" href="../stonks/index.html">Stonks table</a><a class="btn dim tableLink" href="../gym-greybox-h/index.html">Gym greybox H</a>')
sub("const FONT = \"Anton", "const TABLE = 'gym';\nconst FONT = \"Anton")
src = src.replace("'bruhball3d-best'", "'bruhgym-best'")

# ---------- layout: the mezzanine, from tools/gym-layout.js ----------
a = src.index('const ARC = [...arcPts'); b = src.index('\n\n/* ================= game state')
old = src[a:b]
ramp_fns = old[old.index('// ramps: a mouth on the playfield'):old.index('const RAMPS = [')]
src = src[:a] + open('tools/gym-layout.js').read().replace('/*RAMP_FNS*/', ramp_fns) + src[b:]

# five top lanes
src = src.replace('[0, 0, 0, 0]', '[0, 0, 0, 0, 0]')
sub("G.lanes = [G.lanes[1], G.lanes[2], G.lanes[3], G.lanes[0]];", "G.lanes = [...G.lanes.slice(1), G.lanes[0]];")
sub("G.lanes = [G.lanes[3], G.lanes[0], G.lanes[1], G.lanes[2]];", "G.lanes = [G.lanes[4], ...G.lanes.slice(0, 4)];")
sub("for (let i = 0; i < 4; i++) { const inside = Math.abs(b.x - LANE_X[i]) < 12", "for (let i = 0; i < 5; i++) { const inside = Math.abs(b.x - LANE_X[i]) < 12")
sub("for (let i = 0; i < 4; i++) if (G.lanes[i]) { glow(LANE_X[i]", "for (let i = 0; i < 5; i++) if (G.lanes[i]) { glow(LANE_X[i]")
sub("const b = mkBall(436, 650)", "const b = mkBall(436, 650)") if "const b = mkBall(436, 650)" in src else None

# ---------- skins: leg flippers and a 45 plate ball by default ----------
sub("""    { id: 'clean', name: 'Clean', L: 'flipCleanL', R: 'flipCleanR' },""", """    { id: 'legs', name: 'Legs', L: 'flipLeg2L', R: 'flipLeg2R' },\n    { id: 'clean', name: 'Clean', L: 'flipCleanL', R: 'flipCleanR' },""")
sub("""    { id: 'pearl', name: 'Pearl', spr: 'ballPearl', face: false },""", """    { id: 'spring', name: 'Spring steel', spr: 'ballSpring', face: false, spin: true },\n    { id: 'black', name: 'Black 45', spr: 'ballBlack', face: false, spin: true },\n    { id: 'plate', name: '45 plate', spr: 'ballPlate', face: false, spin: true },\n    { id: 'pearl', name: 'Pearl', spr: 'ballPearl', face: false },""")
sub("const skinPick = { flip: lsGet('bruhball3d-skin-flip') || 'clean', ball: lsGet('bruhball3d-skin-ball') || 'pearl' };",
    "const skinPick = { flip: lsGet('bruhgym-skin-flip') || 'legs', ball: lsGet('bruhgym-skin-ball') || 'spring' };")
sub("lsSet('bruhball3d-skin-' + kind, skinPick[kind]);", "lsSet('bruhgym-skin-' + kind, skinPick[kind]);")
sub('<button class="btn dim" id="flipSkin" type="button">Flippers: Clean</button>', '<button class="btn dim" id="flipSkin" type="button">Flippers: Legs</button>')
sub('<button class="btn dim" id="ballSkin" type="button">Ball: Pearl</button>', '<button class="btn dim" id="ballSkin" type="button">Ball: Spring steel</button>')
# the plate rolls: it turns with the ball's travel, so its 45 spins
sub("  spr(bs.spr, 0, 0, 0, k, k);\n", "  if (bs.spin) b.rot = (b.rot || 0) + (b.vx * .0007 + b.vy * .0002); spr(bs.spr, 0, 0, bs.spin ? b.rot : 0, k, k);\n")

# ---------- physics hooks: treadmill, orbits ----------
sub("  if (b.ramp) { rideRamp(b, dt); return; }\n  const px = b.x, py = b.y;", "  if (b.ramp) { rideRamp(b, dt); return; }\n  const px = b.x, py = b.y;\n  for (const q of DECKGATES) q.s.on = py > q.y + 1;\n  gymTread(b, dt);")
sub("if (c.kind === 'bumper') onBumper(b, c.id, vn, nx, ny);", "if (c.kind === 'bumper') onBumper(b, c.id, vn, nx, ny); else gymCirc(b, c, vn, nx, ny);")
sub("  for (const f of FLIP) {\n    const ca = Math.cos(f.a)", "  gymMoving(b, R0);\n  for (const f of FLIP) {\n    const ca = Math.cos(f.a)")
sub("  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;",
    "  if (G.mode === 'play' && b.x < ORBIT.x && py >= ORBIT.sense[0] && b.y < ORBIT.sense[0] && b.vy < -120) cardio(b);\n"
    "  if (G.mode === 'play' && b.vy > 0 && py < COOL.my && b.y >= COOL.my && b.x > COOL.mx0 && b.x < COOL.mx1 - 2) { enterRamp(b, COOL); return; }\n"
    "  { const inside = Math.hypot(b.x - START.x, b.y - START.y) < 11; if (inside && !b.startIn) startHit(b); b.startIn = inside; }\n"
    "  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;")

# LUNK target and LUNK ALARM mode's double aura
sub("  } else if (s.kind === 'stand') {", "  } else if (s.kind === 'lunk') { lunkHit(b, vn);\n  } else if (s.kind === 'stand') {")
sub("const v = Math.round(n * G.mult * fryX());", "const v = Math.round(n * G.mult * fryX() * (G.lunkT > 0 ? 2 : 1));")

# ---------- ramps ----------
sub("addScore(2500 * (lit ? 2 : 1) * G.combo, end[0], end[1] - 20);",
    "addScore(2500 * (lit ? 2 : 1) * G.combo * (G.windowT > 0 ? 2 : 1), end[0], end[1] - 20); if (G.windowT > 0) { G.windowT = 0; float(end[0], end[1] - 40, 'made the anabolic window', '#ffe100'); }\n"
    "    rampRule(R, lit);\n    if (G.combo === 3) nattyOrNot(end[0], end[1]);")
sub("if (G.combo > 1) { cap('COMBO x' + G.combo, '🔥', '#39ff14',", "if (G.combo > 1) { cap('SUPERSET x' + G.combo, '🔥', '#39ff14',")
sub("else cap(R.name + (lit ? ' (LIT)' : ''), R.out === 'mw' ? '☢️' : '🚀', lit ? '#ffe100' : '#00e5ff', .95, 1.2);",
    "else rampCap(R, lit);")
sub("  if (R.out === 'inlane') {", "  if (R.out === 'deck' || R.out === 'floor') deckDrop(b, R);\n  else if (R.out === 'inlane') {")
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
    "q.cool = .3; q.flash = .3; vibrate(12); SFX.clank(); addScore(q.on ? 250 : 1000, q.x, q.y + 16); q.on = 1; if (Math.random() < .3) float(q.x, q.y + 26, pick(['curling in the bench rack?!', 'quarter squat', 'ass to grass', 'below parallel', 'knees over toes']), '#bfffbf');")
sub("""      if (st.k === 'W') { addScore(1000, 40, st.y); SFX.win(); float(50, st.y - 10, 'W 🏆', '#39ff14'); }
      else if (st.k === 'L') { addScore(1000, 40, st.y); SFX.lose(); float(50, st.y - 10, 'L + RATIO', '#ff4d4d'); }
      else { addScore(2000, 390, st.y); SFX.shutter(); cap('CAUGHT IN 4K', '📸', '#fff', .95, 1.4); flash(.3); }""",
"""      if (st.k === 'STARE') stareHit(st); else mirrorHit(st);""")
sub("cap('BRUH MOMENT x' + G.mult, '😐', '#ffe100', 1.15, 2); SFX.airhorn(); say('bruh', .2, .7);", "wagmi();")
sub("""  shake(4.5); addScore(100, B.x, B.y); SFX.shutter(); if (Math.random() < .3) SFX.fart(); emojiPuff(B.x + nx * 14, B.y + ny * 14, Math.random() < .5 ? '📸' : '✨', 1, 70);
  burst(B.x + nx * 14, B.y + ny * 14, 8, ['#fffaf0', '#ffe9b0', '#fff'], 90, 0, .4);
  if (Math.random() < .22) float(B.x, B.y - 26, pick(['content', 'pov: bounce', 'lighting is giving', 'main character', 'no filter', 'bro 💀', 'sheesh']), '#fff');""",
"""  shake(4.5); addScore(100, B.x, B.y); SFX.clank(); burst(B.x + nx * 14, B.y + ny * 14, 8, ['#ffffff', '#ffd23a', '#c9ccd8'], 90, 0, .4);
  if (Math.random() < .14) { SFX.fart(); burst(B.x, B.y + 12, 16, ['#9fdc5a', '#c8f07a', '#6aa83a'], 40, -30, 1.2); float(B.x, B.y - 26, pick(['protein fart 💨', 'who did that', 'cleared the bench', 'whey too much whey']), '#b8f07a'); }
  else if (Math.random() < .2) float(B.x, B.y - 26, pick(['clank', 'rerack your weights', 'grunting intensifies', 'one more rep', 'light weight', 'chalk up', 'swole', 'broscience', 'we go jim', 'come at me bro', 'sleeve flex']), '#fff');""")
sub("""      if (Math.random() < .35) float(b.x, b.y - 16, pick(['YEET', 'yeeted', 'get yeeted', 'bye 👋']), '#ffe100');""",
    """      if (Math.random() < .35) float(b.x, b.y - 16, pick(["it's all you bro", 'spotted', 'all you', 'up up up', 'actually bro, your form']), '#ffe100');""")
sub("    } else if (vn < -760 && G.boomCool <= 0) { SFX.boom(); G.boomCool = 1.3; shake(5); vibrate(22); }",
    "    } else if (vn < -760 && G.boomCool <= 0) { SFX.boom(); G.boomCool = 1.3; shake(5); vibrate(22); if (Math.random() < .4) gruntCheck(b, vn); }")

# ---------- pre-workout scoop ----------
sub("SFX.hum(1.3); cap('MICROWAVING', '📡', '#ff9a00', .9, 1.3);",
    "SFX.hum(1.3); cap(pick(['DRY SCOOPING', 'PRE-WORKOUT', 'SCOOP OF CREATINE']), '🥄', '#ff4fd8', .9, 1.3); G.creatine += 5; if (G.creatine === 25) { cap('CREATINE SATURATED', '💧', '#7fe8ff', 1, 1.6); addScore(10000, MW.x, MW.y - 30); float(MW.x, MW.y - 46, 'water weight +5 lb', '#bfefff'); }")
sub("const a = Math.atan2(250, 170) + rnd(-.15, .15), s = rnd(320, 380); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s;",
    "const a = Math.atan2(230, -150) + rnd(-.15, .15), s = rnd(320, 380); b.x = MW.x - 4; b.y = MW.y; b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; G.windowT = 6; float(MW.x, MW.y + 30, 'anabolic window: 6 s', '#ffe100');")
# no deep fry: the pump levels are the same aura multiplier, with a clean picture and sound
sub("const PPU_BY_FRY = [4, 2.6, 1.9, 1.4, 1.05];", "const PPU_BY_FRY = [4, 4, 4, 4, 4];")
sub("  const d = f - 1;   // fry 1 is the clean 3D look; every level after adds the deep fry back", "  const d = 0 * f;   // the gym table stays clean at every pump level")
sub("const P = FRY_SND[G.fry - 1], n = 2048,", "const P = FRY_SND[0], n = 2048,")
sub("bass.gain.value = 8 + G.fry * 1.6;", "bass.gain.value = 9.6;")
sub("c.imageSmoothingEnabled = G.fry < 2;   // hard pixel edges from the first fry level on, chunkier every level", "c.imageSmoothingEnabled = true;   // themed tables stay smooth")
sub("  const f = G.fry, kk = chill ? .5 : 1;\n  c.globalCompositeOperation = 'overlay';", "  const f = 1, kk = chill ? .5 : 1;\n  c.globalCompositeOperation = 'overlay';")
sub("c.globalAlpha = (.025 + .05 * fd) * kk; c.fillStyle = noisePat; c.fillRect(0, 0, devW, devH);", "")
sub("gr.addColorStop(0, 'rgba(255,120,0,0)'); gr.addColorStop(.55, 'rgba(255,80,0,.12)'); gr.addColorStop(.85, 'rgba(150,20,0,.55)'); gr.addColorStop(1, 'rgba(60,0,0,.85)');",
    "gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.6, 'rgba(0,0,8,.06)'); gr.addColorStop(.88, 'rgba(0,0,12,.3)'); gr.addColorStop(1, 'rgba(0,0,12,.5)');")
sub("  if (G.fry >= 3 && !chill) {", "  if (false) {   // no laser eyes on this table", 2)
sub("cg.fillText('🔥', bx - (4 - i) * 16 * u, T + 26 * u); }", "cg.fillText('💪', bx - (4 - i) * 16 * u, T + 26 * u); }")
sub("outlined(cg, 'FRY', bx - 5 * 16 * u - 2 * u, T + 26 * u, 12 * u, '#ff9a00', 'right', FONT, .25);", "outlined(cg, 'PUMP', bx - 5 * 16 * u - 2 * u, T + 26 * u, 12 * u, '#ff4fd8', 'right', FONT, .25);")
sub("cap('DEEP FRY LV ' + G.fry + ' · x' + fryX() + ' AURA', '', '#ff4d00', 1.1, 1.8);", "cap('PUMP LV ' + G.fry + ' · x' + fryX() + ' AURA', '💪', '#ff4fd8', 1.1, 1.8); float(MW.x, MW.y + 46, pick(['the tingles', 'chase the pump', 'face is itchy', 'heart rate: yes']), '#ffb3f0');")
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
sub("""  SFX.flush(); say('bruh', .2, .7); vibrate(70);""", """  SFX.zip(); say(G.legDay ? 'do you even lift' : 'you skipped leg day', .3, .85); vibrate(70);""")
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
    "  boing(v = 1) { tone(180, 520, .3, 'sine', .14 * v); tone(260, 760, .22, 'triangle', .05 * v, .03); },\n"
    "  reel() { for (let i = 0; i < 4; i++) tone(600 + i * 120, 900 + i * 120, .06, 'square', .04, i * .05); },\n"
    "  siren() { for (let i = 0; i < 3; i++) { tone(700, 1100, .22, 'sawtooth', .05, i * .44); tone(1100, 700, .22, 'sawtooth', .05, .22 + i * .44); } },\n"
    "  shuffle() { for (let i = 0; i < 16; i++) { tone(140, 45, .12, 'sine', .22, i * .25); if (i % 2) noise(.05, .12, 'highpass', 7000, 7000, 1, i * .25); } [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .2, 'square', .04, 2 + i * .25)); },")
sub("function unlock(id) {", open('tools/gym.js').read() + "function unlock(id) {")

# ---------- drawing ----------
sub("  // gate into the plunger lane\n", "  drawGym();\n  // gate into the plunger lane\n")
sub("glow(LANE_X[i], LANE_Y, 24, 'rgba(255,220,0,.75)'); spr('lane' + LETTERS[i], LANE_X[i], LANE_Y); }", "glow(LANE_X[i], LANE_Y - DK, 24, 'rgba(255,220,0,.75)'); spr('lane' + LETTERS[i], LANE_X[i], LANE_Y - DK); }")
sub("  for (const B of BUMPERS) {\n    const hit", "  g.save(); g.translate(0, -DK);\n  for (const B of BUMPERS) {\n    const hit")
sub("  }\n  for (const n of NPCS) {", "  }\n  g.restore();\n  for (const n of NPCS) {")
sub("  for (const b of balls) if (!b.ramp && (G.mode !== 'drain' || b.y < DRAIN_Y)) drawBall3D(b);", "  for (const b of balls) if (!b.ramp && (G.mode !== 'drain' || b.y < DRAIN_Y)) drawBall3D(b);")
sub("  for (const b of balls) if (b.ramp && b.ramp.R.layer !== 'lo') drawBall3D(b);\n}", "  for (const b of balls) if (b.ramp && b.ramp.R.layer !== 'lo') drawBall3D(b);\n  drawGymTop();\n}")
sub("  const z = b.ramp ? b.z : 0, r = b.r * (1 + z / 80), k = r / 16, bs = skin('ball');", "  const up = b.ramp, fz = floorZ(b.x, b.y), zz = up ? b.z : fz, z = up ? Math.max(0, b.z - fz) : 0, r = b.r * (1 + z / 80), k = r / 16, bs = skin('ball');\n  g.save(); g.translate(0, -zz * TILT);")
sub("  sprS(bs.spr, b.x, b.y, 0, k, k, .8 * (1 + z / 10));", "  sprS(bs.spr, b.x, b.y + z * TILT, 0, k, k, .8 * (1 + z / 10));")
sub("  drawLasers(b, r);\n}", "  drawLasers(b, r);\n  g.restore();\n}")
sub("window.__BB = { G,", "window.__BB = { cycleCam, camInfo: () => ({ mode: CAM_MODES[camMode], viewH }), COOL, SPIN, TREAD, SB, SBS, LUNKT, attShot, BENCH, START, DECKGATES, floorZ, railY, PF, circs, segs, XLANE, G,")
sub("""    const k = .5 + .5 * Math.sin(G.time * 30), cx = MW.bx0 + 9.5, cy = MW.y;
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${120 + k * 70 | 0},20,.75)`; g.fillRect(cx - 7.5, cy - 13, 15, 26); g.restore();
    glow(cx, cy, 34, 'rgba(255,140,0,.6)');
    g.save(); g.translate(cx, cy); g.scale(1, .5); g.rotate(G.time * 6); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 5, 0, 4); g.stroke(); g.restore();""",
"""    const k = .5 + .5 * Math.sin(G.time * 30), cx = MW.x, cy = MW.y - DK;
    glow(cx, cy, 30 + k * 6, 'rgba(255,80,220,.55)'); if (Math.random() < .25) burst(cx, cy, 2, ['#ff4fd8', '#7fe8ff', '#fff'], 40, -20, .5);""")
sub("""  for (const n of NPCS) {
    const f = n.fall;
    g.save(); g.globalAlpha = 1 - f * .5; g.translate(417, n.y + 10); g.rotate(f * Math.PI / 2);
    if (f < .05) sprS('npc', -4, -10, 0, 1, 1, .5);
    spr('npc', -4, -10); g.restore();
  }""", """  for (const n of NPCS) {
    const f = n.fall;
    g.save(); g.globalAlpha = 1 - f * .5; g.translate(68, n.y + 10); g.rotate(-f * Math.PI / 2);
    if (f < .05) sprS('npc', -4, -10, 0, 1, 1, .5);
    spr('npc', -4, -10); g.restore();
  }""")
sub("    const n = 'stand' + st.k, x = st.k === 'CAM' ? st.x - 2 : st.x + 1.5;\n    sprS(n, x, st.y, 0, 1, 1, .5); spr(n, x, st.y);",
    "    const n = 'stand' + st.k, fl = st.x < 218 ? -1 : 1, x = st.x - 2 * fl;\n    sprS(n, x, st.y, 0, fl, 1, .5); spr(n, x, st.y, 0, fl);")
sub("st.k === 'W' ? 'rgba(80,255,80,.7)' : st.k === 'L' ? 'rgba(255,80,80,.7)' : 'rgba(60,230,255,.7)'", "st.k === 'STARE' ? 'rgba(255,120,220,.7)' : 'rgba(200,240,255,.8)'")
sub("if (hot) glow(q.x, q.y, 20, 'rgba(200,90,255,.6)');", "if (hot) glow(q.x, q.y, 20, 'rgba(90,255,120,.6)');")
# camera test: Follow (the original), 2 zones or 3 zones, switched in the pause menu (or C on a keyboard) and remembered.
# Zones split the table into fixed camera stops from the top to the bottom. The camera holds a stop while the ball is
# comfortably in view, then glides to the next stop with an eased move instead of tracking the ball one to one. A
# fast ball can still never leave the screen: if it gets near an edge the camera keeps it in view
sub('      <button class="btn dim" id="chillBtn" type="button">Flashing on</button>',
    '      <button class="btn dim" id="chillBtn" type="button">Flashing on</button>\n      <button class="btn dim" id="camBtn" type="button">Camera: follow</button>')
sub("""    cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 4.5));
    if (G.mode === 'play') {""", """    if (camMode > 0) { camZones(b, dt); return; }
    camZ.k = -1;
    cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 4.5));
    if (G.mode === 'play') {""")
sub("/* ================= camera: up and down only, fixed zoom ================= */",
"""/* ================= camera: up and down only, fixed zoom ================= */
const CAM_MODES = ['follow', '2 zones', '3 zones'];
let camMode = Math.max(0, CAM_MODES.indexOf(lsGet('bruhball-cam') || 'follow'));
const camZ = { k: -1, from: 0, to: 0, t: 1 };
function camZones(b, dt) {
  const n = camMode + 1, lo = Y_MIN, hi = Y_MAX - viewH, stops = [];
  for (let i = 0; i < n; i++) stops.push(lo + (hi - lo) * i / (n - 1));
  const m = Math.min(40, viewH * .14), inZ = (s, mm) => b.y > s + mm && b.y < s + viewH - mm;
  let k = camZ.k;
  if (G.mode === 'plunger' || G.mode === 'drain') k = n - 1;
  else if (k < 0 || !inZ(stops[k], m)) {
    // the stop that holds the ball most comfortably, else the nearest one
    let best = -1, bd = 1e9;
    for (let i = 0; i < n; i++) { const d = Math.abs(b.y - (stops[i] + viewH / 2)); if (inZ(stops[i], m) && d < bd) { bd = d; best = i; } }
    if (best < 0) for (let i = 0; i < n; i++) { const d = Math.abs(b.y - (stops[i] + viewH / 2)); if (d < bd) { bd = d; best = i; } }
    k = best;
  }
  if (k !== camZ.k) { camZ.k = k; camZ.from = cam.y; camZ.t = 0; }
  camZ.to = stops[k]; camZ.t = Math.min(1, camZ.t + dt / .5);
  const e = camZ.t < .5 ? 4 * camZ.t ** 3 : 1 - (-2 * camZ.t + 2) ** 3 / 2;
  cam.y = camZ.from + (camZ.to - camZ.from) * e;
  if (G.mode === 'play') {   // never lose a fast ball off the screen; shift the glide with it so it stays smooth
    const h = m * .5, y0 = cam.y;
    if (b.y - cam.y < h) cam.y = b.y - h; if (b.y - cam.y > viewH - h) cam.y = b.y - viewH + h;
    camZ.from += cam.y - y0;
  }
  cam.y = clamp(cam.y, Y_MIN, Y_MAX - viewH);
}
function cycleCam() { camMode = (camMode + 1) % CAM_MODES.length; camZ.k = -1; lsSet('bruhball-cam', CAM_MODES[camMode]); updateBtns(); }""")
sub("""  $('#chillBtn').textContent = chill ? 'Flashing off' : 'Flashing on';
}""", """  $('#chillBtn').textContent = chill ? 'Flashing off' : 'Flashing on';
  $('#camBtn').textContent = 'Camera: ' + CAM_MODES[camMode];
}
$('#camBtn').addEventListener('click', () => cycleCam());""")
sub("""  if (e.code === 'KeyP' || e.code === 'Escape') {""", """  if (e.code === 'KeyC') { cycleCam(); e.preventDefault(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') {""")
# the ball: no white ring around it, and the dark backing only fills the sphere (no rim past its edge)
sub("""  // dark edge and a thin white ring so the ball pops on any part of the table
  g.beginPath(); g.arc(0, 0, r + 1.5, 0, 6.29); g.fillStyle = 'rgba(20,0,30,.85)'; g.fill();
""", """  // a dark fill inside the spring so it reads as a sphere, with no outline around it
  g.beginPath(); g.arc(0, 0, r * .92, 0, 6.29); g.fillStyle = 'rgba(20,0,30,.85)'; g.fill();
""")
sub("""  g.beginPath(); g.arc(0, 0, r + .55, 0, 6.29); g.lineWidth = .9; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
  if (bs.face) drawFace(b, r);""", """  if (bs.face) drawFace(b, r);""")
sub("glow(B.x, B.y, B.r * 1.7, 'rgba(255,246,228,.22)');", "glow(B.x, B.y, B.r * 1.5, 'rgba(255,220,120,.14)');")
sub("glow(B.x, B.y, B.r * (2.4 + f), `rgba(255,252,240,${.5 + f * .45})`);", "glow(B.x, B.y, B.r * (2.2 + f), `rgba(255,214,90,${.45 + f * .4})`);")
sub("""  sprS('spinner', SPIN.x, SPIN.y, SPIN.a);
  if (Math.abs(SPIN.w) > 6 && !chill) { g.globalAlpha = .35; spr('spinner', SPIN.x, SPIN.y, SPIN.a - SPIN.w * .025); g.globalAlpha = 1; }
  spr('spinner', SPIN.x, SPIN.y, SPIN.a);
""", """  // the speed bags: a short swivel chain from the board, the bag rattling out and back, jiggling after a hit
  for (const S of SBS) { const wy = S.wob * Math.sin(G.time * 31), ang = S.ax * (S.d * .05 + wy * .05);
    g.strokeStyle = '#9aa0ad'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(S.px - 5 * S.ax, S.py - 4); g.lineTo(S.x - S.ax, S.y - 4 + wy); g.stroke();
    sprS('speedBag', S.x, S.y + wy, ang, 1, 1, .6); spr('speedBag', S.x, S.y + wy, ang); }
""")
sub("pick(['fidget god', 'spin to win', 'wheee', 'aura +∞'])", "pick(['spin class', 'clip in bro', 'feel the burn', 'RPM up', 'peloton who'])")
# drain: a gym bag. Its zipper zips shut across the mouth on a drain
sub("""  {
    const { x, y } = TOILET, fl = G.flushT > 0 ? G.flushT : 0;
    g.save(); g.beginPath(); g.ellipse(x, y + 2, 35, 12, 0, 0, 6.29); g.clip();
    if (fl > 0) { g.fillStyle = 'rgba(120,230,255,.35)'; g.fillRect(x - 36, y - 12, 72, 28); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; g.lineCap = 'round';
    const sp = G.time * (fl > 0 ? 9 : .8);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x, y + 2, 30 - i * 7, 10 - i * 2.3, 0, sp + i, sp + i + 2.2); g.stroke(); }
    g.restore();
  }""", "  drawBagZip();")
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
sub('const FRY_CAP = Infinity;', 'const FRY_CAP = 5;   // this table tops out at five levels')
from iosfs import patch as ios_fullscreen_fix  # iPad and iPhone: no page fullscreen, Add to Home Screen tip instead
src = ios_fullscreen_fix(src)
src = src.replace('<script src="core/physics.js"></script>', '<script src="../core/physics.js"></script>')  # shared physics, one folder up
src = src.rstrip() + "\n</body>\n</html>\n" if src.rstrip().endswith('</script>') else src
os.makedirs('gym', exist_ok=True)
open('gym/index.html', 'w').write(src)
print('gym/index.html written', len(src))
