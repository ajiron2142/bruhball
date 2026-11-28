// ================= gym table rules (injected by tools/make-gym.py) =================
// A parody of internet gym culture. Every character is original: Sir Lightweight (the screaming mega champ),
// the Aesthetic Prince (the marble statue in front of the sunset), Chicken Legs Chad (never trains legs). No real people.
const GYM_TV = [
  'RERACK YOUR WEIGHTS', 'WIPE DOWN THE BENCH', 'NO CURLS IN THE SQUAT RACK', 'MONDAY IS INTERNATIONAL CHEST DAY',
  'PLANET CHILLNESS: LUNK SIREN ARMED', 'ANABOLIC WINDOW CLOSES IN 29:59', 'BROSCIENCE CERTIFIED', 'MEAL PREP SUNDAY: 21 CONTAINERS',
  'CHICKEN AND RICE AGAIN', 'HOW MANY DAYS IN A WEEK?', 'WINTER ARC STARTS NOW', "SORRY CAN'T, GYM", 'THE GYM IS MY THERAPY',
  'BRO SPLIT: ARMS AGAIN', 'GYMSHORK SEAMLESS FIT SALE', 'SIGMA GRINDSET: COLD PLUNGE 4AM', 'CRUSHFIT: THEY WILL TELL YOU',
  'BENCH 3: PHONE GUY, 20 MIN', 'SHAKER SMELL REPORTED IN LOT B', 'ACTUALLY BRO, YOUR FORM...', 'DO I HAVE POTENTIAL? 18 Y/O 140 LB',
  'CURLS FOR THE GIRLS', 'QUARTER SQUAT PR (SURE)', 'WE GO JIM', '5AM CLUB: NOBODY TALKS', 'NEW YEAR NEW ME (EMPTY BY FEB)',
  'FILLING THE SLEEVES', 'FULL GEAR FOR A 10 LB CURL', 'ONE MORE REP (x5)', 'CARDIO KILLS GAINS (IT DOES NOT)', 'NEVER SKIP LEG DAY',
  "WE'RE ALL GONNA MAKE IT BRUH", 'U MIRIN BRAH?', 'CHECK YOUR EGO', 'SLEEPER BUILD SEASON', 'DIRTY BULK: PIZZA IS CARBS',
];
const LEG_EXCUSES = ['legs are tomorrow', 'my knee is acting up', 'running is leg day', 'I play soccer, legs are fine', 'leg day? I do cardio', 'jeans won\'t fit', 'legs are genetic bro', 'saving legs for summer'];
function gymReset() {
  Object.assign(G, { legDay: false, skipped: 0, legDays: 0, neverT: 0, jellyT: 0, cardio: 0, crush: 0, creatine: 0, plates: 0, wagmi: 0,
    shuffleT: 0, stares: 0, selfies: 0, windowT: 0, treadT: 0, treadMsg: 0, tvT: 0, tvI: (Math.random() * GYM_TV.length) | 0, gruntCool: 0 });
}
// the treadmill: a belt in the middle that drags the ball to the left
function treadmill(b, dt) {
  if (b.x < TREAD.x0 || b.x > TREAD.x1 || b.y < TREAD.y0 || b.y > TREAD.y1) return;
  b.vx += TREAD.push * dt;
  if (G.mode !== 'play') return;
  G.treadT += dt;
  if (G.treadT > 1.2 && G.treadMsg <= 0) {
    G.treadT = 0; G.treadMsg = 1.5; addScore(300, b.x, b.y);
    float(b.x, b.y - 16, pick(['going nowhere fast', 'cardio king', 'incline walk arc', 'hamster wheel', 'cardio kills gains', '12-3-30 bro']), '#7fe8ff');
  }
}
function cardio(b) {
  G.cardio++; const big = G.cardio % 3 === 0; addScore(big ? 6000 : 1500, 40, 190); SFX.whoosh(); vibrate(12);
  burst(33, 200, 10, ['#7fe8ff', '#fff'], 70, -40, .7);
  if (big) cap('CARDIO? NEVER HEARD OF HER', '🏃', '#7fe8ff', 1, 1.6);
  else float(70, 170, pick(['cardio (ew)', 'stairmaster arc', 'zone 2 bro', 'one lap = 1 cal']), '#7fe8ff');
}
function crushfit(b) {
  G.crush++; const big = G.crush % 3 === 0; addScore(big ? 8000 : 1800, 400, 220); SFX.whoosh(); vibrate(12);
  burst(408, 230, 10, ['#ff5a3c', '#ffd23a', '#fff'], 70, -40, .7);
  if (big) { cap('JOINED THE CRUSHFIT CULT', '🤸', '#ff7a3c', 1, 1.8); SFX.airhorn(); G.saveT = Math.max(G.saveT, 6); G.saveUsed = false; float(360, 240, 'ball save on', '#39ff14'); }
  else float(380, 210, pick(['did I mention I do CrushFit?', 'kip kip hooray', '21-15-9', 'box jumps', 'burpees for time', "it's not a cult"]), '#ffb08a');
}
function legDayDone(R, lit) {
  G.legDay = true; G.legDays++;
  const x3 = G.neverT > 0 ? 3 : 1; addScore(4000 * x3, 384, 540);
  if (G.neverT > 0) cap('LEG DAY x3', '🦵', '#39ff14', 1.1, 1.4);
  else cap(pick(['LEG DAY COMPLETE', 'NEVER SKIP LEG DAY', 'FRIENDS DON\'T SKIP LEGS', 'BELOW PARALLEL']), '🦵', lit ? '#ffe100' : '#39ff14', 1, 1.5);
  if (G.legDays % 3 === 0) { cap('POST LEG DAY WADDLE', '🐧', '#fff', .95, 1.6); G.jellyT = Math.max(G.jellyT, 6); }
}
function bulkDone(R, lit) {
  addScore(1500, 110, 300);
  float(120, 290, pick(['dirty bulk', 'see food diet', 'eat big lift big', 'pizza is carbs', 'bulking szn']), '#ffb84a');
}
function neverSkip() {
  G.neverT = 20; RAMPS[0].lit = 20; addScore(7500, 218, 240);
  cap('NEVER SKIP LEG DAY MODE', '🦵🔥', '#39ff14', 1.1, 2); SFX.airhorn(); say('never skip leg day', .5, .9); shake(5); chromaT = .25;
}
function plateHit(n, b) {
  const down = NPCS.filter(q => !q.s.on).length;
  addScore(750, 370, n.y); SFX.clank(); shake(3); vibrate(14);
  burst(380, n.y, 8, ['#2a2a30', '#d8d8e0', '#fff'], 60, 160, .5);
  float(352, n.y - 12, ['one plate', 'two plates', 'three plates'][down - 1] || 'plate', '#ddd');
  if (down === 3) {
    G.plates++; G.npcReset = 2.2; addScore(7500 * Math.min(4, G.plates), 340, 320); flash(.25); SFX.airhorn();
    cap(G.plates % 2 ? 'LIGHT WEIGHT BABY!' : 'JUST A PEANUT!', '🏋️', '#ffe100', 1.15, 1.6);
    setTimeout(() => cap('YEAH BUDDY!', '💪', '#ff5a3c', 1.1, 1.4), 650);
    say(G.plates % 2 ? 'light weight baby' : 'yeah buddy', .4, .95);
    if (G.plates >= 3) float(330, 360, 'ego lift: PR or ER', '#ff8a8a');
  }
}
function stareHit(st) {
  G.stares++; addScore(1500, 90, st.y); SFX.lane();
  if (G.stares % 3 === 0) cap('STARED FOR TOO LONG', '👀', '#ff8fd0', 1, 1.5);
  else float(100, st.y - 14, pick(['is he mirin?', 'locked eyes in the mirror', 'awkward', 'gym crush spotted', 'he thinks you\'re mirin', '👀']), '#ffb3e0');
}
function mirrorHit(st) {
  G.selfies++; addScore(2000, 360, st.y); SFX.shutter(); flash(.25);
  if (G.selfies % 3 === 0) { cap('POSTED IT. 2 LIKES', '📸', '#fff', 1, 1.5); addScore(5000, 360, st.y); }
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
  G.gruntCool = 6; SFX.siren(); cap('LUNK SIREN', '🚨', '#b46bff', 1, 1.4); float(b.x, b.y - 18, 'judgement free zone*', '#d9b8ff');
}
function gymTick(dt) {
  if (G.neverT > 0) { G.neverT -= dt; RAMPS[0].lit = Math.max(RAMPS[0].lit, .5); if (G.neverT <= 0 && G.mode === 'play') { G.jellyT = 8; cap('LEGS ARE JELLY', '🦵', '#fff', 1, 1.5); } }
  if (G.jellyT > 0) {   // jelly legs: the flippers wobble on purpose, and say so
    G.jellyT -= dt; G.jellyF = (G.jellyF || 0) - dt;
    if (G.jellyF <= 0 && G.mode === 'play') { G.jellyF = 1.4; float(FLIP[0].px + 22, FLIP[0].py - 22, 'jelly legs 🦵', '#ffd0f0'); float(FLIP[1].px - 22, FLIP[1].py - 22, 'jelly legs 🦵', '#ffd0f0'); }
  }
  if (G.shuffleT > 0) G.shuffleT -= dt;
  if (G.windowT > 0) G.windowT -= dt;
  if (G.treadMsg > 0) G.treadMsg -= dt;
  if (G.gruntCool > 0) G.gruntCool -= dt;
  G.tvT = (G.tvT || 0) + dt; if (G.tvT > 4.2) { G.tvT = 0; G.tvI = ((G.tvI | 0) + 1) % GYM_TV.length; }
}
function jelly(f) { return G.jellyT > 0 ? Math.sin(G.time * 13 + f.side * 2) * .2 * Math.min(1, G.jellyT / 2) : 0; }
function drawGym() {
  // treadmill belt: slats sliding left
  const T = TREAD, w = T.x1 - T.x0, h = T.y1 - T.y0;
  g.save(); g.beginPath(); g.rect(T.x0, T.y0, w, h); g.clip();
  g.fillStyle = 'rgba(18,18,22,.55)'; g.fillRect(T.x0, T.y0, w, h);
  const off = (G.time * 46) % 12;
  g.strokeStyle = 'rgba(160,170,190,.28)'; g.lineWidth = 1.2;
  for (let x = T.x1 + 12 - off; x > T.x0 - 12; x -= 12) { g.beginPath(); g.moveTo(x, T.y0); g.lineTo(x, T.y1); g.stroke(); }
  g.restore();
  // gym TV: one announcement at a time, scrolling
  const tv = GYM_TV[G.tvI | 0] || GYM_TV[0], k = (G.tvT || 0) / 4.2, cx = TV.x, cy = TV.y;
  g.save(); g.beginPath(); g.rect(cx - TV.w / 2, cy - TV.h / 2, TV.w, TV.h); g.clip();
  g.font = `${TV.h * .5}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const tw = g.measureText(tv).width, x = cx + TV.w / 2 - k * (TV.w + tw) * 1.15;
  g.fillStyle = '#ff5ad8'; g.shadowColor = 'rgba(255,60,200,.9)'; g.shadowBlur = 5; g.fillText(tv, x, cy + 1);
  g.restore();
  // shuffle rave lights after G-A-I-N-S
  if (G.shuffleT > 0 && !chill) {
    const a = Math.min(1, G.shuffleT / 2);
    ['rgba(255,60,200,.22)', 'rgba(60,230,255,.22)', 'rgba(255,230,60,.2)'].forEach((c, i) => {
      const t = G.time * 2.2 + i * 2.1, bx = 218 + Math.sin(t) * 170, by = 330 + Math.cos(t * 1.3) * 200;
      glow(bx, by, 90, c, a);
    });
  }
  if (G.neverT > 0 && Math.sin(G.time * 10) > 0) glow(136, 322, 30, 'rgba(80,255,80,.5)');
}
function drawGymHud(L, T) {
  if (G.skipped > 0) outlined(cg, 'LEG DAYS SKIPPED: ' + G.skipped, L, T + 46 * u, 13 * u, '#ff6b6b', 'left', FONT, .25);
  else if (G.legDay) outlined(cg, 'LEG DAY DONE', L, T + 46 * u, 13 * u, '#39ff14', 'left', FONT, .25);
  if (G.creatine > 0) outlined(cg, 'CREATINE ' + Math.min(G.creatine, 25) + 'g', L, T + 62 * u, 11 * u, '#e8e8ff', 'left', FONT, .25);
}
