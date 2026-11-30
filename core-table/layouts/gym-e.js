// Gym E's own rules, on top of the core table (tools/layout-page.js puts this in the page before the table):
//   PR ATTEMPT   the chalk bucket starts one: the TV calls lifts one at a time against a clock; each one made adds weight,
//                all of them is a NEW PR, and the next attempt calls more lifts with less time
//   HUNK ALARM   every third pull-up: a second ball fires from the bench press, and every lane is a jackpot until one drains
//   SPEED BAG    a treat: hidden up under the mezzanine until three hits on the weight stack, then the next pull-up drops the
//                ball onto it for one flurry, and it goes back up
//   FATIGUE      the same lane three times in a row scores half; five different shots in a row is a FULL BODY CIRCUIT
window.CORE_TABLE = (() => {
  let A = null;
  const S = {};
  // what the TV can call: the lanes, the pull-up bar and the two swinging/sliding weights in the middle
  const POOL = ['BATTLE ROPES', 'TREADMILL', 'CARDIO', 'ROWER', 'PULL-UP BAR', 'KETTLEBELL', 'MEDICINE BALL'];
  const rnd = () => (S.seed = (S.seed * 16807) % 2147483647) / 2147483647;
  const bagToy = () => A.SPRINGS.find(q => q.name === 'SPEED BAG');
  function bag(on) { bagToy().hide = !on; A.gate('BAG', on); S.bag = on; }
  function reset() { Object.assign(S, { seed: 7, reps: 0, pr: null, prLevel: 0, kg: 100, hist: [], circ: [], circT: -99, bodyN: 0, multi: false, flash: 0, plates: 0 }); bag(false); }
  // where each thing the TV can call sits, for the ring that blinks round it
  function spot(name) {
    const R = A.RIDES.find(q => (q.label || q.name) === name); if (R) return [(R.mx0 + R.mx1) / 2, R.orbit ? R.my + 40 : R.my + 2, 22];
    const q = [...A.SCOOPS, ...A.SPRINGS, ...A.SWINGERS].find(q => (q.label || q.name) === name); if (q) return [q.x, q.y, (q.r || 10) + 8];
    const K = A.BANKS.find(q => (q.label || q.name) === name); if (K) return [K.x + K.n[0] * 8, K.y, 26];
    return null;
  }
  function startPR() {
    const n = 3 + Math.min(2, S.prLevel), left = POOL.slice(), calls = [];
    while (calls.length < n) calls.push(left.splice(Math.floor(rnd() * left.length), 1)[0]);
    S.pr = { calls, i: 0, t: Math.max(12, 24 - 3 * S.prLevel), kg: S.kg };
    A.cap('CHALK UP · PR ATTEMPT', '#9a6a00', 1.1, 1.6); A.SFX.win();
  }
  function prHit(name, x, y) {
    const P = S.pr; if (!P || P.calls[P.i] !== name) return;
    P.i++; P.kg += 20; A.addScore(10000 * P.i, x, y - 30); A.SFX.win(); A.vibrate(20);
    if (P.i < P.calls.length) { A.cap('+20 KG · NEXT: ' + P.calls[P.i], '#2f7d4f', 1, 1.4); P.t += 3; return; }
    A.addScore(100000 * (S.prLevel + 1), x, y - 46); A.cap('NEW PR · ' + P.kg + ' KG', '#9a6a00', 1.3, 2.2);
    S.kg = P.kg; S.prLevel++; S.pr = null; S.flash = 2;
  }
  return {
    init(api) { A = api; reset(); },
    reset,
    newBall() { S.multi = false; S.pr = null; S.hist = []; S.circ = []; },
    drain(b, n) { if (S.multi && n === 2) { S.multi = false; A.cap('HUNK ALARM OVER', '#1d1d22', .9, 1.2); } },
    // FATIGUE: the same lane a third time in a row (only lanes: ramps and orbits)
    mult(name) {
      if (S.hist.length >= 2 && S.hist[0] === name && S.hist[1] === name) { A.cap('FATIGUE · MIX IT UP', '#c0392b', .9, 1.3); return .5; }
      return 1;
    },
    feat(name, x, y, kind) {
      if (kind === 'ramp' || kind === 'orbit') {
        S.hist = [name, ...S.hist].slice(0, 3);
        if (S.multi) { A.addScore(20000, x, y - 40); A.cap('JACKPOT', '#7a45e0', 1.2, 1.2); }
        if (name === 'PLATFORM') A.cap('DEADLIFT', '#9a6a00', 1.1, 1.3);
      }
      if (kind === 'pop' || kind === 'spin') return;
      // the WEIGHT STACK: every hit adds a plate; the third plate drops the speed bag in
      if (name === 'WEIGHT STACK' && !S.bag) { S.plates++; if (S.plates >= 3) { S.plates = 0; bag(true); A.cap('SPEED BAG IS IN', '#7a45e0', 1, 1.5); } else A.float(x + 20, y, 'plate ' + S.plates + '/3', '#7a45e0'); }
      if (name === 'CHALK BUCKET' && !S.pr) startPR(); else prHit(name, x, y);
      if (kind !== 'ramp' && kind !== 'orbit' && kind !== 'scoop') return;
      // FULL BODY CIRCUIT: five different shots (lanes and scoops) in a row, each within 12 s of the last; a repeat
      // starts the circuit again from that shot
      const T = A.G.time; if (T - S.circT > 12 || S.circ.includes(name)) S.circ = []; S.circ.push(name); S.circT = T;
      if (S.circ.length >= 5) { S.bodyN++; A.addScore(40000 * S.bodyN, x, y - 60); A.cap('FULL BODY CIRCUIT', '#2f7d4f', 1.15, 1.6); S.circ = []; }
      else if (S.circ.length >= 3) A.float(x, y - 52, 'circuit ' + S.circ.length + '/5', '#2f7d4f');
    },
    sink(q, b) {
      if (q.name !== 'PULL-UP BAR') return;
      S.reps++;
      if (S.bag) b.held.vx = 50;   // the bag is in: the ball goes off the bar toward it
      if (S.reps % 3 === 0 && !S.multi) {   // HUNK ALARM: a second ball from the bench press
        S.multi = true; S.flash = 3; A.addBall(436, 640, 0, -1150); A.cap('HUNK ALARM', '#c0392b', 1.4, 2); A.SFX.win(); A.vibrate(40);
      } else A.cap('PULL-UP ' + (S.reps % 3) + '/3', '#1d1d22', .9, 1.1);
    },
    // a full bank's reward is what it opens (the speed bag, the spotter, the platform), so its points stay flat
    bankPts() { return 5000; },
    bank(K) {
      if (K.label === 'DUMBBELL RACK') { A.KICKS.forEach(q => { q.lit = true; }); A.cap('SPOTTER READY', '#2f7d4f', 1, 1.4); }
    },
    juggle(T) { if (T.name === 'SPEED BAG') bag(false); },
    step(dt) {
      if (S.flash > 0) S.flash -= dt;
      if (S.pr && A.G.mode === 'play') { S.pr.t -= dt; if (S.pr.t <= 0) { A.cap('FAILED LIFT', '#c0392b', 1, 1.4); S.pr = null; } }
    },
    // what a player should aim for now (the TV's call), for the bots that play-test the table
    want() { return S.pr ? [S.pr.calls[S.pr.i]] : S.bag ? ['TREADMILL', 'PULL-UP BAR'] : []; },
    tv() {
      if (S.multi) return 'HUNK ALARM · JACKPOTS';
      if (S.pr) return S.pr.calls[S.pr.i] + ' ' + (S.pr.i + 1) + '/' + S.pr.calls.length + ' · ' + Math.ceil(S.pr.t) + 's';
      if (S.bag) return 'BAG IN · GO PULL-UP';
      return null;
    },
    draw(g, D) {
      const t = D.time, blink = Math.sin(t * 9) > -.2;
      D.label('REPS ' + (S.reps % 3) + '/3', 170, 158, 6, S.multi && blink ? '#c0392b' : '#8a8475');
      if (S.bag && blink) { g.beginPath(); g.arc(197, 238, 9, 0, 6.29); g.lineWidth = 2; g.strokeStyle = '#7a45e0'; g.stroke(); }
      if (S.multi || S.flash > 0) D.label(S.multi ? 'HUNK ALARM' : 'NEW PR', 160, 222, 10, blink ? '#c0392b' : '#9a6a00');
      if (S.pr) { const p = spot(S.pr.calls[S.pr.i]); if (p && blink) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, 6.29); g.lineWidth = 2.5; g.strokeStyle = '#d9a400'; g.stroke(); } }
      D.label('PR ' + S.kg + ' KG', 218, 556, 6, '#8a8475');
    },
    // the battle ropes: two ropes along the ramp that ripple, harder while a ball is on them
    drawTop(g, D) {
      const R = A.RAMPS.find(q => q.label === 'BATTLE ROPES'); if (!R) return;
      const on = A.balls.some(b => b.ramp && b.ramp.R === R), amp = on ? 3.2 : 1.2, t = D.time;
      for (const side of [-1, 1]) {
        g.beginPath();
        for (let s = 0; s <= R.L; s += 4) {
          const p = D.rideAt(R, s), w = Math.sin(s * .12 - t * (on ? 16 : 5) + side) * amp, ox = -p.ty * (side * 3.5 + w), oy = p.tx * (side * 3.5 + w);
          if (s === 0) g.moveTo(p.x + ox, p.y + oy); else g.lineTo(p.x + ox, p.y + oy);
        }
        g.lineWidth = 1.6; g.strokeStyle = '#6b4fb8'; g.stroke();
      }
    },
  };
})();
