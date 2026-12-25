// Chewing sounds for Blackout Rat, each worked out from scratch: three slightly different chews, so it never sounds like a machine, and one last bite when the wire breaks.
export const RATE = 32000;
const TAU = Math.PI * 2, dice = s => () => (s = s * 16807 % 2147483647) / 2147483647, mix = (a, b, t) => a + (b - a) * t;
const tape = s => new Float32Array(Math.round(s * RATE));
function ring(d, at, f, fall, loud) { const s = Math.round(at * RATE), m = Math.min(d.length - s, Math.round(fall * 7 * RATE)); for (let i = 0; i < m; i++) { const t = i / RATE; d[s + i] += loud * Math.min(1, t / 0.0004) * Math.sin(TAU * f * t) * Math.exp(-t / fall); } }
function grit(d, at, long, low, high, loud, r) { let a = 0, b = 0; const s = Math.round(at * RATE), m = Math.min(d.length - s, Math.round(long * RATE)), p = 1 - Math.exp(-TAU * high / RATE), q = 1 - Math.exp(-TAU * low / RATE); for (let i = 0; i < m; i++) { a += (r() * 2 - 1 - a) * p; b += (a - b) * q; d[s + i] += (a - b) * loud * Math.min(1, i / 12) * (1 - i / m) ** 2; } }   // a scrap of noise between two pitches

function muffle(d, f) { const p = 1 - Math.exp(-TAU * f / RATE); for (let k = 0; k < 3; k++) { let a = 0; for (let i = 0; i < d.length; i++) d[i] = a += (d[i] - a) * p; } }

function crispy(seed, last) {                                      // many tiny cracks, like toast
  const r = dice(seed), long = last ? 0.24 : 0.085, d = tape(long + 0.05); for (let i = 0; i < (last ? 46 : 17); i++) { const t = r() ** 1.5 * long, q = 1 - t / long * 0.7; grit(d, t, mix(0.002, 0.008, r()), 900, mix(2200, 5200, r()), q * mix(0.4, 1.3, r()), r); if (r() < 0.4) ring(d, t, mix(1100, 2700, r()), 0.003, 0.35 * q); }
  if (last) ring(d, 0, 420, 0.018, 0.5); return d;
}
function nibble(seed, last) {                                      // little front teeth, tk tk tk
  const r = dice(seed), d = tape(last ? 0.2 : 0.07); for (let i = 0; i < (last ? 4 : 2); i++) { const t = i * mix(0.026, 0.034, r()), f = mix(0.94, 1.08, r()); ring(d, t, 1650 * f, 0.0055, 0.8); ring(d, t, 2900 * f, 0.0028, 0.4); grit(d, t, 0.003, 1200, 4500, 0.5, r); } if (last) ring(d, 0.12, 760, 0.02, 0.9); return d;
}
function munch(seed, last) {                                       // soft and low, mouth closed
  const r = dice(seed), long = last ? 0.26 : 0.12, d = tape(long + 0.04); grit(d, 0, long, 260, 850, 1.5, r); for (let i = 0; i < (last ? 14 : 6); i++) grit(d, r() * long * 0.75, 0.016, 350, 1300, mix(0.5, 1.3, r()), r); ring(d, 0, last ? 290 : 340, 0.028, 0.55); muffle(d, 750); return d;
}
function nom(seed, last) {                                         // a tiny cartoon voice: nom nom
  const r = dice(seed), long = last ? 0.3 : 0.15, d = tape(long + 0.02), top = mix(265, 320, r()); let ph = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < long * RATE; i++) {
    const t = i / RATE / long, open = Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.8, f = top * (1 - 0.32 * t) * (last ? 1.12 - 0.3 * t : 1); ph = (ph + f / RATE) % 1; const x = (ph < 0.5 ? 1 - 4 * Math.abs(ph - 0.25) : -(1 - 4 * Math.abs(ph - 0.75))) + 0.5 * (2 * ph - 1);
    const go = (fq, bw, y1, y2) => { const R = Math.exp(-Math.PI * bw / RATE); return (1 - R) * x * 2 + 2 * R * Math.cos(TAU * fq / RATE) * y1 - R * R * y2; }, y = go(mix(330, 780, open), 130, a1, a2); a2 = a1; a1 = y; const z = go(mix(900, 1250, open), 160, b1, b2); b2 = b1; b1 = z;
    d[i] += (y + 0.7 * z) * Math.min(1, t / 0.08, (1 - t) / 0.12) * mix(0.25, 1, open);
  }
  return d;
}
export function landing() { const d = tape(0.22), r = dice(9); let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; ph += TAU * (150 + 190 * Math.exp(-t * 30)) / RATE; d[i] = Math.min(1, t / 0.004) * Math.exp(-t / 0.045) * Math.sin(ph) * Math.min(1, (0.22 - t) / 0.03); } grit(d, 0, 0.03, 200, 700, 0.5, r); return even(d, 0.5); }

export const CHEWS = [
  { id: 'crispy', name: 'Crispy', mood: 'Dry and crunchy, like burnt toast', make: crispy, gap: 0.05 },
  { id: 'nibble', name: 'Nibble', mood: 'Quick little front teeth, tk tk tk', make: nibble, gap: 0.05 },
  { id: 'munch', name: 'Soft munch', mood: 'Low and muffled, with his mouth full', make: munch, gap: 0.05 },
  { id: 'nom', name: 'Nom nom', mood: 'A tiny cartoon voice, the silliest', make: nom, gap: 0.14 },
  { id: 'now', name: 'The one now', mood: 'The buzzy crunch, to compare', make: null },
];
// the same strength for all of them, measured the way a small phone speaker would play it, and never near clipping
export function even(d, want = 1) { const a = Math.exp(-TAU * 300 / RATE); let y = 0, was = 0, sum = 0, peak = 0; for (const x of d) { y = a * (y + x - was); was = x; sum += y * y; } let g = want * 0.0075 / Math.sqrt(sum / RATE); for (const x of d) peak = Math.max(peak, Math.abs(x)); g = Math.min(g, 0.34 / peak); const n = Math.min(160, d.length), out = d.map(x => x * g); for (let i = 0; i < n; i++) out[out.length - 1 - i] *= i / n; return out; }
export const cook = c => ({ chews: [3, 17, 71].map(s => even(c.make(s, false))), last: even(c.make(5, true), 1.7) });
