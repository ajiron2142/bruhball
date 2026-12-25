// The picture: a wobbly hand-cut print. Few inks, edges that don't line up, lines that redraw themselves a few times a second.
// The yellow ink is the city's power. Bite a wire and that block's yellow goes out. The darker the city, the more stars.
import { wireY, TUNE } from './rules.js';

const BIG = 1.75, TOWN = 1.32;                                   // how big the rat and the town are drawn

const INK = '#17101f', CUT = '#33233f', PAPER = '#fff3dc', LIGHT = '#ffce33', RAT = '#fffaf0', PINK = '#ff7f93', RED = '#ff3b30', DEAD = '#5b4a63';
const SKY = [[0, 240, 108, 52], [0.3, 205, 62, 72], [0.62, 92, 44, 116], [1, 20, 28, 66]];
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const noise = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };          // same number in, same number out
const wob = (n, by) => (noise(n) - 0.5) * 2 * by;
export function skyInk(d) { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < d) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((d - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(k => Math.round(mix(a[k], b[k], t))); }
const css = (c, by = 1) => `rgb(${c.map(v => Math.round(clamp(v * by, 0, 255))).join(',')})`;

export function makeView(w, h, dpr, make) {                       // w, h in real pixels
  const tall = h > w, k = Math.min(w / 860, h / 1010), floor = Math.round(h * (tall ? 0.8 : 0.91));
  return { w, h, dpr, k, floor, ground: floor, wide: w / k, high: floor / k, make, cam: null, up: 0, blocks: new Map(), bits: [], trail: [], dark: 0, skim: 0, frame: 0, t: 0, rot: 0, squash: 0 };
}
// The camera glides after him: it looks further ahead the faster he goes, and rises when he flies high, so the street drops away and comes back up at him.
export function follow(V, S, dt) {
  const fast = S.over ? 0 : S.mode === 'run' ? S.v * 0.1 : clamp(S.vx, 0, 1100) * 0.17, to = S.x + fast - Math.min(V.wide * 0.34, 560);
  V.cam = V.cam === null ? to : V.cam + (to - V.cam) * (1 - Math.exp(-dt * 7.5));
  const up = Math.max(0, (S.y - 600) * 0.22, S.y - V.high * 0.8); V.up += (up - V.up) * (1 - Math.exp(-dt * 6)); V.ground = Math.round(V.floor + V.up * V.k);
  V.t += dt; V.dark += (1 - Math.exp(-S.homes / 1400) - V.dark) * (1 - Math.exp(-dt * 3)); V.skim = Math.max(0, V.skim - dt * 2.5); V.squash = Math.max(0, V.squash - dt * 5);
  if (S.mode === 'swing' || S.mode === 'fly') {
    const R = S.rope, hang = -Math.PI / 2 - R.a + clamp(R.w * 0.13, -0.7, 0.7), flat = S.diving ? 0.95 : S.vy < 0 ? 0.12 : -clamp(Math.atan2(S.vy, Math.max(200, S.vx)) * 0.8, 0, 1.1);
    V.rot = S.mode === 'swing' ? hang : V.rot + (flat - V.rot) * (1 - Math.exp(-dt * 9)); V.trail.push({ x: S.x, y: S.y, t: V.t, hot: S.mode === 'fly' && S.good > 0.55 });
  }
  while (V.trail.length && V.t - V.trail[0].t > 0.5) V.trail.shift();
  for (const b of V.bits) { b.t += dt; b.vy -= 1100 * dt; b.x += b.vx * dt; b.y = Math.max(2, b.y + b.vy * dt); if (b.y <= 2) b.vx *= 0.9; }
  V.bits = V.bits.filter(b => b.t < b.life);
}
export function addBits(V, S) {
  const spray = (n, col, x, y, vx, vy, big = 5) => { for (let i = 0; i < n && V.bits.length < 90; i++) { const r = noise(V.t * 91 + i * 7.3 + V.bits.length); V.bits.push({ x, y, vx: vx + (r - 0.5) * 420, vy: vy + noise(i + V.t * 33) * 260, t: 0, life: 0.3 + r * 0.5, col, big: big * (0.5 + r) }); } };
  for (const e of S.events) {
    if (e.k === 'crunch') spray(3, PAPER, e.x + 40, e.y + 4, 40, 90, 6);
    if (e.k === 'snap') spray(e.dash ? 22 : 12, LIGHT, e.x + 20, e.y, e.dash ? 260 : 0, 160, 7);
    if (e.k === 'land') { V.squash = 0.35 + 0.65 * e.hard; const W = S.wires[S.wire]; W.ring = { x: e.x, t: V.t, by: 12 + 34 * e.hard }; }
    if (e.k === 'skim') { spray(24, LIGHT, e.x - 60, 8, 420, 200, 8); V.skim = 1; }
    if (e.k === 'zap') spray(24, LIGHT, e.x, e.y + 10, 0, 200, 8);
    if (e.k === 'splat') spray(16, PAPER, e.x, 8, 0, 260, 7);
  }
}

// ---------- a block of buildings: one picture of the walls, one of only the lit windows ----------
function block(V, S, i) {
  const old = V.blocks.get(i); if (old) return old;
  for (const j of V.blocks.keys()) if (j < i - 6 || j > i + 8) V.blocks.delete(j);
  const a = S.poles[i], b = S.poles[i + 1], pad = 34, w = b.x - a.x + pad * 2, top = Math.min(1500, V.high * 0.86), h = top + 40, span = (b.x - a.x) / TOWN, q = V.k * TOWN;
  const pics = [0, 1].map(() => { const c = V.make(Math.ceil(w * V.k), Math.ceil(h * V.k)); const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, pad * V.k, h * V.k); g.lineCap = 'round'; return [c, g]; });
  const [walls, g] = pics[0], [lights, l] = pics[1]; let x = -14, n = i * 57 + Math.round(a.x) % 1000; const r = () => noise(n++);
  while (x < span - 30) {
    const bw = Math.min(mix(84, 170, r()), span + 16 - x), tall = mix(0.26, 1, r() ** 1.4) * (top / TOWN - 70); if (bw < 50) break;
    house(g, l, x, bw, tall, r); x += bw - 5 + (r() < 0.3 ? mix(8, 30, r()) : 0);
  }
  const made = { walls, lights, x: a.x - pad, w, h }; V.blocks.set(i, made); return made;
}
function house(g, l, x, w, h, r) {
  const e = by => (r() - 0.5) * 2 * by, step = r() < 0.4 ? mix(18, 46, r()) : 0;
  g.fillStyle = INK; g.beginPath(); g.moveTo(x + e(3), 4);
  for (let y = 0; y > -h; y -= 70) g.lineTo(x + e(2.4), y);
  g.lineTo(x + e(2), -h + step); if (step) { g.lineTo(x + w * 0.2, -h + step + e(3)); g.lineTo(x + w * 0.2 + e(2), -h + e(2)); g.lineTo(x + w * 0.8, -h + e(4)); g.lineTo(x + w * 0.8, -h + step); }
  g.lineTo(x + w + e(3), -h + step + e(5)); for (let y = -h + step + 60; y < 0; y += 70) g.lineTo(x + w + e(2.4), y); g.lineTo(x + w, 4); g.closePath(); g.fill();
  const top = -h, mid = x + w / 2, kind = r();                                                            // something on the roof
  if (kind < 0.3) { g.fillRect(mid - 15, top - 34, 30, 24); g.beginPath(); g.moveTo(mid - 19, top - 33); g.lineTo(mid + e(3), top - 50); g.lineTo(mid + 19, top - 33); g.fill(); g.fillRect(mid - 12, top - 12, 4, 14); g.fillRect(mid + 8, top - 12, 4, 14); }
  else if (kind < 0.55) { g.lineWidth = 3.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(mid, top + 4); g.lineTo(mid + e(4), top - 58); g.moveTo(mid - 14, top - 40); g.lineTo(mid + 15, top - 44); g.moveTo(mid - 9, top - 26); g.lineTo(mid + 9, top - 27); g.stroke(); }
  else if (kind < 0.75) g.fillRect(x + w * 0.24, top - 16, 24, 20);
  g.strokeStyle = CUT; g.lineWidth = 2.6; g.beginPath();                                                   // gouges down the shaded side
  for (let y = -h + step + 16; y < -8; y += mix(9, 17, r())) { const q = mix(7, 20, r()); g.moveTo(x + w - 4, y); g.lineTo(x + w - 4 - q, y + e(3) + 3); } g.stroke();
  const cols = Math.max(2, Math.floor((w - 34) / 25)), gap = (w - 30) / cols, ww = mix(11, 14, r()), wh = mix(14, 21, r()), row = wh + mix(13, 22, r()), blind = r() * 0.25;
  for (let y = -h + step + 22; y < -wh - 26; y += row) for (let c = 0; c < cols; c++) {
    if (r() < 0.07) { r(); continue; }
    const px = x + 9 + c * gap + e(1.6), py = y + e(1.8), quad = (p, dx, dy) => { p.beginPath(); p.moveTo(px + dx + e(1.3), py + dy + e(1.3)); p.lineTo(px + ww + dx + e(1.3), py + dy + e(1.3)); p.lineTo(px + ww + dx + e(1.3), py + wh + dy + e(1.3)); p.lineTo(px + dx + e(1.3), py + wh + dy + e(1.3)); p.closePath(); p.fill(); };
    g.fillStyle = CUT; quad(g, 0, 0);
    if (r() > blind) { l.fillStyle = r() < 0.12 ? PAPER : LIGHT; quad(l, -2.6, 2.4); if (r() < 0.16) { l.fillStyle = INK; const hx = px + ww * mix(0.3, 0.7, r()); l.beginPath(); l.arc(hx, py + wh * 0.62, 3, 0, 7); l.fill(); l.fillRect(hx - 4, py + wh * 0.72, 8, wh * 0.3 + 1); } }
  }
}
// how much of a block is still lit from the top, 1 to 0: two flickers, then it goes out floor by floor
function lit(S, i) { const at = S.wires[i].dark; if (at === null) return 1; const t = S.t - at; if (t < 0) return 1; if (t < 0.05 || t > 0.1 && t < 0.15) return 0; return clamp(1 - (t - 0.17) / 0.42); }

// ---------- wires and poles ----------
function line(c, col, w, path) { c.beginPath(); path(c); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
const cable = (c, live, path) => { line(c, INK, 12, path); line(c, live ? PAPER : DEAD, 5.4, path); };
function dangling(c, x, h, len, a0, t, live) {                    // a loose end swings itself to rest, and lies on the street if it's long
  const a = a0 * Math.exp(-1.7 * t) * Math.cos(t * Math.sqrt(900 / Math.max(40, len))), ex = x + len * Math.sin(a), ey = Math.max(3, h - len * Math.cos(a)), rest = Math.max(0, len * Math.cos(a) - h);
  cable(c, live, p => { p.moveTo(x, -h); p.quadraticCurveTo(x + (ex - x) * 0.35, -mix(h, ey, 0.6), ex, -ey); if (rest > 8) p.lineTo(ex + rest * (a0 < 0 ? -1 : 1), -3); });
}
// a wire gives under his feet, and twangs when he lands on it
function dip(S, V, i, x) {
  const a = S.poles[i], b = S.poles[i + 1], W = S.wires[i], ends = Math.sin(Math.PI * clamp((x - a.x) / (b.x - a.x))); let d = 0;
  if (S.mode === 'run' && S.wire === i) d += 11 * Math.exp(-(((x - S.x) / 90) ** 2));
  if (W.ring) { const t = V.t - W.ring.t; if (t < 1.4) d += W.ring.by * Math.exp(-t * 4.2) * Math.cos(t * 24) * Math.exp(-(((x - W.ring.x) / 190) ** 2)); }
  return d * Math.min(1, ends * 2.5);
}
function wires(c, S, V, i, f) {
  const W = S.wires[i], a = S.poles[i], b = S.poles[i + 1];
  if (W.gap) { for (const [p, d, n] of [[a, 1, 84], [b, -1, 66]]) cable(c, true, q => { q.moveTo(p.x, -p.h); q.quadraticCurveTo(p.x + d * n * 0.7, -p.h + 4, p.x + d * (n * 0.62 + wob(f + i, 2)), -p.h + n); }); return; }
  if (!W.cut) {
    cable(c, W.dark === null || S.t < W.dark, p => { for (let q = 0; q <= 16; q++) { const x = mix(a.x, b.x, q / 16); p[q ? 'lineTo' : 'moveTo'](x, -wireY(S, i, x) + dip(S, V, i, x) + wob(q + i * 13 + f, 0.8) * (q % 16 ? 1 : 0)); } });
    return;
  }
  const t = S.t - W.dark; dangling(c, a.x, a.h, (W.cut - a.x) * 1.02, Math.atan2(W.cut - a.x, 60), t, false);
  if (S.rope?.pole === i + 1 && (S.mode === 'swing')) return;
  if (W.left) dangling(c, b.x, b.h, W.left.len, W.left.a, S.t - W.left.t, false);
}
function pole(c, at, i, f) {
  const p = { x: 0, h: at.h / TOWN }; c.save(); c.translate(at.x, 0); c.scale(TOWN, TOWN);
  const lean = wob(i * 3.1, 5), trunk = q => { q.moveTo(p.x + lean, 2); q.lineTo(p.x, -p.h + 8); }, arm = q => { q.moveTo(p.x - 30, -p.h + 20 + wob(i, 2)); q.lineTo(p.x + 30, -p.h + 20 - wob(i, 2)); };
  line(c, PAPER, 17, trunk); line(c, PAPER, 13, arm); line(c, INK, 11, trunk); line(c, INK, 7.5, arm);
  c.strokeStyle = CUT; c.lineWidth = 2; c.beginPath(); for (let y = 30; y < p.h - 40; y += 34) { c.moveTo(p.x + lean * (1 - y / p.h) - 2, -y); c.lineTo(p.x + lean * (1 - y / p.h) - 1, -y - 15); } c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(p.x, -p.h, 14, 0, 7); c.fill(); c.fillStyle = RED; c.beginPath(); c.arc(p.x + wob(i + f, 0.8), -p.h, 10, 0, 7); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(p.x - 3, -p.h - 3, 2.6, 0, 7); c.fill();
  if (noise(i * 7 + f * 1.7) > 0.72) { const s = noise(f + i) * 6.3; line(c, LIGHT, 3, q => { q.moveTo(p.x + Math.cos(s) * 13, -p.h + Math.sin(s) * 13); q.lineTo(p.x + Math.cos(s + 0.5) * 20, -p.h + Math.sin(s + 0.5) * 20); q.lineTo(p.x + Math.cos(s + 0.1) * 24, -p.h + Math.sin(s + 0.1) * 24); q.lineTo(p.x + Math.cos(s + 0.4) * 32, -p.h + Math.sin(s + 0.4) * 32); }); }
  c.restore();
}

// ---------- the rat. Drawn facing right, standing on (0, 0), or with his teeth on (0, 0) when he hangs ----------
function outlined(c, fill, path, w = 5) { c.beginPath(); path(c); c.lineWidth = w; c.strokeStyle = INK; c.stroke(); c.fillStyle = fill; c.fill(); }
function limb(c, x1, y1, x2, y2) { line(c, INK, 10, q => { q.moveTo(x1, y1); q.lineTo(x2, y2); }); line(c, PINK, 5, q => { q.moveTo(x1, y1); q.lineTo(x2, y2); }); }
function tail(c, x, y, bend, t, f) {
  const p = q => { q.moveTo(x, y); q.bezierCurveTo(x - 20, y + 6 + bend * 8, x - 32, y - 16 - bend * 22 + Math.sin(t * 9) * 5, x - 56, y - 6 - bend * 30 + Math.sin(t * 9 - 1.2) * 8 + wob(f, 1)); };
  line(c, INK, 10, p); line(c, PINK, 5.5, p);
}
function rat(c, pose, t, f, open = 0) {
  const j = n => wob(n * 5.7 + f * 1.3, 0.9), run = pose === 'run', glide = pose === 'glide', dive = pose === 'dive', wild = pose === 'fly' || pose === 'hang' || glide || dive, k = t * (run ? 26 : 17);
  tail(c, -30, -15, dive ? 0.1 : glide ? 1.2 : wild ? 0.9 : 0.35, t, f);
  if (glide) { const b = Math.sin(t * 31) * 2.5; outlined(c, PINK, q => { q.moveTo(31, -9); q.quadraticCurveTo(16, 13 + b, -3, 8 + b); q.quadraticCurveTo(-22, 15 - b, -43, -3); q.lineTo(-24, -16); q.lineTo(14, -16); q.closePath(); }); }   // he spreads his skin like a flying squirrel
  const leg = (x, ph, far) => { const s = Math.sin(k + ph); if (run) limb(c, x, -8, x + s * 10, -1 - Math.max(0, Math.cos(k + ph)) * 6); else if (glide) limb(c, x, -10, x + (x > 0 ? 21 : -22), (far ? -9 : -4) + s * 2); else if (dive) limb(c, x, -8, x - 15, -2 + s * 1.5); else if (wild) limb(c, x, -8, x + (far ? -9 : 9) + s * 5, 9 + s * 4); else limb(c, x, -8, x + 2, 0); };
  leg(-19, 0, true); leg(13, 2.4, true);
  outlined(c, PINK, q => q.ellipse(3, -36 + j(1), 8, 9, -0.3, 0, 7));
  outlined(c, RAT, q => { q.moveTo(33, -15 + j(2)); q.bezierCurveTo(26, -27 + j(3), 17, -36, 5, -34 + j(4)); q.bezierCurveTo(-12, -43 + j(5), -32, -35, -34, -17 + j(6)); q.bezierCurveTo(-35, -4, -20, -3 + j(7), -4, -4); q.bezierCurveTo(10, -3 + j(8), 24, -4, 33, -15 + j(2)); });
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { const x = -27 + i * 6 + j(i + 20), y = -13 - (i % 2) * 7; c.moveTo(x, y); c.lineTo(x + 5, y + 2.5); } c.stroke();       // gouge marks in his fur
  outlined(c, PINK, q => q.ellipse(dive ? 1 : glide ? 5 : 9, (dive ? -31 : -35) + j(9) + (glide ? Math.sin(t * 34) * 2 : 0), dive ? 11 : 9, dive ? 6 : 10, dive ? -0.2 : glide ? -0.5 : 0.25, 0, 7), 4.5);
  const gape = open * 5; outlined(c, PAPER, q => { q.rect(20.5, -10 - gape * 0.3, 5, 10 + j(10)); q.rect(26, -11 - gape * 0.3, 5, 10 + j(11)); }, 3);
  if (gape > 0.5) { c.fillStyle = INK; c.beginPath(); c.ellipse(20, -6 + gape * 0.4, 6, gape * 0.9, 0, 0, 7); c.fill(); }
  const wide = wild ? 6.5 : 4.4; if (wild) outlined(c, PAPER, q => q.arc(18, -23, wide, 0, 7), 3); c.fillStyle = INK; c.beginPath(); c.arc(wild ? 20 : 19, -23, wild ? 2.4 : 3.6, 0, 7); c.fill(); if (!wild) { c.fillStyle = PAPER; c.beginPath(); c.arc(20.2, -24.4, 1.3, 0, 7); c.fill(); }
  c.fillStyle = PINK; c.beginPath(); c.arc(33.5, -15.5 + j(2), 4, 0, 7); c.fill();
  line(c, INK, 1.8, q => { q.moveTo(27, -15); q.lineTo(41, -22 + j(12) * 2); q.moveTo(27, -13); q.lineTo(43, -13 + j(13) * 2); });
  leg(-23, 3.1, false); leg(9, 5.5, false);
}
function bones(c, f) {                                             // what you see for a moment when he's plugged in
  outlined(c, INK, q => { q.moveTo(33, -15); q.bezierCurveTo(24, -42, -34, -50, -34, -17); q.bezierCurveTo(-34, 0, 24, 0, 33, -15); }); line(c, PAPER, 4, q => { q.moveTo(-60, -10 + wob(f, 6)); q.lineTo(-26, -19); q.lineTo(12, -21); for (let x = -20; x < 6; x += 7) { q.moveTo(x, -30); q.lineTo(x - 2, -10); } q.moveTo(-20, -10); q.lineTo(-24 + wob(f, 5), 6); q.moveTo(8, -12); q.lineTo(12 + wob(f + 3, 5), 6); });
  outlined(c, PAPER, q => q.ellipse(20, -20, 13, 10, 0.2, 0, 7), 3); c.fillStyle = INK; c.beginPath(); c.arc(20, -22, 4, 0, 7); c.fill(); c.fillStyle = PAPER; c.fillRect(24, -13, 4, 9); c.fillRect(29, -13, 4, 9);
}
function hero(c, S, V, f) {
  c.save(); const t = S.t;
  if (S.mode === 'run') {
    const x = S.x, y = q => -wireY(S, S.wire, q) + dip(S, V, S.wire, q), slope = Math.atan2(y(x + 8) - y(x - 8), 16), bite = S.chewing ? Math.sin(t * 46) : 0, q = V.squash;
    c.translate(x, y(x) + 4); c.rotate(slope + (S.chewing ? 0.26 + bite * 0.1 : 0)); c.scale(BIG * (1 + 0.22 * q), BIG * (1 - 0.3 * q)); rat(c, S.chewing || S.idle ? 'chew' : 'run', t, f, S.chewing ? 0.5 + bite * 0.5 : 0);
  } else if (S.mode === 'swing' || S.mode === 'fly') {               // hanging by his teeth, then a tumble onto his belly, and a somersault when he let go just right
    const fly = S.mode === 'fly', q = fly ? clamp(S.air * 5) : 0, e = fly && S.good > 0.55 ? clamp(S.air / 0.62) : 1, spin = -Math.PI * 2 * (1 - e) ** 2;
    c.translate(S.x, -S.y); c.scale(BIG, BIG); c.translate(0, -16 * q); c.rotate(V.rot + spin); c.translate(-28 * (1 - q), 8 + 8 * q); rat(c, !fly ? 'hang' : S.diving ? 'dive' : S.vy < 60 ? 'glide' : 'fly', t, f, fly && !S.diving ? q : 0);
  } else if (S.mode === 'zap') {
    const q = S.t - S.overAt; c.translate(S.x - 12, -S.y); c.scale(BIG, BIG); if (q < 0.75) { c.translate(wob(f * 3.3 + q * 90, 4), 0); star(c, 0, -20, 74 + wob(q * 60, 14), q * 40); if (Math.floor(q * 14) % 2) bones(c, f); else rat(c, 'fly', t, f, 1); } else { c.rotate(Math.PI); c.translate(0, 34); rat(c, 'chew', 0, f, 0); }
  } else { const q = clamp((S.t - S.overAt) * 9); c.translate(S.x, -1); c.scale(BIG * (1 + 0.55 * q), BIG * (1 - 0.64 * q)); rat(c, 'chew', 0, 1, 1); }
  c.restore();
}
function star(c, x, y, r, seed) { c.fillStyle = LIGHT; c.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, q = r * (i % 2 ? 0.55 : 0.8 + 0.5 * noise(i + Math.floor(seed))); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }

// ---------- the whole picture ----------
export function draw(c, S, V) {
  const f = V.frame = Math.floor(V.t * 7), { w, h, k, ground } = V, x0 = V.cam, slide = (x, by, room) => ((x - x0 * k * by) % room + room) % room, x1 = x0 + V.wide, sky = skyInk(V.dark);
  c.setTransform(1, 0, 0, 1, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round'; c.fillStyle = css(sky); c.fillRect(0, 0, w, h);
  c.strokeStyle = css(sky, 1.13); c.lineWidth = 3 * k; c.beginPath();                                     // long cuts across the sky
  for (let i = 0; i < 34; i++) { const len = mix(80, 330, noise(i * 5)) * k, y = (i + 0.5) / 34 * V.floor + V.up * k * 0.12, x = slide(noise(i * 3) * w * 1.6, 0.1 + 0.08 * noise(i), w * 1.6) - w * 0.4; c.moveTo(x, y); c.quadraticCurveTo(x + len / 2, y - 5 * k, x + len, y + wob(i, 4) * k); } c.stroke();
  const mx = w * 0.76, my = Math.max(90 * k, V.floor * 0.17), mr = 62 * k; c.fillStyle = css(sky, 1.13); c.globalAlpha = clamp(V.dark * 1.6); c.beginPath(); c.arc(mx, my, mr * 1.5, 0, 7); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill(); c.strokeStyle = css(sky); c.lineWidth = 3 * k; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(mx + (14 + i * 7) * k, my + (-32 + i * 16) * k); c.lineTo(mx + (36 + i * 2) * k, my + (-27 + i * 16) * k); } c.stroke(); c.globalAlpha = 1;
  c.strokeStyle = PAPER; c.lineWidth = 2.6 * k; c.beginPath();
  for (let i = 0; i < 120; i++) if (noise(i * 11) < V.dark * 1.1 - 0.12) { const x = noise(i * 2.3) * w, y = noise(i * 4.1) * V.floor * 0.92, r = mix(1.5, 5.5, noise(i * 9) ** 3) * k; c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); } c.stroke();
  // far skyline, one flat darker ink
  c.fillStyle = css(sky, 0.72); c.beginPath(); const px = x0 * 0.35, step = 82, far = V.floor + V.up * k * 0.4; c.moveTo(0, ground); for (let i = Math.floor(px / step); i * step < px + V.wide + step; i++) { const hh = mix(0.22, 0.8, noise(i * 17)) * Math.min(1300, V.high * 0.8), l = (i * step - px) * k; c.lineTo(l, far - hh * k); c.lineTo(l + step * k, far - (hh + wob(i, 6)) * k); } c.lineTo(w, ground); c.closePath(); c.fill();

  let first = 0; while (S.poles[first + 1].x < x0 - 30) first++; let last = first; while (last < S.wires.length - 1 && S.poles[last + 1].x < x1 + 30) last++;
  for (let i = first; i <= last; i++) {
    const b = block(V, S, i), sx = Math.round((b.x - x0) * k), sy = Math.round(ground - b.h * k); c.drawImage(b.walls, sx, sy);
    const on = lit(S, i), hh = Math.floor(b.lights.height * on); if (hh > 1) c.drawImage(b.lights, 0, 0, b.lights.width, hh, sx, sy, b.lights.width, hh);
  }
  c.setTransform(k, 0, 0, k, -x0 * k, ground);
  c.fillStyle = INK; c.fillRect(x0 - 5, 0, V.wide + 10, h / k); line(c, PAPER, 5 + 7 * V.skim, q => { for (let x = Math.floor(x0 / 40) * 40 - 40, n = 0; x < x1 + 40; x += 40, n++) q[n ? 'lineTo' : 'moveTo'](x, 1 + wob(x, 1.4)); });
  c.strokeStyle = CUT; c.lineWidth = 3; c.beginPath(); for (let x = Math.floor(x0 / 34) * 34; x < x1; x += 34) { const y = 14 + noise(x) * 26, q = 8 + noise(x + 1) * 26; c.moveTo(x, y); c.lineTo(x + q, y + 2); } c.stroke();
  for (let i = first; i <= last; i++) wires(c, S, V, i, f);
  for (let i = first; i <= last + 1; i++) pole(c, S.poles[i], i, f);
  for (let i = 1; i < V.trail.length; i++) {                         // the cut he leaves in the air
    const a = V.trail[i - 1], b = V.trail[i], q = 1 - (V.t - b.t) / 0.5; if (q <= 0.02) continue; line(c, b.hot ? LIGHT : PAPER, (b.hot ? 13 : 8) * q * q, p => { p.moveTo(a.x, -a.y); p.lineTo(b.x, -b.y); });
  }
  if (S.mode === 'swing') {
    const R = S.rope, worn = clamp(R.t / TUNE.hang), bow = clamp(-R.w * 9, -46, 46), rope = q => { q.moveTo(R.x, -R.h); q.quadraticCurveTo(R.x + (S.x - R.x) * 0.5 + Math.cos(R.a) * bow, -(R.h + S.y) / 2 - Math.sin(R.a) * bow, S.x, -S.y); };
    line(c, INK, 12, rope); line(c, worn > 0.72 && f % 2 ? RED : PAPER, 6 - 3.4 * worn, rope);
  }
  if (S.mode === 'splat' && S.t - S.overAt > 0.45) for (let i = 0; i < 4; i++) { const x = S.x + [-250, -128, 140, 262][i], y = 36 + noise(i) * 18; if ((V.t * 3 + i * 1.7) % 7 < 0.4) continue; for (const d of [-17, 17]) { c.fillStyle = INK; c.beginPath(); c.ellipse(x + d, y, 18, 15, 0, 0, 7); c.fill(); c.fillStyle = LIGHT; c.beginPath(); c.ellipse(x + d, y, 13.5, 10, d * 0.02, 0, 7); c.fill(); c.fillStyle = INK; c.fillRect(x + d - 2.5 + (i < 2 ? 4 : -4), y - 10, 5, 20); } }
  hero(c, S, V, f);
  for (const b of V.bits) { c.fillStyle = b.col; c.fillRect(b.x - b.big / 2, -b.y - b.big / 2, b.big, b.big * 0.6); }
}
