// Headless bot players for lab-bolt (the linking game). No browser needed.
//   NODE_PATH=<node_modules with @napi-rs/canvas> node tools/lab-bolt-bots.js [--seeds 40] [--out dir] [--only name]
// Plays whole storms with players of different skill and prints how a run unfolds for each:
// score, chain lengths, where the bolt landed (end of the chain or not), taps a minute, what each freeze did
// (grew a chain / branched / strayed), dead time (seconds with no firefly to tap), stars left unpaid, exceptions.
// With a canvas library it also saves a few PNG frames (844 x 390 at 2x).
//   novice   taps fireflies at random, slowly and sloppily: no plan
//   casual   taps fireflies that are showing a green thread, slowly and sloppily, with no idea about the tallest
//   masher   taps any firefly near any star as fast as it can
//   climber  knows stars link and the bolt takes the tallest: stacks each new star above the last one. Banks every bolt
//   tail     grows the chain at its low end so the top stays an end, quick and tidy. Banks every bolt
//   rod3     the same, plus a lone star frozen above everything to take the bolt; banks on bolts 3, 6 and 9
//   rodAll   the same, holding one chain for the whole storm and banking only on the last bolt
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let canvasLib = null; try { canvasLib = require('@napi-rs/canvas'); } catch (_) {}

function boot(Wp = 844, Hp = 390) {
  const html = fs.readFileSync(path.join(ROOT, 'lab-bolt', 'index.html'), 'utf8');
  const inl = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), js = inl[inl.length - 1];
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const cv = canvasLib ? canvasLib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop };
  cv.style = {}; cv.addEventListener = () => {};
  const el = id => ({ id, hidden: false, style: {}, textContent: '', addEventListener() {}, setPointerCapture() {}, focus() {} });
  const els = { '#cv': cv };
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, matchMedia: () => ({ matches: false }), addEventListener() {}, screen: {}, requestAnimationFrame() {} });
  global.document = { createElement: () => el('x'), querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false };
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  Object.defineProperty(global, 'performance', { value: { now: () => 0 }, configurable: true });
  (0, eval)('(function () {\n' + js + '\n})()');
  const T = window.__LAB; T.cv = cv; return T;
}
const T = boot(), C = T.C, F = T.STEP;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// a player: think(ctx) returns a firefly to tap or null. The tap lands `delay` frames later, `aim` px off, and no faster than `gap` seconds apart
const SKILL = {
  novice:  { delay: [14, 40], aim: 22, gap: [.45, 1.1], plan: 'random' },
  casual:  { delay: [12, 30], aim: 16, gap: [.35, .8],  plan: 'green' },
  masher:  { delay: [4, 10],  aim: 14, gap: [.1, .18],  plan: 'near' },
  climber: { delay: [8, 18],  aim: 10, gap: [.22, .4],  plan: 'climb' },
  tail:    { delay: [3, 7],   aim: 5,  gap: [.14, .22], plan: 'tail', bank: () => true },
  rod3:    { delay: [3, 7],   aim: 5,  gap: [.14, .22], plan: 'tail', bank: n => n % 3 === 0 },
  rodAll:  { delay: [3, 7],   aim: 5,  gap: [.14, .22], plan: 'tail', bank: n => n === C.BOLTS },
};

function run(name, seed, shots) {
  const sk = SKILL[name]; let rs = seed * 7919 + 13; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const between = r => r[0] + rnd() * (r[1] - r[0]);
  T.seed(seed); T.startGame();
  const G = T.G; let pending = null, cool = 0, chain = [], rod = null, k = 0, choices = 0, frames = [];
  const R = { rods: 0 };
  while (G.mode !== 'over' && k < 120 * 200) {
    const Z = T.Z, stars = T.stars, flies = T.flies.filter(T.canFreeze);
    if (pending) { if (--pending.n <= 0) { const f = pending.f; if (T.flies.includes(f)) { const s = T.tap(f.x + (rnd() - .5) * 2 * sk.aim, f.y + (rnd() - .5) * 2 * sk.aim); pending.done && s && pending.done(s); } pending = null; cool = between(sk.gap); } }
    else if (cool > 0) cool -= F;
    else if (G.mode === 'play' && flies.length) {
      let pick = null, done = null;
      if (sk.plan === 'random') { if (rnd() < .5) pick = flies[(rnd() * flies.length) | 0]; else cool = .2; }
      else if (sk.plan === 'green') { pick = flies.filter(f => { const o = T.nearest(f); return o && o.links.length < 2; })[0] || (stars.length < 1 || rnd() < .04 ? flies[(rnd() * flies.length) | 0] : null); if (!pick) cool = .1; }
      else if (sk.plan === 'near') { pick = flies.filter(f => stars.some(o => dist(f, o) < C.LINK))[0] || (stars.length < 2 || rnd() < .15 ? flies[(rnd() * flies.length) | 0] : null); if (!pick) cool = .1; }
      else if (sk.plan === 'climb') {
        const top = T.tallest();
        if (!top) pick = flies.filter(f => f.y > 250).sort((a, b) => b.y - a.y)[0];
        else pick = flies.filter(f => f.y < top.y - 6 && T.nearest(f) === top && dist(f, top) < C.LINK - 8)[0];
      } else {
        if (rod && !stars.includes(rod)) rod = null;
        // it reads the chain off the screen, as a person would: from its first star along the links to the far end
        if (chain[0] && stars.includes(chain[0])) { const seen = new Set([chain[0]]); chain = [chain[0]]; for (let c = chain[0]; ;) { const n = c.links.find(o => !seen.has(o) && o !== rod); if (!n || n.links.length > 2) break; seen.add(n); chain.push(n); c = n; } } else chain = [];
        const nextBolt = Z.struck + 1, wantRod = !sk.bank(nextBolt) && chain.length > 0;
        const head = chain[0], tail = chain[chain.length - 1];
        const clear = f => stars.every(o => dist(f, o) > C.LINK + 6);
        if (!head) { pick = flies.filter(f => f.y > 150 && f.y < 230 && clear(f))[0]; done = s => { chain = [s]; }; }
        else {
          if (wantRod && !rod) { pick = flies.filter(f => f.y < head.y - 12 && clear(f))[0]; if (pick) done = s => { rod = s; R.rods++; }; }
          if (!pick) { pick = flies.filter(f => f.y > head.y + 10 && T.nearest(f) === tail && dist(f, tail) < C.LINK - 7 && dist(f, tail) > 24 && (chain.length < 2 || dist(f, chain[chain.length - 2]) > dist(f, tail) + 14))[0]; if (pick) done = null; }
        }
        if (flies.length > 1) choices++;
      }
      if (pick) pending = { f: pick, n: Math.round(between(sk.delay)), done };
    }
    T.update(F); k++;
    if (shots && shots.has(k) && canvasLib) { T.render(); const f = path.join(shots.dir, `bolt-${name}-${(k / 120).toFixed(1)}s.png`); fs.writeFileSync(f, T.cv.toBuffer('image/png')); frames.push(f); }
  }
  const Z = T.Z;
  return { score: G.score, secs: G.time, longest: Z.longest, frozen: Z.frozen, taps: Z.taps, misses: Z.misses, kinds: Z.kinds, noFly: Z.noFly, events: Z.events, log: Z.log, left: T.stars.length, frames, ...R };
}

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SEEDS = +opt('--seeds', 40), out = opt('--out', path.join(require('os').tmpdir(), 'bolt-frames')), only = opt('--only', '');
fs.mkdirSync(out, { recursive: true });
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
let bad = 0;
if (canvasLib) { T.toTitle(); T.render(); fs.writeFileSync(path.join(out, 'bolt-title.png'), T.cv.toBuffer('image/png')); }
for (const name of Object.keys(SKILL)) {
  if (only && only !== name) continue;
  const rs = [], errs = [];
  for (let s = 1; s <= SEEDS; s++) {
    const shots = s === 3 ? Object.assign(new Set([5, 7.9, 8.1, 8.35, 23.9, 24.25, 40, 55.9, 71.9, 72.2, 72.6, 73.3].map(t => Math.round(t * 120))), { dir: out }) : null;
    try { rs.push(run(name, s, shots)); } catch (e) { errs.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  }
  const sc = rs.map(r => r.score), strikes = rs.flatMap(r => r.log), real = strikes.filter(s => s.n >= 3), mins = mean(rs.map(r => r.secs)) / 60;
  const kinds = k => mean(rs.map(r => r.kinds[k] / Math.max(1, r.frozen))) * 100;
  console.log(`${name.padEnd(8)} score mean ${Math.round(mean(sc))} · median ${med(sc)} · min ${Math.min(...sc)} · max ${Math.max(...sc)} | longest chain mean ${mean(rs.map(r => r.longest)).toFixed(1)} max ${Math.max(...rs.map(r => r.longest))}`);
  console.log(`         run ${(mins * 60).toFixed(1)}s · taps/min ${(mean(rs.map(r => r.taps)) / mins).toFixed(0)} (missed ${(mean(rs.map(r => r.misses / Math.max(1, r.taps))) * 100).toFixed(0)}%) · freezes/min ${(mean(rs.map(r => r.frozen)) / mins).toFixed(0)} · things happening/min ${(mean(rs.map(r => r.events)) / mins).toFixed(0)} · no firefly to tap ${mean(rs.map(r => r.noFly)).toFixed(2)}s`);
  console.log(`         a freeze: grew ${kinds('grow').toFixed(0)}% · knotted ${kinds('branch').toFixed(0)}% · strayed ${kinds('stray').toFixed(0)}% | bolts: dry ${(strikes.filter(s => !s.n && !s.knots).length / strikes.length * 100).toFixed(0)}% · hit 0-2 stars ${(strikes.filter(s => (s.n > 0 || s.knots) && s.n < 3).length / strikes.length * 100).toFixed(0)}% · hit a chain ${(real.length / strikes.length * 100).toFixed(0)}% (stars ${mean(real.map(s => s.n)).toFixed(1)}, deep ${mean(real.map(s => s.deep)).toFixed(1)}, clean end-to-end ${(real.filter(s => s.n === s.deep).length / Math.max(1, real.length) * 100).toFixed(0)}%) · bolts that met a knot ${(strikes.filter(s => s.knots).length / strikes.length * 100).toFixed(0)}% · stars left unpaid ${mean(rs.map(r => r.left)).toFixed(1)}`);
  if (SKILL[name].plan === 'tail') console.log(`         rods placed/run ${mean(rs.map(r => r.rods)).toFixed(1)}`);
  if (rs[2] && rs[2].frames.length) console.log('         frames: ' + rs[2].frames.join(' '));
  for (const e of errs.slice(0, 3)) console.log('         EXCEPTION ' + e);
  if (errs.length) bad++;
}
process.exit(bad ? 1 : 0);
