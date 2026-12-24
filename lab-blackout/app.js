// The page: one thumb, the clock, the score. Nothing else.
import { newGame, step } from './rules.js';
import { makeView, follow, addBits, draw } from './art.js';
import { blow, play, quiet, wake } from './sound.js';

const $ = id => document.getElementById(id), cv = $('city'), c = cv.getContext('2d'), KEY = 'blackout-rat-2';
const SAY = { zap: 'Bite before the pole.', rope: 'Too much rope.', short: 'No wire down here.', back: 'Hung on too long.', gone: 'He chewed right through it.' };
let S, V, down = false, mode = 'title', best = 0, last = 0, shown = -1, was = 0, pop = 0;
try { best = +localStorage.getItem(KEY) || 0; } catch { /* nothing kept here */ }
const picture = (w, h) => { const p = document.createElement('canvas'); p.width = Math.max(1, w); p.height = Math.max(1, h); return p; };

function size() {
  const dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr)), dark = V?.dark ?? 0;
  cv.width = w; cv.height = h; V = makeView(w, h, dpr, picture); V.dark = dark;
}
function start(playing) {
  if (!playing || !S.idle) { S = newGame(Math.floor(Math.random() * 1e9)); const { t } = V; size(); V.dark = 0; V.t = t; } S.idle = !playing; mode = playing ? 'play' : 'title'; shown = -1; was = pop = 0;
  document.body.className = mode; $('say').textContent = playing ? '' : 'Hold to bite or dive. Let go to fly.'; $('best').textContent = best ? 'Best ' + best : ''; $('score').textContent = playing ? '0' : '';
}
function press() { wake(); if (mode === 'title') { start(true); down = false; } else if (mode === 'over' && S.t - S.overAt > 0.45) { start(true); down = false; } else down = true; }
function release() { down = false; }
function end() {
  mode = 'over'; document.body.className = 'over'; const record = S.homes > best; if (record) { best = S.homes; try { localStorage.setItem(KEY, best); } catch { /* fine */ } }
  $('say').textContent = SAY[S.over]; $('best').textContent = record ? 'New best' : 'Best ' + best;
}
export function tick(dt) {
  if (mode === 'title') S.t += dt; else step(S, dt, down);
  if (S.events.length) { for (const e of S.events) { e.homesNow = S.homes; if (e.k === 'go' || e.k === 'gone') S.wires[S.rope.pole - 1].left = { len: S.rope.len, a: S.rope.a, t: S.t }; } addBits(V, S); play(S.events); S.events.length = 0; }
  if (S.over && mode === 'play') end();
  blow(S.over || mode === 'title' ? 0 : S.mode === 'run' ? S.v * 0.4 : Math.hypot(S.vx, S.vy)); follow(V, S, dt); draw(c, S, V);
  if (mode !== 'title') { was = was < S.homes ? Math.min(S.homes, was + Math.max(1, Math.ceil((S.homes - was) * 0.16))) : S.homes; if (was !== shown) $('score').textContent = String(shown = was); if (S.homes - pop >= 150) $('score').animate?.([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); pop = S.homes; }
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden) tick(dt); }

addEventListener('pointerdown', e => { if (e.target?.closest?.('a')) return; e.preventDefault(); press(); });          // the way back to the menu is a link, the rest of the screen is the button
for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, release);
addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'ArrowDown') { e.preventDefault(); if (!e.repeat) press(); } });
addEventListener('keyup', release); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('touchmove', e => e.preventDefault(), { passive: false });
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { down = false; quiet(document.hidden); });
export const peek = () => ({ S, V, mode, best, down });
size(); start(false); requestAnimationFrame(frame);
