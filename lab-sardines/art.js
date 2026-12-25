// Everything you see: an old tin label come to life. Wobbly ink on paper, with the colors printed a little beside the lines.
import { DOORS, SEATS } from './rules.js';
export const INK = '#1f1a24', PAPER = '#efe2c4', COLORS = { r: ['#d9442f', '#a92c20'], y: ['#f0b323', '#c7860f'], b: ['#2f6fb5', '#1d4c87'], g: ['#4d9a55', '#2f6e3b'], p: ['#ee8fae', '#c95f86'] };
const { PI } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, mix = (a, b, u) => a + (b - a) * u;
const dice = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
export const DOOR = 1.2;                                      // tins look this much bigger once they are at a door

// ---- where things are -------------------------------------------------------------------------------------------------------------
export function layout(w, h, L, inset = { t: 0, r: 0, b: 0, l: 0 }) {
  const wide = w > h, n = L.line.length, rows = n > 24 ? 3 : 2, long = 3 * DOOR + 0.75, top = inset.t + 50; let u, P;
  if (wide) {
    u = Math.min((h - inset.b - 6) / (L.rows + 2.1), (w - inset.l - inset.r) * 0.46 / (L.cols + 2.1)); const lw = (L.cols + 2.1) * u, x0 = w - inset.r - lw, room = x0 - inset.l;
    const f = Math.min(27, (room - 34) / (Math.ceil(n / rows) + 0.4)), rh = f * 1.6, slab = top + rows * rh + 6; u = Math.min(u, (h - inset.b - slab - 8) / (long + 1.1)); const gap = Math.min(u * 2.1, (room - 20) / DOORS);
    P = { f, rh, slab, left: inset.l, room, lotX: w - inset.r - (L.cols + 1.05) * u - (lw - (L.cols + 2.1) * u) / 2, lotY: (h - L.rows * u) / 2, mid: inset.l + room / 2, gap }; P.road = P.slab + (long + 0.45) * u;
  } else {
    const f = Math.min(27, (w - 34) / (Math.ceil(n / rows) + 0.4)), rh = f * 1.6, slab = top + rows * rh + 6; u = Math.min((w - 6) / (L.cols + 2.1), (h - inset.b - slab - 8) / (long + L.rows + 2.1)); const spare = Math.max(0, h - inset.b - slab - 8 - u * (long + L.rows + 2.1)), down = Math.min(spare * 0.45, 60);
    P = { f, rh, slab: slab + down * 0.5, left: 0, room: w, lotX: (w - L.cols * u) / 2, mid: w / 2, gap: Math.min(u * 1.75, (w - 20) / DOORS) }; P.road = P.slab + (long + 0.5) * u + down * 0.3; P.lotY = P.road + 0.52 * u;
  }
  const off = 0.52 * u, ring = { l: P.lotX - off, r: P.lotX + L.cols * u + off, t: P.lotY - off, b: P.lotY + L.rows * u + off };
  return { ...P, w, h, u, wide, rows, ring, doors: Array.from({ length: DOORS }, (_, i) => P.mid + (i - (DOORS - 1) / 2) * P.gap), park: P.slab + (0.62 + 1.5 * DOOR) * u, line: track(P, n, rows) };
}
function track(P, n, rows) {                                  // the line of fish: head at the front left, winding back and forth away from the water's edge
  const x0 = P.left + 19, span = P.room - 38, y0 = P.slab - P.rh * 0.12, turn = PI * P.rh / 2;
  return at => {
    let s = Math.max(-1, at + 0.35 * Math.min(1, Math.max(0, at)) + 0.25) * P.f; for (let r = 0; ; r++) {
      const right = r % 2 === 0, y = y0 - r * P.rh, len = r ? span - P.rh : span - P.rh / 2, a = r ? x0 + P.rh / 2 : x0;
      if (s <= len || r === rows - 1) return { x: right ? a + s : x0 + span - P.rh / 2 - s, y, right }; s -= len;
      if (s < turn) { const q = s / turn * PI, cx = right ? x0 + span - P.rh / 2 : x0 + P.rh / 2; return { x: cx + (right ? 1 : -1) * Math.sin(q) * P.rh / 2, y: y - P.rh / 2 + Math.cos(q) * P.rh / 2, right: right === (q < PI / 2) }; } s -= turn;
    }
  };
}
export const spot = (G, t) => ({ x: G.lotX + (t.x + t.w / 2) * G.u, y: G.lotY + (t.y + t.h / 2) * G.u });
export function route(G, t, door) {                           // out of the lot, round the edge, up to its door
  const p = spot(G, t), R = G.ring, D = { x: G.doors[door], y: G.park }, pts = [p], by = G.wide ? G.road : R.t; let x = p.x, y = p.y; const go = (a, b) => { if (Math.abs(a - x) + Math.abs(b - y) > 0.5) pts.push({ x: x = a, y: y = b }); };
  if (t.way === 0) go(x, R.t); if (t.way === 1) go(R.r, y); if (t.way === 2) go(x, R.b); if (t.way === 3) go(R.l, y);
  if (G.wide) { if (t.way === 1) go(x, y < (R.t + R.b) / 2 ? R.t : R.b); if (t.way !== 3) go(R.l, y); go(x, by); } else { if (t.way === 2) go(p.x + D.x < R.l + R.r ? R.l : R.r, y); go(x, by); }
  go(D.x, y); pts.push(D); return smooth(pts, G.u * 0.75);
}
function smooth(pts, r) {                                     // round the corners, then measure it
  const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], A = Math.hypot(a.x - b.x, a.y - b.y), C = Math.hypot(c.x - b.x, c.y - b.y); if (A < 1 || C < 1) continue; const q = Math.min(r, A / 2, C / 2), s = { x: b.x + (a.x - b.x) / A * q, y: b.y + (a.y - b.y) / A * q }, e = { x: b.x + (c.x - b.x) / C * q, y: b.y + (c.y - b.y) / C * q }; for (let k = 0; k <= 6; k++) { const v = k / 6; out.push({ x: (1 - v) ** 2 * s.x + 2 * v * (1 - v) * b.x + v * v * e.x, y: (1 - v) ** 2 * s.y + 2 * v * (1 - v) * b.y + v * v * e.y }); } }
  out.push(pts.at(-1)); let d = 0; out.forEach((p, i) => { if (i) d += Math.hypot(p.x - out[i - 1].x, p.y - out[i - 1].y); p.d = d; }); return { pts: out, long: d };
}
export function along({ pts, long }, d) {
  d = clamp(d, 0, long); let i = 1; while (i < pts.length - 1 && pts[i].d < d) i++; const a = pts[i - 1], b = pts[i], v = b.d > a.d ? (d - a.d) / (b.d - a.d) : 1; return { x: mix(a.x, b.x, v), y: mix(a.y, b.y, v), a: Math.atan2(b.x - a.x, a.y - b.y) };
}

// ---- pens -------------------------------------------------------------------------------------------------------------------------
function curve(c, P) { c.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = P.length; c.moveTo(...m(P[n - 1], P[0])); P.forEach((p, i) => c.quadraticCurveTo(p[0], p[1], ...m(p, P[(i + 1) % n]))); c.closePath(); }
function box(x, y, w, h, r, j, R) {                          // a rounded box drawn by a hand that isn't quite steady
  const P = [], k = v => v + (R() - 0.5) * j, side = (x0, y0, x1, y1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (Math.max(w, h) * 0.3))); for (let i = 0; i <= n; i++) P.push([k(mix(x0, x1, i / n)), k(mix(y0, y1, i / n))]); }, c = r * 0.35;
  side(x + r, y, x + w - r, y); P.push([x + w - c, y + c]); side(x + w, y + r, x + w, y + h - r); P.push([x + w - c, y + h - c]); side(x + w - r, y + h, x + r, y + h); P.push([x + c, y + h - c]); side(x, y + h - r, x, y + r); P.push([x + c, y + c]); return P;
}
const blob = (x, y, a, b, j, R, n = 12) => Array.from({ length: n }, (_, i) => { const q = i / n * TAU, k = 1 + (R() - 0.5) * j; return [x + Math.cos(q) * a * 1.07 * k, y + Math.sin(q) * b * 1.07 * k]; });
function print(c, P, fill, line, off = [0, 0]) { if (fill) { c.save(); c.translate(...off); curve(c, P); c.fillStyle = fill; c.fill(); c.restore(); } if (line) { curve(c, P); c.strokeStyle = INK; c.lineWidth = line; c.stroke(); } }
function dots(c, x, y, w, h, step, col, from = 0.35) {       // printer's dots, bigger toward the bottom right
  c.fillStyle = col; let row = 0; for (let b = y; b < y + h; b += step * 0.8, row++) for (let a = x + (row % 2) * step / 2; a < x + w; a += step) { const v = ((a - x) / w + (b - y) / h) / 2; if (v > from) { c.beginPath(); c.arc(a, b, step * 0.46 * Math.min(1, (v - from) / (1 - from) * 1.25), 0, TAU); c.fill(); } }
}
const lines = (c, col, wide) => { c.strokeStyle = col; c.lineWidth = wide; c.lineCap = c.lineJoin = 'round'; };
const dab = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); };

// ---- the pictures, drawn once per screen size -------------------------------------------------------------------------------------
const W = 0.84, tall = len => len - 0.14, BUMP = 0.27, seatY = (len, n, k) => -tall(len) / 2 + BUMP + 0.05 + (k + 0.5) * (tall(len) - BUMP - 0.14) / n;
function sprite(make, w, h, px, paint) { const p = make(Math.ceil(w * px), Math.ceil(h * px)), c = p.getContext('2d'); c.save(); c.scale(px, px); c.translate(w / 2, h / 2); c.lineJoin = c.lineCap = 'round'; paint(c); c.restore(); return { p, w, h }; }
function tinBody(c, len, seats, col) {
  const R = dice(len * 77 + 5), H = tall(len); c.fillStyle = INK; for (const x of [-1, 1]) for (const y of [-0.3, 0.32]) { curve(c, box(x * W / 2 - 0.08, y * H - 0.17, 0.16, 0.34, 0.06, 0.02, R)); c.fill(); }
  print(c, box(-W / 2, -H / 2 + 0.05, W, H - 0.05, 0.17, 0.022, R), '#d8d5c4', 0.05); dots(c, W / 2 - 0.07, -H / 2 + 0.2, 0.06, H - 0.4, 0.05, '#8f8c80', 0.1);
  print(c, box(-W / 2 + 0.09, -H / 2 + BUMP + 0.03, W - 0.18, H - BUMP - 0.12, 0.1, 0.015, R), '#3b3443', 0.03);
  for (let k = 0; k < seats; k++) { c.save(); c.translate(0, seatY(len, seats, k)); if (k % 2) c.scale(-1, 1); c.beginPath(); c.ellipse(-0.05, 0, 0.21, 0.15, 0, 0, TAU); c.moveTo(0.12, 0); c.lineTo(0.27, -0.12); c.lineTo(0.27, 0.12); c.closePath(); c.fillStyle = COLORS[col][0]; c.globalAlpha = 0.42; c.fill(); c.restore(); }      // an empty seat shows who it is for
}
function tinLid(c, len, col) {
  const R = dice(len * 31 + col.charCodeAt(0)), H = tall(len), [main, dark] = COLORS[col], x = -W / 2 + 0.055, y = -H / 2 + BUMP, w = W - 0.11, h = H - BUMP - 0.05, P = box(x, y, w, h, 0.13, 0.018, R);
  print(c, P, PAPER, 0); print(c, P, main, 0.045, [0.022, 0.018]); c.save(); curve(c, P); c.clip(); dots(c, x, y, w, h, 0.075, dark, 0.45); c.restore();
  lines(c, PAPER, 0.022); curve(c, box(x + 0.06, y + 0.06, w - 0.12, h - 0.12, 0.08, 0.012, R)); c.stroke();
  const a = y + 0.17, b = y + h - 0.2, s = 0.19, n = 0.085, arrow = [[0, a], [s, a + 0.27], [n, a + 0.255], [n * 0.9, b], [-n, b + 0.012], [-n * 1.05, a + 0.26], [-s, a + 0.275]];       // the way it goes
  c.beginPath(); arrow.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = PAPER; lines(c, INK, 0.035); c.fill(); c.stroke();
}
const LOOK = { r: { w: 0.4, h: 0.6 }, y: { w: 0.5, h: 0.5 }, b: { w: 0.38, h: 0.62 }, g: { w: 0.33, h: 0.7 }, p: { w: 0.45, h: 0.55 } };
function fishUp(c, col, step) {                               // a commuter: about 1 wide, 1.7 tall, feet at the bottom
  const R = dice(col.charCodeAt(0) * 9 + 1), { w, h } = LOOK[col], [main, dark] = COLORS[col], y = 0.72 - h; lines(c, INK, 0.075);
  for (const x of [-1, 1]) { const up = step * x > 0 ? 0.1 : 0; c.beginPath(); c.moveTo(x * 0.13, y + h * 0.85); c.lineTo(x * 0.14, 0.8 - up); c.lineTo(x * 0.14 - 0.12, 0.81 - up); c.stroke(); }
  const fin = (pts, f = dark) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = f; c.fill(); lines(c, INK, 0.055); c.stroke(); };
  fin([[w * 0.7, y + h * 0.35], [w + 0.17, y + h * 0.75], [w * 0.5, y + h * 0.75]]);                                                                                       // tail, tucked behind
  if (col === 'r') fin([[-0.2, y - h * 0.8], [-0.17, y - h - 0.2], [-0.03, y - h - 0.04], [0.06, y - h - 0.24], [0.14, y - h], [0.29, y - h - 0.12], [0.27, y - h * 0.7]]);
  if (col === 'y') for (let i = 0; i < 9; i++) { const q = PI + i / 8 * PI; fin([[Math.cos(q - 0.1) * w, y + Math.sin(q - 0.1) * h], [Math.cos(q) * (w + 0.12), y + Math.sin(q) * (h + 0.12)], [Math.cos(q + 0.1) * w, y + Math.sin(q + 0.1) * h]]); }
  const P = blob(0, y, w, h, 0.05, R); print(c, P, PAPER, 0); print(c, P, main, 0.07, [0.035, 0.03]); c.save(); curve(c, P); c.clip(); c.beginPath(); c.ellipse(-0.08, y + h * 0.62, w * 0.72, h * 0.5, 0, 0, TAU); c.fillStyle = PAPER; c.globalAlpha = 0.75; c.fill(); c.globalAlpha = 1; dots(c, -w, y - h, w * 2, h * 2, 0.13, dark, 0.52); c.restore();
  const ey = y - h * 0.38; for (const [x, r] of [[-0.2, 0.145], [0.1, 0.16]]) { dab(c, x, ey, r, '#fffaf0'); lines(c, INK, 0.05); c.beginPath(); c.arc(x, ey, r, 0, TAU); c.stroke(); dab(c, x - 0.05, ey + 0.02, 0.065, INK); }
  lines(c, INK, 0.06); c.beginPath(); if (col === 'p') { c.fillStyle = COLORS.r[0]; c.ellipse(-0.08, ey + 0.32, 0.14, 0.075, 0, 0, TAU); c.fill(); c.stroke(); } else { c.moveTo(-0.23, ey + 0.34); c.quadraticCurveTo(-0.07, ey + (col === 'y' ? 0.42 : 0.24), 0.09, ey + 0.34); c.stroke(); }
  if (col === 'b') { c.fillStyle = INK; c.beginPath(); c.ellipse(-0.03, y - h * 0.8, 0.4, 0.075, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-0.02, y - h * 0.86, 0.25, 0.27, 0, PI, TAU); c.fill(); }
  if (col === 'g') { lines(c, INK, 0.05); for (const s of [-1, 1]) for (const k of [0, 1]) { c.beginPath(); c.moveTo(-0.06 + s * 0.1, ey + 0.27); c.quadraticCurveTo(-0.06 + s * 0.35, ey + 0.2 + k * 0.1, -0.06 + s * 0.42, ey + 0.42 + k * 0.14); c.stroke(); } }
  if (col === 'p') { const q = y - h - 0.02; print(c, blob(0.06, q - 0.06, 0.2, 0.17, 0.08, R, 9), dark, 0.055); }
}
function fishFlat(c, col) {                                   // packed: lying on its side, eyes shut, perfectly happy
  const R = dice(col.charCodeAt(0) * 5 + 3), [main, dark] = COLORS[col]; c.beginPath(); c.moveTo(0.12, 0); c.lineTo(0.31, -0.15); c.lineTo(0.27, 0); c.lineTo(0.31, 0.15); c.closePath(); c.fillStyle = dark; lines(c, INK, 0.028); c.fill(); c.stroke();
  const P = blob(-0.05, 0, 0.235, 0.17, 0.05, R); print(c, P, PAPER, 0); print(c, P, main, 0.03, [0.015, 0.012]); c.save(); curve(c, P); c.clip(); dots(c, -0.3, -0.18, 0.5, 0.36, 0.055, dark, 0.5); c.restore();
  lines(c, INK, 0.028); c.beginPath(); c.arc(-0.15, -0.045, 0.045, 0.1 * PI, 0.9 * PI); c.stroke(); c.beginPath(); c.arc(-0.21, 0.05, 0.05, 0.05 * PI, 0.55 * PI); c.stroke(); c.beginPath(); c.arc(-0.02, 0, 0.1, -0.35 * PI, 0.35 * PI); c.stroke();
}
function ground(c, G, L) {                                    // the sea, the pier, the road, the lot
  const R = dice(91), { w, h, u, ring: r, slab, road } = G; c.fillStyle = '#2d6a70'; c.fillRect(0, 0, w, h);
  lines(c, '#4c8b8c', 2); for (let i = 0; i < w * h / 2600; i++) { const x = R() * w, y = R() * h, s = 6 + R() * 8; c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y); c.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y); c.stroke(); }
  const quay = P => { c.save(); c.translate(3, 7); print(c, P, '#173e45', 0); c.restore(); }, a = 0.55 * u, dl = G.doors[0] - G.gap / 2 - 4, dr = G.doors.at(-1) + G.gap / 2 + 4, big = box(r.l - a, r.t - a, r.r - r.l + 2 * a, r.b - r.t + 2 * a, u * 0.55, 3, R), up = box(dl, slab - 10, (G.wide ? Math.max(dr, r.l) : dr) - dl, road + a - slab + 10, 10, 3, R);
  quay(big); quay(up); print(c, big, null, 6); print(c, up, null, 6); print(c, big, '#c9b48b', 0); print(c, up, '#c9b48b', 0);
  c.save(); c.beginPath(); c.rect(r.l - a + 3, r.t - a + 3, r.r - r.l + 2 * a - 6, r.b - r.t + 2 * a - 6); c.clip(); c.globalAlpha = 0.35; for (let i = 0; i < 500; i++) dab(c, r.l - a + R() * (r.r - r.l + 2 * a), r.t - a + R() * (r.b - r.t + 2 * a), 0.6 + R() * 1.1, R() < 0.5 ? '#9d8759' : '#e8d7ae'); c.restore();
  const lot = box(G.lotX - 3, G.lotY - 3, L.cols * u + 6, L.rows * u + 6, 8, 2, R); print(c, lot, PAPER, 0, [2, 2]); print(c, lot, null, 2.5); lines(c, '#d3c197', 1.5);
  for (let x = 0; x <= L.cols; x++) for (let y = 0; y <= L.rows; y++) if (x % L.cols && y % L.rows) { const X = G.lotX + x * u, Y = G.lotY + y * u; c.beginPath(); c.moveTo(X - 3, Y); c.lineTo(X + 3, Y); c.moveTo(X, Y - 3); c.lineTo(X, Y + 3); c.stroke(); }
  lines(c, PAPER, 3); for (let i = 0; i <= DOORS; i++) { const x = G.doors[0] + (i - 0.5) * G.gap; c.beginPath(); c.moveTo(x, slab + 0.75 * u); c.lineTo(x + (R() - 0.5) * 3, slab + (0.75 + 3 * DOOR) * u); c.stroke(); }
  const top = slab - G.rows * G.rh - 12, deck = box(G.left - 14, top, G.room + (G.wide ? 8 : 28), slab - top + 0.62 * u, 6, 2, R); quay(deck); print(c, deck, '#a8794c', 3);                       // the pier the fish wait on, with a mouth over each door
  c.save(); curve(c, deck); c.clip(); lines(c, '#8a5f39', 1.6); for (let y = top + 12; y < slab + 2; y += 12) { c.beginPath(); c.moveTo(G.left, y + (R() - 0.5) * 2); c.lineTo(G.left + G.room, y + (R() - 0.5) * 2); c.stroke(); for (let k = 0; k < 4; k++) { const x = G.left + R() * G.room; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 12); c.stroke(); } } c.fillStyle = '#7c5432'; c.fillRect(G.left - 14, slab + 6, G.room + 28, u); c.restore();
  lines(c, INK, 3); c.beginPath(); c.moveTo(G.left, slab + 5); c.lineTo(G.left + G.room - (G.wide ? 6 : 0), slab + 6); c.stroke();
  for (const x of G.doors) { const m = u * 0.6; c.beginPath(); c.moveTo(x - m, slab + 0.62 * u + 2); c.lineTo(x - m, slab + 0.42 * u); c.quadraticCurveTo(x, slab - 0.02 * u, x + m, slab + 0.42 * u); c.lineTo(x + m, slab + 0.62 * u + 2); c.closePath(); c.fillStyle = '#1b1420'; c.fill(); lines(c, INK, 3); c.stroke(); }
}
export function makePictures(G, L, dpr, make) {
  const px = G.u * DOOR * dpr, fp = G.f * 1.5 * dpr, tins = {}, lids = {}, up = {}, flat = {};
  for (const len of [2, 3]) for (const k in COLORS) { tins[k + len] = sprite(make, 1.12, len + 0.1, px, c => tinBody(c, len, SEATS[len], k)); lids[k + len] = sprite(make, 1, len + 0.1, px, c => tinLid(c, len, k)); }
  for (const k in COLORS) { up[k] = [0, 1, -1].map(s => sprite(make, 1.5, 2.2, fp * 0.72, c => fishUp(c, k, s))); flat[k] = sprite(make, 0.8, 0.5, px, c => fishFlat(c, k)); }
  const bg = make(Math.round(G.w * dpr), Math.round(G.h * dpr)), c = bg.getContext('2d'); c.save(); c.scale(dpr, dpr); c.lineCap = c.lineJoin = 'round'; ground(c, G, L); c.restore(); return { tins, lids, up, flat, bg };
}

// ---- each frame -------------------------------------------------------------------------------------------------------------------
const put = (c, s, k = 1) => c.drawImage(s.p, -s.w / 2 * k, -s.h / 2 * k, s.w * k, s.h * k);
export function drawTin(c, G, A, t, v) {                     // v: where it is, how open, who is in it, what it is feeling
  const H = tall(t.len), lid = A.lids[t.c + t.len]; c.save(); c.translate(v.x, v.y); c.rotate(v.a); c.scale(G.u * v.s * (1 - v.sq * 0.12), G.u * v.s * (1 + v.sq * 0.1));
  if (v.shade) { c.save(); c.rotate(-v.a); c.translate(0.05, 0.1); c.rotate(v.a); c.globalAlpha = 0.25; c.fillStyle = INK; c.beginPath(); c.roundRect(-W / 2, -H / 2, W, H, 0.17); c.fill(); c.restore(); } put(c, A.tins[t.c + t.len]);
  for (const f of v.packed) { c.save(); c.translate(0, seatY(t.len, t.seats, f.seat)); const j = Math.max(0, 1 - f.t / 0.16); c.scale((f.seat % 2 ? -1 : 1) * (1 + j * 0.35), 1 - j * 0.3); put(c, A.flat[f.c]); c.restore(); }
  const y0 = -H / 2 + BUMP, h = H - BUMP - 0.05, cut = v.open * h; if (v.open < 0.99) { const p = lid.p, top = (y0 + cut + lid.h / 2) / lid.h, sy = clamp(Math.round(top * p.height), 0, p.height - 1); if (!v.open) put(c, lid); else c.drawImage(p, 0, sy, p.width, p.height - sy, -lid.w / 2, -lid.h / 2 + sy / p.height * lid.h, lid.w, (1 - sy / p.height) * lid.h); }
  if (v.open > 0.01) { const r = 0.05 + v.open * 0.045, y = Math.min(y0 + cut, H / 2 - 0.09); c.beginPath(); c.roundRect(-W / 2 + 0.02, y - r, W - 0.04, r * 2, r); c.fillStyle = COLORS[t.c][0]; c.fill(); lines(c, INK, 0.035); c.stroke(); lines(c, PAPER, 0.025); c.beginPath(); c.moveTo(-W / 2 + 0.12, y - r * 0.3); c.lineTo(W / 2 - 0.12, y - r * 0.3); c.stroke(); }
  const ey = -H / 2 + 0.1; for (const x of [-0.2, 0.2]) { dab(c, x, ey, 0.135, '#fffaf0'); lines(c, INK, 0.035); c.beginPath(); c.arc(x, ey, 0.135, 0, TAU); c.stroke(); if (v.ouch > 0) { c.beginPath(); c.moveTo(x - 0.06, ey - 0.06); c.lineTo(x + 0.06, ey + 0.06); c.moveTo(x + 0.06, ey - 0.06); c.lineTo(x - 0.06, ey + 0.06); c.stroke(); } else dab(c, x + v.lx * 0.05, ey + v.ly * 0.05, 0.065, INK); }
  c.restore();
}
export function drawFish(c, G, A, col, x, y, k, step, flip = 1, turn = 0) { c.save(); c.translate(x, y - 0.72 * G.f * k); c.rotate(turn); const s = G.f * k * 1.05; c.scale(s * flip, s); put(c, A.up[col][step]); c.restore(); }
export function drawFlat(c, G, A, col, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); c.scale(G.u * s, G.u * s); put(c, A.flat[col]); c.restore(); }
export function drawGround(c, G, A) { c.drawImage(A.bg, 0, 0, G.w, G.h); }
export function puff(c, x, y, r, a) { c.globalAlpha = a; dab(c, x, y, r, PAPER); lines(c, INK, 1.5); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.globalAlpha = 1; }
export { clamp, ease, mix, seatY };
