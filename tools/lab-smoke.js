// Headless smoke test for the loop prototypes (lab-*/index.html). No browser needed.
// Setup once: cd tools && npm install @napi-rs/canvas   (or point NODE_PATH at a node_modules that has it)
//
//   node tools/lab-smoke.js [name ...] [--secs 180] [--out dir] [--seed 7]      (names: looper, freeze, inside, ride; none = all)
//       boots each page's script, plays it with a simple bot (holds to launch, flips when the ball nears a flipper,
//       and uses the table's own extra move if it has one), restarts when a run ends, and prints: exceptions, the
//       (LATE=n in the environment sets how many frames late it flips, 6 if not given)
//       longest time a ball sat still, runs finished, scores, which way balls drained, and the PNG frames it saved
//       (844 x 390 at 2x). Exit code 1 if anything threw or a ball sat still for more than 3.2 s.
//   node tools/lab-smoke.js fan <name> <out.png>
//       the SHOT FAN: a ball cradled on each flipper and let roll, flipped at every frame of its window, and a ball
//       rolling down each floor, drawn over the table: where the flippers can send a ball
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
let canvasLib = null; try { canvasLib = require('@napi-rs/canvas'); } catch (_) {}

function boot(name, Wp = 844, Hp = 390) {
  const dir = path.join(ROOT, 'lab-' + name), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const inl = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), js = inl[inl.length - 1];
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const cv = canvasLib ? canvasLib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop };
  cv.style = {}; cv.addEventListener = () => {};
  const el = id => ({ id, hidden: false, style: {}, textContent: '', addEventListener() {}, setPointerCapture() {}, focus() {} });
  const els = { '#cv': cv };
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({}), addEventListener() {}, screen: {}, requestAnimationFrame() {} });
  global.document = { createElement: () => el('x'), querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false };
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  Object.defineProperty(global, 'performance', { value: { now: () => 0 }, configurable: true });
  global.BB_CORE_WASM = fs.readFileSync(path.join(ROOT, 'core', 'bruhcore.wasm'));
  for (const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)) (0, eval)(fs.readFileSync(path.join(dir, m[1].split('?')[0]), 'utf8'));
  (0, eval)('(function () {\n' + js + '\n})()');
  const T = window.__LAB; T.cv = cv; T.els = els; return T;
}
function png(T, file) { if (!canvasLib) return; T.render(); fs.writeFileSync(file, T.cv.toBuffer('image/png')); }

function play(name, secs, out, seed) {
  const T = boot(name), F = T.STEP, G = T.G;
  let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const R = { name, exceptions: [], maxStill: 0, stillAt: null, runs: 0, scores: [], extras: [], frames: [], flips: 0, serves: 0, modes: {}, drains: { left: 0, middle: 0, right: 0 } };
  fs.mkdirSync(out, { recursive: true });
  png(T, path.join(out, name + '-title.png')); R.frames.push(name + '-title.png');
  T.startGame();
  const shots = new Set([2, 8, 20, 45, 75, 110, 150].map(s => Math.round(s * 120)).filter(k => k < secs * 120));
  const LATE = +(process.env.LATE || 6);
  let still = 0, hold = 0, wait = 0, fl = [0, 0], cool = [0, 0], late = [0, 0], both = 0, lastMode = '', modeT = 0;
  for (let k = 0; k < secs * 120; k++) {
    try {
      const b = T.balls[0];
      if (G.mode !== lastMode) { lastMode = G.mode; modeT = 0; if (!(G.mode in R.modes) && G.mode !== 'play' && G.mode !== 'serve' && G.mode !== 'over') shots.add(k + 54); } else modeT += F;   // a frame of every new kind of moment (a dive, a tally)
      R.modes[G.mode] = (R.modes[G.mode] || 0) + F;
      if (G.mode === 'over') { R.runs++; R.scores.push(G.score); R.extras.push(T.GAME.stats ? T.GAME.stats() : null); if (R.runs === 1) { png(T, path.join(out, name + '-over.png')); } T.startGame(); continue; }
      T.keys.L = T.keys.R = T.keys.P = false;
      if (G.mode === 'serve') {
        if (wait > 0) wait--; else if (hold > 0) { T.keys.P = true; if (--hold === 0) { wait = 2; R.serves++; } } else hold = 20 + Math.floor(rnd() * 70);
      } else if (b && G.mode === 'play') {
        T.FLIP.forEach((f, i) => {
          const mx = f.px + Math.cos(f.rest) * f.len * .55, my = f.py + Math.sin(f.rest) * f.len * .55;
          // it sees the ball near a flipper, and flips a moment later (LATE frames, like a person, not on the frame)
          if (late[i] > 0) { if (--late[i] === 0) { fl[i] = 10 + Math.floor(rnd() * 8); R.flips++; } }
          else if (fl[i] > 0) { fl[i]--; T.keys[i ? 'R' : 'L'] = true; if (fl[i] === 0) cool[i] = 8; }
          else if (cool[i] > 0) cool[i]--;
          else if (Math.hypot(b.x - mx, b.y - my) < 30 && b.vy > -50) late[i] = 1 + Math.floor(LATE * (.5 + rnd()));
        });
        if (T.GAME.bot) T.GAME.bot(T.keys, rnd);            // a table's own move (a catch, say) can take the flippers over
        if (both > 0) { both--; T.keys.P = true; }
        else if (T.GAME.botBoth && T.GAME.botBoth(rnd)) both = 3;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp < 8 && !b.hold) { still += F; if (still > R.maxStill) { R.maxStill = still; R.stillAt = [Math.round(b.x), Math.round(b.y)]; } } else still = 0;
      } else still = 0;
      if (modeT > 20 && G.mode !== 'play' && G.mode !== 'serve') throw new Error('stuck in mode ' + G.mode + ' for 20 s');
      const lb = T.balls[0], ly = lb && !lb.hold ? [lb.x, lb.y] : null;
      T.update(F);
      if (ly && T.balls[0] !== lb && ly[1] > T.H) R.drains[ly[0] < T.W / 2 - 60 ? 'left' : ly[0] > T.W / 2 + 60 ? 'right' : 'middle']++;   // which way it left: an outlane or between the flippers
      if (shots.has(k)) { const f = name + '-' + Math.round(k / 120) + 's' + (G.mode === 'play' || G.mode === 'serve' ? '' : '-' + G.mode) + '.png'; png(T, path.join(out, f)); R.frames.push(f); }
    } catch (e) { R.exceptions.push(String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); if (R.exceptions.length > 3) break; }
  }
  R.final = { mode: G.mode, score: G.score, stats: T.GAME.stats ? T.GAME.stats() : null };
  return R;
}

function fan(name, file) {
  const T = boot(name), F = T.STEP, G = T.G, paths = [];
  const put = (x, y, vx, vy) => { T.startGame(); if (T.GAME.botFree) T.GAME.botFree(); G.mode = 'play'; const b = T.balls[0] || (T.balls.push(T.mkBall(0, 0)), T.balls[0]); Object.assign(b, { x, y, vx, vy, hold: false }); T.keys.L = T.keys.R = T.keys.P = false; for (const f of T.FLIP) { f.a = f.rest; f.w = 0; } return b; };
  const run = (b, ctl, col) => { const p = [[b.x, b.y]]; let hit = 'none'; const n0 = T.circs.map(c => c.flash);
    for (let j = 0; j < 150; j++) { ctl(j); T.update(F); if (!T.balls.includes(b)) { hit = 'drain'; break; } p.push([b.x, b.y]); const i = T.circs.findIndex((c, i) => c.flash > n0[i] + .01); if (i >= 0) { hit = 'c' + i; break; } }
    T.keys.L = T.keys.R = false; paths.push({ p, col, hit }); return hit; };
  const tally = {};
  for (const side of [0, 1]) {
    const f = T.FLIP[side], key = side ? 'R' : 'L', s = side ? -1 : 1, t = {};
    for (let k = 2; k <= 90; k += 2) {
      const ca = Math.cos(f.up), sa = Math.sin(f.up), tt = .35 * f.len, r = f.r1 + (f.r2 - f.r1) * .35 + 8.3;
      const b = put(f.px + ca * tt + sa * r * s, f.py + sa * tt - ca * r * s, 0, 0);
      T.keys[key] = true; for (let i = 0; i < 72; i++) T.update(F); T.keys[key] = false;
      const h = run(b, j => { T.keys[key] = j >= k && j < k + 24; }, side ? 'rgba(91,192,235,.5)' : 'rgba(242,193,78,.5)'); t[h] = (t[h] || 0) + 1;
    }
    tally[key + ' cradle'] = t; const t2 = {};
    for (let k = 20; k <= 110; k += 2) {
      const b = put(f.px - s * 60, f.py - 44, 0, 0);
      const h = run(b, j => { T.keys[key] = j >= k && j < k + 24; }, side ? 'rgba(155,211,90,.35)' : 'rgba(255,123,84,.35)'); t2[h] = (t2[h] || 0) + 1;
    }
    tally[key + ' roll'] = t2;
  }
  T.startGame(); T.render();
  const c = T.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
  const S = Math.min(T.cv.width / T.W, T.cv.height / T.H), ox = (T.cv.width - T.W * S) / 2, oy = (T.cv.height - T.H * S) / 2;
  for (const q of paths) { c.beginPath(); q.p.forEach((p, i) => i ? c.lineTo(ox + p[0] * S, oy + p[1] * S) : c.moveTo(ox + p[0] * S, oy + p[1] * S)); c.strokeStyle = q.col; c.lineWidth = 1.5; c.stroke(); }
  fs.writeFileSync(file, T.cv.toBuffer('image/png'));
  for (const [k, t] of Object.entries(tally)) console.log(k.padEnd(9), Object.entries(t).sort((a, b) => b[1] - a[1]).map(([h, n]) => h + ' ' + n).join(' · '));
}

const args = process.argv.slice(2);
if (args[0] === 'fan') { fan(args[1], args[2]); return; }
if (args[0] === '--child') { const R = play(args[1], +args[2], args[3], +args[4]); console.log('\u0001' + JSON.stringify(R)); return; }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const secs = +opt('--secs', 180), out = opt('--out', path.join(require('os').tmpdir(), 'bruhball-lab-frames')), seed = +opt('--seed', 7);
const names = args.length ? args : fs.readdirSync(ROOT).filter(d => /^lab-/.test(d) && fs.existsSync(path.join(ROOT, d, 'index.html'))).map(d => d.slice(4));
let bad = 0;
for (const n of names) {
  const r = cp.spawnSync(process.execPath, [__filename, '--child', n, secs, out, seed], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const line = (r.stdout || '').split('\n').find(l => l[0] === '\u0001');
  if (!line) { console.log(n + ': CRASHED\n' + (r.stderr || r.stdout).split('\n').slice(0, 12).join('\n')); bad++; continue; }
  const R = JSON.parse(line.slice(1));
  console.log(`${n}: ${secs}s · exceptions ${R.exceptions.length} · longest still ${R.maxStill.toFixed(2)}s${R.stillAt ? ' at ' + R.stillAt : ''} · runs finished ${R.runs} · scores ${R.scores.join(', ') || '-'} · flips ${R.flips} · serves ${R.serves} · drains: left outlane ${R.drains.left}, middle ${R.drains.middle}, right outlane ${R.drains.right}`);
  console.log('   time in each mode: ' + Object.entries(R.modes).map(([k, v]) => k + ' ' + v.toFixed(0) + 's').join(', '));
  if (R.extras.length) console.log('   runs: ' + JSON.stringify(R.extras).slice(0, 400));
  console.log('   now: ' + JSON.stringify(R.final).slice(0, 300));
  console.log('   frames: ' + R.frames.map(f => path.join(out, f)).join(' '));
  for (const e of R.exceptions) console.log('   EXCEPTION ' + e);
  if (R.exceptions.length || R.maxStill > 3.2) bad++;
}
process.exit(bad ? 1 : 0);
