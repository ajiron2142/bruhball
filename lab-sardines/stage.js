// Acts out what the rules decided. The rules answer a tap at once; this plays it at a speed you can enjoy and never changes the outcome.
import { DOORS } from './rules.js';
import { DOOR, along, clamp, drawFish, drawFlat, drawGround, drawTin, ease, layout, makePictures, mix, puff, route, seatY, spot } from './art.js';
const FAST = 26, HOP = 0.2;

export function makeStage(L, make) {
  return { L, make, t: 0, G: null, A: null, shown: 0, p: L.line.map((_, i) => i + 6 + i * 0.12), hops: [], todo: [], puffs: [], wait: 0, chain: 0, calm: 9, mad: 0, cheer: 0, end: null, sounds: [], doors: Array.from({ length: DOORS }, () => []),        // who is at each door, and who waits behind
    tins: L.tins.map(() => ({ at: 'lot', d: 0, v: 0, open: 0, packed: [], shut: false, up: 0, bonk: null, ouch: 0, hit: 0, sq: 0, door: -1, way: null })) };
}
export function fit(St, w, h, dpr, inset) {                    // a new screen size keeps everything where it was in the story
  St.G = layout(w, h, St.L, inset); St.A = makePictures(St.G, St.L, dpr, St.make); St.dpr = dpr; St.tins.forEach((T, i) => { if (T.way) { const share = T.d / T.way.long; T.way = route(St.G, St.L.tins[i], T.door); T.d = share * T.way.long; } });
}
export function act(St, events) {
  for (const e of events) {
    const T = St.tins[e.i]; if (e.k === 'bonk') { if (!T.bonk) T.bonk = { t: 0, gap: e.gap, by: e.by, done: false }; }
    else if (e.k === 'drive') { Object.assign(T, { at: 'road', door: e.door, way: route(St.G, St.L.tins[e.i], e.door), d: 0, v: 0, bonk: null, sq: 1 }); St.doors[e.door].push(e.i); const p = spot(St.G, St.L.tins[e.i]); for (let n = 0; n < 4; n++) St.puffs.push({ x: p.x, y: p.y, a: n * 1.7, t: -n * 0.03 }); }
    else St.todo.push(e);
  }
}
export function pick(St, S, x, y) {                            // which tin is under the finger: the closest one within a finger's width
  const { G, L } = St; let best = -1, near = Math.max(6, G.u * 0.3); L.tins.forEach((t, i) => { if (S.out[i]) return; const x0 = G.lotX + t.x * G.u, y0 = G.lotY + t.y * G.u, d = Math.hypot(Math.max(x0 - x, 0, x - x0 - t.w * G.u), Math.max(y0 - y, 0, y - y0 - t.h * G.u)); if (d < near) { near = d; best = i; } }); return best;
}

export function step(St, dt) {
  St.t += dt; St.wait -= dt; St.calm += dt; const { G, L } = St; if (St.calm > 0.45) St.chain = 0;
  St.tins.forEach((T, i) => {
    T.sq *= Math.exp(-dt * 9); T.ouch -= dt; T.hit *= Math.exp(-dt * 11); for (const f of T.packed) f.t += dt;
    if (T.bonk) { const b = T.bonk; b.t += dt; if (!b.done && b.t >= 0.09 + b.gap * 0.03) { b.done = true; T.ouch = 0.45; const O = St.tins[b.by]; O.ouch = 0.3; O.hit = 1; O.push = L.tins[i].way; St.sounds.push({ k: 'bonk' }); } if (b.t > (0.09 + b.gap * 0.03) * 2.4) T.bonk = null; }
    if (T.at === 'road') {
      const held = St.doors[T.door][0] !== i, stop = held ? T.way.long - 3.1 * DOOR * G.u : T.way.long, room = stop - T.d;
      T.v = Math.min(FAST * G.u, T.v + 95 * G.u * dt, Math.max(2 * G.u, room * 11)); T.d = Math.max(T.d, Math.min(stop, T.d + T.v * dt)); if (!held && room < 0.02 * G.u + T.v * dt * 0.2) { T.d = T.way.long; T.at = 'door'; T.sq = -0.7; }
    }
    if (T.at === 'door') { if (!T.shut || T.packed.length < L.tins[i].seats) T.open = Math.min(1, T.open + dt * 9); else if (T.packed.at(-1).t > 0.07) { const was = T.open; T.open = Math.max(0, T.open - dt * 8); if (was > 0 && !T.open) { T.sq = -1; St.sounds.push({ k: 'shut' }); } if (!T.open) { T.at = 'up'; T.shut = false; } } }
    if (T.at === 'up') { T.up += dt * (T.up < 0.05 ? 0.7 : 3.4); if (T.up > 0.55 && St.doors[T.door][0] === i) St.doors[T.door].shift(); if (T.up >= 1) T.at = 'gone'; }
  });
  while (St.todo.length && St.wait <= 0) {                     // the line moves strictly in order
    const e = St.todo[0], T = St.tins[e.i]; if (e.k === 'board') {
      if (T.at !== 'door' || T.open < 0.55 || St.p[e.n] > 0.75) break; const a = G.line(0), k = headSize(0); St.hops.push({ c: L.line[e.n], i: e.i, seat: e.seat, x: a.x, y: a.y - 0.7 * G.f * k, t: 0, chain: St.chain }); St.shown = e.n + 1; St.wait = Math.max(0.045, 0.115 - St.chain * 0.006); St.chain++; St.calm = 0;
    } else if (e.k === 'shut') T.shut = true; else { if (busyBut(St)) break; St.end = e.k; St.cheer = 0; }
    St.todo.shift();
  }
  for (const h of St.hops) { h.t += dt; if (h.t >= HOP) { const T = St.tins[h.i]; T.packed.push({ c: h.c, seat: h.seat, t: 0 }); T.sq = -0.45; St.sounds.push({ k: 'plop', chain: h.chain }); } } St.hops = St.hops.filter(h => h.t < HOP);
  let last = -1; for (let i = St.shown; i < St.p.length; i++) { const want = i - St.shown; St.p[i] = Math.max(want, St.p[i] - Math.max(1.5, (St.p[i] - want) * 15) * dt, last + 0.55); last = St.p[i]; }
  for (const p of St.puffs) p.t += dt; St.puffs = St.puffs.filter(p => p.t < 0.35); if (St.end) St.cheer += dt; St.mad = St.end === 'jam' ? St.mad + dt : 0;
}
const busyBut = St => St.hops.length > 0 || St.tins.some(T => T.at === 'road' || T.shut || T.at === 'up' && T.up < 0.9);
const headSize = p => 1 + 0.32 * clamp(1 - p);                 // whoever is next stands a little taller

function where(St, i) {                                       // a tin's place on the screen right now
  const { G, L } = St, t = L.tins[i], T = St.tins[i]; if (T.at === 'lot') { const p = spot(G, t); let a = t.way * Math.PI / 2, dx = 0; if (T.bonk) { const full = 0.09 + T.bonk.gap * 0.03, u = T.bonk.t / full; dx = (T.bonk.gap + 0.1) * (u < 1 ? u * u : Math.max(0, 1 - (u - 1) / 1.4)); } const h = T.hit * 0.09, q = (T.push ?? 0) * Math.PI / 2; return { x: p.x + (Math.sin(a) * dx + Math.sin(q) * h) * G.u, y: p.y - (Math.cos(a) * dx + Math.cos(q) * h) * G.u, a, s: 1 }; }
  if (T.at === 'road') { const p = along(T.way, T.d), b = along(T.way, T.d + 2); return { x: p.x, y: p.y, a: T.d < 1 ? t.way * Math.PI / 2 : b.a, s: mix(1, DOOR, ease(clamp((T.d / T.way.long - 0.4) / 0.6))) }; }
  const shove = St.end === 'jam' ? Math.sin(St.t * 26 + i) * 0.5 : 0; return { x: G.doors[T.door] + shove, y: G.park - ease(clamp(T.up)) * 4.6 * G.u, a: 0, s: DOOR };
}
export function draw(c, St, S) {
  const { G, A, L } = St, tin = i => { const T = St.tins[i], w = where(St, i), away = T.at === 'road', up = T.at === 'lot' ? [Math.sin(St.t * 0.7 + i * 2.1) * 0.7, -0.4] : away ? [0, -1] : [Math.sin(St.t * 1.3 + i) * 0.5, -1]; drawTin(c, G, A, L.tins[i], { ...w, open: T.open, packed: T.packed, ouch: T.ouch, sq: T.sq + (away ? clamp(T.v / (FAST * G.u)) * 0.9 : 0), lx: up[0], ly: up[1], shade: T.at !== 'up' }); };
  c.setTransform(St.dpr, 0, 0, St.dpr, 0, 0); c.globalAlpha = 1; drawGround(c, G, A); const all = L.tins.map((_, i) => i);
  for (const i of all) if (St.tins[i].at === 'lot' && !St.tins[i].bonk) tin(i); for (const i of all) if (St.tins[i].at === 'lot' && St.tins[i].bonk) tin(i);
  for (const p of St.puffs) if (p.t > 0) { const u = p.t / 0.35; puff(c, p.x + Math.cos(p.a) * u * G.u * 0.9, p.y + Math.sin(p.a) * u * G.u * 0.9, (0.1 + u * 0.16) * G.u, 1 - u); }
  c.save(); c.beginPath(); c.rect(0, G.slab + 0.28 * G.u, G.w, G.h); c.clip(); for (const i of all) if (St.tins[i].at === 'door' || St.tins[i].at === 'up') tin(i); c.restore(); for (const i of all) if (St.tins[i].at === 'road') tin(i);
  for (let i = St.p.length - 1; i >= St.shown; i--) { const p = St.p[i], a = G.line(p); if (a.x < -30 || a.x > G.w + 30) continue; const go = p - (i - St.shown) > 0.02, hop = go ? Math.abs(Math.sin(p * Math.PI)) * 3 : 0, first = i === St.shown, stamp = first && St.mad ? Math.abs(Math.sin(St.t * 13)) * 7 : 0; drawFish(c, G, A, L.line[i], a.x, a.y - hop - stamp + (first ? 3 : 0), headSize(p), go ? (Math.floor(p * 2) % 2 ? 1 : 2) : 0, a.right ? 1 : -1, first && St.mad ? Math.sin(St.t * 26) * 0.12 : Math.sin(St.t * 1.6 + i * 1.9) * 0.035); }
  for (const h of St.hops) { const u = h.t / HOP, T = L.tins[h.i], D = St.tins[h.i], x = G.doors[D.door], y = G.park + seatY(T.len, T.seats, h.seat) * G.u * DOOR, f = h.seat % 2 ? 1 : -1; drawFlat(c, G, A, h.c, mix(h.x, x, u), mix(h.y, y, u) - Math.sin(u * Math.PI) * G.u * 1.1, DOOR * (1 + Math.sin(u * Math.PI) * 0.3), (1 - u) * f * 2.6); }
}
