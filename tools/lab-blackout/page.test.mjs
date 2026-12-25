// Plays the real page (lab-blackout/app.js) with a stand-in browser that is stricter than a real one: real presses, every frame drawn, every sound made.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { AudioContext, pen } from './strict.mjs'; import { chewed, loud, phone } from './ear.mjs'; import { TUNE } from '../../lab-blackout/rules.js'; import { player } from './players.mjs';
const html = readFileSync(new URL('../../lab-blackout/index.html', import.meta.url), 'utf8'), on = {}, disk = {}; let now = 0;
const element = id => ({ id, textContent: '', width: 0, height: 0, className: '', getContext() { return this.pen ??= pen(); } });
const els = Object.fromEntries([...html.matchAll(/\bid="(\w+)"/g)].map(m => [m[1], element(m[1])])), listen = (k, f) => { (on[k] ??= []).push(f); };
Object.assign(globalThis, { AudioContext, innerWidth: 390, innerHeight: 780, devicePixelRatio: 3, requestAnimationFrame() {}, addEventListener: listen, localStorage: { getItem: k => disk[k] ?? null, setItem: (k, v) => { disk[k] = String(v); } },
  document: { getElementById: id => els[id] ?? assert.fail('no #' + id), createElement: element, addEventListener: listen, hidden: false, body: element('body') } });
performance.now = () => now;
const app = await import('../../lab-blackout/app.js'), fire = (k, e = {}) => { if (k === 'pointerup') AudioContext.touched = true; for (const f of on[k] ?? []) f({ preventDefault() {}, ...e }); }, tick = () => { now += 1000 / 60; app.tick(1 / 60); assert.equal(els.city.pen.depth, 0); };
let down = false; const thumb = x => { if (x !== down) fire((down = x) ? 'pointerdown' : 'pointerup'); };
function run(kind, n, most = 120) {
  thumb(false); for (let i = 0; i < 40; i++) tick(); thumb(true); thumb(false); assert.equal(app.peek().mode, 'play'); const bot = player(kind, n), { S } = app.peek(), seen = new Set(); let frames = 0;
  while (!S.over && frames < most * 60) { thumb(bot(S)); tick(); seen.add(S.mode); frames++; }
  if (!S.over) { const lazy = player('idle', 1); while (!S.over && frames < 9e4) { thumb(lazy(S) ); tick(); frames++; } }
  assert.ok(S.over, 'the run ends'); thumb(false); for (let i = 0; i < 90; i++) { tick(); frames++; } return { S, seen, frames };
}
test('title, a run, a loss, a tap to go again', () => {
  assert.equal(app.peek().mode, 'title'); for (let i = 0; i < 60; i++) tick(); const before = app.peek().S;
  fire('pointerdown', { target: { closest: () => ({}) } }); assert.equal(app.peek().mode, 'title', 'the menu link does not start a run');
  fire('pointerdown'); assert.equal(app.peek().mode, 'play'); assert.equal(app.peek().S, before, 'the same rat sets off'); tick(); assert.equal(before.mode, 'run'); assert.ok(!before.chewing, 'the starting tap does not bite'); fire('pointerup');
  while (!before.over) tick(); assert.equal(before.over, 'zap'); tick(); assert.equal(els.say.textContent, 'Bite before the pole.');
  fire('pointerdown'); assert.equal(app.peek().mode, 'over', 'a panic tap does not skip the ending'); fire('pointerup'); for (let i = 0; i < 40; i++) tick(); fire('pointerdown'); assert.equal(app.peek().mode, 'play'); fire('pointerup'); while (!app.peek().S.over) tick();
});
test('whole runs draw on four phone shapes, and every ending comes up', () => {
  let s = 11; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; const ends = {}; let frames = 0, runs = 0;
  for (const [w, h] of [[390, 780], [412, 915], [844, 390], [1024, 768]]) {
    globalThis.innerWidth = w; globalThis.innerHeight = h; fire('resize'); const n = +(process.env.RUNS ?? 6);
    for (let i = 1; i <= n; i++) for (const kind of (process.env.KINDS ?? 'beginner,greedy,flyer,skilled,masher').split(',')) { const r = run(kind, i + w, 60); ends[r.S.over] = (ends[r.S.over] ?? 0) + 1; frames += r.frames; runs++; assert.equal(els.score.textContent, String(r.S.homes), 'the score catches up'); }
  }
  console.log(runs, 'runs', frames, 'frames', JSON.stringify(ends)); if (!process.env.KINDS) for (const e of ['zap', 'rope', 'short']) assert.ok(ends[e], 'never saw ' + e);
});
test('hanging on until he chews through', () => {
  for (let i = 0; i < 40; i++) tick(); thumb(true); thumb(false); const { S } = app.peek(); while (S.x < S.poles[1].x - 130) tick(); thumb(true); while (!S.gone) tick(); assert.ok(S.rope.t > TUNE.hang, 'he let go because the rope was eaten'); while (!S.over) tick(); thumb(false); for (let i = 0; i < 90; i++) tick();
  thumb(true); thumb(false); const B = app.peek().S; while (B.x < B.poles[1].x - 130) tick(); thumb(true); while (!(B.mode === 'swing' && B.vx < -100 && B.x < B.rope.x)) tick(); thumb(false); while (!B.over) tick(); assert.equal(B.over, 'back'); for (let i = 0; i < 90; i++) tick();
});
test('the best score is kept, and a hidden page lets go', () => { const best = app.peek().best; assert.ok(best > 0); assert.equal(+disk['blackout-rat-2'], best); thumb(true); document.hidden = true; fire('visibilitychange'); assert.equal(app.peek().down, false); document.hidden = false; });
test('turning the phone just after a landing leaves the wire alone', () => {
  const landed = () => app.peek().S.wires.some(w => w.ring && app.peek().V.t - w.ring.t < 0.2 && !w.cut); for (let n = 1; n < 20 && !landed(); n++) { if (app.peek().S.over || app.peek().mode !== 'play') { for (let i = 0; i < 40; i++) tick(); thumb(true); thumb(false); } const bot = player('skilled', n); while (!app.peek().S.over && !landed()) { thumb(bot(app.peek().S)); tick(); } }
  assert.ok(landed()); const { t } = app.peek().V; assert.ok(t > 170); fire('resize'); assert.equal(app.peek().V.t, t); tick(); thumb(false); while (!app.peek().S.over) tick(); for (let i = 0; i < 90; i++) tick();
});
test('every file the page loads carries the same version', () => { const v = [...html.matchAll(/\.js\?v=(\w+)/g)].map(m => m[1]); assert.equal(v.length, 5); assert.equal(new Set(v).size, 1); });
test('the music plays, and a phone speaker carries it beside his chewing', async () => {
  for (let i = 0; i < 200 && !AudioContext.last.loops.length; i++) await new Promise(r => setTimeout(r, 50));      // worked out while the title shows
  const hear = when => { const m = AudioContext.last.music(); assert.ok(m, 'no music ' + when); return m; }, seconds = (d, rate) => Array.from({ length: Math.floor(d.length / rate) }, (_, i) => loud(d.slice(i * rate, (i + 1) * rate)));
  run('skilled', 3, 30); hear('after a loss'); thumb(true); thumb(false); hear('on the next go'); document.hidden = true; fire('visibilitychange'); assert.equal(AudioContext.last.music(), null, 'it plays on in the background'); document.hidden = false; fire('visibilitychange'); const { d, rate } = hear('back in the app'); while (!app.peek().S.over) tick();
  const two = AudioContext.last.notes.slice(-2).map(n => ({ type: n.type, pitch: n.frequency.set, level: n.to.gain.set, long: n.long })), chew = loud(phone(chewed(two), 48000)), out = phone(d, rate), music = loud(out), low = Math.min(...seconds(out, rate));
  console.log(`on a phone speaker: music ${music.toFixed(1)} dB, quietest second ${low.toFixed(1)}, chew ${chew.toFixed(1)}`); assert.ok(music > chew - 5, 'the chew drowns the music'); assert.ok(music < chew + 4, 'the music drowns the chew'); assert.ok(low > chew - 20, 'a second with next to no music');
});
test('the loop has no seam, no clipping and no holes', async () => {
  const { radio, RATE } = await import('../../lab-blackout/music.js'), d = radio(); let peak = 0; for (const x of d) { assert.ok(Number.isFinite(x)); peak = Math.max(peak, Math.abs(x)); } console.log('music peak', peak.toFixed(3)); assert.ok(peak < 0.7); assert.ok(Math.abs(d[0] - d.at(-1)) < 0.02);
  for (let i = 0; i + RATE <= d.length; i += RATE) assert.ok(loud(d.slice(i, i + RATE)) > -36, 'a hole at ' + i / RATE);
});
