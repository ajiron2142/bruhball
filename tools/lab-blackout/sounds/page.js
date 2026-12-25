// The game plays itself up top, so every background is heard the way it would be in a run.
import { newGame, step } from './rules.js';
import { makeView, follow, addBits, draw } from './art.js';
import { player } from './players.js';
import { BEDS, RATE, render } from './beds.js';
import { blow, play, ratSounds, wire } from './sound.js';

const $ = id => document.getElementById(id), cv = $('city'), c = cv.getContext('2d'), loops = {}, want = { rat: true, wind: true }; let ctx = null, main = null, on = null, S, V, bot, runs = 0, last = 0, over = 0;
const picture = (w, h) => { const p = document.createElement('canvas'); p.width = Math.max(1, w); p.height = Math.max(1, h); return p; };

let worker = null; const waiting = {};
try { worker = new Worker('worker.js', { type: 'module' }); worker.onmessage = e => { loops[e.data.id] = e.data.d; waiting[e.data.id]?.(); }; worker.onerror = () => { worker = null; for (const b of BEDS) if (b.make && waiting[b.id]) { loops[b.id] ??= render(b); waiting[b.id](); } }; } catch { worker = null; }
const ready = {}; function get(bed) { return ready[bed.id] ??= new Promise(done => { waiting[bed.id] = done; if (worker) worker.postMessage(bed.id); else setTimeout(() => { loops[bed.id] ??= render(bed); done(); }, 30); }); }
for (const b of BEDS) if (b.make) get(b);

function wake() {
  if (!ctx) { ctx = new AudioContext(); main = ctx.createGain(); main.gain.setValueAtTime(1, ctx.currentTime); main.connect(ctx.destination); wire(ctx, main); ratSounds(want.rat); }
  if (ctx.state !== 'running') ctx.resume();
}
function hush() { if (on?.gain) { const t = ctx.currentTime, { gain, src } = on; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, 0.06); src.stop(t + 0.5); } on = null; show(); }
async function tap(bed) {
  wake(); const same = on?.bed === bed; hush(); if (same) return; const mine = on = { bed, busy: !!bed.make && !loops[bed.id] }; show(); if (!bed.make) return;
  await get(bed); if (on !== mine) return;
  const d = loops[bed.id], b = ctx.createBuffer(1, d.length, RATE), t = ctx.currentTime; b.copyToChannel(d, 0); mine.src = ctx.createBufferSource(); mine.src.buffer = b; mine.src.loop = true; mine.gain = ctx.createGain();
  mine.gain.gain.setValueAtTime(0, t); mine.gain.gain.linearRampToValueAtTime(1, t + 0.4); mine.src.connect(mine.gain); mine.gain.connect(main); mine.src.start(t); mine.busy = false; show();
}
const rows = BEDS.map((bed, i) => { const b = $('list').appendChild(document.createElement('button')); b.type = 'button'; b.id = 'play-' + bed.id; b.innerHTML = `<b class="n">${i + 1}</b><span><strong></strong><small></small></span><i></i>`; b.querySelector('strong').textContent = bed.name; b.querySelector('small').textContent = bed.mood; b.addEventListener('click', () => tap(bed)); return b; });
function show() { rows.forEach((r, i) => { const mine = on?.bed === BEDS[i]; r.setAttribute('aria-pressed', mine); r.querySelector('i').textContent = !mine ? 'Play' : on.busy ? 'Wait' : 'Stop'; }); }
for (const k of ['rat', 'wind']) $(k).addEventListener('change', e => { want[k] = e.target.checked; if (ctx) ratSounds(want.rat); });
show();

function size() { const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr)); V = makeView(cv.width, cv.height, dpr, picture); V.floor = Math.round(cv.height * 0.93); V.ground = V.floor; V.high = V.floor / V.k; }
function fresh() { S = newGame(4 + runs * 31); bot = player(runs % 2 ? 'greedy' : 'flyer', ++runs); size(); over = 0; }
export function tick(dt) {
  step(S, dt, bot(S)); if (S.over && (over += dt) > 1.4) fresh();
  for (const e of S.events) { e.homesNow = S.homes; if (e.k === 'go' || e.k === 'gone') S.wires[S.rope.pole - 1].left = { len: S.rope.len, a: S.rope.a, t: S.t }; }
  addBits(V, S); if (on && ctx?.state === 'running') play(S.events); S.events.length = 0;                       // quiet until something is picked
  if (ctx) blow(!on || !want.wind || S.over ? 0 : S.mode === 'run' ? S.v * 0.4 : Math.hypot(S.vx, S.vy));
  follow(V, S, dt); draw(c, S, V);
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden) tick(dt); }
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
export const peek = () => ({ on, ctx, main, loops, S });
fresh(); requestAnimationFrame(frame);
