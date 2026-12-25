// Every lot can be won, nothing is hidden, and thinking beats tapping. node --test tools/lab-sardines/*.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { LEVELS } from '../../lab-sardines/levels.js'; import { ahead, copy, free, newGame, read, SEATS, tap } from '../../lab-sardines/rules.js'; import { playOut, rng, solver } from './solve.mjs';
const fresh = L => newGame(read(L));
test('the lots are well made', () => LEVELS.forEach((L, n) => {
  const { tins, line, cols, rows } = read(L), taken = new Set(), seats = {}, fish = {}; for (const t of tins) { assert.ok(SEATS[t.len] && t.way >= 0, 'lot ' + (n + 1)); seats[t.c] = (seats[t.c] ?? 0) + t.seats; for (let x = t.x; x < t.x + t.w; x++) for (let y = t.y; y < t.y + t.h; y++) { assert.ok(x < cols && y < rows && !taken.has(x + ',' + y), `lot ${n + 1}: two tins at ${x},${y}`); taken.add(x + ',' + y); } }
  for (const c of line) fish[c] = (fish[c] ?? 0) + 1; assert.deepEqual(fish, { ...fish, ...seats }, `lot ${n + 1}: a seat for every fish`); assert.equal(Object.keys(fish).length, Object.keys(seats).length);
}));
test('every lot can be won', () => LEVELS.forEach((L, n) => { const S = fresh(L), way = solver()(S); assert.ok(way, 'lot ' + (n + 1)); for (const i of way) { assert.ok(!S.over); tap(S, i); } assert.equal(S.over, 'win'); }));
test('a tin only leaves when its way is clear, and a bump costs nothing', () => LEVELS.forEach(L => { const S = fresh(L), before = JSON.stringify(S); S.L.tins.forEach((_, i) => { const a = ahead(S, i); if (a.hit < 0) return; assert.deepEqual(tap(S, i), [{ k: 'bonk', i, by: a.hit, gap: a.gap }]); }); assert.equal(JSON.stringify(S), before); }));
test('there is always a tin that can move, so only full doors end a game', () => { const r = rng(5); for (const L of LEVELS) for (let n = 0; n < 40; n++) { const S = fresh(L); while (!S.over) { const f = free(S); assert.ok(f.length); tap(S, f[Math.floor(r() * f.length)]); } assert.ok(S.over === 'win' ? S.out.every(Boolean) : S.doors.every(Boolean) && !S.doors.some(d => d.c === S.L.line[S.at])); } });
test('it gets harder, and thinking wins', () => {
  const rate = (L, who, n) => { let w = 0; for (let i = 1; i <= n; i++) w += playOut(fresh(L), who, rng(i * 7717)); return Math.round(100 * w / n); };
  const T = LEVELS.map((L, i) => ({ lot: i + 1, masher: rate(L, 'masher', 200), beginner: rate(L, 'beginner', 200), regular: rate(L, 'regular', 60), careful: rate(L, 'careful', 10) })); console.table(T);
  assert.ok(T[0].masher > 90 && T[1].beginner > 90, 'a gentle start'); for (const t of T) { assert.ok(t.careful >= 80, 'lot ' + t.lot); assert.ok(t.careful + 1 >= t.regular && t.regular + 6 >= t.beginner && t.beginner + 6 >= t.masher, 'lot ' + t.lot); } assert.ok(T.slice(5).every(t => t.masher <= 6 && t.beginner <= 40)); assert.ok(T[9].regular < T[4].regular);
});
test('a lost position shows up soon', () => {             // once it can't be won any more, how many more tins fit before the jam?
  const r = rng(9), late = []; for (const L of LEVELS.slice(3)) for (let n = 0; n < 25; n++) { const S = fresh(L), win = solver(); let lost = 0; while (!S.over) { const f = free(S); tap(S, f[Math.floor(r() * f.length)]); if (S.over !== 'win' && (S.over || !win(copy(S)))) lost++; } if (S.over === 'jam') late.push(lost); } late.sort((a, b) => a - b); console.log('taps from the mistake to the jam: middle', late[late.length >> 1], 'worst', late.at(-1)); assert.ok(late[late.length >> 1] <= 4);
});
