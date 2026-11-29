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
const SIDES = { L: { i: 0, inlane: [58, 570, .892, .452] }, R: { i: 1, inlane: [380, 568, -.892, .452] } };

// CONTROL: hold the flipper up and see if the ball dies on it
function tryCatch(side, x, y, vx, vy) {
  put(x, y, vx, vy); L.keys[side] = true;
  const f = L.FLIP[SIDES[side].i]; let calm = 0;
  for (let k = 0; k < 3 * 120; k++) {
    const d0 = L.STATS.drains; step(); if (L.STATS.drains > d0) break;
    const b = ball(), sp = Math.hypot(b.vx, b.vy);
    if (sp < 20 && b.y < 660 && Math.hypot(b.x - f.px, b.y - f.py) < 60) { if (++calm >= 36) { L.keys[side] = false; return { ok: true, t: k / 120, st: { x: b.x, y: b.y } }; } } else calm = 0;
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
    cradle[side] = { x: f.px + ca * t + nx * (r + 8.2), y: f.py + sa * t + ny * (r + 8.2) };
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
    if (fired >= 0 && !exitV && Math.hypot(b.x - f.px, b.y - f.py) > 62 && b.vy < 0) exitV = Math.hypot(b.vx, b.vy);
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

// FLOW and LIFE: a simple player. Flips when the ball comes near a flipper, a bit late or early at random.
// The same player at three skill levels, for the learning curve:
//   human   flips 1 to 6 frames after the ball gets near (the everyday bot behind flow and life)
//   novice  sloppy: anywhere from 0 to 14 frames late, misses one ball in eight, never cradles
//   skilled tight timing, and catches slow balls, lets them settle, then lets go and flips at the frame
//           this feel's own cradle test found best, aiming at a different key shot each time
function flow(seed, secs, style = 'human', plan = null) {
  let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  L.startLab(); setFeel(CUR); L.STATS.drains = 0; L.serve(true); L.G.score = 0;
  const st = L.FLIP.map(() => ({ t: 0, wait: -1, hold: 0, calm: 0, rel: -1, aimN: 0 }));
  let good = 0, upT = 0, dead = 0, n = 0;
  const s0 = { ...L.STATS };
  for (let k = 0; k < secs * 120; k++) {
    const b = ball();
    if (b && L.G.mode === 'play') {
      L.FLIP.forEach((f, i) => {
        const s = st[i], side = i ? 'R' : 'L', tipx = f.px + Math.cos(f.rest) * 22, tipy = f.py + Math.sin(f.rest) * 22;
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
    step();
  }
  L.keys.L = L.keys.R = false;
  const S = L.STATS, mins = secs / 60, drains = S.drains - s0.drains;
  return { flow: upT ? good / upT : 0, dead: n ? dead / n : 0, drainsPerMin: drains / mins, actionPerMin: (S.loops + S.targets + S.pops - s0.loops - s0.targets - s0.pops) / mins, loopsPerMin: (S.loops - s0.loops) / mins,
    perBall: L.G.score / Math.max(1, drains) };
}

// NATURAL: a ball set at the tip of a held-up flipper should roll down it like a real ball, picking up speed.
// Compared with a perfectly rolling ball (5/7 of a frictionless slide). Low = sticky, glued, molasses.
function rollTest(c) {
  const run = cc => {
    setFeel(cc); let sum = 0;
    for (const side of ['L', 'R']) {
      const f = L.FLIP[SIDES[side].i], ca = Math.cos(f.up), sa = Math.sin(f.up), t = .9 * f.len, r = f.r1 + (f.r2 - f.r1) * .9;
      const nx = side === 'L' ? sa : -sa, ny = side === 'L' ? -ca : ca;
      put(f.px + ca * t + nx * (r + 8.2), f.py + sa * t + ny * (r + 8.2), 0, 0); f.a = f.up; L.keys[side] = true;
      for (let k = 0; k < 40; k++) step();
      sum += Math.hypot(ball().vx, ball().vy); L.keys[side] = false;
    }
    return sum / 2;
  };
  const got = run(c), free = run({ ...c, ffr: 0, fmu: 0 });
  setFeel(c);
  return free > 0 ? got / (free * 5 / 7) : 1;
}
let CUR = {}, BRUH_PUNCH = null;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function evaluate(c, opts = {}) {
  CUR = c; L.startLab(); setFeel(c);
  const roll = rollTest(c);
  const ctl = control(); setFeel(c);
  const a = aim(ctl.cradle);
  const cs = cradleShot(ctl.caught); setFeel(c);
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
  const m = { roll, cradle: cs.score, cradleWin: cs.per, control: ctl.rate, catchT: ctl.t, aim: a.wscore, reach: a.reach, windows: a.per, punch: a.punch,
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
  const W = { control: .1, aim: .15, cradle: .1, reach: .05, flow: .1, life: .1, calm: .05, punch: .15, natural: .1, skill: .1 };
  sc.total = Object.keys(W).reduce((s, k) => s + W[k] * sc[k], 0);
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
module.exports = { evaluate, FAM };
