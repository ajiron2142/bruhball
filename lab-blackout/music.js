// The background: Rooftop radio, warm lazy keys and a soft low note, with no drums.
// It is worked out note by note into one long loop, once, in a worker so the rat never stutters. A note still ringing at the end carries on at the start, so the loop has no seam.
// A phone speaker plays almost nothing under about 800 Hz, where these notes sit, so each one carries overtones above itself (low notes most). Without them only the chew is heard.
export const RATE = 16000, SECONDS = 60 / 78 * 64;
const TAU = Math.PI * 2, hz = n => 440 * 2 ** ((n - 69) / 12);
export function radio() {
  const beat = 60 / 78, n = Math.round(SECONDS * RATE), d = new Float32Array(n), at = (bar, b) => (bar * 4 + Math.floor(b) + (b % 1 ? 0.58 : 0)) * beat;       // the off beats come a little late
  const key = (when, note, loud, long, soft = 0.55) => { const f = hz(note) * TAU, bright = Math.min(1, 330 / hz(note)), s = Math.round(when * RATE), all = long + 0.6, m = Math.round(all * RATE); for (let i = 0; i < m; i++) { const t = i / RATE; d[(s + i) % n] += Math.min(1, t / 0.012, (all - t) / 0.55) * loud * Math.exp(-t / 1.9) * (1 + 0.13 * Math.sin(t * 27)) * (Math.sin(f * t + soft * Math.exp(-t * 3) * Math.sin(f * 2 * t)) + bright * Math.exp(-t * 1.2) * (0.6 * Math.sin(f * 2 * t) + 0.5 * Math.sin(f * 3 * t) + 0.4 * Math.sin(f * 4 * t) + 0.2 * Math.sin(f * 5 * t))); } };
  const F = [53, 60, 64, 69], E = [52, 59, 62, 67], D = [50, 57, 60, 65], C = [48, 55, 59, 64], G = [55, 59, 62, 69], A = [57, 60, 64, 67], song = [F, E, D, C, F, G, E, A, F, E, D, C, D, E, F, G];
  const tune = { 2: [2, 72, 2.5, 74, 3.5, 69], 4: [1.5, 76, 2.5, 74, 3, 72], 6: [2, 71, 3, 74], 9: [1.5, 79, 2, 76, 3, 74], 11: [2, 67, 2.5, 69, 3.5, 72], 13: [1, 74, 2, 71], 15: [2, 74, 3, 71] };
  song.forEach((ch, bar) => {
    ch.forEach((note, i) => { key(at(bar, 0) + i * 0.024, note, i ? 0.075 : 0.1, beat * 2.5); if (i) key(at(bar, 2.5) + i * 0.016, note, 0.052, beat * 1.4); });       // the second chord keeps the sway the drums used to give
    key(at(bar, 2.5), ch[0] + (bar % 2 ? 7 : 0), 0.06, beat * 1.4, 0.8); const a = tune[bar]; if (a) for (let i = 0; i < a.length; i += 2) key(at(bar, a[i]), a[i + 1], 0.07, beat * 0.9);
  });
  for (let i = 0; i < n; i++) d[i] *= 0.72; return d;
}
export function getRadio() {                                       // the loop, from a worker where there is one
  return new Promise(done => {
    const here = () => setTimeout(() => done(radio()), 0);
    try { const w = new Worker(import.meta.url, { type: 'module' }); w.onmessage = e => { done(e.data); w.terminate(); }; w.onerror = here; w.postMessage(1); } catch { here(); }
  });
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = () => { const d = radio(); postMessage(d, [d.buffer]); };
