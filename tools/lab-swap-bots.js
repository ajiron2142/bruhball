// Bot players for the Swap lab prototype (lab-swap/index.html). No browser needed.
//   node tools/lab-swap-bots.js [--seeds 30] [--cap 300] [--bots idle,masher,novice,decent,expert] [--aspect 2.16]
//       runs the page's own game block (<script id="sim">) with players of different skill over many seeds and
//       prints how the runs went: length, score, kills, swaps a minute, biggest pile-up, what killed them,
//       the longest quiet gap, and how often the choice of who to swap with decided life or death.
//   node tools/lab-swap-bots.js smoke [outdir]
//       boots the whole page with a stand-in DOM (844x390, then 390x844), plays three runs through the page's own
//       tap path, pause and cards, turns the screen mid-run, and fails on any exception. Saves the title frame.
//   node tools/lab-swap-bots.js frames <outdir>
//       plays one expert run and saves PNG frames (needs @napi-rs/canvas on NODE_PATH) drawn by the page's own
//       <script id="draw"> block, at 844x390 and 390x844.
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'lab-swap', 'index.html'), 'utf8');
const block = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('no block ' + id); return m[1]; };
const G = new Function(block('sim') + '\nreturn { TUNE, makeSim, step, swap, pickTarget, inField, doSwap };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 60;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const clone = S => { const c = JSON.parse(JSON.stringify(S)); c.ev = []; return c; };
const field = S => S.en.filter(e => e.alive && G.inField(S, e));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function threat(S) {   // seconds until something reaches you, roughly
  let best = 9; const p = S.p;
  for (const e of S.en) { if (!e.alive || e.stun > 0) continue; const d = dist(e, p) - e.r - p.r;
    const sp = e.type === 1 ? 480 : e.type === 0 ? 140 : 60; let tt = d / sp; if (e.type === 1 && e.st !== 2) tt += Math.max(0, e.stT) + (e.st === 1 ? .7 : 0);
    if (e.type === 1 && e.st === 2) { const ux = Math.cos(e.a), uy = Math.sin(e.a), rx = p.x - e.x, ry = p.y - e.y, al = rx * ux + ry * uy, perp = Math.abs(rx * uy - ry * ux); if (al < 0 || perp > 45) continue; }
    if (e.fuse > 0 && dist(e, p) < G.TUNE.blastR) tt = Math.min(tt, e.fuse);
    if (tt < best) best = tt; }
  return best;
}
function rollout(S, e, secs) {   // what happens if I swap with e (or with nobody) and then do nothing
  const c = clone(S), s0 = c.score; if (e) { const t = c.en.find(o => o.id === e.id); G.doSwap(c, t); }
  const n = Math.round(secs * 30); let i = 0; for (; i < n && !c.over; i++) G.step(c, 1 / 30);
  return { dead: c.over, at: i / 30, pts: c.score - s0, safe: c.over ? 0 : threat(c) };
}
const BOTS = {
  idle: () => () => null,
  masher: (r) => { let w = .3; return (S) => { if ((w -= DT) > 0) return null; w = .25 + r() * .3; return [r() * S.W, r() * S.H]; }; },
  novice: (r) => { let w = -1; return (S) => {   // sees something close, and a moment later taps any chaser, a bit off
    if (w < 0) { if (threat(S) < .9) w = .22 + r() * .35; return null; }
    if ((w -= DT) > 0) return null; w = -1; const f = field(S); if (!f.length) return null; const e = f[(r() * f.length) | 0]; return [e.x + (r() - .5) * 120, e.y + (r() - .5) * 120]; }; },
  decent: (r) => { let w = -1; return (S) => {   // waits until it has to, then goes to the loneliest far chaser
    if (w < 0) { if (threat(S) < .6) w = .1 + r() * .08; return null; }
    if ((w -= DT) > 0) return null; w = -1; const f = field(S); if (!f.length) return null; let best = null, bs = -1e9;
    for (const e of f) { let near = 1e9; for (const o of S.en) if (o !== e && o.alive) near = Math.min(near, dist(o, e)); const s = Math.min(near, 260) * 2 + Math.min(dist(e, S.p), 500) * .6 - (e.fuse > 0 ? 300 : 0); if (s > bs) { bs = s; best = e; } }
    return [best.x + (r() - .5) * 20, best.y + (r() - .5) * 20]; }; },
  expert: (r, stats) => { let w = 0; return (S) => {   // looks ahead: tries each swap, keeps the one that lives and piles up the most
    if ((w -= DT) > 0 || S.p.cd > 0) return null; w = .15; const f = field(S); if (!f.length) return null;
    const stay = rollout(S, null, 1.3); const th = threat(S);
    if (!stay.dead && th > .5) return null;
    let cands = f; if (cands.length > 9) { cands = [...f].sort((a, b) => dist(b, S.p) - dist(a, S.p)); cands = cands.slice(0, 5).concat(cands.slice(-2), [cands[5 + ((r() * (cands.length - 7)) | 0)]]); }
    let best = null, bs = -1e9, lives = 0, dies = 0;
    for (const e of cands) { const o = rollout(S, e, 1.3); if (o.dead) dies++; else lives++; const s = (o.dead ? -1e5 + o.at * 100 : 0) + o.pts + Math.min(o.safe, 2) * 40; if (s > bs) { bs = s; best = e; } }
    if (stats) { stats.dec++; if (lives && dies) stats.mixed++; if (!lives) stats.doomed++; }
    const sStay = (stay.dead ? -1e5 + stay.at * 100 : 0) + stay.pts + Math.min(stay.safe, 2) * 40;
    if (sStay >= bs) return null; return [best.x, best.y]; }; },
};
function run(bot, seed, aspect, cap, stats, onFrame) {
  const S = G.makeSim(seed, aspect), act = BOTS[bot](rng(seed * 7919 + 13), stats);
  const R = { len: 0, score: 0, kills: 0, swaps: 0, bestChain: 0, by: 'cap', why: {}, quiet: 0, empty: 0, big: 0, seen: 0 };
  let lastEv = 0;
  while (!S.over && S.t < cap) {
    const a = act(S); if (a) G.swap(S, a[0], a[1]);
    G.step(S, DT);
    if (!field(S).length) R.empty += DT;
    for (const e of S.ev) { if (e.k === 'kill') { R.why[e.why] = (R.why[e.why] || 0) + 1; if (e.chain === 5) R.big++; } if (e.k === 'kill' || e.k === 'swap' || e.k === 'dash' || e.k === 'blast') { R.quiet = Math.max(R.quiet, S.t - lastEv); lastEv = S.t; } }
    if (onFrame) onFrame(S); S.ev.length = 0;
    if (!isFinite(S.p.x) || S.en.some(e => !isFinite(e.x))) throw new Error('NaN at ' + S.t);
  }
  R.len = S.t; R.score = S.score; R.kills = S.kills; R.swaps = S.swaps; R.bestChain = S.bestChain; R.seen = S.seen.filter(Boolean).length; if (S.over) R.by = String(S.killer.by);
  return R;
}
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
if (args[0] === 'smoke') {
  let lib = null; try { lib = require('@napi-rs/canvas'); } catch (_) {}
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  for (const [Wp, Hp] of [[844, 390], [390, 844]]) {
    const cv = lib ? lib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop }; cv.addEventListener = () => {};
    const els = { '#cv': cv }, handlers = {}, el = id => ({ id, hidden: false, style: {}, textContent: '', addEventListener(k, f) { handlers[id + ':' + k] = f; }, focus() {} });
    Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ paddingTop: '0px' }), addEventListener(k, f) { handlers['win:' + k] = f; }, screen: {}, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} } });
    global.document = { querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false };
    Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
    (0, eval)('(function () {\n' + block('sim') + block('draw') + block('ui') + '\n})()');
    const T = window.__LAB, r = rng(Wp); let runs = 0, steps = 0, swaps = 0;
    if (!els['#over'].hidden || els['#title'].hidden) throw new Error('title card not showing');
    for (let i = 0; i < 300; i++) T.tick(T.STEP); T.render();
    if (lib && args[1]) { fs.mkdirSync(args[1], { recursive: true }); fs.writeFileSync(path.join(args[1], `swap-title-${Wp}.png`), cv.toBuffer('image/png')); }
    handlers['#playBtn:click']();
    while (runs < 3 && steps++ < 60 * 400) {
      if (T.G.mode === 'over') { if (els['#over'].hidden) throw new Error('over card hidden'); runs++; handlers['#againBtn:click'](); continue; }
      if (steps === 200) { handlers['#pauseBtn:click'](); if (els['#pause'].hidden) throw new Error('pause card hidden'); const t0 = T.S.t; T.tick(T.STEP); if (T.S.t !== t0) throw new Error('ran while paused'); handlers['#resumeBtn:click'](); }
      if (steps === 260) { global.innerWidth = Hp; global.innerHeight = Wp; handlers['win:resize'](); if (!T.V.rot) throw new Error('field not turned'); }
      if (steps === 330) { global.innerWidth = Wp; global.innerHeight = Hp; handlers['win:resize'](); }
      if (steps % 40 === 0) { const f = field(T.S); if (f.length) { const e = f[(r() * f.length) | 0]; const V = T.V, S2 = T.S, dx = (e.x - S2.W / 2) * V.sc, dy = (e.y - S2.H / 2) * V.sc; const sx = V.rot ? V.cw / 2 + dy : V.cw / 2 + dx, sy = V.rot ? V.ch / 2 - dx : V.ch / 2 + dy; const before = S2.swaps, ex = e.x, ey = e.y;
        handlers['#stage:pointerdown']({ clientX: sx / 2, clientY: sy / 2, preventDefault() {} }); T.tick(T.STEP); if (T.S.swaps > before) { swaps++; if (Math.hypot(T.S.p.x - ex, T.S.p.y - ey) > 30) throw new Error('tap went to the wrong chaser'); } } }
      T.tick(T.STEP); if (steps % 30 === 0) T.render();
    }
    if (runs < 3) throw new Error('runs did not end'); handlers['#menuBtn:click'](); if (els['#title'].hidden) throw new Error('menu did not return to title');
    console.log(`smoke ${Wp}x${Hp}: ok, 3 runs, ${swaps} taps landed, ${steps} steps`);
  }
  process.exit(0);
}
if (args[0] === 'frames') {
  const { createCanvas } = require('@napi-rs/canvas'), out = args[1] || '.'; fs.mkdirSync(out, { recursive: true });
  const D = new Function(block('sim') + block('draw') + '\nreturn { makeFx, fxFeed, fxStep, draw, makeView };')();
  for (const [name, cw, ch] of [['land', 844, 390], ['port', 390, 844]]) {
    const cv = createCanvas(cw * 2, ch * 2), ctx = cv.getContext('2d'), fx = D.makeFx(); let shots = 0, next = 6, bigAt = -9;
    const save = (S, tag) => { D.draw(ctx, S, D.makeView(S, cw * 2, ch * 2, 2, 0), fx, S.t); const f = path.join(out, `swap-${name}-${tag}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); console.log(f); };
    run('expert', 5, cw / ch, 150, null, S => { D.fxFeed(fx, S.ev, S); D.fxStep(fx, DT);
      for (const e of S.ev) { if (e.k === 'kill' && e.chain === 4 && S.t - bigAt > 12) { bigAt = S.t; save(S, 'pile' + Math.round(S.t)); } if (e.k === 'swap' && shots < 2 && S.t > 4) { shots++; save(S, 'swap' + shots); } if (e.k === 'die') save(S, 'dead'); }
      if (S.t >= next) { save(S, 't' + next); next = next < 12 ? 12 : next < 30 ? 30 : next < 60 ? 60 : next + 45; } });
  }
  process.exit(0);
}
const seeds = +opt('seeds', 30), cap = +opt('cap', 300), aspect = +opt('aspect', 2.16), bots = opt('bots', 'idle,masher,novice,decent,expert').split(',');
console.log(`seeds ${seeds}, cap ${cap}s, aspect ${aspect}`);
for (const b of bots) {
  const st = { dec: 0, mixed: 0, doomed: 0 }, rs = []; const t0 = Date.now();
  for (let s = 1; s <= seeds; s++) rs.push(run(b, s * 101 + 7, aspect, cap, st));
  const L = rs.map(r => r.len), by = {}, why = {}; for (const r of rs) { by[r.by] = (by[r.by] || 0) + 1; for (const k in r.why) why[k] = (why[k] || 0) + r.why[k]; }
  const tot = rs.reduce((a, r) => a + r.len, 0), sum = k => rs.reduce((a, r) => a + r[k], 0);
  console.log(`${b.padEnd(7)} len p10/med/p90 ${q(L, .1).toFixed(0)}/${q(L, .5).toFixed(0)}/${q(L, .9).toFixed(0)}s  score med ${q(rs.map(r => r.score), .5)} p90 ${q(rs.map(r => r.score), .9)}  kills/min ${(sum('kills') / tot * 60).toFixed(1)}  swaps/min ${(sum('swaps') / tot * 60).toFixed(1)}  bestChain med ${q(rs.map(r => r.bestChain), .5)} max ${Math.max(...rs.map(r => r.bestChain))}  5+piles/min ${(sum('big') / tot * 60).toFixed(2)}  quiet max ${Math.max(...rs.map(r => r.quiet)).toFixed(1)}s  empty ${(sum('empty') / tot * 100).toFixed(1)}%  kinds med ${q(rs.map(r => r.seen), .5)}`);
  console.log(`        died by ${JSON.stringify(by)}  kills by ${JSON.stringify(why)}` + (st.dec ? `  choices: ${st.dec}, life-or-death ${(st.mixed / st.dec * 100).toFixed(0)}%, no way out ${(st.doomed / st.dec * 100).toFixed(1)}%` : '') + `  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
