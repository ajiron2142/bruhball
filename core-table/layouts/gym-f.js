// Gym F's own rules, on top of the core table (tools/layout-page.js puts this in the page before the table). They are
// the gym prototype's rules (gym-rust), carried over:
//   PR ATTEMPT   START (the rollover over the TV) loads one: the TV calls three lifts on one clock, each made adds time
//                back; all three is a GOOD LIFT and the bar goes up a plate a side (135, 225, 315 lb...), and every good
//                lift takes time off the next clock. The clock running out is NO LIFT: try again. The best is saved.
//   PULL-UPS     LEG DAY drops the ball in the pull-up guy's belt: one rep. Every 5 reps is the HUNK ALARM: a second ball,
//                and every ramp and orbit pays a jackpot until one drains
//   ROWER        BULK drops the ball on the rower's seat; a full slide back is a STROKE; every third stroke relights the SPOTTER
//   POWER SET    the weight stack lights it; the chalk bucket cashes it: the plates pay big for a few seconds
//   BENCH        ten reps on the bench is a BENCH PR: the spotter lights
//   CIRCUIT      LEG DAY, CALF RAISE, BULK and an orbit in one ball is a SUPERSET
window.CORE_TABLE = (() => {
  let A = null;
  const S = {};
  const PR_KEY = 'bruhball-gym-f-pr';
  const POOL = ['LEG DAY', 'CALF RAISE', 'BULK', 'CHALK BUCKET', 'WEIGHT STACK', 'BENCH', 'SPEED BAG', 'ORBIT', 'ROWER'];
  const CIRCUIT = ['LEG DAY', 'CALF RAISE', 'BULK', 'ORBIT'];
  const REPS = 5, PR_START = 135, PR_STEP = 90, PR_TIME = 30, PR_BONUS = 7, PR_FASTER = 2, PR_MIN = 18;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { return null; } };
  const rnd = () => (S.seed = (S.seed * 16807) % 2147483647) / 2147483647;
  const toy = n => A.SPRINGS.find(q => q.name === n);
  const spotterOn = why => { A.KICKS.forEach(q => { q.lit = true; }); A.cap(why + ' · SPOTTER LIT', '#2f7d4f', 1, 1.4); };
  function reset() {
    Object.assign(S, { seed: 11, reps: 0, strokes: 0, rowUp: false, bench: 0, lb: PR_START, good: 0, pr: null, multi: false, flash: 0, power: false,
      party: 0, partyPts: 0, circ: new Set(), best: +(ls(PR_KEY) || 0) || PR_START, tvT: 0 });
  }
  const key = (name, kind) => kind === 'orbit' ? 'ORBIT' : name;
  // where each lift the TV can call sits, for the ring that blinks round it
  function spots(name) {
    if (name === 'ORBIT') return A.RIDES.filter(R => R.orbit).map(R => [(R.mx0 + R.mx1) / 2, R.my + 46, 20]);
    const R = A.RIDES.find(q => (q.label || q.name) === name); if (R) return [[(R.mx0 + R.mx1) / 2, R.my + 2, 22]];
    const q = [...A.SCOOPS, ...A.SPRINGS].find(q => (q.label || q.name) === name); if (q) return [[q.x, q.y, (q.r || 10) + 8]];
    const K = A.BANKS.find(q => (q.label || q.name) === name); if (K) return [[K.x + K.n[0] * 8, K.y, 26]];
    return [];
  }
  const prTime = () => Math.max(PR_MIN, PR_TIME - PR_FASTER * S.good);
  function startPR() {
    const left = POOL.slice(), calls = [];
    while (calls.length < 3) calls.push(left.splice(Math.floor(rnd() * left.length), 1)[0]);
    S.pr = { calls, i: 0, t: prTime() };
    A.cap('PR ATTEMPT · ' + S.lb + ' LB', '#9a6a00', 1.1, 1.6); A.SFX.win();
  }
  function prHit(k, x, y) {
    const P = S.pr; if (!P || P.calls[P.i] !== k) return;
    P.i++; A.addScore(10000 * P.i, x, y - 30); A.SFX.win(); A.vibrate(20);
    if (P.i < P.calls.length) { P.t += PR_BONUS; A.cap('GOOD REP · NEXT: ' + P.calls[P.i], '#2f7d4f', 1, 1.4); return; }
    A.addScore(50000 + 500 * S.lb, x, y - 46); A.cap('GOOD LIFT · ' + S.lb + ' LB', '#9a6a00', 1.3, 2.2);
    if (S.lb > S.best) { S.best = S.lb; ls(PR_KEY, String(S.lb)); A.cap('NEW PR', '#c0392b', 1.2, 2); }
    S.good++; S.lb += PR_STEP; S.pr = null; S.flash = 2;
  }
  return {
    init(api) { A = api; reset(); },
    reset,
    newBall() { S.multi = false; S.pr = null; S.circ = new Set(); S.party = 0; },
    drain(b, n) { if (S.multi && n === 2) { S.multi = false; A.cap('HUNK ALARM OVER', '#1d1d22', .9, 1.2); } },
    feat(name, x, y, kind) {
      if (kind === 'pop') { if (S.party > 0) A.addScore(S.partyPts, x, y - 14); return; }
      if (kind === 'spin') return;
      if ((kind === 'ramp' || kind === 'orbit') && S.multi) { A.addScore(25000, x, y - 40); A.cap('JACKPOT', '#7a45e0', 1.2, 1.2); }
      if (name === 'START') { if (!S.pr) startPR(); return; }
      if (name === 'CHALK BUCKET') {   // PUMP PARTY: the plates pay more for a while; a lit POWER SET makes it a big one
        S.party = S.power ? 10 : 6; S.partyPts = S.power ? 1500 : 400; A.cap(S.power ? 'POWER SET · PLATES PAY BIG' : 'PUMP PARTY', '#7a45e0', 1.1, 1.4); S.power = false;
      }
      if (name === 'BENCH') { S.bench++; if (S.bench % 10 === 0) { A.addScore(10000, x, y - 30); spotterOn('BENCH PR'); } }
      if (name !== 'ROWER') prHit(key(name, kind), x, y);
      if (CIRCUIT.includes(key(name, kind))) {
        S.circ.add(key(name, kind));
        if (S.circ.size === CIRCUIT.length) { A.addScore(60000, x, y - 60); A.cap('SUPERSET', '#2f7d4f', 1.2, 1.6); A.SFX.win(); S.circ = new Set(); }
      }
    },
    sink(q, b) {
      if (q.name === 'CHALK BUCKET' && S.party >= 10) b.held.vx = -700;   // a power set fires harder
      if (q.name !== 'PULL-UP BAR') return;
      S.reps++;
      if (S.reps % REPS === 0 && !S.multi) {   // HUNK ALARM: a second ball up the plunger lane
        S.multi = true; S.flash = 3; A.addBall(436, 640, 0, -1150); A.cap('HUNK ALARM', '#c0392b', 1.4, 2); A.SFX.win(); A.vibrate(40);
      } else A.cap('PULL-UP ' + (S.reps % REPS || REPS) + '/' + REPS, '#1d1d22', .9, 1.1);
    },
    bankPts(K) { return 10000; },
    bank(K) {
      if (K.label === 'WEIGHT STACK') { S.power = true; A.cap('POWER SET LIT · HIT THE CHALK BUCKET', '#9a6a00', 1, 1.6); }
      if (K.label === 'DUMBBELL RACK') A.cap('DROP SET', '#7a45e0', 1.1, 1.3);
    },
    step(dt) {
      if (S.flash > 0) S.flash -= dt;
      if (S.party > 0) S.party -= dt;
      S.tvT += dt;
      // ROWER: the seat slid all the way back is a stroke (once per slide)
      const R = toy('ROWER');
      if (R) { if (R.d > R.hi - 3 && !S.rowUp) { S.rowUp = true; if (A.G.mode === 'play') { S.strokes++; A.addScore(3000, R.x, R.y - 20); prHit('ROWER', R.x, R.y); if (S.strokes % 3 === 0) spotterOn('3 STROKES'); else A.float(R.x, R.y - 24, 'stroke ' + (S.strokes % 3) + '/3', '#2f7d4f'); } } else if (R.d < 6) S.rowUp = false; }
      if (S.pr && A.G.mode === 'play') { S.pr.t -= dt; if (S.pr.t <= 0) { A.cap('NO LIFT · TRY AGAIN', '#c0392b', 1, 1.4); S.pr = null; } }
    },
    // what a player should aim for now (the TV's call), for the bots that play-test the table
    want() { if (!S.pr) return []; const k = S.pr.calls[S.pr.i]; return k === 'ORBIT' ? ['SPIN CLASS', 'SLED'] : k === 'ROWER' ? ['BULK'] : [k]; },
    tv() {
      if (S.multi) return 'HUNK ALARM · JACKPOTS';
      if (S.pr) return S.pr.calls[S.pr.i] + ' ' + (S.pr.i + 1) + '/3 · ' + Math.ceil(S.pr.t) + 's';
      if (S.party > 0) return (S.partyPts > 1000 ? 'POWER SET ' : 'PUMP PARTY ') + Math.ceil(S.party) + 's';
      return (S.tvT % 6 < 3) ? 'HIT START · ' + S.lb + ' LB' : 'BEST ' + S.best + ' LB';
    },
    draw(g, D) {
      const t = D.time, blink = Math.sin(t * 9) > -.2, C = '#4c4e57';
      // the mirror on the back wall, behind the pull-up guy
      g.fillStyle = 'rgba(170,205,225,.55)'; g.fillRect(150, 34, 136, 9);
      // the plates are weight plates
      for (const P of A.POPS) D.label('45', P.x, P.y - P.r * .62, 4.5, '#6e7079');
      // the rower: its rail, the seat on it, and the flywheel at the front that spins on a stroke
      const R = toy('ROWER');
      if (R) { const x0 = R.px - R.ax * 10, y0 = R.py - R.ay * 10, x1 = R.px + R.ax * (R.hi + 10), y1 = R.py + R.ay * (R.hi + 10);
        D.line([[x0 + 7, y0 + 2], [x1 + 7, y1 + 2]], 2.5, C); D.line([[x0 - 7, y0 - 2], [x1 - 7, y1 - 2]], 2.5, C);
        const fx = x1 + R.ax * 6, fy = y1 + R.ay * 6, a = t * (2 + 6 * S.strokes % 7);
        g.beginPath(); g.arc(fx, fy, 9, 0, 6.29); g.lineWidth = 2.5; g.strokeStyle = C; g.stroke();
        D.line([[fx - Math.cos(a) * 8, fy - Math.sin(a) * 8], [fx + Math.cos(a) * 8, fy + Math.sin(a) * 8]], 1.6, C);
        D.label('STROKE ' + (S.strokes % 3) + '/3', R.px - 34, R.py + 4, 5, '#8a8475'); }
      // the bench: a bar across the spring's face, a plate at each end
      const B = toy('BENCH');
      if (B) { const nx = -B.ay, ny = B.ax; D.line([[B.x - nx * 24, B.y - ny * 24], [B.x + nx * 24, B.y + ny * 24]], 2.5, C);
        for (const k of [-1, 1]) D.line([[B.x + nx * k * 20 - B.ax * 6, B.y + ny * k * 20 - B.ay * 6], [B.x + nx * k * 20 + B.ax * 6, B.y + ny * k * 20 + B.ay * 6]], 4, '#6b4fb8');
        D.label(S.bench % 10 + '/10', B.x + 2, B.y + B.r + 16, 5, '#8a8475'); }
      D.label('PULL-UPS ' + (S.reps % REPS) + '/' + REPS, 218, 132, 5.5, S.multi && blink ? '#c0392b' : '#7a45e0');
      if (S.power) D.label('POWER SET LIT', 262, 352, 5, blink ? '#9a6a00' : '#c9a24a');
      if (S.multi || S.flash > 0) D.label(S.multi ? 'HUNK ALARM' : 'GOOD LIFT', 218, 228, 9, blink ? '#c0392b' : '#9a6a00');
      if (S.pr && blink) for (const p of spots(S.pr.calls[S.pr.i])) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, 6.29); g.lineWidth = 2.5; g.strokeStyle = '#d9a400'; g.stroke(); }
      D.label('BAR ' + S.lb + ' LB', 218, 542, 5.5, '#8a8475');
    },
  };
})();
