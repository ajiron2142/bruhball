// Short synth sounds, phone buzzes, the wind in his ears, and the hum of a city that gets quieter as it goes dark.
let ctx = null, hum = null, wind = null;
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };
export function wake() {
  try {
    ctx ??= new AudioContext(); if (ctx.state !== 'running') ctx.resume(); if (hum) return; const t = ctx.currentTime;
    hum = ctx.createGain(); hum.gain.setValueAtTime(0.011, t); hum.connect(ctx.destination); for (const p of [60, 120.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(p, t); o.connect(hum); o.start(t); }
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = b; n.loop = true; f.type = 'bandpass'; f.Q.setValueAtTime(0.8, t); f.frequency.setValueAtTime(400, t); g.gain.setValueAtTime(0, t); n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t); wind = { f, g };
  } catch { /* no sound here, the game is fine without */ }
}
export const quiet = on => { try { on ? ctx?.suspend() : ctx?.resume(); } catch { /* fine */ } };
export function blow(speed) {                                      // the faster he flies, the louder and higher the wind
  if (!wind) return; const q = Math.min(1, speed / 1300), t = ctx.currentTime; wind.g.gain.setTargetAtTime(0.16 * q * q, t, 0.05); wind.f.frequency.setTargetAtTime(260 + 1300 * q, t, 0.05);
}
function tone(type, from, to, time, loud, wait = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + time);
}
export function play(events) {
  for (const e of events) {
    if (e.k === 'crunch') { tone('square', 900 + Math.random() * 700, 160, 0.04, 0.05); tone('sawtooth', 260, 90, 0.05, 0.05); buzz(8); }
    if (e.k === 'snap') {
      const b = Math.min(1, e.share); tone('triangle', 1500 - 700 * b, 120, 0.22, 0.14); tone('sawtooth', 240, 28, 0.35 + 0.5 * b, 0.05 + 0.08 * b, 0.05); buzz(18 + 40 * b);
      for (let i = 0; i < Math.min(6, e.blocks); i++) tone('sawtooth', 200 - i * 18, 26, 0.3, 0.05, 0.14 + i * 0.09);          // the blocks behind him go out one by one
      if (e.dash) { const n = NOTES[Math.min(NOTES.length - 1, e.chain - 1)]; tone('square', n, n, 0.16, 0.05); tone('triangle', n * 1.5, n * 1.5, 0.24, 0.07, 0.05); }     // each bite without stopping climbs a note
      if (hum) hum.gain.setValueAtTime(Math.max(0.0015, 0.011 * Math.exp(-e.homesNow / 1400)), ctx.currentTime);
    }
    if (e.k === 'skim') { tone('sawtooth', 1900, 700, 0.16, 0.06); tone('square', 1046, 1046, 0.1, 0.05, 0.03); tone('square', 1568, 1568, 0.2, 0.05, 0.12); buzz([12, 20, 30]); }
    if (e.k === 'go') { if (e.good > 0.55) { tone('sine', 520, 1900, 0.3, 0.09); tone('triangle', 1568, 1568, 0.3, 0.06, 0.04); tone('triangle', 2093, 2093, 0.4, 0.05, 0.1); buzz([10, 25, 16]); } else tone('sine', 380, 700, 0.13, 0.05); }
    if (e.k === 'dive') tone('sine', 900, 260, 0.35, 0.05);
    if (e.k === 'land') { tone('triangle', 330, 150, 0.1, 0.09 + 0.08 * e.hard); tone('sine', 150, 260, 0.22, 0.06 * e.hard + 0.01, 0.03); buzz(6 + 16 * e.hard); }
    if (e.k === 'gone') { tone('sine', 1300, 180, 0.7, 0.09); buzz(30); }
    if (e.k === 'zap') { for (let i = 0; i < 6; i++) tone('sawtooth', i % 2 ? 95 : 1700, i % 2 ? 1200 : 70, 0.11, 0.09, i * 0.1); buzz([40, 20, 40, 20, 40, 20, 120]); }
    if (e.k === 'splat') { tone('triangle', 180, 40, 0.18, 0.22); tone('square', 640, 300, 0.12, 0.05, 0.05); tone('sine', 700, 950, 0.25, 0.05, 0.75); buzz(90); }
  }
}
