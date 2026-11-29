// Refines ball feels round after round until the score stops rising. Plain node, nothing to install.
//
//   node tools/feel-refine.js <start.json> <out-dir> [rounds] [step]
//   start.json can also be a parents.json from an earlier run, to keep refining with a smaller step
//
// start.json is {"NAME": {settings}} (the feels to start from). Each round: every parent gets mutated children
// (a few settings nudged, sometimes a new setting tried), all scored by tools/feel-sim.js on 4 bot games; the best
// few are scored again on 6 longer games plus the gym greybox table, and the best of those by the combined score
// become next round's parents. Each line stops after two rounds without a real gain; the run ends when all have. Writes every scored feel to out-dir.
'use strict';
const { fork } = require('child_process'), fs = require('fs'), path = require('path');
const [start, outDir, maxRounds = '14', stepArg = '.12'] = process.argv.slice(2);
const STEP = +stepArg; // how far a nudge goes, as a share of each setting's range (smaller = finer tuning)
fs.mkdirSync(outDir, { recursive: true });
const BOUNDS = { grav: [.9, 1.2], drag: [0, .09], qdrag: [0, .25], maxv: [1400, 2100], up: [30, 60], down: [16, 34], ramp: [0, 3000],
  fe: [.15, .35], ce: [0, .24], ffr: [.0005, .006], fmu: [0, .6], power: [.85, 1.25], shot: [0, 450], wallE: [.85, 1.08], wallFr: [.0005, .003],
  spin: [0, .5], tip: [-.4, .6], slingK: [.8, 1.25], popK: [.8, 1.2] };
const P0 = { grav: 1, drag: .06, qdrag: 0, maxv: 1700, up: 34, down: 22, ramp: 0, fe: .24, ce: .24, ffr: .004, fmu: 0, power: 1, shot: 0, wallE: 1, wallFr: .0015, spin: 0, tip: 0, slingK: 1, popK: 1 };
let rs = 20261129; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.2832 * rnd());
function mutate(c) {
  const n = { ...c };
  for (const [k, [a, b]] of Object.entries(BOUNDS)) {
    if (rnd() > .3) continue;
    const cur = k in n ? n[k] : P0[k];
    n[k] = +Math.min(b, Math.max(a, cur + gauss() * STEP * (b - a))).toPrecision(3);
  }
  for (const k of Object.keys(n)) if (Math.abs(n[k] - P0[k]) < 1e-9) delete n[k]; // same as Bruh: leave it out
  return n;
}
const W = 4, workers = [];
const BRUH_PUNCH = 1509.81;
let jobId = 0; const pending = new Map(), queue = [];
for (let i = 0; i < W; i++) {
  const w = fork(path.join(__dirname, 'feel-sim.js'), ['worker', String(BRUH_PUNCH)]); w.busy = false;
  w.on('message', r => { w.busy = false; pending.get(r.id)(r); pending.delete(r.id); pump(); });
  workers.push(w);
}
function pump() { for (const w of workers) if (!w.busy && queue.length) { const j = queue.shift(); w.busy = true; w.send(j); } }
const score = (c, mode) => new Promise(res => { const id = ++jobId; pending.set(id, res); queue.push({ id, c, mode }); pump(); });
const log = (f, r) => fs.appendFileSync(path.join(outDir, f), JSON.stringify(r) + '\n');

(async () => {
  let seeds = JSON.parse(fs.readFileSync(start, 'utf8'));
  if (Array.isArray(seeds)) seeds = Object.fromEntries(seeds.map(p => [p.line || p.name, p.c]));
  let parents = await Promise.all(Object.entries(seeds).map(async ([name, c]) => ({ name, ...(await score(c, 'high')) })));
  parents.forEach(p => log('high.jsonl', { round: 0, ...p }));
  // a line is done after two rounds without a real gain; the run ends when every line is done
  const flatBy = {}; parents.forEach(p => { p.line = p.line || p.name; flatBy[p.line] = 0; });
  let flat = 0;
  console.log('round 0', parents.map(p => p.name + ' ' + p.combined.toFixed(1)).join(' | '));
  for (let round = 1; round <= +maxRounds && flat < 2; round++) {
    const kids = [], prevBest = Object.fromEntries(parents.map(p => [p.line, p.combined]));
    for (const p of parents) if (flatBy[p.line] < 2) for (let i = 0; i < 12; i++) kids.push({ line: p.line || p.name, c: mutate(p.c) });
    const mid = await Promise.all(kids.map(async k => ({ ...k, ...(await score(k.c, 'mid')) })));
    mid.forEach(r => log('mid.jsonl', { round, ...r }));
    // the best children of each line get the long check, so the lines stay different from each other
    const pick = [];
    for (const p of parents) if (flatBy[p.line] < 2) pick.push(...mid.filter(r => r.line === (p.line || p.name) && !r.m.escapes).sort((a, b) => b.total - a.total).slice(0, 2));
    const high = await Promise.all(pick.map(async k => ({ line: k.line, ...(await score(k.c, 'high')) })));
    high.forEach(r => log('high.jsonl', { round, ...r }));
    // next parents: per line, the better of the old parent and its best checked child
    parents = parents.map(p => { const ln = p.line || p.name, cand = high.filter(h => h.line === ln).concat([{ ...p, line: ln }]); return cand.sort((a, b) => b.combined - a.combined)[0]; });
    for (const p of parents) { const before = prevBest[p.line]; flatBy[p.line] = p.combined > before + .3 ? 0 : flatBy[p.line] + 1; }
    flat = Math.min(...Object.values(flatBy));
    console.log('round', round, parents.map(p => p.line + ' ' + p.combined.toFixed(1) + ' (lab ' + p.total.toFixed(1) + ', gym ' + p.gym.score.toFixed(0) + ')').join(' | '));
    fs.writeFileSync(path.join(outDir, 'parents.json'), JSON.stringify(parents, null, 1));
  }
  workers.forEach(w => w.kill());
})();
