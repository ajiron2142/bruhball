# make-stonks.py: builds stonks/index.html (the stonks table) from index.html by swapping layout, rules and theme.
# A parody of finance meme culture with original names only: $RUG, GameStock, RobbingHood, Grandma's Inheritance.
# Usage: python3 tools/make-stonks.py   (run from the repo root; re-run after changing the main game)
import re, sys, os, json
src = open('index.html').read()
def sub(old, new, count=1):
    global src
    n = src.count(old)
    if n < count or (count == 1 and n != 1): sys.exit(f'patch failed ({n} hits): {old[:70]!r}')
    src = src.replace(old, new)

# ---------- page ----------
sub('<title>Bruhball 3D</title>', '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Bruhball Stonks</title>')
sub('<div id="stage"><canvas id="cv" aria-label="Bruhball 3D pinball table">', '</head>\n<body>\n<div id="stage"><canvas id="cv" aria-label="Bruhball stonks pinball table">')
sub('<div class="eyebrow">3D Edition</div>', '<div class="eyebrow">Stonks Edition · not financial advice</div>')
sub('<p>Fresh out the box. Microwave it to deep fry the whole table.</p>', "<p>Pump the price with ramps, ring the bell to sell, and try not to lose grandma's inheritance.</p>")
sub('<div class="emo" aria-hidden="true">😂🔥💯💀</div>', '<div class="emo" aria-hidden="true">📈🚀💎🦍</div>')
sub('<li class="more"><b>Microwave the ball</b> (left side) to deep fry the table. More fry, more aura.</li>',
    '<li class="more"><b>Ramps pump the price.</b> Ring the bell (left) to sell. Sell high enough and you keep grandma\'s inheritance.</li>\n'
    '      <li class="more"><b>Knock down the 3 shorts</b> for a GameStock short squeeze. Watch out for rug pulls.</li>')
sub('<li class="more"><b>Spell B-R-U-H</b> up top to raise your multiplier.</li>', '<li class="more"><b>Spell H-O-D-L</b> up top to raise your multiplier. The money printer prints more aura.</li>\n'
    '      <li class="more"><b>Shots buy fake stocks:</b> PUMP ramp and BUY sling $RUG, TO THE MOON $WOOF, shorts $GSTK, bumpers $COPE, buy the dip $BBB, the printer $GREED, the latte $LOST, A-P-E $LUNA, H-O-D-L $OFF, the YOLO paddle on the wheel $EXIT. Ring the bell to sell it all. Drain and it gets sold for you at a loss.</li>\n'
    '      <li class="more"><b>Light A-P-E</b> to YOLO a fifth of your aura. Ramps double it or wipe it. Ring the bell to cash out.</li>')
sub('<button class="btn dim" id="ballSkin" type="button">Ball: Pearl</button></div>', '<button class="btn dim" id="ballSkin" type="button">Ball: Steel</button></div>')
sub('<a class="btn dim tableLink" href="gas/index.html">Gas station table</a><a class="btn dim tableLink" href="stonks/index.html">Stonks table</a><a class="btn dim tableLink" href="gym/index.html">Gym table</a>',
    '<a class="btn dim tableLink" href="../index.html">Classic table</a><a class="btn dim tableLink" href="../gas/index.html">Gas station table</a><a class="btn dim tableLink" href="../gym/index.html">Gym table</a>')
sub("const FONT = \"Anton", "const TABLE = 'stonks';\nconst FONT = \"Anton")

# ---------- skins and saves ----------
sub("{ id: 'pearl', name: 'Pearl', spr: 'ballPearl', face: false },", "{ id: 'steel', name: 'Steel', spr: 'ballSteel', face: false },")
sub("ball: lsGet('bruhball3d-skin-ball') || 'pearl' }", "ball: lsGet('bruhball3d-skin-ball') || 'steel' }")
src = src.replace("'bruhball3d-best'", "'bruhstonks-best'")

# ---------- layout ----------
sub("chain([[XLANE, 560], [278, 634]], { t: 3 });",
    "chain([[XLANE, 560], [278, 634]], { t: 3 });\n"
    "// left orbit (buy the dip): a guide wall that splits a lane off the left wall and curves into the top arch\n"
    "const ORBIT = { x: 54, y0: 430, cy: 110, r: 48, a1: 1.32 * Math.PI, sense: [214, 300] };\n"
    "chain([[ORBIT.x, ORBIT.y0], [ORBIT.x, ORBIT.cy], ...arcPts(102, ORBIT.cy, ORBIT.r, Math.PI, ORBIT.a1, 10).slice(1)], { t: 2.5, e: .4 });\n"
    "// stonks print: the live chart screen, grandma's portrait (her eyes follow the ball) and the GameStock store\n"
    "const SCREEN = { x: 218, y: 452, w: 150, h: 62 };\n"
    "const GRAN = { x: 106, y: 440, eyes: [[-4.6, -2.6], [4.6, -2.6]], er: 2.4, full: 50000 };\n"
    "const STORE = { x: 330, y: 410 };")
sub("// top lanes: B R U H\nconst LANE_X = [160, 200, 240, 280], LANE_Y = 62, LETTERS = 'BRUH';", "// top lanes: H O D L\nconst LANE_X = [160, 200, 240, 280], LANE_Y = 62, LETTERS = 'HODL';")
sub("// ring light pop bumpers\nconst BUMPERS = [{ x: 180, y: 140, r: 17 }, { x: 256, y: 140, r: 17 }, { x: 218, y: 198, r: 17 }, { x: 72, y: 172, r: 14 }, { x: 364, y: 172, r: 14 }];",
    "// slushie cup pop bumpers: one nest of three under the top lanes\nconst BUMPERS = [{ x: 180, y: 140, r: 17 }, { x: 256, y: 140, r: 17 }, { x: 218, y: 198, r: 17 }];")
sub("// microwave: a box on the left wall with the saucer at its door\nconst MW = { x: 50, y: 300, bx0: 14, bx1: 38, by0: 284, by1: 316 };",
    "// money printer: a box against the orbit wall with the saucer at its door\nconst MW = { x: 92, y: 330, bx0: 57, bx1: 80, by0: 314, by1: 346 };")
sub("// NPC drop targets on the right wall", "// hedge fund SHORT drop targets on the right wall")
sub("// standups: W and L on the left wall, the 4K camera on the right\nconst STANDS = [\n  { x: 15, y: 392, k: 'W' }, { x: 15, y: 424, k: 'L' }, { x: 421, y: 412, k: 'CAM' },\n]",
    "// standups: the bell (ring it to sell) on the orbit wall, the money guru's latte on the right\nconst STANDS = [\n  { x: 58, y: 398, k: 'BELL' }, { x: 421, y: 412, k: 'GURU' },\n]")
sub("// fidget spinner in the middle", "// the wheel of options in the middle (CALLS, PUTS, YOLO paddles round a gold coin)")
sub("""  mkRamp({ name: 'SEND IT', mx0: 100, mx1: 136, my: 276, h: 50, zEnd: 3, drop: 170, out: 'inlane', layer: 'hi',
    ctrl: [[118, 276], [118, 230], [119, 180], [121, 140], [128, 106], [146, 88], [186, 82], [270, 82], [330, 84], [366, 96], [390, 122], [399, 160], [399, 240], [399, 340], [399, 440], [398, 500], [394, 540], [384, 564]] }),
  mkRamp({ name: 'NUKE', mx0: 300, mx1: 336, my: 276, h: 22, zEnd: 14, drop: 110, out: 'mw', layer: 'lo',
    ctrl: [[318, 276], [320, 230], [322, 180], [318, 142], [302, 120], [262, 111], [160, 111], [104, 113], [70, 126], [48, 154], [40, 200], [42, 248], [48, 282]] }),""",
"""  // TO THE MOON (high): up the left, over the top lanes, down the right side onto the right inlane
  mkRamp({ name: 'TO THE MOON', mx0: 118, mx1: 154, my: 300, h: 50, zEnd: 3, drop: 170, out: 'inlane', layer: 'hi',
    ctrl: [[136, 300], [136, 252], [137, 204], [139, 160], [146, 126], [162, 102], [196, 90], [270, 88], [330, 90], [366, 100], [390, 124], [399, 160], [399, 240], [399, 340], [399, 440], [398, 500], [394, 540], [384, 564]] }),
  // PUMP (low): under the pop bumpers and down into the money printer
  mkRamp({ name: 'PUMP', mx0: 300, mx1: 336, my: 276, h: 22, zEnd: 14, drop: 110, out: 'mw', layer: 'lo',
    ctrl: [[318, 276], [320, 254], [312, 238], [290, 234], [240, 235], [170, 236], [132, 240], [110, 254], [98, 276], [94, 300], [92, 318]] }),""")
sub("// S U S standups under the bumpers\nconst SUS = [190, 218, 246].map((x, i) => ({ x, y: 258, ch: 'SUS'[i],", "// A P E gold bar standups under the bumpers\nconst SUS = [190, 218, 246].map((x, i) => ({ x, y: 258, ch: 'APE'[i],")
sub("const GEOX = { RAMPS:", "const GEOX = { TABLE: 'stonks', ORBIT, SCREEN, GRAN, STORE, RAMPS:")

# ---------- rules and jokes ----------
# ramps pump the price; the high ramp is the moon shot
sub("addScore(2500 * (lit ? 2 : 1) * G.combo, end[0], end[1] - 20);", "addScore(2500 * (lit ? 2 : 1) * G.combo, end[0], end[1] - 20); pump(R.layer === 'hi' ? 1.8 : 1.4, end[0], end[1]); buy(R.layer === 'hi' ? 'WOOF' : 'RUG', end[0], end[1]); yoloRoll(end[0], end[1]);")
sub("cap(R.name + (lit ? ' (LIT)' : ''), R.out === 'mw' ? '☢️' : '🚀',", "cap(R.name + (lit ? ' (LIT)' : ''), R.out === 'mw' ? '📈' : '🚀',")
sub("else { b.x = 48; b.y = 284; b.vx = 0; b.vy = 40; }", "else { b.x = MW.x; b.y = MW.y - 14; b.vx = 0; b.vy = 40; }")
sub("pick(['fidget god', 'spin to win', 'wheee', 'aura +∞'])", "pick(['sir, this is a casino', 'calls', 'puts', 'YOLO', 'theta gang', 'spin to win'])")
# shorts: knock all three down for the GameStock short squeeze
sub("""      const n = NPCS[s.id]; s.on = false; n.fall = .001; addScore(750, 400, n.y); SFX.oof(); shake(3); vibrate(14);
      burst(408, n.y, 8, ['#cfcfcf', '#fff'], 60, 160, .5); float(390, n.y - 14, pick(['NPC down', 'oof', 'ragdolled', 'touch grass']), '#ddd');
      if (NPCS.every(q => !q.s.on)) { addScore(7500, 380, 300); cap('NPC SPEEDRUN ANY%', '🏃', '#ffe100', 1, 1.8); SFX.airhorn(); G.npcReset = 2.2; flash(.25); }""",
"""      const n = NPCS[s.id]; s.on = false; n.fall = .001; addScore(750, 400, n.y); SFX.oof(); shake(3); vibrate(14);
      burst(408, n.y, 8, ['#ff2e4d', '#fff', '#ffcf3a'], 60, 160, .5); float(390, n.y - 14, pick(['short covered', 'hedgie cope', 'shorts down', 'margin called']), '#ff8a9a'); buy('GSTK', 390, n.y);
      if (NPCS.every(q => !q.s.on)) {
        G.npcReset = 2.2;
        if (G.squeezeT > 0) { addScore(10000, 380, 300); cap('SQUEEZE HARDER', '🩳', '#39ff88', 1, 1.6); SFX.airhorn(); G.squeezeT += 6; pump(1.5, 380, 300); }
        else startSqueeze();
      }""")
sub("""        SUS.forEach(t => { t.on = 0; t.flash = .6; }); addScore(7500, 218, 240); cap('KINDA SUS', '🤨', '#ff4fb0', 1.1, 1.8);""",
    """        SUS.forEach(t => { t.on = 0; t.flash = .6; }); addScore(7500, 218, 240); cap('APE MODE', '🦍', '#ffcf3a', 1.1, 1.8); pump(1.25, 218, 250); yoloStart(); buy('LUNA', 218, 250);""")
sub("""      if (st.k === 'W') { addScore(1000, 40, st.y); SFX.win(); float(50, st.y - 10, 'W 🏆', '#39ff14'); }
      else if (st.k === 'L') { addScore(1000, 40, st.y); SFX.lose(); float(50, st.y - 10, 'L + RATIO', '#ff4d4d'); }
      else { addScore(2000, 390, st.y); SFX.shutter(); cap('CAUGHT IN 4K', '📸', '#fff', .95, 1.4); flash(.3); }""",
"""      if (st.k === 'BELL') ringBell(st);
      else guruHit(st);""")
# BUY and SELL slings; the BUY side goes dead while RobbingHood has buying switched off
sub("""    const sl = SLING[s.id];
    if (vn < -30 && sl.cool <= 0) {""",
"""    const sl = SLING[s.id];
    if (s.id === 0 && G.buyOffT > 0) { if (vn < -30 && sl.cool <= 0) { sl.cool = .4; SFX.fizzle(); float(b.x, b.y - 16, pick(['button disabled', 'sell only lol', 'buying is paused']), '#bbb'); } }
    else if (vn < -30 && sl.cool <= 0) {""")
sub("""      if (Math.random() < .35) float(b.x, b.y - 16, pick(['YEET', 'yeeted', 'get yeeted', 'bye 👋']), '#ffe100');""",
"""      if (s.id === 0) { pump(1.03, b.x, b.y); if (G.buyOffT <= 0) buy('RUG', b.x, b.y, 50, true); } else if (G.mode === 'play') { sellRug(b.x, b.y); setPrice(G.price * .97); }
      if (Math.random() < .35) float(b.x, b.y - 16, pick(s.id === 0 ? ['BUY', 'bought the top', 'FOMO', 'all in'] : ['SELL', 'sold the bottom', 'paper hands', 'panic sold']), s.id === 0 ? '#39ff88' : '#ff4d6a');""")
# diamond pop bumpers
sub("""  shake(4.5); addScore(100, B.x, B.y); SFX.shutter(); if (Math.random() < .3) SFX.fart(); emojiPuff(B.x + nx * 14, B.y + ny * 14, Math.random() < .5 ? '📸' : '✨', 1, 70);
  burst(B.x + nx * 14, B.y + ny * 14, 8, ['#fffaf0', '#ffe9b0', '#fff'], 90, 0, .4);
  if (Math.random() < .22) float(B.x, B.y - 26, pick(['content', 'pov: bounce', 'lighting is giving', 'main character', 'no filter', 'bro 💀', 'sheesh']), '#fff');""",
"""  shake(4.5); addScore(100, B.x, B.y); SFX.gem(); if (Math.random() < .2) SFX.fart(); emojiPuff(B.x + nx * 14, B.y + ny * 14, Math.random() < .5 ? '💎' : '📈', 1, 70);
  burst(B.x + nx * 14, B.y + ny * 14, 8, ['#c8f3ff', '#5fc8ee', '#fff'], 90, 0, .4); pump(1.02); yoloBump(); buy('COPE', B.x, B.y, 7, true);
  if (Math.random() < .22) float(B.x, B.y - 26, pick(['diamond hands', 'HODL', 'stonks', 'number go up', 'wen lambo', 'buy the dip', 'ser', 'gm', 'up only']), '#c8f3ff');""")
sub("cap('BRUH MOMENT x' + G.mult, '😐', '#ffe100', 1.15, 2); SFX.airhorn(); say('bruh', .2, .7);", "cap('HODL x' + G.mult, '💎🙌', '#c8f3ff', 1.15, 2); buy('OFF', 220, 80); SFX.airhorn(); say('hodl', .3, .8);")
sub("SFX.hum(1.3); cap('MICROWAVING', '📡', '#ff9a00', .9, 1.3);", "SFX.hum(1.3); cap('MONEY PRINTER GO BRRR', '🖨️', '#39ff88', .9, 1.3); pump(1.3, MW.x + 30, MW.y); buy('GREED', MW.x + 30, MW.y);")
# events get finance names
sub("{ id: 'lowg', name: 'LOW GRAVITY', e: '🌙',", "{ id: 'lowg', name: 'MOON GRAVITY', e: '🌙',")
sub("{ id: 'antig', name: 'GRAVITY SAID NAH', e: '🙃',", "{ id: 'antig', name: 'FLASH CRASH', e: '📉',")
sub("{ id: 'unit', name: 'ABSOLUTE UNIT', e: '🗿',", "{ id: 'unit', name: 'TOO BIG TO FAIL', e: '🏦',")
sub("{ id: 'smol', name: 'SMOL BALL', e: '🤏',", "{ id: 'smol', name: 'PENNY STOCK', e: '🪙',")
sub("{ id: 'bouncy', name: 'BOUNCY CASTLE', e: '🏰',", "{ id: 'bouncy', name: 'DEAD CAT BOUNCE', e: '🐈',")
sub("{ id: 'zoom', name: 'ZOOMIES', e: '⚡',", "{ id: 'zoom', name: 'HIGH FREQUENCY TRADING', e: '⚡',")
sub("{ id: 'buff', name: 'FLIPPERS HIT THE GYM', e: '💪',", "{ id: 'buff', name: 'BULL MARKET', e: '🐂',")
sub("{ id: 'ohio', name: 'OHIO GRAVITY', e: '🌀',", "{ id: 'ohio', name: 'VOLATILITY', e: '🌀',")
sub("{ id: 'mitosis', name: 'MITOSIS', e: '🦠', dur: 0, on() { spawnMulti(2); } },", "{ id: 'mitosis', name: 'STOCK SPLIT', e: '🪓', dur: 0, on() { spawnMulti(2); setPrice(G.price / 3); } },")
# launch, start, ball save, drain and game over
sub("if (p > .97) cap('FULL SEND', '🚀', '#ffe100', .9, 1);", "if (p > .97) cap('TO THE MOON', '🚀', '#39ff88', .9, 1);")
sub("""cap("WE'RE SO BACK", '😤', '#39ff14', 1, 1.4);""", "cap('MARKET OPEN', '🔔', '#39ff88', 1, 1.4);")
sub("""cap("NAH YOU'RE GOOD", '🫡', '#00e5ff', 1, 1.6);""", "cap('BAILOUT APPROVED', '🏦', '#00e5ff', 1, 1.6);")
sub("""  cap(pick(['FLUSHED', "IT'S SO OVER", 'SKILL ISSUE', 'BRO GOT FLUSHED', "THAT'S CRAZY", 'NAH']), pick(['💀', '😭', '🚽', '💀']), '#fff', 1.2, 1.8);""",
"""  cap(pick(['MARGIN CALL', 'RUGGED', 'L POSTED', 'BAGHOLDER', 'LIQUIDATED', 'PORTFOLIO FLUSHED']), pick(['📉', '💸', '🚽', '😭']), '#fff', 1.2, 1.8);
  if (G.inh > 0) G.inh = 0; moodKick(-2); yoloLose('LIQUIDATED'); sellAll(SCREEN.x, SCREEN.y, .7, 'MARGIN CALL');
  setPrice(1); G.squeezeT = 0; G.buyOffT = 0; G.lockT = 0; G.hoodT = 0;""")
sub("$('#overHead').textContent = pick(['GG GO NEXT', 'SKILL ISSUE', \"IT'S SO OVER\", 'BRO GOT COOKED', 'NOT THE BALLS']);",
    "$('#overHead').textContent = pick(['MARGIN CALLED', 'GG NGMI', 'LIQUIDATED', 'WOULD YOU LIKE FRIES WITH THAT LOSS?', 'DOWN BAD']);")
sub("  G.autoT = auto ? .7 : 0; G.hicT = rnd(7, 12);", "  G.autoT = auto ? .7 : 0; G.hicT = rnd(7, 12);\n  if (G.hist) { G.inh = GRAN.full; G.inhDone = false; }")
sub("G.combo = 0; G.comboT = 0; G.rampsHit = 0;", "G.combo = 0; G.comboT = 0; G.rampsHit = 0; stonksReset();")
# RobbingHood locks the left flipper for a moment when it switches buying off
sub("const pressed = f.side ? inR : inL,", "const pressed = (f.side ? inR : inL) && !(f.side === 0 && G.lockT > 0),")
sub("  SPIN.cool -= dt; G.mwCool -= dt;", "  stonksTick(dt);\n  SPIN.cool -= dt; G.mwCool -= dt;")
sub("  oneDown() { tone(660, 330, .25, 'square', .07); },",
    "  oneDown() { tone(660, 330, .25, 'square', .07); },\n"
    "  gem() { tone(1760, 2637, .12, 'triangle', .08); tone(3520, 3520, .08, 'sine', .03, .03); },\n"
    "  bell() { tone(1318, 1318, 1.1, 'sine', .14); tone(2637, 2637, .7, 'sine', .05); tone(3951, 3951, .4, 'sine', .02); },\n"
    "  cash() { noise(.06, .25, 'highpass', 4000, 4000, 1); [1568, 2093].forEach((f, i) => tone(f, f, .18, 'square', .06, .05 + i * .07)); },")
# buy the dip: the left orbit
sub("  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;",
    "  if (G.mode === 'play' && b.x < ORBIT.x && py >= ORBIT.sense[0] && b.y < ORBIT.sense[0] && b.vy < -120) buyDip(b);\n"
    "  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;")
sub("    SPIN.cool = .18; SFX.whir(); addScore(250, b.x, b.y); vibrate(8);", "    SPIN.cool = .18; SFX.whir(); addScore(250, b.x, b.y); vibrate(8); if (vn < -110) wheelArm();")
sub("  spr('spinner', SPIN.x, SPIN.y, SPIN.a);\n", "  spr('spinner', SPIN.x, SPIN.y, SPIN.a);\n  drawWheel();\n")
sub("function unlock(id) {", open('tools/stonks.js').read() + "function unlock(id) {")

# ---------- no deep fry on this table: the money printer runs QE rounds instead (same aura multiplier, clean picture and sound) ----------
sub("const PPU_BY_FRY = [4, 2.6, 1.9, 1.4, 1.05];", "const PPU_BY_FRY = [4, 4, 4, 4, 4];")
sub("  const d = f - 1;   // fry 1 is the clean 3D look; every level after adds the deep fry back", "  const d = 0 * f;   // the stonks table stays clean at every QE round")
sub("const P = FRY_SND[G.fry - 1], n = 2048,", "const P = FRY_SND[0], n = 2048,")
sub("bass.gain.value = 8 + G.fry * 1.6;", "bass.gain.value = 9.6;")
sub("c.imageSmoothingEnabled = G.fry < 2;   // hard pixel edges from the first fry level on, chunkier every level", "c.imageSmoothingEnabled = true;   // themed tables stay smooth")
sub("  const f = G.fry, kk = chill ? .5 : 1;\n  c.globalCompositeOperation = 'overlay';", "  const f = 1, kk = chill ? .5 : 1;\n  c.globalCompositeOperation = 'overlay';")
sub("c.globalAlpha = (.025 + .05 * fd) * kk; c.fillStyle = noisePat; c.fillRect(0, 0, devW, devH);", "")
sub("gr.addColorStop(0, 'rgba(255,120,0,0)'); gr.addColorStop(.55, 'rgba(255,80,0,.12)'); gr.addColorStop(.85, 'rgba(150,20,0,.55)'); gr.addColorStop(1, 'rgba(60,0,0,.85)');",
    "gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.6, 'rgba(0,0,8,.06)'); gr.addColorStop(.88, 'rgba(0,0,12,.3)'); gr.addColorStop(1, 'rgba(0,0,12,.5)');")
sub("  if (G.fry >= 3 && !chill) {", "  if (false) {   // no laser eyes on this table", 2)
sub("cg.fillText('🔥', bx - (4 - i) * 16 * u, T + 26 * u); }", "cg.fillText('💵', bx - (4 - i) * 16 * u, T + 26 * u); }")
sub("outlined(cg, 'FRY', bx - 5 * 16 * u - 2 * u, T + 26 * u, 12 * u, '#ff9a00', 'right', FONT, .25);", "outlined(cg, 'QE', bx - 5 * 16 * u - 2 * u, T + 26 * u, 12 * u, '#39ff88', 'right', FONT, .25);")
sub("cap('DEEP FRY LV ' + G.fry + ' · x' + fryX() + ' AURA', '', '#ff4d00', 1.1, 1.8);", "cap('QE ROUND ' + G.fry + ' · x' + fryX() + ' AURA', '🖨️', '#39ff88', 1.1, 1.8);")
sub("cap('MAXIMUM FRY', '💀🔥', '#ff4d00', 1.2, 2.2);", "cap('INFINITE MONEY GLITCH', '🖨️💵', '#39ff88', 1.2, 2.2);")
sub("SFX.eject(); burst(MW.x, MW.y, 14, ['#ff9a00', '#ffe100', '#fff'], 90, 120, .6); emojiPuff(MW.x, MW.y, '🔥', 2, 60);",
    "SFX.eject(); burst(MW.x, MW.y, 14, ['#39ff88', '#ffcf3a', '#fff'], 90, 120, .6); emojiPuff(MW.x, MW.y, '💵', 4, 70);")
sub("<span>Fry level reached</span>", "<span>QE rounds reached</span>")
# captions get a dark drop shadow instead of the red deep fry glow, and hold still
sub("if (!chill) { cg.shadowColor = 'rgba(255,0,0,.9)'; cg.shadowBlur = size * .35; }", "cg.shadowColor = 'rgba(0,0,0,.65)'; cg.shadowBlur = size * .25;")
sub("cg.translate(x + (Math.random() - .5) * (chill ? 0 : 2 * u), y);", "cg.translate(x, y);")

# ---------- drawing ----------
sub("  // gate into the plunger lane\n", "  drawStonks();\n  // gate into the plunger lane\n")
sub("    const n = 'stand' + st.k, x = st.k === 'CAM' ? st.x - 2 : st.x + 1.5;", "    const n = 'stand' + st.k, x = st.k === 'CAM' ? st.x - 2 : st.x + 2;")
src = src.replace("st.k === 'CAM'", "st.k === 'GURU'"); sub("g.fillText('📸', 0, 0);", "g.fillText('☕', 0, 0);")
sub("st.k === 'W' ? 'rgba(80,255,80,.7)' : st.k === 'L' ? 'rgba(255,80,80,.7)' : 'rgba(60,230,255,.7)'", "st.k === 'BELL' ? 'rgba(255,210,60,.8)' : 'rgba(60,230,255,.7)'")
sub("if (hot) glow(q.x, q.y, 20, 'rgba(200,90,255,.6)');", "if (hot) glow(q.x, q.y, 20, 'rgba(255,200,60,.6)');")
sub("glow(B.x, B.y, B.r * 1.7, 'rgba(255,246,228,.22)');", "glow(B.x, B.y, B.r * 1.6, 'rgba(140,230,255,.16)');")
sub("glow(B.x, B.y, B.r * (2.4 + f), `rgba(255,252,240,${.5 + f * .45})`);", "glow(B.x, B.y, B.r * (2.2 + f), `rgba(170,240,255,${.45 + f * .4})`);")
sub("40, 'rgba(200,255,80,.5)'); });", "40, i ? 'rgba(255,80,110,.5)' : 'rgba(80,255,150,.5)'); });\n  if (G.buyOffT > 0) drawHood();")
# money printer: green status lights flicker while it prints
sub("""    const k = .5 + .5 * Math.sin(G.time * 30), cx = MW.bx0 + 9.5, cy = MW.y;
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${120 + k * 70 | 0},20,.75)`; g.fillRect(cx - 7.5, cy - 13, 15, 26); g.restore();
    glow(cx, cy, 34, 'rgba(255,140,0,.6)');
    g.save(); g.translate(cx, cy); g.scale(1, .5); g.rotate(G.time * 6); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 5, 0, 4); g.stroke(); g.restore();""",
"""    const k = .5 + .5 * Math.sin(G.time * 30), cx = (MW.bx0 + MW.bx1) / 2, cy = MW.y;
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(60,255,${130 + k * 90 | 0},.4)`; g.fillRect(MW.bx0 + 2, MW.by0 + 3, MW.bx1 - MW.bx0 - 4, MW.by1 - MW.by0 - 6); g.restore();
    glow(cx, cy, 34, 'rgba(60,255,140,.55)'); if (Math.random() < .3) emojiPuff(cx, cy, '💵', 1, 40);""")
# a price readout under the score
sub("  // pause\n  pauseBtn.x", "  if (G.hist) { const up = !G.hist.length || G.price >= G.hist[G.hist.length - 1].c; outlined(cg, '$RUG ' + G.price.toFixed(2) + (up ? ' ▲' : ' ▼'), L, T + 46 * u, 13 * u, up ? '#39ff88' : '#ff4d6a', 'left', FONT, .25); drawPortfolio(L, T); }\n  // pause\n  pauseBtn.x")
# the 2D fallback art gets the new words
sub("decal(t, 'DEEP FRIED', 120, 250, 30, -.32, 'rgba(255,225,0,.5)', 'rgba(0,0,0,.45)');", "decal(t, 'TO THE MOON', 220, 440, 24, -.08, 'rgba(60,255,140,.55)', 'rgba(0,0,0,.45)');")
sub("decal(t, 'BRUHBALL', 84, 645, 17, 0, '#ffe100', '#000');", "decal(t, 'BRUHBALL', 84, 645, 17, 0, '#ffe100', '#000');\n  decal(t, 'BUY THE DIP', 33, 300, 9, -Math.PI / 2, '#39ff88', '#000');")
sub("decal(t, 'deep fry edition', 352, 645, 11, 0, '#ff8fd0', null, 1, GOOF);", "decal(t, 'stonks edition', 352, 645, 11, 0, '#39ff88', null, 1, GOOF);")
sub("decal(t, 'NUKE IT', 34, 272, 9, 0, '#fff', '#000', 1, GOOF);", "decal(t, 'BRRR', 68, 304, 9, 0, '#fff', '#000', 1, GOOF);")
sub("decal(t, 'NPC', 394, 252, 10, 0, '#ddd', '#000', .95);", "decal(t, 'SHORTS', 394, 252, 9, 0, '#ddd', '#000', .95);")
sub("decal(t, 'SKILL ISSUE ZONE', 218, 604, 13, 0, '#ffe100', '#000', .95);", "decal(t, 'NOT FINANCIAL ADVICE', 218, 604, 11, 0, '#ffe100', '#000', .95);")
# the stonks table's own sprite sheet map (from tools/stonkgame.py atlas), when it has been rendered
if os.path.exists('stonks/art/out/atlas.json'):
    man = json.load(open('stonks/art/out/atlas.json'))
    src, n = re.subn(r'const MAN = \{.*?\};\n', lambda m: 'const MAN = ' + json.dumps(man, separators=(',', ':')) + ';\n', src, count=1)
    if n != 1: sys.exit('MAN not found')
sub('const FRY_CAP = Infinity;', 'const FRY_CAP = 5;   // this table tops out at five levels')
from iosfs import patch as ios_fullscreen_fix  # iPad and iPhone: no page fullscreen, Add to Home Screen tip instead
src = ios_fullscreen_fix(src)
src = src.replace('<script src="core/physics.js"></script>', '<script src="../core/physics.js"></script>')  # shared physics, one folder up
src = src.rstrip() + "\n</body>\n</html>\n" if src.rstrip().endswith('</script>') else src
os.makedirs('stonks', exist_ok=True)
open('stonks/index.html', 'w').write(src)
print('stonks/index.html written', len(src))
