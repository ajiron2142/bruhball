// Bot players for the LAST SECOND lab prototype (lab-last/index.html). No browser needed for the numbers.
//   node tools/lab-last-bots.js [--seeds 40] [--cap 300] [--bots idle,masher,novice,decent,expert]
//       runs the page's own game block (<script id="sim">) with players of different skill over many seeds and prints:
//       run length, score, jumps a minute, share of jumps that were close calls / razors, longest chain, what killed
//       them (and whether they were stranded with nobody worth jumping to), the longest gap between jumps and how
//       much of the run was spent sitting in a body with more than 2.5 s left.
//   xvfb-run -a node tools/lab-last-bots.js smoke [outdir]
//       boots the whole page with a stand-in DOM and a real WebGL context (headless-gl, needs NODE_PATH with gl and
//       @napi-rs/canvas) at 390x844, 844x390, 1280x720 and 1000x300; plays runs through the page's own tap path,
//       pause, game over and run it back; resizes mid-run; fails on any exception or NaN. Saves title and mid-run PNGs.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'lab-last', 'index.html'), 'utf8');
const block = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('no block ' + id); return m[1]; };
const G = new Function(block('sim') + '\nreturn { TUNE, makeSim, step, jump, reachable, canReach, pickNear, worldScale };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 120;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

function future(S, c) {   // how many people c can reach that will outlive c by a bit
  let n = 0; for (const o of S.ps) { if (!o.alive || o === c || o === S.me) continue; const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz <= G.TUNE.R * G.TUNE.R && o.t > c.t + .25) n++; } return n;
}
const BOTS = {
  idle: () => () => null,
  masher: (r) => { let w = .4; return (S, dt) => { if ((w -= dt) > 0) return null; w = .3 + r() * .5; const a = r() * 6.283, d = r() * G.TUNE.R, m = S.me;
    const p = G.pickNear(S, m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, 3.5); return p ? p.id : null; }; },
  novice: (r) => { let w = -1, trig = .8 + r() * .5; return (S, dt) => {   // notices late-ish, reacts slowly, picks anyone
    if (w < 0) { if (S.me.t < trig) w = .3 + r() * .25; return null; }
    if ((w -= dt) > 0) return null; w = -1; trig = .7 + r() * .6;
    if (r() < .12) return null;   // fat-fingered it
    const f = G.reachable(S); if (!f.length) return null; return f[(r() * f.length) | 0].id; }; },
  decent: (r) => { let w = -1; return (S, dt) => {   // waits for the slow-down, goes to whoever has the most time
    if (w < 0) { if (S.me.t < .36) w = .12 + r() * .08; return null; }
    if ((w -= dt) > 0) return null; w = -1;
    const f = G.reachable(S); if (!f.length) return null; let best = f[0]; for (const p of f) if (p.t > best.t) best = p; return best.id; }; },
  expert: (r, st) => { let w = -1, aim = .1; return (S, dt) => {   // leaves at the razor's edge, picks bodies that keep the chain going
    const f = G.reachable(S); if (!f.length) return null; const m = S.me;
    let best = null, bs = -1e9, outlive = 0;
    for (const c of f) { if (c.t > m.t + .15) outlive++; const s = (c.t < .3 ? -50 : 0) + Math.min(c.t, 2.2) * 1.2 - Math.max(0, c.t - 3) * .4 + future(S, c) * .7 + (c.t < m.t ? -1 : 0); if (s > bs) { bs = s; best = c; } }
    const rescue = !outlive && best.t > .3 && best.t < m.t;   // everyone in reach dies before me: get out while someone is still there
    if (w < 0) { if (m.t < aim || (rescue && best.t < m.t - .2)) { w = .05 + r() * .04; } return null; }
    if ((w -= dt) > 0) return null; w = -1; aim = .08 + r() * .05; if (st) st.dec++; return best.id; }; },
};
function run(bot, seed, cap, onFrame) {
  const S = G.makeSim(seed), st = { dec: 0 }, act = BOTS[bot](rng(seed * 7919 + 13), st);
  const R = { len: 0, score: 0, jumps: 0, close: 0, razor: 0, chain: 0, by: 'cap', stranded: false, gap: 0, dull: 0, deaths: 0, reachMin: 99 };
  let lastJump = 0, reachSum = 0, n = 0;
  while (!S.over && S.rt < cap) {
    const id = act(S, DT); if (id != null) G.jump(S, id);
    G.step(S, DT); n++;
    if (S.me.t > 2.5) R.dull += DT;
    const rc = G.reachable(S).length; reachSum += rc;
    for (const e of S.ev) { if (e.k === 'jump') { R.gap = Math.max(R.gap, S.rt - lastJump); lastJump = S.rt; } if (e.k === 'die' && !e.you) R.deaths++;
      if (e.k === 'die' && e.you) { const f = G.reachable(S); R.stranded = !S.ps.some(p => p.alive && p !== S.me && G.canReach(S, p)); } }
    if (onFrame) onFrame(S); S.ev.length = 0;
    if (!isFinite(S.me.x) || !isFinite(S.t) || S.ps.some(p => !isFinite(p.x) || !isFinite(p.t))) throw new Error('NaN at ' + S.t);
  }
  if (!S.over) R.gap = Math.max(R.gap, S.rt - lastJump);
  Object.assign(R, { len: S.rt, wt: S.t, score: S.score, jumps: S.jumps, close: S.close, razor: S.razor, chain: S.bestStreak, by: S.over ? ['piano', 'firework', 'roof', 'bus'][S.killer] : 'cap', reachAvg: reachSum / n });
  return R;
}

function smoke(outdir) {   // the whole page, a stand-in DOM, a real WebGL context from headless-gl
  const { createCanvas, ImageData } = require('@napi-rs/canvas'), createGL = require('gl');
  const handlers = {}, sizes = [[390, 844], [844, 390], [1280, 720], [1000, 300]];
  global.window = global;
  Object.assign(global, { innerWidth: 390, innerHeight: 844, devicePixelRatio: 2, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ paddingTop: '0px' }), screen: {}, requestAnimationFrame() {},
    localStorage: { getItem: () => null, setItem() {} }, addEventListener(k, f) { handlers['win:' + k] = f; } });
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node', platform: 'Linux', maxTouchPoints: 0 }, configurable: true });
  (0, eval)(fs.readFileSync(path.join(ROOT, 'lab-vendor', 'three.min.js'), 'utf8'));
  if (!global.THREE) throw new Error('three did not load');
  if (outdir) fs.mkdirSync(outdir, { recursive: true });
  const frames = [];
  for (const [Wp, Hp] of sizes) {
    global.innerWidth = Wp; global.innerHeight = Hp;
    const gl = createGL(Wp * 2, Hp * 2, { preserveDrawingBuffer: true, antialias: false }); if (!gl) throw new Error('no WebGL (run under xvfb-run)');
    const rz = gl.getExtension('STACKGL_resize_drawingbuffer'); let cw = Wp * 2, ch = Hp * 2;
    const cv = { style: {}, addEventListener() {}, removeEventListener() {}, getContext: (k) => k === 'webgl' || k === 'experimental-webgl' ? gl : null,
      get width() { return cw; }, set width(v) { cw = v; rz.resize(cw, ch); }, get height() { return ch; }, set height(v) { ch = v; rz.resize(cw, ch); } };
    try { Object.defineProperty(gl, 'canvas', { value: cv, configurable: true }); } catch (_) { gl.canvas = cv; }
    const hudCv = createCanvas(Wp * 2, Hp * 2);
    const el = id => ({ id, hidden: false, disabled: false, style: {}, textContent: '', addEventListener(k, f) { handlers[id + ':' + k] = f; }, focus() {} });
    const els = { '#cv': cv, '#hud': hudCv };
    global.document = { querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false, documentElement: {} };
    for (const k of Object.keys(handlers)) delete handlers[k];
    (0, eval)('(function () {\n' + block('sim') + block('draw') + block('ui') + '\n})()');
    const T = window.__LAB, cam = () => T.gfx.cam;
    if (!T.gfx) throw new Error('renderer did not start');
    const check = (where) => { const S = T.S, c = cam().position; if (!isFinite(c.x + c.y + c.z)) throw new Error('camera NaN ' + where);
      for (const p of S.ps) if (!isFinite(p.x + p.y + p.z + p.t)) throw new Error('person NaN ' + where);
      for (const r of T.fx.rags) for (const v of r.p) if (!isFinite(v)) throw new Error('ragdoll NaN ' + where);
      if (!isFinite(S.score)) throw new Error('score NaN ' + where); };
    const shot = (name) => { if (!outdir) return; T.render(); const w = cv.width, h = cv.height, buf = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      const out = createCanvas(w, h), g = out.getContext('2d'), img = new ImageData(w, h); for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      g.putImageData(img, 0, 0); g.drawImage(hudCv, 0, 0); const f = path.join(outdir, `last-${Wp}x${Hp}-${name}.png`); fs.writeFileSync(f, out.toBuffer('image/png')); frames.push(f); };
    const tapPerson = (p) => { const v = new THREE.Vector3(p.x, p.y + 1.1, p.z).project(cam()); const sx = (v.x + 1) / 2 * T.gfx.W, sy = (1 - v.y) / 2 * T.gfx.H;
      handlers['#stage:pointerdown']({ clientX: sx + 9, clientY: sy - 7, preventDefault() {} }); };
    if (els['#title'].hidden || !els['#over'].hidden) throw new Error('title card not showing');
    for (let i = 0; i < 360; i++) T.tick(T.STEP); T.render(); check('title'); shot('title');
    handlers['#playBtn:click']();
    let runs = 0, steps = 0, landed = 0, wrong = 0, shots = 0, deathShot = false; const r = rng(Wp);
    while (runs < 3 && steps++ < 120 * 600) {
      const S = T.S;
      if (T.G.mode === 'over') { if (els['#over'].hidden) throw new Error('over card hidden'); runs++; handlers['#againBtn:click'](); if (T.G.mode !== 'play') throw new Error('run it back did not start'); continue; }
      if (steps === 300) { handlers['#pauseBtn:click'](); if (els['#pause'].hidden) throw new Error('pause card hidden'); const t0 = S.t; T.tick(T.STEP); T.tick(T.STEP); if (S.t !== t0) throw new Error('ran while paused'); handlers['#resumeBtn:click'](); if (T.G.paused) throw new Error('did not resume'); }
      if (steps === 900) { global.innerWidth = Hp; global.innerHeight = Wp; handlers['win:resize'](); if (T.gfx.W !== Hp) throw new Error('resize ignored'); T.render(); check('turned'); }
      if (steps === 1500) { global.innerWidth = 1000; global.innerHeight = 300; handlers['win:resize'](); T.render(); check('short'); }
      if (steps === 2100) { global.innerWidth = Wp; global.innerHeight = Hp; handlers['win:resize'](); }
      // play through the page's own tap path: leave late, to the one with most time; give up after a while so runs end
      const quit = S.rt > 25 + runs * 10;
      if (!quit && !S.over && S.me.t < .1 + r() * .08 && S.cd <= 0) { let best = null; for (const p of S.ps) if (p.alive && p !== S.me && Math.hypot(p.x - S.me.x, p.z - S.me.z) <= 8 && (!best || p.t > best.t)) best = p;
        if (best) { const before = S.me.id; tapPerson(best); T.tick(T.STEP); if (S.me.id !== before) { landed++; if (S.me.id !== best.id) wrong++; } continue; } }
      if (steps % 200 === 0 && r() < .3) handlers['#stage:pointerdown']({ clientX: r() * Wp, clientY: r() * Hp, preventDefault() {} });   // random taps anywhere
      T.tick(T.STEP);
      if (steps % 20 === 0) { T.render(); check('step ' + steps); }
      if (runs === 0 && shots < 2 && (steps === 1300 || steps === 2700)) { shots++; shot('mid' + shots); }
      if (S.over && !deathShot && T.G.overT > .9) { deathShot = true; shot('death'); }
    }
    if (runs < 3) throw new Error('runs did not end');
    if (wrong > landed * .1) throw new Error('taps went to the wrong person: ' + wrong + '/' + landed);
    handlers['#againBtn:click'](); for (let i = 0; i < 200; i++) T.tick(T.STEP); shot('again'); handlers['#pauseBtn:click'](); handlers['#quitBtn:click'](); if (els['#title'].hidden) throw new Error('quit did not return to title');
    console.log(`smoke ${Wp}x${Hp}: ok, 3 runs, ${landed} taps landed (${wrong} on someone else), ${steps} steps, 3 resizes`);
  }
  for (const f of frames) console.log(f);
}
module.exports = { G, BOTS, run, block, html };
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };

if (require.main === module && args[0] === 'smoke') { smoke(args[1]); process.exit(0); }
else if (require.main === module) {
  const seeds = +opt('seeds', 40), cap = +opt('cap', 300), bots = opt('bots', 'idle,masher,novice,decent,expert').split(',');
  console.log(`seeds ${seeds}, cap ${cap}s real time`);
  for (const b of bots) {
    const rs = [], t0 = Date.now(); for (let s = 1; s <= seeds; s++) rs.push(run(b, s * 101 + 7, cap));
    const L = rs.map(r => r.len), by = {}; let strand = 0; for (const r of rs) { by[r.by] = (by[r.by] || 0) + 1; if (r.stranded) strand++; }
    const tot = rs.reduce((a, r) => a + r.len, 0), sum = k => rs.reduce((a, r) => a + r[k], 0);
    console.log(`${b.padEnd(7)} len p10/med/p90 ${q(L, .1).toFixed(0)}/${q(L, .5).toFixed(0)}/${q(L, .9).toFixed(0)}s  score med ${q(rs.map(r => r.score), .5)} p90 ${q(rs.map(r => r.score), .9)}  jumps/min ${(sum('jumps') / tot * 60).toFixed(1)}  close ${(sum('close') / Math.max(1, sum('jumps')) * 100).toFixed(0)}% razor ${(sum('razor') / Math.max(1, sum('jumps')) * 100).toFixed(0)}%  chain med ${q(rs.map(r => r.chain), .5)} max ${Math.max(...rs.map(r => r.chain))}`);
    console.log(`        died by ${JSON.stringify(by)} stranded ${strand}/${rs.length}  longest gap med ${q(rs.map(r => r.gap), .5).toFixed(1)} max ${Math.max(...rs.map(r => r.gap)).toFixed(1)}s  sitting >2.5s left ${(sum('dull') / tot * 100).toFixed(0)}%  in reach avg ${(sum('reachAvg') / rs.length).toFixed(1)}  others died/min ${(sum('deaths') / tot * 60).toFixed(0)}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
}
