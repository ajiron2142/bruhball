// Headless bot players for lab-surge (hold a spark, lightning walks, let go before red). No browser needed.
//   NODE_PATH=<node_modules with @napi-rs/canvas> node tools/lab-surge-bots.js [--seeds 40] [--out dir] [--only name] [--size 390x844]
//   node tools/lab-surge-bots.js layout [--out dir]     checks the three window shapes (upright phone, phone sideways, desktop) and a turn mid-run
// Plays whole runs with players of different skill and prints how a run unfolds for each.
//   masher   taps sparks without holding
//   novice   holds a random spark for a random while, with no eye on the red ones
//   timid    always lets go at 3
//   five     always lets go at 5
//   watcher  starts anywhere, lets go when it SEES the lightning heading for a red one (0.22 s reaction, so fast chains beat it); caps itself at 9
//   reader   looks before it presses: picks the start with the longest safe walk and lets go one before the red one (small timing slips)
//   holder   never lets go
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let canvasLib = null; try { canvasLib = require('@napi-rs/canvas'); } catch (_) {}
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

function boot(Wp, Hp) {
  const html = fs.readFileSync(path.join(ROOT, 'lab-surge', 'index.html'), 'utf8');
  const inl = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), js = inl[inl.length - 1];
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const cv = canvasLib ? canvasLib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop, width: 0, height: 0 };
  cv.style = {}; cv.addEventListener = () => {};
  const el = id => ({ id, hidden: id !== '#title', style: {}, textContent: '', addEventListener() {}, setPointerCapture() {}, focus() {} });
  const els = { '#cv': cv }, L = {};
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({}),
    addEventListener(n, f) { (L[n] = L[n] || []).push(f); }, screen: {}, requestAnimationFrame() {} });
  global.document = { createElement: () => el('x'), querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false, documentElement: {} };
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  let now = 0; Object.defineProperty(global, 'performance', { value: { now: () => (now += 8) }, configurable: true });
  (0, eval)('(function () {\n' + js + '\n})()');
  const T = window.__LAB; T.cv = cv; T.els = els; T.fire = n => (L[n] || []).forEach(f => f({})); return T;
}
const png = (T, f) => { if (canvasLib) { T.render(); fs.writeFileSync(f, T.cv.toBuffer('image/png')); } };
const out = opt('--out', path.join(require('os').tmpdir(), 'surge-frames')); fs.mkdirSync(out, { recursive: true });

if (args[0] === 'layout') {
  let bad = 0; const say = (ok, s) => { console.log((ok ? 'ok   ' : 'FAIL ') + s); if (!ok) bad++; };
  for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
    const T = boot(w, h), V = T.V, turned = w > h && h <= 520;
    say(T.G.turned === turned && T.els['#turn'].hidden === !turned, `${w}x${h}: turn card ${T.G.turned ? 'shown' : 'hidden'}`);
    if (!turned) { const pw = 390 * V.s, ph = T.G.H * V.s;
      say(pw <= w + .5 && ph <= h + .5 && V.ox >= -.5 && V.oy >= -.5 && ph / pw > 1.5, `${w}x${h}: play area ${pw.toFixed(0)}x${ph.toFixed(0)} at ${V.ox.toFixed(0)},${V.oy.toFixed(0)}, sky ${T.G.H} tall, upright`);
      const pb = T.els['#pauseBtn'].style; say(parseFloat(pb.left) + 48 <= V.ox + pw + 1 && parseFloat(pb.left) >= V.ox, `${w}x${h}: pause button inside the play area (${pb.left}, ${pb.top})`);
      png(T, path.join(out, `surge-title-${w}x${h}.png`)); T.seed(5); T.startGame(); for (let k = 0; k < 120 * 3; k++) T.update(T.STEP);
      const o = T.orbs.find(o => o.kind !== 'dud'); T.press(o.x, o.y); for (let k = 0; k < 120 * 1.1; k++) T.update(T.STEP); png(T, path.join(out, `surge-play-${w}x${h}.png`)); }
  }
  // a turn in the middle of a hold: nothing lost, nothing moves while sideways, the same sky on the way back
  const T = boot(390, 844); T.seed(9); T.startGame(); for (let k = 0; k < 600; k++) T.update(T.STEP);
  const o = T.orbs.find(o => o.kind !== 'dud'); T.press(o.x, o.y); for (let k = 0; k < 30; k++) T.update(T.STEP);
  const before = { n: T.orbs.length, sc: T.G.score, y: T.cloudY, H: T.G.H, t: T.G.time, held: !!T.chain };
  global.innerWidth = 844; global.innerHeight = 390; T.fire('resize');
  say(before.held && T.G.turned && !T.chain && !T.els['#turn'].hidden && T.orbs.every(o => !o.hit), 'turned sideways mid-hold: card up, chain put back unharmed');
  global.innerWidth = 390; global.innerHeight = 844; T.fire('resize');
  say(!T.G.turned && T.els['#turn'].hidden && T.G.mode === 'play' && T.orbs.length === before.n && T.G.score === before.sc && T.cloudY === before.y && T.G.H === before.H && T.G.time === before.t, 'turned back: same run, same sparks, same storm, no reload');
  const y0 = T.cloudY; for (let k = 0; k < 12; k++) T.update(T.STEP); say(T.cloudY - y0 < .5, `eases back in (storm moved ${(T.cloudY - y0).toFixed(2)} px in the first 0.1 s)`);
  T.togglePause(); say(T.G.paused && !T.els['#pause'].hidden && T.els['#pauseBtn'].hidden, 'pause card'); T.togglePause();
  let n = 0; while (T.G.mode !== 'over' && n++ < 120 * 200) T.update(T.STEP); say(T.G.mode === 'over' && !T.els['#over'].hidden, 'an idle run ends (' + T.G.time.toFixed(1) + ' s)');
  png(T, path.join(out, 'surge-over-390x844.png')); T.startGame(); say(T.G.mode === 'play' && T.G.score === 0 && T.orbs.length > 20, 'run it back is instant');
  console.log('frames in ' + out); process.exit(bad ? 1 : 0);
}

const [SW, SH] = opt('--size', '390x844').split('x').map(Number);
const T = boot(SW, SH), C = T.C, F = T.STEP;
for (const kv of (opt('--set', '') || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); C[k] = +v; }   // try a tuning without editing the page: --set REACH=130,RAMP=.15
// what a player can read off the screen: where the lightning would walk from a given spark
function walk(start, max = 40) { const seen = new Set([start]); let h = start, n = 1;
  for (; n < max;) { let best = null, bd = C.REACH; for (const o of T.orbs) { if (seen.has(o)) continue; const d = Math.hypot(o.x - h.x, o.y - h.y); if (d < bd) { bd = d; best = o; } }
    if (!best) return { safe: n, end: 'open' }; if (best.kind === 'dud') return { safe: n, end: 'red' }; seen.add(best); h = best; n++; }
  return { safe: n, end: 'open' }; }
const SKILL = {
  masher:  { think: [.12, .2],  plan: 'tap' },
  novice:  { think: [.5, 1.1],  plan: 'time', hold: [.4, 1.7] },
  timid:   { think: [.4, .7],   plan: 'count', at: 3 },
  five:    { think: [.4, .7],   plan: 'count', at: 5 },
  watcher: { think: [.35, .6],  plan: 'watch', react: .22, cap: 9 },
  reader:  { think: [.3, .5],   plan: 'read', slip: .05, look: 8 },
  holder:  { think: [.3, .5],   plan: 'hold' },
};
function run(name, seed, shots) {
  const sk = SKILL[name]; let rs = seed * 7919 + 13; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647, between = r => r[0] + rnd() * (r[1] - r[0]);
  T.seed(seed); T.startGame(); const G = T.G;
  let cool = between(sk.think), plan = null, seenRed = -1, k = 0, held = 0, spread = [], frames = [], idle = 0;
  while (G.mode !== 'over' && k < 120 * 900) {
    const ch = T.chain;
    if (!ch) {
      if (plan && plan.pressed) plan = null;
      if (plan) { /* waiting for the press to land */ }
      else if (cool > 0) { cool -= F; idle += F; }
      else { const cand = T.orbs.filter(o => o.kind !== 'dud');
        if (cand.length) { let o = cand[(rnd() * cand.length) | 0], goal = 99;
          if (sk.plan === 'read') { const seen = cand.length <= sk.look ? cand : Array.from({ length: sk.look }, () => cand[(rnd() * cand.length) | 0]); let best = -1; const ls = [];   // it weighs a handful of starts, not all of them
            for (const c of seen) { const w = walk(c); ls.push(w.safe); if (w.safe > best) { best = w.safe; o = c; goal = w.end === 'red' ? w.safe : 99; } } spread.push([Math.max(...ls), ls.reduce((a, b) => a + b, 0) / ls.length]);
            if (goal !== 99 && rnd() < sk.slip) goal++; }
          if (sk.plan === 'count') goal = sk.at; if (sk.plan === 'tap') goal = 1;
          plan = { goal, until: sk.plan === 'time' ? between(sk.hold) : 1e9, pressed: false }; T.press(o.x + (rnd() - .5) * 30, o.y + (rnd() - .5) * 30); seenRed = -1; held = 0; }
        cool = between(sk.think); }
    } else { plan = plan || { goal: 99, until: 1e9 }; plan.pressed = true; held += F; let let_go = false;
      if (ch.n >= plan.goal || held >= plan.until) let_go = true;
      if (sk.plan === 'watch') { if (ch.n >= sk.cap) let_go = true; if (ch.next && ch.next.kind === 'dud') { if (seenRed < 0) seenRed = held; if (held - seenRed >= sk.react) let_go = true; } else seenRed = -1; }
      if (let_go) T.release(); }
    T.update(F); k++;
    if (shots && shots.has(k) && canvasLib) { const f = path.join(shots.dir, `surge-${name}-${(k / 120).toFixed(1)}s.png`); png(T, f); frames.push(f); }
  }
  const Z = T.Z; return { score: G.score, secs: G.time, Z, spread, frames, idle, stuck: G.mode !== 'over' };
}
const SEEDS = +opt('--seeds', 40), only = opt('--only', '');
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
let bad = 0;
for (const name of Object.keys(SKILL)) {
  if (only && only !== name) continue;
  const rs = [], errs = [];
  for (let s = 1; s <= SEEDS; s++) {
    const shots = s === 3 ? Object.assign(new Set([2, 6, 6.6, 7.2, 12, 20, 30, 45, 60, 90].map(t => Math.round(t * 120))), { dir: out }) : null;
    try { rs.push(run(name, s, shots)); } catch (e) { errs.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  }
  const sc = rs.map(r => r.score), se = rs.map(r => r.secs), mins = mean(se) / 60, lens = rs.flatMap(r => r.Z.lens.filter(n => n > 0));
  console.log(`${name.padEnd(8)} lasted mean ${mean(se).toFixed(0)}s · median ${med(se).toFixed(0)}s · min ${Math.min(...se).toFixed(0)}s · max ${Math.max(...se).toFixed(0)}s | score median ${med(sc)} · max ${Math.max(...sc)}`);
  console.log(`         chains/min ${(mean(rs.map(r => r.Z.chains + r.Z.shorts)) / mins).toFixed(0)} · chain length mean ${mean(lens).toFixed(1)} · longest mean ${mean(rs.map(r => r.Z.longest)).toFixed(0)} max ${Math.max(...rs.map(r => r.Z.longest))} · shorted ${(mean(rs.map(r => r.Z.shorts / Math.max(1, r.Z.shorts + r.Z.chains))) * 100).toFixed(0)}% · ran out by itself ${(mean(rs.map(r => r.Z.autos / Math.max(1, r.Z.chains))) * 100).toFixed(0)}% · best combo ${mean(rs.map(r => r.Z.maxMult)).toFixed(1)} · no spark to press ${mean(rs.map(r => r.Z.noOrb)).toFixed(2)}s · stuck ${rs.filter(r => r.stuck).length}`);
  const sp = rs.flatMap(r => r.spread); if (sp.length) console.log(`         where you start matters: best start walks ${mean(sp.map(s => s[0])).toFixed(1)} safe sparks, an average start ${mean(sp.map(s => s[1])).toFixed(1)}`);
  if (rs[2] && rs[2].frames.length) console.log('         frames: ' + rs[2].frames.join(' '));
  for (const e of errs.slice(0, 3)) console.log('         EXCEPTION ' + e);
  if (errs.length || rs.some(r => r.stuck)) bad++;
}
process.exit(bad ? 1 : 0);
