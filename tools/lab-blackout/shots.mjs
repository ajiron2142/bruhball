// Saves pictures without a browser. Needs @napi-rs/canvas: CANVAS_FROM=/some/node_modules/ node tools/lab-blackout/shots.mjs outdir [kind] [seed] [--wide]
import { mkdirSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { join } from 'node:path';
import { newGame, step } from '../../lab-blackout/rules.js'; import * as art from '../../lab-blackout/art.js'; import { player } from './players.mjs';
const { createCanvas } = createRequire(process.env.CANVAS_FROM ?? import.meta.url)('@napi-rs/canvas');
const [out = 'shots', kind = 'greedy', seed = '3'] = process.argv.slice(2).filter(a => !a.startsWith('--')); mkdirSync(out, { recursive: true });
const [w, h] = process.argv.includes('--wide') ? [1688, 780] : [780, 1688], cv = createCanvas(w, h), c = cv.getContext('2d'), S = newGame(+seed), V = art.makeView(w, h, 2, createCanvas), bot = player(kind, +seed);
const save = n => writeFileSync(join(out, n + '.png'), cv.toBuffer('image/png')); let due = [], n = {}, ms = 0, fr = 0; const WHEN = { crunch: 0, snap: 0.1, whoosh: 0, skim: 0.03, go: 0.3, land: 0.06, dive: 0.12, zap: 0.1, splat: 0.7 };
S.idle = true; art.follow(V, S, 0.01); art.draw(c, S, V); save('0-title'); S.idle = false;
for (let real = 0, over = 0; real < 200 && over < 1; real += 1 / 60) {
  step(S, 1 / 60, bot(S)); for (const e of S.events) { if (e.k === 'go' || e.k === 'gone') S.wires[S.rope.pole - 1].left = { len: S.rope.len, a: S.rope.a, t: S.t }; if (e.k in WHEN && (n[e.k] = (n[e.k] ?? 0) + 1) <= 3) due.push([real + WHEN[e.k], e.k + n[e.k]]); }
  if (S.mode === 'fly' && S.air > 0.9 && S.vy < -60 && !S.diving && (n.glide ?? 0) < 3) { n.glide = (n.glide ?? 0) + 1; due.push([real, 'glide' + n.glide]); }
  art.addBits(V, S); S.events.length = 0; art.follow(V, S, 1 / 60); const t = performance.now(); art.draw(c, S, V); ms += performance.now() - t; fr++; due = due.filter(([at, name]) => { if (real < at) return true; save(name); return false; }); if (S.over) over += 1 / 60;
}
save('9-end'); console.log(S.over, 'homes', S.homes, 'cuts', S.cuts, (ms / fr).toFixed(2), 'ms a picture');
