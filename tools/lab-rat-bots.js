// Bots of different skill play WIRE RAT (lab-rat/index.html) headless. No browser needed; needs @napi-rs/canvas for the
// pictures and the drawing check (NODE_PATH at a node_modules that has it).
//
//   node tools/lab-rat-bots.js [--seeds 60]      the table: how often each player saves the car, how long a round lasts
//   node tools/lab-rat-bots.js check             the same, and fails unless aiming clearly beats just flipping, the car can be both
//                                                saved and lost, rounds are a sane length, and no ball ever sticks
//   node tools/lab-rat-bots.js draw [--seeds 1]  draws EVERY frame of whole rounds, at four screen shapes, on a canvas that throws on a
//                                                bad value the way a real browser does, with a sound card that does the same
//   node tools/lab-rat-bots.js frames <dir>      pictures of each moment, upright and sideways
//
// THE PLAYERS (made up, not people)
//   idle      never touches a flipper        masher   both flippers nonstop, never looks
//   beginner  sees the ball late, misses a quarter of its chances     flipper  flips well, never aims
//   aimer     flips at the moment that sends the ball at the rat, or where he'll be, up to 17 ms early or late
//   rough aimer   the same, up to 58 ms early or late
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
let lib = null; try { lib = require('@napi-rs/canvas'); } catch (_) {}
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args.splice(i, 2)[1] : d; };

/* ---------- a browser that isn't one: a canvas and a sound card that throw on what a real one refuses ---------- */
const COL = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|#[0-9a-f]{8}|rgba?\(\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*(,\s*[\d.]+\s*)?\)|hsla?\([^NaN]*\))$/i;
function strictCtx(real) {
  const RAD = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5] }, bad = (m, a) => { throw new Error('canvas ' + m + '(' + a.map(String).join(', ') + ')'); }; let depth = 0;
  return new Proxy(real, {
    get(t, k) {
      if (k === '__depth') return depth;
      const v = t[k]; if (typeof v !== 'function') return v;
      return (...a) => {
        for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) bad(k, a);
        if (/^(moveTo|lineTo|arc|ellipse|translate|scale|rotate|fillRect|quadraticCurveTo|bezierCurveTo|createLinearGradient|createRadialGradient)$/.test(k)) for (const x of a) if (typeof x !== 'number' && typeof x !== 'boolean') bad(k, a);
        for (const i of RAD[k] || []) if (a[i] < 0) bad(k, a);
        if (k === 'save') depth++; if (k === 'restore' && --depth < 0) bad(k, a);
        const r = v.apply(t, a);
        if (/^create.*Gradient$/.test(k)) { const add = r.addColorStop.bind(r); r.addColorStop = (o, c) => { if (!(o >= 0 && o <= 1) || !COL.test(c)) bad('addColorStop', [o, c]); add(o, c); }; }
        return r;
      };
    },
    set(t, k, v) {
      if (typeof v === 'number' && !Number.isFinite(v)) bad('set ' + k, [v]);
      if ((k === 'fillStyle' || k === 'strokeStyle') && typeof v === 'string' && !COL.test(v)) bad('set ' + k, [v]);
      if (k === 'globalAlpha' && (v < 0 || v > 1)) bad('set ' + k, [v]); if (k === 'lineWidth' && !(v > 0)) bad('set ' + k, [v]);
      t[k] = v; return true;
    },
  });
}
class Audio {
  constructor() { this.sampleRate = 8000; this.state = 'running'; this.destination = {}; } get currentTime() { return Audio.now; } resume() {}
  param() { const ok = (v, t, up) => { if (!Number.isFinite(v) || !Number.isFinite(t) || t < 0 || (up && !(v > 0))) { Audio.bad.push([v, t]); throw new Error('audio param ' + v + ' at ' + t); } }; return { value: 0, setValueAtTime: (v, t) => ok(v, t), exponentialRampToValueAtTime: (v, t) => ok(v, t, true) }; }
  node() { Audio.made++; return { connect() {}, start() {}, stop() {}, frequency: this.param(), gain: this.param(), Q: this.param(), threshold: {}, ratio: {}, attack: {}, release: {} }; }
  createOscillator() { return this.node(); } createGain() { return this.node(); } createBiquadFilter() { return this.node(); } createDynamicsCompressor() { return this.node(); } createBufferSource() { return this.node(); }
  createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
}
Audio.now = 0; Audio.made = 0; Audio.bad = [];
function boot(Wp = 844, Hp = 390, draw = false) {
  const dir = path.join(ROOT, 'lab-rat'), html = fs.readFileSync(process.env.RAT_HTML || path.join(dir, 'index.html'), 'utf8');
  const inl = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), js = inl[inl.length - 1], on = {}, els = {};
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const real = draw && lib ? lib.createCanvas(Wp, Hp) : null, ctx = real ? strictCtx(real.getContext('2d')) : nop;
  const el = id => ({ id, hidden: false, style: {}, textContent: '', addEventListener(e, f) { on[id + ':' + e] = f; }, setPointerCapture() {}, focus() {} });
  els['#cv'] = real ? { getContext: () => ctx, set width(v) { real.width = v; }, set height(v) { real.height = v; }, style: {}, addEventListener() {} } : Object.assign(el('#cv'), { getContext: () => nop });
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: draw === 'small' ? .5 : 2, matchMedia: () => ({ matches: false }), AudioContext: Audio, addEventListener(e, f) { on['win:' + e] = f; }, screen: {}, requestAnimationFrame() {} });
  const store = {}; global.localStorage = { getItem: k => k in store ? store[k] : null, setItem(k, v) { store[k] = String(v); } };
  global.document = { createElement: () => el('x'), querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener(e, f) { on['doc:' + e] = f; }, hidden: false };
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node', vibrate() {} }, configurable: true });
  Object.defineProperty(global, 'performance', { value: { now: () => 0 }, configurable: true });
  global.BB_CORE_WASM = fs.readFileSync(path.join(ROOT, 'core', 'bruhcore.wasm'));
  for (const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)) (0, eval)(fs.readFileSync(path.join(dir, m[1].split('?')[0]), 'utf8'));
  (0, eval)('(function () {\n' + js + '\n})()');
  const T = window.__LAB; return Object.assign(T, { on, els, real, ctx, store });
}
const rngOf = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- the aimer's eye: play the real ball forward for every moment it could flip, and see which one meets the rat ---------- */
function look(T, side) {
  const { RS, FLIP, STEP, SUB } = T, ex = RS.ex, io = RS.io, b0 = T.balls[0], R = T.GAME.botInfo().rat, dt = STEP / SUB, bit = 1 << side, keep = FLIP.map(f => [f.a, f.w]); let best = null;
  const ratAt = t => { let x = R.x, y = R.y; if (R.st === 'run' && R.tgt) { const dx = R.tgt.x - x, dy = R.tgt.y - y, l = Math.hypot(dx, dy) || 1, go = Math.min(l, R.speed * t); x += dx / l * go; y += dy / l * go; } return [x, y]; };
  ex.bb_set_mover(0, -900, -900, 0, 0);
  for (let d = 0; d <= 44; d += 2) {
    const b = [b0.x, b0.y, b0.vx, b0.vy]; keep.forEach((f, i) => ex.bb_set_flip(i, f[0], f[1])); let near = 1e9, up = false, lost = false;
    for (let k = 0; k < d + 95; k++) {
      for (let i = 0; i < SUB; i++) { ex.bb_move_flippers(dt, k >= d && k < d + 20 ? bit : 0); for (let j = 0; j < 4; j++) io[j] = b[j]; io[4] = b0.r; ex.bb_step_ball(dt); for (let j = 0; j < 4; j++) b[j] = io[j]; }
      if (b[1] > T.H) { lost = true; break; } if (k > d && b[3] < -200) up = true;
      if (up) { const q = ratAt(k / 120), m = Math.hypot(b[0] - q[0], b[1] - q[1]); if (m < near) near = m; if (m < 14) break; }
    }
    const v = near + (lost ? 60 : 0) + d * .05; if (!best || v < best.v) best = { v, d, near };
  }
  return best;
}
/* ---------- a player: call act() once a step, before update ---------- */
function player(T, kind, seed) {
  const rnd = rngOf(seed * 7919 + 13), late = [0, 0], fl = [0, 0], cool = [0, 0], st = [{ m: 'idle' }, { m: 'idle' }]; let n = 0;
  return () => {
    n++; T.keys.L = T.keys.R = false; const b = T.balls[0]; if (!b || T.G.mode !== 'play') { st[0].m = st[1].m = 'idle'; return; }
    if (kind === 'idle') return; if (kind === 'masher') { T.keys.L = T.keys.R = n % 26 < 12; return; }
    T.FLIP.forEach((f, i) => {
      const key = i ? 'R' : 'L', mx = f.px + Math.cos(f.rest) * f.len * .55, my = f.py + Math.sin(f.rest) * f.len * .55, bd = Math.hypot(b.x - mx, b.y - my), sp = Math.hypot(b.vx, b.vy), S = st[i];
      if (kind === 'aimer' || kind === 'rough aimer') {   // it aims every flip, but its thumb is up to `slop` frames early or late
        const slop = kind === 'aimer' ? 2 : 7;
        if (S.m === 'shoot') { if (S.j >= S.k && S.j < S.k + 20) T.keys[key] = true; if (++S.j > S.k + 24) S.m = 'idle'; }
        else if (bd < 46 && b.vy > -50 && sp < 1400) { S.m = 'shoot'; S.j = 0; S.k = Math.max(0, look(T, i).d + Math.round((rnd() - .5) * 2 * slop)); }
        return;
      }
      const beg = kind === 'beginner', L0 = beg ? 7 : 2, L1 = beg ? 14 : 6, miss = beg ? .25 : .07;
      if (late[i] > 0) { if (--late[i] === 0) fl[i] = 10 + Math.floor(rnd() * 8); } else if (fl[i] > 0) { fl[i]--; T.keys[key] = true; if (!fl[i]) cool[i] = 8; } else if (cool[i] > 0) cool[i]--;
      else if (bd < 30 && b.vy > -50) { if (rnd() < miss) cool[i] = 30; else late[i] = L0 + Math.floor(rnd() * (L1 - L0 + 1)); }
    });
  };
}
function run(T, kind, seed, each) {
  T.GAME.seed = seed; T.startGame(); const act = player(T, kind, seed), F = T.STEP; let k = 0, still = 0, maxStill = 0, dull = 0, lastEv = 0, lastT = 0, playT = 0;
  for (; T.G.mode !== 'over'; k++) {
    if (k * F > 400) throw new Error('a round that never ends: ' + kind + ' ' + seed);
    act(); T.update(F); Audio.now += F; const b = T.balls[0], r = T.rat; if (T.G.mode === 'play') playT = T.G.time;
    if (![r.x, r.y, r.vx, r.vy, r.z].every(Number.isFinite) || r.x < -60 || r.x > T.W + 60) throw new Error('rat at ' + [r.x, r.y]); if (b && ![b.x, b.y].every(Number.isFinite)) throw new Error('ball NaN');
    if (b && Math.hypot(b.vx, b.vy) < 8 && !T.keys.L && !T.keys.R) { still += F; maxStill = Math.max(maxStill, still); } else still = 0;
    if (T.G.evN !== lastEv) { lastEv = T.G.evN; dull = Math.max(dull, T.G.time - lastT); lastT = T.G.time; } if (each) each(k);
  }
  const s = T.GAME.stats(), L = T.D.log; return { secs: playT, total: k * F, won: s.won, bonks: s.bonks, left: s.left, drains: s.drains, still: maxStill, dull, downed: L.filter(e => e.type === 'bonk' && e.was === 'daze').length, saves: L.filter(e => e.type === 'bonk' && e.was === 'chew').length };
}
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; }, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
function table(seeds) {
  const T = boot(), out = {};
  console.log('player      saved   secs 10/50/90%   bonks 10/50/90%  wires left  drains  bonks: at a wire, while down  | longest still, quiet');
  for (const kind of ['idle', 'masher', 'beginner', 'flipper', 'rough aimer', 'aimer']) {
    const rs = []; for (let s = 1; s <= seeds; s++) rs.push(run(T, kind, s * 101 + 7)); const c = k => rs.map(r => r[k]), t = (k, d = 0) => [.1, .5, .9].map(f => q(c(k), f).toFixed(d)).join('/');
    out[kind] = { won: mean(c('won').map(Number)), secs: q(c('secs'), .5), bonks: mean(c('bonks')), still: Math.max(...c('still')), rate: mean(c('bonks')) / mean(c('secs')) * 60 };
    console.log(kind.padEnd(12) + (100 * out[kind].won).toFixed(0).padStart(4) + '%   ' + t('secs').padEnd(16) + ' ' + t('bonks').padEnd(16) + mean(c('left')).toFixed(1).padStart(6) + mean(c('drains')).toFixed(1).padStart(10) + mean(c('saves')).toFixed(1).padStart(12) + mean(c('downed')).toFixed(1).padStart(8) + ('   | ' + Math.max(...c('still')).toFixed(1) + ', ' + q(c('dull'), .9).toFixed(1) + '   ' + out[kind].rate.toFixed(1) + ' bonks/min').padStart(20));
  }
  return out;
}
function draw(seeds) {
  if (!lib) throw new Error('needs @napi-rs/canvas'); const sizes = [[844, 390], [390, 844], [1280, 800], [820, 1180]], only = opt('size', null); let n = 0;
  if (only === null) {   // the four screens at once, each in a process of its own
    return void sizes.forEach((_, i) => { const c = require('child_process').spawn(process.execPath, [__filename, 'draw', '--seeds', String(seeds), '--size', String(i)], { stdio: 'inherit' }); c.on('exit', code => { if (code) process.exitCode = 1; }); });
  }
  for (const [w, h] of [sizes[+only]]) {
    const T = boot(w, h, 'small'); Audio.bad.length = 0; Audio.made = 0; T.on['#stage:pointerdown']({ clientX: 5, clientY: 5, preventDefault() {} });
    T.render(); const seen = {}; const need = (c, m) => { if (!c) throw new Error(`${w}x${h}: ${m}`); };
    for (let s = 1; s <= seeds; s++) for (const kind of ['rough aimer', 'beginner']) run(T, kind, s * 31, k => { if (k % 2) return; T.render(); n++; seen[T.rat.st] = 1; seen['mode ' + T.G.mode] = 1; if (T.ctx.__depth !== 0) throw new Error('save without restore in ' + T.rat.st); });
    // the buttons: over, again, pause, turn the phone, resume, quit
    need(!T.els['#over'].hidden && T.els['#title'].hidden, 'over card'); T.on['#againBtn:click'](); need(T.G.mode === 'play' && T.els['#over'].hidden, 'again');
    const tap = (x, y) => T.on['#stage:pointerdown']({ clientX: x, clientY: y, pointerId: 1, preventDefault() {} }), t0 = T.G.time;
    let now = 16; const tick = k => { for (let i = 0; i < k; i++) T.frame(now += 16); }; tick(20); need(T.G.time > t0, 'frame loop runs');
    tap(w * .25, h * .8); tick(4); need(T.FLIP[0].a < T.FLIP[0].rest - .3, 'left flipper on a touch'); T.on['#stage:pointerup']({ pointerId: 1 }); tick(20); need(Math.abs(T.FLIP[0].a - T.FLIP[0].rest) < .01, 'left flipper drops');
    tap(w * .75, h * .8); tick(4); need(T.FLIP[1].a > T.FLIP[1].rest + .3, 'right flipper on a touch'); T.on['#stage:pointerup']({ pointerId: 1 });
    tap(w - 30, h > w ? 52 : 30); need(!T.els['#pause'].hidden && T.G.paused, 'pause button'); const t1 = T.G.time; tick(10); need(T.G.time === t1, 'ran while paused');
    global.innerWidth = h; global.innerHeight = w; T.on['win:resize'](); tick(2); T.on['#resumeBtn:click'](); tick(60); need(T.G.time > t1, 'resume'); T.togglePause(); T.on['#quitBtn:click'](); need(!T.els['#title'].hidden && T.G.mode === 'title', 'quit'); tick(10);
    if (Audio.bad.length) throw new Error('bad sound values: ' + JSON.stringify(Audio.bad.slice(0, 3)));
    console.log(`${w}x${h}: ok, ${Audio.made} sound nodes, saw ${Object.keys(seen).sort().join(', ')}`);
  }
  console.log('  ' + n + ' frames drawn, none refused');
}
function frames(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const [w, h, tag] of [[844, 390, 'side'], [390, 844, 'up']]) {
    const T = boot(w, h, true), save = f => { T.render(); fs.writeFileSync(path.join(dir, tag + '-' + f + '.png'), T.real.toBuffer('image/png')); }, got = {}, once = (f, c) => { if (c && !got[f]) { got[f] = 1; save(f); } };
    const see = () => { const r = T.rat, d = T.D; once('hello', r.st === 'hello' && r.t > .7); once('run', r.st === 'run' && r.dash && r.t > .4 && d.bonks === 2); once('chew', r.st === 'chew' && r.t > 1.2); once('fly', r.st === 'fly' && r.t > .25 && d.bonks > 1); once('daze', r.st === 'daze' && r.t > .4 && d.bonks > 3); once('zap', r.st === 'zap' && r.t > .3 && r.t < .35); once('zap2', r.st === 'zap' && r.t > .36 && r.t < .4); once('burp', r.st === 'burp' && r.t > .5); once('laugh', r.st === 'laugh' && r.t > .3); once('one-dark', d.dark[0] + d.dark[1] > .95 && d.dark[0] + d.dark[1] < 1.1 && r.st === 'run' && r.dash); once('both-dark', d.dark[0] + d.dark[1] > 1.95 && r.st === 'chew'); once('mad', d.hp[2] <= 0 && d.honk > .2); once('engine', r.st === 'chew' && r.tgt === 4 && r.t > 1); once('leave', r.st === 'leave' && r.t > 1); once('full', r.st === 'full' && r.t > .8); once('late', d.bonks === 8 && r.st === 'run' && r.dash); };
    for (let s = 1; s <= 14; s++) run(T, s % 2 ? 'aimer' : 'beginner', s * 17, see); console.log(tag + ': ' + Object.keys(got).join(' '));
  }
}
const seeds = +opt('seeds', 0);
if (args[0] === 'draw') draw(seeds || 1); else if (args[0] === 'frames') frames(args[1]);
else {
  const o = table(seeds || 60);
  if (args[0] === 'check') {
    const need = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) process.exitCode = 1; };
    need(o.idle.won === 0 && o.masher.won < .3, 'doing nothing or mashing mostly loses the car'); need(o['rough aimer'].won > o.flipper.won + .25 && o.aimer.secs < o['rough aimer'].secs, 'aiming at the rat clearly beats just flipping'); need(o.flipper.won > o.beginner.won - .02, 'flipping well beats flipping badly');
    need(o.flipper.won > .1 && o.flipper.won < .7, 'the car can be saved and lost'); need(Object.values(o).every(r => r.secs > 20 && r.secs < 120), 'rounds last between 20 and 120 seconds'); need(Object.values(o).every(r => r.still < 3.2), 'no ball ever sticks');
  }
}
