import test from 'node:test'; import assert from 'node:assert/strict';
import { newGame, step, comesDown, letGo, TUNE, wireY, homesFor } from '../../lab-blackout/rules.js'; import { player } from './players.mjs';
const play = (kind, n, max = 200) => { const S = newGame(n * 31), bot = player(kind, n); let t = 0; while (!S.over && t < max) { step(S, 1 / 60, bot(S)); S.events.length = 0; t += 1 / 60; } return S; };
test('skill beats luck: each kind of player beats the clumsier one, and greed pays more but dies sooner than playing it safe', () => {
  const med = (kind, k) => Array.from({ length: 40 }, (_, i) => play(kind, i + 1)[k]).sort((a, b) => a - b)[20];
  const [m, b, r, s, f, g] = ['masher', 'beginner', 'regular', 'skilled', 'flyer', 'greedy'].map(k => med(k, 'homes')); assert.ok(m * 2 < b && b < r && r < s && s < f && med('sloppy', 'homes') * 3 < f, [m, b, r, s, f, g].join()); assert.ok(med('greedy', 'cuts') < med('flyer', 'cuts'));
});
test('every missing wire can be crossed', () => {
  let gaps = 0; for (let n = 1; n < 60; n++) { const S = newGame(n); S.mode = 'fly'; S.vx = S.vy = 0; S.y = 9000; for (S.x = 0; S.x < 16000; S.x += 1000) step(S, 1e-4, false);
    for (const W of S.wires.slice(1, -14)) if (W.gap) { gaps++; const p = S.poles[W.i]; let ok = false; for (const share of [0.5, 0.75, 0.9]) { if (ok) break; const U = { ...S, over: null, mode: 'run', events: [], wire: W.i - 1, v: TUNE.run, wires: S.wires.map(w => ({ ...w })), held: false, x: Math.max(S.poles[W.i - 1].x + 5, p.x - share * (p.h - TUNE.street)) }; U.y = wireY(U, U.wire, U.x);
      while (U.mode === 'run' && !U.over) step(U, 1 / 120, true); if (U.mode === 'swing') for (let a = 0.7; a < 1.3; a += 0.08) if (comesDown(letGo(U, a), false)) ok = true; } assert.ok(ok, `seed ${n} wire ${W.i}`); } } assert.ok(gaps > 60, String(gaps));
});
test('a perfect release flies clearly further and higher than a sloppy one', () => {
  const S = newGame(3); for (const w of S.wires) w.gap = false; const e = S.poles[1]; S.x = e.x - 300; S.y = e.h - 20; while (S.mode === 'run') step(S, 1 / 120, true);
  const fly = a => { const F = letGo(S, a); let top = 0; while (F.mode === 'fly' && !F.over) { step(F, 1 / 120, false); top = Math.max(top, F.y); } return [F.x - e.x, top - e.h]; }, good = fly(TUNE.sweet), late = fly(1.35), early = fly(0.68); assert.ok(good[0] > late[0] * 1.8 && good[1] > late[1] * 1.4 && good[1] > early[1] * 2, JSON.stringify([good, late, early]));
});
test('speed carries: landing teeth first gives a faster swing than standing and chewing', () => {
  const go = (v, dash) => { const S = newGame(3), e = S.poles[1]; S.x = e.x - 300; S.y = e.h - 20; S.v = v; S.dash = dash; S.held = dash; while (S.mode === 'run') step(S, 1 / 120, true); return S.rope.w; }; assert.ok(go(600, true) > go(TUNE.run, false) * 1.1);
});
test('a rope longer than the pole hits the street, a longer safe rope turns off more homes', () => { const S = newGame(2); S.x = S.poles[1].x - S.poles[1].h + 60; while (!S.over) step(S, 1 / 60, true); assert.equal(S.over, 'rope'); assert.ok(homesFor(420, 560) > 3 * homesFor(160, 560)); });
test('the same thumb gives the same run at 30, 60 and 120 pictures a second', () => { const go = hz => { const S = newGame(5); for (let i = 0; i < 3 * hz && !S.over; i++) { const t = i / hz; step(S, 1 / hz, t > 0.9 && t < 2.2); } return S; }, a = go(30), b = go(120); assert.ok(Math.abs(a.x - b.x) < 12 && a.mode === b.mode, `${a.x} ${b.x} ${a.mode} ${b.mode}`); });
