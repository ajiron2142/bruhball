// Flow tools for laying out a table: where every flipper shot goes, and where every drop lands.
// Works on any table whose test hook (window.__BB) has FLIP, balls, mkBall, KIT, RIDES and the parts lists the core
// table (core-table/index.html) has. Setup once: cd tools && npm install @napi-rs/canvas
//
//   node tools/flow.js shots <table> [layout.json]      the AIM MAP: from each flipper, a ball cradled and let roll, a ball
//                                                        coming down the inlane, and a ball dropping down the middle, each
//                                                        flipped at every frame of its window; prints which part each shot
//                                                        reaches first and how many frames of timing each target has
//   node tools/flow.js map <table> <out.png> [layout.json]   the same shots drawn over the whole table, one colour per
//                                                        target, plus every drop path (rides, pops, lanes): the FLOW MAP
//   node tools/flow.js bots <table> [secs] [layout.json] plays the table with a skilled, a human-like and a masher bot
//                                                        (many seeds) and prints skill gap, aimed shots a minute, route
//                                                        variety, how balls drain, and stuck or endless balls
//
// A layout.json replaces the table's LAYOUT (window.CORE_LAYOUT), so layouts can be tried without editing the table.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let canvasLib = null; try { canvasLib = require('@napi-rs/canvas'); } catch (_) {}

function boot(rel, layout, W = 1920, H = 1080) {
  const dir = path.join(ROOT, rel), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  // the table's own script is the last inline one; any before it (a generated test table's built-in layout) run first
  const inl = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), js = inl[inl.length - 1];
  const nop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nop, apply: () => nop, set: () => true });
  const cv = canvasLib ? canvasLib.createCanvas(W, H) : { getContext: () => nop };
  cv.style = {}; cv.addEventListener = () => {};
  const el = id => ({ id, hidden: false, style: {}, textContent: '', listeners: {}, addEventListener() {}, setPointerCapture() {}, focus() {} });
  const els = { '#cv': cv };
  Object.assign(global, { window: global, innerWidth: W / 2, innerHeight: H / 2, devicePixelRatio: 2, matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ paddingTop: '0px', paddingLeft: '0px', paddingRight: '0px' }), addEventListener() {}, screen: {},
    requestAnimationFrame() {}, setTimeout: f => f() });
  if (canvasLib) global.DOMMatrix = canvasLib.DOMMatrix;
  global.document = { createElement: () => canvasLib ? canvasLib.createCanvas(1, 1) : el('x'), createTextNode: () => ({}), querySelector: q => els[q] || (els[q] = el(q)),
    querySelectorAll: q => [el(q)], addEventListener() {}, fonts: { load: () => Promise.resolve() } };
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  Object.defineProperty(global, 'performance', { value: { now: () => 0 }, configurable: true });
  delete global.BB; global.CORE_LAYOUT = layout || undefined;
  if (!layout) for (const pre of inl.slice(0, -1)) (0, eval)(pre);
  global.BB_CORE_WASM = fs.readFileSync(path.join(ROOT, 'core', 'bruhcore.wasm'));
  for (const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)) (0, eval)(fs.readFileSync(path.join(dir, m[1].split('?')[0]), 'utf8'));
  (0, eval)('(function () {\n' + js + '\n})()');
  const T = window.__BB; T.cv = cv; return T;
}
const F = 1 / 120;

/* ---------- what a ball touched: a snapshot of every part's flash, ride and drain ---------- */
function partsOf(T) {
  const P = [];
  (T.POPS || []).forEach((p, i) => P.push({ name: (T.LAYOUT.names || {}).pops || 'pops', get: () => p.flash }));
  (T.BANKS || []).forEach(K => K.T.forEach(t => P.push({ name: K.label || K.name, get: () => t.flash })));
  (T.TOPLANES || []).forEach(t => P.push({ name: 'top lanes', get: () => t.flash }));
  (T.SLING || []).forEach((s, i) => P.push({ name: i ? 'right sling' : 'left sling', get: () => s.flash }));
  (T.TOYS || []).forEach(q => P.push({ name: q.label || q.name, get: () => q.flash }));
  (T.SCOOPS || []).forEach(q => P.push({ name: q.label || q.name, get: () => q.flash }));
  (T.SPRINGS || []).forEach(q => P.push({ name: q.label || q.name, get: () => q.flash }));
  (T.SWINGERS || []).forEach(q => P.push({ name: q.label || q.name, get: () => q.flash }));
  return P;
}
function watcher(T) {
  const P = partsOf(T), was = P.map(p => p.get());
  return b => {
    if (!T.balls.includes(b) || T.G.mode !== 'play') return 'drain';
    if (b.ramp) return b.ramp.R.rail ? b.ramp.R.name : (b.ramp.R.label || b.ramp.R.name);
    for (let i = 0; i < P.length; i++) { const v = P[i].get(); if (v > was[i] + .01) return P[i].name; was[i] = v; }
    return null;
  };
}
// put one ball in play, flippers down, nothing else going on
function put(T, x, y, vx, vy) {
  T.startGame(); T.launch(.5); T.G.saveT = 0; T.G.saveUsed = true;
  const b = T.balls[0]; Object.assign(b, { x, y, vx, vy, ramp: null, z: 0, stillT: 0 }); b.trail.length = 0;
  T.keys.L = T.keys.R = T.keys.P = false; for (const f of T.FLIP) { f.a = f.rest; f.w = 0; }
  return b;
}
// follow one shot: returns the first part it reaches (or 'miss' when it comes back down untouched) and its path
function follow(T, b, maxT = 2.5, until) {
  const see = watcher(T), pathPts = [[b.x, b.y]];
  let up = false;
  for (let k = 0; k < maxT * 120; k++) {
    if (until) until(k);
    T.update(F);
    const hit = see(b); pathPts.push([b.x, b.y]);
    if (hit) { const r = { hit, path: pathPts, at: pathPts.length }; if (hit !== 'drain' && !/sling/.test(hit)) r.ret = afterHit(T, b, pathPts); return r; }
    if (b.vy < -150) up = true;
    if (up && b.y > 560 && b.vy > 0) return { hit: 'miss', path: pathPts, ret: afterHit(T, b) };
  }
  return { hit: 'miss', path: pathPts };
}
// the RETURN: after a target, with no flipping, where does the ball come back to? A ride (ramp or orbit) hands it to a
// side rail, so it returns down that inlane; anything else is followed until it reaches a flipper, an outlane or the
// drain. Every shot should come back somewhere planned: a flipper (best: the inlane), not an outlane.
function afterHit(T, b, pathPts) {
  for (let k = 0; k < 6 * 120; k++) {
    T.keys.L = T.keys.R = false; T.update(F);
    if (!T.balls.includes(b) || T.G.mode !== 'play') return 'drain';
    if (pathPts) pathPts.push([b.x, b.y]);
    if (b.ramp && b.ramp.R.rail) return b.ramp.R.side ? 'right inlane' : 'left inlane';
    if (b.ramp) continue;
    if (b.y > 600 && b.vy > 0) {
      if (b.x < 44) return 'left outlane'; if (b.x > 392) return 'right outlane';
      const L = T.FLIP[0], R = T.FLIP[1];
      if (b.x < 218 && b.x > L.px - 10) return 'left flipper'; if (b.x >= 218 && b.x < R.px + 10) return 'right flipper';
    }
  }
  return 'stays up';
}
// the three ways a ball reaches a flipper, flipped after k frames
function shotSet(T) {
  const out = [], K = T.KIT;
  for (const side of [0, 1]) {
    const f = T.FLIP[side], key = side ? 'R' : 'L';
    // CRADLE: the ball resting on the held-up flipper; let go, then flip again after k frames (the ball rolls down
    // the falling flipper, so k picks where on the flipper it gets hit)
    for (let k = 2; k <= 100; k += 2) out.push({ side, kind: 'cradle', k, run: () => {
      const ca = Math.cos(f.up), sa = Math.sin(f.up), t = .35 * f.len, r = f.r1 + (f.r2 - f.r1) * .35 + K.br + .3;
      const b = put(T, f.px + ca * t + sa * r * (side ? -1 : 1), f.py + sa * t - ca * r * (side ? -1 : 1), 0, 0);
      T.keys[key] = true; for (let i = 0; i < 72; i++) T.update(F);   // settle on the held flipper (it rolls back onto the pivot)
      T.keys[key] = false;
      return [b, j => { T.keys[key] = j >= k && j < k + 24; }];
    } });
    // INLANE: a ball coming down the inlane at a steady and a quick roll
    for (const v of [260, 380]) for (let k = 20; k <= 110; k += 2) out.push({ side, kind: 'inlane', k, v, run: () => {
      const q = K.feed[key], b = put(T, q[0], q[1], q[2] * v, q[3] * v);
      return [b, j => { T.keys[key] = j >= k && j < k + 24; }];
    } });
    // MIDDLE: a ball falling down the middle onto this flipper
    for (const x of side ? [226, 246, 266] : [170, 190, 210]) for (let k = 10; k <= 60; k += 2) out.push({ side, kind: 'middle', k, x, run: () => {
      const b = put(T, x, 470, side ? 30 : -30, 260);
      return [b, j => { T.keys[key] = j >= k && j < k + 24; }];
    } });
  }
  return out;
}
function runShots(T) {
  const res = [];
  for (const s of shotSet(T)) { const [b, ctl] = s.run(); const r = follow(T, b, 2.5, ctl); T.keys.L = T.keys.R = false; res.push({ ...s, ...r }); }
  return res;
}
function shotsReport(res) {
  for (const side of [0, 1]) {
    console.log((side ? 'RIGHT' : 'LEFT') + ' flipper');
    for (const kind of ['cradle', 'inlane', 'middle']) {
      const R = res.filter(r => r.side === side && r.kind === kind), n = {};
      for (const r of R) n[r.hit] = (n[r.hit] || 0) + 1;
      console.log('  ' + kind.padEnd(7), Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
    }
  }
  console.log('RETURNS (where each target sends the ball back, no flipping)');
  const tg = {};
  for (const r of res) if (r.ret) { const t = tg[r.hit] = tg[r.hit] || {}; t[r.ret] = (t[r.ret] || 0) + 1; }
  for (const [h, t] of Object.entries(tg).sort()) console.log('  ' + h.padEnd(12), Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
}

/* ---------- bots: whole games, many seeds ---------- */
// aim: for each flipper, the frames after letting a cradled ball go that send it to each target (from the aim map)
function aimTable(res) {
  const A = [{}, {}];
  for (const r of res) if (r.kind === 'cradle' && r.hit !== 'miss' && r.hit !== 'drain' && !/sling|RAIL/.test(r.hit)) (A[r.side][r.hit] = A[r.side][r.hit] || []).push(r.k);
  return A;
}
// styles: skilled catches every ball it can, lets it settle, then flips on the frame the aim map gives for a target it
// picks (the lit one, else one it hasn't hit lately); human does the same but catches only some balls and is a few
// frames off; novice just flips when the ball is near, a bit late; masher flips on a beat whatever the ball does
function botGame(T, style, seed, secs, aim) {
  let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  T.startGame(); T.G.balls = 999;   // one long game: count drains instead
  const st = T.FLIP.map(() => ({ mode: 'idle', j: 0, k: 0, t: 0, wait: -1 }));
  const out = { shots: 0, arrows: 0, routes: {}, drains: { left: 0, right: 0, middle: 0 }, stuck: 0, life: [], score: 0 };
  let bt = 0, prevRide = null, recent = [], prevArrow = T.G.arrow;
  const late = { masher: 0, novice: 8, human: 5, skilled: 2 }[style];
  const catches = { skilled: 1, human: .55, novice: 0, masher: 0 }[style], noise = { skilled: 0, human: 3 }[style] || 0;
  for (let k = 0; k < secs * 120; k++) {
    const G = T.G, b = T.balls[0];
    if (G.mode === 'plunger' && T.balls.length && G.autoT <= 0) T.launch(.35 + .6 * rnd());
    if (b && G.mode === 'play' && !b.ramp) {
      T.FLIP.forEach((f, i) => {
        const s = st[i], key = i ? 'R' : 'L';
        if (style === 'masher') { T.keys[key] = (k + i * 17) % 30 < 12; return; }
        const tipx = f.px + Math.cos(f.rest) * f.len * .55, tipy = f.py + Math.sin(f.rest) * f.len * .55;
        const near = Math.hypot(b.x - tipx, b.y - tipy) < 34, sp = Math.hypot(b.vx, b.vy);
        // a catch has to start BEFORE the ball lands: the flipper goes up while the ball is still falling onto it, so the
        // ball lands on the raised flipper and rolls back to the pivot (raising it under a slow ball only tosses it)
        const tx = f.px + Math.cos(f.rest) * f.len, x0 = Math.min(f.px, tx) - 4, x1 = Math.max(f.px, tx) + 4;
        const coming = b.vy > 60 && b.y > f.py - 110 && b.y < f.py - 6 && b.x > x0 && b.x < x1;
        if (s.mode === 'idle' && s.t <= 0 && coming && s.wait < 0 && rnd() < catches && aim && Object.keys(aim[i]).length) { s.mode = 'catch'; s.j = 0; }
        else if (s.mode === 'idle' && near && b.vy > -50 && s.wait < 0 && s.t <= 0) s.wait = late + Math.floor(rnd() * (late + 3));
        if (s.mode === 'catch') {
          T.keys[key] = true; s.j++;
          if (Math.hypot(b.x - f.px, b.y - f.py) > f.len + 20) { s.mode = 'idle'; return; }   // it bounced off: give up
          if (s.j > 300) { s.mode = 'idle'; return; }   // never settled: let it go
          if (s.j > 40 && sp < 1 && Math.hypot(b.x - f.px, b.y - (f.py - 16.5)) < 3) {   // settled on the pivot, where the aim map's cradle starts: pick a target and its frame
            const tg = Object.keys(aim[i]), arrow = T.ARROW_ORDER && T.RIDES[T.ARROW_ORDER[T.G.arrow]], nm = R => R.label || R.name, want = T.HOOK && T.HOOK.want ? T.HOOK.want() : [], lit = tg.filter(n => want.includes(n) || (arrow && nm(arrow) === n) || (T.RIDES.find(R => nm(R) === n) || {}).lit > 0);
            const fresh = tg.filter(n => !recent.includes(n)), pick = (lit.length ? lit : fresh.length ? fresh : tg)[Math.floor(rnd() * (lit.length || fresh.length || tg.length))];
            const ks = aim[i][pick]; s.k = ks[Math.floor(rnd() * ks.length)] + Math.round((rnd() * 2 - 1) * noise);
            s.mode = 'aim'; s.j = 0;
          }
          return;
        }
        if (s.mode === 'aim') { s.j++; T.keys[key] = s.j >= s.k && s.j < s.k + 24; if (s.j >= s.k + 24) s.mode = 'idle'; return; }
        if (s.wait >= 0 && --s.wait < 0) s.t = 20;
        T.keys[key] = s.t > 0; s.t--;
      });
    } else { T.keys.L = T.keys.R = false; st.forEach(s => { s.mode = 'idle'; }); }
    const before = G.mode;
    T.update(F); bt += F;
    const q = T.balls[0];
    if (q && q.ramp && q.ramp !== prevRide && !q.ramp.R.rail) { const n = q.ramp.R.label || q.ramp.R.name; out.routes[n] = (out.routes[n] || 0) + 1; recent = [n, ...recent].slice(0, 2); }
    if (q && q.ramp && prevRide && prevRide.R !== q.ramp.R && !prevRide.R.rail && !prevRide.back) out.shots++;
    prevRide = q ? q.ramp : null;
    if (T.G.arrow !== undefined && T.G.arrow !== prevArrow && T.G.mode === 'play') out.arrows++; prevArrow = T.G.arrow;
    if (before === 'play' && T.G.mode === 'drain') {
      out.life.push(bt); bt = 0;
      const x = b ? b.x : 218; out.drains[x < 60 ? 'left' : x > 376 ? 'right' : 'middle']++;
    }
    if (q && q.stillT > 2.1) out.stuck++;
  }
  out.score = T.G.score; out.feats = { ...T.G.feats }; return out;
}
function botsReport(T, secs) {
  const aim = aimTable(runShots(T));
  const seeds = (process.env.SEEDS ? +process.env.SEEDS : 12), styles = ['skilled', 'human', 'novice', 'masher'], R = {};
  for (const st of styles) {
    const agg = { shots: 0, arrows: 0, score: 0, life: [], drains: { left: 0, right: 0, middle: 0 }, routes: {}, stuck: 0 };
    for (let i = 0; i < seeds; i++) {
      const r = botGame(T, st, 1000 + i * 37, secs, aim);
      agg.shots += r.shots; agg.arrows += r.arrows; agg.score += r.score; agg.life.push(...r.life); agg.stuck += r.stuck;
      for (const k in r.drains) agg.drains[k] += r.drains[k]; for (const k in r.routes) agg.routes[k] = (agg.routes[k] || 0) + r.routes[k];
      agg.feats = agg.feats || {}; for (const k in r.feats) agg.feats[k] = (agg.feats[k] || 0) + r.feats[k];
    }
    const mins = seeds * secs / 60, nd = agg.life.length || 1;
    const life = agg.life.length ? agg.life.reduce((a, b) => a + b, 0) / agg.life.length : secs;
    const rt = Object.values(agg.routes), tot = rt.reduce((a, b) => a + b, 0) || 1, ent = -rt.reduce((a, v) => a + (v / tot) * Math.log(v / tot), 0) / Math.log(Math.max(2, (T.RIDES || []).length));
    R[st] = { perMin: +(agg.score / mins).toFixed(0), lanesPerMin: +(agg.shots / mins).toFixed(2), arrowsPerMin: +(agg.arrows / mins).toFixed(2), life: +life.toFixed(1), outlane: +((agg.drains.left + agg.drains.right) / nd).toFixed(2),
      variety: +ent.toFixed(2), routes: agg.routes, stuck: agg.stuck, drains: agg.drains };
    console.log(st.padEnd(8), JSON.stringify(R[st]));
    // HIT SHARE: of every aimed thing reached (lanes, toys, scoops, targets; not pops or spinners), the share each got
    const FK = T.FEAT_KIND || {}, fs = Object.entries(agg.feats || {}).filter(([k]) => !/pop|spin/.test(FK[k] || '')), ft = fs.reduce((a, [, v]) => a + v, 0) || 1;
    if (fs.length) console.log('         hit share:', fs.sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(100 * v / ft) + '%').join(' · '));
  }
  console.log('skill gap (skilled score a minute / masher):', (R.skilled.perMin / Math.max(1, R.masher.perMin)).toFixed(2),
    '· aimed (arrow) shots a minute, skilled vs masher:', R.skilled.arrowsPerMin, 'vs', R.masher.arrowsPerMin);
  return R;
}

/* ---------- the flow map: the whole table with every shot and drop drawn on it ---------- */
const COLS = ['#d1495b', '#2e86de', '#20a464', '#e08e0b', '#8e44ad', '#17a2b8', '#c0392b', '#6d4c41', '#e84393', '#2d3436'];
async function drawMap(T, res, out) {
  if (!canvasLib) throw new Error('flow map needs @napi-rs/canvas (cd tools && npm install @napi-rs/canvas)');
  const { createCanvas, loadImage } = canvasLib;
  const SC = 3, W = 480 * SC, H = 740 * SC, c = createCanvas(W, H), g = c.getContext('2d');
  // the table itself, drawn by its own renderer a slice at a time
  T.startGame(); T.balls.length = 0; T.G.mode = 'over';   // 'over' hides the HUD
  T.resize(); const S = T.cv.width / 480;
  for (let y = -40; y < 720; y += 200) {
    T.cam.y = y; T.render();
    const im = await loadImage(T.cv.toBuffer('image/png'));
    g.drawImage(im, 0, 0, T.cv.width, Math.min(T.cv.height, 200 * S + 2), 0, (y + 40) * SC, W, Math.min(T.cv.height, 200 * S + 2) * SC / S);
  }
  const X = x => (x + 10) * SC, Y = y => (y + 40) * SC;
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, W, H);
  const targets = [...new Set(res.map(r => r.hit))].filter(h => h !== 'miss' && h !== 'drain' && !/RAIL|sling/.test(h));   // a fall back out of a lane, or a sling, is not a shot
  const col = {}; targets.forEach((t, i) => { col[t] = COLS[i % COLS.length]; });
  // drops: every ride, dashed, so the planned returns show
  for (const R of T.RIDES.concat(T.RAILS || [])) { g.beginPath(); R.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.setLineDash([10, 8]); g.lineWidth = 4; g.strokeStyle = 'rgba(40,40,48,.65)'; g.stroke(); g.setLineDash([]); }
  // shots: one thin line per flip that reaches a target, coloured by the target
  for (const r of res) {
    if (!col[r.hit]) continue;
    g.beginPath(); r.path.slice(0, r.at).forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])));
    g.lineWidth = 2.5; g.strokeStyle = col[r.hit] + '66'; g.stroke();
  }
  // key
  g.font = '600 30px sans-serif'; let ky = 60;
  for (const t of targets) { g.fillStyle = col[t]; g.fillRect(40, ky - 20, 26, 26); g.fillStyle = '#1d1d22'; g.fillText(t, 76, ky); ky += 40; }
  fs.writeFileSync(out, c.toBuffer('image/png'));
}

const [cmd, rel, a3, a4] = process.argv.slice(2);
const layoutArg = cmd === 'map' ? a4 : cmd === 'bots' ? a4 : a3;
const layout = layoutArg ? JSON.parse(fs.readFileSync(layoutArg, 'utf8')) : null;
if (cmd === 'shots') { const T = boot(rel || 'core-table', layout); shotsReport(runShots(T)); }
else if (cmd === 'map') { const T = boot(rel || 'core-table', layout); const res = runShots(T); shotsReport(res); drawMap(T, res, a3).catch(e => { console.error(e); process.exit(1); }); }
else if (cmd === 'bots') { const T = boot(rel || 'core-table', layout); botsReport(T, +a3 || 120); }
else console.log('usage: node tools/flow.js shots <table> [layout.json] | map <table> <out.png> [layout.json] | bots <table> [secs] [layout.json]');
module.exports = { boot, runShots, botGame, aimTable, watcher };
