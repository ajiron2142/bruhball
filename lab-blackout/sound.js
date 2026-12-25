// Two things to hear: his chewing, and the radio. Everything else he does, you feel as a phone buzz.
import { getRadio, RATE } from './music.js';
let ctx = null, tune = null, song = null;
const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };
const tape = getRadio(); tape.then(d => { tune = d; music(); });    // gets ready while the title shows
export function wake() { try { ctx ??= new AudioContext(); if (ctx.state !== 'running') ctx.resume(); music(); } catch { /* no sound here, the game is fine without */ } }
function music() {                                                 // starts once, fades in, and plays on through every run
  if (!ctx || !tune || song) return;
  try { const b = ctx.createBuffer(1, tune.length, RATE), n = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; b.copyToChannel(tune, 0); n.buffer = b; n.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.5); n.connect(g); g.connect(ctx.destination); n.start(t); song = n; } catch { /* the next press tries again */ }
}
export const quiet = on => { try { on ? ctx?.suspend() : ctx?.resume(); } catch { /* fine */ } };
function tone(type, from, to, time, loud) {
  if (!ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + time);
}
const chew = () => { tone('square', 900 + Math.random() * 700, 160, 0.04, 0.05); tone('sawtooth', 260, 90, 0.05, 0.05); };
export function play(events) {
  for (const e of events) {
    if (e.k === 'crunch') { chew(); buzz(8); }
    if (e.k === 'snap') { chew(); buzz(18 + 40 * Math.min(1, e.share)); }                  // the bite that gets through
    if (e.k === 'skim') buzz([12, 20, 30]);
    if (e.k === 'go' && e.good > 0.55) buzz([10, 25, 16]);
    if (e.k === 'land') buzz(6 + 16 * e.hard);
    if (e.k === 'gone') buzz(30);
    if (e.k === 'zap') buzz([40, 20, 40, 20, 40, 20, 120]);
    if (e.k === 'splat') buzz(90);
  }
}
