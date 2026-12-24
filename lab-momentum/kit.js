/* MOMENTUM KIT: what the three momentum prototypes share (hitch.html, strength.html, money.html).
   One rule holds in all three: the ground is custard. Hit it fast and it's solid; go too slow and you sink, and
   sinking is the only way to lose. Each page adds its own idea on top as one GAME object.
   Four parts: sim (no screen, no clock; the bots run it), look (needs only a 2D context), sound, page (cards, input, loop).
   World units, y grows downward, x runs right forever. */
const MK = (() => {
'use strict';
/* ---------- sim ---------- */
const DX = 20, X0 = -1600, GR = 1500, RAD = 55;
const RULE = {
  vs0: 280, vsUp: 4.5, vsMax: 1900,   // the speed the custard needs to hold you: 280 u/s at the start, 4.5 more every second, so every run ends
  sinkMin: .4, sinkK: .75,            // sinking: about 2.5 s just under that speed, 0.9 s from a dead stop
  rise: 2, airRise: 3,
  jump: 940, slam: 1100, slamG: 2.4, coyote: .1, buffer: .13,
};
function rnd(S) { let a = (S.gr = (S.gr + 0x6D2B79F5) >>> 0); a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = u => u * u * (3 - 2 * u);
const endX = S => X0 + (S.gy.length - 1) * DX;
function gyAt(S, x) { let f = (x - X0) / DX, i = Math.floor(f); if (i < 0) return S.gy[0]; if (i >= S.gy.length - 1) return S.gy[S.gy.length - 1]; f -= i; return S.gy[i] * (1 - f) + S.gy[i + 1] * f; }
const slopeAt = (S, x) => (gyAt(S, x + 10) - gyAt(S, x - 10)) / 20;
function fill(S, len, f) { const n = Math.max(1, Math.round(len / DX)), y0 = S.gy[S.gy.length - 1]; for (let i = 1; i <= n; i++) S.gy.push(y0 + f(i / n)); }
/* course pieces: each starts and ends flat, so they join up */
const flat = (S, len, down = 0) => fill(S, len, u => down * smooth(u));
const drop = (S, len, h) => fill(S, len, u => h * smooth(u));                                   // h > 0 goes down, h < 0 climbs
const hump = (S, len, k) => { const h = Math.min(170, k * Math.pow(speed(S.p), 2) / (2 * GR)); fill(S, len, u => -h * Math.pow(Math.sin(Math.PI * u), 2)); };   // a bump that costs you a share k of your speed's climb, so one never stops you by itself
function world(seed, v0) {
  const S = { t: 0, gr: (Math.imul((seed >>> 0) || 1, 2654435761) >>> 0) || 7, gy: [], things: [], id: 1, ev: [], over: false, maxX: 0, top: 0, vs: RULE.vs0,
    p: { x: 0, y: 0, r: RAD, vx: v0, vy: 0, gnd: true, gt: 9, air: 0, since: 0, sink: 0, slam: false, q: 0 } };
  for (let x = X0; x <= 600; x += DX) S.gy.push(0);
  S.p.y = -RAD; return S;
}
const speed = p => p.gnd ? Math.hypot(p.vx, p.vy) : Math.abs(p.vx);   // how fast you're running; going up or falling doesn't count
const metres = S => Math.max(0, Math.round(S.maxX / 50));
/* one body moving over the custard. o: g gravity times in the air, fr ground friction, air air friction, drag share of speed lost a second.
   stick: hugs the ground over a crest. Past 1500 the air pushes back hard, so nobody runs away for good */
function move(S, dt, o) {
  const p = S.p; S.t += dt;
  p.vy += GR * (p.gnd ? 1 : o.g || 1) * (p.slam ? RULE.slamG : 1) * dt;
  const sp = Math.hypot(p.vx, p.vy); if (sp > 1) { const f = Math.max(0, 1 - ((o.drag || 0) + Math.max(0, sp - 1500) * 6e-4 + (p.gnd ? o.fr * (1 + 2 * p.sink) : o.air || 0) / sp) * dt); p.vx *= f; if (p.gnd) p.vy *= f; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  const gy = gyAt(S, p.x), s = slopeAt(S, p.x), L = Math.sqrt(1 + s * s), was = p.gnd;
  if (p.y + p.r * L >= gy || (o.stick && was && gy - p.y - p.r * L < 70)) {
    p.y = gy - p.r * L; const vn = (p.vx * s - p.vy) / L; let vt = (p.vx + p.vy * s) / L;   // vn < 0 is into the ground
    if (!was && p.vx > 0) vt = clamp(vt, p.vx * .97, p.vx * 1.08);   // where you come down barely changes your speed: only the game's own rules do
    if (!was && p.air > .08) S.ev.push({ k: 'land', v: -vn, air: p.air, x: p.x, y: gy, slam: p.slam });
    p.vx = vt / L; p.vy = vt * s / L; p.gnd = true; p.gt += dt; p.since = 0; p.slam = false; p.air = 0;
  } else { p.gnd = false; p.gt = 0; p.since += dt; p.air += dt; }
  if (p.x > S.maxX) S.maxX = p.x; S.top = Math.max(S.top, speed(p));
}
/* the shared way to lose */
function custard(S, dt) {
  const p = S.p, v = speed(p); S.vs = Math.min(RULE.vsMax, RULE.vs0 + RULE.vsUp * S.t);
  if (p.gnd) { if (v < S.vs) { if (p.sink === 0) S.ev.push({ k: 'sink' }); p.sink += dt * (RULE.sinkMin + RULE.sinkK * (1 - v / S.vs)); } else p.sink -= dt * RULE.rise; } else if (v >= S.vs) p.sink -= dt * RULE.airRise;
  p.sink = Math.max(0, p.sink);
  if (p.sink >= 1) { S.over = true; S.ev.push({ k: 'die', x: p.x, y: gyAt(S, p.x) }); }
}
/* one-button body, used by the two single-character games: press to jump, press in the air for the page's own air move */
function tryJump(S) {
  const p = S.p; if (!(p.gnd || (p.since < RULE.coyote && p.vy > -200))) return false;
  const k = clamp(speed(p) / S.vs, 0, 1) * (1 - .5 * p.sink); if (k < .45) return false;        // stuck in the custard there's nothing to push off
  p.vy = Math.min(p.vy, 0) - RULE.jump * k; p.gnd = false; p.since = 9; p.air = 0; p.gt = 0; p.slam = false; p.q = 0; p.y -= 2;
  S.ev.push({ k: 'jump', x: p.x, y: p.y }); return true;
}

/* ---------- look ---------- */
const DISPLAY = "'Anton', Impact, 'Arial Black', sans-serif", UI = "'Inter', system-ui, sans-serif", TAU = Math.PI * 2;
const INK = '#17131f', CREAM = '#fff6df';
function makeView(cw, ch, dpr, safeTop) { return { cw, ch, dpr, safeTop: safeTop || 0, hud: true, best: 0, tall: ch > cw * 1.1 }; }
const makeCam = () => ({ x: 0, y: 0, z: 1, sc: 1, init: false });
/* the camera never shakes. It sits so you're near the left edge with the road ahead in view, and pulls out a little with speed */
function camStep(C, S, V, dt) {
  const p = S.p, sp = speed(p), up = Math.max(0, gyAt(S, p.x) - p.y - 330);
  const zt = 1 + clamp((sp - 700) / 1000, 0, 1) * (V.tall ? .42 : .3) + clamp(up / 900, 0, .5), k = C.init ? 1 - Math.exp(-dt * 2.2) : 1;
  C.z += (zt - C.z) * k;
  C.sc = V.tall ? V.cw / (1080 * C.z) : Math.min(V.cw / (1420 * C.z), V.ch / (640 * C.z)); if (!V.tall) C.sc = Math.max(C.sc, V.cw / (2400 * C.z));
  const vw = V.cw / C.sc, vh = V.ch / C.sc, gh = gyAt(S, p.x) * .55 + gyAt(S, p.x + vw * .35) * .45;
  const tx = p.x + vw * (V.tall ? .33 : .25); let ty = gh - vh * (V.tall ? .15 : .2) - up * .5;
  C.x = tx; if (!C.init) C.y = ty; C.y += (ty - C.y) * (1 - Math.exp(-dt * 6));
  const lo = p.y + p.r * 2 - vh / 2 + 40, hi = p.y - p.r * 3.4 + vh / 2 - 60 / C.sc; if (C.y < lo) C.y = lo; if (C.y > hi) C.y = hi;
  C.init = true;
}
const toWorld = (V, C, sx, sy) => [C.x + (sx - V.cw / 2) / C.sc, C.y + (sy - V.ch / 2) / C.sc];
const makeFx = () => ({ parts: [], floats: [], rings: [], seed: 7, dead: 0, pop: 0, squash: 0, wake: 0, trail: [] });
const fr = fx => (fx.seed = (fx.seed * 16807) % 2147483647) / 2147483647;
function burst(fx, x, y, n, col, sp, o = {}) { for (let i = 0; i < n && fx.parts.length < 160; i++) { const a = o.up ? -Math.PI * (.12 + .76 * fr(fx)) : fr(fx) * TAU, s = sp * (.35 + fr(fx)); fx.parts.push({ x, y, vx: Math.cos(a) * s + (o.vx || 0), vy: Math.sin(a) * s, t: (o.life || .5) * (.6 + .6 * fr(fx)), r: (o.r || 9) * (.6 + fr(fx) * .8), c: col, sq: !!o.sq, a: fr(fx) * 6, w: (fr(fx) - .5) * 14 }); } }
function float(fx, s, size, c, dy = 0) { fx.floats.push({ s, size, c, t: 1, dy }); if (fx.floats.length > 4) fx.floats.shift(); }
function fxStep(fx, dt, S, pal) {
  for (const q of fx.parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1300 * dt; q.a += q.w * dt; } fx.parts = fx.parts.filter(q => q.t > 0);
  for (const f of fx.floats) f.t -= dt * 1.1; fx.floats = fx.floats.filter(f => f.t > 0);
  for (const r of fx.rings) r.t -= dt * 2.8; fx.rings = fx.rings.filter(r => r.t > 0);
  fx.pop = Math.max(0, fx.pop - dt * 5); fx.squash *= Math.exp(-dt * 9); if (fx.dead > 0) fx.dead += dt;
  if (!S || S.over) return; const p = S.p, sp = speed(p);
  if (p.gnd && !p.fly) { fx.wake += sp * dt; if (fx.wake > 70) { fx.wake = 0; burst(fx, p.x - p.r * .5, gyAt(S, p.x), sp > S.vs ? 1 + (sp > 1000) : 1, pal.hi, 120 + sp * .16, { up: true, vx: p.vx * .25, r: 8 + sp * .004, life: .45 }); } }
}
function baseEvents(fx, evs, S, pal) {
  for (const e of evs) {
    if (e.k === 'land') { fx.squash = clamp(e.v / 1500, .1, .5); burst(fx, e.x, e.y, clamp(e.v / 110, 3, 14) | 0, pal.hi, 160 + e.v * .3, { up: true, vx: S.p.vx * .4, r: 11 }); }
    else if (e.k === 'jump') { fx.squash = -.3; burst(fx, e.x, e.y + 50, 5, pal.hi, 220, { up: true, vx: S.p.vx * .3 }); }
    else if (e.k === 'die') { fx.dead = 1e-6; burst(fx, e.x, e.y, 16, pal.hi, 330, { up: true, r: 15, life: .8 }); }
  }
}
/* the gremlin. o: c colour, mood 0 (grin) to 1 (panic), jack 0..1 how muscular, tilt, t, crouch, look */
function gremlin(g, x, y, r, o) {
  const c = o.c || '#86d64e', d = o.d || '#4f9a2c', m = o.jack || 0, mood = o.mood || 0, t = o.t || 0; g.save(); g.translate(x, y); g.rotate(o.tilt || 0); g.scale(1 + (o.squash || 0) * .5, 1 - (o.squash || 0) * .6);
  g.lineJoin = 'round'; g.lineCap = 'round'; const line = r * .09, run = o.run ? Math.sin(t * 22) : 0;
  const blob = (px, py, rx, ry, col, a = 0) => { g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = line; g.beginPath(); g.ellipse(px, py, rx, ry, a, 0, TAU); g.stroke(); g.fill(); };
  const sh = r * (.42 + .55 * m), arm = r * (.15 + .3 * m);
  blob(-r * .28 + run * r * .3, r * .82, r * .24, r * .2, d); blob(r * .28 - run * r * .3, r * .82, r * .24, r * .2, d);                            // feet
  blob(-sh - arm * .5, r * .12, arm * 1.05, arm * 1.25, d, .5);                                                                                      // back arm
  g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = line; g.beginPath(); g.moveTo(-r * .34, r * .8); g.quadraticCurveTo(-r * .5, r * .3, -sh, -r * .05); g.quadraticCurveTo(0, -r * .4 - m * r * .15, sh, -r * .05); g.quadraticCurveTo(r * .5, r * .3, r * .34, r * .8); g.closePath(); g.stroke(); g.fill();
  if (m > .3) { g.strokeStyle = d; g.lineWidth = line * .8; g.beginPath(); g.moveTo(0, r * .08); g.lineTo(0, r * .55); g.moveTo(-sh * .55, r * .22); g.quadraticCurveTo(-sh * .2, r * .34, 0, r * .2); g.quadraticCurveTo(sh * .2, r * .34, sh * .55, r * .22); g.stroke(); }
  blob(sh + arm * .4, r * .12, arm * 1.05, arm * 1.25, c, -.5); blob(sh + arm * .9 + r * .06, -r * (.02 + .3 * m) + (mood > .5 ? -r * .45 : 0), arm * .75, arm * .75, c);   // front arm and fist
  const hy = -r * (.42 + .12 * m), hr = r * .56, flop = Math.sin(t * 9) * .08 + (o.flap || 0);
  for (const s of [-1, 1]) { g.save(); g.translate(s * hr * .7, hy - hr * .1); g.rotate(s * (-.25 + flop) - (o.flap || 0) * .4); g.fillStyle = s < 0 ? d : c; g.strokeStyle = INK; g.lineWidth = line; g.beginPath(); g.moveTo(0, -hr * .4); g.quadraticCurveTo(s * hr * .9, -hr * .85, s * hr * 1.5, -hr * .45); g.quadraticCurveTo(s * hr * .8, hr * .3, 0, hr * .35); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  blob(0, hy, hr * 1.04, hr * .9, c);
  const ew = hr * (.3 + mood * .08); for (const s of [-1, 1]) { const ex = hr * .16 + s * hr * .36; g.fillStyle = '#fffbe8'; g.strokeStyle = INK; g.lineWidth = line * .7; g.beginPath(); g.arc(ex, hy - hr * .14, ew * (s < 0 ? 1.12 : .95), 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(ex + ew * (.34 - mood * .3), hy - hr * .14 + mood * ew * .3, ew * (.45 - mood * .18), 0, TAU); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = line; if (mood < .5) { g.beginPath(); g.moveTo(-hr * .5 + hr * .2, hy - hr * .5); g.lineTo(hr * .02, hy - hr * .38); g.moveTo(hr * .82, hy - hr * .55); g.lineTo(hr * .4, hy - hr * .38); g.stroke(); }  // brows
  if (mood > .5) { g.fillStyle = '#5a1f2a'; g.beginPath(); g.ellipse(hr * .16, hy + hr * .5, hr * .22, hr * .28, 0, 0, TAU); g.fill(); g.stroke(); }
  else { g.fillStyle = '#5a1f2a'; g.beginPath(); g.moveTo(-hr * .4, hy + hr * .3); g.quadraticCurveTo(hr * .2, hy + hr * .5, hr * .75, hy + hr * .22); g.quadraticCurveTo(hr * .3, hy + hr * .95, -hr * .4, hy + hr * .3); g.fill(); g.stroke();
    g.fillStyle = '#fffbe8'; for (const k of [-.12, .2, .48]) { g.beginPath(); g.moveTo(hr * (k - .09), hy + hr * .41); g.lineTo(hr * (k + .09), hy + hr * .4); g.lineTo(hr * k, hy + hr * .58); g.fill(); } }
  g.restore(); g.globalAlpha = 1;
}
function sky(g, S, V, C, pal) {
  const { cw, ch, dpr } = V; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  const hz = clamp(ch / 2 + (gyAt(S, C.x) - C.y) * C.sc, ch * .3, ch), sk = g.createLinearGradient(0, 0, 0, hz); sk.addColorStop(0, pal.sky0); sk.addColorStop(1, pal.sky1); g.fillStyle = sk; g.fillRect(0, 0, cw, ch);
  const u = Math.min(cw, ch) / 390;
  g.fillStyle = pal.sun; g.beginPath(); g.arc(cw * .74, hz - 150 * u, 62 * u, 0, TAU); g.fill();
  for (let L = 0; L < 2; L++) { const par = (L ? .16 : .07) * C.sc, ox = C.x * par, step = (L ? 260 : 190) * u; g.fillStyle = L ? pal.far1 : pal.far0; g.strokeStyle = g.fillStyle; g.lineCap = 'round';
    for (let i = Math.floor(ox / step) - 1; i * step - ox < cw + step; i++) { const h = ((i * 7919 + L * 31) % 97 + 97) % 97 / 97, x = i * step - ox, tall = (L ? 90 : 130) * u * (.5 + h), top = hz - tall;   // scoops of custard, with a spoon left standing in some
      g.beginPath(); g.ellipse(x, hz, step * .62, tall, 0, Math.PI, TAU); g.fill();
      if (h > .62) { g.lineWidth = 9 * u; g.beginPath(); g.moveTo(x, top + 20 * u); g.lineTo(x + 46 * u, top - 86 * u); g.stroke(); g.save(); g.translate(x + 54 * u, top - 104 * u); g.rotate(.42); g.beginPath(); g.ellipse(0, 0, 13 * u, 27 * u, 0, 0, TAU); g.fill(); g.restore(); } }
    g.fillRect(0, hz - 2, cw, ch - hz + 2); }
}
function enter(g, V, C) { g.setTransform(C.sc, 0, 0, C.sc, V.cw / 2 - C.x * C.sc, V.ch / 2 - C.y * C.sc); const hw = V.cw / C.sc / 2 + 160, hh = V.ch / C.sc / 2 + 160; return { x0: C.x - hw, x1: C.x + hw, y0: C.y - hh, y1: C.y + hh }; }
/* the custard is drawn in front of everything standing in it, so what sinks really goes under */
function custardDraw(g, S, B, pal, now) {
  const p = S.p, on = p.gnd && !p.fly ? 1 : 0, sp = speed(p), wob = on * clamp((S.vs * 1.5 - sp) / S.vs, 0, 1), surf = x => { const dx = x - p.x, e = Math.exp(-(dx * dx) / 9000); return gyAt(S, x) + on * (e * (10 + 16 * p.sink) - Math.exp(-((dx + 95) * (dx + 95)) / 3000) * clamp(sp / 80, 0, 22)) + Math.sin(x * .045 - now * 9) * wob * 15 * Math.exp(-(dx * dx) / 90000) + Math.sin(x * .011 + now * 1.6) * 3; };
  const a = Math.floor(B.x0 / 16) * 16; g.beginPath(); g.moveTo(a, B.y1); for (let x = a; x <= B.x1; x += 16) g.lineTo(x, surf(x)); g.lineTo(B.x1, B.y1); g.closePath(); g.fillStyle = pal.body; g.fill();
  g.beginPath(); g.moveTo(a, B.y1); for (let x = a; x <= B.x1; x += 32) g.lineTo(x, gyAt(S, x) + 120 + Math.sin(x * .006) * 26); g.lineTo(B.x1, B.y1); g.closePath(); g.fillStyle = pal.deep; g.fill();
  g.strokeStyle = pal.hi; g.lineWidth = 11; g.lineJoin = 'round'; g.beginPath(); for (let x = a; x <= B.x1; x += 16) x === a ? g.moveTo(x, surf(x) + 5) : g.lineTo(x, surf(x) + 5); g.stroke();
  g.fillStyle = pal.hi; g.globalAlpha = .35; for (let i = Math.floor(B.x0 / 210); i * 210 < B.x1; i++) { const h = ((i * 7927) % 89 + 89) % 89 / 89, x = i * 210 + h * 120; g.beginPath(); g.ellipse(x, gyAt(S, x) + 46 + h * 50, 34 * (.5 + h), 8, slopeAt(S, x), 0, TAU); g.fill(); } g.globalAlpha = 1;
}
function fxDraw(g, fx) {
  for (const r of fx.rings) { const k = 1 - r.t; g.globalAlpha = r.t; g.strokeStyle = r.c; g.lineWidth = 12 * r.t; g.beginPath(); g.arc(r.x, r.y, 30 + r.R * k, 0, TAU); g.stroke(); }
  for (const q of fx.parts) { g.globalAlpha = Math.min(1, q.t * 4); g.fillStyle = q.c; if (q.sq) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.fillRect(-q.r, -q.r * .7, q.r * 2, q.r * 1.4); g.restore(); } else { g.beginPath(); g.arc(q.x, q.y, q.r * Math.min(1, q.t * 3), 0, TAU); g.fill(); } } g.globalAlpha = 1;
}
function text(g, s, x, y, size, col, o = {}) { g.font = (o.w || 400) + ' ' + Math.round(size) + 'px ' + (o.ui ? UI : DISPLAY); g.textAlign = o.a || 'center'; g.textBaseline = o.b || 'middle'; if (o.edge) { g.lineJoin = 'round'; g.lineWidth = size * .2; g.strokeStyle = o.edge; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
function speedLines(g, S, V, C, now) { const k = clamp((speed(S.p) - 950) / 900, 0, 1); if (k <= 0 || S.over) return; g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = 'rgba(255,246,223,' + (.1 + .22 * k).toFixed(3) + ')'; g.lineWidth = 2 * V.dpr; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 12 * k + 3; i++) { const h = (i * .618) % 1, y = ((i * .377 + .08) % .62) * V.ch, w = V.cw * 1.4, x = w - ((now * (1.4 + h) * V.cw * (1 + k)) + h * w) % w; g.moveTo(x, y); g.lineTo(x + (50 + 130 * k) * V.dpr * (.5 + h), y); } g.stroke(); }
function render(g, GAME, S, V, C, fx, now) {
  const pal = GAME.pal, d = V.dpr; sky(g, S, V, C, pal); const B = enter(g, V, C);
  const k = V.tall ? 1.28 : 1; GAME.draw(g, S, B, fx, now, k, V); custardDraw(g, S, B, pal, now); if (GAME.drawFront) GAME.drawFront(g, S, B, fx, now, k, V); fxDraw(g, fx);
  if (V.best > 0 && GAME.bestIsDistance) { const bx = V.best * 50; if (bx > B.x0 && bx < B.x1) { const by = gyAt(S, bx); g.strokeStyle = CREAM; g.lineWidth = 7; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - 260); g.stroke(); g.fillStyle = CREAM; g.beginPath(); g.moveTo(bx, by - 260); g.lineTo(bx + 100, by - 230); g.lineTo(bx, by - 200); g.fill(); } }
  speedLines(g, S, V, C, now); g.setTransform(1, 0, 0, 1, 0, 0);
  const px = V.cw / 2 + (S.p.x - C.x) * C.sc, py = V.ch / 2 + (S.p.y - C.y) * C.sc;
  fx.floats.forEach((f, i) => { g.globalAlpha = Math.min(1, f.t * 2.5); g.font = '400 ' + Math.round(f.size * d) + 'px ' + DISPLAY; const w = g.measureText(f.s).width || 0, n = fx.floats.length - 1 - i; text(g, f.s, Math.max(px + 40 * d, w / 2 + 14 * d), Math.max(py - (95 + f.dy + n * 34 + (1 - f.t) * 30) * d, (V.safeTop + 92) * d), f.size * d, f.c, { edge: INK }); }); g.globalAlpha = 1;
  if (!V.hud) return; const hs = clamp(Math.min(V.cw, V.ch) / d / 390, .75, 1.25), y0 = (V.safeTop + 12) * d; text(g, GAME.hud(S), V.cw / 2, y0, 46 * hs * d, CREAM, { b: 'top', edge: INK }); if (GAME.hud2) { const s = GAME.hud2(S); if (s) text(g, s, V.cw / 2, y0 + 55 * hs * d, 19 * hs * d * (1 + fx.pop * .25), GAME.pal.hud || CREAM, { b: 'top', edge: INK }); }
}

/* ---------- sound: plain synth, started from a tap, through a limiter ---------- */
let AC = null, master = null, noiseBuf = null, wind = null, windF = null, muted = false;
function audioOn() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; const lim = AC.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .1; master.connect(lim); lim.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const c = noiseBuf.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
    const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; windF = AC.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 300; wind = AC.createGain(); wind.gain.value = 0; s.connect(windF); windF.connect(wind); wind.connect(master); s.start(); } catch (_) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
}
function windSet(v) { if (!AC || !wind) return; try { const t = AC.currentTime; wind.gain.setTargetAtTime(v > 0 && !muted ? clamp((v - 250) / 2400, 0, 1) * .3 : 0, t, .08); windF.frequency.setTargetAtTime(260 + Math.min(2600, v), t, .08); } catch (_) {} }
function tone(f0, f1, dur, type, vol, delay = 0) { if (!AC || muted) return; try { const t = AC.currentTime + delay, o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(a); a.connect(master); o.start(t); o.stop(t + dur + .02); } catch (_) {} }
function noise(dur, vol, type, f0, f1 = f0) { if (!AC || muted) return; try { const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); const a = AC.createGain(); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(a); a.connect(master); s.start(t); s.stop(t + dur + .02); } catch (_) {} }
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };
const climb = n => 440 * Math.pow(2, ([0, 2, 4, 7, 9][n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12);
function baseSound(evs) { for (const e of evs) {
  if (e.k === 'jump') { tone(210, 430, .12, 'triangle', .16); buzz(6); }
  else if (e.k === 'land') { tone(150, 55, .14, 'sine', clamp(e.v / 3000, .06, .3)); noise(.1, clamp(e.v / 6000, .03, .15), 'lowpass', 900, 200); if (e.v > 700) buzz(10); }
  else if (e.k === 'sink') { tone(120, 70, .3, 'sine', .25); tone(180, 90, .25, 'sine', .15, .12); buzz([15, 40, 15]); }
  else if (e.k === 'die') { for (let i = 0; i < 5; i++) tone(190 - i * 22, 80 - i * 8, .16, 'sine', .3, i * .12); buzz(110); } } }

/* ---------- page: cards, input, main loop. The same for all three; GAME brings the words and the rules ---------- */
function page(GAME) {
  const $ = q => document.querySelector(q), get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const KEY = 'bruhball-lab-' + GAME.id + '-best'; muted = get('bruhball-muted') === '1';
  $('#app').innerHTML = `
<div id="stage"><canvas id="cv" aria-label="Bruhball lab prototype: ${GAME.name}"></canvas></div>
<button id="pauseBtn" type="button" aria-label="Pause" hidden>II</button><div id="probe"></div>
<div class="overlay" id="title"><div class="brand"><div class="eyebrow">Lab · momentum</div><h1>${GAME.name}</h1><p>${GAME.tag}</p></div>
  <div class="card"><ul class="help">${GAME.help.map(h => '<li>' + h + '</li>').join('')}</ul><div class="stat"><span>Best</span><span id="bestTitle"></span></div>
  <div class="row"><button class="btn" id="playBtn" type="button">Play</button><button class="btn alt fsBtn" type="button">Fullscreen</button></div><p class="note fsnote" hidden></p>
  <div class="row"><a class="btn dim" href="../index.html">All tables</a></div><div class="keys">${GAME.keys} P pauses, F goes fullscreen.</div></div></div>
<div class="overlay" id="pause" hidden><div class="card"><h2>Paused</h2><div class="row"><button class="btn" id="resumeBtn" type="button">Resume</button><button class="btn alt fsBtn" type="button">Fullscreen</button></div><p class="note fsnote" hidden></p>
  <div class="sect">Settings</div><div class="grid"><button class="btn dim" id="soundBtn" type="button"></button></div><div class="row"><button class="btn dim" id="quitBtn" type="button">Quit to menu</button></div></div></div>
<div class="overlay tapgo" id="over" hidden><div class="card"><h2 id="overHead"></h2><div class="big" id="final"></div><div class="sub" id="finalBest"></div><div id="stats"></div>
  <div class="row"><button class="btn" id="againBtn" type="button">Run it back</button><button class="btn dim" id="menuBtn" type="button">Menu</button></div><p class="tapnote">Tap anywhere to run again</p></div></div>`;
  const st = { mode: 'title', paused: false, best: +(get(KEY) || 0) || 0, overT: 0, hit: 0, runs: 0, passed: false };
  let S = GAME.make(3), C = makeCam(), fx = makeFx(), V = null, dpr = 1, bot = GAME.autopilot(); const cv = $('#cv'), g = cv.getContext('2d', { alpha: false }), presses = [];
  function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, Math.round(innerWidth * dpr)); cv.height = Math.max(1, Math.round(innerHeight * dpr)); let top = 0; try { top = parseFloat(getComputedStyle($('#probe')).paddingTop) || 0; } catch (_) {} V = makeView(cv.width, cv.height, dpr, top); V.hud = st.mode !== 'title'; V.best = st.mode === 'title' ? 0 : st.best; }
  function show(id) { for (const k of ['title', 'pause', 'over']) $('#' + k).hidden = k !== id; $('#pauseBtn').hidden = !(st.mode === 'play' && !st.paused); }
  function start() { audioOn(); st.runs++; S = GAME.make((Date.now() ^ (st.runs * 2654435761)) >>> 0); C = makeCam(); fx = makeFx(); presses.length = 0; Object.assign(st, { mode: 'play', paused: false, overT: 0, hit: 0, passed: false }); resize(); show(null); }
  function pause() { if (st.mode !== 'play') return; st.paused = !st.paused; show(st.paused ? 'pause' : null); windSet(0); last = performance.now(); }
  function toTitle() { st.mode = 'title'; st.paused = false; $('#bestTitle').textContent = GAME.fmt(st.best); S = GAME.make(3); C = makeCam(); fx = makeFx(); resize(); show('title'); windSet(0); }
  function gameOver() { st.mode = 'over'; st.overT = 0; const n = GAME.score(S), prev = st.best, isBest = n > prev; if (isBest) { st.best = n; set(KEY, String(n)); }
    $('#overHead').textContent = isBest && prev > 0 ? 'NEW BEST' : 'YOU SANK'; $('#final').textContent = GAME.fmt(n); $('#finalBest').textContent = isBest ? (prev > 0 ? '+' + GAME.fmt(n - prev) + ' on your best' : 'Your best to beat') : 'Best ' + GAME.fmt(st.best);
    $('#stats').innerHTML = GAME.stats(S).map(([a, b]) => `<div class="stat"><span>${a}</span><span>${b}</span></div>`).join(''); show('over'); windSet(0); }
  addEventListener('resize', resize);
  /* every press is kept until the next step uses it, so the shortest tap still counts */
  $('#stage').addEventListener('pointerdown', e => { audioOn(); if (st.mode !== 'play' || st.paused) return; e.preventDefault(); presses.push(toWorld(V, C, e.clientX * dpr, e.clientY * dpr)); });
  addEventListener('keydown', e => { if (e.code === 'KeyF') return fullscreen(); if (e.code === 'KeyP' || e.code === 'Escape') return pause(); if (e.repeat || !['Space', 'Enter', 'ArrowUp', 'ArrowRight', 'KeyW', 'KeyD'].includes(e.code)) return;
    if (st.mode === 'title' || (st.mode === 'over' && st.overT > .4)) { e.preventDefault(); start(); } else if (st.mode === 'play' && !st.paused) { e.preventDefault(); presses.push(null); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && st.mode === 'play' && !st.paused) pause(); });
  const stop = e => { if (e && e.stopPropagation) e.stopPropagation(); };
  $('#playBtn').addEventListener('click', start); $('#againBtn').addEventListener('click', e => { stop(e); start(); }); $('#resumeBtn').addEventListener('click', pause); $('#pauseBtn').addEventListener('click', pause); $('#quitBtn').addEventListener('click', toTitle); $('#menuBtn').addEventListener('click', e => { stop(e); toTitle(); });
  const snd = () => { $('#soundBtn').textContent = muted ? 'Sound off' : 'Sound on'; }; snd(); $('#soundBtn').addEventListener('click', () => { muted = !muted; set('bruhball-muted', muted ? '1' : '0'); snd(); });
  $('#over').addEventListener('pointerdown', e => { stop(e); audioOn(); const t = e.target; if (t && t.closest && t.closest('button,a')) return; if (st.mode === 'over' && st.overT > .4) start(); });
  for (const id of ['title', 'pause']) $('#' + id).addEventListener('pointerdown', stop);
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement, ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  async function fullscreen() { audioOn(); try { if (fsEl()) return void await (document.exitFullscreen || document.webkitExitFullscreen).call(document); const el = document.documentElement; await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); } catch (_) { for (const p of document.querySelectorAll('.fsnote')) { p.textContent = 'This viewer won’t go fullscreen. Open the page in your browser for that.'; p.hidden = false; } } }
  for (const b of document.querySelectorAll('.fsBtn')) { b.addEventListener('click', fullscreen); if (ios || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) b.hidden = true; }
  document.addEventListener('fullscreenchange', () => { for (const b of document.querySelectorAll('.fsBtn')) b.textContent = fsEl() ? 'Exit fullscreen' : 'Fullscreen'; resize(); });
  function run(dt, quiet) { GAME.step(S, dt); const evs = S.ev.splice(0); baseEvents(fx, evs, S, GAME.pal); GAME.fx(fx, evs, S); if (!quiet) { baseSound(evs); GAME.sound(evs, S); for (const e of evs) if (e.stop) st.hit = Math.max(st.hit, e.stop); } camStep(C, S, V, dt); fxStep(fx, dt, S, GAME.pal); }
  function tick(dt) {   // one step of everything; the smoke test drives this too
    if (st.mode === 'play' && !st.paused) {
      if (st.hit > 0) { st.hit -= dt; fxStep(fx, dt * .3, null, GAME.pal); return; }                                       // a blink of stillness on the big moments
      for (const q of presses) GAME.press(S, q); presses.length = 0;
      if (S.over) { fxStep(fx, dt, null, GAME.pal); if ((st.overT += dt) > .55) gameOver(); return; }
      run(dt); if (!st.passed && st.best > 0 && GAME.score(S) > st.best) { st.passed = true; float(fx, 'NEW BEST', 34, CREAM, 40); tone(523, 523, .12, 'triangle', .15); tone(784, 784, .2, 'triangle', .15, .1); }
    } else if (st.mode === 'title') { if (S.over) { if ((fx.dead += dt) > 1.2) { S = GAME.make((S.gr % 1000) + 2); C = makeCam(); fx = makeFx(); bot = GAME.autopilot(); } return; } const q = bot(S, dt); if (q) GAME.press(S, q === true ? null : q); run(dt, true); }
    else if (st.mode === 'over') { st.overT += dt; fxStep(fx, dt, null, GAME.pal); }
  }
  let last = performance.now(), acc = 0, clock = 0; const STEP = 1 / 120;
  function frame(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt; acc += dt; let n = 0; while (acc >= STEP && n++ < 12) { tick(STEP); acc -= STEP; } if (n > 12) acc = 0; windSet(st.mode === 'play' && !st.paused && !S.over ? speed(S.p) : 0); render(g, GAME, S, V, C, fx, clock); requestAnimationFrame(frame); }
  toTitle(); window.__LAB = { G: st, get S() { return S; }, get V() { return V; }, get C() { return C; }, tick, STEP, render: () => render(g, GAME, S, V, C, fx, clock) }; requestAnimationFrame(frame);
}
return { DX, X0, GR, RAD, RULE, rnd, clamp, smooth, endX, gyAt, slopeAt, fill, flat, drop, hump, world, speed, metres, move, custard, tryJump,
  DISPLAY, UI, TAU, INK, CREAM, makeView, makeCam, camStep, makeFx, burst, float, fxStep, baseEvents, gremlin, render, text, tone, noise, buzz, climb, page };
})();
