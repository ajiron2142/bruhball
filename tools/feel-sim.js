// Ball feel sims for the feel lab (feel-lab/index.html). No browser and nothing to install: plain node.
//
// Loads the lab's own physics, then plays it with bots and scores a feel on things you can measure:
//   control  how often a ball coming down an inlane or the middle can be caught and cradled on a held-up flipper
//   cradle   catch, settle, let go and flip again: how many key shots that makes and how forgiving the timing is
//   natural  a ball on a held flipper rolls down it like a real ball (low = sticky)
//   aim      how wide the timing window is for each key shot (up a loop lane, each target), from a cradle and on the fly
//   reach    how many of those key shots can be made at all
//   flow     share of time the ball moves at a lively, readable speed up in the playfield
//   life     how long a ball lasts against a simple human-like bot (too short is unfair, too long is boring)
//   skill    easy to pick up, hard to master: a sloppy novice bot still lasts, a skilled one does clearly better
//   moves    post pass (cradle, tap it over to the other flipper) and drop catch (drop the flipper to kill a fast ball)
//   punch    how hard a full flip sends the ball, next to Bruh's (Bruh is the gold standard, so close to it is best)
// These are stand-ins for "satisfying". They rank feels; hands on the flippers make the call.
//
//   node tools/feel-sim.js eval '{"up":36}'        score one feel (keys are the P settings in feel-lab/index.html)
//   node tools/feel-sim.js bruh                    score Bruh
//   node tools/feel-sim.js search <family> <n> <seed>   random search in one family, prints JSON lines
//   node tools/feel-sim.js lab                     score every feel in the lab's FEELS list
'use strict';
const fs = require('fs'), path = require('path');

function boot() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'feel-lab', 'index.html'), 'utf8');
  const js = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const el = id => ({ id, hidden: false, style: {}, textContent: '', innerHTML: '', width: 0, height: 0, listeners: {}, appendChild() {}, addEventListener() {}, setPointerCapture() {}, focus() {}, getContext: () => nop });
  const els = {};
  Object.assign(global, { window: global, innerWidth: 1180, innerHeight: 820, devicePixelRatio: 1, matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ paddingTop: '0px', paddingLeft: '0px', paddingRight: '0px' }), addEventListener() {}, screen: {},
    requestAnimationFrame() {}, setTimeout: f => f() });
  global.document = { createElement: el, createTextNode: () => ({}), querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: q => [el(q)], addEventListener() {}, fonts: { load: () => Promise.resolve() } };
  Object.defineProperty(global, 'navigator', { value: {}, configurable: true });
  Object.defineProperty(global, 'performance', { value: { now: () => 0 }, configurable: true });
  (0, eval)(fs.readFileSync(path.join(__dirname, '..', 'core', 'kit.js'), 'utf8'));   // the flipper kits
  (0, eval)(fs.readFileSync(path.join(__dirname, '..', 'core', 'camera.js'), 'utf8'));   // the camera
  (0, eval)(js);
  return window.__LAB;
}
const L = boot(), F = 1 / 120;

function setFeel(c) {
  Object.assign(L.P, L.P0, c); L.FEEL.stop = 0; L.FEEL.shake = 0; L.FEEL.kick = 0;
}
function put(x, y, vx, vy) {
  L.serve(true); L.G.mode = 'play';
  const b = L.balls[0]; Object.assign(b, { x, y, vx, vy, stillT: 0, lane: 0 });
  L.keys.L = L.keys.R = false;
  for (const f of L.FLIP) { f.a = f.rest; f.w = 0; f.sv = 0; }
  return b;
}
const step = () => L.update(F);
const ball = () => L.balls[0];
// the first thing a shot does
function watcher() {
  const s0 = { ...L.STATS }, fl = L.TGTS.map(t => t.flash);
  return () => {
    if (L.STATS.drains > s0.drains) return 'drain';
    if (L.STATS.loops > s0.loops || (L.balls[0] && L.balls[0].lane)) return 'lane';
    for (let i = 0; i < 3; i++) { if (L.TGTS[i].flash > fl[i] + .01) return 'tgt' + i; fl[i] = L.TGTS[i].flash; }
    if (L.STATS.pops > s0.pops) return 'pop';
    return null;
  };
}
// a ball coming down each inlane: where the flipper kit's inlane is
let FEED_D = 0;   // slide the inlane ball a little up or down the lane (the kit tests average a few, so one lucky spot can't decide)
const feedAt = q => [q[0] + q[2] * FEED_D, q[1] + q[3] * FEED_D, q[2], q[3]];
const SIDES = { L: { i: 0, get inlane() { return feedAt(L.KIT.feed.L); } }, R: { i: 1, get inlane() { return feedAt(L.KIT.feed.R); } } };
const BRP = () => L.KIT.br + .2;   // a ball resting on a flipper sits this far off its surface

// CONTROL: hold the flipper up and see if the ball dies on it
function tryCatch(side, x, y, vx, vy) {
  put(x, y, vx, vy); L.keys[side] = true;
  const f = L.FLIP[SIDES[side].i]; let calm = 0;
  for (let k = 0; k < 3 * 120; k++) {
    const d0 = L.STATS.drains; step(); if (L.STATS.drains > d0) break;
    const b = ball(), sp = Math.hypot(b.vx, b.vy);
    if (sp < 20 && b.y < 660 && Math.hypot(b.x - f.px, b.y - f.py) < f.len + 18) { if (++calm >= 36) { L.keys[side] = false; return { ok: true, t: k / 120, st: { x: b.x, y: b.y } }; } } else calm = 0;
  }
  L.keys[side] = false; return { ok: false };
}
function control() {
  const res = []; let cradle = {}; const caught = { L: null, R: null };
  for (const side of ['L', 'R']) {
    const [x, y, ux, uy] = SIDES[side].inlane;
    for (const v of [150, 260, 380, 520]) { const r = tryCatch(side, x, y, ux * v, uy * v); res.push(r); if (r.ok && !caught[side]) caught[side] = r.st; }
  }
  for (const x of [150, 178, 200, 236, 258, 286]) for (const vy of [220, 480]) {
    const side = x < 218 ? 'L' : 'R', r = tryCatch(side, x, 470, (x < 218 ? -1 : 1) * 40, vy); res.push(r); if (r.ok && !caught[side]) caught[side] = r.st;
  }
  const ok = res.filter(r => r.ok);
  // the trap the aim test shoots from: the ball sitting still on the held-up flipper, two fifths of the way out.
  // (On these tables a ball left to settle rolls onto the flipper's pivot cap, where a flip can't move it.)
  for (const side of ['L', 'R']) {
    const f = L.FLIP[SIDES[side].i], ca = Math.cos(f.up), sa = Math.sin(f.up), t = .4 * f.len, r = f.r1 + (f.r2 - f.r1) * .4;
    const nx = side === 'L' ? sa : -sa, ny = side === 'L' ? -ca : ca; // the flipper's top side
    cradle[side] = { x: f.px + ca * t + nx * (r + BRP()), y: f.py + sa * t + ny * (r + BRP()) };
  }
  return { rate: ok.length / res.length, t: ok.length ? ok.reduce((a, r) => a + r.t, 0) / ok.length : 3, cradle, caught };
}

// AIM: the same shot timed every frame (8.3 ms apart). A wide run of frames that all make a shot = forgiving aim.
const KEY = ['lane', 'tgt0', 'tgt1', 'tgt2']; // lane = up a loop lane past its top
function shoot(setup, side, k) {
  setup(); const f = L.FLIP[SIDES[side].i], w = watcher(); let fired = -1, exitV = 0, top = false;
  for (let n = 0; n < 3 * 120; n++) {
    if (n === k) { L.keys[side] = true; fired = n; }
    if (fired >= 0 && n - fired > 20) L.keys[side] = false;
    step(); const b = ball(); if (!b) return { e: 'drain' };
    if (fired >= 0 && !exitV && Math.hypot(b.x - f.px, b.y - f.py) > f.len + 20 && b.vy < 0) exitV = Math.hypot(b.vx, b.vy);
    if (b.y < 420) top = true;
    const e = w(); if (e) { L.keys[side] = false; return { e, exitV, top }; }
    if (fired >= 0 && n - fired > 30 && b.y > 600 && b.vy > 0) { L.keys[side] = false; return { e: 'none', exitV, top }; }
  }
  L.keys[side] = false; return { e: 'none', exitV, top };
}
function windows(list) {
  const best = {};
  let run = 0, prev = null;
  for (const r of list) { if (r.e === prev) run++; else { prev = r.e; run = 1; } best[r.e] = Math.max(best[r.e] || 0, run); }
  return best;
}
function aim(cradle) {
  const per = {}; const speeds = [];
  const add = w => { for (const k of KEY) per[k] = Math.max(per[k] || 0, w[k] || 0); };
  for (const side of ['L', 'R']) {
    const f = L.FLIP[SIDES[side].i], [x, y, ux, uy] = SIDES[side].inlane;
    // from a cradle: let go, the ball rolls down the flipper, flip again after k frames
    if (cradle[side]) {
      const c = cradle[side], list = [];
      for (let k = 1; k <= 48; k++) {
        const r = shoot(() => { put(c.x, c.y, 0, 0); f.a = f.up; }, side, k);
        list.push(r); if (r.top && r.exitV) speeds.push(r.exitV); if (process.env.DBG) console.error(side, k, r.e, Math.round(r.exitV));
      }
      add(windows(list));
    }
    // on the fly: a ball coming down the inlane at two speeds, flip after k frames
    for (const v of [240, 340]) {
      const list = [];
      for (let k = 0; k <= 60; k++) { const r = shoot(() => put(x, y, ux * v, uy * v), side, k); list.push(r); if (r.top && r.exitV) speeds.push(r.exitV); }
      add(windows(list));
    }
  }
  const wscore = KEY.reduce((a, k) => a + Math.min(per[k] || 0, 8) / 8, 0) / KEY.length; // 8 frames = 67 ms counts as fully forgiving
  const reach = KEY.filter(k => (per[k] || 0) >= 2).length / KEY.length;
  speeds.sort((a, b) => a - b);
  const punch = speeds.length ? speeds[Math.floor(speeds.length * .75)] : 0;
  return { per, wscore, reach, punch };
}

// CRADLE SHOT: what good players do. Catch the ball, let it settle on the held flipper, let go, and flip
// again as it rolls down, to aim a shot. Starts from where this feel's own catches really came to rest,
// so a feel that can't catch scores 0 here. A wide run of frames that makes a key shot = an easy, repeatable shot.
function cradleShot(caught) {
  let tot = 0; const per = {}, plan = {};
  for (const side of ['L', 'R']) {
    const c = caught[side]; if (!c) continue;
    const f = L.FLIP[SIDES[side].i], list = [];
    for (let k = 1; k <= 80; k++) {
      list.push(shoot(() => { put(c.x, c.y, 0, 0); f.a = f.up; L.keys[side] = true; for (let n = 0; n < 30; n++) step(); L.keys[side] = false; }, side, k));
    }
    const w = windows(list);
    for (const k of KEY) per[side + k] = w[k] || 0;
    plan[side] = [];
    for (const key of KEY) { let best = 0, at = -1, run = 0; list.forEach((r, j) => { run = r.e === key ? run + 1 : 0; if (run > best) { best = run; at = j; } });
      if (best >= 2) plan[side].push({ key, k: 1 + at - Math.floor((best - 1) / 2) }); }
    tot += KEY.reduce((a, k) => a + Math.min(w[k] || 0, 6) / 6, 0) / KEY.length;
  }
  return { score: tot / 2, per, plan };
}

// MOVES: two more things good players do.
//   post pass: from a cradle, let go and give a short tap so the ball hops over to the other flipper, held up to catch it
//   drop catch: a fast ball that would bounce off a held flipper is caught by dropping the flipper for a moment as it lands
// Scored by how wide the timing window is (a few frames = learnable).
function settledOn(side, frames) {
  const f = L.FLIP[SIDES[side].i]; let calm = 0;
  for (let n = 0; n < frames; n++) {
    const d0 = L.STATS.drains; step(); if (L.STATS.drains > d0 || !ball()) return false;
    const b = ball(); if (Math.hypot(b.vx, b.vy) < 20 && Math.hypot(b.x - f.px, b.y - f.py) < f.len + 18) { if (++calm >= 30) return true; } else calm = 0;
  }
  return false;
}
function moves(caught) {
  const parts = [];
  for (const side of ['L', 'R']) {
    const other = side === 'L' ? 'R' : 'L', c = caught[side], f = L.FLIP[SIDES[side].i];
    let best = 0, run = 0;
    if (c) for (let k = 1; k <= 60; k++) {
      put(c.x, c.y, 0, 0); f.a = f.up; L.keys[side] = true; for (let n = 0; n < 30; n++) step(); L.keys[side] = false;
      L.keys[other] = true; let ok = false;
      for (let n = 0; n < k + 4; n++) { if (n >= k) L.keys[side] = true; step(); if (!ball()) break; }
      L.keys[side] = false; if (ball()) ok = settledOn(other, 360);
      L.keys.L = L.keys.R = false; run = ok ? run + 1 : 0; best = Math.max(best, run);
    }
    parts.push(Math.min(best, 6) / 6);
    // drop catch on a fast inlane ball
    const [x, y, ux, uy] = SIDES[side].inlane; best = 0; run = 0;
    for (let k = 0; k <= 40; k++) {
      put(x, y, ux * 520, uy * 520); L.keys[side] = true; let ok = false;
      for (let n = 0; n < k + 6; n++) { if (n >= k) L.keys[side] = false; step(); if (!ball()) break; }
      L.keys[side] = true; if (ball()) ok = settledOn(side, 360);
      L.keys.L = L.keys.R = false; run = ok ? run + 1 : 0; best = Math.max(best, run);
    }
    parts.push(Math.min(best, 4) / 4);
  }
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

// FLOW and LIFE: a simple player. Flips when the ball comes near a flipper, a bit late or early at random.
// The same player at three skill levels, for the learning curve:
//   human   flips 1 to 6 frames after the ball gets near (the everyday bot behind flow and life)
//   novice  sloppy: anywhere from 0 to 14 frames late, misses one ball in eight, never cradles
//   skilled tight timing, and catches slow balls, lets them settle, then lets go and flips at the frame
//           this feel's own cradle test found best, aiming at a different key shot each time
//   masher  mashes both flippers nonstop at random, never looking at the ball (a setup shouldn't reward this)
// Drains are also sorted by where the ball went out: down the middle between the flipper tips, or anywhere else.
function masher(s, rnd) {
  if (s.t > 0) { if (--s.t === 0) s.wait = 3 + Math.floor(rnd() * 10); return true; }
  if (s.wait > 0) { s.wait--; return false; }
  s.t = 4 + Math.floor(rnd() * 7); return true;
}
function flow(seed, secs, style = 'human', plan = null) {
  let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  L.startLab(); setFeel(CUR); L.setFxSeed && L.setFxSeed(seed % 2147483646 + 1); L.STATS.drains = 0; L.serve(true); L.G.score = 0;   // the lab's own dice restart with the game, so a seed always plays the same game
  const st = L.FLIP.map(() => ({ t: 0, wait: -1, hold: 0, calm: 0, rel: -1, aimN: 0 }));
  let good = 0, upT = 0, dead = 0, n = 0, escapes = 0, mid = 0, lx = 218, nd = L.STATS.drains;
  const s0 = { ...L.STATS }, midW = (L.FLIP[1].px - L.FLIP[0].px) / 2 - L.FLIP[0].len * Math.cos(L.FLIP[0].rest) + 6;
  for (let k = 0; k < secs * 120; k++) {
    const b = ball();
    if (b && (b.x < 12 || b.x > 448 || b.y < 18 || b.y > 720)) escapes++; // through a wall: tunneling
    if (b && L.G.mode === 'play') {
      L.FLIP.forEach((f, i) => {
        if (style === 'masher') { L.keys[i ? 'R' : 'L'] = masher(st[i], rnd); return; }
        const s = st[i], side = i ? 'R' : 'L', tipx = f.px + Math.cos(f.rest) * f.len * 22 / 42, tipy = f.py + Math.sin(f.rest) * f.len * 22 / 42;
        const d = Math.hypot(b.x - tipx, b.y - tipy), near = d < 40 && b.vy > -50, sp = Math.hypot(b.vx, b.vy);
        const shots = plan && plan[side];
        if (style === 'skilled' && shots && shots.length) {
          // cradling: hold up, wait for the ball to settle, let go, flip again at the planned frame
          if (s.rel >= 0) { if (--s.rel < 0) s.t = 18; L.keys[side] = s.t > 0; s.t--; return; }
          if (s.hold > 0) {
            s.hold--; s.calm = sp < 20 && d < 70 ? s.calm + 1 : 0;
            if (s.calm >= 30) { const sh = shots[s.aimN++ % shots.length]; s.hold = 0; s.calm = 0; s.rel = sh.k; L.keys[side] = false; return; }
            if (d > 90 || b.vy < -200) s.hold = 0; // it bounced away: back to normal play
            L.keys[side] = s.hold > 0; return;
          }
          if (s.wait < 0 && s.t <= 0 && near && sp < 420 && b.vy > 0) { s.hold = 240; L.keys[side] = true; return; }
        }
        if (s.wait < 0 && s.t <= 0 && near) {
          if (style === 'novice') s.wait = rnd() < .125 ? 9999 : Math.floor(rnd() * 15);
          else if (style === 'skilled') s.wait = 1 + Math.floor(rnd() * 2);
          else s.wait = 1 + Math.floor(rnd() * 6);
        }
        if (s.wait >= 0 && (!near && s.wait > 40 ? (s.wait = -1, false) : --s.wait < 0)) s.t = 18;
        L.keys[side] = s.t > 0; s.t--;
      });
      const sp = Math.hypot(b.vx, b.vy);
      if (b.y < 560 && b.x < 424) { upT++; if (sp > 250 && sp < 1100) good++; }
      if (sp < 30 && b.y < 600 && b.x < 424) dead++;
      n++;
    }
    if (b) lx = b.x;
    step();
    if (L.STATS.drains > nd) { nd = L.STATS.drains; if (Math.abs(lx - 218) < midW) mid++; }
  }
  L.keys.L = L.keys.R = false;
  const S = L.STATS, mins = secs / 60, drains = S.drains - s0.drains;
  return { flow: upT ? good / upT : 0, dead: n ? dead / n : 0, drainsPerMin: drains / mins, actionPerMin: (S.loops + S.targets + S.pops - s0.loops - s0.targets - s0.pops) / mins, loopsPerMin: (S.loops - s0.loops) / mins,
    perBall: L.G.score / Math.max(1, drains), escapes, mid: drains ? mid / drains : 0 };
}

// NATURAL: a ball set at the tip of a held-up flipper should roll down it like a real ball, picking up speed.
// Compared with a perfectly rolling ball (5/7 of a frictionless slide). Low = sticky, glued, molasses.
function rollTest(c) {
  const run = cc => {
    setFeel(cc); let sum = 0;
    for (const side of ['L', 'R']) {
      const f = L.FLIP[SIDES[side].i], ca = Math.cos(f.up), sa = Math.sin(f.up), t = .9 * f.len, r = f.r1 + (f.r2 - f.r1) * .9;
      const nx = side === 'L' ? sa : -sa, ny = side === 'L' ? -ca : ca;
      put(f.px + ca * t + nx * (r + BRP()), f.py + sa * t + ny * (r + BRP()), 0, 0); f.a = f.up; L.keys[side] = true;
      for (let k = 0; k < 40; k++) step();
      sum += Math.hypot(ball().vx, ball().vy); L.keys[side] = false;
    }
    return sum / 2;
  };
  const got = run(c), free = run({ ...c, ffr: 0, fmu: 0, spin: 0 });
  setFeel(c);
  return free > 0 ? got / (free * 5 / 7) : 1;
}
// OTHER TABLES: the same feel on real tables, so a feel isn't tuned to the lab alone. Loads the table's own page,
// sets the shared core physics to the feel under test and plays it with the same three bots.
// Nothing is written back to the tables.
// The tables play with the shared core physics (core/physics.js). Load it once; LP is its live settings object,
// so a test can set any feel on a table without touching the table's code.
(0, eval)(fs.readFileSync(path.join(__dirname, '..', 'core', 'physics.js'), 'utf8'));
const LP = global.__LP = window.BB.CORE;
const TABLES = {};
function bootTable(rel) {
  if (TABLES[rel]) return TABLES[rel];
  const html = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'), js = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
  // a table on the Rust core: load it from core/bruhcore.wasm (its feel is the standard, built in; feel settings here don't reach it)
  if (/core\/rs\.js/.test(html) && !window.BB.rs) {
    global.BB_CORE_WASM = fs.readFileSync(path.join(__dirname, '..', 'core', 'bruhcore.wasm'));
    (0, eval)(fs.readFileSync(path.join(__dirname, '..', 'core', 'rs.js'), 'utf8'));
  }
  if (!global.Image) global.Image = class { set src(v) {} };
  (0, eval)('(function () {\n' + js + '\n})()');
  return (TABLES[rel] = window.__BB);
}
// CENTRE DROP: with the flippers down, a ball falling down the middle has to be able to drain. A kit whose tips
// nearly touch would keep every ball alive and look great to the bots; this catches that. Share of 9 drops that drain.
function centreDrop() {
  let ok = 0;
  for (const dx of [-8, -6, -4, -2, 0, 2, 4, 6, 8]) {
    const b = put(218 + dx, 560, 0, 60); let gone = false;
    for (let k = 0; k < 3 * 120 && !gone; k++) { const d0 = L.STATS.drains; step(); if (L.STATS.drains > d0 || !ball()) gone = true; }
    if (gone) ok++;
  }
  return ok / 9;
}
// FLIPPER KITS on a real table: swap the table's own lower playfield (built from the STANDARD) for a kit's, in memory only.
// Nothing is written back to the table.
function mkSeg(ax, ay, bx, by, o = {}) {
  const s = { ax, ay, bx, by, t: o.t ?? 2, e: o.e ?? 0.36, kind: o.kind || 'wall', id: o.id ?? 0, on: true, oneway: false, draw: true };
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
  s.dx = dx; s.dy = dy; s.L2 = dx * dx + dy * dy;
  let nx = -dy / L, ny = dx / L; if (ny > 0) { nx = -nx; ny = -ny; } s.nx = nx; s.ny = ny;
  return s;
}
function kitTable(T, k) {
  const BB = window.BB, g = BB.lower(k || {});
  if (!T._kit) {
    const g0 = BB.lower(BB.STANDARD), edges = [...g0.walls.map(w => w.slice(0, 4)), ...g0.slings.flatMap(q => [[...q.A, ...q.B], [...q.B, ...q.C], [...q.C, ...q.A]])];
    const same = (s, e) => (Math.hypot(s.ax - e[0], s.ay - e[1]) < 1.2 && Math.hypot(s.bx - e[2], s.by - e[3]) < 1.2) || (Math.hypot(s.ax - e[2], s.ay - e[3]) < 1.2 && Math.hypot(s.bx - e[0], s.by - e[1]) < 1.2);
    T._kit = T.segs.filter(s => edges.some(e => same(s, e)));
    if (T._kit.length !== edges.length) throw new Error('table lower playfield not found: ' + T._kit.length + ' of ' + edges.length);
  }
  const at = T.segs.indexOf(T._kit[0]);   // put the kit's pieces where the table's were, in the same order
  for (const s of T._kit) T.segs.splice(T.segs.indexOf(s), 1);
  const add = [];
  for (const w of g.walls) add.push(mkSeg(w[0], w[1], w[2], w[3], w[4]));
  g.slings.forEach((q, i) => { add.push(mkSeg(...q.A, ...q.B, { e: .4 }), mkSeg(...q.B, ...q.C, { e: .4 }), mkSeg(...q.C, ...q.A, { kind: 'sling', id: i, e: .5 })); });
  T.segs.splice(at, 0, ...add); T._kit = add;
  g.flips.forEach((q, i) => { Object.assign(T.FLIP[i], q); T.FLIP[i].a = q.rest; T.FLIP[i].w = 0; });
  T._br = g.br;
  const BRM = Math.max(8, g.br);
  for (const s of T.segs) { const m = s.t + BRM + 2; s.x0 = Math.min(s.ax, s.bx) - m; s.x1 = Math.max(s.ax, s.bx) + m; s.y0 = Math.min(s.ay, s.by) - m; s.y1 = Math.max(s.ay, s.by) + m; }
}
function tablePlay(T, seed, secs, style) {
  let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  T.startGame(); T.G.score = 0;
  const st = T.FLIP.map(() => ({ t: 0, wait: -1 }));
  let playT = 0, drains = 0, prevMode = T.G.mode, good = 0, upT = 0, escapes = 0, score = 0, last = 0, mid = 0, lx = 218;
  const midW = (T.FLIP[1].px - T.FLIP[0].px) / 2 - T.FLIP[0].len * Math.cos(T.FLIP[0].rest) + 6, cx = (T.FLIP[1].px + T.FLIP[0].px) / 2;
  for (let k = 0; k < secs * 120; k++) {
    if (T._br) for (const q of T.balls) q.r = T._br;
    const G = T.G, b = T.balls[0];
    if (G.mode === 'plunger' && T.balls.length) T.launch(.55 + .3 * rnd());
    if (G.mode === 'over') { score += G.score - last; T.startGame(); G.score = 0; last = 0; }
    if (b && G.mode === 'play' && !b.ramp) {
      if (b.x < 0 || b.x > 460 || b.y < 0 || b.y > 720) escapes++;
      T.FLIP.forEach((f, i) => {
        if (style === 'masher') { T.keys[i ? 'R' : 'L'] = masher(st[i], rnd); return; }
        const s = st[i], tipx = f.px + Math.cos(f.rest) * f.len * 22 / 42, tipy = f.py + Math.sin(f.rest) * f.len * 22 / 42;
        const near = Math.hypot(b.x - tipx, b.y - tipy) < 40 && b.vy > -50;
        if (s.wait < 0 && s.t <= 0 && near) s.wait = style === 'novice' ? (rnd() < .125 ? 9999 : Math.floor(rnd() * 15)) : style === 'skilled' ? 1 + Math.floor(rnd() * 2) : 1 + Math.floor(rnd() * 6);
        if (s.wait >= 0 && (!near && s.wait > 40 ? (s.wait = -1, false) : --s.wait < 0)) s.t = 18;
        T.keys[i ? 'R' : 'L'] = s.t > 0; s.t--;
      });
      const sp = Math.hypot(b.vx, b.vy);
      if (b.y < 560) { upT++; if (sp > 250 && sp < 1100) good++; }
    } else { T.keys.L = T.keys.R = false; }
    if (G.mode === 'play') playT++;
    if (b) lx = b.x;
    T.update(1 / 120);
    if ((T.G.mode === 'drain' || T.G.mode === 'over') && prevMode !== T.G.mode && prevMode === 'play') { drains++; if (Math.abs(lx - cx) < midW) mid++; }
    prevMode = T.G.mode;
  }
  score += T.G.score - last;
  return { life: playT / 120 / Math.max(1, drains), perBall: score / Math.max(1, drains), flow: upT ? good / upT : 0, escapes, mid: drains ? mid / drains : 0 };
}
function tableCheck(rel, c, seeds = [7, 99, 123]) {
  Object.assign(LP, L.P0, c);
  const T = bootTable(rel), r = { human: [], novice: [], skilled: [] };
  for (const sd of seeds) for (const k of Object.keys(r)) r[k].push(tablePlay(T, sd + k.length, 200, k));
  const avg = (a, k) => a.reduce((s, x) => s + x[k], 0) / a.length;
  const life = avg(r.human, 'life'), nov = avg(r.novice, 'life'), gap = avg(r.skilled, 'perBall') / Math.max(1, avg(r.novice, 'perBall'));
  const escapes = Object.values(r).flat().reduce((s, x) => s + x.escapes, 0);
  return { life, nov, gap, flow: avg(r.human, 'flow'), perBall: avg(r.human, 'perBall'), escapes };
}

let CUR = {}, BRUH_PUNCH = null;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function evaluate(c, opts = {}) {
  CUR = c; L.startLab(); setFeel(c);
  const roll = rollTest(c);
  const ctl = control(); setFeel(c);
  const a = aim(ctl.cradle);
  const cs = cradleShot(ctl.caught); setFeel(c);
  const mv = moves(ctl.caught); setFeel(c);
  const fl = [];
  const nv = [], sk = [];
  for (const seed of opts.seeds || [7, 99]) {
    fl.push(flow(seed, opts.secs || 150));
    nv.push(flow(seed + 1, opts.secs || 150, 'novice'));
    sk.push(flow(seed + 2, opts.secs || 150, 'skilled', cs.plan));
  }
  const avg = (k, a = fl) => a.reduce((s, r) => s + r[k], 0) / a.length;
  const lifeOf = a => { const d = avg('drainsPerMin', a); return d > 0 ? 60 / d : 600; };
  const novice = { life: lifeOf(nv), perBall: avg('perBall', nv) }, skilled = { life: lifeOf(sk), perBall: avg('perBall', sk) };
  const m = { roll, moves: mv, escapes: fl.concat(nv, sk).reduce((a, r) => a + r.escapes, 0), cradle: cs.score, cradleWin: cs.per, control: ctl.rate, catchT: ctl.t, aim: a.wscore, reach: a.reach, windows: a.per, punch: a.punch,
    flow: avg('flow'), dead: avg('dead'), drainsPerMin: avg('drainsPerMin'), novice, skilled, actionPerMin: avg('actionPerMin'), loopsPerMin: avg('loopsPerMin') };
  const life = m.drainsPerMin > 0 ? 60 / m.drainsPerMin : 600;
  const ratio = BRUH_PUNCH ? m.punch / BRUH_PUNCH : 1;
  const sc = {
    // a ball rolls down a held flipper at 80%+ of real rolling speed = full marks
    natural: 100 * clamp((m.roll - .4) / .4, 0, 1),
    // capped: catching 40% of balls is full marks, and a catch only counts as much as the flipper rolls naturally,
    // so glue can't buy score
    control: 100 * clamp(m.control / .4, 0, 1) * clamp((m.roll - .4) / .4, 0, 1),
    aim: 100 * m.aim,
    // catch, settle, let go, flip: how many key shots that makes and how forgiving the timing is (both sides);
    // like the catch, it only counts as much as the ball rolls naturally
    cradle: 100 * m.cradle * clamp((m.roll - .4) / .4, 0, 1),
    moves: 100 * m.moves * clamp((m.roll - .4) / .4, 0, 1),
    reach: 100 * m.reach,
    flow: 100 * clamp((m.flow - .4) / .4, 0, 1),
    life: 100 * clamp(1 - Math.abs(Math.log(life / 60)) / Math.log(4), 0, 1),
    calm: 100 * clamp(1 - m.dead * 8, 0, 1),
    punch: 100 * (ratio >= .95 && ratio <= 1.2 ? 1 : clamp(1 - (ratio < .95 ? .95 - ratio : ratio - 1.2) / .3, 0, 1)),
  };
  // EASY TO PICK UP, HARD TO MASTER: a sloppy novice still keeps a ball 20 s+ (full marks at 30 s), and the
  // skilled bot scores clearly more per ball (full marks at 2.5x the novice). Both have to be true, so a feel
  // where everyone does the same, or where beginners drain at once, scores low. Glue doesn't count either.
  const pickup = clamp((novice.life - 10) / 20, 0, 1), gap = skilled.perBall / Math.max(1, novice.perBall), master = clamp((gap - 1) / 1.5, 0, 1);
  m.gap = gap; m.pickup = pickup; m.master = master;
  sc.skill = 100 * Math.sqrt(pickup * master) * clamp((m.roll - .4) / .4, 0, 1);
  const W = { control: .1, aim: .13, cradle: .1, moves: .07, reach: .05, flow: .1, life: .1, calm: .05, punch: .1, natural: .1, skill: .1 };
  sc.total = Object.keys(W).reduce((s, k) => s + W[k] * sc[k], 0);
  if (m.escapes) sc.total *= .5; // a ball through a wall is a bug, not a feel
  return { m, sc, life };
}

// The families of feel the search looks in. Gravity stays near Bruh's and walls never go rubbery:
// one grounded feel for every table.
const FAM = {
  tune:  { grav: [.92, 1.1], drag: [.03, .09], up: [30, 42], power: [.9, 1.15], fe: [.18, .3], ce: [.18, .3], wallE: [.9, 1.08] },
  // grip feels: a dead held flipper (ce) for catching, grip that bites only on a hit (fmu), and a small slide loss capped near Bruh's
  grip:  { grav: [.95, 1.1], drag: [.03, .08], ce: [0, .18], fmu: [0, .6], ffr: [.001, .006], fe: [.15, .32], up: [30, 42], power: [.9, 1.2] },
  gripwhip: { grav: [.95, 1.1], ce: [0, .18], fmu: [0, .5], ffr: [.001, .006], ramp: [500, 3000], up: [34, 60], power: [.85, 1.2], shot: [0, 400], fe: [.18, .33] },
  gripglide: { grav: [.95, 1.2], ce: [0, .18], fmu: [0, .5], ffr: [.001, .006], qdrag: [.02, .25], drag: [0, .06], shot: [0, 500], power: [.9, 1.25] },
  whip:  { grav: [.95, 1.15], ramp: [500, 3000], up: [34, 62], power: [.85, 1.2], shot: [0, 650], fe: [.18, .35] },
  glide: { grav: [.95, 1.2], qdrag: [.02, .25], drag: [0, .06], maxv: [1300, 2100], shot: [250, 700], power: [.9, 1.3], wallE: [.85, 1.05] },
};
function sample(fam, rnd) {
  const c = {};
  for (const [k, [a, b]] of Object.entries(FAM[fam])) c[k] = +(a + (b - a) * rnd()).toPrecision(3);
  return c;
}

const [, , cmd, ...args] = process.argv;
function bruhBase() { const r = evaluate({}); BRUH_PUNCH = r.m.punch; return evaluate({}); }
if (cmd === 'bruh') { console.log(JSON.stringify(bruhBase())); }
else if (cmd === 'eval') { bruhBase(); console.log(JSON.stringify(evaluate(JSON.parse(args[0])))); }
else if (cmd === 'search') {
  const [fam, n, seed] = [args[0], +args[1] || 30, +args[2] || 1];
  BRUH_PUNCH = +args[3] || bruhBase().m.punch;
  let rs = seed * 7919 + 13; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const c = sample(fam, rnd); const r = evaluate(c); console.log(JSON.stringify({ fam, c, total: +r.sc.total.toFixed(1), sc: r.sc, m: r.m })); }
}
else if (cmd === 'reeval') {
  // the best few from a search, checked again with more bot games, so luck in one game doesn't pick the winner
  const rows = fs.readFileSync(args[0], 'utf8').trim().split('\n').map(JSON.parse).sort((a, b) => b.total - a.total).slice(0, +args[1] || 10);
  const opts = { seeds: [7, 99, 123, 555, 2024], secs: 200 };
  BRUH_PUNCH = bruhBase().m.punch; const br = evaluate({}, opts);
  console.log(JSON.stringify({ fam: 'bruh', c: {}, total: +br.sc.total.toFixed(1), sc: br.sc, m: br.m, life: br.life }));
  for (const r of rows) { const e = evaluate(r.c, opts); console.log(JSON.stringify({ fam: r.fam, c: r.c, total: +e.sc.total.toFixed(1), sc: e.sc, m: e.m, life: e.life })); }
}
else if (cmd === 'final') {
  // score a named set of feels the same way: {"NAME": {settings}, ...}
  const set = JSON.parse(fs.readFileSync(args[0], 'utf8')), opts = { seeds: [7, 99, 123, 555, 2024, 31337], secs: 200 };
  BRUH_PUNCH = bruhBase().m.punch;
  for (const [name, c] of Object.entries(set)) { const e = evaluate(c, opts); console.log(JSON.stringify({ name, c, total: Math.round(e.sc.total), sc: Object.fromEntries(Object.entries(e.sc).map(([k, v]) => [k, Math.round(v)])), windows: e.m.windows, catch: e.m.control, punch: Math.round(e.m.punch), punchRatio: +(e.m.punch / BRUH_PUNCH).toFixed(2), life: Math.round(e.life), loopsPerMin: +e.m.loopsPerMin.toFixed(1), actionPerMin: Math.round(e.m.actionPerMin), flow: +e.m.flow.toFixed(2), novLife: Math.round(e.m.novice.life), skLife: Math.round(e.m.skilled.life), gap: +e.m.gap.toFixed(1), roll: +e.m.roll.toFixed(2) })); }
}
else if (cmd === 'lab') { bruhBase(); for (const F of L.FEELS) { const r = evaluate(F.v, { seeds: [7, 99, 123, 555, 2024, 31337], secs: 200 }); console.log(F.name.padEnd(8), JSON.stringify(Object.fromEntries(Object.entries(r.sc).map(([k, v]) => [k, Math.round(v)]))), 'life', Math.round(r.life) + 's'); } }
else if (cmd === 'tables') {
  // a set of feels {"NAME": {settings}} on the gym greybox and the Bruh table
  const set = JSON.parse(fs.readFileSync(args[0], 'utf8'));
  // TBL=a/index.html,b/index.html picks other tables; SEEDS=1,2,3,... plays more (or other) games than the default 7,99,123
  for (const rel of (process.env.TBL || 'gym-greybox-h/index.html,index.html').split(','))
    for (const [name, c] of Object.entries(set)) { const r = tableCheck(rel, c, process.env.SEEDS ? process.env.SEEDS.split(',').map(Number) : undefined); console.log(JSON.stringify({ table: rel, name, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(2)])) })); }
}
else if (cmd === 'confirm') {
  // the last check before feels go in the lab: fresh bot games (8 on the lab, 6 on the gym greybox), never used while searching
  const set = JSON.parse(fs.readFileSync(args[0], 'utf8')); BRUH_PUNCH = +args[1] || bruhBase().m.punch;
  for (const [name, c] of Object.entries(set)) {
    const o = +process.env.SEEDOFF || 0, e = evaluate(c, { seeds: [1, 2, 3, 4, 5, 6, 7, 8].map(i => 1000 + o + i), secs: 200 }), g = tableCheck('gym-greybox-h/index.html', c, [1, 2, 3, 4, 5, 6].map(i => 2000 + o + i));
    const lifeS = clamp(1 - Math.abs(Math.log(g.life / 60)) / Math.log(4), 0, 1), flowS = clamp((g.flow - .4) / .4, 0, 1), skillS = Math.sqrt(clamp((g.nov - 10) / 20, 0, 1) * clamp((g.gap - 1) / 1.5, 0, 1));
    const gym = 100 * (.4 * lifeS + .3 * flowS + .3 * skillS) * (g.escapes ? .5 : 1);
    console.log(JSON.stringify({ name, c, combined: +(.75 * e.sc.total + .25 * gym).toFixed(1), lab: +e.sc.total.toFixed(1), gym: +gym.toFixed(1), sc: Object.fromEntries(Object.entries(e.sc).map(([k, v]) => [k, Math.round(v)])),
      catch: e.m.control, roll: +e.m.roll.toFixed(2), nov: Math.round(e.m.novice.life), gap: +e.m.gap.toFixed(1), punch: +(e.m.punch / BRUH_PUNCH).toFixed(2), life: Math.round(e.life), escapes: e.m.escapes + g.escapes, gymLife: Math.round(g.life), gymNov: Math.round(g.nov), gymGap: +g.gap.toFixed(1) }));
  }
}
else if (cmd === 'h2h') {
  // head-to-head: the same bot games (same seeds) for each feel in a set, one JSON line per feel per seed, for a paired comparison
  // usage: h2h <set.json> <firstSeed> <count>   (seeds are spaced 10 apart; the lab's fixed tests print once per feel as seed -1)
  const set = JSON.parse(fs.readFileSync(args[0], 'utf8')), s0 = +args[1], n = +args[2];
  BRUH_PUNCH = bruhBase().m.punch;
  for (const [name, c] of Object.entries(set)) {
    if (s0 === 0 || process.env.FIXED) { const e = evaluate(c, { seeds: [5], secs: 60 }); console.log(JSON.stringify({ name, seed: -1, sc: e.sc, catch: e.m.control, roll: e.m.roll, aim: e.m.aim, cradle: e.m.cradle, moves: e.m.moves, punch: e.m.punch / BRUH_PUNCH })); }
    const cs = (CUR = c, L.startLab(), setFeel(c), cradleShot(control().caught)); setFeel(c);
    for (let i = 0; i < n; i++) {
      const sd = 50000 + (s0 + i) * 10;
      const h = flow(sd, 200), nv = flow(sd + 1, 200, 'novice'), sk = flow(sd + 2, 200, 'skilled', cs.plan);
      Object.assign(LP, L.P0, c); const T = bootTable('gym-greybox-h/index.html');
      const gh = tablePlay(T, sd + 5, 200, 'human'), gn = tablePlay(T, sd + 6, 200, 'novice'), gs = tablePlay(T, sd + 7, 200, 'skilled');
      setFeel(c);
      console.log(JSON.stringify({ name, seed: sd, lab: { flow: h.flow, dead: h.dead, dpm: h.drainsPerMin, act: h.actionPerMin, novDpm: nv.drainsPerMin, novPB: nv.perBall, skPB: sk.perBall, skDpm: sk.drainsPerMin, esc: h.escapes + nv.escapes + sk.escapes },
        gym: { life: gh.life, flow: gh.flow, novLife: gn.life, novPB: gn.perBall, skPB: gs.perBall, esc: gh.escapes + gn.escapes + gs.escapes } }));
    }
  }
}
else if (cmd === 'kits') {
  // flipper kits head to head: the same bot games with each kit, on the lab and gym greybox H, all with the core feel (Grip).
  // usage: kits <set.json> <firstSeed> <count>   set = {"NAME": {kit settings, core: {optional feel changes on top of the core}}}; output lines match h2h's, so the same analysis works
  const set = JSON.parse(fs.readFileSync(args[0], 'utf8')), s0 = +args[1], n = +args[2];
  const c0 = Object.fromEntries(Object.keys(L.P0).filter(k => k in LP).map(k => [k, LP[k]]));   // the core feel, from core/physics.js
  L.buildKit({}); BRUH_PUNCH = bruhBase().m.punch;
  const T = bootTable('gym-greybox-h/index.html');
  for (const [name, k0] of Object.entries(set)) {
    const { core, ...kit } = k0, c = Object.assign({}, c0, core);
    L.buildKit(kit);
    if (s0 === 0 || process.env.FIXED) {
      // the fixed tests, averaged over five spots down the inlane
      const es = [-4, -2, 0, 2, 4].map(d => { FEED_D = d; return evaluate(c, { seeds: [5], secs: 30 }); }); FEED_D = 0;
      const av = f => es.reduce((a, e) => a + f(e), 0) / es.length, sc = {};
      for (const k of Object.keys(es[0].sc)) sc[k] = av(e => e.sc[k]);
      console.log(JSON.stringify({ name, seed: -1, kit, bad: window.BB.checkKit(kit), drop: centreDrop(), sc, catch: av(e => e.m.control), roll: av(e => e.m.roll), aim: av(e => e.m.aim), cradle: av(e => e.m.cradle), moves: av(e => e.m.moves), punch: av(e => e.m.punch) / BRUH_PUNCH, spread: { aim: es.map(e => +e.m.aim.toFixed(3)), cradle: es.map(e => +e.m.cradle.toFixed(3)), moves: es.map(e => +e.m.moves.toFixed(3)) } }));
    }
    CUR = c; L.startLab(); setFeel(c); const cs = cradleShot(control().caught); setFeel(c);
    for (let i = 0; i < n; i++) {
      const sd = 50000 + (s0 + i) * 10;
      const h = flow(sd, 200), nv = flow(sd + 1, 200, 'novice'), sk = flow(sd + 2, 200, 'skilled', cs.plan), ma = flow(sd + 3, 200, 'masher');
      Object.assign(LP, L.P0, c); kitTable(T, kit);
      const gh = tablePlay(T, sd + 5, 200, 'human'), gn = tablePlay(T, sd + 6, 200, 'novice'), gs = tablePlay(T, sd + 7, 200, 'skilled'), gm = tablePlay(T, sd + 8, 200, 'masher');
      setFeel(c);
      console.log(JSON.stringify({ name, seed: sd, lab: { flow: h.flow, dead: h.dead, dpm: h.drainsPerMin, act: h.actionPerMin, novDpm: nv.drainsPerMin, novPB: nv.perBall, skPB: sk.perBall, skDpm: sk.drainsPerMin, maPB: ma.perBall, maDpm: ma.drainsPerMin, mid: h.mid, skMid: sk.mid, esc: h.escapes + nv.escapes + sk.escapes + ma.escapes },
        gym: { life: gh.life, flow: gh.flow, novLife: gn.life, novPB: gn.perBall, skPB: gs.perBall, skLife: gs.life, maLife: gm.life, maPB: gm.perBall, mid: gh.mid, esc: gh.escapes + gn.escapes + gs.escapes + gm.escapes } }));
    }
  }
}
else if (cmd === 'worker') {
  // used by tools/feel-refine.js: scores feels sent over IPC
  BRUH_PUNCH = +args[0];
  process.on('message', job => {
    const opts = job.mode === 'high' ? { seeds: [7, 99, 123, 555, 2024, 31337], secs: 200 } : { seeds: [11, 47, 303, 919], secs: 150 };
    const e = evaluate(job.c, opts);
    const out = { id: job.id, c: job.c, total: e.sc.total, sc: e.sc, m: { roll: e.m.roll, control: e.m.control, escapes: e.m.escapes, gap: e.m.gap, novice: e.m.novice, skilled: e.m.skilled, punch: e.m.punch, moves: e.m.moves, cradle: e.m.cradle }, life: e.life };
    if (job.mode === 'high') {
      const g = tableCheck('gym-greybox-h/index.html', job.c);
      const lifeS = clamp(1 - Math.abs(Math.log(g.life / 60)) / Math.log(4), 0, 1), flowS = clamp((g.flow - .4) / .4, 0, 1);
      const skillS = Math.sqrt(clamp((g.nov - 10) / 20, 0, 1) * clamp((g.gap - 1) / 1.5, 0, 1));
      out.gym = { ...g, score: 100 * (.4 * lifeS + .3 * flowS + .3 * skillS) * (g.escapes ? .5 : 1) };
      out.combined = .75 * out.total + .25 * out.gym.score;
    }
    process.send(out);
  });
}
module.exports = { evaluate, FAM, tableCheck };
