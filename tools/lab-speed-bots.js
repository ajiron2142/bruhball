// Bot players for the Keep the Speed lab prototype (lab-speed/index.html). No browser needed.
//   node tools/lab-speed-bots.js [--seeds 30] [--cap 300] [--bots idle,masher,novice,decent,expert]
//       runs the page's own game block (<script id="sim">) with players of different skill over many seeds and
//       prints how the runs went: length, score, distance, jumps a minute, air combos, top speed, how runs ended,
//       the longest dull gap (no jump, bounce, landing or smash), and which bodies got used.
//   node tools/lab-speed-bots.js smoke [outdir]
//       boots the whole page with a stand-in DOM at 390x844, 844x390, 1280x720 and 1000x300, plays runs through the
//       page's own tap path, pause, game over and run-it-back, resizes mid-run, and fails on any exception or NaN.
//   node tools/lab-speed-bots.js frames <outdir>
//       plays one expert run and saves PNG frames (needs @napi-rs/canvas on NODE_PATH) drawn by the page's own
//       <script id="draw"> block, at 390x844, 844x390 and 1000x300.
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'lab-speed', 'index.html'), 'utf8');
const block = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('no block ' + id); return m[1]; };
const SIM = block('sim');
const G = new Function(SIM + '\nreturn { TUNE, makeSim, step, swap, doSwap, reachable, reachOf, speedOf, gyAt, typeAt, autoPick, hazardAhead, KNAME, GROUND, HOLE, SPIKE, ROCKET, BALL, SKATER, BIRD, FAT };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 120;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// a copy of the game to look ahead in: the ground arrays are shared (only the real game grows them)
function clone(S) { const c = Object.assign({}, S); c.p = Object.assign({}, S.p); c.bodies = S.bodies.map(b => Object.assign({}, b)); c.crates = S.crates.map(o => Object.assign({}, o)); c.ev = []; c.q = null; c.forced = []; c.noGen = true; return c; }
function rollout(S, id, secs) {   // jump into body id (or nobody) and then play on autopilot-free for secs
  const c = clone(S); if (id) { const b = c.bodies.find(o => o.id === id); G.doSwap(c, b); }
  const n = Math.round(secs * 60); let i = 0; for (; i < n && !c.over; i++) G.step(c, 1 / 60);
  const p = c.p, h = Math.max(0, G.gyAt(c, p.x) - p.y);
  return { dead: c.over, at: i / 60, x: c.maxX, sp: G.speedOf(p), h, score: c.score, chain: c.chain, reach: G.reachable(c).length, c };
}
function value(o, S) {   // how good a future looks: alive, far, fast, high, and with somewhere to go next
  if (o.dead) return -1e6 + o.at * 1000;
  const e = Math.sqrt(o.sp * o.sp + 2 * G.TUNE.g * Math.min(o.h, 1500));   // speed you have, counting height as speed to come
  return (o.score - S.score) * 2 + Math.min(e, 2600) * .9 + Math.min(o.reach, 4) * 60 + (o.sp < 250 ? -600 : 0);
}
const BOTS = {
  idle: () => () => null,
  masher: (r) => { let w = .3; return (S) => { if ((w -= DT) > 0) return null; w = .2 + r() * .35; return [S.p.x - 400 + r() * 1000, S.p.y - 500 + r() * 800, 90]; }; },
  novice: (r) => { let w = -1; return (S) => {   // notices trouble late, then taps any body it can reach, a little off
    const p = S.p; if (w < 0) { if (G.speedOf(p) < 330 || G.hazardAhead(S, .5)) w = .3 + r() * .3; else if (r() < DT * .5) w = .2; return null; }
    if ((w -= DT) > 0) return null; w = -1; const l = G.reachable(S); if (!l.length) return null; const b = l[(r() * l.length) | 0]; return [b.x + (r() - .5) * 60, b.y + (r() - .5) * 60, 90]; }; },
  decent: (r) => { let w = 0, pend = null; return (S) => {   // the page's own autopilot, a reaction time late
    if (pend) { if ((w -= DT) > 0) return null; const b = S.bodies.find(o => o.id === pend); pend = null; return b ? [b.x, b.y, 40] : null; }
    if (S.cd > 0) return null; const b = G.autoPick(S); if (!b) return null; pend = b.id; w = .12 + r() * .1; return null; }; },
  expert: (r, st) => { let w = 0; return (S) => {   // looks ahead: tries each body it can reach and keeps the best future
    if ((w -= DT) > 0 || S.cd > 0) return null; w = .1;
    const l = G.reachable(S); if (!l.length) return null;
    let cands = l; if (cands.length > 8) cands = [...l].sort((a, b) => b.x - a.x).slice(0, 8);
    const stay = value(rollout(S, 0, 1.6), S); let best = null, bs = -1e9, lives = 0, dies = 0;
    for (const b of cands) { const o = rollout(S, b.id, 1.6), v = value(o, S); if (o.dead) dies++; else lives++; if (v > bs) { bs = v; best = b; } }
    if (st) { st.dec++; if (lives && dies) st.mixed++; }
    if (!best || bs <= stay + 120) return null; return [best.x, best.y, 30]; }; },
};
function run(bot, seed, cap, stats, onFrame) {
  const S = G.makeSim(seed), act = BOTS[bot](rng(seed * 7919 + 13), stats);
  const R = { len: 0, score: 0, dist: 0, swaps: 0, air: 0, bestChain: 0, top: 0, by: 'cap', dull: 0, kinds: [0, 0, 0, 0, 0], bounces: 0, smashes: 0, slowSec: 0 };
  let last = 0;
  while (!S.over && S.t < cap) {
    const a = act(S); if (a) G.swap(S, a[0], a[1], a[2]);
    G.step(S, DT);
    if (G.speedOf(S.p) < 250) R.slowSec += DT;
    for (const e of S.ev) {
      if (e.k === 'swap') R.kinds[e.kind]++; if (e.k === 'bounce') R.bounces++;
      if (e.k === 'swap' || e.k === 'bounce' || e.k === 'carve' || e.k === 'smash' || e.k === 'thud') { R.dull = Math.max(R.dull, S.t - last); last = S.t; }
    }
    if (onFrame) onFrame(S); S.ev.length = 0;
    if (!isFinite(S.p.x) || !isFinite(S.p.y) || !isFinite(S.p.vx)) throw new Error('NaN at ' + S.t);
  }
  R.dull = Math.max(R.dull, S.t - last);
  R.len = S.t; R.score = Math.round(S.score); R.dist = Math.round((S.maxX - S.startX) / 20); R.swaps = S.swaps; R.air = S.airSwaps; R.bestChain = S.bestChain; R.top = Math.round(S.topSp * .18); R.smashes = S.smashes;
  if (S.over) R.by = S.why;
  return R;
}
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
module.exports = { G, run, BOTS, block, html };
if (require.main !== module) return;

function bootPage(Wp, Hp, lib) {   // the whole page with a stand-in DOM; returns its test handle
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const cv = lib ? lib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop }; cv.addEventListener = () => {};
  const els = { '#cv': cv }, handlers = {}, el = id => ({ id, hidden: false, style: {}, textContent: '', addEventListener(k, f) { handlers[id + ':' + k] = f; }, focus() {} });
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ paddingTop: '0px', paddingLeft: '0px' }), addEventListener(k, f) { handlers['win:' + k] = f; }, screen: {}, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} } });
  global.document = { querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false };
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  (0, eval)('(function () {\n' + block('sim') + block('draw') + block('ui') + '\n})()');
  return { T: window.__LAB, els, handlers, cv };
}
function badNum(S) { const p = S.p; return [p.x, p.y, p.vx, p.vy, S.score].some(v => !isFinite(v)); }
if (args[0] === 'smoke') {
  let lib = null; try { lib = require('@napi-rs/canvas'); } catch (_) {}
  for (const [Wp, Hp] of [[390, 844], [844, 390], [1280, 720], [1000, 300]]) {
    const { T, els, handlers, cv } = bootPage(Wp, Hp, lib), r = rng(Wp + Hp);
    if (!els['#over'].hidden || els['#title'].hidden) throw new Error('title card not showing');
    for (let i = 0; i < 600; i++) T.tick(T.STEP); T.render();   // the title's demo run
    if (lib && args[1]) { fs.mkdirSync(args[1], { recursive: true }); fs.writeFileSync(path.join(args[1], `speed-smoke-title-${Wp}x${Hp}.png`), cv.toBuffer('image/png')); }
    handlers['#playBtn:click'](); if (T.G.mode !== 'play') throw new Error('play did not start');
    let runs = 0, steps = 0, taps = 0, landed = 0, wait = 0;
    while (runs < 3 && steps++ < 120 * 400) {
      if (T.G.mode === 'over') { if (els['#over'].hidden) throw new Error('over card hidden'); runs++; handlers['#againBtn:click'](); if (T.G.mode !== 'play') throw new Error('run it back failed'); continue; }
      if (steps === 300) { handlers['#pauseBtn:click'](); if (els['#pause'].hidden) throw new Error('pause card hidden'); const t0 = T.S.t; T.tick(T.STEP); if (T.S.t !== t0) throw new Error('ran while paused'); handlers['#resumeBtn:click'](); if (!els['#pause'].hidden) throw new Error('pause card stuck'); }
      if (steps === 500) { global.innerWidth = Hp; global.innerHeight = Wp; handlers['win:resize'](); }
      if (steps === 800) { global.innerWidth = Math.round(Wp * .7); global.innerHeight = Math.round(Hp * .5); handlers['win:resize'](); }
      if (steps === 1100) { global.innerWidth = Wp; global.innerHeight = Hp; handlers['win:resize'](); }
      if ((wait -= 1) <= 0 && T.S.cd <= 0) {   // tap where the page draws a body, through the page's own pointer path
        wait = 30 + (r() * 60 | 0); const l = G.reachable(T.S);
        if (l.length) { const b = l[(r() * l.length) | 0], V = T.V, C = T.C, sx = (V.cw / 2 + (b.x - C.x) * C.sc) / 2, sy = (V.ch / 2 + (b.y - C.y) * C.sc) / 2, before = T.S.swaps, bid = b.id;
          handlers['#stage:pointerdown']({ clientX: sx + (r() - .5) * 20, clientY: sy + (r() - .5) * 20, preventDefault() {} }); taps++; T.tick(T.STEP);
          if (T.S.swaps > before) { landed++; } } }
      T.tick(T.STEP); if (badNum(T.S)) throw new Error('NaN at ' + T.S.t);
      if (steps % 40 === 0) T.render();
    }
    if (runs < 3) throw new Error('runs did not end'); handlers['#menuBtn:click'](); if (els['#title'].hidden) throw new Error('menu did not return to title');
    for (let i = 0; i < 200; i++) T.tick(T.STEP); T.render();
    console.log(`smoke ${Wp}x${Hp}: ok, 3 runs, ${landed}/${taps} taps landed a jump, ${steps} steps`);
  }
  process.exit(0);
}
if (args[0] === 'frames') {
  const { createCanvas } = require('@napi-rs/canvas'), out = args[1] || '.'; fs.mkdirSync(out, { recursive: true });
  const D = new Function(SIM + block('draw') + '\nreturn { makeFx, fxFeed, fxStep, draw, makeView, makeCam, camStep };')();
  const seed = +opt('seed', 3);
  for (const [name, cw, ch] of [['port', 390, 844], ['land', 844, 390], ['wide', 1000, 300]]) {
    const cv = createCanvas(cw * 2, ch * 2), ctx = cv.getContext('2d'), fx = D.makeFx(), V = D.makeView(cw * 2, ch * 2, 2, 0), C = D.makeCam(); V.hud = true; let next = 1.5, n = 0, lastSwap = -9;
    const save = (S, tag) => { D.draw(ctx, S, V, C, fx, S.t); const f = path.join(out, `speed-${name}-${String(n++).padStart(2, '0')}-${tag}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); console.log(f); };
    run(opt('bot', 'expert'), seed, +opt('cap', 60), null, S => { D.fxFeed(fx, S.ev, S); D.camStep(C, S, V, DT); D.fxStep(fx, DT, S, C, V);
      for (const e of S.ev) { if (e.k === 'swap' && S.t - lastSwap > 6 && S.t > 2) { lastSwap = S.t; S._snap = S.t + .1; } if (e.k === 'die') S._snapD = S.t + .3; }
      if (S._snap && S.t >= S._snap) { S._snap = 0; save(S, 'jump' + Math.round(S.t)); }
      if (S.t >= next) { save(S, 't' + Math.round(S.t)); next += next < 6 ? 3 : 12; } });
  }
  process.exit(0);
}
{
  const seeds = +opt('seeds', 30), cap = +opt('cap', 300), bots = opt('bots', 'idle,masher,novice,decent,expert').split(',');
  console.log(`seeds ${seeds}, cap ${cap}s`);
  for (const b of bots) {
    const st = { dec: 0, mixed: 0 }, rs = []; const t0 = Date.now();
    for (let s = 1; s <= seeds; s++) rs.push(run(b, s * 101 + 7, cap, st));
    const L = rs.map(r => r.len), by = {}; for (const r of rs) by[r.by] = (by[r.by] || 0) + 1;
    const tot = rs.reduce((a, r) => a + r.len, 0), sum = k => rs.reduce((a, r) => a + r[k], 0), kinds = [0, 0, 0, 0, 0]; for (const r of rs) r.kinds.forEach((v, i) => kinds[i] += v);
    console.log(`${b.padEnd(7)} len p10/med/p90 ${q(L, .1).toFixed(0)}/${q(L, .5).toFixed(0)}/${q(L, .9).toFixed(0)}s  score med ${q(rs.map(r => r.score), .5)} p90 ${q(rs.map(r => r.score), .9)}  dist med ${q(rs.map(r => r.dist), .5)}m  jumps/min ${(sum('swaps') / tot * 60).toFixed(1)} (air ${(sum('air') / Math.max(1, sum('swaps')) * 100).toFixed(0)}%)  combo med ${q(rs.map(r => r.bestChain), .5)} max ${Math.max(...rs.map(r => r.bestChain))}  top km/h med ${q(rs.map(r => r.top), .5)}  dull max ${Math.max(...rs.map(r => r.dull)).toFixed(1)}s  slow ${(sum('slowSec') / tot * 100).toFixed(0)}%`);
    console.log(`        ended by ${JSON.stringify(by)}  bodies used ${G.KNAME.map((n, i) => n + ' ' + kinds[i]).join(', ')}  bounces/min ${(sum('bounces') / tot * 60).toFixed(1)}  smashes ${sum('smashes')}` + (st.dec ? `  choices ${st.dec}, life-or-death ${(st.mixed / st.dec * 100).toFixed(0)}%` : '') + `  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
}
