// Bot players for the Keep the Speed lab prototype (lab-speed/index.html). No browser needed.
//   node tools/lab-speed-bots.js [--seeds 30] [--cap 600] [--bots idle,masher,beginner,decent,skilled]
//       runs the page's own game block (<script id="sim">) with players of different skill over many seeds and
//       prints how the runs went: how long they lasted, how far they got, jumps a minute, how much of the time they
//       were in a chain, longest chain, their lead on the avalanche, the longest dull gap, and which bodies they used.
//   node tools/lab-speed-bots.js smoke [outdir]
//       boots the whole page with a stand-in DOM at 390x844, 844x390, 1280x720 and 1000x300, plays runs through the
//       page's own tap path, pause, game over and tap-to-restart, resizes mid-run, and fails on any exception or NaN.
//   node tools/lab-speed-bots.js frames <outdir> [--bot skilled] [--seed 3] [--cap 60]
//       plays one run and saves PNG frames (needs @napi-rs/canvas on NODE_PATH) drawn by the page's own
//       <script id="draw"> block, at 390x844, 844x390 and 1000x300.
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'lab-speed', 'index.html'), 'utf8');
const block = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('no block ' + id); return m[1]; };
const SIM = block('sim');
const G = new Function(SIM + '\nreturn { TUNE, makeSim, step, swap, doSwap, reachable, reachOf, speedOf, gyAt, autoPick, lead, ROCK, BALL, BIRD };')();
const NAMES = ['rock', 'ball', 'bird'];
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 120;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// a copy of the game to look ahead in: the course arrays are shared (only the real game grows them)
function clone(S) { const c = Object.assign({}, S); c.p = Object.assign({}, S.p); c.bodies = S.bodies.map(b => Object.assign({}, b)); c.ev = []; c.q = null; c.forced = []; c.noGen = true; return c; }
function rollout(S, id, secs, then) {   // jump into body id (or nobody), then play on with the autopilot or nothing
  const c = clone(S); if (id) G.doSwap(c, c.bodies.find(o => o.id === id));
  const n = Math.round(secs * 60); let w = 0;
  for (let i = 0; i < n && !c.over; i++) { if (then && (w -= 1 / 60) <= 0 && c.cd <= 0) { w = .2; const b = G.autoPick(c); if (b) G.doSwap(c, b); } G.step(c, 1 / 60); }
  return c;
}
function value(c, S) {   // how good a future looks: far ahead of the avalanche, fast, high, still chaining
  if (c.over) return -1e6 + c.t * 1000;
  const p = c.p, h = Math.max(0, G.gyAt(c, p.x) - p.y), e = Math.sqrt(p.vx * p.vx + 2 * G.TUNE.g * Math.min(h, 1200));
  return G.lead(c) + Math.min(e, 3200) * .8 + Math.min(c.chain, 8) * 30 + (G.reachable(c).length ? 150 : 0);
}
const BOTS = {
  idle: () => () => null,
  masher: (r) => { let w = .3; return (S) => { if ((w -= DT) > 0) return null; w = .2 + r() * .3; return [S.p.x - 200 + r() * 800, S.p.y - 400 + r() * 600, 200]; }; },   // taps near itself about three times a second
  beginner: (r) => { let w = 1 + r(), pend = null, pw = 0, gt = 0; return (S) => {   // taps when it notices it's stuck on the ground, and now and then in the air, late, at whatever it can reach
    if (pend) { if ((pw -= DT) > 0) return null; const p = pend; pend = null; const b = S.bodies.find(o => o.id === p); return b ? [b.x + (r() - .5) * 120, b.y + (r() - .5) * 120, 200] : null; }
    gt = S.p.gnd ? gt + DT : 0; w -= DT;
    if (!(gt > .5 && S.cd <= 0) && w > 0) return null;
    w = 1.2 + r() * 2.5; gt = 0; const l = G.reachable(S).filter(b => b.x > S.p.x - 100); if (!l.length) return null;
    pend = l[(r() * l.length) | 0].id; pw = .35 + r() * .35; return null; }; },
  decent: (r) => { let w = 0, pend = null; return (S) => {   // the page's own autopilot, a reaction time late
    if (pend) { if ((w -= DT) > 0) return null; const b = S.bodies.find(o => o.id === pend); pend = null; return b ? [b.x, b.y, 60] : null; }
    if (S.cd > 0) return null; const b = G.autoPick(S); if (!b) return null; pend = b.id; w = .14 + r() * .1; return null; }; },
  skilled: (r, st) => { let w = 0; return (S) => {   // looks ahead: tries each body it can reach and keeps the best future
    if ((w -= DT) > 0 || S.cd > 0) return null; w = .1;
    const l = G.reachable(S); if (!l.length) return null;
    const stay = value(rollout(S, 0, 2, false), S); let best = null, bs = -1e9;
    for (const b of l) { const v = value(rollout(S, b.id, 2, true), S); if (v > bs) { bs = v; best = b; } }
    if (st) st.dec++;
    if (!best || bs <= stay + 20) return null; return [best.x, best.y, 40]; }; },
};
function run(bot, seed, cap, stats, onFrame) {
  const S = G.makeSim(seed), act = BOTS[bot](rng(seed * 7919 + 13), stats);
  const R = { len: 0, dist: 0, jumps: 0, air: 0, bestChain: 0, chainT: 0, bestLead: 0, minLead: 0, top: 0, dull: 0, kinds: [0, 0, 0], bounces: 0, capped: false };
  let last = 0;
  while (!S.over && S.t < cap) {
    const a = act(S); if (a) G.swap(S, a[0], a[1], a[2]);
    G.step(S, DT);
    if (S.chain > 0) R.chainT += DT;
    for (const e of S.ev) { if (e.k === 'swap') R.kinds[e.kind]++; if (e.k === 'bounce') R.bounces++;
      if (e.k === 'swap' || e.k === 'bounce' || e.k === 'thud' || e.k === 'land') { R.dull = Math.max(R.dull, S.t - last); last = S.t; } }
    if (onFrame) onFrame(S); S.ev.length = 0;
    if (!isFinite(S.p.x) || !isFinite(S.p.y) || !isFinite(S.p.vx) || !isFinite(S.wx)) throw new Error('NaN at ' + S.t);
  }
  R.dull = Math.max(R.dull, S.t - last); R.capped = !S.over;
  R.good = S.goodJumps; R.airJ = S.airJumps; R.len = S.t; R.dist = Math.round((S.maxX - S.startX) / 20); R.jumps = S.jumps; R.air = S.airJumps; R.bestChain = S.bestChain; R.bestLead = Math.round(S.bestLead / 20); R.minLead = Math.round(S.minLead / 20); R.top = S.topSp;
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
function badNum(S) { const p = S.p; return [p.x, p.y, p.vx, p.vy, S.wx].some(v => !isFinite(v)); }
if (args[0] === 'smoke') {
  let lib = null; try { lib = require('@napi-rs/canvas'); } catch (_) {}
  for (const [Wp, Hp] of [[390, 844], [844, 390], [1280, 720], [1000, 300]]) {
    const { T, els, handlers, cv } = bootPage(Wp, Hp, lib), r = rng(Wp + Hp);
    if (!els['#over'].hidden || els['#title'].hidden) throw new Error('title card not showing');
    for (let i = 0; i < 600; i++) T.tick(T.STEP); T.render();   // the title's demo run
    if (lib && args[1]) { fs.mkdirSync(args[1], { recursive: true }); fs.writeFileSync(path.join(args[1], `speed-smoke-title-${Wp}x${Hp}.png`), cv.toBuffer('image/png')); }
    handlers['#playBtn:click'](); if (T.G.mode !== 'play') throw new Error('play did not start');
    let runs = 0, steps = 0, taps = 0, landed = 0, wait = 0, viaTap = 0;
    while (runs < 3 && steps++ < 120 * 900) {
      if (T.G.mode === 'over') { if (els['#over'].hidden) throw new Error('over card hidden'); runs++;
        if (runs === 1) { handlers['#over:pointerdown']({ target: {}, preventDefault() {}, stopPropagation() {} }); if (T.G.mode !== 'over') throw new Error('restarted before the guard time'); for (let i = 0; i < 80; i++) T.tick(T.STEP); handlers['#over:pointerdown']({ target: {}, preventDefault() {}, stopPropagation() {} }); viaTap++; }
        else handlers['#againBtn:click']();
        if (T.G.mode !== 'play') throw new Error('restart failed'); continue; }
      if (steps === 300) { handlers['#pauseBtn:click'](); if (els['#pause'].hidden) throw new Error('pause card hidden'); const t0 = T.S.t; T.tick(T.STEP); if (T.S.t !== t0) throw new Error('ran while paused'); handlers['#resumeBtn:click'](); if (!els['#pause'].hidden) throw new Error('pause card stuck'); }
      if (steps === 500) { global.innerWidth = Hp; global.innerHeight = Wp; handlers['win:resize'](); }
      if (steps === 800) { global.innerWidth = Math.round(Wp * .7); global.innerHeight = Math.round(Hp * .5); handlers['win:resize'](); }
      if (steps === 1100) { global.innerWidth = Wp; global.innerHeight = Hp; handlers['win:resize'](); }
      if ((wait -= 1) <= 0 && T.S.cd <= 0 && T.G.hit <= 0) {   // tap near a body the page draws, through the page's own pointer path
        wait = 60 + (r() * 140 | 0); const l = G.reachable(T.S);
        if (l.length) { const b = l[(r() * l.length) | 0], V = T.V, C = T.C, sx = (V.cw / 2 + (b.x - C.x) * C.sc) / 2, sy = (V.ch / 2 + (b.y - C.y) * C.sc) / 2, before = T.S.jumps;
          handlers['#stage:pointerdown']({ clientX: sx + (r() - .5) * 60, clientY: sy + (r() - .5) * 60, preventDefault() {} }); taps++; for (let i = 0; i < 12; i++) T.tick(T.STEP);
          if (T.S.jumps > before) landed++; } }
      T.tick(T.STEP); if (badNum(T.S)) throw new Error('NaN at ' + T.S.t);
      if (steps % 40 === 0) T.render();
    }
    if (runs < 3) throw new Error('runs did not end'); handlers['#menuBtn:click'](); if (els['#title'].hidden) throw new Error('menu did not return to title');
    for (let i = 0; i < 200; i++) T.tick(T.STEP); T.render();
    console.log(`smoke ${Wp}x${Hp}: ok, 3 runs (${viaTap} restarted by a tap on the card), ${landed}/${taps} taps landed a jump, ${steps} steps`);
  }
  process.exit(0);
}
if (args[0] === 'frames') {
  const { createCanvas } = require('@napi-rs/canvas'), out = args[1] || '.'; fs.mkdirSync(out, { recursive: true });
  const D = new Function(SIM + block('draw') + '\nreturn { makeFx, fxFeed, fxStep, draw, makeView, makeCam, camStep };')();
  const seed = +opt('seed', 3);
  for (const [name, cw, ch] of [['port', 390, 844], ['land', 844, 390], ['wide', 1000, 300]]) {
    const cv = createCanvas(cw * 2, ch * 2), ctx = cv.getContext('2d'), fx = D.makeFx(), V = D.makeView(cw * 2, ch * 2, 2, 0), C = D.makeCam(); V.hud = true; V.best = +opt('best', 900) * 20; let next = 2, n = 0, lastSwap = -9;
    const save = (S, tag) => { D.draw(ctx, S, V, C, fx, S.t); const f = path.join(out, `speed-${name}-${String(n++).padStart(2, '0')}-${tag}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); console.log(f); };
    run(opt('bot', 'skilled'), seed, +opt('cap', 60), null, S => { D.fxFeed(fx, S.ev, S); D.camStep(C, S, V, DT); D.fxStep(fx, DT, S, C, V);
      for (const e of S.ev) { if (e.k === 'swap' && S.t - lastSwap > 7 && S.t > 2) { lastSwap = S.t; S._snap = S.t + .06; } if (e.k === 'die') save(S, 'caught'); }
      if (S._snap && S.t >= S._snap) { S._snap = 0; save(S, 'jump' + Math.round(S.t)); }
      if (S.t >= next) { save(S, 't' + Math.round(S.t)); next += next < 8 ? 3 : 12; } });
  }
  process.exit(0);
}
{
  const seeds = +opt('seeds', 30), cap = +opt('cap', 600), bots = opt('bots', 'idle,masher,beginner,decent,skilled').split(',');
  console.log(`seeds ${seeds}, cap ${cap}s`);
  for (const b of bots) {
    const st = { dec: 0 }, rs = []; const t0 = Date.now();
    for (let s = 1; s <= seeds; s++) rs.push(run(b, s * 101 + 7, cap, st));
    const L = rs.map(r => r.len), D = rs.map(r => r.dist), tot = rs.reduce((a, r) => a + r.len, 0), sum = k => rs.reduce((a, r) => a + r[k], 0), kinds = [0, 0, 0]; for (const r of rs) r.kinds.forEach((v, i) => kinds[i] += v);
    console.log(`${b.padEnd(8)} len p10/med/p90 ${q(L, .1).toFixed(0)}/${q(L, .5).toFixed(0)}/${q(L, .9).toFixed(0)}s  dist p10/med/p90 ${q(D, .1)}/${q(D, .5)}/${q(D, .9)}m  jumps/min ${(sum('jumps') / tot * 60).toFixed(1)}  in a chain ${(sum('chainT') / tot * 100).toFixed(0)}%  chain med ${q(rs.map(r => r.bestChain), .5)} max ${Math.max(...rs.map(r => r.bestChain))}  well timed ${(sum('good') / Math.max(1, sum('jumps')) * 100).toFixed(0)}% of jumps (${(sum('good') / Math.max(1, sum('airJ')) * 100).toFixed(0)}% of air jumps)  lead med ${q(rs.map(r => r.bestLead), .5)}m  dull max ${Math.max(...rs.map(r => r.dull)).toFixed(1)}s  capped ${rs.filter(r => r.capped).length}`);
    console.log(`         top speed med ${q(rs.map(r => r.top), .5).toFixed(0)} u/s  bodies ${NAMES.map((n, i) => n + ' ' + kinds[i]).join(', ')}  bounces/min ${(sum('bounces') / tot * 60).toFixed(1)}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
}
