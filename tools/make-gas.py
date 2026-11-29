# make-gas.py: builds gas/index.html (the gas station table) from index.html by swapping layout and theme.
# Usage: python3 tools/make-gas.py   (run from the repo root; re-run after changing the main game)
import re, sys
src = open('index.html').read()
def sub(old, new, count=1):
    global src
    n = src.count(old)
    if n < count or (count == 1 and n != 1): sys.exit(f'patch failed ({n} hits): {old[:70]!r}')
    src = src.replace(old, new)

# ---------- page ----------
sub('<title>Bruhball 3D</title>', '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Bruhball Gas Station</title>')
sub('<div id="stage"><canvas id="cv" aria-label="Bruhball 3D pinball table">', '</head>\n<body>\n<div id="stage"><canvas id="cv" aria-label="Bruhball gas station pinball table">')
sub('<div class="eyebrow">3D Edition</div>', '<div class="eyebrow">Gas Station · open 24/7</div>')
sub('<p>Fresh out the box. Microwave it to deep fry the whole table.</p>', '<p>Midnight snack run. Roll the ball on the hot dog grill to deep fry the whole table.</p>')
sub('<div class="emo" aria-hidden="true">😂🔥💯💀</div>', '<div class="emo" aria-hidden="true">⛽🌭🥤🧊</div>')
sub('<li class="more"><b>Microwave the ball</b> (left side) to deep fry the table. More fry, more aura.</li>',
    '<li class="more"><b>Hot dog grill</b> (left side) deep fries the table. More fry, more aura.</li>\n      <li class="more"><b>Car wash</b> is the left orbit. Ramps, tickets and the bathroom key all pay.</li>')
sub('<li class="more"><b>Spell B-R-U-H</b> up top to raise your multiplier.</li>', '<li class="more"><b>Spell P-U-M-P</b> up top to fill the tank and raise your multiplier.</li>')
sub('<button class="btn dim" id="ballSkin" type="button">Ball: Pearl</button></div>', '<button class="btn dim" id="ballSkin" type="button">Ball: Steel</button></div>')
sub('<a class="btn dim tableLink" href="gas/index.html">Gas station table</a><a class="btn dim tableLink" href="stonks/index.html">Stonks table</a><a class="btn dim tableLink" href="gym/index.html">Gym table</a>',
    '<a class="btn dim tableLink" href="../index.html">Classic table</a><a class="btn dim tableLink" href="../stonks/index.html">Stonks table</a><a class="btn dim tableLink" href="../gym/index.html">Gym table</a>')
sub("const FONT = \"Anton", "const TABLE = 'gas';\nconst FONT = \"Anton")

# ---------- skins and saves ----------
sub("{ id: 'pearl', name: 'Pearl', spr: 'ballPearl', face: false },", "{ id: 'steel', name: 'Steel', spr: 'ballSteel', face: false },")
sub("ball: lsGet('bruhball3d-skin-ball') || 'pearl' }", "ball: lsGet('bruhball3d-skin-ball') || 'steel' }")
src = src.replace("'bruhball3d-best'", "'bruhgas-best'")

# ---------- layout ----------
sub("chain([[XLANE, 560], [278, 634]], { t: 3 });",
    "chain([[XLANE, 560], [278, 634]], { t: 3 });\n"
    "// left orbit (the car wash): a guide wall that splits a lane off the left wall and curves into the top arch\n"
    "const ORBIT = { x: 54, y0: 430, cy: 110, r: 48, a1: 1.32 * Math.PI, sense: [214, 300] };\n"
    "chain([[ORBIT.x, ORBIT.y0], [ORBIT.x, ORBIT.cy], ...arcPts(102, ORBIT.cy, ORBIT.r, Math.PI, ORBIT.a1, 10).slice(1)], { t: 2.5, e: .4 });")
sub("// top lanes: B R U H\nconst LANE_X = [160, 200, 240, 280], LANE_Y = 62, LETTERS = 'BRUH';", "// top lanes: P U M P\nconst LANE_X = [160, 200, 240, 280], LANE_Y = 62, LETTERS = 'PUMP';")
sub("// ring light pop bumpers\nconst BUMPERS = [{ x: 180, y: 140, r: 17 }, { x: 256, y: 140, r: 17 }, { x: 218, y: 198, r: 17 }, { x: 72, y: 172, r: 14 }, { x: 364, y: 172, r: 14 }];",
    "// slushie cup pop bumpers: one nest of three under the top lanes\nconst BUMPERS = [{ x: 180, y: 140, r: 17 }, { x: 256, y: 140, r: 17 }, { x: 218, y: 198, r: 17 }];")
sub("// microwave: a box on the left wall with the saucer at its door\nconst MW = { x: 50, y: 300, bx0: 14, bx1: 38, by0: 284, by1: 316 };",
    "// hot dog grill: a box against the orbit wall with the saucer at its door\nconst MW = { x: 92, y: 330, bx0: 57, bx1: 80, by0: 314, by1: 346 };")
sub("// NPC drop targets on the right wall", "// scratch-off ticket drop targets on the right wall")
sub("// standups: W and L on the left wall, the 4K camera on the right\nconst STANDS = [\n  { x: 15, y: 392, k: 'W' }, { x: 15, y: 424, k: 'L' }, { x: 421, y: 412, k: 'CAM' },\n]",
    "// standups: the bathroom key on the orbit wall, the security camera on the right\nconst STANDS = [\n  { x: 58, y: 398, k: 'KEY' }, { x: 421, y: 412, k: 'CAM' },\n]")
sub("// fidget spinner in the middle", "// spinning sunglasses rack in the middle")
sub("""  mkRamp({ name: 'SEND IT', mx0: 100, mx1: 136, my: 276, h: 50, zEnd: 3, drop: 170, out: 'inlane', layer: 'hi',
    ctrl: [[118, 276], [118, 230], [119, 180], [121, 140], [128, 106], [146, 88], [186, 82], [270, 82], [330, 84], [366, 96], [390, 122], [399, 160], [399, 240], [399, 340], [399, 440], [398, 500], [394, 540], [384, 564]] }),
  mkRamp({ name: 'NUKE', mx0: 300, mx1: 336, my: 276, h: 22, zEnd: 14, drop: 110, out: 'mw', layer: 'lo',
    ctrl: [[318, 276], [320, 230], [322, 180], [318, 142], [302, 120], [262, 111], [160, 111], [104, 113], [70, 126], [48, 154], [40, 200], [42, 248], [48, 282]] }),""",
"""  // SNACK RUN (high): up the left, over the top lanes, down the right side onto the right inlane
  mkRamp({ name: 'SNACK RUN', mx0: 118, mx1: 154, my: 300, h: 50, zEnd: 3, drop: 170, out: 'inlane', layer: 'hi',
    ctrl: [[136, 300], [136, 252], [137, 204], [139, 160], [146, 126], [162, 102], [196, 90], [270, 88], [330, 90], [366, 100], [390, 124], [399, 160], [399, 240], [399, 340], [399, 440], [398, 500], [394, 540], [384, 564]] }),
  // PUMP IT (low): under the pop bumpers and down onto the hot dog grill
  mkRamp({ name: 'PUMP IT', mx0: 300, mx1: 336, my: 276, h: 22, zEnd: 14, drop: 110, out: 'mw', layer: 'lo',
    ctrl: [[318, 276], [320, 254], [312, 238], [290, 234], [240, 235], [170, 236], [132, 240], [110, 254], [98, 276], [94, 300], [92, 318]] }),""")
sub("// S U S standups under the bumpers\nconst SUS = [190, 218, 246].map((x, i) => ({ x, y: 258, ch: 'SUS'[i],", "// I C E standups under the bumpers (the ice chest)\nconst SUS = [190, 218, 246].map((x, i) => ({ x, y: 258, ch: 'ICE'[i],")
sub("const GEOX = { RAMPS:", "const GEOX = { TABLE: 'gas', ORBIT, RAMPS:")

# ---------- rules and jokes ----------
sub("cap(R.name + (lit ? ' (LIT)' : ''), R.out === 'mw' ? '☢️' : '🚀',", "cap(R.name + (lit ? ' (LIT)' : ''), R.out === 'mw' ? '🌭' : '🛒',")
sub("else { b.x = 48; b.y = 284; b.vx = 0; b.vy = 40; }", "else { b.x = MW.x; b.y = MW.y - 14; b.vx = 0; b.vy = 40; }")
sub("pick(['fidget god', 'spin to win', 'wheee', 'aura +∞'])", "pick(['shades on 😎', 'too cool', 'spin to win', 'deal with it', 'UV400 aura'])")
sub("""      const n = NPCS[s.id]; s.on = false; n.fall = .001; addScore(750, 400, n.y); SFX.oof(); shake(3); vibrate(14);
      burst(408, n.y, 8, ['#cfcfcf', '#fff'], 60, 160, .5); float(390, n.y - 14, pick(['NPC down', 'oof', 'ragdolled', 'touch grass']), '#ddd');
      if (NPCS.every(q => !q.s.on)) { addScore(7500, 380, 300); cap('NPC SPEEDRUN ANY%', '🏃', '#ffe100', 1, 1.8); SFX.airhorn(); G.npcReset = 2.2; flash(.25); }""",
"""      const n = NPCS[s.id]; s.on = false; n.fall = .001; addScore(750, 400, n.y); SFX.scratch(); shake(3); vibrate(14);
      burst(408, n.y, 10, ['#d8d8e0', '#c0a040', '#fff'], 60, 160, .5); float(390, n.y - 14, pick(['scratched', 'not a winner', 'try again', 'so close', 'match 2 of 3']), '#ddd');
      if (NPCS.every(q => !q.s.on)) {
        const p = pick([['WINNER: $2', 5000], ['FREE SLUSHIE', 7500], ['JACKPOT: $5', 15000], ['BUY ANOTHER TICKET', 2500], ['$1 OFF GAS', 4000]]);
        addScore(p[1], 380, 300); cap(p[0], '🎟️', '#ffe100', 1, 1.8); SFX.airhorn(); G.npcReset = 2.2; flash(.25);
      }""")
sub("""        SUS.forEach(t => { t.on = 0; t.flash = .6; }); addScore(7500, 218, 240); cap('KINDA SUS', '🤨', '#ff4fb0', 1.1, 1.8);""",
    """        SUS.forEach(t => { t.on = 0; t.flash = .6; }); addScore(7500, 218, 240); cap('ICE COLD', '🧊', '#7fe8ff', 1.1, 1.8);""")
sub("""      if (st.k === 'W') { addScore(1000, 40, st.y); SFX.win(); float(50, st.y - 10, 'W 🏆', '#39ff14'); }
      else if (st.k === 'L') { addScore(1000, 40, st.y); SFX.lose(); float(50, st.y - 10, 'L + RATIO', '#ff4d4d'); }
      else { addScore(2000, 390, st.y); SFX.shutter(); cap('CAUGHT IN 4K', '📸', '#fff', .95, 1.4); flash(.3); }""",
"""      if (st.k === 'KEY') {
        G.keys = (G.keys || 0) + 1; addScore(1000, st.x + 20, st.y); SFX.tick(1); float(st.x + 30, st.y - 10, pick(['jingle', 'key on a hubcap', 'ask the clerk']), '#ffe100');
        if (G.keys >= 3) { G.keys = 0; addScore(10000, 120, st.y); cap('RESTROOM UNLOCKED', '🔑', '#ffe100', 1.05, 1.8); SFX.win(); G.saveT = Math.max(G.saveT, 10); G.saveUsed = false; float(140, st.y + 16, 'ball save on', '#39ff14'); }
      }
      else { addScore(2000, 390, st.y); SFX.shutter(); cap('CAUGHT ON CCTV', '📹', '#fff', .95, 1.4); flash(.3); }""")
sub("""  shake(4.5); addScore(100, B.x, B.y); SFX.shutter(); if (Math.random() < .3) SFX.fart(); emojiPuff(B.x + nx * 14, B.y + ny * 14, Math.random() < .5 ? '📸' : '✨', 1, 70);
  burst(B.x + nx * 14, B.y + ny * 14, 8, ['#fffaf0', '#ffe9b0', '#fff'], 90, 0, .4);
  if (Math.random() < .22) float(B.x, B.y - 26, pick(['content', 'pov: bounce', 'lighting is giving', 'main character', 'no filter', 'bro 💀', 'sheesh']), '#fff');""",
"""  shake(4.5); addScore(100, B.x, B.y); SFX.slurp(); if (Math.random() < .2) SFX.fart(); emojiPuff(B.x + nx * 14, B.y + ny * 14, Math.random() < .5 ? '🧊' : '🥤', 1, 70);
  burst(B.x + nx * 14, B.y + ny * 14, 8, ['#4fd8ff', '#ff4f9b', '#fff'], 90, 0, .4);
  if (Math.random() < .22) float(B.x, B.y - 26, pick(['brain freeze', 'slurp', 'blue raspberry', 'extra ice', 'free refill', 'sheesh']), '#fff');""")
sub("cap('BRUH MOMENT x' + G.mult, '😐', '#ffe100', 1.15, 2); SFX.airhorn(); say('bruh', .2, .7);", "cap('FULL TANK x' + G.mult, '⛽', '#ffe100', 1.15, 2); SFX.airhorn(); say('fill it up', .3, .8);")
sub("SFX.hum(1.3); cap('MICROWAVING', '📡', '#ff9a00', .9, 1.3);", "SFX.hum(1.3); cap('ON THE ROLLER', '🌭', '#ff9a00', .9, 1.3);")
sub("  oneDown() { tone(660, 330, .25, 'square', .07); },",
    "  oneDown() { tone(660, 330, .25, 'square', .07); },\n"
    "  slurp() { noise(.16, .3, 'bandpass', 500, 1400, 4); tone(240, 520, .14, 'triangle', .1, .04); },\n"
    "  wash() { noise(.6, .3, 'bandpass', 1200, 3500, 1.2); [880, 1175, 1568].forEach((f, i) => tone(f, f, .1, 'sine', .07, .1 + i * .07)); },")
# car wash orbit sensor: counts a ball going up the left orbit lane
sub("  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;",
    "  if (G.mode === 'play' && b.x < ORBIT.x && py >= ORBIT.sense[0] && b.y < ORBIT.sense[0] && b.vy < -120) carWash(b);\n"
    "  for (let i = 0; i < 2; i++) { const q = INLANES[i], inside = Math.hypot(b.x - q.x, b.y - q.y) < 11;")
sub("function unlock(id) {",
    "function carWash(b) {\n"
    "  G.washes = (G.washes || 0) + 1; const big = G.washes % 3 === 0; addScore(big ? 6000 : 1500, 60, 180); SFX.wash(); vibrate(12);\n"
    "  burst(33, 200, 14, ['#bfefff', '#ffffff', '#6fd0ff'], 70, -40, .9); emojiPuff(40, 190, '🫧', 2, 50);\n"
    "  if (big) { cap('DELUXE WASH', '🫧', '#7fe8ff', 1, 1.6); SFX.airhorn(); } else float(70, 170, pick(['car wash', 'rinse cycle', 'hot wax', 'spot free']), '#bfefff');\n"
    "}\nfunction unlock(id) {")
sub("G.combo = 0; G.comboT = 0; G.rampsHit = 0;", "G.combo = 0; G.comboT = 0; G.rampsHit = 0; G.keys = 0; G.washes = 0;")

# ---------- drawing ----------
sub("    const n = 'stand' + st.k, x = st.k === 'CAM' ? st.x - 2 : st.x + 1.5;", "    const n = 'stand' + st.k, x = st.k === 'CAM' ? st.x - 2 : st.x + 2;")
sub("st.k === 'W' ? 'rgba(80,255,80,.7)' : st.k === 'L' ? 'rgba(255,80,80,.7)' : 'rgba(60,230,255,.7)'", "st.k === 'KEY' ? 'rgba(255,220,60,.7)' : 'rgba(60,230,255,.7)'")
sub("if (hot) glow(q.x, q.y, 20, 'rgba(200,90,255,.6)');", "if (hot) glow(q.x, q.y, 20, 'rgba(110,220,255,.6)');")
sub("glow(B.x, B.y, B.r * 1.7, 'rgba(255,246,228,.22)');", "glow(B.x, B.y, B.r * 1.6, 'rgba(120,220,255,.16)');")
sub("glow(B.x, B.y, B.r * (2.4 + f), `rgba(255,252,240,${.5 + f * .45})`);", "glow(B.x, B.y, B.r * (2.2 + f), `rgba(150,235,255,${.45 + f * .4})`);")
# hot dog grill: heat lamp glow while it cooks
sub("""    const k = .5 + .5 * Math.sin(G.time * 30), cx = MW.bx0 + 9.5, cy = MW.y;
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${120 + k * 70 | 0},20,.75)`; g.fillRect(cx - 7.5, cy - 13, 15, 26); g.restore();
    glow(cx, cy, 34, 'rgba(255,140,0,.6)');
    g.save(); g.translate(cx, cy); g.scale(1, .5); g.rotate(G.time * 6); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 5, 0, 4); g.stroke(); g.restore();""",
"""    const k = .5 + .5 * Math.sin(G.time * 30), cx = (MW.bx0 + MW.bx1) / 2, cy = MW.y;
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${70 + k * 60 | 0},20,.45)`; g.fillRect(MW.bx0 + 2, MW.by0 + 3, MW.bx1 - MW.bx0 - 4, MW.by1 - MW.by0 - 6); g.restore();
    glow(cx, cy, 34, 'rgba(255,90,20,.6)');""")
# Classic page links to this one (done in the main index.html), and the 2D fallback art gets the new words
sub("decal(t, 'DEEP FRIED', 120, 250, 30, -.32, 'rgba(255,225,0,.5)', 'rgba(0,0,0,.45)');", "decal(t, 'OPEN 24/7', 220, 440, 26, -.08, 'rgba(255,60,90,.6)', 'rgba(0,0,0,.45)');")
sub("decal(t, 'BRUHBALL', 84, 645, 17, 0, '#ffe100', '#000');", "decal(t, 'BRUHBALL', 84, 645, 17, 0, '#ffe100', '#000');\n  decal(t, 'CAR WASH', 33, 300, 10, -Math.PI / 2, '#bfefff', '#000');")
sub("decal(t, 'deep fry edition', 352, 645, 11, 0, '#ff8fd0', null, 1, GOOF);", "decal(t, 'gas station edition', 352, 645, 11, 0, '#ff8fd0', null, 1, GOOF);")
sub("decal(t, 'NUKE IT', 34, 272, 9, 0, '#fff', '#000', 1, GOOF);", "decal(t, 'HOT DOGS', 68, 304, 9, 0, '#fff', '#000', 1, GOOF);")
sub("decal(t, 'NPC', 394, 252, 10, 0, '#ddd', '#000', .95);", "decal(t, 'SCRATCH', 394, 252, 9, 0, '#ddd', '#000', .95);")
# the gas table's own sprite sheet map (from tools/gasgame.py atlas), when it has been rendered
import os, json
if os.path.exists('gas/art/out/atlas.json'):
    man = json.load(open('gas/art/out/atlas.json'))
    src, n = re.subn(r'const MAN = \{.*?\};\n', lambda m: 'const MAN = ' + json.dumps(man, separators=(',', ':')) + ';\n', src, count=1)
    if n != 1: sys.exit('MAN not found')
sub('const FRY_CAP = Infinity;', 'const FRY_CAP = 5;   // this table tops out at five levels')
from iosfs import patch as ios_fullscreen_fix  # iPad and iPhone: no page fullscreen, Add to Home Screen tip instead
src = ios_fullscreen_fix(src)
src = src.replace('<script src="core/physics.js"></script>', '<script src="../core/physics.js"></script>')  # shared physics, one folder up
src = src.rstrip() + "\n</body>\n</html>\n" if src.rstrip().endswith('</script>') else src
open('gas/index.html', 'w').write(src)
print('gas/index.html written', len(src))
