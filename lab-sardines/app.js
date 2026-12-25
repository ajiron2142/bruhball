// The page: which lot you are on, your taps, and starting over. Nothing else.
import { newGame, read, tap } from './rules.js';
import { LEVELS } from './levels.js';
import { act, draw, fit, makeStage, pick, step } from './stage.js';
import { play, quiet, wake } from './sound.js';

const $ = id => document.getElementById(id), cv = $('lot'), c = cv.getContext('2d'), KEY = 'sardines-1';
let S, St, mode = 'title', level = 0, reached = 0, last = 0;
try { reached = Math.max(0, Math.min(LEVELS.length, Math.floor(+localStorage.getItem(KEY)) || 0)); } catch { /* nothing kept here */ }
const picture = (w, h) => { const p = document.createElement('canvas'); p.width = Math.max(1, w); p.height = Math.max(1, h); return p; };
function size() {
  const dpr = Math.min(2.5, devicePixelRatio || 1), w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), css = getComputedStyle($('edges')), side = k => parseFloat(css[k]) || 0;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); fit(St, w, h, dpr, { t: side('paddingTop'), r: side('paddingRight'), b: side('paddingBottom'), l: side('paddingLeft') });
}
function place() {                                             // the ending goes over the lot, so the doors and the line stay in view
  const { G } = St, over = mode === 'over', w = Math.min(350, innerWidth * 0.92) / 2 + 6; Object.assign($('card').style, over ? { left: Math.min(innerWidth - w, G.lotX + St.L.cols * G.u / 2) + 'px', top: Math.min(innerHeight - 90, G.lotY + St.L.rows * G.u / 2) + 'px' } : { left: '', top: '' });
}
function show(m) { mode = m; document.body.className = m; place(); $('level').textContent = 'Lot ' + (level + 1); }
function start(n, m = 'play') { level = n; const L = read(LEVELS[n]); S = newGame(L); St = makeStage(L, picture); size(); show(m); }
function lots() { [...$('lots').children].forEach((b, i) => { b.disabled = i > reached; b.className = i < reached ? 'done' : ''; }); }
function end() {
  if (St.end === 'win') { reached = Math.max(reached, level + 1); try { localStorage.setItem(KEY, reached); } catch { /* fine */ } }
  const all = St.end === 'win' && level === LEVELS.length - 1; $('big').textContent = all ? 'Every last one' : St.end === 'win' ? 'All canned' : 'Jammed'; $('say').textContent = all ? 'That was the hardest lot. Tap to start again.' : St.end === 'win' ? 'Tap for the next lot.' : 'No free door, no tin for the next fish. Tap to retry.'; lots(); show('over');
}
export function tick(dt) { step(St, dt); draw(c, St, S); if (St.sounds.length) { play(St.sounds); St.sounds.length = 0; } if (St.end && mode === 'play' && St.cheer > 0.25) end(); }
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden) tick(dt); }

addEventListener('pointerdown', e => {
  wake(); if (e.target?.closest?.('a,button')) return; e.preventDefault();
  if (mode === 'title') return show('play'); if (mode === 'over') { if (St.cheer > 0.5) start(St.end === 'win' ? (level + 1) % LEVELS.length : level); return; }
  const i = pick(St, S, e.clientX, e.clientY); if (i >= 0) act(St, tap(S, i));
});
addEventListener('pointerup', wake);                           // a phone only allows sound once a finger lifts
$('again').addEventListener('click', () => start(level));
LEVELS.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; b.addEventListener('click', () => start(i)); $('lots').append(b); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('touchmove', e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (e.key === 'r' && mode !== 'title') start(level); });
addEventListener('resize', () => { size(); place(); }); document.addEventListener('visibilitychange', () => quiet(document.hidden));
export const peek = () => ({ S, St, mode, level, reached });
lots(); start(Math.min(reached, LEVELS.length - 1), 'title'); requestAnimationFrame(frame);
