// Finds levels: packs a lot, plays it backwards into a line of fish, then keeps the ones where the bots do what the level is meant to do.
//   node gen.mjs '{"cols":6,"rows":6,"short":6,"long":0,"colors":"rby","mix":2,"run":3}' seeds
import { newGame, read, free, tap, copy, DOORS } from '../../lab-sardines/rules.js';
import { solver, rng, playOut } from './solve.mjs';
const O = JSON.parse(process.argv[2]), from = +(process.argv[4] ?? 1), seeds = +process.argv[3];
const pick = (a, r) => a[Math.floor(r() * a.length)], str = t => t.c + 'urdl'[t.way] + t.len + t.x + t.y;
function lot(r) {
  const tins = [], grid = new Set(), mask = O.mask?.split('/'); const lens = [...Array(O.long).fill(3), ...Array(O.short).fill(2)];
  for (const len of lens) {
    const spots = []; for (let way = 0; way < 4; way++) { const w = way % 2 ? len : 1, h = way % 2 ? 1 : len; for (let x = 0; x + w <= O.cols; x++) for (let y = 0; y + h <= O.rows; y++) { let ok = true; for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (grid.has((x + a) + ',' + (y + b)) || mask && mask[y + b][x + a] === '.') ok = false; if (ok) spots.push({ way, len, x, y, w, h }); } }
    let done = false; for (let n = 0; n < 12 && spots.length; n++) { const t = pick(spots, r); tins.push({ ...t, c: 'r' }); if (clears(tins)) { for (let a = 0; a < t.w; a++) for (let b = 0; b < t.h; b++) grid.add((t.x + a) + ',' + (t.y + b)); done = true; break; } tins.pop(); }
    if (!done) return null;
  }
  return tins;
}
const lev = (tins, line) => ({ size: [O.cols, O.rows], tins: tins.map(str).join(' '), line });
function clears(tins) { const S = newGame(read(lev(tins, 'z'))); for (;;) { const f = free(S); if (!f.length) return S.out.every(Boolean); for (const i of f) S.out[i] = true; } }
function paint(tins, r) {                                      // colors, then a line of fish that one real way of playing uses up
  const cs = [...O.colors]; const bag = tins.map((_, i) => cs[i % cs.length]).sort(() => r() - 0.5); tins.forEach((t, i) => t.c = bag[i]);
  const S = newGame(read(lev(tins, 'z'))), seats = S.L.tins.map(t => t.seats); let line = '', open = [], turn = 0;
  while (S.out.some(o => !o) || open.length) {
    const f = free(S), most = Math.min(DOORS - 1, O.mix);
    if (f.length && open.length < most + (r() < (O.peak ?? 0) ? 1 : 0) && open.length < DOORS) { const i = pick(f, r); S.out[i] = true; open.push({ i, c: tins[i].c, left: seats[i] }); if (open.length < most && r() < 0.8) continue; if (open.length === DOORS) { /* full house: the next fish must finish one off */ const d = open.reduce((a, b) => b.left < a.left ? b : a), e = open.find(o => o.c === d.c); while (e.left) { e.left--; line += e.c; } open = open.filter(o => o.left); continue; } }
    const d = pick(open, r), e = open.find(o => o.c === d.c); for (let n = Math.min(e.left, 1 + Math.floor(r() * O.run)); n > 0; n--) { e.left--; line += e.c; } open = open.filter(o => o.left); if (++turn > 999) return null;
  }
  return line;
}
const found = [];
for (let s = from; s < from + seeds; s++) {
  const r = rng(s * 7919 + 13); for (let i = 0; i < 5; i++) r(); let tins = null; for (let n = 0; n < 60 && !tins; n++) tins = lot(r); if (!tins) continue;
  const line = paint(tins, r); if (!line) continue; const L = lev(tins, line), G = () => newGame(read(L)), way = solver()(G()); if (!way) continue;
  const rate = (who, n) => { let w = 0; for (let i = 1; i <= n; i++) w += playOut(G(), who, rng(i * 104729 + s)); return w / n; };
  const m = rate('masher', 60); if (m < O.masher[0] || m > O.masher[1]) continue; const b = rate('beginner', 60); if (b < O.beginner[0] || b > O.beginner[1]) continue;
  const g = rate('regular', 40); if (g < O.regular[0] || g > O.regular[1]) continue; const c = rate('careful', 6); if (c < O.careful) continue;
  let runs = 1; for (let i = 1; i < line.length; i++) runs += line[i] !== line[i - 1];
  found.push({ s, m, b, g, c, start: free(G()).length, runs, L });
}
found.sort((a, b) => (b.g - b.b) - (a.g - a.b)); for (const f of found.slice(0, 6)) console.log(JSON.stringify(f)); console.error(found.length, 'found');
