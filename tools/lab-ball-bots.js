// Bot players for the BALL CAM lab prototype (lab-ball/index.html). No browser needed.
//   node tools/lab-ball-bots.js [--seeds 30] [--cap 400] [--bots idle,masher,novice,decent,expert]
//       runs the page's own game block (<script id="sim">) with players of different skill over many seeds and prints
//       how the runs went: length, score, time per ball, hops, super launches, ramps, jackpots, how balls drained,
//       the longest stretch with nothing happening, and how often a hop decided whether the ball lived.
//   xvfb-run -a node tools/lab-ball-bots.js smoke
//       boots the whole page (three.js on headless-gl, a stand-in DOM) at 390x844, 844x390, 1280x720 and 1000x300,
//       plays runs through the page's own tap path, pause, game over and run-it-back, resizes mid-run, and fails on any
//       exception or NaN. Needs the `gl` and `@napi-rs/canvas` packages on NODE_PATH and an X display (xvfb-run).
//   xvfb-run -a node tools/lab-ball-bots.js frames <outdir>
//       plays an expert run and saves PNG frames drawn by the page's own draw block (3D + HUD) at 390x844 and 844x390.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'lab-ball', 'index.html'), 'utf8');
const block = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('no block ' + id); return m[1]; };
const G = new Function(block('sim') + '\nreturn { TUNE, TABLE, makeSim, cloneSim, step, hop, grounded };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 120;
process.on('uncaughtException', e => { console.error('ERROR: ' + (e && e.stack || e).toString().split('\n').map(l => l.slice(0, 240)).slice(0, 8).join('\n')); process.exit(1); });
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const sideFor = (S, mx) => { const lx = -Math.sin(S.yaw); return mx * lx > 0 ? -1 : 1; };   // which half of the screen moves the ball toward world x sign mx
function sim(S, secs, plan) {   // roll a copy forward; plan: [[time, side], ...] taps relative to now. Returns what happened
  const c = G.cloneSim(S), s0 = c.score, b0 = c.balls, n = Math.round(secs / DT); let pi = 0, sup = 0;
  for (let i = 0; i < n; i++) {
    while (plan && pi < plan.length && plan[pi][0] <= i * DT) { G.hop(c, plan[pi][1]); pi++; }
    G.step(c, DT); for (const e of c.ev) if (e.k === 'super') sup++; c.ev.length = 0;
    if (c.balls < b0 || c.over) return { dead: true, at: i * DT, pts: c.score - s0, pips: c.pips, sup };
  }
  return { dead: false, at: secs, pts: c.score - s0, pips: c.pips, sup, y: c.b.y, vy: c.b.vy };
}
const value = o => (o.dead ? -1e6 + o.at * 1000 : 0) + o.pts + o.pips * 180 + o.sup * 400 + (o.dead ? 0 : Math.min(o.y, 30) * 8);
const BOTS = {
  idle: () => () => null,
  masher: (r) => { let w = .3; return (S) => { if ((w -= DT) > 0) return null; w = .15 + r() * .4; return r() < .5 ? -1 : 1; }; },
  novice: (r) => { let w = -1, side = 0, flipSeen = -9; return (S) => {   // sees trouble late, hops toward the nearer flipper, sometimes the wrong way
    const b = S.b;
    if (S.lastFlipT > flipSeen) { flipSeen = S.lastFlipT; if (r() < .25) { w = .1 + r() * .2; side = r() < .5 ? -1 : 1; } }
    if (w >= 0) { if ((w -= DT) > 0) return null; w = -1; return side; }
    if (b.vy < -4 && b.y < 15 && b.y > 5 && G.grounded(S) && S.pips > 0) {
      const t = (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * G.TUNE.gSlope * (b.y - 4)))) / G.TUNE.gSlope, xl = b.x + b.vx * t;
      if (Math.abs(xl) < 2.4 || Math.abs(xl) > 7.4) { const tgt = Math.abs(xl) < 2.4 ? (xl < 0 ? -3.2 : 3.2) : (xl < 0 ? -4 : 4); let mx = Math.sign(tgt - b.x) || 1; if (r() < .25) mx = -mx;
        side = sideFor(S, mx); w = .3 + r() * .25; } }
    return null; }; },
  decent: (r, stats) => { let w = 0, pend = 0, pendT = -1, flipSeen = -9; return (S) => {   // checks what happens if it does nothing; if that drains, finds a hop that doesn't; tries for supers
    if (pendT >= 0) { if ((pendT -= DT) > 0) return null; pendT = -1; return pend; }
    if (S.lastFlipT > flipSeen) { flipSeen = S.lastFlipT; if (r() < .6) { pend = r() < .5 ? -1 : 1; pendT = .04 + r() * .14; return null; } }
    if ((w -= DT) > 0) return null; w = .1; const b = S.b; if (b.vy > 2 || b.y > 22 || S.pips <= 0) return null;
    const stay = sim(S, 1.2); if (!stay.dead) return null;
    const opts = [-1, 1].map(sd => ({ sd, o: sim(S, 1.2, [[.12, sd]]) })).filter(x => !x.o.dead);
    if (stats) { stats.dec++; if (opts.length) stats.saved++; }
    if (!opts.length) return null; pend = opts[(r() * opts.length) | 0].sd; pendT = .12; return null; }; },
  expert: (r, stats) => { let w = 0, flipSeen = -9; return (S) => {   // looks ahead 1.6 s at each choice (wait, hop left, hop right, double hops) and takes the best; supers when they pay
    if (S.lastFlipT > flipSeen && S.t - S.lastFlipT < .02) { flipSeen = S.lastFlipT; const a = sim(S, 1.6), sp = sim(S, 1.6, [[0, 1]]); if (value(sp) >= value(a)) return 1; }
    if ((w -= DT) > 0) return null; w = .08; const b = S.b; if (b.vy > 6 && b.y < 30) return null;
    const plans = [null, [[0, -1]], [[0, 1]], [[0, -1], [.25, -1]], [[0, 1], [.25, 1]]];
    const res = plans.map(p => sim(S, 1.6, p)); let bi = 0; for (let i = 1; i < res.length; i++) if (value(res[i]) > value(res[bi]) + 60) bi = i;
    if (stats && res[0].dead) { stats.dec++; if (res.some(x => !x.dead)) stats.saved++; }
    return bi ? plans[bi][0][1] : null; }; },
};
function run(bot, seed, cap, stats, onFrame) {
  const S = G.makeSim(seed), act = BOTS[bot](rng(seed * 7919 + 13), stats);
  const R = { len: 0, score: 0, quiet: 0, ballLen: [] }; let lastEv = 0, ballStart = 0, queued = [];
  const LIVE = { pop: 1, sling: 1, target: 1, ramp: 1, cup: 1, flip: 1, super: 1, launch: 1, cupOpen: 1, save: 1 };
  while (!S.over && S.t < cap) {
    const a = act(S); if (a) G.hop(S, a);
    G.step(S, DT);
    for (const e of S.ev) { if (LIVE[e.k] || e.k === 'hop') { if (S.wait <= 0) R.quiet = Math.max(R.quiet, S.t - lastEv); lastEv = S.t; }
      if (e.k === 'drain') { R.ballLen.push(S.t - ballStart); } if (e.k === 'launch' && S.saveT > 0) ballStart = S.t; }
    if (S.wait > 0) lastEv = S.t;
    if (onFrame) onFrame(S); S.ev.length = 0;
    if (!isFinite(S.b.x + S.b.y + S.b.z + S.yaw)) throw new Error('NaN at ' + S.t);
  }
  R.len = S.t; R.score = S.score; R.st = S.st; R.over = S.over;
  return R;
}
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };

/* ---------- three.js + headless-gl helpers for smoke and frames ---------- */
function glKit(w, h) {
  const createGL = require('gl'), gl = createGL(w, h, { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('headless-gl gave no context (run under xvfb-run -a)');
  global.THREE = require(path.join(ROOT, 'lab-vendor', 'three.min.js'));
  const canvas = { width: w, height: h, style: {}, addEventListener() {}, removeEventListener() {}, getContext: (k) => (k === 'webgl' || k === 'experimental-webgl') ? gl : null };
  try { Object.defineProperty(gl, 'canvas', { value: canvas, configurable: true }); } catch (_) { gl.canvas = canvas; }
  return { gl, canvas };
}
function glToCanvas(gl, w, h, lib) {   // read the GL buffer into a 2D canvas (flipped right way up)
  const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const cv = lib.createCanvas(w, h), ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  ctx.putImageData(img, 0, 0); return { cv, ctx };
}

if (args[0] === 'smoke') {
  const lib = require('@napi-rs/canvas');
  const out = args[1]; if (out) fs.mkdirSync(out, { recursive: true });
  for (const [Wp, Hp, dp] of [[390, 844, 2], [844, 390, 2], [1280, 720, 1], [1000, 300, 2]]) {
    const { gl, canvas } = glKit(Wp * dp, Hp * dp), hudCv = lib.createCanvas(Wp * dp, Hp * dp); hudCv.addEventListener = () => {}; hudCv.style = {};
    const els = { '#gl': canvas, '#hud': hudCv }, handlers = {}, el = id => ({ id, hidden: false, disabled: false, style: {}, textContent: '', addEventListener(k, f) { handlers[id + ':' + k] = f; }, focus() {} });
    let errs = 0;
    Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: dp, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ paddingTop: '0px', paddingLeft: '0px' }),
      addEventListener(k, f) { handlers['win:' + k] = f; }, screen: {}, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} }, performance: { now: () => 0 } });
    global.document = { querySelector: s => els[s] || (els[s] = el(s)), querySelectorAll: () => [], addEventListener() {}, hidden: false, documentElement: {} };
    Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
    const origErr = console.error; console.error = (...a) => { errs++; origErr(...a); };
    (0, eval)('(function () {\n' + block('sim') + block('draw') + block('ui') + '\n})()');
    const T = window.__LAB; if (!T.sc) throw new Error('3D scene did not build');
    const chk = () => { const S = T.S; if (!isFinite(S.b.x + S.b.y + S.b.z + S.yaw + S.score)) throw new Error('NaN in sim'); const p = T.sc.cam.position; if (!isFinite(p.x + p.y + p.z)) throw new Error('NaN camera'); };
    if (!els['#over'].hidden || els['#title'].hidden) throw new Error('title card not showing');
    for (let i = 0; i < 240; i++) T.tick(T.STEP); T.render(1 / 60); chk();
    if (out) fs.writeFileSync(path.join(out, `ball-smoke-title-${Wp}x${Hp}.png`), glToCanvas(gl, Wp * dp, Hp * dp, lib).cv.toBuffer('image/png'));
    handlers['#playBtn:click'](); if (T.G.mode !== 'play') throw new Error('play did not start');
    const r = rng(Wp + Hp); let runs = 0, steps = 0, hops = 0, renders = 0, turned = false;
    while (runs < 2 && steps++ < 120 * 900) {
      if (T.G.mode === 'over') { if (els['#over'].hidden) throw new Error('over card hidden'); runs++; handlers['#againBtn:click'](); if (T.G.mode !== 'play' || T.S.t > 0) throw new Error('run it back failed'); continue; }
      if (steps === 400) { handlers['#pauseBtn:click'](); if (els['#pause'].hidden) throw new Error('pause card hidden'); const t0 = T.S.t; T.tick(T.STEP); if (T.S.t !== t0) throw new Error('ran while paused'); T.render(0); handlers['#resumeBtn:click'](); }
      if (steps === 900 && !turned) { turned = true; global.innerWidth = Hp; global.innerHeight = Wp; handlers['win:resize'](); T.render(1 / 60); chk(); global.innerWidth = Wp; global.innerHeight = Hp; handlers['win:resize'](); }
      if (steps % 50 === 0 && r() < .6) { const cnt = () => T.S.st.hops + T.S.st.noHop + T.S.st.supers + T.S.st.saves + T.S.st.drains.length, before = cnt(); const left = r() < .5;
        handlers['#stage:pointerdown']({ clientX: left ? Wp * .2 : Wp * .8, clientY: Hp * .6, preventDefault() {} }); T.tick(T.STEP);
        if (cnt() > before || T.S.hopHold || T.S.wait > 0 || T.S.hold > 0 || T.S.over) hops++; else throw new Error('tap did nothing: ' + JSON.stringify({ mode: T.G.mode, paused: T.G.paused, t: T.S.t, over: T.S.over, st: T.S.st, q: T.S.hopQ, taps: T.taps })); }
      T.tick(T.STEP); if (steps % 60 === 0) { T.render(1 / 60); renders++; chk(); }
    }
    if (runs < 2) throw new Error('runs did not end');
    handlers['#pauseBtn:click'](); handlers['#quitBtn:click'](); if (els['#title'].hidden) throw new Error('quit did not return to title');
    handlers['#playBtn:click'](); for (let i = 0; i < 100; i++) T.tick(T.STEP); handlers['#pauseBtn:click'](); handlers['#soundBtn:click'](); handlers['#resumeBtn:click'](); T.render(1 / 60); chk();
    console.error = origErr; if (errs) throw new Error(errs + ' console errors');
    console.log(`smoke ${Wp}x${Hp} @${dp}x: ok, ${runs} runs ended, ${hops} taps landed, ${renders} frames drawn, ${steps} steps`);
  }
  process.exit(0);
}
if (args[0] === 'frames') {
  const lib = require('@napi-rs/canvas'), out = args[1] || '.'; fs.mkdirSync(out, { recursive: true });
  for (const [name, cw, ch] of [['port', 390, 844], ['land', 844, 390]]) {
    const dp = 2, W = cw * dp, H = ch * dp, { gl, canvas } = glKit(W, H);
    const D = new Function(block('sim') + block('draw') + '\nreturn { makeFx, fxFeed, fxStep, makeScene, updateScene, drawHud, makeSim, step };')();
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    const sc = D.makeScene(renderer), V = { cw: W, ch: H, dpr: dp, safeTop: 0, safeLeft: 0, safeBot: 0, hint: true };
    const save = (S, fx, tag, now) => { D.updateScene(sc, S, fx, now, 1 / 60, cw, ch); renderer.render(sc.scene, sc.cam); const { cv, ctx } = glToCanvas(gl, W, H, lib), hc = lib.createCanvas(W, H); D.drawHud(hc.getContext('2d'), S, V, fx, now, sc); ctx.drawImage(hc, 0, 0);
      const f = path.join(out, `ball-${name}-${tag}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); console.log(f); };
    { const S = D.makeSim(7), fx = D.makeFx(); for (let i = 0; i < 300; i++) { D.step(S, DT); D.fxFeed(fx, S.ev.splice(0), S); D.fxStep(fx, DT); if (i % 2 === 0) D.updateScene(sc, S, fx, i * DT, 2 * DT, cw, ch); } save(S, fx, 'title', 2.5); }
    const fx = D.makeFx(); let shots = { pop: 0, super: 0, ramp: 0, cup: 0, flip: 0, hop: 0, cupOpen: 0 }, next = 3, k = 0;
    const want = { pop: 1, super: 2, ramp: 1, cup: 1, flip: 1, hop: 1, cupOpen: 1 }, delay = [];
    run('expert', 11, 120, null, S => { D.fxFeed(fx, S.ev, S); D.fxStep(fx, DT); k++; if (k % 2 === 0) D.updateScene(sc, S, fx, S.t, 2 * DT, cw, ch);
      for (const e of S.ev) if (want[e.k] && shots[e.k] < want[e.k] && S.t > 2) { shots[e.k]++; delay.push([S.t + (e.k === 'pop' ? .12 : e.k === 'hop' ? .15 : .08), e.k + shots[e.k]]); }
      for (let i = delay.length - 1; i >= 0; i--) if (S.t >= delay[i][0]) { save(S, fx, delay[i][1], S.t); delay.splice(i, 1); }
      if (S.t >= next) { save(S, fx, 't' + next, S.t); next = next < 10 ? 10 : next + 30; } });
  }
  process.exit(0);
}
if (args[0] === 'cam') {   // does the ball stay on screen, and how hard does the view turn? (uses the page's own camera code, no GL needed)
  global.THREE = require(path.join(ROOT, 'lab-vendor', 'three.min.js'));
  const D = new Function(block('sim') + block('draw') + '\nreturn { makeFx, makeScene, updateScene, project };')();
  for (const [name, cw, ch] of [['portrait 390x844', 390, 844], ['landscape 844x390', 844, 390], ['short wide 1000x300', 1000, 300]]) for (const bot of ['masher', 'expert']) {
    let frames = 0, off = 0, edge = 0, maxRate = 0, rates = [], flips = 0, lowY = 0; const pt = [0, 0];
    for (let sd = 1; sd <= (bot === 'expert' ? 3 : 8); sd++) { const sc = D.makeScene(null), fx = D.makeFx(); let k = 0, lastYaw = null, yawHist = [], lastCut = -1;
      run(bot, sd * 31 + 5, 150, null, S => { if (++k % 2) return; D.updateScene(sc, S, fx, S.t, 2 * DT, cw, ch); if (S.wait > 0 || S.hold > 0 || S.cut !== lastCut) { lastYaw = null; yawHist.length = 0; lastCut = S.cut; if (S.wait > 0 || S.hold > 0) return; } frames++;
        if (!D.project(sc, S.b.x, S.b.y, S.b.z + G.TUNE.r, pt) || pt[0] < 0 || pt[0] > cw || pt[1] < 0 || pt[1] > ch) { off++; if (process.env.OFFDBG && off % 10 == 1) console.log('off', S.b.x.toFixed(1), S.b.y.toFixed(1), S.b.z.toFixed(1), S.yaw.toFixed(2), pt.map(v => v | 0)); } else if (pt[0] < cw * .1 || pt[0] > cw * .9 || pt[1] < ch * .1) edge++;
        if (pt[1] > ch * .82) lowY++;
        if (lastYaw !== null) { let d = S.yaw - lastYaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const r = Math.abs(d) / (2 * DT); rates.push(r); maxRate = Math.max(maxRate, r); }
        lastYaw = S.yaw; yawHist.push(S.yaw); if (yawHist.length > 60) { let d = S.yaw - yawHist.shift(); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) > 2.1) { flips++; yawHist.length = 0; } } }); }
    rates.sort((a, b) => a - b);
    console.log(`${name.padEnd(20)} ${bot.padEnd(6)} ball off screen ${(off / frames * 100).toFixed(1)}%  near an edge ${(edge / frames * 100).toFixed(1)}%  under the pips ${(lowY / frames * 100).toFixed(1)}%  turn rate p50/p95/max ${rates[rates.length >> 1].toFixed(2)}/${rates[Math.floor(rates.length * .95)].toFixed(2)}/${maxRate.toFixed(2)} rad/s  smooth turns over 120deg in 1s ${(flips / (frames / 60) * 60).toFixed(1)}/min`);
  }
  process.exit(0);
}
const seeds = +opt('seeds', 30), cap = +opt('cap', 400), bots = opt('bots', 'idle,masher,novice,decent,expert').split(',');
console.log(`seeds ${seeds}, cap ${cap}s`);
for (const bn of bots) {
  const st = { dec: 0, saved: 0 }, rs = [], t0 = Date.now(), ns = bn === 'expert' ? Math.min(seeds, +opt('eseeds', seeds)) : seeds;
  for (let s = 1; s <= ns; s++) rs.push(run(bn, s * 101 + 7, cap, st));
  const L = rs.map(r => r.len), tot = rs.reduce((a, r) => a + r.len, 0), sum = k => rs.reduce((a, r) => a + r.st[k], 0), dr = {};
  for (const r of rs) for (const d of r.st.drains) dr[d] = (dr[d] || 0) + 1;
  const bl = rs.flatMap(r => r.ballLen);
  console.log(`${bn.padEnd(7)} len p10/med/p90 ${q(L, .1).toFixed(0)}/${q(L, .5).toFixed(0)}/${q(L, .9).toFixed(0)}s  ball med ${bl.length ? q(bl, .5).toFixed(0) : '-'}s  score med ${q(rs.map(r => r.score), .5)} p90 ${q(rs.map(r => r.score), .9)}  capped ${rs.filter(r => !r.over).length}`);
  console.log(`        per min: hops ${(sum('hops') / tot * 60).toFixed(1)} empty taps ${(sum('noHop') / tot * 60).toFixed(1)} supers ${(sum('supers') / tot * 60).toFixed(1)} flips ${(sum('flips') / tot * 60).toFixed(1)} pops ${(sum('pops') / tot * 60).toFixed(1)} ramps ${(sum('ramps') / tot * 60).toFixed(2)} targets ${(sum('targets') / tot * 60).toFixed(1)}  jackpots/run ${(sum('cups') / rs.length).toFixed(2)}  saves/run ${(sum('saves') / rs.length).toFixed(2)}`);
  console.log(`        drains ${JSON.stringify(dr)}  quiet max ${Math.max(...rs.map(r => r.quiet)).toFixed(1)}s med ${q(rs.map(r => r.quiet), .5).toFixed(1)}s` + (st.dec ? `  doomed moments ${st.dec}, a hop saved it ${(st.saved / st.dec * 100).toFixed(0)}%` : '') + `  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
