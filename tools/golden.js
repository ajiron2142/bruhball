// Golden replays: play a table with fixed, seeded bot inputs and keep the ball's path and the score, so another
// build of the same table (the Rust core port) can be checked against it step by step.
//
//   node tools/golden.js record [table] [secs]    play the table (default gym-rust) and save tools/golden/<name>-<seed>.json
//   node tools/golden.js check <table> [name]     play <table> with the same inputs and compare with the saved replays;
//                                                 fails unless every one matches exactly. CI runs this on gym-rust
//   node tools/golden.js compare <a> <b> [secs]   play two tables side by side (no saved files) and fail unless they
//                                                 match exactly
//
// The gym prototype (gym-rust) is the only gym now. Its replays are tools/golden/gym-rust-<seed>.json; the older
// gym-greybox-h-*.json were recorded on the JavaScript gym it was ported from, and stay as the reference for that port.
//
// TRIG=core: both commands use the Rust core's sin and cos in place of the JavaScript engine's. Browsers' sin and cos
// can differ in the last bit (from each other, and from the Rust core's), and that alone splits two paths after a
// while. With TRIG=core, a replay recorded on the JavaScript physics and checked on the Rust core shows whether the
// port does everything else exactly the same. Replays recorded this way are saved as <name>-trig-<seed>.json.
//
// The bot reacts to the ball (like a player), so once two builds differ, their inputs differ too. "Exact for N s" is
// how long the two paths stay the same to 1e-9; after that the check compares scores and ball life instead.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'golden');
const SEEDS = [11, 22, 33, 44, 55];
const WASM = path.join(ROOT, 'core', 'bruhcore.wasm'), TRIG = process.env.TRIG === 'core';
if (TRIG) { const ex = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(WASM))).exports; Math.sin = ex.bb_sin; Math.cos = ex.bb_cos; }
const tag = TRIG ? '-trig' : '';

function bootTable(rel) {
  const html = fs.readFileSync(path.join(ROOT, rel, 'index.html'), 'utf8');
  const js = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const el = id => ({ id, hidden: false, style: {}, textContent: '', innerHTML: '', width: 0, height: 0, listeners: {}, appendChild() {}, addEventListener() {}, setPointerCapture() {}, focus() {}, getContext: () => nop, classList: { toggle() {}, add() {}, remove() {} } });
  const els = {};
  Object.assign(global, { window: global, innerWidth: 1180, innerHeight: 820, devicePixelRatio: 1, matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ paddingTop: '0px', paddingLeft: '0px', paddingRight: '0px' }), addEventListener() {}, screen: {},
    requestAnimationFrame() {}, setTimeout: f => f(), Image: class { set src(v) {} } });
  global.document = { createElement: el, createTextNode: () => ({}), querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: q => [el(q)], addEventListener() {}, fonts: { load: () => Promise.resolve() } };
  Object.defineProperty(global, 'navigator', { value: {}, configurable: true });
  Object.defineProperty(global, 'performance', { value: { now: () => 0 }, configurable: true });
  delete global.BB;
  global.BB_CORE_WASM = fs.readFileSync(WASM);   // core/rs.js loads the Rust core from these bytes at once
  for (const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)) (0, eval)(fs.readFileSync(path.join(ROOT, rel, m[1].split('?')[0]), 'utf8'));
  (0, eval)('(function () {\n' + js + '\n})()');
  return window.__BB;
}

// one replay: the "normal" bot from tools/feel-sim.js (flips when the ball nears a flipper tip, a few steps late)
function play(T, seed, secs, rec) {
  let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  T.startGame(); T.G.score = 0;
  const st = T.FLIP.map(() => ({ t: 0, wait: -1 }));
  const out = { seed, secs, path: [], scores: [], drains: 0 };
  let total = 0, prevMode = T.G.mode;
  for (let k = 0; k < secs * 120; k++) {
    const G = T.G, b = T.balls[0];
    if (G.mode === 'plunger' && T.balls.length) T.launch(.55 + .3 * rnd());
    if (G.mode === 'over') { total += G.score; T.startGame(); G.score = 0; }
    if (b && G.mode === 'play' && !b.ramp) {
      T.FLIP.forEach((f, i) => {
        const s = st[i], tipx = f.px + Math.cos(f.rest) * f.len * 22 / 42, tipy = f.py + Math.sin(f.rest) * f.len * 22 / 42;
        const near = Math.hypot(b.x - tipx, b.y - tipy) < 40 && b.vy > -50;
        if (s.wait < 0 && s.t <= 0 && near) s.wait = 1 + Math.floor(rnd() * 6);
        if (s.wait >= 0 && (!near && s.wait > 40 ? (s.wait = -1, false) : --s.wait < 0)) s.t = 18;
        T.keys[i ? 'R' : 'L'] = s.t > 0; s.t--;
      });
    } else { T.keys.L = T.keys.R = false; }
    T.update(1 / 120);
    const m = T.G.mode;
    if ((m === 'drain' || m === 'over') && prevMode === 'play') out.drains++;
    prevMode = m;
    const q = T.balls[0];
    out.path.push(q ? [q.x, q.y, q.vx, q.vy] : null);
    if (k % 120 === 119) out.scores.push(total + T.G.score);
  }
  out.score = total + T.G.score;
  return out;
}

const [cmd, a1, a2] = process.argv.slice(2);
if (cmd === 'record') {
  const rel = a1 || 'gym-rust', secs = +a2 || 30, T = bootTable(rel), name = path.basename(rel);
  fs.mkdirSync(OUT, { recursive: true });
  for (const seed of SEEDS) {
    const r = play(T, seed, secs);
    fs.writeFileSync(path.join(OUT, name + tag + '-' + seed + '.json'), JSON.stringify(r));
    console.log(name, 'seed', seed, 'score', r.score, 'drains', r.drains);
  }
} else if (cmd === 'check') {
  const rel = a1 || 'gym-rust', name = a2 || path.basename(rel), T = bootTable(rel);   // a table checks against its own replays unless told otherwise
  let sumA = 0, sumB = 0, dA = 0, dB = 0, bad = 0;
  for (const seed of SEEDS) {
    const g = JSON.parse(fs.readFileSync(path.join(OUT, name + tag + '-' + seed + '.json'), 'utf8')), r = play(T, seed, g.secs);
    let first = -1, worst = 0;
    for (let k = 0; k < g.path.length; k++) {
      const p = g.path[k], q = r.path[k];
      const d = !p || !q ? (p === q ? 0 : Infinity) : Math.max(...p.map((v, i) => Math.abs(v - q[i])));
      if (d > 1e-9 && first < 0) { first = k; worst = d; }
    }
    if (first >= 0 || r.score !== g.score) bad++;
    sumA += g.score; sumB += r.score; dA += g.drains; dB += r.drains;
    console.log('seed', seed, first < 0 ? 'EXACT for all ' + g.secs + ' s' : 'exact for ' + (first / 120).toFixed(2) + ' s (step ' + first + ', off by ' + worst.toExponential(1) + ')',
      '· score', r.score, 'vs', g.score, '· drains', r.drains, 'vs', g.drains);
  }
  console.log('total score', sumB, 'vs', sumA, '· drains', dB, 'vs', dA);
  if (bad) { console.log(bad + ' of ' + SEEDS.length + ' replays differ: if the change was meant, record them again'); process.exit(1); }
} else if (cmd === 'compare') {
  const secs = +process.argv[5] || 60; let bad = 0;
  for (const seed of SEEDS) {
    const A = play(bootTable(a1), seed, secs), B = play(bootTable(a2), seed, secs);
    let first = -1;
    for (let k = 0; k < A.path.length && first < 0; k++) { const p = A.path[k], q = B.path[k]; if (!p || !q ? p !== q : p.some((v, i) => v !== q[i])) first = k; }
    if (first >= 0 || A.score !== B.score) bad++;
    console.log('seed', seed, first < 0 ? 'identical for ' + secs + ' s' : 'differs at ' + (first / 120).toFixed(2) + ' s', '· score', B.score, 'vs', A.score);
  }
  if (bad) { console.log(bad + ' of ' + SEEDS.length + ' replays differ'); process.exit(1); }
  console.log('all ' + SEEDS.length + ' replays identical');
} else console.log('usage: node tools/golden.js record [table] [secs] | check <table> [name] | compare <a> <b> [secs]');
