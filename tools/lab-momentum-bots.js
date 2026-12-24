// Bot players for the three momentum prototypes in lab-momentum/ (hitch, strength, money). No browser needed.
//   node tools/lab-momentum-bots.js [hitch|strength|money ...] [--seeds 40] [--cap 400]
//       plays each page's own game block with players of different skill, and with one-trick players, and prints how runs went
//   node tools/lab-momentum-bots.js check
//       the same, and fails unless: idle loses quickly, skill clearly pays, and no single trick keeps up with real play
//   node tools/lab-momentum-bots.js smoke [outdir]
//       boots each whole page with a stand-in DOM at four sizes: play, pause, resize, lose, restart; fails on any exception or NaN
//   node tools/lab-momentum-bots.js frames <outdir> [game ...] [--seed 3] [--every 2] [--n 6] [--bot decent]
//       saves PNG frames of a run (needs @napi-rs/canvas on NODE_PATH)
'use strict';
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', 'lab-momentum');
const KIT = fs.readFileSync(path.join(DIR, 'kit.js'), 'utf8');
const gameSrc = id => fs.readFileSync(path.join(DIR, id + '.html'), 'utf8').match(/<script id="game">([\s\S]*?)<\/script>/)[1];
const load = id => new Function(KIT + gameSrc(id) + '\nreturn { MK, GAME };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const seeds = +opt('seeds', 40), cap = +opt('cap', 400), seed0 = +opt('seed', 3), every = +opt('every', 2), nFrames = +opt('n', 6), botName = opt('bot', 'decent'), from = +opt('from', 1);
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const DT = 1 / 120;
const tapper = (r, a, b) => { let w = .3; return () => (w -= DT) > 0 ? null : (w = a + r() * (b - a), true); };
const BOTS = {
  strength: G => ({
    idle: () => () => null, masher: r => tapper(r, .1, .25), random: r => tapper(r, .7, 2),
    beginner: r => G.autopilot({ err: .22, misread: .3, tidy: .3, rand: r }), decent: r => G.autopilot({ err: .13, misread: .1, tidy: .75, rand: r }), skilled: r => G.autopilot({ err: .04, misread: .01, rand: r }),
    'trick: softest block': r => G.autopilot({ greed: 0, err: .04, rand: r }), 'trick: always jump': () => S => { const w = S.things.find(q => q.hit === -1); return S.p.gnd && w && (w.x - S.p.x) / MKspeed(S) < .7; } }),
  money: G => ({
    idle: () => () => null, masher: r => tapper(r, .1, .25), random: r => tapper(r, .7, 2),
    beginner: r => G.autopilot({ err: .18, rand: r, hop: false, spare: 1.05 }), decent: r => G.autopilot({ err: .1, rand: r, spare: 1.4 }), skilled: r => G.autopilot({ err: .04, rand: r, spare: 1.6 }),
    'trick: buy everything': r => G.autopilot({ err: .045, rand: r, want: () => true }), 'trick: cheap only': r => G.autopilot({ err: .045, rand: r, want: (S, w, v) => w.c <= 200 && v - w.c > S.vs }), 'trick: never buy': r => G.autopilot({ err: .045, rand: r, want: () => false }) }),
  hitch: G => ({
    idle: () => () => null, masher: r => tapper(r, .1, .25), random: r => tapper(r, .7, 2),
    beginner: r => G.autopilot({ rand: r, at: .5, spread: .5, pick: 'any', lag: .3 }), decent: r => G.autopilot({ rand: r, at: .18, spread: .16, pick: 'mostly', lag: .12 }), skilled: r => G.autopilot({ rand: r, at: .1, spread: .08, pick: 'best', lag: .03 }),
    'trick: leap at once': r => G.autopilot({ rand: r, at: .95, spread: .05, pick: 'any', lag: .05 }), 'trick: last moment, any ride': r => G.autopilot({ rand: r, at: .1, spread: .08, pick: 'any', lag: .03 }), 'trick: goose only': r => G.autopilot({ rand: r, at: .1, spread: .08, pick: 'goose', lag: .03 }) }),
};
const MKspeed = S => Math.max(1, Math.hypot(S.p.vx, S.p.vy));
function run(L, id, bot, seed, onStep) {
  const S = L.GAME.make(seed), act = BOTS[id](L.GAME)[bot](rng(seed * 7919 + 13)); let last = 0, dull = 0;
  while (!S.over && S.t < cap) { const q = act(S); if (q) L.GAME.press(S, q === true ? null : q); L.GAME.step(S, DT);
    for (const e of S.ev) if (e.k !== 'sink') { dull = Math.max(dull, S.t - last); last = S.t; } if (onStep) onStep(S); S.ev.length = 0; if (![S.p.x, S.p.y, S.p.vx, S.p.vy, S.p.sink].every(isFinite)) throw new Error('NaN at ' + S.t); }
  return { t: S.t, score: L.GAME.score(S), m: L.MK.metres(S), top: S.top, dull, S };
}
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
function table(id) {
  const L = load(id), out = {}; console.log('\n' + L.GAME.name);
  for (const b of Object.keys(BOTS[id](L.GAME))) { const rs = []; for (let s = 1; s <= seeds; s++) rs.push(run(L, id, b, s * 101 + 7)); const col = k => rs.map(r => r[k]); out[b] = { t: q(col('t'), .5), score: q(col('score'), .5) };
    console.log(`  ${b.padEnd(30)} secs ${[.1, .5, .9].map(f => q(col('t'), f).toFixed(0)).join('/').padEnd(12)} score ${[.1, .5, .9].map(f => q(col('score'), f)).join('/').padEnd(22)} top ${q(col('top'), .5).toFixed(0)}  dull ${q(col('dull'), .9).toFixed(1)}s  capped ${rs.filter(r => r.t >= cap).length}  ${L.GAME.note ? L.GAME.note(rs.map(r => r.S)) : ''}`); }
  return out;
}
function boot(id, Wp, Hp, lib) {   // the whole page with a stand-in DOM
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const cv = lib ? lib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop }; cv.addEventListener = () => {};
  const els = { '#cv': cv }, on = {}, el = i => ({ id: i, hidden: false, style: {}, textContent: '', innerHTML: '', addEventListener(k, f) { on[i + ':' + k] = f; } });
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, getComputedStyle: () => ({ paddingTop: '0px' }), addEventListener(k, f) { on['win:' + k] = f; }, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} } });
  global.document = { querySelector: s => els[s] || (els[s] = el(s)), querySelectorAll: () => [], addEventListener() {}, hidden: false }; Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  (0, eval)('(function () {\n' + KIT + gameSrc(id) + '\nMK.page(GAME);\nwindow.__GAME = GAME;\n})()'); return { T: window.__LAB, els, on, cv, GAME: window.__GAME };
}
function smoke(ids, out) {
  let lib = null; try { lib = require('@napi-rs/canvas'); } catch (_) {}
  for (const id of ids) for (const [Wp, Hp] of [[390, 844], [844, 390], [1280, 720], [1000, 300]]) {
    const { T, els, on, cv, GAME } = boot(id, Wp, Hp, lib), need = (c, m) => { if (!c) throw new Error(`${id} ${Wp}x${Hp}: ${m}`); }, tap = { target: {}, preventDefault() {}, stopPropagation() {} };
    need(!els['#title'].hidden && els['#over'].hidden, 'title card not showing'); for (let i = 0; i < 1500; i++) { T.tick(T.STEP); if (i % 200 === 0) T.render(); }
    if (lib && out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `${id}-title-${Wp}x${Hp}.png`), cv.toBuffer('image/png')); }
    on['#playBtn:click'](); need(T.G.mode === 'play', 'play did not start'); let runs = 0, i = 0, act = GAME.autopilot(), used = 0;
    while (runs < 3 && i++ < 120 * 600) {
      if (T.G.mode === 'over') { runs++; need(!els['#over'].hidden, 'end card hidden'); on['#over:pointerdown'](tap); need(T.G.mode === 'over', 'restarted before the guard'); for (let k = 0; k < 60; k++) T.tick(T.STEP); on['#over:pointerdown'](tap); need(T.G.mode === 'play', 'tap did not restart'); act = GAME.autopilot(); continue; }
      if (i === 300) { on['#pauseBtn:click'](); const t = T.S.t; T.tick(T.STEP); need(T.S.t === t && !els['#pause'].hidden, 'pause'); on['#resumeBtn:click'](); need(els['#pause'].hidden, 'resume'); }
      if (i === 500 || i === 900) { global.innerWidth = i === 500 ? Hp : Wp; global.innerHeight = i === 500 ? Wp : Hp; on['win:resize'](); }
      if (runs < 1 && T.G.hit <= 0) { const a = act(T.S); if (a) { const V = T.V, C = T.C, x = a === true ? Wp / 2 : (V.cw / 2 + (a[0] - C.x) * C.sc) / 2, y = a === true ? Hp / 2 : (V.ch / 2 + (a[1] - C.y) * C.sc) / 2; on['#stage:pointerdown']({ clientX: x, clientY: y, preventDefault() {} }); used++; } }
      T.tick(T.STEP); need([T.S.p.x, T.S.p.y, T.S.p.vx, T.C.x, T.C.y, T.C.sc].every(isFinite), 'NaN'); if (i % 60 === 0) T.render();
    }
    need(runs === 3, 'runs did not end'); on['#menuBtn:click'](); need(!els['#title'].hidden, 'menu'); console.log(`smoke ${id} ${Wp}x${Hp}: ok (${used} taps, first run ${GAME.fmt(T.G.best)})`);
  }
}
function frames(out, ids) {
  const { createCanvas } = require('@napi-rs/canvas'); fs.mkdirSync(out, { recursive: true });
  for (const id of ids) { const L = load(id), { MK, GAME } = L;
    for (const [name, w, h] of [['port', 390, 844], ['land', 844, 390]]) { const cv = createCanvas(w * 2, h * 2), g = cv.getContext('2d'), V = MK.makeView(w * 2, h * 2, 2, 0), C = MK.makeCam(), fx = MK.makeFx(); let next = from, n = 0;
      run(L, id, botName, seed0, S => { const evs = S.ev.slice(); MK.baseEvents(fx, evs, S, GAME.pal); GAME.fx(fx, evs, S); MK.camStep(C, S, V, DT); MK.fxStep(fx, DT, S, GAME.pal); if ((S.t >= next || S.over) && n < nFrames) { next += every; MK.render(g, GAME, S, V, C, fx, S.t); const f = path.join(out, `${id}-${name}-${String(n++).padStart(2, '0')}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); } }); } }
}
module.exports = { load, run, BOTS };
if (require.main !== module) return;
const cmd = ['check', 'smoke', 'frames'].includes(args[0]) ? args.shift() : 'table', out = cmd === 'frames' || (cmd === 'smoke' && args[0] && !BOTS[args[0]]) ? args.shift() : null, ids = args.length ? args : ['hitch', 'strength', 'money'];
if (cmd === 'smoke') smoke(ids, out); else if (cmd === 'frames') frames(out, ids);
else { let bad = 0; for (const id of ids) { const r = table(id); if (cmd !== 'check') continue; const fail = m => { bad++; console.log('  FAIL: ' + m); };
    if (r.idle.t > 15) fail('idle lasts ' + r.idle.t.toFixed(0) + ' s'); if (r.masher.score > r.decent.score * .6) fail('mashing nearly keeps up'); if (r.decent.score < r.beginner.score * 1.3) fail('decent play barely beats a beginner'); if (r.skilled.score < r.decent.score * 1.4) fail('skill barely pays');
    for (const k of Object.keys(r)) if (k.startsWith('trick') && r[k].score > r.skilled.score * .7) fail(k + ' nearly keeps up with skill'); if (r.beginner.t < 12) fail('beginners lose in ' + r.beginner.t.toFixed(0) + ' s'); }
  if (cmd === 'check') { console.log(bad ? `\n${bad} failed` : '\nall checks pass'); process.exit(bad ? 1 : 0); } }
