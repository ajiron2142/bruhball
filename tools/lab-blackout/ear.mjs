// What a phone speaker can pass on: next to nothing low, everything from about 800 Hz up.
export const loud = d => 20 * Math.log10(Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length) + 1e-9);
export function phone(d, rate, from = 800) {
  const w = Math.tan(Math.PI * from / rate); let out = Float64Array.from(d);
  for (const q of [0.541, 1.307]) { const n = 1 / (1 + w / q + w * w), a = 2 * (w * w - 1) * n, b = (1 - w / q + w * w) * n; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; out = out.map(x => { const y = n * (x - 2 * x1 + x2) - a * y1 - b * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }); }
  return out;
}
const slide = ([from, to], u) => from * (to / from) ** Math.min(1, u);
export function chewed(notes, rate = 48000, time = 0.02) {           // the first moment of a chew, from the notes the game asked for
  const d = new Float32Array(rate * time); for (const { type, pitch, level, long } of notes) { let turn = 0; for (let i = 0; i < d.length; i++) { const u = i / rate / long; turn = (turn + slide(pitch, u) / rate) % 1; if (u < 1) d[i] += slide(level, u) * (type === 'square' ? (turn < 0.5 ? 1 : -1) : 2 * turn - 1); } } return d;
}
