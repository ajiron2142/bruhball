// node tools/lab-blackout/bots.mjs [--n 100] [--tune '{"pace":0.01}']
import { newGame, step, TUNE } from '../../lab-blackout/rules.js';
import { player } from './players.mjs';
const opt = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }; Object.assign(TUNE, JSON.parse(opt('tune') ?? '{}'));
const N = +(opt('n') ?? 100), med = a => a.sort((x, y) => x - y)[a.length >> 1], only = opt('only');
for (const kind of only ? only.split(',') : ['idle', 'holder', 'masher', 'metronome', 'beginner', 'regular', 'careful', 'sloppy', 'skilled', 'flyer', 'greedy']) {
  const homes = [], t = [], cuts = [], why = {}, air = []; let skims = 0, dashes = 0, over = 0, tot = 0, high = 0;
  for (let n = 1; n <= N; n++) {
    const S = newGame(n * 31), bot = player(kind, n); let real = 0, up = 0; while (!S.over && real < 240) { real += 1 / 60; step(S, 1 / 60, bot(S)); if (S.mode === 'fly') up += 1 / 60; high = Math.max(high, S.y); for (const e of S.events) { if (e.k === 'skim') skims++; if (e.k === 'snap') { tot++; over += e.blocks; if (e.dash) dashes++; } } S.events.length = 0; }
    homes.push(S.homes); t.push(real); cuts.push(S.cuts); air.push(up / real); why[S.over ?? 'alive'] = (why[S.over ?? 'alive'] ?? 0) + 1;
  }
  const p = x => (x / Math.max(1, tot) * 100).toFixed(0) + '%'; console.log(kind.padEnd(10), 'homes', String(med(homes)).padStart(5), ' top', String(Math.max(...homes)).padStart(6), ' cuts', String(med(cuts)).padStart(4), ' s', med(t).toFixed(0).padStart(4), ' in air', (med(air) * 100).toFixed(0) + '%', ' scrapes', p(skims), ' dives', p(dashes), ' blocks over', (over / Math.max(1, tot)).toFixed(1), ' highest', high.toFixed(0), JSON.stringify(why));
}
