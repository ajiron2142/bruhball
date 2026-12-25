// The game plays itself up top, so every chew is heard the way it would be in a run.
import { newGame, step } from './rules.js';
import { makeView, follow, addBits, draw } from './art.js';
import { player } from './players.js';
import { RATE as MUSIC, getRadio } from './music.js';
import { CHEWS, RATE, cook, landing } from './chews.js';
import { play, wire } from './effects.js';

const $ = id => document.getElementById(id), cv = $('city'), c = cv.getContext('2d'); let ctx = null, main = null, on = null, extra = 'thud', S, V, bot, runs = 0, last = 0, over = 0, lastChew = 0, turn = 0, tune = null, song = null, songOn = true;
const picture = (w, h) => { const p = document.createElement('canvas'); p.width = Math.max(1, w); p.height = Math.max(1, h); return p; };
const cooked = {}, thud = landing(), kept = new Map(); for (const k of CHEWS) if (k.make) cooked[k.id] = cook(k);
getRadio().then(d => { tune = d; radio(); });

function wake() { if (!ctx) { ctx = new AudioContext(); main = ctx.createGain(); main.gain.setValueAtTime(1, ctx.currentTime); main.connect(ctx.destination); wire(ctx, main); } if (ctx.state !== 'running') ctx.resume(); }
function sound(d) { if (ctx?.state !== 'running') return; let b = kept.get(d); if (!b) { b = ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); kept.set(d, b); } const n = ctx.createBufferSource(); n.buffer = b; n.connect(main); n.start(ctx.currentTime); }
function radio() {                                                 // the music plays while something is picked and its box is ticked
  const want = on && songOn && tune && ctx;
  if (want && !song) { const b = ctx.createBuffer(1, tune.length, MUSIC), t = ctx.currentTime, n = ctx.createBufferSource(), g = ctx.createGain(); b.copyToChannel(tune, 0); n.buffer = b; n.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.6); n.connect(g); g.connect(main); n.start(t); song = { n, g }; }
  if (!want && song) { const t = ctx.currentTime; song.g.gain.cancelScheduledValues(t); song.g.gain.setTargetAtTime(0, t, 0.06); song.n.stop(t + 0.5); song = null; }
}
function chew(k, final) {
  if (!k.make) { play([{ k: 'crunch' }]); return; } const x = cooked[k.id], now = performance.now() / 1000; if (!final && now - lastChew < k.gap) return; lastChew = now; sound(final ? x.last : x.chews[turn++ % 3]);
}
function hear(events) {
  for (const e of events) {
    if (e.k === 'crunch') chew(on, false); if (e.k === 'snap') chew(on, true);
    if (extra === 'thud' && e.k === 'land') sound(thud); if (extra === 'all' && e.k !== 'crunch') play([e]);
  }
}
function tap(k) {                                                  // a taste right away, then the rat takes over
  wake(); if (on === k) on = null; else { on = k; lastChew = 0; const slow = k.gap > 0.1, bite = (final, ms) => setTimeout(() => { if (on === k) chew(k, final); }, ms + 90); for (let i = 0; i < 3; i++) bite(false, i * (slow ? 170 : 95)); bite(true, slow ? 520 : 300); }
  radio(); show();
}
const rows = CHEWS.map((k, i) => { const b = $('list').appendChild(document.createElement('button')); b.type = 'button'; b.id = 'play-' + k.id; b.innerHTML = `<b class="n">${i + 1}</b><span><strong></strong><small></small></span><i></i>`; b.querySelector('strong').textContent = k.name; b.querySelector('small').textContent = k.mood; b.addEventListener('click', () => tap(k)); return b; });
function show() { rows.forEach((r, i) => { const mine = on === CHEWS[i]; r.setAttribute('aria-pressed', mine); r.querySelector('i').textContent = mine ? 'Stop' : 'Play'; }); }
for (const r of document.querySelectorAll('input[name=extra]')) r.addEventListener('change', () => { if (r.checked) extra = r.value; });
$('song').addEventListener('change', e => { songOn = e.target.checked; radio(); });
show();

function size() { const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr)); V = makeView(cv.width, cv.height, dpr, picture); V.floor = Math.round(cv.height * 0.93); V.ground = V.floor; V.high = V.floor / V.k; }
function fresh() { S = newGame(4 + runs * 31); bot = player(runs % 2 ? 'regular' : 'skilled', ++runs); size(); over = 0; }
export function tick(dt) {
  step(S, dt, bot(S)); if (S.over && (over += dt) > 1.4) fresh();
  for (const e of S.events) { if (e.k === 'go' || e.k === 'gone') S.wires[S.rope.pole - 1].left = { len: S.rope.len, a: S.rope.a, t: S.t }; }
  addBits(V, S); if (on && ctx?.state === 'running') hear(S.events); S.events.length = 0;                       // quiet until something is picked
  follow(V, S, dt); draw(c, S, V);
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden) tick(dt); }
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
export const peek = () => ({ on, ctx, main, S, extra, song });
fresh(); requestAnimationFrame(frame);
