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
const SLOT_SYM = [['🦵', 'LEG'], ['💪', 'ARMS'], ['🏋️', 'CHEST'], ['🏃', 'CARDIO'], ['🏆', 'PR']];
function gymReset() {
  Object.assign(G, { legDay: false, skipped: 0, legDays: 0, neverT: 0, jellyT: 0, cardio: 0, crush: 0, creatine: 0, plates: 0, wagmi: 0,
    shuffleT: 0, stares: 0, selfies: 0, windowT: 0, tvT: 0, tvI: (Math.random() * GYM_TV.length) | 0, gruntCool: 0, alarmT: 0,
    reps: 0, prs: 0, slot: null, slotCool: 0, tvMsg: null, yogas: 0 });
}
// the TV shows one thing at a time: a message beats the scrolling announcements, the slots beat a message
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
function rampRule(R, lit) { if (R.name === 'LEG DAY') legDayDone(R, lit); else if (R.name === 'BULK') bulkDone(R, lit); }
function rampCap(R, lit) {
  if (R.name === 'BULK') cap('BULK SEASON' + (lit ? ' (LIT)' : ''), '🍕', lit ? '#ffe100' : '#ffb84a', .95, 1.2);
  else if (R.name === 'COOL DOWN') cap('COOL DOWN', '🧘', '#bfefff', .95, 1.1);
}
// LEG DAY drops the ball onto the deck, heading into the plate stacks
function deckDrop(b, R) {
  const P = R.pts, e = P[P.length - 1], q = P[P.length - 5], dx = e[0] - q[0], dy = e[1] - q[1], l = Math.hypot(dx, dy) || 1;
  b.x = e[0]; b.y = e[1]; b.vx = dx / l * 360; b.vy = dy / l * 360 + 40;
}
// the yoga ball: the COOL DOWN rail ends on top of it and the ball bounces off into the air, landing near the flippers
function yogaJump(b) {
  // lands in an inlane, so the jump feeds a flipper: across the table to the left one, or short to the right one
  const left = Math.random() < .5, x1 = (left ? 96 : 342) + rnd(-3, 3), y1 = 588, d = Math.hypot(x1 - b.x, y1 - b.y);
  b.air = { t: 0, T: .7 + d / 700, x0: b.x, y0: b.y, z0: b.z || 44, x1, y1, h: 50 + d * .12, out: left ? 1 : -1 }; b.vx = b.vy = 0; b.z = b.air.z0;
  YOGA.sq = 1; G.yogas++; SFX.boing(); vibrate(18); shake(3);
  if (G.mode === 'play') {
    addScore(3000, YOGA.x, YOGA.y - 30); emojiPuff(YOGA.x, YOGA.y - 20, '🧘', 1, 40);
    if (G.yogas % 3 === 0) { cap('YOGA BALL LAUNCH', '🚀', '#bfefff', 1.05, 1.5); addScore(9000, YOGA.x, YOGA.y - 50); }
    else float(YOGA.x - 30, YOGA.y - 40, pick(['BOING', 'core engaged', 'stability ball', 'namaste bro', 'balance training']), '#bfefff');
    tvMsg('BOING', '#bfefff', 1.2, 'stability ball launch');
  }
}
function airStep(b, dt) {
  const A = b.air; A.t += dt; const k = Math.min(1, A.t / A.T);
  b.x = A.x0 + (A.x1 - A.x0) * k; b.y = A.y0 + (A.y1 - A.y0) * k; b.z = A.z0 * (1 - k) + 4 * A.h * k * (1 - k);
  b.vx = (A.x1 - A.x0) / A.T; b.vy = (A.y1 - A.y0) / A.T;
  if (k >= 1) {
    b.air = null; b.z = 0; b.vx = A.out * 125; b.vy = 63;     // along the inlane, toward its flipper b.sq = .5; b.sqx = 0; b.sqy = 1;
    SFX.thock(.8); burst(b.x, b.y, 8, ['#ffffff', '#bfefff'], 70, 0, .35); shake(2);
  }
}
// the round things on the gym floor
function gymCirc(b, c, vn, nx, ny) {
  if (c.kind === 'rep') repHit(b, c.id, vn);
  else if (c.kind === 'chalk') chalkHit(b, vn);
  else if (c.kind === 'yoga' && vn < -80 && YOGA.cool <= 0) {
    YOGA.cool = .2; YOGA.sq = Math.min(1, -vn / 700); SFX.boing(.6); addScore(200, YOGA.x, YOGA.y);
    if (Math.random() < .2) float(YOGA.x, YOGA.y - 28, pick(['boing', 'bouncy', 'stability check', 'wobble']), '#bfefff');
  }
}
function repHit(b, i, vn) {
  if (vn > -60 || BENCH.cool[i] > 0) return;
  BENCH.cool[i] = .18; BENCH.flash[i] = .3; SFX.clank(); vibrate(10); shake(2);
  const [x, y] = BENCH.plates[i]; burst(x, y, 6, ['#ffffff', '#c9ccd8'], 70, 0, .3);
  if (G.mode !== 'play') return;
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
  burst(CHALK.x, CHALK.y - 6, 30, ['#ffffff', '#f4f2ec', '#e6e6e6', '#ffffff'], 110, -70, 1.6);
  if (Math.random() < .35) float(CHALK.x, CHALK.y - 24, pick(['chalk up', 'chalk cloud', 'who spilled the chalk', 'grip secured', 'clean up your chalk']), '#fff');
}
// START: the slots on the TV. Three reels; three of a kind pays out its lift, two of a kind pays a little
function startHit(b) {
  if (G.mode !== 'play') return;
  START.flash = .5; SFX.lane();
  if (G.slot || G.slotCool > 0) { addScore(250, START.x, START.y); return; }
  const r = Math.random(), win = (Math.random() * SLOT_SYM.length) | 0;
  let res = r < .25 ? [win, win, win] : r < .7 ? [win, win, (win + 1 + ((Math.random() * 4) | 0)) % 5] : [0, 1, 2].map(() => (Math.random() * 5) | 0);
  if (r >= .25 && r < .7) res = res.sort(() => Math.random() - .5);
  G.slot = { t: 0, res, stop: [1.1, 1.6, 2.1], done: false }; G.tvMsg = null; SFX.reel();
  float(START.x, START.y - 16, 'spin the slots', '#ffe100');
}
function slotPay() {
  const S = G.slot, [a, b2, c] = S.res; S.done = true; G.slotCool = 1.5;
  if (G.mode !== 'play') return;
  if (a === b2 && b2 === c) {
    const k = SLOT_SYM[a][1]; SFX.airhorn(); flash(.2);
    if (k === 'LEG') { RAMPS[0].lit = 12; addScore(10000, TV.x, TV.y - 30); cap('LEG DAY JACKPOT', '🦵', '#39ff14', 1.1, 1.8); tvMsg('LEG DAY LIT', '#39ff14', 2, 'shoot the left ramp'); }
    else if (k === 'ARMS') { if (!G.ev) startEvent('buff'); addScore(10000, TV.x, TV.y - 30); tvMsg('ARM DAY', '#ff9a5a', 2, 'flippers got buff'); }
    else if (k === 'CHEST') { addScore(15000, TV.x, TV.y - 30); cap('INTERNATIONAL CHEST DAY', '🏋️', '#ffe100', 1.05, 1.8); tvMsg('CHEST DAY', '#ffe100', 2, '+15,000'); }
    else if (k === 'CARDIO') { G.saveT = Math.max(G.saveT, 10); G.saveUsed = false; addScore(8000, TV.x, TV.y - 30); cap('BALL SAVE', '🏃', '#7fe8ff', 1, 1.6); tvMsg('CARDIO', '#7fe8ff', 2, 'ball save 10 s'); }
    else { addScore(25000, TV.x, TV.y - 30); cap('PR JACKPOT', '🏆', '#ffe100', 1.15, 2); if (balls.length < 3) spawnMulti(1); tvMsg('PR JACKPOT', '#ffe100', 2.2, 'spotter ball'); }
  } else if (a === b2 || b2 === c || a === c) { SFX.win(); addScore(5000, TV.x, TV.y - 30); tvMsg('TWO OF A KIND', '#fff', 1.6, '+5,000'); }
  else { SFX.lose(); addScore(1000, TV.x, TV.y - 30); tvMsg('NO GAINS', '#ff8a8a', 1.6, 'rest day'); }
}
function neverSkip() {
  G.neverT = 20; RAMPS[0].lit = 20; addScore(7500, 218, 240);
  cap('NEVER SKIP LEG DAY MODE', '🦵🔥', '#39ff14', 1.1, 2); SFX.airhorn(); say('never skip leg day', .5, .9); shake(5); chromaT = .25;
}
function plateHit(n, b) {
  const down = NPCS.filter(q => !q.s.on).length;
  addScore(750, 80, n.y); SFX.clank(); shake(3); vibrate(14);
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
  for (const k of ['shuffleT', 'windowT', 'gruntCool', 'alarmT', 'slotCool']) if (G[k] > 0) G[k] -= dt;
  BENCH.cool[0] -= dt; BENCH.cool[1] -= dt; BENCH.flash[0] -= dt; BENCH.flash[1] -= dt;
  CHALK.cool -= dt; CHALK.flash -= dt; YOGA.cool -= dt; YOGA.sq = Math.max(0, YOGA.sq - dt * 3); START.flash -= dt;
  if (G.slot) {
    const S = G.slot, t0 = S.t; S.t += dt;
    if (!S.done && ((S.t * 12) | 0) !== ((t0 * 12) | 0)) SFX.tick(.5);
    if (!S.done && S.t >= S.stop[2]) slotPay();
    if (S.t > S.stop[2] + 1.8) G.slot = null;
  }
  if (G.tvMsg) { G.tvMsg.t -= dt; if (G.tvMsg.t <= 0) G.tvMsg = null; }
  G.tvT = (G.tvT || 0) + dt; if (G.tvT > 4.2) { G.tvT = 0; G.tvI = ((G.tvI | 0) + 1) % GYM_TV.length; }
}
function jelly(f) { return G.jellyT > 0 ? Math.sin(G.time * 13 + f.side * 2) * .2 * Math.min(1, G.jellyT / 2) : 0; }
// the TV in the floor: the slots, a message, or the scrolling gym announcements
function drawGym() {
  const T = TV, x0 = T.x - T.w / 2, y0 = T.y - T.h / 2;
  g.save(); g.beginPath(); g.rect(x0, y0, T.w, T.h); g.clip();
  g.fillStyle = 'rgba(6,8,16,.82)'; g.fillRect(x0, y0, T.w, T.h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (G.slot) {
    const S = G.slot, cw = T.w / 3;
    for (let i = 0; i < 3; i++) {
      const cx = x0 + cw * (i + .5), stopped = S.t >= S.stop[i];
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.09)'; g.fillRect(x0 + cw * i + 1, y0 + 1, cw - 2, T.h - 2);
      const p = S.t * 9 + i * .37, roll = stopped ? 0 : p % 1, idx = stopped ? S.res[i] : ((p | 0) + i * 2) % 5;
      for (const [o, j] of [[0, idx], [-1, (idx + 1) % 5]]) {
        const yy = T.y + (o + roll) * T.h * .9;
        g.font = `${T.h * .38}px ${EMOJI}`; g.fillText(SLOT_SYM[j][0], cx, yy - T.h * .08);
        g.font = `${T.h * .17}px ${FONT}`; g.fillStyle = '#fff'; g.fillText(SLOT_SYM[j][1], cx, yy + T.h * .27);
      }
    }
    if (S.done) {
      const [a, b2, c] = S.res, three = a === b2 && b2 === c;
      g.strokeStyle = three ? '#ffe100' : '#fff'; g.lineWidth = 1.6; g.strokeRect(x0 + 2, y0 + 2, T.w - 4, T.h - 4);
      if (three && Math.sin(G.time * 16) > 0) glow(T.x, T.y, T.w * .7, 'rgba(255,225,0,.35)');
    }
  } else if (G.tvMsg) {
    const M = G.tvMsg;
    g.font = `${T.h * .4}px ${FONT}`; g.fillStyle = M.col; g.shadowColor = M.col; g.shadowBlur = 6;
    g.fillText(M.text, T.x, T.y - (M.sub ? T.h * .1 : 0)); g.shadowBlur = 0;
    if (M.sub) { g.font = `${T.h * .17}px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(M.sub.toUpperCase(), T.x, T.y + T.h * .3); }
  } else {
    const tv = GYM_TV[G.tvI | 0] || GYM_TV[0], k = (G.tvT || 0) / 4.2;
    g.font = `${T.h * .34}px ${FONT}`; g.textAlign = 'left';
    const tw = g.measureText(tv).width, x = T.x + T.w / 2 - k * (T.w + tw) * 1.15;
    g.fillStyle = '#ffffff'; g.fillText(tv, x, T.y - T.h * .08);
    g.textAlign = 'center'; g.font = `${T.h * .16}px ${FONT}`; g.fillStyle = Math.sin(G.time * 5) > 0 ? '#ffe100' : 'rgba(255,225,0,.4)';
    g.fillText('HIT START TO SPIN', T.x, T.y + T.h * .32);
  }
  g.globalAlpha = .12; g.fillStyle = '#000'; for (let y = y0; y < y0 + T.h; y += 2) g.fillRect(x0, y, T.w, 1); g.globalAlpha = 1;   // scanlines
  g.restore();
  if (START.flash > 0 || (!G.slot && G.slotCool <= 0 && Math.sin(G.time * 6) > .3)) glow(START.x, START.y, 16, 'rgba(255,225,60,.5)');
  BENCH.plates.forEach(([x, y], i) => { if (BENCH.flash[i] > 0) glow(x, y, 22, 'rgba(255,255,255,.45)'); });
  if (CHALK.flash > 0) glow(CHALK.x, CHALK.y, 24, 'rgba(255,255,255,.5)');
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
// drawn over the ramps: the lunk alarm's light spins, the yoga ball wobbles when it's hit
function drawGymTop() {
  if (G.alarmT > 0) { const a = G.time * 9; glow(LUNK.x + Math.cos(a) * 10, LUNK.y - DK - 2 + Math.sin(a) * 4, 40, 'rgba(255,40,30,.7)'); glow(LUNK.x, LUNK.y - DK - 2, 18, 'rgba(255,90,60,.9)'); }
  if (YOGA.sq > .05) {
    g.save(); g.globalAlpha = YOGA.sq * .6; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath();
    g.ellipse(YOGA.x, YOGA.y - YOGA.r * TILT, YOGA.r * (1 + YOGA.sq * .25), YOGA.r * (1 - YOGA.sq * .15), 0, 0, 6.29); g.stroke(); g.restore();
  }
}
function drawGymHud(L, T) {
  if (G.skipped > 0) outlined(cg, 'LEG DAYS SKIPPED: ' + G.skipped, L, T + 46 * u, 13 * u, '#ff6b6b', 'left', FONT, .25);
  else if (G.legDay) outlined(cg, 'LEG DAY DONE', L, T + 46 * u, 13 * u, '#39ff14', 'left', FONT, .25);
  if (G.creatine > 0) outlined(cg, 'CREATINE ' + Math.min(G.creatine, 25) + 'g', L, T + 62 * u, 11 * u, '#e8e8ff', 'left', FONT, .25);
}
