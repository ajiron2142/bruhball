// Bot players for the BULLET lab prototype (lab-bullet/index.html). No browser needed for the numbers.
//   node tools/lab-bullet-bots.js [--seeds 40] [--bots idle,random,novice,decent,expert] [--tune key=val,key=val]
//       runs the page's own game block (<script id="sim">) with players of different skill and prints per bot:
//       targets hit, how often the room is cleared, the real time of a clear, how runs end, how much speed went to
//       turning vs. drag, how sharp the turns were, and how much of the run was spent holding (slow motion).
//   node tools/lab-bullet-bots.js plan
//       the line-planning check: the expert as is, with greedy target order, with snap turns, and with the speed costs
//       switched off, so you can see whether planning a smooth line is what clears the room.
//   node tools/lab-bullet-bots.js trace <bot> <seed> [--every 12]   one run, event by event (and the state every N steps)
//   node tools/lab-bullet-bots.js order                              the expert planner's target order from the rifle
//   (any mode takes --tune key=val,... to try other TUNE numbers; REASON=1 prints why the planning pilots held)
//   xvfb-run -a node tools/lab-bullet-bots.js smoke [outdir]
//       boots the whole page (three.js on headless-gl, a stand-in DOM) at 390x844, 844x390, 1280x720 and 1000x300;
//       plays runs through the page's own pointer path (a bot's holds and drags turned into pointer events), pauses,
//       ends runs, restarts by tapping, resizes mid-run, and fails on any exception or NaN.
//   xvfb-run -a node tools/lab-bullet-bots.js frames <outdir>
//       plays an expert run and saves PNG frames drawn by the page's own draw block (3D + HUD) at 390x844 and 844x390.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'lab-bullet', 'index.html'), 'utf8');
const block = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('no block ' + id); return m[1]; };
const G = new Function(block('sim') + '\nreturn { TUNE, ROOM, BOXES, TARGETS, START, makeSim, cloneSim, step, press, release, drag, firstSolid, rayTarget, dirOf };')();
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 120;
process.on('uncaughtException', e => { console.error('ERROR: ' + (e && e.stack || e).toString().split('\n').slice(0, 8).join('\n')); process.exit(1); });
const rng = s => { s = (s % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
{ const t = opt('tune', ''); if (t) for (const kv of t.split(',')) { const [k, v] = kv.split('='); G.TUNE[k] = +v; } }
const T = G.TARGETS, N = T.length, TU = G.TUNE;

/* ---------- a map of the room for the bots: waypoints in open air, who sees whom ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clearLine = (a, b, m) => { const v = sub(b, a), l = len(v); if (l < 1e-6) return true; return G.firstSolid(a, nrm(v), l, m) >= l; };
const nodes = [];
for (let i = 0; i < N; i++) nodes.push({ p: [T[i].x, T[i].y, T[i].z], tgt: i });
for (const x of [-13, -4.5, 0, 4.5, 13]) for (const y of [2.5, 6.2, 10.9]) for (let z = 3; z < 95; z += 5.5) {
  const p = [x, y, z]; let ok = true; for (const B of G.BOXES) if (x > B[0] - 1.3 && x < B[1] + 1.3 && y > B[2] - 1 && y < B[3] + 1 && z > B[4] - 1.3 && z < B[5] + 1.3) ok = false;
  if (ok) nodes.push({ p, tgt: -1 }); }
const M = .32, adj = nodes.map(() => []);
for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const l = len(sub(nodes[i].p, nodes[j].p)); if (l < 45 && clearLine(nodes[i].p, nodes[j].p, M)) { adj[i].push([j, l]); adj[j].push([i, l]); } }
function dijkstra(src, srcEdges) {   // src: node index, or -1 with its own edges
  const n = nodes.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-2), done = new Uint8Array(n);
  if (src >= 0) { dist[src] = 0; prev[src] = -1; } else for (const [j, l] of srcEdges) { if (l < dist[j]) { dist[j] = l; prev[j] = -1; } }
  for (;;) { let u = -1, bd = Infinity; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; } if (u < 0) break; done[u] = 1;
    for (const [v, l] of adj[u]) if (dist[u] + l < dist[v]) { dist[v] = dist[u] + l; prev[v] = u; } }
  return { dist, prev };
}
function pathTo(D, j) { const out = []; let k = j; while (k >= 0) { out.push(k); k = D.prev[k]; } return out.reverse(); }
function pull(from, pts) {   // string-pull: from 'from', skip to the farthest point still in plain sight
  const out = []; let cur = from, i = 0;
  while (i < pts.length) { let far = i; for (let k = pts.length - 1; k > i; k--) if (clearLine(cur, pts[k], M)) { far = k; break; } out.push(pts[far]); cur = pts[far]; i = far + 1; }
  return out;
}
const TT = [];   // target to target: length, the way out of i and the way into j (pulled path)
for (let i = 0; i < N; i++) { const D = dijkstra(i); TT.push([]); for (let j = 0; j < N; j++) { if (i === j) { TT[i].push(null); continue; }
  const pts = pathTo(D, j).map(k => nodes[k].p), pl = pull(nodes[i].p, pts.slice(1)), all = [nodes[i].p, ...pl];
  let L = 0; for (let k = 1; k < all.length; k++) L += len(sub(all[k], all[k - 1]));
  let bend = 0; for (let k = 1; k < all.length - 1; k++) bend += angle(nrm(sub(all[k], all[k - 1])), nrm(sub(all[k + 1], all[k])));
  TT[i].push({ L, out: nrm(sub(all[1], all[0])), in: nrm(sub(all[all.length - 1], all[all.length - 2])), bend, n: all.length }); } }
function angle(a, b) { return Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function fromHere(p) {   // routes from a free point to every node
  const edges = []; for (let j = 0; j < nodes.length; j++) { const l = len(sub(nodes[j].p, p)); if (l < 60 && clearLine(p, nodes[j].p, M)) edges.push([j, l]); }
  return dijkstra(-1, edges);
}
function route(p, D, j) { const pts = pathTo(D, j).map(k => nodes[k].p); return pull(p, pts); }

/* ---------- planning the order: cost = distance + a price on every radian of turning ---------- */
const LAMBDA = 70;   // one radian of turning costs about as much speed as 70 units of flying
function legCost(dirIn, leg) { return leg.L + LAMBDA * (angle(dirIn, leg.out) + leg.bend); }
function planOrder(S, greedy, budget, topK) {   // topK: also return the K cheapest orders found
  const left = []; for (let i = 0; i < N; i++) if (!S.hit[i]) left.push(i); if (!left.length) return [];
  const D = fromHere(S.p), d0 = G.dirOf(S.yaw, S.pitch, [0, 0, 0]), first = {};
  for (const j of left) { const r = route(S.p, D, j); const all = [S.p, ...r]; let L = 0, bend = 0; for (let k = 1; k < all.length; k++) L += len(sub(all[k], all[k - 1]));
    for (let k = 1; k < all.length - 1; k++) bend += angle(nrm(sub(all[k], all[k - 1])), nrm(sub(all[k + 1], all[k])));
    first[j] = { L, out: nrm(sub(all[1], all[0])), in: nrm(sub(all[all.length - 1], all[all.length - 2])), bend }; }
  if (greedy) { let b = left[0], bc = Infinity; for (const j of left) { const c = legCost(d0, first[j]); if (c < bc) { bc = c; b = j; } } return [b]; }
  let best = null, bestC = Infinity, nodesSeen = 0; const seq = [], used = new Set(), keep = [];
  (function dfs(cur, dirIn, cost) {
    const bar = topK && keep.length >= topK ? keep[keep.length - 1][0] : bestC;
    if (cost >= (topK ? bar : bestC) || nodesSeen++ > (budget || 4e5)) return;
    if (seq.length === left.length) { if (cost < bestC) { bestC = cost; best = seq.slice(); }
      if (topK) { keep.push([cost, seq.slice()]); keep.sort((a, b) => a[0] - b[0]); if (keep.length > topK) keep.pop(); } return; }
    const opts = []; for (const j of left) if (!used.has(j)) { const leg = cur < 0 ? first[j] : TT[cur][j]; opts.push([legCost(dirIn, leg), j, leg]); }
    opts.sort((a, b) => a[0] - b[0]);
    for (const [c, j, leg] of opts) { used.add(j); seq.push(j); dfs(j, leg.in, cost + c); seq.pop(); used.delete(j); }
  })(-1, d0, 0);
  if (topK) return keep.map(k => k[1]);
  return best || [left[0]];
}

function planGreedyAll(S) {   // the order a greedy player would end up flying (each next target cheapest from where the last one was)
  const out = [], hit = S.hit.slice(); let cur = -1, d = G.dirOf(S.yaw, S.pitch, [0, 0, 0]);
  for (let n = 0; n < N; n++) { let b = -1, bc = Infinity; for (let j = 0; j < N; j++) if (!hit[j]) { const leg = cur < 0 ? null : TT[cur][j];
      const c = leg ? legCost(d, leg) : len(sub([T[j].x, T[j].y, T[j].z], S.p)) + LAMBDA * angle(d, nrm(sub([T[j].x, T[j].y, T[j].z], S.p))); if (c < bc) { bc = c; b = j; } }
    if (b < 0) break; out.push(b); hit[b] = true; d = cur < 0 ? nrm(sub([T[b].x, T[b].y, T[b].z], S.p)) : TT[cur][b].in; cur = b; }
  return out;
}
/* ---------- flying: hold to turn toward the next point, let go when lined up and the way is clear ---------- */
function wantDir(S, aim) { const v = sub(aim, S.p), h = Math.hypot(v[0], v[2]); return [Math.atan2(v[0], v[2]), clamp(Math.atan2(v[1], h), -TU.pitchMax, TU.pitchMax)]; }
function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function errTo(S, aim) { const w = wantDir(S, aim); return [wrap(w[0] - (S.yaw + S.pend[0])), w[1] - (S.pitch + S.pend[1])]; }
function steerToward(S, e, rate) {   // drag toward the error at most 'rate' radians per real second
  const m = Math.hypot(e[0] * Math.cos(S.pitch), e[1]); if (m < 1e-5) return; const k = Math.min(1, rate * DT / m);
  G.drag(S, e[0] * k / TU.radPerPx, -e[1] * k / TU.radPerPx);
}
function arcClear(S, yaw1, pitch1, rate, tail) {   // turning from the current heading to (yaw1, pitch1) at 'rate' rad per real second in slow motion, then flying on 'tail' units: does it touch anything?
  const p = S.p.slice(); let yaw = S.yaw, pit = S.pitch; const sp = S.v * TU.slow, dt = .04, d = [0, 0, 0];
  for (let i = 0; i < 60; i++) { const ey = wrap(yaw1 - yaw), ep = pit1(pitch1) - pit, m = Math.hypot(ey * Math.cos(pit), ep);
    if (m > 1e-3) { const k = Math.min(1, rate * dt / m); yaw += ey * k; pit += ep * k; }
    G.dirOf(yaw, pit, d); const L = m > 1e-3 ? sp * dt : tail; if (G.firstSolid(p, d, L, .22) < L) return false;
    p[0] += d[0] * L; p[1] += d[1] * L; p[2] += d[2] * L; if (m <= 1e-3) return true; }
  return true;
}
function pit1(p) { return clamp(p, -TU.pitchMax, TU.pitchMax); }
function hold(S, on) { if (on && !S.in.down) G.press(S); else if (!on && S.in.down) G.release(S); }
function pilot(opts) {   // a planning pilot; opts: rate (rad/s real), adapt, tol (rad), react (s), greedy, lead, noise, r
  const r = opts.r; let order = [], plan = null, planFor = -1, wait = 0, cmd = null, tol = opts.tol * (1 + (r() - .5) * opts.noise), rateK = 1 + (r() - .5) * opts.noise;
  return (S) => {
    if (S.end) { hold(S, false); return; }
    if (opts.rollouts && !opts.fixed && S.mode === 'aim') {   // before firing: fly the cheapest few orders in its head (on copies of the run) and keep the one that ends best
      const cands = planOrder(S, false, 6e5, opts.rollouts), seen = new Set(); cands.push(planGreedyAll(S));
      let bestO = cands[0], bestV = -Infinity;
      for (const o of cands) { const key = o.join(','); if (seen.has(key)) continue; seen.add(key); const c = G.cloneSim(S); c.ev = [];
        const p2 = pilot(Object.assign({}, opts, { fixed: o, rollouts: 0, r: rng(7), noise: 0 })); while (!c.over && c.rt < S.rt + 60) { p2(c); G.step(c, DT); c.ev.length = 0; }
        const v = c.end === 'clear' ? 1000 - c.clearT + c.v * .05 : c.nHit * 20 + c.v * .1; if (v > bestV) { bestV = v; bestO = o; } }
      opts.fixed = bestO; planFor = -1; }
    if (planFor !== S.nHit || !plan) {   // replan after every hit
      order = opts.fixed ? opts.fixed.filter(i => !S.hit[i]) : planOrder(S, opts.greedy, opts.budget); if (opts.fixed && !order.length) order = planOrder(S, true);
      planFor = S.nHit; const D = fromHere(S.p); plan = order.length ? route(S.p, D, order[0]) : null; }
    if (!plan) return;
    if ((wait -= DT) > 0 && cmd) {   // between decisions: keep turning toward the point it chose (a slow player chose a while ago)
      if (S.in.down && cmd.aim) { const e = errTo(S, cmd.aim), em = Math.hypot(e[0] * Math.cos(S.pitch), e[1]); if (em > 1e-4) { const k = Math.min(1, cmd.rate * DT / em) * (opts.over || 1); G.drag(S, e[0] * k / TU.radPerPx, -e[1] * k / TU.radPerPx); } }
      return; }
    wait = opts.react * (1 + (r() - .5) * opts.noise);
    // the point to fly at: the farthest point on the route still in sight; near a waypoint, start on the next one
    while (plan.length > 1 && clearLine(S.p, plan[1], M)) plan.shift();
    let aim = plan[0]; const dAim = len(sub(aim, S.p)), isT = plan.length === 1;
    const rate = (opts.adapt ? clamp(opts.rate * (S.v - TU.vMin) / 25, opts.rate * .5, opts.rate * 1.6) : opts.rate) * rateK;
    const turnLead = (S.ts > .5 ? 3.5 : 0) + (opts.lead || 0);
    if (!isT && dAim < turnLead + 2.5 && plan.length > 1) aim = plan[1];
    const e = errTo(S, aim), em = Math.hypot(e[0] * Math.cos(S.pitch), e[1]);
    const d = G.dirOf(S.yaw, S.pitch, [0, 0, 0]), wall = G.firstSolid(S.p, d, 200, TU.r);
    let tl = isT ? Math.min(tol * 2, Math.atan(T[order[0]].r * .55 / Math.max(1, dAim))) : tol;
    const lined = em < tl && Math.hypot(S.pend[0], S.pend[1]) < tl * .5, clear = wall > dAim + (isT ? 2 : -1);
    // after the target: if the next leg needs a turn, be holding when the hit comes so the turn can start at once
    // the next leg needs a turn: once the x-ray beat has slowed time, keep it slow so the turn can start right after the hit
    let preHold = false; if (isT && order.length > 1 && (S.xr || S.mode === 'fly' && S.ts < .5 && dAim < 3)) { const nx = TT[order[0]][order[1]]; if (angle(d, nx.out) > .2) preHold = true; }
    let danger = S.mode === 'fly' && wall < (S.ts > .5 ? 6 : 4);
    if (opts.look && S.mode === 'fly' && !lined) {   // look ahead along the turn it is about to make; if that arc hits something, bend the plan
      const w = wantDir(S, aim), tail = Math.min(dAim, 8);
      if (!arcClear(S, w[0], w[1], rate, tail)) { let best = null, bs = Infinity;
        for (const [a, b] of [[.25, 0], [-.25, 0], [0, .3], [0, -.3], [.5, 0], [-.5, 0], [.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3], [.8, 0], [-.8, 0], [0, .6]]) {
          const yy = w[0] + a, pp = pit1(w[1] + b), c = Math.abs(a) + Math.abs(b); if (c < bs && arcClear(S, yy, pp, rate, 4)) { bs = c; best = [yy, pp]; } }
        if (best) { const far = G.dirOf(best[0], best[1], [0, 0, 0]); aim = [S.p[0] + far[0] * 10, S.p[1] + far[1] * 10, S.p[2] + far[2] * 10]; } else danger = true; } }
    if (danger) {   // something solid close ahead: of a few ways out, take the free one nearest to where it wants to go
      let best = null, bs = -Infinity; const w = wantDir(S, aim);
      for (const [a, b] of [[0, 0], [.5, 0], [-.5, 0], [0, .45], [0, -.45], [1, 0], [-1, 0], [.5, .4], [-.5, .4]]) {
        const yy = S.yaw + a, pp = clamp(S.pitch + b, -TU.pitchMax, TU.pitchMax), dd = G.dirOf(yy, pp, [0, 0, 0]), free = Math.min(12, G.firstSolid(S.p, dd, 40, TU.r));
        const sc = free * 3 - Math.abs(wrap(w[0] - yy)) * 4 - Math.abs(w[1] - pp) * 4; if (sc > bs) { bs = sc; best = [yy, pp]; } }
      const far = G.dirOf(best[0], best[1], [0, 0, 0]); aim = [S.p[0] + far[0] * 10, S.p[1] + far[1] * 10, S.p[2] + far[2] * 10]; }
    const e2 = errTo(S, aim);
    const want = S.mode === 'aim' ? em > .004 : (!lined || !clear || preHold || danger);
    if (REASON && S.mode === 'fly') { const k = !want ? 'free' : danger ? 'danger' : !lined ? 'turn' : !clear ? 'blocked' : 'prehold'; REASON[k] = (REASON[k] || 0) + DT * opts.react / Math.max(1e-3, opts.react); }
    hold(S, want);
    const rr = S.mode === 'aim' ? 3 : danger ? Math.max(rate, 3) : rate;
    cmd = { aim, rate: rr };
    const em2 = Math.hypot(e2[0] * Math.cos(S.pitch), e2[1]);
    if (want && em2 > 1e-4) { const k = Math.min(1, rr * DT / em2) * (opts.over || 1); G.drag(S, e2[0] * k / TU.radPerPx, -e2[1] * k / TU.radPerPx); }
  };
}
const REASON = process.env.REASON ? {} : null; process.on('exit', () => { if (REASON) console.log('decision steps by reason', JSON.stringify(REASON)); });
const BOTS = {
  idle: () => () => {},
  random: (r) => { let w = 0, dx = 0, dy = 0; return (S) => {   // holds and drags at random
    if ((w -= DT) <= 0) { w = .15 + r() * .6; if (r() < .55) { G.press(S); dx = (r() - .5) * 900; dy = (r() - .5) * 500; } else G.release(S); }
    if (S.in.down) G.drag(S, dx * DT, dy * DT); }; },
  novice: (r) => {   // goes straight for the nearest target on screen (no plan round pillars), notices walls late, turns in hard jerks, lets go early
    let wait = 0, cmd = null, tgt = -1, tgtFor = -1, dodge = 0; const seeWall = 18 + r() * 18;   // notices a wall or pillar 18 to 36 units out at full speed (a quarter to half a second)
    return (S) => {
      if (S.end) { G.release(S); return; }
      if ((wait -= DT) > 0) { if (cmd && S.in.down) G.drag(S, cmd[0], cmd[1]); return; }
      wait = .22 + r() * .12;
      if (tgtFor !== S.nHit || tgt < 0 || S.hit[tgt] || r() < .15) { tgtFor = S.nHit; let b = -1, bs = Infinity; const d = G.dirOf(S.yaw, S.pitch, [0, 0, 0]);
        for (let i = 0; i < N; i++) if (!S.hit[i]) { const v = nrm(sub([T[i].x, T[i].y, T[i].z], S.p)), s = angle(d, v) * 30 + len(sub([T[i].x, T[i].y, T[i].z], S.p)) * .3 + r() * 6 + (clearLine(S.p, [T[i].x, T[i].y, T[i].z], .1) ? 0 : 40); if (s < bs) { bs = s; b = i; } } tgt = b; }   // prefers what it can see
      if (tgt < 0) return; const aim = [T[tgt].x, T[tgt].y, T[tgt].z], e = errTo(S, aim), em = Math.hypot(e[0] * Math.cos(S.pitch), e[1]);
      const d = G.dirOf(S.yaw, S.pitch, [0, 0, 0]), wall = G.firstSolid(S.p, d, 200, TU.r), tDist = len(sub(aim, S.p));
      if (S.mode === 'aim') { if (!S.in.down && S.rt > .4 + r()) G.press(S); else if (S.in.down && em < .03) G.release(S);   // taps to fire after a moment
        else if (S.in.down) { cmd = [e[0] * .5 / TU.radPerPx, -e[1] * .5 / TU.radPerPx]; G.drag(S, cmd[0], cmd[1]); } return; }
      const near = wall < (S.ts > .5 ? seeWall : 9) && wall < tDist;   // a wall or pillar before the target
      if (em > .09 || near) { G.press(S); const rate = em / wait * (1.3 + r() * .5); cmd = em > 1e-4 && !near ? [e[0] / em * rate * DT / TU.radPerPx, -e[1] / em * rate * DT / TU.radPerPx] : [0, 0];
        if (near) { if (!dodge) dodge = r() < .5 ? -1 : 1; cmd[0] += dodge * (1.2 + r() * 1.2) * DT / TU.radPerPx; } else dodge = 0; G.drag(S, cmd[0], cmd[1]); }
      else { G.release(S); cmd = null; }
    }; },
  decent: (r) => pilot({ r, rate: 2.4, adapt: false, tol: .035, react: .08, greedy: true, noise: .6, over: 1.1 }),
  expert: (r) => pilot({ r, rate: 2, adapt: true, tol: .02, react: .02, greedy: false, noise: .3, look: true, rollouts: 6 }),
  // variants for the planning check
  'expert-greedy': (r) => pilot({ r, rate: 2, adapt: true, tol: .02, react: .02, greedy: true, noise: .3, look: true }),
  'expert-snap': (r) => pilot({ r, rate: 6, adapt: false, tol: .02, react: .02, greedy: false, noise: .3, look: true, rollouts: 6 }),
  'expert-gentle': (r) => pilot({ r, rate: .7, adapt: false, tol: .02, react: .02, greedy: false, noise: .3, look: true, rollouts: 6 }),
};
function run(bot, seed, cap, onStep) {
  const S = G.makeSim(seed), act = BOTS[bot](rng(seed * 7919 + 13));
  let n = 0;
  while (!S.over && S.rt < cap) {
    act(S); G.step(S, DT); n++;
    if (onStep) onStep(S); S.ev.length = 0;
    if (!isFinite(S.p[0] + S.p[1] + S.p[2] + S.v + S.yaw + S.pitch + S.ts)) throw new Error('NaN at ' + S.rt);
  }
  return { hits: S.nHit, clear: S.end === 'clear', time: S.end === 'clear' ? S.clearT : null, end: S.end || 'cap', t: S.t, wt: S.wt, st: S.st, v: S.v, over: S.over };
}
const q = (a, f) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
function report(bn, rs) {
  const H = rs.map(r => r.hits), cl = rs.filter(r => r.clear), ends = {}; for (const r of rs) ends[r.end] = (ends[r.end] || 0) + 1;
  const sum = k => rs.reduce((a, r) => a + r.st[k], 0), tt = rs.reduce((a, r) => a + r.t, 0), turned = sum('turned');
  console.log(`${bn.padEnd(14)} hits p10/med/p90 ${q(H, .1)}/${q(H, .5)}/${q(H, .9)} of ${N}  cleared ${(cl.length / rs.length * 100).toFixed(0)}%` + (cl.length ? `  clear time med ${q(cl.map(r => r.time), .5).toFixed(1)}s best ${Math.min(...cl.map(r => r.time)).toFixed(1)}s` : '') + `  ends ${JSON.stringify(ends)}`);
  console.log(`${''.padEnd(14)} run ${q(rs.map(r => r.t), .5).toFixed(1)}s real / ${q(rs.map(r => r.wt), .5).toFixed(2)}s world  held ${(sum('slowReal') / Math.max(1e-9, tt) * 100).toFixed(0)}% of the run, ${(sum('holds') / rs.length).toFixed(1)} holds  turned ${(turned / rs.length / Math.PI * 180).toFixed(0)}deg/run sharpness ${(sum('sharp') / Math.max(1e-9, turned)).toFixed(2)}  speed lost: turns ${(sum('turnLoss') / rs.length).toFixed(0)} drag ${(sum('dragLoss') / rs.length).toFixed(0)} won back ${(sum('gain') / rs.length).toFixed(0)}`);
}

/* ---------- three.js + headless-gl helpers for smoke and frames ---------- */
function glKit(w, h) {
  const createGL = require('gl'), gl = createGL(w, h, { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('headless-gl gave no context (run under xvfb-run -a)');
  global.THREE = require(path.join(ROOT, 'lab-vendor', 'three.min.js'));
  const canvas = { width: w, height: h, style: {}, addEventListener() {}, removeEventListener() {}, getContext: (k) => (k === 'webgl' || k === 'experimental-webgl') ? gl : null };
  try { Object.defineProperty(gl, 'canvas', { value: canvas, configurable: true }); } catch (_) { gl.canvas = canvas; }
  return { gl, canvas };
}
function glToCanvas(gl, w, h, lib) {
  const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const cv = lib.createCanvas(w, h), ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  ctx.putImageData(img, 0, 0); return { cv, ctx };
}

if (args[0] === 'smoke') {
  const lib = require('@napi-rs/canvas'), out = args[1]; if (out) fs.mkdirSync(out, { recursive: true });
  for (const [Wp, Hp, dp] of [[390, 844, 2], [844, 390, 2], [1280, 720, 1], [1000, 300, 2]]) {
    const { gl, canvas } = glKit(Wp * dp, Hp * dp), hudCv = lib.createCanvas(Wp * dp, Hp * dp); hudCv.addEventListener = () => {}; hudCv.style = {};
    const H = {}, on = (id, k, f) => (H[id + ':' + k] = H[id + ':' + k] || []).push(f), fireH = (id, k, e) => { for (const f of H[id + ':' + k] || []) f(e); };
    const el = id => ({ id, hidden: false, disabled: false, style: {}, textContent: '', addEventListener(k, f) { on(id, k, f); }, focus() {}, setPointerCapture() {}, closest() { return null; } });
    const els = { '#gl': canvas, '#hud': hudCv };
    let errs = 0;
    Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: dp, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ paddingTop: '0px', paddingLeft: '0px' }),
      addEventListener(k, f) { on('win', k, f); }, screen: {}, requestAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} }, performance: { now: () => 0 } });
    global.document = { querySelector: s => els[s] || (els[s] = el(s)), querySelectorAll: () => [], addEventListener() {}, hidden: false, documentElement: {} };
    Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
    const origErr = console.error; console.error = (...a) => { errs++; origErr(...a); };
    (0, eval)('(function () {\n' + block('sim') + block('draw') + block('ui') + '\n})()');
    const L = window.__LAB; if (!L.sc) throw new Error('3D scene did not build');
    const chk = () => { const S = L.S; if (!isFinite(S.p[0] + S.p[1] + S.p[2] + S.v + S.yaw + S.pitch + S.ts + S.t)) throw new Error('NaN in sim'); const p = L.sc.cam.position; if (!isFinite(p.x + p.y + p.z)) throw new Error('NaN camera'); };
    if (els['#title'].hidden) throw new Error('title card not showing');
    for (let i = 0; i < 120; i++) L.tick(L.STEP); L.render(1 / 60); chk();
    if (out) fs.writeFileSync(path.join(out, `bullet-smoke-title-${Wp}x${Hp}.png`), glToCanvas(gl, Wp * dp, Hp * dp, lib).cv.toBuffer('image/png'));
    fireH('#playBtn', 'click'); if (L.G.mode !== 'play') throw new Error('play did not start');
    // a pilot drives the page by pointer: its holds become pointerdown/up, its drags become pointermove in CSS px
    let fingerDown = false, fxp = Wp / 2, fyp = Hp / 2, pid = 1;
    const ptr = (k, x, y) => fireH('#stage', k, { pointerId: pid, clientX: x, clientY: y, preventDefault() {}, target: null });
    const shadow = { in: { down: false, taps: 0 }, pend: [0, 0] };
    let runs = 0, clears = 0, steps = 0, renders = 0, turned = false, restartsByTap = 0, cardTaps = 0, moves = 0, botName = 'expert', act = null, hitsTotal = 0;
    const newAct = () => { act = BOTS[botName](rng(Wp * 31 + runs)); };
    newAct();
    while (runs < 4 && steps++ < 120 * 600) {
      const S = L.S;
      if (L.G.mode === 'over' || (S.end && S.endT > .2)) {   // ended: restart by tapping (stage tap in the first second, the card after)
        if (fingerDown) { ptr('pointerup', fxp, fyp); fingerDown = false; }
        if (S.end === 'clear') clears++; hitsTotal += S.nHit; runs++;
        if (runs % 2 === 1 && L.G.mode !== 'over') { ptr('pointerdown', Wp * .5, Hp * .5); ptr('pointerup', Wp * .5, Hp * .5); restartsByTap++; }
        else { while (L.G.mode !== 'over') { L.tick(L.STEP); if (steps++ > 120 * 600) throw new Error('never reached the end card'); }
          if (els['#over'].hidden) throw new Error('over card hidden'); fireH('#over', 'pointerdown', { target: { closest: () => null }, stopPropagation() {} }); cardTaps++; }
        if (L.G.mode !== 'play' || L.S.mode !== 'aim' || L.S.t > 0) throw new Error('tap to go again failed');
        botName = runs === 2 ? 'random' : 'expert'; newAct(); continue;
      }
      // what the pilot wants this step, worked out on a shadow copy, then sent through the page's pointer handlers (no fresh press after the end: that's a restart, tested above)
      const c = G.cloneSim(S); c.in = { down: fingerDown, taps: 0 }; c.pend = [0, 0]; act(c);
      const wantDown = c.in.down, dx = c.pend[0] / TU.radPerPx, dy = -c.pend[1] / TU.radPerPx;
      if (wantDown && !fingerDown && !S.end) { fxp = Wp * (.3 + .4 * (steps % 7) / 7); fyp = Hp * .6; ptr('pointerdown', fxp, fyp); fingerDown = true; if (!L.S.in.down) throw new Error('pointerdown did not hold'); }
      if (fingerDown && (dx || dy)) { fxp += dx; fyp += dy; ptr('pointermove', fxp, fyp); moves++; }
      if (!wantDown && fingerDown) { ptr('pointerup', fxp, fyp); fingerDown = false; if (L.S.in.down) throw new Error('pointerup did not let go'); }
      if (steps === 500) { fireH('#pauseBtn', 'click'); if (els['#pause'].hidden) throw new Error('pause card hidden'); const t0 = L.S.rt; L.tick(L.STEP); if (L.S.rt !== t0) throw new Error('ran while paused'); L.render(0); fireH('#resumeBtn', 'click'); fingerDown = false; }
      if (steps === 1100 && !turned) { turned = true; global.innerWidth = Hp; global.innerHeight = Wp; fireH('win', 'resize'); L.render(1 / 60); chk(); global.innerWidth = Wp; global.innerHeight = Hp; fireH('win', 'resize'); }
      L.tick(L.STEP); if (steps % 45 === 0) { L.render(1 / 60); renders++; chk(); }
      if (out && steps === 700) fs.writeFileSync(path.join(out, `bullet-smoke-mid-${Wp}x${Hp}.png`), (() => { L.render(1 / 60); const r = glToCanvas(gl, Wp * dp, Hp * dp, lib); r.ctx.drawImage(hudCv, 0, 0); return r.cv.toBuffer('image/png'); })());
    }
    if (runs < 4) throw new Error('runs did not end (' + runs + ')');
    fireH('#pauseBtn', 'click'); fireH('#quitBtn', 'click'); if (els['#title'].hidden) throw new Error('quit did not return to title');
    fireH('#playBtn', 'click'); for (let i = 0; i < 100; i++) L.tick(L.STEP); fireH('#pauseBtn', 'click'); fireH('#soundBtn', 'click'); fireH('#resumeBtn', 'click'); L.render(1 / 60); chk();
    console.error = origErr; if (errs) throw new Error(errs + ' console errors');
    console.log(`smoke ${Wp}x${Hp} @${dp}x: ok, ${runs} runs (${clears} cleared, ${hitsTotal} targets), ${restartsByTap} restarted by a stage tap, ${cardTaps} by tapping the card, ${moves} pointer moves, ${renders} frames drawn`);
  }
  process.exit(0);
}
if (args[0] === 'frames') {
  const lib = require('@napi-rs/canvas'), out = args[1] || '.'; fs.mkdirSync(out, { recursive: true });
  for (const [name, cw, ch] of [['port', 390, 844], ['land', 844, 390]]) {
    const dp = 2, W = cw * dp, H = ch * dp, { gl, canvas } = glKit(W, H);
    const D = new Function(block('sim') + block('draw') + '\nreturn { makeFx, fxFeed, fxStep, makeScene, updateScene, drawHud, makeSim, step };')();
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    const sc = D.makeScene(renderer), V = { cw: W, ch: H, dpr: dp, safeTop: 0, safeLeft: 0, safeBot: 0, hint: true, best: 0 };
    const save = (S, fx, tag, now) => { D.updateScene(sc, S, fx, now, 1 / 60, cw, ch); renderer.render(sc.scene, sc.cam); const { cv, ctx } = glToCanvas(gl, W, H, lib), hc = lib.createCanvas(W, H); D.drawHud(hc.getContext('2d'), S, V, fx, now, sc); ctx.drawImage(hc, 0, 0);
      const f = path.join(out, `bullet-${name}-${tag}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); console.log(f); };
    { const S = D.makeSim(1), fx = D.makeFx(); save(S, fx, 'aim', 1); }
    for (const [bot, seed, wantTags] of [['expert', 3, 1], ['novice', 5, 0]]) {
      const fx = D.makeFx(); let k = 0, shot = {}, pend = [], rt0 = 0;
      run(bot, seed, 200, S => { const evs = S.ev; D.fxFeed(fx, evs, S); D.fxStep(fx, DT * S.ts, DT, S); k++;
        if (k % 2 === 0) D.updateScene(sc, S, fx, S.rt, 2 * DT, cw, ch);
        const tag = (t, delay) => { if (!shot[t]) { shot[t] = 1; pend.push([S.rt + delay, bot + '-' + t]); } };
        for (const e of evs) { if (e.k === 'xray' && wantTags && S.nHit >= 1) tag('xray', .17); if (e.k === 'hit' && wantTags && e.n >= 2) tag('shatter', .12); if (e.k === 'slowIn' && S.nHit >= 1) tag('held', .45); if (e.k === 'dead' || e.k === 'tumble' || e.k === 'clear') tag('end', .5); }
        if (S.mode === 'fly' && S.ts > .95 && S.nHit >= 1 && !S.end) tag('flight', 0);
        for (let i = pend.length - 1; i >= 0; i--) if (S.rt >= pend[i][0]) { save(S, fx, pend[i][1], S.rt); pend.splice(i, 1); } });
      void rt0;
    }
  }
  process.exit(0);
}
const seeds = +opt('seeds', 40), cap = +opt('cap', 240);
if (args[0] === 'plan') {
  for (const bn of ['expert', 'expert-greedy', 'expert-snap', 'expert-gentle']) { const rs = []; for (let s = 1; s <= seeds; s++) rs.push(run(bn, s * 101 + 7, cap)); report(bn, rs); }
  const keep = [TU.turnA, TU.turnB]; TU.turnA = 0; TU.turnB = 0;
  for (const bn of ['expert-greedy', 'decent', 'novice']) { const rs = []; for (let s = 1; s <= seeds; s++) rs.push(run(bn, s * 101 + 7, cap)); report(bn + ' (no turn cost)', rs); }
  TU.turnA = keep[0]; TU.turnB = keep[1];
  process.exit(0);
}
if (args[0] === 'trace') { const bn = args[1] || 'expert', sd = +(args[2] || 108); let k = 0;
  const r = run(bn, sd, cap, S => { for (const e of S.ev) if (e.k !== 'slowIn' && e.k !== 'slowOut') console.log(S.rt.toFixed(2), S.t.toFixed(2), e.k, e.i ?? '', e.what ?? '', 'v', S.v.toFixed(0), 'p', S.p.map(v => v.toFixed(1)).join(','), 'yaw', (S.yaw / Math.PI * 180).toFixed(0), 'pitch', (S.pitch / Math.PI * 180).toFixed(0));
    if (++k % +(opt('every', 60)) === 0) console.log('   ', S.rt.toFixed(2), S.mode, S.in.down ? 'HOLD' : 'free', 'ts', S.ts.toFixed(2), 'v', S.v.toFixed(0), 'p', S.p.map(v => v.toFixed(1)).join(','), 'yaw', (S.yaw / Math.PI * 180).toFixed(0)); });
  console.log(JSON.stringify(r)); process.exit(0); }
if (args[0] === 'order') { const S = G.makeSim(1); const o = planOrder(S, false); let tot = 0, L = 0, d = [0, 0, 1], prev = -1;
  for (const j of o) { const leg = prev < 0 ? null : TT[prev][j]; if (leg) { const a = angle(d, leg.out) + leg.bend; tot += a; L += leg.L; d = leg.in; console.log(prev, '->', j, 'len', leg.L.toFixed(1), 'turn', (a / Math.PI * 180).toFixed(0)); } else { const v = nrm(sub([T[j].x, T[j].y, T[j].z], S.p)); tot += angle(d, v); d = v; L += len(sub([T[j].x, T[j].y, T[j].z], S.p)); console.log('start ->', j); } prev = j; }
  console.log('order', o.join(' '), 'total turn', (tot / Math.PI * 180).toFixed(0), 'deg, length', L.toFixed(0)); process.exit(0); }
const bots = opt('bots', 'idle,random,novice,decent,expert').split(',');
console.log(`seeds ${seeds}, cap ${cap}s real` + (opt('tune', '') ? ', tune ' + opt('tune', '') : ''));
for (const bn of bots) { const t0 = Date.now(), rs = []; for (let s = 1; s <= seeds; s++) rs.push(run(bn, s * 101 + 7, cap)); report(bn, rs); if (process.env.TIMING) console.log('   ', ((Date.now() - t0) / 1000).toFixed(1) + 's'); }
