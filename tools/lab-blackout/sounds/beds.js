// Backgrounds for Blackout Rat. Each one is worked out note by note into one long loop, so it can't click, drift or run dry.
// Everything wraps around the end of the loop: a note that is still ringing there carries on at the start.
export const RATE = 32000;
const TAU = Math.PI * 2, hz = n => 440 * 2 ** ((n - 69) / 12), dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;

function tape(seconds) {
  const n = Math.round(seconds * RATE), d = new Float32Array(n);
  const put = (at, long, f) => { const s = Math.round(at * RATE), m = Math.round(long * RATE); for (let i = 0; i < m; i++) d[(((s + i) % n) + n) % n] += f(i / RATE, i); };
  const ease = (t, long, up = 0.004, down = 0.03) => Math.min(1, t / up, (long - t) / down);
  return {
    d, seconds,
    pluck(at, note, loud, long = 0.5, bright = 0.5) { const f = hz(note) * TAU; put(at, long * 3, t => ease(t, long * 3) * loud * (Math.sin(f * t) * Math.exp(-t / long) + bright * Math.sin(2 * f * t) * Math.exp(-t / long * 1.8) + bright * 0.55 * Math.sin(3 * f * t) * Math.exp(-t / long * 3) + bright * 0.25 * Math.sin(4 * f * t) * Math.exp(-t / long * 4.5))); },
    wood(at, note, loud) { const f = hz(note) * TAU; put(at, 0.7, t => ease(t, 0.7, 0.002) * loud * (Math.sin(f * t) * Math.exp(-t / 0.13) + 0.3 * Math.sin(3.93 * f * t) * Math.exp(-t / 0.03))); },
    keys(at, note, loud, long) { const f = hz(note) * TAU; put(at, long + 0.5, t => ease(t, long + 0.5, 0.008, 0.45) * loud * Math.exp(-t / 1.7) * (1 + 0.13 * Math.sin(t * 27)) * Math.sin(f * t + 0.55 * Math.exp(-t * 3) * Math.sin(f * 2 * t))); },
    pad(at, note, loud, long) { const f = hz(note) * TAU; put(at - 0.9, long + 2, t => Math.sin(Math.PI / 2 * Math.min(1, t / 1.8)) ** 2 * Math.sin(Math.PI / 2 * Math.min(1, (long + 2 - t) / 1.8)) ** 2 * loud * (Math.sin(f * 0.998 * t) + Math.sin(f * 1.0025 * t) + 0.28 * Math.sin(f * 2.002 * t))); },
    hush(at, long, loud, tone, seed, sharp = 0.02) { const r = dice(seed); let a = 0, b = 0; put(at, long, t => { const x = r() * 2 - 1; a += (x - a) * tone; b += (a - b) * tone * 0.3; return ease(t, long, 0.002) * loud * (a - b) * Math.exp(-t / sharp); }); },   // a soft brush or a snap
    thump(at, loud) { put(at, 0.35, t => ease(t, 0.35, 0.003) * loud * Math.sin(TAU * (92 * t + 5 * (1 - Math.exp(-t * 26)))) * Math.exp(-t / 0.09)); },
    chirp(at, f, loud, times) { for (let i = 0; i < times; i++) put(at + i * 0.052, 0.034, t => loud * Math.sin(Math.PI * t / 0.034) ** 2 * Math.sin(TAU * (f + 900 * t) * t)); },
    hoot(at, note, loud, long) { const f = hz(note) * TAU; put(at, long, t => loud * Math.sin(Math.PI * t / long) ** 1.3 * (Math.sin(f * t + 0.5 * Math.sin(TAU * 5 * t)) + 0.16 * Math.sin(2 * f * t))); },
    air(loud, tone, seed, swell) { const r = dice(seed), x = Float32Array.from(d, () => r() * 2 - 1); let a = 0, b = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { a += (x[i] - a) * tone; b += (a - b) * tone; if (k) d[i] += b * loud * (1 + swell * Math.sin(TAU * 3 * i / n) * Math.sin(TAU * 2 * i / n + 1)); } },     // run round twice, so the end meets the start
    echo(gap, back) { const s = Math.round(gap * RATE), dry = d.slice(); for (let k = 1, g = back; k < 6; k++, g *= back) for (let i = 0; i < n; i++) d[i] += dry[(i - s * k + n * 6) % n] * g; },
  };
}

function quietNight() {
  const T = tape(36), r = dice(7); T.air(1.5, 0.055, 3, 0.5);
  for (let t = 0.4; t < 35; t += 0.95 + r() * 0.75) T.chirp(t, 2650, 0.075, 3 + (r() < 0.3));                 // one cricket close by
  for (let t = 1.1; t < 35; t += 1.6 + r() * 2.2) T.chirp(t, 2320, 0.032, 4);                                 // and one further off
  T.hoot(13, 57, 0.1, 0.34); T.hoot(13.55, 57, 0.12, 0.75); T.hoot(29.2, 55, 0.05, 0.3); T.hoot(29.7, 55, 0.06, 0.7); return T;
}
function tiptoe() {
  const beat = 60 / 108, T = tape(beat * 64), at = (bar, b) => (bar * 4 + Math.floor(b) + (b % 1 ? 0.64 : 0)) * beat;      // swung: the off beats come late
  const walk = [[0, 50, 1.5, 53, 2, 55, 3, 56, 3.5, 57], [0, 57, 2, 55, 3.5, 53], [0, 50, 1.5, 53, 2, 55, 3, 53, 3.5, 52], [0, 50, 2, 45, 3, 48], [0, 55, 1.5, 58, 2, 60, 3, 61, 3.5, 62], [0, 62, 2, 60, 3.5, 58], [0, 57, 1, 56, 2, 55, 3, 52], [0, 50, 2.5, 45]];
  const reply = { 1: [1, 74, 1.5, 77, 3, 76], 3: [1, 69, 1.5, 72, 2.5, 74], 5: [1, 79, 1.5, 77, 3, 74], 7: [1, 65, 1.5, 69, 2, 68, 3, 69], 9: [1, 77, 2, 76, 2.5, 74], 11: [1.5, 72, 2, 69], 13: [1, 74, 1.5, 79, 3, 82, 3.5, 81], 15: [1, 74, 2, 69, 3, 62] };
  for (let bar = 0; bar < 16; bar++) {
    const w = walk[bar % 8]; for (let i = 0; i < w.length; i += 2) T.pluck(at(bar, w[i]), w[i + 1], 0.2, 0.2, 0.75);
    for (const b of [1, 3]) T.hush(at(bar, b), 0.12, 0.34, 0.36, bar * 9 + b + 1, 0.018);
    const a = reply[bar]; if (a) for (let i = 0; i < a.length; i += 2) T.wood(at(bar, a[i]), a[i + 1], 0.085);
  }
  return T;
}
function rooftopRadio() {
  const beat = 60 / 78, T = tape(beat * 64), at = (bar, b) => (bar * 4 + Math.floor(b) + (b % 1 ? 0.58 : 0)) * beat;
  const F = [53, 60, 64, 69], E = [52, 59, 62, 67], D = [50, 57, 60, 65], C = [48, 55, 59, 64], G = [55, 59, 62, 69], A = [57, 60, 64, 67], song = [F, E, D, C, F, G, E, A, F, E, D, C, D, E, F, G];
  const tune = { 2: [2, 72, 2.5, 74, 3.5, 69], 4: [1.5, 76, 2.5, 74, 3, 72], 6: [2, 71, 3, 74], 9: [1.5, 79, 2, 76, 3, 74], 11: [2, 67, 2.5, 69, 3.5, 72], 13: [1, 74, 2, 71], 15: [2, 74, 3, 71] };
  song.forEach((ch, bar) => {
    ch.forEach((n, i) => { T.keys(at(bar, 0) + i * 0.018, n + (i ? 0 : 0), 0.075, beat * 2.2); if (i) T.keys(at(bar, 2.5) + i * 0.012, n, 0.05, beat * 1.2); }); T.pluck(at(bar, 0), ch[0], 0.09, 0.35, 0.6); T.pluck(at(bar, 2.5), ch[0] + (bar % 2 ? 7 : 0), 0.06, 0.25, 0.6);
    T.thump(at(bar, 0), 0.17); T.thump(at(bar, 2.5), 0.11); for (const b of [1, 3]) T.hush(at(bar, b), 0.3, 0.26, 0.42, bar * 5 + b + 3, 0.06); for (let b = 0.5; b < 4; b++) T.hush(at(bar, b), 0.06, 0.12, 0.75, bar * 11 + b * 2 + 5, 0.012);
    const a = tune[bar]; if (a) for (let i = 0; i < a.length; i += 2) T.keys(at(bar, a[i]), a[i + 1], 0.07, beat * 0.8);
  });
  return T;
}
function floating() {
  const beat = 60 / 92, T = tape(beat * 64), step = [0, 2, 1, 3, 2, 4, 3, 1], chords = [[60, 64, 67, 74, 76], [59, 62, 67, 71, 74], [57, 64, 67, 72, 76], [53, 60, 65, 69, 79], [60, 64, 67, 72, 79], [55, 62, 67, 71, 74], [53, 60, 64, 69, 72], [55, 60, 62, 67, 74]], r = dice(5);
  chords.forEach((ch, i) => { const s = i * 8 * beat; for (let k = 0; k < 16; k++) if (k % 8 !== 7 && r() > 0.12) T.pluck(s + k * beat / 2, ch[step[k % 8]] + (k > 7 && k % 8 === 5 ? 12 : 0), 0.05 + (k % 4 ? 0 : 0.015), 0.42, 0.22); });
  T.echo(beat * 0.75, 0.36);
  chords.forEach((ch, i) => { const s = i * 8 * beat; for (const n of ch.slice(0, 3)) T.pad(s, n, 0.022, 8 * beat); }); return T;
}
function hum() {                                                   // exactly what the game has now
  const T = tape(5), saw = (f, t) => { let y = 0; for (let k = 1; k * f < 12000; k++) y += Math.sin(TAU * k * f * t) / k; return y * 2 / Math.PI; }; for (let i = 0; i < T.d.length; i++) T.d[i] = 0.011 * (saw(60, i / RATE) + saw(120.6, i / RATE)); return T;
}

export const BEDS = [
  { id: 'nothing', name: 'Nothing', mood: 'Only his bites, twangs and landings', make: null },
  { id: 'night', name: 'Quiet night', mood: 'Two crickets, soft air, an owl far away', make: quietNight, loud: 0.012 },
  { id: 'tiptoe', name: 'Tiptoe', mood: 'Sneaky plucked bass and finger snaps', make: tiptoe, loud: 0.022 },
  { id: 'radio', name: 'Rooftop radio', mood: 'Warm, lazy keys with a soft beat', make: rooftopRadio, loud: 0.021 },
  { id: 'floating', name: 'Floating', mood: 'Light notes that drift, for the gliding', make: floating, loud: 0.02 },
  { id: 'now', name: 'The one now', mood: 'The electric hum, to compare', make: hum, loud: null },
];
// what a phone's little speaker plays: the low end mostly falls away
export function phoneLoudness(d) { const a = Math.exp(-TAU * 300 / RATE); let y = 0, was = d[d.length - 1], sum = 0; for (const x of d) { y = a * (y + x - was); was = x; sum += y * y; } return Math.sqrt(sum / d.length); }
export function render(bed) {
  const T = bed.make(); if (bed.loud) { const g = bed.loud / phoneLoudness(T.d); for (let i = 0; i < T.d.length; i++) T.d[i] *= g; } return T.d;      // all set to a like loudness on a phone, so no one wins by being louder
}
