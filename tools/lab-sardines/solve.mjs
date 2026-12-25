// Can it still be won from here, and how do different people play it?
import { copy, free, tap } from '../../lab-sardines/rules.js';
export function solver() {                                     // looks at everything that could follow, and remembers it
  const seen = new Map(), key = S => S.out.map(Number).join('') + S.doors.filter(Boolean).sort((a, b) => a.n - b.n).map(d => d.c + d.left).join('');
  return function win(S) {                                     // the taps that win from here, or null
    if (S.over) return S.over === 'win' ? [] : null; const k = key(S); if (seen.has(k)) return seen.get(k); let way = null;
    for (const i of free(S)) { const N = copy(S); tap(N, i); const w = win(N); if (w) { way = [i, ...w]; break; } } seen.set(k, way); return way;
  };
}
export const rng = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const pick = (a, r) => a[Math.floor(r() * a.length)];
const need = (S, c, from) => { for (let n = from; n < S.L.line.length; n++) if (S.L.line[n] === c) return n - from; return 999; };
export const PLAYERS = {
  masher: (S, r) => pick(free(S), r),                          // any tin that can move
  beginner(S, r) { const f = free(S), c = S.L.line[S.at], m = f.filter(i => S.L.tins[i].c === c); return pick(m.length ? m : f, r); },       // only looks at the first fish
  regular: (S, r) => think(S, r, 2, 0.12), careful: (S, r) => think(S, r, 4, 0),
};
function worth(S) {                                            // how good it looks: fish gone, doors open, and nobody parked for fish far back
  if (S.over === 'win') return 1e6; if (S.over === 'jam') return -1e6; let v = S.at; for (const d of S.doors) if (d) v -= 3 + Math.min(20, need(S, d.c, S.at)) * 0.25; return v;
}
function think(S, r, deep, slip) {                             // tries a few taps ahead in the head, sometimes slips
  const f = free(S); if (r() < slip) return pick(f, r);
  const look = (S, n) => { if (S.over || !n) return worth(S); let best = -1e9; for (const i of free(S)) { const N = copy(S); tap(N, i); best = Math.max(best, look(N, n - 1)); } return best; };
  let best = -1e9, out = f[0]; for (const i of f) { const N = copy(S); tap(N, i); const v = look(N, deep - 1) + r() * 0.5; if (v > best) { best = v; out = i; } } return out;
}
export function playOut(S, who, r) { while (!S.over) tap(S, PLAYERS[who](S, r)); return S.over === 'win'; }
