// Three small sounds: a fish lands in a tin, a lid shuts, a tin bumps another. No music.
let ctx = null; const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };
export function wake() { try { ctx ??= new AudioContext(); if (ctx.state !== 'running') ctx.resume(); } catch { /* no sound here, the game is fine without */ } }
export const quiet = on => { try { on ? ctx?.suspend() : ctx?.resume(); } catch { /* fine */ } };
function tone(type, from, to, time, loud, after = 0) {
  if (!ctx || ctx.state !== 'running') return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + after;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + time); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + time + 0.02);
}
const STEPS = [0, 2, 4, 7, 9];                                 // each fish in a row lands a step higher, so a long run plays a little tune
const note = n => { n = n < 15 ? n : 10 + (n - 10) % 5; return 494 * 2 ** (Math.floor(n / 5) + STEPS[n % 5] / 12); };
export function play(sounds) {
  for (const s of sounds) {
    if (s.k === 'plop') { const f = note(s.chain); tone('triangle', f * 0.62, f, 0.11, 0.3 * (494 / f) ** 0.7); tone('sine', f * 2, f * 2.02, 0.05, 0.07); buzz(7); }
    if (s.k === 'shut') { tone('triangle', 2350, 1500, 0.07, 0.16); tone('square', 3300, 2900, 0.03, 0.03); buzz([16, 18, 24]); }
    if (s.k === 'bonk') { tone('square', 415, 392, 0.13, 0.07); tone('square', 523, 494, 0.13, 0.06); buzz(28); }
  }
}
