#!/usr/bin/env python3
"""Build gym-rust/index.html: the gym table (gym-greybox-h) with its ball and flipper physics on the Rust core.

The JavaScript gym stays live until this one matches it (ARCHITECTURE.md rule 6), so this page is made from it:
the table's layout, toys, rules and art are the same file; only the physics calls change. Run it again after
changing gym-greybox-h, then check with: node tools/golden.js check gym-rust
"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'gym-greybox-h' / 'index.html').read_text()

def sub(old, new, count=1):
    global src
    n = src.count(old)
    if n != count: sys.exit(f'make-gym-rust: expected {count} of {old[:70]!r}, found {n}')
    src = src.replace(old, new)

sub('<title>Bruhball Gym Greybox H</title>', '<title>Bruhball Gym (Rust core)</title>')
sub('<div class="eyebrow">Gym table · greybox H · laid out like a gym</div>', '<div class="eyebrow">Gym table · greybox H · on the Rust core</div>')
sub('<a class="btn dim" href="../gym/index.html">Gym table with art</a>', '<a class="btn dim" href="../gym/index.html">Gym table with art</a><a class="btn dim" href="../gym-greybox-h/index.html">Same gym, JavaScript core</a>')
# the Rust core replaces core/physics.js
sub('<script src="../core/physics.js"></script>\n', '')
sub('<script src="../core/camera.js?v=s1"></script>\n', '<script src="../core/camera.js?v=s1"></script>\n<script src="../core/rs.js?v=r1"></script>\n')

# segments: the core keeps them; the table keeps a copy for drawing and its own rules, and turning one on or off
# (a plate dropping) tells the core
sub("kind: o.kind || 'wall', id: o.id ?? 0, on: true, oneway: !!o.oneway || !!o.drop, draw: o.draw !== false };",
    "kind: o.kind || 'wall', id: o.id ?? 0, _on: true, oneway: !!o.oneway || !!o.drop, drop: !!o.drop, draw: o.draw !== false, i: segs.length };\n"
    "  Object.defineProperty(s, 'on', { get() { return this._on; }, set(v) { this._on = v; if (RS.live) RS.ex.bb_set_seg_on(this.i, v ? 1 : 0); } });")

# the physics section, up to the end of ballPair, becomes calls into the core
a = src.index('/* ================= physics ================= */')
b = src.index('function rampAt(R, s) {')
old = src[a:b]
sensors = old[old.index('  // sensors\n'):old.index('\n}\n// balls knock')]
physics = '''/* ================= physics ================= */
// ball physics is the Rust core (core-rs/, loaded by core/rs.js): this table only hands it the layout once, moves
// its own toys, and reacts to the contacts the core reports
const RS = { ex: null, io: null, ev: null, live: false };
const EV_SEG = 1, EV_CIRC = 2, EV_FLIP = 3, EV_MOVER = 4, EV_SHOVE = 5;
const MOVERS = [SB, BENCH, ROW];
// the first time the core is there: give it the layout
function rsLive() {
  if (RS.live) return true;
  const rs = BB.rs;
  if (!rs || !rs.ex) { if (rs && rs.error && !RS.said) { RS.said = true; cap('THE RUST CORE COULD NOT LOAD HERE', '#c0392b', 1, 9999); } return false; }
  const ex = rs.ex; RS.ex = ex; RS.io = rs.io; RS.ev = rs.ev;
  ex.bb_reset(BRMAX);
  for (const s of segs) {
    const flags = (s.oneway ? 1 : 0) | (s.kind === 'wall' || s.kind === 'post' ? 2 : 0) | (s.kind === 'sling' ? 4 : 0);
    if (ex.bb_add_seg(s.ax, s.ay, s.bx, s.by, s.t, s.e, flags, s.drop ? 1 : 0) !== s.i) throw new Error('core: too many walls');
    if (!s._on) ex.bb_set_seg_on(s.i, 0);
  }
  for (const c of circs) if (ex.bb_add_circ(c.x, c.y, c.r, c.e, c.kind === 'pop' ? 1 : 0) < 0) throw new Error('core: too many bumpers');
  for (const f of FLIP) ex.bb_add_flip(f.px, f.py, f.len, f.r1, f.r2, f.rest, f.up);
  for (const T of MOVERS) ex.bb_add_mover(T.r, .55, .002, T.push[0], T.push[1]);
  RS.live = true; return true;
}
function moveFlippers(dt) {
  const ex = RS.ex; let pressed = 0;
  FLIP.forEach((f, i) => { ex.bb_set_flip(i, f.a, f.w); if (f.side ? inR : inL) pressed |= 1 << i; });
  ex.bb_move_flippers(dt, pressed);
  FLIP.forEach((f, i) => { f.a = ex.bb_flip_a(i); f.w = ex.bb_flip_w(i); });
}
function stepBall(b, dt) {
  if (b.ramp) { rideRamp(b, dt); return; }
  if (b.pull > 0) { b.pull -= dt; const [x, y] = pullBelt(); b.x = x; b.y = y; b.vx = b.vy = 0; if (b.pull <= 0) pullDrop(b); return; }
  if (b.hold > 0) { b.hold -= dt; b.x = SHAKER.x + Math.sin(G.time * 70) * 1.2; b.y = SHAKER.y + Math.cos(G.time * 55) * .8; b.vx = b.vy = 0; if (b.hold <= 0) shakerEject(b); return; }
  const px = b.x, py = b.y, io = RS.io;
  io[0] = b.x; io[1] = b.y; io[2] = b.vx; io[3] = b.vy; io[4] = b.r;
  const n = RS.ex.bb_step_ball(dt);
  b.x = io[0]; b.y = io[1]; b.vx = io[2]; b.vy = io[3];
  const E = RS.ev;
  for (let k = 0; k < n; k++) {
    const o = k * 8, type = E[o], i = E[o + 1], vn = E[o + 2], nx = E[o + 3], ny = E[o + 4];
    if (type === EV_SEG) onSeg(b, segs[i], vn, nx, ny, E[o + 7] > 0, E[o + 5], E[o + 6]);
    else if (type === EV_CIRC) { const c = circs[i]; if (c.kind === 'pop') onPop(b, c.id, vn, nx, ny); else if (c.kind === 'db') onDb(b, c.id, vn, nx, ny); }
    else if (type === EV_FLIP) {
      const f = FLIP[i], cx = E[o + 5], cy = E[o + 6];
      if (vn < -420 && Math.abs(f.w) > 1) {
        const v = Math.min(1, -vn / 1200); SFX.thock(v); vibrate(6 + 14 * v); burst(cx, cy, 4, ['#9a6cf0', '#ffffff'], 60, .25);
        if (vn < -900) { stopFor(.015); kick(nx, ny, 1.5); }
      }
    }
    else if (type === EV_MOVER) { const T = MOVERS[i]; if (vn < -25) (T === SB ? sbHit : T === ROW ? rowHit : benchHit)(T, -vn, nx, ny, E[o + 7]); }
    else if (type === EV_SHOVE) { const T = MOVERS[i]; T.flash = .2; SFX.rattle(); }
  }
''' + sensors + '''
}
// balls knock each other about in multiball (the core does the bounce)
function ballPair(a, b) {
  if (a.ramp || b.ramp || a.hold > 0 || b.hold > 0 || a.pull > 0 || b.pull > 0) return;
  const io = RS.io;
  io[0] = a.x; io[1] = a.y; io[2] = a.vx; io[3] = a.vy; io[4] = a.r; io[5] = b.x; io[6] = b.y; io[7] = b.vx; io[8] = b.vy; io[9] = b.r;
  const vn = RS.ex.bb_pair();
  if (vn === 0) return;
  a.x = io[0]; a.y = io[1]; a.vx = io[2]; a.vy = io[3]; b.x = io[5]; b.y = io[6]; b.vx = io[7]; b.vy = io[8];
  if (vn < -250) SFX.tick(Math.min(1, -vn / 900));
}
'''
src = src[:a] + physics + src[b:]

# slings: the core kicks the ball; the table only lights it, scores and makes noise
sub('function onSeg(b, s, vn, nx, ny) {', 'function onSeg(b, s, vn, nx, ny, kicked, ex, ey) {')
sub('''    if (vn < -30 && sl.cool <= 0) {
      b.vx += nx * 360 * BB.CORE.slingK; b.vy += ny * 360 * BB.CORE.slingK; sl.flash = .16; sl.cool = .08;
      addScore(30, b.x, b.y, false);''', '''    if (kicked) {
      sl.flash = .16;
      addScore(30, ex, ey, false);''')
sub("      burst(b.x - nx * 6, b.y - ny * 6, 6, ['#9a9ca3', '#ffffff'], 80, .3);", "      burst(ex - nx * 6, ey - ny * 6, 6, ['#9a9ca3', '#ffffff'], 80, .3);")
# pops: the core kicks the ball out
sub('''  const P = POPS[i], out = b.vx * nx + b.vy * ny, want = 520 * BB.CORE.popK;
  if (out < want) { b.vx += nx * (want - out); b.vy += ny * (want - out); }
''', '  const P = POPS[i];\n')
# toys: the core bounces the ball off them and shoves a ball that hangs around; the table only moves them
a = src.index('function sbTouch(T, b, R0) {'); b = src.index('function sbHit(T, sp, nx, ny, jab) {')
src = src[:a] + src[b:]
# each frame: wait for the core, move the plunger, run down the sling timers; each substep: tell the core where the toys are
sub('function update(dt) {\n', 'function update(dt) {\n  if (!rsLive()) return;   // the core is still loading\n')
sub('plSeg.ay = plSeg.by = ply; plSeg.y0 = ply - 20; plSeg.y1 = ply + 20;', 'plSeg.ay = plSeg.by = ply; plSeg.y0 = ply - 20; plSeg.y1 = ply + 20; RS.ex.bb_move_seg(plSeg.i, plSeg.ax, ply, plSeg.bx, ply);')
sub('sbStep(SB, DT); sbStep(BENCH, DT); sbStep(ROW, DT); for (const b of balls)',
    'sbStep(SB, DT); sbStep(BENCH, DT); sbStep(ROW, DT); MOVERS.forEach((T, j) => RS.ex.bb_set_mover(j, T.x, T.y, T.vx, T.vy)); for (const b of balls)')
sub('  for (const s of SLING) { s.flash -= dt; s.cool -= dt; }', '  for (const s of SLING) s.flash -= dt;\n  RS.ex.bb_tick(dt);')
for gone in ('BB.CORE', 'BB.resolve', 'BB.flip', 'BB.fall', 'BB.cap', 'sbTouch', 'springy'):
    if gone in src: sys.exit('make-gym-rust: still uses ' + gone)
out = ROOT / 'gym-rust' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(src)
print('wrote', out.relative_to(ROOT))
