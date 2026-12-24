// Headless player, music checker and offline renderer for lab-stave (the song prototype). No browser needed.
// PNG frames need @napi-rs/canvas (cd tools && npm install @napi-rs/canvas, or NODE_PATH at a node_modules that has it).
//
//   node tools/lab-stave-sim.js [--seeds 40] [--out dir] [--wav]
//     plays the page's own script with three bots (novice, decent, expert) over many seeds and prints
//       GAME : run length, how it ended, score, notes a minute, the longest stretch with nothing on the staff,
//              how often a real choice comes up and how often the bots took the other option
//       MUSIC: every logged sound checked against the rules (on the sixteenth grid, in the part's key, bass / chords /
//              arpeggio / on-the-beat lead in the bar's chord), the parts each run went through, how busy each kind
//              of part is, whether the tune's phrases come back and change, how far apart two runs are
//       CLOCK: the real scheduler driven through a fake AudioContext at a jittery 60 Hz: how far any booked sound
//              start is from the grid
//     --out dir  saves PNG frames (844 x 390 at 2x) and, with --wav, three songs rendered by a small synth in here
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let canvasLib = null; try { canvasLib = require('@napi-rs/canvas'); } catch (_) {}
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SEEDS = +opt('--seeds', 40), OUT = opt('--out', path.join(require('os').tmpdir(), 'bruhball-lab-stave')), WAV = args.includes('--wav');

/* ---------- boot the page's script with a stub DOM (and, for the clock test, a fake audio clock) ---------- */
const env = { raf: null, now: 0, ac: null, starts: [] };
function boot(Wp = 844, Hp = 390) {
  const html = fs.readFileSync(path.join(ROOT, 'lab-stave', 'index.html'), 'utf8');
  const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
  const cv = canvasLib ? canvasLib.createCanvas(Wp * 2, Hp * 2) : { getContext: () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : t, apply: () => 0, set: () => true }) };
  cv.style = {}; cv.addEventListener = () => {};
  const el = id => ({ id, hidden: false, style: {}, textContent: '', addEventListener() {}, focus() {} });
  const els = { '#cv': cv };
  Object.assign(global, { window: global, innerWidth: Wp, innerHeight: Hp, devicePixelRatio: 2, matchMedia: () => ({ matches: false }), addEventListener() {}, screen: {},
    requestAnimationFrame: cb => { env.raf = cb; } });
  global.document = { createElement: () => el('x'), querySelector: q => els[q] || (els[q] = el(q)), querySelectorAll: () => [], addEventListener() {}, hidden: false };
  Object.defineProperty(global, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  Object.defineProperty(global, 'performance', { value: { now: () => env.now }, configurable: true });
  // a fake AudioContext: a clock the test moves, and nodes that only remember when they were told to start
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = kind => ({ kind, type: '', frequency: param(), detune: param(), gain: param(), Q: param(), delayTime: param(), threshold: param(), ratio: param(), attack: param(), release: param(), buffer: null,
    connect() {}, start(t) { env.starts.push({ t, kind, at: env.ac.currentTime }); }, stop() {} });
  global.AudioContext = function () { env.ac = this; this.currentTime = 0; this.state = 'running'; this.sampleRate = 8000; this.destination = {};
    for (const k of ['Gain', 'Oscillator', 'DynamicsCompressor', 'Delay', 'BiquadFilter', 'BufferSource']) this['create' + k] = () => node(k);
    this.createBuffer = (c, n) => ({ getChannelData: () => new Float32Array(n) }); this.resume = () => { this.state = 'running'; }; this.suspend = () => { this.state = 'suspended'; }; };
  (0, eval)('(function () {\n' + js + '\n})()');
  const T = window.__LAB; T.cv = cv; return T;
}
const T = boot(), G = T.G, F = T.STEP;
function png(file) { if (!canvasLib) return null; T.render(); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, file), T.cv.toBuffer('image/png')); return path.join(OUT, file); }

/* ---------- bots: they look at the next column only once the one before it has passed, then tap after a human delay ---------- */
const SKILL = {
  // follow: chance to go for the tune's note; dodge: chance to react to a block in its lane; delay: seconds before the first tap;
  // slip: chance a planned tap just doesn't happen; gold: chance to go for a reachable gold note or odd thing; idle: random taps
  novice: { follow: .5, dodge: .65, delay: [.1, .3], slip: .16, gold: 0, idle: .12, see: 1 },
  decent: { follow: .95, dodge: .97, delay: [.05, .17], slip: .05, gold: .25, idle: 0, see: 2 },
  expert: { follow: 1, dodge: 1, delay: [.03, .09], slip: .008, gold: .92, idle: 0, see: 3 },
};
function mkBot(skill, seed) {
  const K = SKILL[skill]; let rs = seed * 48271 % 2147483647 || 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  let seen = -1, queue = [], forkPick = {}, want = 2;
  return function (t) {
    const song = T.song, c = G.nextCol;
    if (c !== seen) {
      seen = c; const q = G.cols[c], n1 = G.cols[c + 1]; let lane = want;
      if (q) {
        let goal = lane;
        const bar = c >> 3; if (q.fork && !(bar in forkPick)) forkPick[bar] = rnd() < (skill === 'novice' ? .2 : .5);
        const line = q.fork && forkPick[bar] ? q.path + q.fork : q.path;
        if (rnd() < K.follow) goal = line;
        const far = l => Math.abs(l - lane);
        if (q.gold && q.alt >= 0 && rnd() < K.gold && far(q.alt) <= (K.see >= 3 ? 2 : 1) && (!n1 || Math.abs(n1.path - q.alt) <= (K.see >= 3 ? 2 : 1))) goal = q.alt;
        if (q.sp && rnd() < K.gold + .05 && far(q.sp.lane) <= 1) goal = q.sp.lane;
        if (K.idle && rnd() < K.idle) goal = lane + (rnd() < .5 ? 1 : -1);
        goal = Math.max(0, Math.min(4, goal));
        if (q.haz.includes(goal) && rnd() < K.dodge) goal = [goal - 1, goal + 1, goal].find(l => l >= 0 && l <= 4 && !q.haz.includes(l)) ?? goal;
        if (goal !== lane) { const d0 = K.delay[0] + rnd() * (K.delay[1] - K.delay[0]); for (let i = 0; i < Math.abs(goal - lane); i++) if (rnd() > K.slip) queue.push({ t: t + d0 + i * .075, d: Math.sign(goal - lane) }); want = goal; }
      }
    }
    while (queue.length && queue[0].t <= t) { T.tap(queue.shift().d); }
    want = Math.max(0, Math.min(4, want)); if (!queue.length) want = G.lane;      // a slipped tap: it sees where it really is
  };
}
function run(skill, seed, shots) {
  T.startGame(seed); const bot = mkBot(skill, seed + 1000 * skill.length), song = T.song; let t = 0, k = 0;
  while (G.mode === 'play' && t < 400) { bot(t); T.update(F); t += F; k++; if (shots && shots[k]) shots[k](); }
  if (G.mode !== 'over') throw new Error('run did not end: ' + G.mode + ' at ' + t.toFixed(1) + ' s');
  return { skill, seed, song: { name: song.name, bpm: song.bpm, root: song.root, minor: song.minor, d16: song.d16, e8: song.e8, scale: song.scale, penta: song.penta, voice: song.voice },
    secs: G.secs.filter(s => s.start * 16 < G.endStep).map(s => ({ i: s.i, type: s.type, start: s.start, bars: s.bars, tr: s.tr })), cols: G.cols.slice(0, Math.ceil(G.endStep / 2)),
    log: G.log.slice(), end: G.done, score: G.score, stats: { ...G.stats }, len: G.endStep * song.d16 };
}

/* ---------- the music checks ---------- */
const mod12 = n => ((n % 12) + 12) % 12;
function checkMusic(R) {
  const s = R.song, bad = [], out = { n: R.log.length, lead: 0, leadChord: 0 };
  const tri = d => [s.scale[d % 7], s.scale[(d + 2) % 7], s.scale[(d + 4) % 7]];
  for (const e of R.log) {
    if (!Number.isInteger(e.s) || Math.abs(e.t - e.s * s.d16) > 1e-9) bad.push('off the sixteenth grid: ' + e.inst + ' @' + e.s);
    if (!e.m) continue;
    const pc = mod12(e.m - e.key), t = tri(e.deg);
    if (!s.scale.includes(pc)) bad.push(`out of key: ${e.inst} ${e.m} in bar ${e.bar}`);
    if (e.inst === 'bass' && pc !== t[0] && pc !== t[2]) bad.push('bass not root or fifth, bar ' + e.bar);
    if ((e.inst === 'pad' || e.inst === 'arp') && !t.includes(pc)) bad.push(e.inst + ' not in the chord, bar ' + e.bar);
    if (e.inst === 'lead') { out.lead++; if (e.s % 2) bad.push('lead off the eighth grid @' + e.s); if (t.includes(pc)) out.leadChord++; if (e.s % 4 === 0 && !t.includes(pc)) bad.push('lead on the beat not in the chord, bar ' + e.bar); }
  }
  // how busy each part is (sounds a bar), who plays in it
  out.parts = R.secs.map(sec => { const ev = R.log.filter(e => e.sec === sec.i && e.bar < sec.start + sec.bars); return { type: sec.type, perBar: ev.length / sec.bars, inst: [...new Set(ev.map(e => e.inst))].length }; });
  // the lead: range, leaps, and whether a part's phrases (two bars each) come back and change
  const lead = R.log.filter(e => e.inst === 'lead'); let leap = 0, steps = 0;
  for (let i = 1; i < lead.length; i++) { const d = Math.abs(lead[i].m - lead[i - 1].m); leap = Math.max(leap, d); if (d <= 4) steps++; }
  out.range = lead.length ? [Math.min(...lead.map(e => e.m)), Math.max(...lead.map(e => e.m))] : [0, 0]; out.leap = leap; out.stepwise = lead.length > 1 ? steps / (lead.length - 1) : 0;
  let same = 0, varied = 0, pairs = 0;
  for (const sec of R.secs) { if (sec.bars < 8) continue; const ph = [0, 1, 2, 3].map(p => { const m = {}; for (const e of lead) if (e.sec === sec.i) { const k = e.s - (sec.start + p * 2) * 16; if (k >= 0 && k < 32) m[k] = e.lane; } return m; });
    const sim = (a, b) => { const ka = Object.keys(a), kb = Object.keys(b); if (!ka.length || !kb.length) return null; const hit = ka.filter(k => a[k] === b[k]).length; return hit / Math.max(ka.length, kb.length); };
    const x = sim(ph[0], ph[2]), y = sim(ph[0], ph[1]); if (x != null && y != null) { pairs++; same += x; varied += y; } }
  out.repeat = pairs ? same / pairs : null; out.answer = pairs ? varied / pairs : null;
  // silence: the longest stretch with no sound starting at all
  let gap = 0; for (let i = 1; i < R.log.length; i++) gap = Math.max(gap, R.log[i].t - R.log[i - 1].t); out.gap = gap;
  out.bad = bad; return out;
}
function checkGame(R) {
  const e8 = R.song.e8, o = {}; let empty = 0, maxEmpty = 0, choice = 0, differ = 0, things = 0;
  for (const q of R.cols) { if (!q) continue; const any = q.pick >= 0 || q.alt >= 0 || q.haz.length || q.sp;
    if (any) { things++; empty = 0; } else { empty++; maxEmpty = Math.max(maxEmpty, empty); }
    if (q.alt >= 0 && q.pick >= 0 || q.sp) { choice++; const sec = q.sec, deg = sec.prog[((q.c >> 3) - sec.start) % 4], st = q.c % 2 === 0;
      if (q.sp || q.gold || T.lanePitch(T.song, q.pick, sec.key, deg, st) !== T.lanePitch(T.song, q.alt, sec.key, deg, st)) differ++; } }
  o.dead = maxEmpty * e8; o.thingsPerMin = things / R.len * 60; o.choicePerMin = choice / R.len * 60; o.choiceMatters = choice ? differ / choice : 0;
  return o;
}
const melody = R => new Set(R.log.filter(e => e.inst === 'lead').map(e => e.s + ':' + e.m));
const overlap = (a, b) => { const A = melody(a), B = melody(b); let n = 0; for (const k of A) if (B.has(k)) n++; return n / Math.max(1, Math.max(A.size, B.size)); };
const avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };
const pct = x => (100 * x).toFixed(0) + '%', f1 = x => x.toFixed(1);

/* ---------- offline synth: the log to a WAV (mono, 44.1 kHz, 16 bit). Rough copies of the page's instruments. ---------- */
function renderWav(R, file) {
  const SR = 44100, d16 = R.song.d16, total = Math.ceil((R.log[R.log.length - 1].t + 3) * SR), mix = new Float32Array(total), leadBus = new Float32Array(total);
  let ns = 12345; const noise = () => ((ns = (ns * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const env = (i, n, att, rel, hold) => { const t = i / SR, d = n / SR; if (t < att) return t / att; return hold ? (t > d - rel ? Math.max(0, (d - t) / rel) : 1) : Math.exp(-5.5 * (t - att) / Math.max(.01, d - att)); };
  function voice(buf, t0, dur, vol, wave, f0, f1, o = {}) {
    const n = Math.floor(dur * SR), i0 = Math.floor(t0 * SR); let ph = 0, lp1 = 0, lp2 = 0, hp = 0, prev = 0; const a = o.lp ? 1 - Math.exp(-2 * Math.PI * o.lp / SR) : 1, h = o.hp ? Math.exp(-2 * Math.PI * o.hp / SR) : 0;
    for (let i = 0; i < n && i0 + i < total; i++) { const f = f1 === f0 ? f0 : f0 * Math.pow(f1 / f0, i / n); ph += f / SR; const p = ph % 1; let x;
      if (wave === 'sine') x = Math.sin(2 * Math.PI * p); else if (wave === 'saw') x = 2 * p - 1; else if (wave === 'square') x = p < .5 ? 1 : -1; else if (wave === 'tri') x = 4 * Math.abs(p - .5) - 1; else x = noise();
      if (o.lp) { lp1 += a * (x - lp1); lp2 += a * (lp1 - lp2); x = lp2; }
      if (o.hp) { hp = h * (hp + x - prev); prev = x; x = hp; }
      buf[i0 + i] += x * vol * env(i, n, o.att || .004, o.rel || .08, o.hold); }
  }
  for (const e of R.log) { const t = e.t + .05, f = hz(e.m), d = e.d * d16, v = e.v;
    switch (e.inst) {
      case 'kick': voice(mix, t, .22, .8 * v, 'sine', 150, 42); break;
      case 'snare': voice(mix, t, .13, .3 * v, 'noise', 1, 1, { hp: 900, lp: 5000 }); voice(mix, t, .08, .2 * v, 'tri', 200, 130); break;
      case 'hat': voice(mix, t, .035, .16 * v, 'noise', 1, 1, { hp: 7500 }); break;
      case 'ohat': voice(mix, t, .16, .14 * v, 'noise', 1, 1, { hp: 6500 }); break;
      case 'crash': voice(mix, t, 1.1, .2 * v, 'noise', 1, 1, { hp: 4200 }); break;
      case 'bass': voice(mix, t, Math.max(.12, d), .34 * v, 'saw', f, f, { lp: 480, hold: 1, rel: .06 }); voice(mix, t, Math.max(.12, d), .22 * v, 'sine', f, f, { hold: 1, rel: .06 }); break;
      case 'pad': for (const c of [-7, 7]) voice(mix, t, d, .045 * v, 'saw', f * Math.pow(2, c / 1200), f * Math.pow(2, c / 1200), { lp: 1300, att: .12, hold: 1, rel: .3 }); break;
      case 'arp': voice(mix, t, .1, .04 * v, 'square', f, f, { lp: 2600 }); break;
      case 'lead': case 'lead2': { const dur = Math.max(.18, d * 1.1), vol = (e.inst === 'lead2' ? .05 : .15) * v, k = e.voice || 0;
        if (k === 0) { voice(leadBus, t, dur + .15, vol, 'tri', f, f); voice(mix, t, dur * .5, vol * .3, 'sine', f * 2, f * 2); }
        else if (k === 1) { voice(leadBus, t, dur, vol * .5, 'square', f, f, { lp: 2200 }); voice(mix, t, dur, vol * .6, 'tri', f, f); }
        else { voice(leadBus, t, dur + .25, vol, 'sine', f, f); voice(mix, t, .12, vol * .18, 'sine', f * 3, f * 3); }
        break; }
      case 'hit': voice(mix, t, .28, .3, 'noise', 1, 1, { lp: 500 }); voice(mix, t, .25, .35, 'sine', 110, 40); break;
    } }
  const D = Math.round(3 * d16 * SR), echo = new Float32Array(total);                 // the lead's echo: three sixteenths, fed back
  for (let i = 0; i < total; i++) { const dl = i >= D ? leadBus[i - D] + echo[i - D] * .28 : 0; echo[i] = dl; mix[i] += leadBus[i] + dl * .22; }
  let peak = 0; for (let i = 0; i < total; i++) { mix[i] = Math.tanh(mix[i] * 1.4); peak = Math.max(peak, Math.abs(mix[i])); }
  const g = .89 / (peak || 1), buf = Buffer.alloc(44 + total * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + total * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(total * 2, 40);
  for (let i = 0; i < total; i++) buf.writeInt16LE(Math.round(mix[i] * g * 32767), 44 + i * 2);
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, file), buf);
  // a check on the rendered sound itself: is the loudness pulsing at the tempo? (energy in 10 ms frames, correlated with itself one beat later, against half a beat off)
  const fr = Math.round(SR / 100), E = []; for (let i = 0; i + fr < total; i += fr) { let s = 0; for (let k = 0; k < fr; k++) s += mix[i + k] * mix[i + k]; E.push(Math.sqrt(s / fr)); }
  const on = E.map((x, i) => Math.max(0, x - (E[i - 1] || 0))), ac = lag => { let s = 0; for (let i = 0; i + lag < on.length; i++) s += on[i] * on[i + lag]; return s; };
  const beat = 4 * d16 * 100; let bestLag = 0, bestV = 0; for (let l = 20; l < 120; l++) { const v = ac(l); if (v > bestV) { bestV = v; bestLag = l; } }
  return { file: path.join(OUT, file), secs: total / SR, peak: peak, tempoFromAudio: 6000 / bestLag, beatLag: beat };
}
const structure = R => R.secs.map(s => s.type + (s.tr ? '+' + s.tr : '')).join(' > ');
const keyOf = s => ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][s.root % 12] + (s.minor ? ' minor' : ' major');

/* ================= run it ================= */
const skills = Object.keys(SKILL), all = {}, problems = [];
for (const sk of skills) { all[sk] = [];
  for (let seed = 1; seed <= SEEDS; seed++) { try { const R = run(sk, seed); R.music = checkMusic(R); R.game = checkGame(R); all[sk].push(R); if (R.music.bad.length) problems.push(`${sk} seed ${seed}: ${R.music.bad.slice(0, 3).join('; ')} (${R.music.bad.length})`); } catch (e) { problems.push(`${sk} seed ${seed}: ${String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')}`); } } }

console.log(`\nSTAVE, ${SEEDS} seeds a skill\n\nGAME`);
for (const sk of skills) { const A = all[sk], S = A.map(r => r.stats);
  console.log(`  ${sk.padEnd(7)} length ${f1(med(A.map(r => r.len)))} s (${f1(Math.min(...A.map(r => r.len)))} to ${f1(Math.max(...A.map(r => r.len)))}) · finished the song ${pct(A.filter(r => r.end === 'complete').length / A.length)}`
    + ` · score median ${med(A.map(r => r.score))} (${Math.min(...A.map(r => r.score))} to ${Math.max(...A.map(r => r.score))})`
    + `\n          notes ${f1(avg(A.map(r => r.stats.notes / r.len * 60)))}/min · gold ${f1(avg(S.map(s => s.gold)))} · blocks hit ${f1(avg(S.map(s => s.hits)))} · taps ${f1(avg(A.map(r => r.stats.taps / r.len * 60)))}/min · biggest band ${f1(avg(S.map(s => s.peak)))}/4`
    + `\n          things on the staff ${f1(avg(A.map(r => r.game.thingsPerMin)))}/min · longest empty stretch ${f1(Math.max(...A.map(r => r.game.dead)))} s · choices ${f1(avg(A.map(r => r.game.choicePerMin)))}/min, ${pct(avg(A.map(r => r.game.choiceMatters)))} change the note or the score · took a fork's other line ${pct(avg(S.filter(s => s.forks).map(s => s.forkAlt / s.forks)))}`); }
console.log('\nMUSIC');
const every = skills.flatMap(sk => all[sk]);
console.log(`  sounds checked ${every.reduce((n, r) => n + r.music.n, 0)} in ${every.length} songs · rule breaks ${every.reduce((n, r) => n + r.music.bad.length, 0)} (grid, key, chord)`);
for (const sk of skills) { const A = all[sk], M = A.map(r => r.music), kinds = A.map(r => new Set(r.secs.map(s => s.type)).size), forms = new Set(A.map(structure));
  const by = {}; for (const m of M) for (const p of m.parts) (by[p.type] = by[p.type] || []).push(p.perBar);
  console.log(`  ${sk.padEnd(7)} lead notes a song ${f1(avg(M.map(m => m.lead)))} · in the bar's chord ${pct(avg(M.filter(m => m.lead).map(m => m.leadChord / m.lead)))} · stepwise ${pct(avg(M.map(m => m.stepwise)))} · biggest leap ${Math.max(...M.map(m => m.leap))} semitones · longest wait for a new sound ${f1(Math.max(...M.map(m => m.gap)))} s`
    + `\n          kinds of part a song ${f1(avg(kinds))} · different forms in ${A.length} songs: ${forms.size} · phrase comes back ${pct(avg(M.filter(m => m.repeat != null).map(m => m.repeat)))} same, its answer ${pct(avg(M.filter(m => m.answer != null).map(m => m.answer)))} same`
    + `\n          sounds a bar: ${Object.entries(by).map(([k, v]) => k + ' ' + f1(avg(v))).join(' · ')}`); }
const keys = new Set(all.expert.map(r => keyOf(r.song))), bpms = new Set(all.expert.map(r => r.song.bpm)), names = new Set(all.expert.map(r => r.song.name));
console.log(`  across seeds: ${keys.size} keys, ${bpms.size} tempos (${Math.min(...bpms)} to ${Math.max(...bpms)}), ${names.size} names in ${SEEDS} songs`);
const sameSeed = []; for (let i = 0; i < SEEDS; i++) if (all.expert[i] && all.decent[i] && all.novice[i]) sameSeed.push([overlap(all.expert[i], all.decent[i]), overlap(all.expert[i], all.novice[i])]);
const cross = []; for (let i = 0; i + 1 < all.expert.length; i++) cross.push(overlap(all.expert[i], all.expert[i + 1]));
console.log(`  same song, two players: expert and decent share ${pct(avg(sameSeed.map(x => x[0])))} of their notes, expert and novice ${pct(avg(sameSeed.map(x => x[1])))} · two different songs share ${pct(avg(cross))}`);
console.log('  three songs (seed 3):'); for (const sk of skills) { const r = all[sk][2]; if (r) console.log(`    ${sk.padEnd(7)} "${r.song.name}" ${keyOf(r.song)} ${r.song.bpm} bpm, ${f1(r.len)} s, ${r.end}: ${structure(r)}`); }

/* ---------- CLOCK: the real frame loop on a fake audio clock, 60 Hz with jitter and the odd 70 ms stall ---------- */
{ let rs = 99; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  T.audioOn(); T.startGame(5); env.starts.length = 0; const bot = mkBot('decent', 5), song = T.song; let t = 1, frames = 0;
  while (G.mode === 'play' && frames < 20000) { const dt = rnd() < .01 ? .07 : .0167 * (.7 + .6 * rnd()); t += dt; env.ac.currentTime = t; env.now = t * 1000; bot(G.songT); env.raf(env.now); frames++; }
  const st = env.starts.filter(s => s.kind !== 'BufferSource' || true), ref = G.t0; let worst = 0, late = 0, n = 0, drift = 0;
  for (const s of st) { const k = (s.t - ref) / song.d16, dev = Math.abs(k - Math.round(k)) * song.d16; n++; if (dev > .0005) { late++; worst = Math.max(worst, dev); } }
  console.log(`\nCLOCK (the page's own scheduler, fake audio clock, jittery 60 Hz with 70 ms stalls)\n  ${n} sound starts booked over ${f1(G.songT)} s · on the grid to within 0.5 ms: ${pct((n - late) / n)} · off the grid: ${late} (worst ${(worst * 1000).toFixed(1)} ms) · game clock against audio clock at the end: ${((env.ac.currentTime - G.t0 - G.songT) * 1000).toFixed(1)} ms`);
  if (G.mode !== 'over') problems.push('clock test: the run did not end'); }

/* ---------- frames and WAVs ---------- */
if (canvasLib) {
  const saved = []; const shot = n => () => saved.push(png(n));
  T.startGame(3); T.toTitle(); saved.push(png('stave-title.png'));
  const r = run('decent', 3, { [Math.round(9 * 120)]: shot('stave-09s-intro.png'), [Math.round(26 * 120)]: shot('stave-26s-verse.png'), [Math.round(47 * 120)]: shot('stave-47s.png'), [Math.round(70 * 120)]: shot('stave-70s.png'), [Math.round(100 * 120)]: shot('stave-100s.png') });
  saved.push(png('stave-over-roll.png'));
  run('expert', 8, { [Math.round(58 * 120)]: shot('stave-expert-58s.png'), [Math.round(92 * 120)]: shot('stave-expert-92s.png') }); saved.push(png('stave-expert-roll.png'));
  console.log('\nFRAMES\n  ' + saved.filter(Boolean).join('\n  '));
} else console.log('\n(no @napi-rs/canvas: no frames saved)');
if (WAV) { console.log('\nWAV (rendered here from the logs; a rough copy of the page\'s synth)');
  for (const [sk, seed] of [['expert', 3], ['decent', 3], ['novice', 3], ['expert', 8]]) { const R = all[sk][seed - 1]; if (!R) continue; const w = renderWav(R, `stave-${sk}-seed${seed}.wav`);
    console.log(`  ${w.file}\n    "${R.song.name}" ${keyOf(R.song)}, ${R.song.bpm} bpm, ${f1(w.secs)} s, ${R.end} · ${structure(R)} · strongest pulse in the sound itself: every ${(6000 / w.tempoFromAudio / w.beatLag).toFixed(2)} beats`); } }
if (problems.length) { console.log('\nPROBLEMS\n  ' + problems.slice(0, 20).join('\n  ')); process.exitCode = 1; } else console.log('\nno exceptions, no stuck runs, no rule breaks');
