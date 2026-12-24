// Bots of different skill play INSIDE (lab-inside/index.html) headless, over many seeds, and this prints how a run
// unfolds. No browser needed; needs @napi-rs/canvas only for the frames (NODE_PATH at a node_modules that has it).
//
//   node tools/lab2-inside-sim.js [--seeds 40] [--cap 600]      the table of numbers (cap: longest run, in game seconds)
//   node tools/lab2-inside-sim.js frames <dir>                  a few PNG frames of every biome, the dive and the menus
//
// THE BOTS
//   novice    sees the ball late (8 to 14 frames), misses a quarter of its chances, and mashes both flippers now and then
//   decent    flips the near flipper 2 to 6 frames after the ball reaches it, misses 7% of its chances; never aims
//   expert    catches a slow ball on a raised flipper, then lets it roll and flips on the frame that sends it at what it
//             wants (timings measured once on an empty table), a frame or so off like a person. It comes with a plan:
//               dive    shoots a core the moment they open
//               clear   lights every target first, then dives
//               mixed   dives early while shallow (levels 1 and 2), clears first once deeper
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let canvasLib = null; try { canvasLib = require('@napi-rs/canvas'); } catch (_) {}

function boot(Wp = 844, Hp = 390) {
  const dir = path.join(ROOT, 'lab-inside'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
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
const T = boot(), F = T.STEP, G = T.G;
function png(file) { if (!canvasLib) return; T.render(); fs.writeFileSync(file, T.cv.toBuffer('image/png')); }
const rngOf = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- the expert's aim: where a cradled ball goes for every flip timing, measured on an empty table ---------- */
function aimTable() {
  const tab = [[], []];
  for (const side of [0, 1]) {
    const f = T.FLIP[side], key = side ? 'R' : 'L', s = side ? -1 : 1;
    for (let k = 2; k <= 80; k++) {
      T.GAME.seed = 1; T.startGame();
      const st = T.makeLevel('SURFACE', 1, 'aim', []); st.locks = []; st.lit = []; st.pops = []; st.cores = []; st.open = true; T.setLevel(st);
      const ca = Math.cos(f.up), sa = Math.sin(f.up), tt = .35 * f.len, r = f.r1 + (f.r2 - f.r1) * .35 + 8.3;
      const b = T.mkBall(f.px + ca * tt + sa * r * s, f.py + sa * tt - ca * r * s); T.balls.push(b);
      T.keys.L = T.keys.R = false; T.keys[key] = true; for (let i = 0; i < 72; i++) T.update(F); T.keys[key] = false;
      const p = []; let up = false;
      for (let j = 0; j < k + 100; j++) { T.keys[key] = j >= k && j < k + 24; T.update(F); if (!T.balls.includes(b)) break; if (j >= k) { if (b.y < 215) up = true; if (up) { if (b.y > 225) break; p.push([b.x, b.y]); } } }
      T.keys[key] = false;
      if (p.length > 6) tab[side].push({ k, p });
    }
  }
  return tab;
}
// the best flip timing from this side for a spot: the one whose path comes closest to it on the way up
function aimAt(tab, side, x, y) {
  let best = null;
  for (const e of tab[side]) { if (e.k < 14) continue; let d = 1e9; for (let i = 0; i < e.p.length && i < 70; i++) { const q = e.p[i], dd = Math.hypot(q[0] - x, q[1] - y); if (dd < d) d = dd; } if (!best || d < best.d) best = { k: e.k, d }; }
  return best;
}

/* ---------- one run ---------- */
function run(kind, plan, seed, cap, TAB, shots) {
  const rnd = rngOf(seed * 7919 + 13);
  T.GAME.seed = seed; T.startGame();
  const R = { secs: 0, score: 0, max: 0, dives: 0, kicks: 0, clears: 0, dead: 0, longestGap: 0, ev: 0, anim: 0, still: 0, capped: false, seq: [], opens: 0, choiceOpens: 0, leaks: 0, earlyDives: 0, byBiome: {}, exc: null };
  const fl = [0, 0], cool = [0, 0], late = [0, 0], st8 = [{ m: 'idle' }, { m: 'idle' }];
  let lastEv = 0, lastEvT = 0, still = 0, mash = 0; const pk = [false, false];
  const bio = b => R.byBiome[b] || (R.byBiome[b] = { secs: 0, arrive: 0, visit: 0, kick: 0, clear: 0, dive: 0, earlyDive: 0 });
  let k = 0, logI = 0;
  try {
    for (; G.mode !== 'over'; k++) {
      if (k * F > cap) { R.capped = true; break; }
      const info = T.GAME.botInfo(), bs = T.balls;
      if (G.mode !== 'play') R.anim += F; else bio(info.biome).secs += F;
      if (info.ev !== lastEv) { lastEv = info.ev; lastEvT = k * F; } else if (G.mode === 'play') { const gap = k * F - lastEvT; if (gap > 2) R.dead += F; if (gap > R.longestGap) R.longestGap = gap; } else lastEvT = k * F;
      T.keys.L = T.keys.R = false;
      if (G.mode === 'play' && bs.length) {
        T.FLIP.forEach((f, i) => {
          const key = i ? 'R' : 'L', mx = f.px + Math.cos(f.rest) * f.len * .55, my = f.py + Math.sin(f.rest) * f.len * .55;
          let b = null, bd = 1e9; for (const q of bs) { const d = Math.hypot(q.x - mx, q.y - my); if (d < bd) { bd = d; b = q; } }
          const S = st8[i], sp = Math.hypot(b.vx, b.vy);
          if (kind === 'expert' && bs.length === 1) {
            if (S.m === 'hold') {
              T.keys[key] = true; S.t++;
              if (S.t > 300) { S.m = "idle"; cool[i] = 6; }
              else if (sp < 30 && bd < 40) { if (++S.q > 10) {
                global.DBG && DBG("cradle");
                const wantClear = plan === 'clear' || (plan === 'mixed' && info.depth >= 3);
                let tg = [];
                if (info.open && !info.cool && (info.cleared || !wantClear || !info.targets.length)) tg = info.cores; else if (info.targets.length) tg = info.targets; else tg = info.cores;
                if (info.maw && tg === info.targets && rnd() < .35) tg = [info.maw];
                let pick = null; for (const t of tg) { const a = aimAt(TAB, i, t.x, t.y); if (!pick || a.d < pick.d) pick = a; }
                if (pick && pick.d < 26) { S.m = 'shoot'; S.j = 0; S.k = Math.max(1, pick.k + Math.round((rnd() - .5) * 2.4)); }
                else { S.m = 'shoot'; S.j = 0; S.k = 8 + Math.floor(rnd() * 40); }   // nothing in reach from this side: send it across
              } } else S.q = 0;
            } else if (S.m === 'shoot') { if (S.j >= S.k && S.j < S.k + 24) T.keys[key] = true; if (++S.j > S.k + 30) { S.m = 'idle'; cool[i] = 4; } }
            else if (cool[i] > 0) cool[i]--;
            else if (bd < 30 && b.vy > -50) {
              const outside = Math.abs(b.x - T.W / 2) > Math.abs(mx - T.W / 2) - 4;
              if (sp < 330 && outside) { S.m = "hold"; S.t = 0; S.q = 0; T.keys[key] = true; global.DBG && DBG("hold"); }
              else if (rnd() < .03) cool[i] = 30; else { S.m = 'shoot'; S.j = 0; S.k = 1 + Math.floor(rnd() * 2); }
            }
            return;
          }
          const L0 = kind === 'novice' ? 8 : kind === 'expert' ? 1 : 2, L1 = kind === 'novice' ? 14 : kind === 'expert' ? 3 : 6, miss = kind === 'novice' ? .25 : kind === 'decent' ? .07 : .03;
          if (late[i] > 0) { if (--late[i] === 0) fl[i] = 10 + Math.floor(rnd() * 8); }
          else if (fl[i] > 0) { fl[i]--; T.keys[key] = true; if (fl[i] === 0) cool[i] = 8; }
          else if (cool[i] > 0) cool[i]--;
          else if (bd < 30 && b.vy > -50) { if (rnd() < miss) cool[i] = 30; else late[i] = L0 + Math.floor(rnd() * (L1 - L0 + 1)); }
        });
        if (kind === 'novice') { if (mash > 0) { mash--; T.keys.L = T.keys.R = true; } else if (rnd() < .004) mash = 10; }
        const b = bs[0], sp = Math.hypot(b.vx, b.vy);
        if (sp < 8 && !T.keys.L && !T.keys.R) { still += F; if (still > R.still) R.still = still; } else still = 0;
      } else { st8[0].m = st8[1].m = 'idle'; still = 0; }
      if ((T.keys.L && !pk[0]) || (T.keys.R && !pk[1])) lastEvT = k * F; pk[0] = T.keys.L; pk[1] = T.keys.R;   // a flip is something to do, too
      T.update(F);
      const log = T.D.log;
      for (; logI < log.length; logI++) { const e = log[logI], B = bio(e.biome);
        if (e.type === 'arrive') { B.visit++; if (!e.up) { B.arrive++; R.seq.push(e.biome); } }
        else if (e.type === 'kick') B.kick++;
        else if (e.type === 'leak') { if (e.last) R.leaks++; }
        else if (e.type === 'clear') B.clear++;
        else if (e.type === 'open') { R.opens++; if (e.lit < e.of) R.choiceOpens++; }
        else if (e.type === 'dive') { B.dive++; if (!e.cleared) { B.earlyDive++; R.earlyDives++; } } }
      if (shots && shots.has(k)) shots.get(k)();
    }
  } catch (e) { R.exc = String(e && e.stack || e).split('\n').slice(0, 4).join(' | '); }
  const s = T.GAME.stats();
  Object.assign(R, { secs: k * F, score: G.score, max: s.max, dives: s.dives, kicks: s.kicks, clears: s.clears, ev: G.evN, distinct: new Set(R.seq).size });
  return R;
}

/* ---------- reporting ---------- */
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
const pct = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : 0; };
function table(seeds, cap) {
  const TAB = aimTable();
  console.log('aim table: ' + TAB.map((t, i) => (i ? 'right ' : 'left ') + t.length + ' timings').join(', '));
  const bots = [['novice', ''], ['decent', ''], ['expert', 'dive'], ['expert', 'clear'], ['expert', 'mixed']], all = {};
  console.log('\nbot            runs  secs med (p10-p90)   depth med/max  dives  kicks(crack) clears  score med     ev/min  dead%  longest gap  choices/min  distinct biomes  capped  still');
  for (const [kind, plan] of bots) {
    const rs = []; for (let s = 1; s <= seeds; s++) rs.push(run(kind, plan, s * 101 + 7, cap, TAB));
    const name = (kind + (plan ? ':' + plan : '')).padEnd(14); all[name.trim()] = rs;
    const exc = rs.filter(r => r.exc); if (exc.length) console.log('  EXCEPTIONS ' + exc.length + ': ' + exc[0].exc);
    const play = rs.map(r => r.secs - r.anim);
    console.log(name + String(rs.length).padStart(5) + ('  ' + med(rs.map(r => r.secs)).toFixed(0) + ' (' + pct(rs.map(r => r.secs), .1).toFixed(0) + '-' + pct(rs.map(r => r.secs), .9).toFixed(0) + ')').padEnd(20) +
      ('  ' + med(rs.map(r => r.max)) + '/' + Math.max(...rs.map(r => r.max))).padEnd(15) + mean(rs.map(r => r.dives)).toFixed(1).padStart(6) + mean(rs.map(r => r.kicks)).toFixed(1).padStart(7) + ('(' + mean(rs.map(r => r.leaks)).toFixed(1) + ')').padStart(6) + mean(rs.map(r => r.clears)).toFixed(1).padStart(8) +
      String(med(rs.map(r => r.score))).padStart(11) + (mean(rs.map(r => r.ev)) / (mean(rs.map(r => r.secs)) / 60)).toFixed(0).padStart(11) + (100 * mean(rs.map(r => r.dead)) / mean(play)).toFixed(1).padStart(7) + Math.max(...rs.map(r => r.longestGap)).toFixed(1).padStart(11) +
      ((mean(rs.map(r => r.choiceOpens + r.dives))) / (mean(rs.map(r => r.secs)) / 60)).toFixed(1).padStart(13) + mean(rs.map(r => r.distinct)).toFixed(1).padStart(13) + String(rs.filter(r => r.capped).length).padStart(11) + Math.max(...rs.map(r => r.still)).toFixed(1).padStart(7));
  }
  // how different two runs are: the first three tables of each run, compared pair by pair
  for (const name of ['decent', 'expert:mixed']) {
    const rs = all[name], firsts = {}; let same1 = 0, same3 = 0, n = 0;
    for (const r of rs) firsts[r.seq[0]] = (firsts[r.seq[0]] || 0) + 1;
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { n++; if (rs[i].seq[0] === rs[j].seq[0]) same1++; if (rs[i].seq.length >= 3 && rs[j].seq.length >= 3 && rs[i].seq.slice(0, 3).join() === rs[j].seq.slice(0, 3).join()) same3++; }
    console.log(`\n${name}: first table of a run: ${Object.entries(firsts).map(([b, c]) => b + ' ' + c).join(', ')}`);
    console.log(`   two runs start on the same table ${(100 * same1 / n).toFixed(0)}% of the time; share the same first three tables ${(100 * same3 / n).toFixed(1)}%`);
    console.log('   three runs: ' + rs.slice(0, 3).map(r => r.seq.slice(0, 7).join(' > ')).join('   |   '));
  }
  // every biome, per bot: how long a visit lasts, how it ends
  console.log('\nper biome (tables entered; seconds a visit, counting visits after a kick-out; share of visits that end in a kick-out; share of tables cleared; share of dives made before the table was cleared)');
  for (const name of ['novice', 'decent', 'expert:mixed']) {
    const agg = {}; for (const r of all[name]) for (const [b, v] of Object.entries(r.byBiome)) { const a = agg[b] || (agg[b] = { secs: 0, arrive: 0, visit: 0, kick: 0, clear: 0, dive: 0, earlyDive: 0 }); for (const q in v) a[q] += v[q]; }
    console.log('  ' + name); for (const b of [...T.POOL, 'SURFACE']) { const a = agg[b]; if (!a) continue; const v = Math.max(1, a.visit), n = Math.max(1, b === 'SURFACE' ? all[name].length : a.arrive); console.log('    ' + b.padEnd(9) + String(a.arrive).padStart(5) + (a.secs / v).toFixed(1).padStart(7) + 's   ends in a kick-out ' + (100 * a.kick / v).toFixed(0).padStart(3) + '%   tables cleared ' + (100 * a.clear / n).toFixed(0).padStart(3) + '%   dives made before clearing ' + (100 * a.earlyDive / Math.max(1, a.dive)).toFixed(0).padStart(3) + '%'); }
  }
  console.log('\ndoes the plan change the outcome (expert, same seeds): score med  dive ' + med(all['expert:dive'].map(r => r.score)) + ' · clear ' + med(all['expert:clear'].map(r => r.score)) + ' · mixed ' + med(all['expert:mixed'].map(r => r.score)) +
    '   run secs med  dive ' + med(all['expert:dive'].map(r => r.secs)).toFixed(0) + ' · clear ' + med(all['expert:clear'].map(r => r.secs)).toFixed(0) + ' · mixed ' + med(all['expert:mixed'].map(r => r.secs)).toFixed(0));
}
function frames(out) {
  fs.mkdirSync(out, { recursive: true }); const TAB = aimTable(), saved = [];
  const save = n => { const f = path.join(out, 'inside-' + n + '.png'); png(f); saved.push(f); };
  T.toTitle(); save('title');
  // a run from the start: the opening dive, and some moments on the way
  const shots = new Map([[40, () => save('dive')], [120 * 6, () => save('run-6s')], [120 * 25, () => save('run-25s')], [120 * 60, () => save('run-60s')]]);
  run('expert', 'mixed', 4242, 70, TAB, shots);
  // every biome at level 3, played by the decent bot for a while
  for (const b of T.POOL) {
    T.GAME.seed = 99; T.startGame(); const st = T.makeLevel(b, 3, 'frame', ['SURFACE']); st.mir = false; T.setLevel(st);
    T.balls.push(T.mkBall(120, 180));
    const rnd = rngOf(5), fl = [0, 0];
    for (let k = 0; k < 120 * 14; k++) {
      if (G.mode !== 'play') break; T.keys.L = T.keys.R = false; const q = T.balls[0];
      if (q) T.FLIP.forEach((f, i) => { const mx = f.px + Math.cos(f.rest) * f.len * .55, my = f.py + Math.sin(f.rest) * f.len * .55; if (fl[i] > 0) { fl[i]--; T.keys[i ? 'R' : 'L'] = true; } else if (Math.hypot(q.x - mx, q.y - my) < 26 && q.vy > -50 && rnd() < .5) fl[i] = 12; });
      T.update(F);
      if (k === 120 * 5 || k === 120 * 11) save(b.toLowerCase() + '-' + (k / 120) + 's');
    }
  }
  console.log(saved.join('\n'));
}
if (require.main !== module) { module.exports = { T, F, G, aimTable, aimAt, run, png, rngOf }; return; }
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
if (args[0] === 'frames') frames(args[1] || path.join(require('os').tmpdir(), 'inside-frames'));
else { const tune = opt('--tune', ''); if (tune) Object.assign(T.TUNE, JSON.parse(tune)); table(+opt('--seeds', 40), +opt('--cap', 600)); }
