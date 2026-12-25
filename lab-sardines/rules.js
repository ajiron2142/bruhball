// The whole game with no pictures: a lot of tins, four doors, one line of fish. Same taps, same result, however fast you tap.
export const DOORS = 4, SEATS = { 2: 3, 3: 5 }, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];      // ways: 0 up, 1 right, 2 down, 3 left

export function read({ size: [cols, rows], tins, line }) {                                    // 'r300' = red, 3 cells long... see levels.js
  return { cols, rows, line: [...line], tins: tins.split(' ').map(t => { const way = 'urdl'.indexOf(t[1]), len = +t[2]; return { c: t[0], way, len, x: +t[3], y: +t[4], w: way % 2 ? len : 1, h: way % 2 ? 1 : len, seats: SEATS[len] }; }) };
}
export const newGame = L => ({ L, out: L.tins.map(() => false), doors: Array(DOORS).fill(null), at: 0, over: null, taps: 0 });

export function ahead(S, i) {                                 // how far a tin can roll, and which tin stops it (-1: nothing, it gets out)
  const { L } = S, t = L.tins[i]; let x = t.way === 1 ? t.x + t.w : t.way === 3 ? t.x - 1 : t.x, y = t.way === 2 ? t.y + t.h : t.way === 0 ? t.y - 1 : t.y, gap = 0;
  for (; x >= 0 && y >= 0 && x < L.cols && y < L.rows; x += DX[t.way], y += DY[t.way], gap++) for (let j = 0; j < L.tins.length; j++) { const o = L.tins[j]; if (!S.out[j] && x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h) return { hit: j, gap }; }
  return { hit: -1, gap };
}
export const free = S => S.L.tins.flatMap((_, i) => !S.out[i] && ahead(S, i).hit < 0 ? [i] : []);

// One tap. Returns what happens, in order, for the page to act out.
export function tap(S, i) {
  if (S.over || S.out[i]) return []; const a = ahead(S, i); if (a.hit >= 0) return [{ k: 'bonk', i, by: a.hit, gap: a.gap }];
  const { L } = S, door = S.doors.indexOf(null), did = [{ k: 'drive', i, door }]; S.out[i] = true; S.taps++; S.doors[door] = { i, c: L.tins[i].c, left: L.tins[i].seats, n: S.taps };
  for (;;) {
    const c = L.line[S.at], d = S.doors.filter(d => d && d.c === c).sort((a, b) => a.n - b.n)[0]; if (!d) break;      // two tins of one color: the first one there fills first
    d.left--; did.push({ k: 'board', i: d.i, n: S.at++, seat: L.tins[d.i].seats - d.left - 1 }); if (!d.left) { S.doors[S.doors.indexOf(d)] = null; did.push({ k: 'shut', i: d.i }); }
  }
  if (S.at === L.line.length && S.out.every(Boolean)) did.push({ k: S.over = 'win' }); else if (!S.doors.includes(null)) did.push({ k: S.over = 'jam' });
  return did;
}
export const copy = S => ({ ...S, out: [...S.out], doors: S.doors.map(d => d && { ...d }) });
