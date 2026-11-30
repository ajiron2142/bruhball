// Gym G (Bruh Barbell Club): its own rules on top of the core table (tools/layout-page.js puts this in the page before
// the table). Greybox only: no art yet.
//   MEET         the chalk bucket starts one: three attempts, each heavier (135, 225, 315 lb) on a shorter clock.
//                Opener: LIFT (the lamp between the barbell's plates). Second: SLED PUSH, then LIFT. Third: a pull-up
//                (THE RIG to the bar), then LIFT. All three is a MEET PR. A clock running out is NO LIFT: chalk up
//                again to retry that attempt. The best meet total is saved.
//   PULL-UPS     THE RIG drops the ball in the pull-up guy's belt: one rep. Every 3 reps is the HUNK ALARM: a second
//                ball, and every ramp and orbit pays a jackpot until one drains.
//   SPEED BAG    clearing the weight stack opens the bag's gate under the deck rail for one flurry.
//   SPOTTER      clearing the dumbbell rack relights it.
// What the player sees (Rebel's landscape pick, option B): a fan of arrows between the slings, one per main shot and
// aimed down its line, so the shots read while aiming with only the bottom of the table on screen. Gold is the meet's
// goal shot with a countdown ring, blue is the lit arrow, grey is off. A hairline timer runs along the top edge of the
// screen while a clock is live, and a ring counts down round the goal's real target up the table. The TV under the fan
// only reacts.
window.CORE_TABLE = (() => {
  let A = null;
  const S = {};
  const PR_KEY = 'bruhball-gym-g-meet';
  const REPS = 3;
  const ATTEMPTS = [{ lb: 135, t: 30, calls: ['LIFT'] }, { lb: 225, t: 26, calls: ['SLED PUSH', 'LIFT'] }, { lb: 315, t: 22, calls: ['PULL-UP BAR', 'LIFT'] }];
  // the fan: centre and radius, and each arrow's shot (its feat name) and where its line points
  const FAN_O = [218, 668], FAN_R = 118;
  const FAN = [['SLED', 'SLED PUSH', [49, 268]], ['RIG', 'THE RIG', [153, 440]], ['LIFT', 'LIFT', [158, 362]],
    ['CHALK', 'CHALK BUCKET', [252, 456]], ['BOX', 'BOX JUMP', [307, 290]], ['TIRE', 'TIRE FLIP', [387, 268]]].map((f, i) => {
    const a = (-42 + i * 16.8) * Math.PI / 180, x = FAN_O[0] + FAN_R * Math.sin(a), y = FAN_O[1] - FAN_R * Math.cos(a);
    const dx = f[2][0] - x, dy = f[2][1] - y, n = Math.hypot(dx, dy);
    return { short: f[0], name: f[1], x, y, ux: dx / n, uy: dy / n };
  });
  const GOLD = '#e0b100', GOLD_EDGE = '#8a6200', BLUE = '#1f9fc4', BLUE_EDGE = '#0d5f78', OFF = '#c9c7c0', OFF_EDGE = '#a3a19a';
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { return null; } };
  const tv = (msg, t = 2.6) => { S.tvMsg = msg; S.tvT = t; };
  function reset() {
    Object.assign(S, { reps: 0, multi: false, att: 0, pr: null, meet: 0, best: +(ls(PR_KEY) || 0) || 0, bag: false, tvMsg: '', tvT: 0, flash: 0, next: 0 });
    shutBag();
  }
  function shutBag() { if (!A) return; const B = A.SPRINGS.find(q => q.name === 'SPEED BAG'); if (B) B.hide = true; A.gate('BAG', false); S.bag = false; }
  function openBag() { const B = A.SPRINGS.find(q => q.name === 'SPEED BAG'); if (B) B.hide = false; A.gate('BAG', true); S.bag = true; tv('SPEED BAG OPEN'); A.SFX.win(); }
  // where the goal's real target sits up the table, for the ring that counts down round it
  function spot(name) {
    const R = A.RIDES.find(q => (q.label || q.name) === name);
    if (R) return R.orbit ? [(R.mx0 + R.mx1) / 2, R.my + 46, 20] : [(R.mx0 + R.mx1) / 2, R.my + 2, 20];
    const q = [...A.SCOOPS, ...A.ROLLS].find(q => (q.label || q.name) === name); if (q) return [q.x, q.y, (q.r || 9) + 7];
    return null;
  }
  const goal = () => S.pr ? S.pr.calls[S.pr.i] : null;
  const goalFan = () => { const k = goal(); return k === 'PULL-UP BAR' ? 'THE RIG' : k; };   // the rig is the way to the bar
  function startAttempt() {
    const P = ATTEMPTS[S.att]; S.pr = { calls: P.calls, i: 0, t: P.t, T: P.t, lb: P.lb };
    tv((S.att === 0 ? 'OPENER ' : S.att === 1 ? 'SECOND ' : 'THIRD ') + P.lb + ' LB'); A.SFX.win();
  }
  function prHit(k, x, y) {
    const P = S.pr; if (!P || P.calls[P.i] !== k) return;
    P.i++; A.vibrate(20);
    if (P.i < P.calls.length) { A.addScore(20000, x, y - 30); tv('GOOD REP'); return; }
    A.addScore(40000 + 300 * P.lb, x, y - 40); S.meet += P.lb; S.pr = null; S.flash = 2; A.SFX.win();
    if (S.att < ATTEMPTS.length - 1) { S.att++; tv(S.att === 1 ? 'LIGHT WEIGHT!' : 'GOOD LIFT!'); S.next = 1.2; return; }
    A.addScore(150000, x, y - 56); A.cap('MEET PR', '#9a6a00', 1.3, 2.2); tv('YEAH BUDDY!', 3.5);
    if (S.meet > S.best) { S.best = S.meet; ls(PR_KEY, String(S.meet)); }
    S.att = 0; S.meet = 0;
  }
  return {
    init(api) { A = api; reset(); },
    reset,
    newBall() { S.multi = false; S.pr = null; S.next = 0; shutBag(); },
    drain(b, n) { if (S.multi && n === 2) { S.multi = false; tv('HUNK ALARM OVER'); } },
    feat(name, x, y, kind) {
      if ((kind === 'ramp' || kind === 'orbit') && S.multi) { A.addScore(25000, x, y - 40); tv('JACKPOT'); }
      if (name === 'CHALK BUCKET' && !S.pr) { tv('CHALK UP'); startAttempt(); return; }
      prHit(name, x, y);
    },
    sink(q, b) {
      if (q.name !== 'PULL-UP BAR') return;
      S.reps++; prHit('PULL-UP BAR', q.x, q.y);
      if (S.reps % REPS === 0 && !S.multi) {   // HUNK ALARM: a second ball up the plunger lane
        S.multi = true; S.flash = 3; A.addBall(436, 640, 0, -1150); A.cap('HUNK ALARM', '#c0392b', 1.4, 2); A.SFX.win(); A.vibrate(40);
      } else tv('PULL-UP ' + (S.reps % REPS || REPS) + '/' + REPS);
    },
    juggle(T) { if (T.name === 'SPEED BAG') { shutBag(); tv('FLURRY!'); } },
    bankPts(K) { return 10000; },
    bank(K) {
      if (K.label === 'WEIGHT STACK' && !S.bag) openBag();
      if (K.label === 'DUMBBELL RACK') { A.KICKS.forEach(q => { q.lit = true; }); tv('SPOTTER LIT'); }
    },
    step(dt) {
      if (S.flash > 0) S.flash -= dt;
      if (S.tvT > 0) S.tvT -= dt;
      if (S.next > 0 && (S.next -= dt) <= 0 && A.G.mode === 'play' && !S.pr) startAttempt();
      if (S.pr && A.G.mode === 'play') { S.pr.t -= dt; if (S.pr.t <= 0) { tv('NO LIFT'); S.pr = null; } }
    },
    // what a player should aim for now, for the bots that play-test the table
    want() { const k = goal(); return k ? [k === 'PULL-UP BAR' ? 'THE RIG' : k] : ['CHALK BUCKET']; },
    tv() { return S.tvT > 0 ? S.tvMsg : (S.multi ? 'HUNK ALARM' : 'BRUH BARBELL'); },
    draw(g, D) {
      D.label('PULL-UPS ' + (S.reps % REPS) + '/' + REPS, 218, 136, 5.5, S.multi && Math.sin(D.time * 9) > -.2 ? '#c0392b' : '#7a45e0');
      D.label('BAR ' + ATTEMPTS[S.att].lb + ' LB', 158, 404, 5, '#8a8475');
      if (S.best) D.label('BEST MEET ' + S.best + ' LB', 218, 632, 4.5, '#a19d93');
    },
    drawTop(g, D) {
      const t = D.time, arrow = A.RIDES[A.ARROW_ORDER[A.G.arrow]], litName = arrow ? (arrow.label || arrow.name) : null;
      const gf = goalFan(), frac = S.pr ? Math.max(0, S.pr.t / S.pr.T) : 0, pulse = .5 + .5 * Math.sin(t * 7);
      // the fan of arrow inserts between the slings
      for (const f of FAN) {
        const isGoal = f.name === gf, isLit = !isGoal && f.name === litName, chalk = !S.pr && f.name === 'CHALK BUCKET';
        const fill = isGoal ? GOLD : isLit ? BLUE : chalk ? (pulse > .5 ? '#ffffff' : OFF) : OFF, edge = isGoal ? GOLD_EDGE : isLit ? BLUE_EDGE : OFF_EDGE;
        if (isGoal || isLit) { g.beginPath(); g.arc(f.x, f.y, 13, 0, 6.29); g.fillStyle = isGoal ? 'rgba(224,177,0,.22)' : 'rgba(31,159,196,.18)'; g.fill(); }
        const { x, y, ux, uy } = f, nx = -uy, ny = ux;
        g.beginPath(); g.moveTo(x + ux * 12, y + uy * 12); g.lineTo(x - ux * 8 + nx * 7.5, y - uy * 8 + ny * 7.5); g.lineTo(x - ux * 3, y - uy * 3); g.lineTo(x - ux * 8 - nx * 7.5, y - uy * 8 - ny * 7.5); g.closePath();
        g.fillStyle = fill; g.fill(); g.lineWidth = 1.2; g.strokeStyle = edge; g.stroke();
        if (isGoal) {   // countdown ring round the goal arrow, and the tag above it
          g.beginPath(); g.arc(x, y, 16, 0, 6.29); g.lineWidth = 2.4; g.strokeStyle = 'rgba(0,0,0,.18)'; g.stroke();
          g.beginPath(); g.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + 6.283 * frac); g.strokeStyle = BLUE; g.stroke();
          const txt = f.short + ' · ' + Math.ceil(S.pr.t) + 's'; g.font = `800 6.5px system-ui, sans-serif`; const w = g.measureText(txt).width + 9;
          g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 31, w, 10, 5) : g.rect(x - w / 2, y - 31, w, 10); g.fillStyle = GOLD; g.fill(); g.lineWidth = 1; g.strokeStyle = GOLD_EDGE; g.stroke();
          D.label(txt, x, y - 25.6, 6.5, '#1d1d22');
        } else D.label(f.short, x, y + 17, 5, isLit ? BLUE_EDGE : '#8d8b84');
      }
      // the same countdown ring round the goal's real target up the table
      if (S.pr) { const p = spot(goal()); if (p) {
        g.beginPath(); g.arc(p[0], p[1], p[2], 0, 6.29); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.18)'; g.stroke();
        g.beginPath(); g.arc(p[0], p[1], p[2], -Math.PI / 2, -Math.PI / 2 + 6.283 * frac); g.strokeStyle = BLUE; g.stroke();
        g.beginPath(); g.arc(p[0], p[1], p[2] - 6, 0, 6.29); g.lineWidth = 2; g.strokeStyle = pulse > .4 ? GOLD : 'rgba(224,177,0,.35)'; g.stroke(); } }
      if (S.flash > 0) D.label(S.multi ? 'HUNK ALARM' : 'GOOD LIFT', 158, 300, 8, Math.sin(t * 9) > -.2 ? '#c0392b' : '#9a6a00');
      // the hairline timer along the top edge of the screen, only while a clock is live
      if (S.pr) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const W = g.canvas.width, h = Math.max(4, Math.round(g.canvas.height * .008));
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, h); g.fillStyle = frac < .25 && pulse > .5 ? '#ff5d5d' : '#3fd8ff'; g.fillRect(0, 0, W * frac, h); g.restore(); }
    },
  };
})();
