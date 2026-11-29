// ================= gym table rules (injected by tools/make-gym.py) =================
// A parody of internet gym culture. Every character is original: Sir Lightweight (the screaming mega champ),
// the Aesthetic Prince (the marble statue in front of the sunset), Chicken Legs Chad (never trains legs). No real people.
const GYM_TV = [
  'RERACK YOUR WEIGHTS', 'WIPE DOWN THE BENCH', 'NO CURLS IN THE SQUAT RACK', 'MONDAY IS INTERNATIONAL CHEST DAY',
  'LUNK ALARM ARMED', 'ANABOLIC WINDOW CLOSES IN 29:59', 'BROSCIENCE CERTIFIED', 'MEAL PREP SUNDAY: 21 CONTAINERS',
  'CHICKEN AND RICE AGAIN', 'HOW MANY DAYS IN A WEEK?', 'WINTER ARC STARTS NOW', "SORRY CAN'T, GYM", 'THE GYM IS MY THERAPY',
  'BRO SPLIT: ARMS AGAIN', 'GYMSHORK SEAMLESS FIT SALE', 'SIGMA GRINDSET: COLD PLUNGE 4AM', 
  'BENCH 3: PHONE GUY, 20 MIN', 'SHAKER SMELL REPORTED IN LOT B', 'ACTUALLY BRO, YOUR FORM...', 'DO I HAVE POTENTIAL? 18 Y/O 140 LB',
  'CURLS FOR THE GIRLS', 'QUARTER SQUAT PR (SURE)', 'WE GO JIM', '5AM CLUB: NOBODY TALKS', 'NEW YEAR NEW ME (EMPTY BY FEB)',
  'FILLING THE SLEEVES', 'FULL GEAR FOR A 10 LB CURL', 'ONE MORE REP (x5)', 'CARDIO KILLS GAINS (IT DOES NOT)', 'NEVER SKIP LEG DAY',
  "WE'RE ALL GONNA MAKE IT BRUH", 'U MIRIN BRAH?', 'CHECK YOUR EGO', 'SLEEPER BUILD SEASON', 'DIRTY BULK: PIZZA IS CARBS',
];
const LEG_EXCUSES = ['legs are tomorrow', 'my knee is acting up', 'running is leg day', 'I play soccer, legs are fine', 'leg day? I do cardio', 'jeans won\'t fit', 'legs are genetic bro', 'saving legs for summer'];
// PR attempts: START loads the bar, and each of three referee lights is one timed shot
const PR_SHOTS = [['LEG DAY', 'the LEG DAY ramp'], ['BULK', 'the BULK ramp'], ['BENCH', 'the bench plates'], ['KB', 'the kettlebell'], ['DEADLIFT', 'a deadlift plate'], ['TREAD', 'the treadmill'], ['SPEED', 'the speed bag']];
const PR_TIME = 14;
function gymReset() {
  Object.assign(G, { legDay: false, skipped: 0, legDays: 0, neverT: 0, jellyT: 0, cardio: 0, crush: 0, creatine: 0, plates: 0, wagmi: 0,
    shuffleT: 0, stares: 0, selfies: 0, windowT: 0, tvT: 0, tvI: (Math.random() * GYM_TV.length) | 0, gruntCool: 0, alarmT: 0,
    reps: 0, prs: 0, lunkT: 0, lunkPot: 0, lunkShots: 0, lunkWhoop: 0, att: null, attCool: 0, prLb: 315, liftsGood: 0, tvMsg: null });
  LUNKT.s.on = true; LUNKT.fall = 0; LUNKT.resetT = 0;
  KB.swings = 0; TREAD.rides = 0; TREAD.steps = 0; TREAD.dir = -1;
  Object.assign(SB, { d: 0, v: 0, wob: 0, hits: 0, rattles: 0, flurry: 0, flurryT: -9 });
}
// the TV shows one thing at a time: a message beats the scrolling announcements, a PR attempt beats a message
function tvMsg(text, col = '#fff', dur = 1.6, sub = '') { G.tvMsg = { text, col, t: dur, sub }; }
// the turf lane: shooting up it is a sled push
function cardio(b) {
  G.cardio++; const big = G.cardio % 3 === 0; addScore(big ? 6000 : 1500, 40, 260); SFX.whoosh(); vibrate(12);
  burst(33, 280, 10, ['#9fe07a', '#fff'], 70, -40, .7);
  if (big) { cap('SLED PUSH PR', '🛷', '#9fe07a', 1, 1.6); tvMsg('SLED PUSH x' + G.cardio, '#9fe07a'); }
  else float(70, 250, pick(['sled push', 'push the sled bro', 'quads on fire', 'turf time', 'zone 2 bro']), '#c8f0a8');
}
function legDayDone(R, lit) {
  G.legDay = true; G.legDays++;
  const x3 = G.neverT > 0 ? 3 : 1; addScore(4000 * x3, 384, 540);
  if (G.neverT > 0) cap('LEG DAY x3', '🦵', '#39ff14', 1.1, 1.4);
  else cap(pick(['LEG DAY COMPLETE', 'NEVER SKIP LEG DAY', 'FRIENDS DON\'T SKIP LEGS', 'BELOW PARALLEL']), '🦵', lit ? '#ffe100' : '#39ff14', 1, 1.5);
  if (G.legDays % 3 === 0) { cap('POST LEG DAY WADDLE', '🐧', '#fff', .95, 1.6); G.jellyT = Math.max(G.jellyT, 6); }
}
function bulkDone(R, lit) {
  addScore(1500, MW.x, MW.y + 20);
  float(MW.x - 20, MW.y + 30, pick(['dirty bulk', 'see food diet', 'eat big lift big', 'pizza is carbs', 'bulking szn']), '#ffb84a');
}
function rampRule(R, lit) { lunkShot(R); if (R.name === 'LEG DAY') legDayDone(R, lit); else if (R.name === 'BULK') bulkDone(R, lit); attShot(R.name); }
function rampCap(R, lit) {
  if (R.name === 'BULK') cap('BULK SEASON' + (lit ? ' (LIT)' : ''), '🍕', lit ? '#ffe100' : '#ffb84a', .95, 1.2);
  else if (R.name === 'COOL DOWN') cap('COOL DOWN', '🧊', '#bfefff', .95, 1.1);
}
// LEG DAY drops the ball onto the deck, heading into the plate stacks
function deckDrop(b, R) {
  const P = R.pts, e = P[P.length - 1], q = P[P.length - 5], dx = e[0] - q[0], dy = e[1] - q[1], l = Math.hypot(dx, dy) || 1;
  b.x = e[0]; b.y = e[1]; b.vx = dx / l * 360; b.vy = dy / l * 360 + 40;
}
// the round things on the gym floor
function gymCirc(b, c, vn, nx, ny) {
  if (c.kind === 'rep') repHit(b, c.id, vn);
  else if (c.kind === 'chalk') chalkHit(b, vn);
  else if (c.kind === 'kbguy') kbGuyHit(b, vn);
}
function repHit(b, i, vn) {
  if (vn > -60 || BENCH.cool[i] > 0) return;
  BENCH.cool[i] = .18; BENCH.flash[i] = .3; SFX.clank(); vibrate(10); shake(2);
  const [x, y] = BENCH.plates[i]; burst(x, y, 6, ['#ffffff', '#c9ccd8'], 70, 0, .3);
  if (G.mode !== 'play') return;
  attShot('BENCH');
  G.reps++; addScore(500 * Math.min(10, G.reps), x, y - 14);
  if (G.reps >= 10) {
    G.reps = 0; G.prs++; addScore(20000 * G.prs, BENCH.x, BENCH.y - 30); cap('BENCH PR', '🏋️', '#ffe100', 1.15, 1.8); SFX.airhorn(); flash(.2);
    tvMsg('NEW PR!', '#ffe100', 2.2, 'bench ' + (225 + 90 * G.prs) + ' lb'); say(G.prs % 2 ? 'light weight baby' : 'yeah buddy', .4, .95);
  } else { tvMsg('REP ' + G.reps + '/10', '#fff', 1.2, pick(['one more', 'up up up', 'all you bro', 'drive', 'lock it out'])); if (G.reps === 9) float(BENCH.x, BENCH.y - 40, 'one more rep for a PR', '#ffe100'); }
}
// the chalk bucket: a hit throws a white cloud of chalk up into the air
function chalkHit(b, vn) {
  if (vn > -40 || CHALK.cool > 0) return;
  CHALK.cool = .25; CHALK.flash = .4; SFX.whoosh(); addScore(300, CHALK.x, CHALK.y);
  // soft clouds, not specks: a few big puffs that billow up, spread and fade
  const n = 7 + Math.min(5, (-vn / 120) | 0);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + rnd(-1.2, 1.2), v = rnd(40, 110);
    CHALK.puffs.push({ x: CHALK.x + rnd(-5, 5), y: CHALK.y - 6 + rnd(-3, 3), vx: Math.cos(a) * v + b.vx * .08, vy: Math.sin(a) * v, r0: rnd(5, 9), r1: rnd(20, 34), t: 0, life: rnd(1.3, 2.1), k: rnd(.4, .7) });
  }
  if (CHALK.puffs.length > 40) CHALK.puffs.splice(0, CHALK.puffs.length - 40);
  if (Math.random() < .35) float(CHALK.x, CHALK.y - 24, pick(['chalk up', 'chalk cloud', 'who spilled the chalk', 'grip secured', 'clean up your chalk']), '#fff');
}
// START: a PR attempt. The TV loads the next PR weight and shows three referee lights. Each light is one shot,
// named on the TV, with a timer: make it and that light goes white, run out of time and it goes red.
// Two whites is a GOOD LIFT and banks the PR (the next attempt is heavier); two reds is NO LIFT
function startHit(b) {
  if (G.mode !== 'play') return;
  START.flash = .5; SFX.lane();
  if (G.att || G.attCool > 0) { addScore(250, START.x, START.y); return; }
  G.att = { lb: G.prLb, lights: [], shot: null, t: PR_TIME, done: 0, last: '' }; G.tvMsg = null;
  attNext(); SFX.airhorn(); cap('PR ATTEMPT: ' + G.prLb + ' LB', '🏋️', '#ffe100', 1.05, 1.6); say('light weight baby', .4, .95);
  float(START.x, START.y - 16, 'load the bar', '#ffe100');
}
function attNext() {
  const A = G.att, opts = PR_SHOTS.filter(p => p[0] !== A.last);
  A.shot = opts[(Math.random() * opts.length) | 0]; A.last = A.shot[0]; A.t = PR_TIME;
  if (A.shot[0] === 'LEG DAY') RAMPS[0].lit = Math.max(RAMPS[0].lit, PR_TIME);
  if (A.shot[0] === 'BULK') RAMPS[1].lit = Math.max(RAMPS[1].lit, PR_TIME);
}
function attShot(k) {
  const A = G.att; if (!A || A.done || !A.shot || A.shot[0] !== k || G.mode !== 'play') return;
  A.lights.push(1); SFX.win(); addScore(5000, TV.x, TV.y - 30); float(TV.x, TV.y - 40, 'white light', '#ffffff'); attCheck();
}
function attCheck() {
  const A = G.att, w = A.lights.filter(x => x).length, r = A.lights.length - w;
  if (w >= 2) {
    A.done = 1; A.endT = 2.6; G.attCool = 3; G.prs++; G.liftsGood++; const pay = 20000 + 5000 * G.liftsGood;
    addScore(pay, TV.x, TV.y - 30); cap('GOOD LIFT! ' + A.lb + ' LB PR', '⚪⚪', '#ffffff', 1.15, 2); SFX.airhorn(); flash(.2); shake(4);
    say(G.liftsGood % 2 ? 'yeah buddy' : 'light weight baby', .4, .95); G.prLb += 20;
  } else if (r >= 2) {
    A.done = 1; A.endT = 2.6; G.attCool = 3; SFX.lose(); addScore(1000, TV.x, TV.y - 30);
    cap('NO LIFT', '🔴🔴', '#ff4d4d', 1.15, 1.8); float(TV.x, TV.y - 40, pick(['ego lift', 'depth bro', 'failed the lockout', 'need a spotter', 'try 5 lb less']), '#ffb0b0');
  } else attNext();
}
function attTick(dt) {
  const A = G.att; if (!A) return;
  if (A.done) { A.endT -= dt; if (A.endT <= 0) G.att = null; return; }
  if (G.mode !== 'play') return;
  const t0 = A.t; A.t -= dt;
  if (A.t < 4 && Math.ceil(A.t) !== Math.ceil(t0)) SFX.tick(.6);
  if (A.t <= 0) { A.lights.push(0); SFX.lose(); float(TV.x, TV.y - 40, 'red light', '#ff6b6b'); attCheck(); }
}
// LUNK ALARM mode: the LUNK target under the alarm drops, the lights go down to a purple glow, the alarm's beacon
// sweeps the gym, every point is doubled, and each ramp in the mode pays the LUNK CLIMB jackpot, which climbs each time
const LUNK_TIME = 22;
function lunkHit(b, vn) {
  if (vn > -25 || !LUNKT.s.on) return;
  LUNKT.s.on = false; LUNKT.fall = .001; SFX.clank(); shake(4); vibrate(18);
  burst(LUNKT.x, LUNKT.y - DK, 10, ['#b46bff', '#ff4040', '#ffffff'], 80, 0, .5);
  if (G.mode !== 'play') { LUNKT.resetT = 3; return; }
  addScore(5000, LUNKT.x, LUNKT.y);
  G.lunkT = LUNK_TIME; G.lunkPot = 15000; G.lunkShots = 0; G.lunkWhoop = 2.6; G.alarmT = 0;
  SFX.siren(); cap('LUNK ALARM', '🚨', '#c58bff', 1.25, 2.2); tvMsg('LUNK ALARM', '#ff4040', 2.6, 'double aura · ramps climb');
  float(LUNKT.x - 20, LUNKT.y - 30, pick(['who dropped the deadlift', 'GRUNT DETECTED', 'too much chalk', 'lunk spotted']), '#e0c8ff');
  setTimeout(() => G.lunkT > 0 && cap('2X AURA · HIT THE RAMPS', '💜', '#c58bff', 1, 1.5), 1300);
}
function lunkShot(R) {
  if (!(G.lunkT > 0) || G.mode !== 'play') return;
  G.lunkShots++; const e = R.pts[R.pts.length - 1]; addScore(G.lunkPot, e[0], e[1] - 30);
  cap('LUNK CLIMB ' + (G.lunkPot / 1000) + 'K', '🧗', '#c58bff', 1.05, 1.3); SFX.win(); G.lunkPot += 10000; G.lunkT = Math.min(LUNK_TIME, G.lunkT + 3);
}
function lunkTick(dt) {
  if (LUNKT.fall > 0 && LUNKT.fall < 1) LUNKT.fall = Math.min(1, LUNKT.fall + dt * 4);
  if (G.lunkT > 0) {
    G.lunkT -= dt; G.lunkWhoop -= dt;
    if (G.lunkWhoop <= 0) { G.lunkWhoop = 2.6; tone(620, 940, .3, 'sawtooth', .022); tone(940, 620, .3, 'sawtooth', .022, .3); }
    if (G.lunkT <= 0 || G.mode !== 'play') {
      G.lunkT = 0; LUNKT.resetT = 6;
      if (G.mode === 'play') { cap('LUNK ALARM OFF · ' + G.lunkShots + ' CLIMBS', '🚨', '#c58bff', 1, 1.5); SFX.oneDown(); }
    }
  } else if (LUNKT.resetT > 0) { LUNKT.resetT -= dt; if (LUNKT.resetT <= 0) { LUNKT.s.on = true; LUNKT.fall = 0; } }
}
// the kettlebell swinger: the bell swings toward the middle and back; it bats the ball, and the guy is a fixed post
function kbStep(dt) {
  KB.ph += KB.w * dt; const s = Math.sin(KB.ph), c = Math.cos(KB.ph), d = KB.L0 + KB.A * (1 + s) / 2;
  KB.x = KB.px + KB.dx * d; KB.y = KB.py + KB.dy * d;
  const v = KB.A * KB.w * c / 2; KB.vx = KB.dx * v; KB.vy = KB.dy * v;
}
kbStep(0);
// the speed bag: a stiff spring with stops at the rebound board, so a hit rattles it back and forth a few times
// (ta-ka-ta) before it settles. It only moves out from the wall and back, never far enough in to pin the ball
function sbStep(dt) {
  const K = 420, C = 1.5;
  SB.v += (-K * SB.d - C * SB.v) * dt; SB.d += SB.v * dt;
  if (SB.d < SB.lo) { SB.d = SB.lo; if (SB.v < 0) { if (SB.v < -30) sbRattle(); SB.v = -SB.v * .85; } }
  if (SB.d > SB.hi) { SB.d = SB.hi; if (SB.v > 0) { if (SB.v > 30) sbRattle(); SB.v = -SB.v * .85; } }
  SB.wob *= Math.exp(-4 * dt);
  SB.x = SB.px + SB.d; SB.y = SB.py; SB.vx = SB.v; SB.vy = 0;
}
function sbRattle() {
  SB.rattles++; SB.flash = .1; SFX.rattle();
  if (G.mode === 'play') addScore(200, SB.x, SB.y - 12);
}
function sbTouch(b, R0) {
  const ex = b.x - SB.x, ey = b.y - SB.y, d2 = ex * ex + ey * ey, R = R0 + SB.r;
  if (d2 >= R * R) return;
  const d = Math.sqrt(d2) || 1e-4, nx = ex / d, ny = ey / d;
  const close = (b.vx - SB.vx) * nx + (b.vy - SB.vy) * ny, jab = SB.v * nx;
  const vn = resolve(b, nx, ny, R - d, .55, SB.vx, SB.vy, .002); squash(b, vn, nx, ny);
  if (close < -25) sbHit(b, -close, nx, jab);
}
function sbHit(b, sp, nx, jab) {
  SB.v -= nx * Math.min(260, sp); SB.wob = Math.min(3, sp / 70);
  if (SB.cool > 0) return;
  SB.cool = .15; SB.flash = .25; SB.hits++; SFX.rattle(); vibrate(8); burst(SB.x, SB.y, 5, ['#ff4a4a', '#ffffff'], 60, 0, .3);
  attShot('SPEED');
  if (jab > 40) { addScore(2500, SB.x, SB.y - 16); float(SB.x + 6, SB.y - 22, pick(['jab!', 'counterpunch', 'it hit back', 'one-two']), '#ffe100'); }
  else addScore(1000, SB.x, SB.y - 16);
  SB.flurry = G.time - SB.flurryT < 3 ? SB.flurry + 1 : 1; SB.flurryT = G.time;
  if (SB.flurry === 4) { addScore(15000, SB.x, SB.y - 30); cap('SPEED BAG FLURRY', '🥊', '#ff4a4a', 1.05, 1.6); SFX.airhorn(); tvMsg('FLURRY', '#ff4a4a', 1.8, 'hands too fast'); }
}
SFX.rattle = () => { for (let i = 0; i < 3; i++) { noise(.03, .28, 'bandpass', 900, 600, 3, i * .055); tone(170, 110, .04, 'square', .035, i * .055); } };
function gymMoving(b, R0) {
  sbTouch(b, R0);
  const ex = b.x - KB.x, ey = b.y - KB.y, d2 = ex * ex + ey * ey, R = R0 + KB.r;
  if (d2 >= R * R) return;
  const d = Math.sqrt(d2) || 1e-4, nx = ex / d, ny = ey / d;
  const vn = resolve(b, nx, ny, R - d, .6, KB.vx, KB.vy, .002); squash(b, vn, nx, ny);
  kbHit(b, vn, nx * KB.vx + ny * KB.vy);
}
function kbHit(b, vn, push) {
  if (KB.cool > 0) return;
  KB.cool = .2; KB.flash = .3; SFX.clank(); vibrate(10); burst(KB.x, KB.y, 6, ['#c9ccd8', '#ffffff'], 70, 0, .3);
  if (G.mode !== 'play') return;
  KB.swings++; attShot('KB');
  if (push > 15) { addScore(2500, KB.x, KB.y - 16); float(KB.x - 10, KB.y - 22, pick(['hip hinge', 'snap the hips', 'swing it', 'HIIT']), '#ffe100'); }
  else addScore(800, KB.x, KB.y - 16);
  if (KB.swings % 10 === 0) { addScore(10000 + 1000 * KB.swings, KB.x, KB.y - 30); cap(KB.swings + ' KETTLEBELL SWINGS', '🔔', '#ffe100', 1.05, 1.6); SFX.airhorn(); tvMsg(KB.swings + ' SWINGS', '#ffe100', 1.8, 'posterior chain on fire'); }
}
function kbGuyHit(b, vn) {
  if (vn > -60 || KB.guyCool > 0 || G.mode !== 'play') return;
  KB.guyCool = .8; addScore(300, KB.px, KB.py - 14);
  float(KB.px - 16, KB.py - 20, pick(['bro is swinging in the walkway', 'watch the bell', 'personal space bro', 'he films every set', 'ok kettlebell guy']), '#d9e6ff');
}
// the walking treadmill: a ball on the belt is pulled along with it, sideways. Each ride flips the belt and counts steps
function gymTread(b, dt) {
  const T = TREAD, on = b.x > T.x0 && b.x < T.x1 && b.y > T.y0 && b.y < T.y1 && !b.ramp;
  if (on) {
    const bv = T.dir * T.v * (1 + Math.min(1.5, T.rides * .08));
    b.vx += (bv - b.vx) * Math.min(1, 5 * dt);
    T.steps += Math.abs(bv) * dt * .4;
  }
  if (b !== balls[0]) return;
  if (on && !T.inside && G.mode === 'play') {
    T.rides++; T.flash = .4; SFX.whoosh(); attShot('TREAD'); addScore(600, b.x, T.y0 - 6);
    float(b.x, T.y0 - 10, pick(['walking pad', '12-3-30', 'zone 2', 'incline walk', 'cardio is a lie', '10k steps']), '#7fe8ff');
    if (T.rides % 8 === 0) { addScore(8000, 218, T.y0 - 20); cap('12-3-30 COMPLETE', '🚶', '#7fe8ff', 1, 1.6); tvMsg('INCLINE ' + (12 + T.rides / 8 | 0), '#7fe8ff', 1.8, 'speed 3, 30 min'); }
  }
  if (!on && T.inside) T.dir = -T.dir;
  T.inside = on;
}
function neverSkip() {
  G.neverT = 20; RAMPS[0].lit = 20; addScore(7500, 218, 240);
  cap('NEVER SKIP LEG DAY MODE', '🦵🔥', '#39ff14', 1.1, 2); SFX.airhorn(); say('never skip leg day', .5, .9); shake(5); chromaT = .25;
}
function plateHit(n, b) {
  const down = NPCS.filter(q => !q.s.on).length;
  addScore(750, 80, n.y); SFX.clank(); shake(3); vibrate(14); attShot('DEADLIFT');
  burst(66, n.y, 8, ['#2a2a30', '#d8d8e0', '#fff'], 60, 160, .5);
  float(96, n.y - 12, ['one plate', 'two plates', 'three plates'][down - 1] || 'plate', '#ddd');
  if (down === 3) {
    G.plates++; G.npcReset = 2.2; addScore(7500 * Math.min(4, G.plates), 100, 290); tvMsg('DEADLIFT', '#ffe100', 2, '3 plates pulled'); flash(.25); SFX.airhorn();
    cap(G.plates % 2 ? 'LIGHT WEIGHT BABY!' : 'JUST A PEANUT!', '🏋️', '#ffe100', 1.15, 1.6);
    setTimeout(() => cap('YEAH BUDDY!', '💪', '#ff5a3c', 1.1, 1.4), 650);
    say(G.plates % 2 ? 'light weight baby' : 'yeah buddy', .4, .95);
    if (G.plates >= 3) float(110, 340, 'ego lift: PR or ER', '#ff8a8a');
  }
}
function stareHit(st) {
  G.stares++; addScore(1500, 80, st.y); SFX.lane();
  if (G.stares % 3 === 0) cap('STARED FOR TOO LONG', '👀', '#ff8fd0', 1, 1.5);
  else float(90, st.y - 14, pick(['is he mirin?', 'locked eyes in the mirror', 'awkward', 'gym crush spotted', 'he thinks you\'re mirin', '👀']), '#ffb3e0');
}
function mirrorHit(st) {
  G.selfies++; addScore(2000, 390, st.y); SFX.shutter(); flash(.25);
  if (G.selfies % 3 === 0) { cap('POSTED IT. 2 LIKES', '📸', '#fff', 1, 1.5); addScore(5000, 390, st.y); }
  else cap(pick(['MIRROR SELFIE', 'DOING IT FOR THE GRAM', 'PUMP COVER OFF', 'FLEX BETWEEN SETS']), '📸', '#fff', .95, 1.3);
}
function wagmi() {
  G.wagmi++; G.shuffleT = 8; SFX.shuffle();
  cap("WE'RE ALL GONNA MAKE IT BRUH", '🙌', '#ffe100', 1.15, 2.2); say("we're all gonna make it bruh", .45, .9);
  setTimeout(() => cap('GAINS x' + G.mult, '💪', '#ff4fd8', 1, 1.3), 1100);
  setTimeout(() => cap('U MIRIN?', '😤', '#7fe8ff', 1, 1.3), 2400);
}
function nattyOrNot(x, y) {
  cap('NATTY OR NOT?', '🧐', '#fff', 1, 1.3);
  setTimeout(() => float(x, y - 30, pick(['100% natty (trust)', 'fake natty', 'great genetics bro', 'just creatine bro', 'sleeper build']), '#ffe100'), 700);
}
function gruntCheck(b, vn) {
  if (G.gruntCool > 0 || G.mode !== 'play') return;
  G.gruntCool = 6; G.alarmT = 2.6; SFX.siren(); tvMsg('LUNK ALARM', '#ff4040', 2, 'no grunting'); cap('LUNK SIREN', '🚨', '#b46bff', 1, 1.4); float(b.x, b.y - 18, 'judgement free zone*', '#d9b8ff');
}
function gymTick(dt) {
  if (G.neverT > 0) { G.neverT -= dt; RAMPS[0].lit = Math.max(RAMPS[0].lit, .5); if (G.neverT <= 0 && G.mode === 'play') { G.jellyT = 8; cap('LEGS ARE JELLY', '🦵', '#fff', 1, 1.5); } }
  if (G.jellyT > 0) {   // jelly legs: the flippers wobble on purpose, and say so
    G.jellyT -= dt; G.jellyF = (G.jellyF || 0) - dt;
    if (G.jellyF <= 0 && G.mode === 'play') { G.jellyF = 1.4; float(FLIP[0].px + 22, FLIP[0].py - 22, 'jelly legs 🦵', '#ffd0f0'); float(FLIP[1].px - 22, FLIP[1].py - 22, 'jelly legs 🦵', '#ffd0f0'); }
  }
  for (const k of ['shuffleT', 'windowT', 'gruntCool', 'alarmT', 'attCool']) if (G[k] > 0) G[k] -= dt;
  KB.cool -= dt; KB.flash -= dt; KB.guyCool -= dt; TREAD.flash -= dt; SB.cool -= dt; SB.flash -= dt;
  TREAD.belt += TREAD.dir * TREAD.v * (1 + Math.min(1.5, TREAD.rides * .08)) * dt;
  attTick(dt); lunkTick(dt); kbStep(dt); sbStep(dt);
  BENCH.cool[0] -= dt; BENCH.cool[1] -= dt; BENCH.flash[0] -= dt; BENCH.flash[1] -= dt;
  CHALK.cool -= dt; CHALK.flash -= dt; START.flash -= dt;
  for (const p of CHALK.puffs) { p.t += dt; const d = Math.exp(-2.2 * dt); p.vx *= d; p.vy = p.vy * d - 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  CHALK.puffs = CHALK.puffs.filter(p => p.t < p.life);
  if (G.tvMsg) { G.tvMsg.t -= dt; if (G.tvMsg.t <= 0) G.tvMsg = null; }
  G.tvT = (G.tvT || 0) + dt; if (G.tvT > 4.2) { G.tvT = 0; G.tvI = ((G.tvI | 0) + 1) % GYM_TV.length; }
}
// the drain is a gym bag: on a drain its zipper pull runs across and zips it shut, then opens again
SFX.zip = () => { for (let i = 0; i < 12; i++) noise(.025, .22, 'bandpass', 2200 + i * 160, 2200 + i * 160, 4, i * .045); };
function drawBagZip() {
  const { x, y } = TOILET, fl = G.flushT > 0 ? G.flushT : 0; if (!fl) return;
  const k = Math.min(1, (1.4 - fl) / .6), w = 34, zx = x - w + 2 * w * k;
  g.save(); g.lineCap = 'round';
  g.strokeStyle = '#1a1b20'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - w, y + 2); g.lineTo(zx, y + 2); g.stroke();
  g.strokeStyle = '#c8ccd6'; g.lineWidth = 1.2; g.setLineDash([1.2, 1.4]); g.beginPath(); g.moveTo(x - w, y + 2); g.lineTo(zx, y + 2); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#e8ecf2'; g.strokeStyle = '#000'; g.lineWidth = .8; g.beginPath(); g.roundRect ? g.roundRect(zx - 2.4, y - 3, 4.8, 9, 1.5) : g.rect(zx - 2.4, y - 3, 4.8, 9); g.fill(); g.stroke();
  g.restore();
}
function jelly(f) { return G.jellyT > 0 ? Math.sin(G.time * 13 + f.side * 2) * .2 * Math.min(1, G.jellyT / 2) : 0; }
// the TV in the floor: a PR attempt with referee lights, a message, or the scrolling gym announcements
function drawGym() {
  const T = TV, x0 = T.x - T.w / 2, y0 = T.y - T.h / 2;
  g.save(); g.beginPath(); g.rect(x0, y0, T.w, T.h); g.clip();
  g.fillStyle = 'rgba(6,8,16,.82)'; g.fillRect(x0, y0, T.w, T.h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (G.att) {
    const A = G.att;
    g.font = `${T.h * .2}px ${FONT}`; g.fillStyle = '#ffe100'; { const t = 'PR ATTEMPT ' + A.lb + ' LB', w = g.measureText(t).width; if (w > T.w * .92) g.font = `${T.h * .2 * T.w * .92 / w}px ${FONT}`; g.fillText(t, T.x, y0 + T.h * .16); }
    for (let i = 0; i < 3; i++) {       // the three referee lights
      const lx = T.x + (i - 1) * T.w * .24, ly = T.y - T.h * .02, st = A.lights[i], cur = i === A.lights.length && !A.done;
      g.beginPath(); g.arc(lx, ly, T.h * .13, 0, 6.29);
      g.fillStyle = st === 1 ? '#ffffff' : st === 0 ? '#ff2a2a' : cur && Math.sin(G.time * 8) > 0 ? '#4a4a58' : '#22232c'; g.fill();
      g.lineWidth = 1.2; g.strokeStyle = '#8a8c99'; g.stroke();
      if (st === 1 || st === 0) glow(lx, ly, T.h * .3, st ? 'rgba(255,255,255,.5)' : 'rgba(255,40,40,.5)');
    }
    g.font = `${T.h * .16}px ${FONT}`;
    if (A.done) { const good = A.lights.filter(x => x).length >= 2; g.fillStyle = good ? '#ffffff' : '#ff6b6b'; g.fillText(good ? 'GOOD LIFT' : 'NO LIFT', T.x, T.y + T.h * .33); }
    else { g.fillStyle = A.t < 4 && Math.sin(G.time * 12) > 0 ? '#ff6b6b' : '#ffffff'; const tx = 'HIT ' + A.shot[1].toUpperCase() + ' · ' + Math.ceil(A.t) + 'S', tw = g.measureText(tx).width;
      if (tw > T.w * .94) g.font = `${T.h * .16 * T.w * .94 / tw}px ${FONT}`; g.fillText(tx, T.x, T.y + T.h * .33); }
  } else if (G.tvMsg) {
    const M = G.tvMsg;
    g.font = `${T.h * .4}px ${FONT}`; const fw = g.measureText(M.text).width; if (fw > T.w * .92) g.font = `${T.h * .4 * T.w * .92 / fw}px ${FONT}`;
    g.fillStyle = M.col; g.shadowColor = M.col; g.shadowBlur = 6;
    g.fillText(M.text, T.x, T.y - (M.sub ? T.h * .1 : 0)); g.shadowBlur = 0;
    if (M.sub) { g.font = `${T.h * .17}px ${FONT}`; const sw = g.measureText(M.sub.toUpperCase()).width; if (sw > T.w * .92) g.font = `${T.h * .17 * T.w * .92 / sw}px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(M.sub.toUpperCase(), T.x, T.y + T.h * .3); }
  } else {
    const tv = GYM_TV[G.tvI | 0] || GYM_TV[0], k = (G.tvT || 0) / 4.2;
    g.font = `${T.h * .34}px ${FONT}`; g.textAlign = 'left';
    const tw = g.measureText(tv).width, x = T.x + T.w / 2 - k * (T.w + tw) * 1.15;
    g.fillStyle = '#ffffff'; g.fillText(tv, x, T.y - T.h * .08);
    g.textAlign = 'center'; g.font = `${T.h * .16}px ${FONT}`; g.fillStyle = Math.sin(G.time * 5) > 0 ? '#ffe100' : 'rgba(255,225,0,.4)';
    g.fillText('HIT START FOR A PR ATTEMPT', T.x, T.y + T.h * .32);
  }
  g.globalAlpha = .12; g.fillStyle = '#000'; for (let y = y0; y < y0 + T.h; y += 2) g.fillRect(x0, y, T.w, 1); g.globalAlpha = 1;   // scanlines
  g.restore();
  if (START.flash > 0 || (!G.att && G.attCool <= 0 && Math.sin(G.time * 6) > .3)) glow(START.x, START.y, 16, 'rgba(255,225,60,.5)');
  BENCH.plates.forEach(([x, y], i) => { if (BENCH.flash[i] > 0) glow(x, y, 22, 'rgba(255,255,255,.45)'); });
  if (CHALK.flash > 0) glow(CHALK.x, CHALK.y, 24, 'rgba(255,255,255,.5)');
  // the LUNK target, a red sign under the alarm; it folds down flat when it's hit
  if (LUNKT.fall < 1) {
    const f = LUNKT.fall;
    g.save(); g.translate(LUNKT.x, LUNKT.y - DK); g.rotate(Math.atan2(8, 24)); g.scale(1, 1 - f * .85); g.globalAlpha = 1 - f * .4;
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-13, -3, 27, 9);
    g.fillStyle = '#d4202a'; g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.rect(-13, -5, 26, 9); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.font = `7px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LUNK', 0, -.5);
    g.restore();
    if (Math.sin(G.time * 3) > .6 && !(G.lunkT > 0)) glow(LUNKT.x, LUNKT.y - DK, 18, 'rgba(255,60,60,.4)');
  }
  // the PR attempt's shot glows where it is
  if (G.att && !G.att.done && Math.sin(G.time * 7) > 0) {
    const k = G.att.shot[0], P = k === 'BENCH' ? BENCH.plates : k === 'KB' ? [[KB.x, KB.y]] : k === 'DEADLIFT' ? [[70, 290]] : k === 'TREAD' ? [[218, 401]] : k === 'SPEED' ? [[SB.x, SB.y]] : [];
    for (const [x, y] of P) glow(x, y, 26, 'rgba(255,255,255,.55)');
  }
  // the treadmill belt: slats roll with the belt, and the console reads the pace
  { const T = TREAD, sp = 7, o = ((T.belt % sp) + sp) % sp;
    g.save(); g.beginPath(); g.rect(T.x0, T.y0 + 2, T.x1 - T.x0, T.y1 - T.y0 - 4); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1;
    for (let x = T.x0 - sp + o; x < T.x1 + sp; x += sp) { g.beginPath(); g.moveTo(x, T.y0 + 2); g.lineTo(x, T.y1 - 2); g.stroke(); }
    g.fillStyle = 'rgba(127,232,255,.75)'; g.font = `5px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) { const ax = T.x0 + (T.x1 - T.x0) * (i + .5) / 3 + (o - sp / 2) * T.dir * .6; g.fillText(T.dir > 0 ? '›' : '‹', ax, (T.y0 + T.y1) / 2); }
    g.restore();
    if (T.flash > 0) glow(218, (T.y0 + T.y1) / 2, 40, 'rgba(127,232,255,.35)'); }
  if (KB.flash > 0) glow(KB.x, KB.y, 20, 'rgba(255,255,255,.45)');
  if (SB.flash > 0) glow(SB.x, SB.y, 16, 'rgba(255,90,90,.5)');
  // shuffle lights after G-A-I-N-S
  if (G.shuffleT > 0 && !chill) {
    const a = Math.min(1, G.shuffleT / 2);
    ['rgba(255,60,90,.18)', 'rgba(255,255,255,.14)', 'rgba(255,200,60,.16)'].forEach((c, i) => {
      const t = G.time * 2.2 + i * 2.1, bx = 218 + Math.sin(t) * 170, by = 330 + Math.cos(t * 1.3) * 200;
      glow(bx, by, 90, c, a);
    });
  }
  if (G.neverT > 0 && Math.sin(G.time * 10) > 0) glow(140, 470, 30, 'rgba(80,255,80,.5)');
}
// drawn over the ramps: the lunk alarm's light spins, and the chalk clouds billow
function drawGymTop() {
  if (G.lunkT > 0) drawLunkMode();
  if (G.alarmT > 0) { const a = G.time * 9; glow(LUNK.x + Math.cos(a) * 10, LUNK.y - DK - 2 + Math.sin(a) * 4, 40, 'rgba(255,40,30,.7)'); glow(LUNK.x, LUNK.y - DK - 2, 18, 'rgba(255,90,60,.9)'); }
  // chalk clouds: soft round puffs that grow and fade
  for (const p of CHALK.puffs) {
    const k = p.t / p.life, r = p.r0 + (p.r1 - p.r0) * (1 - (1 - k) * (1 - k)), a = p.k * (k < .15 ? k / .15 : 1) * (1 - k) * (1 - k);
    const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.45, `rgba(250,250,248,${a * .7})`); gr.addColorStop(1, 'rgba(245,245,242,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.29); g.fill();
  }
}
// LUNK ALARM mode: the gym goes dark purple, the alarm's two beams sweep round, and the balls glow so they stay easy to see
function drawLunkMode() {
  const k = Math.min(1, (LUNK_TIME - G.lunkT) / .5, G.lunkT / .8, 1), ax = LUNK.x, ay = LUNK.y - DK - 2, a0 = G.time * 2.6, R = 560;
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = `rgb(${255 - 125 * k | 0},${255 - 165 * k | 0},${255 - 60 * k | 0})`; g.fillRect(X_MIN, Y_MIN, VIEW_W, Y_MAX - Y_MIN);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = `rgba(70,20,120,${.16 * k})`; g.fillRect(X_MIN, Y_MIN, VIEW_W, Y_MAX - Y_MIN);
  for (const [off, col] of [[0, '255,50,70'], [Math.PI, '150,90,255']]) {
    const a = a0 + off, gr = g.createRadialGradient(ax, ay, 4, ax, ay, R);
    gr.addColorStop(0, `rgba(${col},${.6 * k})`); gr.addColorStop(.5, `rgba(${col},${.22 * k})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(ax, ay); g.arc(ax, ay, R, a - .3, a + .3); g.closePath(); g.fill();
  }
  g.restore();
  glow(ax, ay, 26, `rgba(255,70,70,${.9 * k})`); glow(ax, ay, 60, `rgba(190,110,255,${.4 * k})`);
  // the lit ramps' mouths and the PR shot still read through the dark
  for (const Rm of RAMPS) if (Rm.lit > 0 && Rm.mx0 !== undefined) glow((Rm.mx0 + Rm.mx1) / 2, Rm.my, 28, `rgba(255,230,120,${.45 * k})`);
  for (const b of balls) { glow(b.x, b.y - (b.ramp ? b.z : floorZ(b.x, b.y)) * TILT, b.r * 3.2, `rgba(225,200,255,${.55 * k})`); drawBall3D(b); }
}
function drawGymHud(L, T) {
  if (G.lunkT > 0) outlined(cg, 'LUNK ALARM ' + Math.ceil(G.lunkT) + 's · 2X', L, T + 78 * u, 12 * u, '#d9b8ff', 'left', FONT, .25);
  if (G.skipped > 0) outlined(cg, 'LEG DAYS SKIPPED: ' + G.skipped, L, T + 46 * u, 13 * u, '#ff6b6b', 'left', FONT, .25);
  else if (G.legDay) outlined(cg, 'LEG DAY DONE', L, T + 46 * u, 13 * u, '#39ff14', 'left', FONT, .25);
  if (G.creatine > 0) outlined(cg, 'CREATINE ' + Math.min(G.creatine, 25) + 'g', L, T + 62 * u, 11 * u, '#e8e8ff', 'left', FONT, .25);
}
