// Bot players for the Run on Water lab prototype (lab-water/index.html). No browser needed.
//   node tools/lab-water-bots.js [--seeds 40] [--cap 400]     plays the page's own game block with players of different skill and one-trick
//                                                            players, and prints how runs went, then crashes a minute at each speed
//   node tools/lab-water-bots.js check                        the same, and fails unless: idle loses quickly, skill clearly pays, tricks beat
//                                                            plain running, belly slides alone don't win, and going faster really is riskier
//   node tools/lab-water-bots.js smoke [outdir]               boots the whole page with a stand-in DOM at four sizes: play, pause, resize, lose, restart
//   node tools/lab-water-bots.js frames <outdir> [--seed 3] [--from 1] [--every 2] [--n 6] [--bot decent]     PNG frames (needs @napi-rs/canvas on NODE_PATH)
'use strict';
const fs = require('fs'), path = require('path'), html = fs.readFileSync(path.join(__dirname, '..', 'lab-water', 'index.html'), 'utf8');
const block = id => html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'))[1];
const { MK, GAME } = new Function(block('kit') + block('game') + '\nreturn { MK, GAME };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const seeds = +opt('seeds', 40), cap = +opt('cap', 400), seed0 = +opt('seed', 3), every = +opt('every', 2), nFrames = +opt('n', 6), botName = opt('bot', 'decent'), from = +opt('from', 1);
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const DT = 1 / 120;
const tapper = (r, a, b, h0, h1) => { let w = .3, h = 0; return () => { if (h > 0) return (h -= DT) > 0; if ((w -= DT) <= 0) { w = a + r() * (b - a); h = h0 + r() * (h1 - h0); } return h > 0; }; };
const BOTS = {
  idle: () => () => false, 'masher': r => tapper(r, .08, .2, .04, .12), 'random holds': r => tapper(r, .3, 1.2, .05, .7), 'always holding': () => () => true,
  beginner: r => GAME.autopilot({ rand: r, err: .2, slips: .35, flips: 1, belly: false, dare: .6 }), decent: r => GAME.autopilot({ rand: r, err: .09, slips: .1, flips: 2, dare: .75 }), skilled: r => GAME.autopilot({ rand: r, err: .02, slips: .02 }),
  'trick: just run and jump': r => GAME.autopilot({ rand: r, err: .02, slips: .02, flips: 0, belly: false }), 'trick: belly only': r => GAME.autopilot({ rand: r, err: .02, slips: .02, flips: 0 }),
  'no belly': r => GAME.autopilot({ rand: r, err: .02, slips: .02, belly: false }), 'eases off at 1200': r => GAME.autopilot({ rand: r, err: .02, slips: .02, ease: 1200 }),
  'never lets go of the bird': r => GAME.autopilot({ rand: r, err: .02, slips: .02, dare: 9 }),
};
function run(bot, seed, onStep) {
  const S = GAME.make(seed), act = BOTS[bot](rng(seed * 7919 + 13)); let last = 0, dull = 0; const band = {};
  while (!S.over && S.t < cap) { GAME.button(S, act(S)); GAME.step(S, DT); const b = S.p.vx < 800 ? 0 : S.p.vx < 1100 ? 1 : S.p.vx < 1400 ? 2 : 3; band[b] = band[b] || [0, 0]; band[b][0] += DT; let v0 = 0;
    for (const e of S.ev) { if (e.k !== 'sink') { dull = Math.max(dull, S.t - last); last = S.t; } if (e.k === 'crash') { v0 = S.p.vx / GAME.T.crash; const c = v0 < 800 ? 0 : v0 < 1100 ? 1 : v0 < 1400 ? 2 : 3; (band[c] = band[c] || [0, 0])[1]++; } } if (onStep) onStep(S); S.ev.length = 0; if (![S.p.x, S.p.y, S.p.vx, S.p.vy, S.p.sink].every(isFinite)) throw new Error('NaN at ' + S.t); }
  return { t: S.t, score: GAME.score(S), top: S.top, dull, S, band };
}
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
function table() {
  const out = {}; console.log(GAME.name);
  for (const b of Object.keys(BOTS)) { const rs = []; for (let s = 1; s <= seeds; s++) rs.push(run(b, s * 101 + 7)); const col = k => rs.map(r => r[k]), min = col('t').reduce((a, c) => a + c) / 60, n = k => (rs.reduce((a, r) => a + r.S[k], 0) / min).toFixed(1), risk = [0, 1, 2, 3].map(i => { const c = rs.reduce((a, r) => [a[0] + (r.band[i] ? r.band[i][0] : 0), a[1] + (r.band[i] ? r.band[i][1] : 0)], [0, 0]); return c[0] > 20 ? c[1] / c[0] * 60 : NaN; });
    out[b] = { t: q(col('t'), .5), score: q(col('score'), .5), risk };
    console.log(`  ${b.padEnd(25)} secs ${[.1, .5, .9].map(f => q(col('t'), f).toFixed(0)).join('/').padEnd(11)} m ${[.1, .5, .9].map(f => q(col('score'), f)).join('/').padEnd(16)} top ${q(col('top'), .5).toFixed(0)} dull ${q(col('dull'), .9).toFixed(1)}s | a minute: turns ${n('tricks')} crash ${n('crashes')} flop ${n('flops')} slap ${n('slaps')} skip ${n('skips')} bird ${n('birds')} (gave out ${n('quits')}) | crashes a minute under 800/1100/1400/over: ${risk.map(x => isNaN(x) ? '-' : x.toFixed(1)).join('/')}`); }
  return out;
}
function boot(Wp, Hp, lib) {   // the whole page with a stand-in DOM
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const cv = lib ? lib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop }; cv.addEventListener = () => {};
  const els = { '#cv': cv }, on = {}, el = i => ({ id: i, hidden: false, style: {}, textContent: '', innerHTML: '', addEventListener(k, f) { on[i + ':' + k] = f; } });
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, getComputedStyle: () => ({ paddingTop: '0px' }), addEventListener(k, f) { on['win:' + k] = f; }, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} } });
  global.document = { querySelector: s => els[s] || (els[s] = el(s)), querySelectorAll: () => [], addEventListener() {}, hidden: false }; Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  (0, eval)('(function () {\n' + block('kit') + block('game') + '\nMK.page(GAME);\n})()'); return { T: window.__LAB, els, on, cv };
}
function smoke(out) {
  let lib = null; try { lib = require('@napi-rs/canvas'); } catch (_) {}
  for (const [Wp, Hp] of [[390, 844], [844, 390], [1280, 720], [1000, 300]]) {
    const { T, els, on, cv } = boot(Wp, Hp, lib), need = (c, m) => { if (!c) throw new Error(`${Wp}x${Hp}: ${m}`); }, tap = { target: {}, preventDefault() {}, stopPropagation() {} };
    need(!els['#title'].hidden && els['#over'].hidden, 'title card not showing'); for (let i = 0; i < 1500; i++) { T.tick(T.STEP); if (i % 200 === 0) T.render(); }
    if (lib && out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `water-title-${Wp}x${Hp}.png`), cv.toBuffer('image/png')); }
    on['#playBtn:click'](); need(T.G.mode === 'play', 'play did not start'); let runs = 0, i = 0, act = GAME.autopilot(), used = 0, was = false;
    while (runs < 3 && i++ < 120 * 600) {
      if (T.G.mode === 'over') { runs++; need(!els['#over'].hidden, 'end card hidden'); on['#over:pointerdown'](tap); need(T.G.mode === 'over', 'restarted before the guard'); for (let k = 0; k < 60; k++) T.tick(T.STEP); on['#over:pointerdown'](tap); need(T.G.mode === 'play', 'tap did not restart'); act = GAME.autopilot(); continue; }
      if (i === 300) { on['#pauseBtn:click'](); const t = T.S.t; T.tick(T.STEP); need(T.S.t === t && !els['#pause'].hidden, 'pause'); on['#resumeBtn:click'](); need(els['#pause'].hidden, 'resume'); }
      if (i === 500 || i === 900) { global.innerWidth = i === 500 ? Hp : Wp; global.innerHeight = i === 500 ? Wp : Hp; on['win:resize'](); }
      if (T.G.hit <= 0) { const a = runs < 1 && act(T.S); if (a !== was) { was = a; if (a) { on['#stage:pointerdown']({ clientX: Wp / 2, clientY: Hp / 2, preventDefault() {} }); used++; } else on['win:pointerup']({}); } }
      T.tick(T.STEP); need([T.S.p.x, T.S.p.y, T.S.p.vx, T.C.x, T.C.y, T.C.sc].every(isFinite), 'NaN'); if (i % 60 === 0) T.render();
    }
    need(runs === 3, 'runs did not end'); on['#menuBtn:click'](); need(!els['#title'].hidden, 'menu'); console.log(`smoke ${Wp}x${Hp}: ok (${used} presses, first run ${GAME.fmt(T.G.best)})`);
  }
}
function frames(out) {
  const { createCanvas } = require('@napi-rs/canvas'); fs.mkdirSync(out, { recursive: true });
  for (const [name, w, h] of [['port', 390, 844], ['land', 844, 390]]) { const cv = createCanvas(w * 2, h * 2), g = cv.getContext('2d'), V = MK.makeView(w * 2, h * 2, 2, 0), C = MK.makeCam(), fx = MK.makeFx(); let next = from, n = 0;
    run(botName, seed0, S => { const evs = S.ev.slice(); MK.baseEvents(fx, evs, S, GAME.pal); GAME.fx(fx, evs, S); MK.camStep(C, S, V, DT); MK.fxStep(fx, DT, S, GAME.pal); if ((S.t >= next || S.over) && n < nFrames) { next += every; MK.render(g, GAME, S, V, C, fx, S.t); fs.writeFileSync(path.join(out, `water-${name}-${String(n++).padStart(2, '0')}.png`), cv.toBuffer('image/png')); } }); }
}
module.exports = { MK, GAME, run, BOTS };
if (require.main !== module) return;
if (args[0] === 'smoke') smoke(args[1]); else if (args[0] === 'frames') frames(args[1]);
else { const r = table(); if (args[0] === 'check') { let bad = 0; const fail = m => { bad++; console.log('  FAIL: ' + m); };
  if (r.idle.t > 15) fail('idle lasts ' + r.idle.t.toFixed(0) + ' s'); if (r.beginner.t < 12) fail('beginners lose in ' + r.beginner.t.toFixed(0) + ' s'); if (r.decent.score < r.beginner.score * 1.3) fail('decent play barely beats a beginner'); if (r.skilled.score < r.decent.score * 1.4) fail('skill barely pays');
  for (const k of ['masher', 'random holds', 'always holding']) if (r[k].score > r.decent.score * .6) fail(k + ' nearly keeps up'); for (const k of ['trick: just run and jump', 'trick: belly only']) if (r[k].score > r.skilled.score * .6) fail(k + ' nearly keeps up with skill'); if (!(r.skilled.risk[2] > r.skilled.risk[0] * 1.3)) fail('going faster is not riskier');
  console.log(bad ? `\n${bad} failed` : '\nall checks pass'); process.exit(bad ? 1 : 0); } }
