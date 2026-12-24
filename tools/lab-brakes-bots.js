// Bot players for the No Brakes lab prototype (lab-brakes/index.html). No browser needed.
//   node tools/lab-brakes-bots.js [--seeds 40]        plays the page's own sim block with players of different skill and one-trick players
//   node tools/lab-brakes-bots.js check               the same, and fails unless timing clearly beats tapping at random, every ride is needed,
//                                                     and a first run lasts long enough to learn something
//   node tools/lab-brakes-bots.js smoke               runs the whole page with a stand-in DOM at four sizes and draws every frame on a canvas
//                                                     that throws wherever a real browser would, and also on NaN and on uneven save and restore
//   node tools/lab-brakes-bots.js frames <outdir> [--seed 3] [--from 1] [--every 1] [--n 6] [--bot decent]     PNG frames (needs @napi-rs/canvas on NODE_PATH)
'use strict';
const fs = require('fs'), path = require('path'), html = fs.readFileSync(path.join(__dirname, '..', 'lab-brakes', 'index.html'), 'utf8');
const block = id => html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'))[1];
const { SIM, VIEW } = new Function(block('sim') + block('view') + '\nreturn { SIM, VIEW };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const seeds = +opt('seeds', 40), seed0 = +opt('seed', 3), every_ = +opt('every', 1), nFrames = +opt('n', 6), botName = opt('bot', 'decent'), from = +opt('from', 1);
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647, DT = 1 / 120, { ROCK, BALL, BIRD } = SIM;
// taps now and then, on whatever pick chooses from the rides on screen
const every=(r,a,b,pick)=>{let w=.4;return S=>{if((w-=DT)>0)return -1;w=a+r()*(b-a);const o=[0,1,2].filter(k=>SIM.has(S,k));return o.length?pick(o,S):-1}};
const BOTS={idle:()=>()=>-1,'masher':r=>every(r,.12,.3,o=>o[r()*o.length|0]),'random slow':r=>every(r,.6,1.8,o=>o[r()*o.length|0]),
 'rock only':()=>(S)=>S.p.k!==ROCK&&S.rides[ROCK].on?ROCK:-1,'bird when tired':r=>{let f=0;return S=>S.p.k===BIRD&&!S.p.dead?-1:S.p.k!==BIRD&&S.rides[BIRD].on?BIRD:S.p.k===BIRD&&S.rides[BALL].on?BALL:-1},
 'no bird':r=>SIM.autopilot({rand:r,sharp:1,lag:.05,only:[0,1]}),'no ball':r=>SIM.autopilot({rand:r,sharp:1,lag:.05,only:[0,2]}),'no rock':r=>SIM.autopilot({rand:r,sharp:1,lag:.05,only:[1,2]}),
 'new player':r=>SIM.autopilot({rand:r,lag:.55,ahead:.1,slips:.3}),beginner:r=>SIM.autopilot({rand:r,lag:.4,ahead:.15,slips:.15}),decent:r=>SIM.autopilot({rand:r,lag:.25,ahead:.2,slips:.05}),skilled:r=>SIM.autopilot({rand:r,lag:.06,sharp:1}) };
const q = (a, f) => { a = [...a].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(f * a.length))]; };
function run(bot, seed, onStep) { const S = SIM.make(seed), act = BOTS[bot](rng(seed * 78 + 13)), kt = [0, 0, 0]; let n = 0, air = 0; while (!S.over && S.t < 400) { const k = act(S, DT); if (k >= 0) SIM.hop(S, k); SIM.step(S, DT); if (![S.p.x, S.p.y, S.p.vx, S.p.vy].every(isFinite)) throw new Error('NaN at ' + S.t); if (onStep) onStep(S); S.ev.length = 0; kt[S.p.k]++; n++; if (!S.p.gnd) air++; } return { t: S.t, m: SIM.metres(S), top: S.top, hops: S.hops / S.t * 60, perfect: S.perfect / Math.max(1, S.hops), row: S.best, air: air / n, kt: kt.map(x => x / n) }; }
function table() { const out = {}; for (const b in BOTS) { const rs = []; for (let i = 1; i <= seeds; i++) rs.push(run(b, i * 101 + 7)); const c = k => rs.map(r => r[k]); out[b] = { t: q(c('t'), .5), m: q(c('m'), .5) };
  console.log(b.padEnd(17) + 's ' + [.1, .5, .9].map(f => q(c('t'), f).toFixed(0)).join('/').padEnd(12) + ' m ' + [.1, .5, .9].map(f => q(c('m'), f)).join('/').padEnd(16) + ` top ${q(c('top'), .5).toFixed(0)} air ${q(c('air'), .5).toFixed(2)} hops a minute ${q(c('hops'), .5).toFixed(0)} perfect ${q(c('perfect'), .5).toFixed(2)} row ${q(c('row'), .5)} | time on rock/ball/bird ${[0, 1, 2].map(k => (rs.reduce((a, r) => a + r.kt[k], 0) / seeds).toFixed(2)).join('/')}`); } return out; }
/* a canvas context that is as strict as a browser's, or stricter. inner: a real one to draw on as well */
function strictCtx(inner) {
  const bad = m => { throw new Error('canvas: ' + m); }, num = (f, a) => { for (const v of a) if (typeof v !== 'number' || !isFinite(v)) bad(f + '(' + a.map(String).join(', ') + ')'); }, COLOR = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgba?\(\s*\d+(\.\d+)?\s*(,\s*\d+(\.\d+)?\s*){2}(,\s*(0|1|0?\.\d+|1\.0+|0\.\d+)\s*)?\))$/i; let depth = 0;
  const arity = { moveTo: 2, lineTo: 2, quadraticCurveTo: 4, bezierCurveTo: 6, rect: 4, fillRect: 4, clearRect: 4, translate: 2, rotate: 1, scale: 2, setTransform: 6, arc: 5, ellipse: 7 }, plain = ['beginPath', 'closePath', 'fill', 'stroke', 'clip'], props = { fillStyle: 1, strokeStyle: 1, lineWidth: 2, globalAlpha: 3, font: 4, textAlign: ['left', 'right', 'center', 'start', 'end'], textBaseline: ['top', 'middle', 'bottom', 'alphabetic', 'hanging', 'ideographic'], lineCap: ['round', 'butt', 'square'], lineJoin: ['round', 'bevel', 'miter'] };
  const grads = new WeakSet(), api = { get depth() { return depth; }, save() { depth++; if (inner) inner.save(); }, restore() { if (--depth < 0) bad('restore without save'); if (inner) inner.restore(); }, measureText(s) { return inner ? inner.measureText(s) : { width: String(s).length * 10 }; },
    fillText(s, x, y) { num('fillText', [x, y]); if (inner) inner.fillText(s, x, y); }, strokeText(s, x, y) { num('strokeText', [x, y]); if (inner) inner.strokeText(s, x, y); },
    createLinearGradient(...a) { num('createLinearGradient', a); const real = inner && inner.createLinearGradient(...a), gr = { real, addColorStop(o, c) { num('addColorStop', [o]); if (o < 0 || o > 1) bad('addColorStop offset ' + o); if (!COLOR.test(c)) bad('addColorStop colour ' + c); if (real) real.addColorStop(o, c); } }; grads.add(gr); return gr; } };
  for (const f of plain) api[f] = (...a) => { if (inner) inner[f](...a); };
  for (const f in arity) api[f] = (...a) => { if (a.length < arity[f]) bad(f + ' needs ' + arity[f] + ' numbers'); num(f, a.slice(0, arity[f])); if (f === 'arc' && a[2] < 0) bad('arc radius ' + a[2]); if (f === 'ellipse' && (a[2] < 0 || a[3] < 0)) bad('ellipse radius ' + a[2] + ', ' + a[3]); if (inner) inner[f](...a); };
  return new Proxy(api, { get(t, k) { if (k in t) return t[k]; if (k in props) return inner ? inner[k] : undefined; bad('no such thing: ' + String(k)); }, set(t, k, v) { const p = props[k]; if (!p) bad('no such setting: ' + String(k)); if (p === 1 && !(typeof v === 'string' ? COLOR.test(v) : grads.has(v))) bad(String(k) + ' = ' + v); if (p === 2 && !(isFinite(v) && v > 0)) bad('lineWidth = ' + v); if (p === 3 && !(v >= 0 && v <= 1)) bad('globalAlpha = ' + v); if (p === 4 && !/^\d+ \d+px /.test(v)) bad('font = ' + v); if (Array.isArray(p) && !p.includes(v)) bad(String(k) + ' = ' + v); if (inner) inner[k] = v && v.real ? v.real : v; return true; } });
}
function boot(w, h) {   // the whole page with a stand-in DOM
  const ctx = strictCtx(null), cv = { getContext: () => ctx, addEventListener() {} }, els = { '#cv': cv }, on = {}, el = i => ({ hidden: false, style: {}, textContent: '', innerHTML: '', addEventListener(k, f) { on[i + ':' + k] = f; } });
  Object.assign(global, { window: global, innerWidth: w, innerHeight: h, devicePixelRatio: 2, getComputedStyle: () => ({ paddingTop: '0px' }), addEventListener(k, f) { on['win:' + k] = f; }, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} } });
  global.document = { querySelector: s => els[s] || (els[s] = el(s)), querySelectorAll: () => [], addEventListener() {}, hidden: false }; Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  (0, eval)('(function () {\n' + block('sim') + block('view') + '\nVIEW.page();\n})()'); return { L: window.__LAB, els, on, ctx };
}
function smoke() {
  for (const [w, h] of [[390, 844], [844, 390], [1280, 720], [1000, 300]]) {
    const { L, els, on, ctx } = boot(w, h), need = (c, m) => { if (!c) throw new Error(`${w}x${h}: ${m}`); }, tap = { target: {}, preventDefault() {}, stopPropagation() {} }; let frames = 0, clock = 0;
    const show = () => { clock += 1 / 60; L.render(clock); need(ctx.depth === 0, 'save and restore are uneven'); frames++; }, go = n => { for (let i = 0; i < n; i++) { L.tick(L.STEP); if (i % 2) show(); } };
    need(!els['#title'].hidden && els['#over'].hidden, 'title card not showing'); go(120 * 12); on['#playBtn:click'](); need(L.G.mode === 'play', 'play did not start');
    const players = [{ lag: .06, sharp: true }, { lag: .4, slips: .15 }, null, { lag: .25, ahead: .2 }]; let runs = 0, i = 0, taps = 0, act = SIM.autopilot({ ...players[0], rand: rng(9) }), first = 0;
    while (runs < 4 && i++ < 120 * 900) {
      if (L.G.mode === 'over') { if (!runs) first = SIM.metres(L.S); runs++; need(!els['#over'].hidden, 'end card hidden'); show(); on['#over:pointerdown'](tap); need(L.G.mode === 'over', 'restarted before the guard'); go(60); on['#over:pointerdown'](tap); need(L.G.mode === 'play', 'tap did not restart'); act = players[runs] ? SIM.autopilot({ ...players[runs], rand: rng(runs * 77) }) : () => -1; continue; }
      if (i === 300) { on['#pauseBtn:click'](); const t = L.S.t; go(4); need(L.S.t === t && !els['#pause'].hidden, 'pause'); on['#resumeBtn:click'](); need(els['#pause'].hidden, 'resume'); }
      if (i === 500 || i === 900) { global.innerWidth = i === 500 ? h : w; global.innerHeight = i === 500 ? w : h; on['win:resize'](); show(); }
      const k = L.S.over ? -1 : act(L.S, L.STEP); if (k >= 0) { const r = L.S.rides[k], C = L.C, V = L.V, x = (V.cw / 2 + (L.S.p.x + r.dx - C.x) * C.sc) / 2, y = (V.ch / 2 + (r.y - C.y) * C.sc) / 2; need(x > -40 && x < V.cw / 2 + 40, 'a ride that can be tapped is off screen'); const was = L.S.hops; on['#stage:pointerdown']({ clientX: x, clientY: y, preventDefault() {} }); taps++; }
      L.tick(L.STEP); need([L.S.p.x, L.S.p.y, L.C.x, L.C.y, L.C.sc].every(isFinite), 'NaN'); if (i % 2) show();
    }
    need(runs === 4, 'runs did not end'); on['#menuBtn:click'](); need(!els['#title'].hidden, 'menu'); console.log(`smoke ${w}x${h}: ok (${frames} frames drawn, ${taps} taps, first run ${first} m)`);
  }
}
function frames(out) {
  const { createCanvas } = require('@napi-rs/canvas'); fs.mkdirSync(out, { recursive: true });
  for (const [name, w, h] of [['port', 390, 844], ['land', 844, 390]]) { const cv = createCanvas(w * 2, h * 2), g = strictCtx(cv.getContext('2d')), V = VIEW.makeView(w * 2, h * 2, 2, 0), C = VIEW.makeCam(), fx = VIEW.makeFx(); let next = from, n = 0;
    run(botName, seed0, S => { VIEW.events(fx, S, S.ev); VIEW.camStep(C, S, V, DT); VIEW.fxStep(fx, S, DT); if ((S.t >= next || S.over) && n < nFrames) { next += every_; VIEW.render(g, S, V, C, fx, S.t); fs.writeFileSync(path.join(out, `brakes-${name}-${String(n++).padStart(2, '0')}.png`), cv.toBuffer('image/png')); } }); }
}
module.exports = { SIM, VIEW, run, BOTS, strictCtx };
if (require.main !== module) return;
if (args[0] === 'smoke') smoke(); else if (args[0] === 'frames') frames(args[1]);
else { const r = table(); if (args[0] === 'check') { let bad = 0; const fail = m => { bad++; console.log('  FAIL: ' + m); };
  if (r.idle.t > 25) fail('doing nothing lasts ' + r.idle.t.toFixed(0) + ' s'); if (r['new player'].t < 12) fail('a first run lasts only ' + r['new player'].t.toFixed(0) + ' s'); if (r.decent.m < r.masher.m * 1.6) fail('random tapping nearly keeps up'); if (r.skilled.m < r.decent.m * 2) fail('skill barely pays');
  for (const k of ['no rock', 'no ball', 'no bird']) if (r[k].m > r.skilled.m * .6) fail(k + ' nearly keeps up, so that ride is not needed'); for (const k of ['idle', 'rock only', 'bird when tired', 'random slow']) if (r[k].m > r.decent.m * .6) fail(k + ' nearly keeps up');
  console.log(bad ? `\n${bad} failed` : '\nall checks pass'); process.exit(bad ? 1 : 0); } }
