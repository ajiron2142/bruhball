// Bot players for the Built Against You lab prototype (lab-built/index.html). No browser needed.
//   node tools/lab-built-bots.js [--seeds 30] [--cap 360] [--bots idle,masher,novice,decent,expert] [--aspect 2.16]
//       runs the page's own game block (<script id="sim">) with players of different skill over many seeds and
//       prints how runs went: length, score, kills, swaps, old bodies put down, biggest build, time spent low,
//       what ended the run, the longest dull gap, and the health left behind at each swap.
//   node tools/lab-built-bots.js smoke [outdir]
//       boots the whole page with a stand-in DOM at 390x844, 844x390, 1280x720 and 1000x300, plays runs through the
//       page's own pointer path (drags to walk, taps to swap), pause, game over and run-it-back, resizes mid-run, and
//       fails on any exception or NaN. Saves a title frame per shape if outdir is given.
//   node tools/lab-built-bots.js frames <outdir>
//       plays one expert run per shape and saves PNG frames drawn by the page's own <script id="draw"> block.
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'lab-built', 'index.html'), 'utf8');
const block = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('no block ' + id); return m[1]; };
const G = new Function(block('sim') + '\nreturn { TUNE, KIND, makeSim, step, swap, pickTarget, inField, build };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 120;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mobs = S => S.b.filter(b => b.alive && b.mind === 'mob' && G.inField(S, b));
const exes = S => S.b.filter(b => b.alive && b.mind === 'ex');
function crowdAt(S, x, y, R) { let c = 0; for (const o of S.b) { if (!o.alive || o === S.me) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < R) c += (R - d) * (o.mind === 'ex' ? 2 : o.kind === 2 ? 1.4 : 1); } return c; }
// a potential field: pushed off enemies, walls and shots; pulled to chips, and (optionally) to a weak old body
function field(S, o) {
  const me = S.me; let fx = 0, fy = 0;
  for (const b of S.b) { if (!b.alive || b === me) continue; const dx = me.x - b.x, dy = me.y - b.y, d = Math.max(1, Math.hypot(dx, dy) - b.r - me.r);
    let w = b.mind === 'ex' ? o.exW * (1 + b.up[1] * .5) : b.kind === 2 ? 1.6 : 1; if (b.daze > 0) w *= .3; if (o.spikes && me.up[1] >= 2 && b.mind === 'mob' && b.kind === 1) w *= .35;
    const k = w * o.R * o.R / (d * d + 200); fx += dx / (d + me.r) * k; fy += dy / (d + me.r) * k; }
  if (o.shots) for (const s of S.sh) { if (s.mine) continue; const rx = me.x - s.x, ry = me.y - s.y, sp = Math.hypot(s.vx, s.vy), ux = s.vx / sp, uy = s.vy / sp, al = rx * ux + ry * uy; if (al < 0 || al > 260) continue; const px = rx - ux * al, py = ry - uy * al, pd = Math.hypot(px, py) || 1; if (pd > 40) continue; const k = 2.2 * (1 - pd / 40); fx += px / pd * k; fy += py / pd * k; }
  const m = 120; if (me.x < m) fx += (m - me.x) / m * o.wall; if (me.y < m) fy += (m - me.y) / m * o.wall; if (me.x > S.W - m) fx -= (me.x - S.W + m) / m * o.wall; if (me.y > S.H - m) fy -= (me.y - S.H + m) / m * o.wall;
  fx += (S.W / 2 - me.x) * o.center; fy += (S.H / 2 - me.y) * o.center;
  if (o.chips && S.ch.length) { let best = null, bs = -1e9; for (const c of S.ch) { const s = (o.pref ? o.pref[c.type] : 0) * 120 - Math.hypot(c.x - me.x, c.y - me.y) - crowdAt(S, c.x, c.y, 120) * .5; if (s > bs) { bs = s; best = c; } } const dx = best.x - me.x, dy = best.y - me.y, d = Math.hypot(dx, dy) || 1; fx += dx / d * o.chips; fy += dy / d * o.chips; }
  if (o.hunt) { const t = o.hunt; const dx = t.x - me.x, dy = t.y - me.y, d = Math.hypot(dx, dy) || 1, want = 200; const k = (d - want) / 120; fx += dx / d * Math.max(-1, Math.min(1.6, k)); fy += dy / d * Math.max(-1, Math.min(1.6, k)); }
  return [fx, fy];
}
// look-ahead kiting: try 16 headings, guess where everyone will be in a moment, keep the heading with the most room
function kite(S, o) {
  const me = S.me, sp = me.sp, H = [.35, .8]; let best = 0, bs = -1e18;
  const foes = S.b.filter(b => b.alive && b !== me && Math.hypot(b.x - me.x, b.y - me.y) < 520);
  for (let i = 0; i <= 16; i++) { const a = i * Math.PI / 8, ux = i === 16 ? 0 : Math.cos(a), uy = i === 16 ? 0 : Math.sin(a); let sc = 0;
    for (const h of H) { const px = me.x + ux * sp * h, py = me.y + uy * sp * h, m = me.r + 10;
      if (px < m || py < m || px > S.W - m || py > S.H - m) sc -= 4000;
      const wm = 150, wd = Math.min(px, py, S.W - px, S.H - py); if (wd < wm) sc -= (wm - wd) * (wm - wd) * .12;
      for (const b of foes) { const dx = me.x - b.x, dy = me.y - b.y, d = Math.hypot(dx, dy) || 1, bsp = b.mind === 'ex' ? b.sp * .8 : b.kind === 1 ? 150 : b.sp, mv = b.daze > 0 ? 0 : Math.min(d, bsp * h);
        const qx = b.x + dx / d * mv, qy = b.y + dy / d * mv, dd = Math.max(1, Math.hypot(px - qx, py - qy) - b.r - me.r);
        let w = b.mind === 'ex' ? (o.hunt === b ? .3 : 1.3) : b.kind === 2 ? 1.8 : 1; if (me.up[1] >= 2 && b.mind === 'mob' && b.kind === 1) w *= .4;
        sc -= w * 9000 / (dd * dd + 300) * (h === H[0] ? 1.6 : 1); }
      for (const s2 of S.sh) { if (s2.mine) continue; const qx = s2.x + s2.vx * h, qy = s2.y + s2.vy * h; const dd = Math.hypot(px - qx, py - qy); if (dd < 50) sc -= (50 - dd) * 30; } }
    const px = me.x + ux * sp * .8, py = me.y + uy * sp * .8;
    if (S.ch.length) { let cb = 1e9; for (const c of S.ch) cb = Math.min(cb, Math.hypot(c.x - px, c.y - py) - (o.pref ? o.pref[c.type] * 60 : 0)); sc -= cb * 1.2; }
    if (o.hunt) { const d = Math.hypot(o.hunt.x - px, o.hunt.y - py); sc -= Math.abs(d - 230) * 1.5; }
    for (const g of S.gm) { const d = Math.hypot(g.x - px, g.y - py); if (d < 120) sc += (120 - d) * .15; }
    if (sc > bs) { bs = sc; best = i; } }
  if (best === 16) { S.in.x = S.in.y = 0; } else { S.in.x = Math.cos(best * Math.PI / 8); S.in.y = Math.sin(best * Math.PI / 8); }
}
function setIn(S, f, gain) { const m = Math.hypot(f[0], f[1]); if (m < .04) { S.in.x = S.in.y = 0; return; } const s = Math.min(1, m * gain) / m; S.in.x = f[0] * s; S.in.y = f[1] * s; }
function bestTarget(S, o) {
  let best = null, bs = -1e9; const me = S.me, ex = exes(S);
  for (const b of mobs(S)) { let s = -crowdAt(S, b.x, b.y, 210) + Math.min(420, dist(b, me)) * .4 + (b.kind === 2 ? o.brute : 0);
    for (const e of ex) { const d = dist(e, b); if (d < 300) s -= (300 - d) * (1 + G.build(e)) * o.exAvoid; }
    const m = 90; if (b.x < m || b.y < m || b.x > S.W - m || b.y > S.H - m) s -= 120;
    if (s > bs) { bs = s; best = b; } }
  return best;
}
const BOTS = {
  idle: () => () => null,
  masher: (r) => { let w = 0, tw = .6; return (S) => { if ((w -= DT) <= 0) { w = .3 + r() * .5; const a = r() * 6.283; S.in.x = Math.cos(a); S.in.y = Math.sin(a); }
    if ((tw -= DT) <= 0) { tw = .5 + r(); return [r() * S.W, r() * S.H, 60]; } return null; }; },
  novice: (r) => { let w = -1, jit = 0, ja = 0; return (S) => {   // runs from whatever is nearest, wobbling; swaps late, at anyone, a bit off
    const me = S.me; let near = null, nd = 1e9; for (const b of S.b) { if (!b.alive || b === me) continue; const d = dist(b, me); if (d < nd) { nd = d; near = b; } }
    if ((jit -= DT) <= 0) { jit = .4 + r() * .6; ja = (r() - .5) * 1.6; }
    if (near && nd < 260) { const a = Math.atan2(me.y - near.y, me.x - near.x) + ja; S.in.x = Math.cos(a) * .85; S.in.y = Math.sin(a) * .85; } else { S.in.x *= .9; S.in.y *= .9; }
    if (me.x < 60 || me.x > S.W - 60) S.in.x = (S.W / 2 - me.x) > 0 ? .8 : -.8; if (me.y < 60 || me.y > S.H - 60) S.in.y = (S.H / 2 - me.y) > 0 ? .8 : -.8;
    if (w < 0) { if (me.hp <= Math.max(1, me.maxHp * .25) && S.charge >= 1) w = .35 + r() * .5; return null; }
    if ((w -= DT) > 0) return null; w = -1; const f = mobs(S); if (!f.length) return null; const e = f[(r() * f.length) | 0]; return [e.x + (r() - .5) * 90, e.y + (r() - .5) * 90, 60]; }; },
  decent: (r) => { let w = -1; const o = { R: 150, exW: 2, wall: 1.6, center: .0012, chips: 1.4, shots: false, pref: null }; return (S) => {
    setIn(S, field(S, o), 1.4);
    const me = S.me;
    if (w < 0) { if (me.hp <= me.maxHp * .35 && S.charge >= 1) w = .15 + r() * .15; return null; }
    if ((w -= DT) > 0) return null; w = -1; const e = bestTarget(S, { brute: 160, exAvoid: .3 }); return e ? [e.x + (r() - .5) * 24, e.y + (r() - .5) * 24, 46] : null; }; },
  expert: (r) => { let w = 0; const o = { R: 165, exW: 2.4, wall: 1.8, center: .0016, chips: 1.6, shots: true, spikes: true, pref: [1.3, 1, .8, .6, 1.4] }; return (S) => {
    const me = S.me; o.hunt = null;
    // go after an old body when it's weak and you're not
    let tgt = null; for (const e of exes(S)) { const v = G.build(e) * 2 + 4 - e.hp; if (e.hp <= Math.max(4 + me.up[0] * 2, me.hp) && me.hp > me.maxHp * .4 && (!tgt || v > tgt.v)) tgt = { e, v }; }
    if (tgt) { o.hunt = tgt.e; o.exW = .6; } else o.exW = 2.4;
    if ((o.kt = (o.kt || 0) - DT) <= 0) { o.kt = .05; kite(S, o); }
    if ((w -= DT) > 0 || S.charge < 1) return null; w = .08;
    const lowHp = me.hp <= Math.max(2, me.maxHp * .34), danger = crowdAt(S, me.x, me.y, 90) > 140;
    if (!(lowHp || (me.hp <= me.maxHp * .5 && danger))) return null;
    const e = bestTarget(S, { brute: 220, exAvoid: .6 }); return e ? [e.x, e.y, 46] : null; }; },
};
function run(bot, seed, aspect, cap, onFrame) {
  const S = G.makeSim(seed, aspect), act = BOTS[bot](rng(seed * 7919 + 13));
  const R = { len: 0, score: 0, kills: 0, swaps: 0, reclaims: 0, peak: 0, by: 'cap', dull: 0, low: 0, exT: 0, hpLeft: [], buildLeft: [], ups: 0, cdTaps: 0 };
  let lastEv = 0;
  while (!S.over && S.t < cap) {
    const a = act(S); if (a) G.swap(S, a[0], a[1], a[2]);
    G.step(S, DT);
    if (exes(S).length) R.exT += DT;
    for (const e of S.ev) {
      if (e.k === 'swap') { R.hpLeft.push(e.hpLeft); R.buildLeft.push(e.build); }
      if (e.k === 'up') R.ups++; if (e.k === 'cd') R.cdTaps++;
      if (e.k === 'kill' || e.k === 'hurt' || e.k === 'swap' || e.k === 'up' || e.k === 'reclaim') { R.dull = Math.max(R.dull, S.t - lastEv); lastEv = S.t; }
      if (e.k === 'die') R.by = e.by;
    }
    if (onFrame) onFrame(S); S.ev.length = 0;
    if (!isFinite(S.me.x) || !isFinite(S.me.hp) || S.b.some(b => !isFinite(b.x) || !isFinite(b.y))) throw new Error('NaN at ' + S.t);
  }
  R.len = S.t; R.score = S.score; R.kills = S.kills; R.swaps = S.swaps; R.reclaims = S.reclaims; R.peak = S.peak; R.low = S.lowT;
  return R;
}
const q = (a, f) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;

if (args[0] === 'smoke') {
  let lib = null; try { lib = require('@napi-rs/canvas'); } catch (_) {}
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  let perfNow = 0;
  for (const [Wp, Hp] of [[390, 844], [844, 390], [1280, 720], [1000, 300]]) {
    const cv = lib ? lib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => nop }; cv.addEventListener = () => {};
    const els = { '#cv': cv }, handlers = {}, el = id => ({ id, hidden: false, style: {}, textContent: '', addEventListener(k, f) { handlers[id + ':' + k] = f; }, focus() {}, setPointerCapture() {} });
    Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ paddingTop: '0px' }), addEventListener(k, f) { handlers['win:' + k] = f; }, screen: {}, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} } });
    global.performance = { now: () => perfNow };
    global.document = { querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false };
    Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
    (0, eval)('(function () {\n' + block('sim') + block('draw') + block('ui') + '\n})()');
    const T = window.__LAB, r = rng(Wp + Hp); let runs = 0, steps = 0, swaps = 0, taps = 0, moved = 0, pid = 1;
    if (!els['#over'].hidden || els['#title'].hidden) throw new Error('title card not showing');
    const tk = () => { perfNow += T.STEP * 1000; T.tick(T.STEP); };
    for (let i = 0; i < 600; i++) tk(); T.render();
    if (lib && args[1]) { fs.mkdirSync(args[1], { recursive: true }); fs.writeFileSync(path.join(args[1], `built-title-${Wp}x${Hp}.png`), cv.toBuffer('image/png')); }
    handlers['#playBtn:click']();
    const scr = (wx, wy) => { const V = T.V, S2 = T.S, dx = (wx - S2.W / 2) * V.sc, dy = (wy - S2.H / 2) * V.sc; return V.rot ? [(V.cx + dy) / 2, (V.cy - dx) / 2] : [(V.cx + dx) / 2, (V.cy + dy) / 2]; };
    let drag = null;
    while (runs < 3 && steps++ < 120 * 600) {
      if (T.G.mode === 'over') { if (els['#over'].hidden) throw new Error('over card hidden'); runs++; for (let i = 0; i < 60; i++) tk(); handlers['#againBtn:click'](); drag = null; continue; }
      if (steps === 400) { handlers['#pauseBtn:click'](); if (els['#pause'].hidden) throw new Error('pause card hidden'); const t0 = T.S.t; tk(); if (T.S.t !== t0) throw new Error('ran while paused'); handlers['#resumeBtn:click'](); drag = null; }
      if (steps === 700) { global.innerWidth = Hp; global.innerHeight = Wp; handlers['win:resize'](); if (T.G.mode === 'play' && !T.V.rot) throw new Error('field not turned when the box turned'); }
      if (steps === 900) { global.innerWidth = Math.round(Wp * .7); global.innerHeight = Hp; handlers['win:resize'](); }
      if (steps === 1100) { global.innerWidth = Wp; global.innerHeight = Hp; handlers['win:resize'](); }
      // a held drag that walks: down at a random spot, move 40 px one way, hold for a while
      if (!drag && steps % 300 === 10) { const x = 50 + r() * (Wp - 100), y = 50 + r() * (Hp - 100), a = r() * 6.283; drag = { id: pid++, x, y, a, t: 0 };
        handlers['#stage:pointerdown']({ pointerId: drag.id, clientX: x, clientY: y, preventDefault() {} }); }
      if (drag) { drag.t++; if (drag.t === 30) { const p0 = { x: T.S.me.x, y: T.S.me.y }; drag.p0 = p0; handlers['win:pointermove']({ pointerId: drag.id, clientX: drag.x + Math.cos(drag.a) * 40, clientY: drag.y + Math.sin(drag.a) * 40 }); }
        if (drag.t === 150) { const S2 = T.S; if (drag.p0 && S2.me && Math.hypot(S2.me.x - drag.p0.x, S2.me.y - drag.p0.y) > 20) moved++; handlers['win:pointerup']({ type: 'pointerup', pointerId: drag.id, clientX: drag.x + Math.cos(drag.a) * 40, clientY: drag.y + Math.sin(drag.a) * 40 }); drag = null; } }
      // a quick tap on an enemy, with a second finger while the drag holds
      if (steps % 170 === 0 && T.G.mode === 'play') { const S2 = T.S, f = mobs(S2); if (f.length) { const e = f[(r() * f.length) | 0], [sx, sy] = scr(e.x + 6, e.y - 6), id = pid++, before = S2.swaps, ready = S2.charge >= 1, eid = e.id;
        handlers['#stage:pointerdown']({ pointerId: id, clientX: sx, clientY: sy, preventDefault() {} }); tk(); handlers['win:pointerup']({ type: 'pointerup', pointerId: id, clientX: sx + 2, clientY: sy }); taps++; tk();
        if (T.S.swaps > before) { swaps++; if (T.S.me.id !== eid) throw new Error('tap took the wrong enemy'); } else if (ready && !T.S.over && T.G.mode === 'play') throw new Error('a clean tap on a ready swap did nothing'); } }
      tk(); if (steps % 60 === 0) T.render();
      const S2 = T.S; if (!isFinite(S2.me.x) || !isFinite(S2.score) || S2.b.some(b => !isFinite(b.x))) throw new Error('NaN');
    }
    if (runs < 3) throw new Error('runs did not end (' + runs + ')'); handlers['#menuBtn:click'](); if (els['#title'].hidden) throw new Error('menu did not return to title');
    if (!moved) throw new Error('drags never moved the body');
    console.log(`smoke ${Wp}x${Hp}: ok, 3 runs, ${taps} taps, ${swaps} swaps landed, ${moved} drags walked, ${steps} steps`);
  }
  process.exit(0);
}
if (args[0] === 'frames') {
  const { createCanvas } = require('@napi-rs/canvas'), out = args[1] || '.'; fs.mkdirSync(out, { recursive: true });
  const D = new Function(block('sim') + block('draw') + '\nreturn { makeFx, fxFeed, fxStep, draw, makeView };')();
  for (const [name, cw, ch] of [['port', 390, 844], ['land', 844, 390]]) {
    const cv = createCanvas(cw * 2, ch * 2), ctx = cv.getContext('2d'), fx = D.makeFx(); let next = 5, swapShot = 0, chipShot = 0, exShot = 0;
    const save = (S, tag) => { D.draw(ctx, S, D.makeView(S, cw * 2, ch * 2, 2, 0), fx, S.t); const f = path.join(out, `built-${name}-${tag}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); console.log(f); };
    run('expert', 11, cw / ch, 240, S => { D.fxFeed(fx, S.ev, S); D.fxStep(fx, DT);
      for (const e of S.ev) { if (e.k === 'swap' && swapShot < 2 && e.build > 0) { swapShot++; save(S, 'swap' + swapShot); } if (e.k === 'die') save(S, 'dead'); if (e.k === 'reclaim' && exShot < 1) { exShot++; save(S, 'reclaim'); } }
      if (S.ch.length && chipShot < 1 && S.t > 8 && S.t - S.ch[0].born > .3) { chipShot++; save(S, 'chips'); }
      if (S.t >= next) { save(S, 't' + next); next = next < 30 ? 30 : next < 60 ? 60 : next < 100 ? 100 : next + 60; } });
  }
  process.exit(0);
}
const seeds = +opt('seeds', 30), cap = +opt('cap', 360), aspect = +opt('aspect', 2.16), bots = opt('bots', 'idle,masher,novice,decent,expert').split(',');
console.log(`seeds ${seeds}, cap ${cap}s, aspect ${aspect}`);
for (const b of bots) {
  const rs = [], t0 = Date.now();
  for (let s = 1; s <= seeds; s++) rs.push(run(b, s * 101 + 7, aspect, cap));
  const L = rs.map(r => r.len), by = {}; for (const r of rs) by[r.by] = (by[r.by] || 0) + 1;
  const tot = rs.reduce((a, r) => a + r.len, 0), sum = k => rs.reduce((a, r) => a + r[k], 0), hl = [].concat(...rs.map(r => r.hpLeft)), bl = [].concat(...rs.map(r => r.buildLeft));
  console.log(`${b.padEnd(7)} len p10/med/p90 ${q(L, .1).toFixed(0)}/${q(L, .5).toFixed(0)}/${q(L, .9).toFixed(0)}s  score med ${q(rs.map(r => r.score), .5)} p90 ${q(rs.map(r => r.score), .9)}  kills/min ${(sum('kills') / tot * 60).toFixed(0)}  swaps/min ${(sum('swaps') / tot * 60).toFixed(1)}  old-yous killed/run ${(sum('reclaims') / rs.length).toFixed(1)}  peak build med ${q(rs.map(r => r.peak), .5)} max ${Math.max(...rs.map(r => r.peak))}`);
  console.log(`        ended by ${JSON.stringify(by)}  dull max ${Math.max(...rs.map(r => r.dull)).toFixed(1)}s  low-health ${(sum('low') / tot * 100).toFixed(0)}%  old-you on field ${(sum('exT') / tot * 100).toFixed(0)}%  hp left at swap avg ${avg(hl).toFixed(1)}  build left avg ${avg(bl).toFixed(1)}  ups/run ${(sum('ups') / rs.length).toFixed(1)}  cd-taps ${sum('cdTaps')}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
