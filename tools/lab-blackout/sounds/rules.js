// The whole game, with no screen or sound, so bots can play it.
// Heights go up from the street (0). One thumb: hold = teeth, let go = fly.
// On a wire, hold bites it. It snaps there and you swing by your teeth from the next pole on the rope that's left.
// So where you bite IS the rope: longer swings further and turns off more homes, but it has to be shorter than the pole is tall.
// In the air you glide. Hold to dive: you come down faster, and bite as you land without stopping, so your speed goes into the swing.

export const TUNE = {
  run: 215,                                 // how fast he runs
  pace: 0.006, paceMax: 1.6,                // every cut speeds the whole game up a little: the only way it gets harder, besides missing wires
  carry: 0.66, carryMax: 640, calm: 300,    // a landing keeps this much speed, which wears off as he runs
  chew: 0.26, dash: 0.05,                   // seconds of chewing to get through a wire, and when he lands teeth first
  hang: 3.2,                                // he can't stop chewing: this long on the rope and it's gone
  swingG: 2050, snap: 170,                  // the swing is quick
  flyG: 1000, glide: 0.5, fall: 430, dive: 2.6,  // the flight is floaty: falling spread out is slow, diving is fast
  sweet: 0.95, sweetBy: 0.16, whip: 0.24,   // let go around here and the rope whips him: this much faster
  street: 86, reach: 34, pole: 16,          // his body hangs this far below his teeth, how far his teeth reach, how close a pole zaps
  skim: 46,                                 // this close to the street counts double
  over: 40,                                 // homes for each block you flew over since the last cut
};

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (a, b, t) => a + (b - a) * t;

export function newGame(seed = 1) {
  const S = { rnd: rng(seed), t: 0, mode: 'run', poles: [{ x: -330, h: 520 }, { x: 470, h: 560 }], wires: [], cuts: 0, homes: 0, v: TUNE.run, x: 30, y: 0, vx: 0, vy: 0, wire: 0, cutAt: -1, chain: 0, air: 0, over: null, events: [], held: false };
  S.wires.push(wire(S, 0, false)); grow(S); S.y = wireY(S, 0, S.x);
  return S;
}
function wire(S, i, gap) { const a = S.poles[i], b = S.poles[i + 1]; return { i, gap, cut: 0, chewed: 0, sag: (b.x - a.x) * 0.08, dark: gap ? -9 : null }; }     // a block whose wire is missing is already dark: you can see it coming
function grow(S) {
  while (S.poles.length < 12 || S.poles.at(-1).x < S.x + 5200) {
    const n = S.poles.length, last = S.poles.at(-1), r = S.rnd, hard = Math.min(1, n / 90);
    const gap = n > 9 && !S.wires.at(-1).gap && (n === 11 || r() < 0.05 + 0.13 * hard), span = gap ? mix(330, 430, r()) : mix(410, 600, r());
    const h = Math.max(last.h - 110, Math.min(last.h + (gap ? 15 : 85), mix(500 - 70 * hard, 640, r())));
    S.poles.push({ x: last.x + span, h }); S.wires.push(wire(S, n - 1, gap));
  }
}
export function wireY(S, i, x) { const a = S.poles[i], b = S.poles[i + 1], t = (x - a.x) / (b.x - a.x); return mix(a.h, b.h, t) - 4 * S.wires[i].sag * t * (1 - t); }
export const pace = S => Math.min(TUNE.paceMax, 1 + TUNE.pace * S.cuts);
export const homesFor = (len, h) => Math.round(8 + 92 * Math.min(1, len / (h - TUNE.street)) ** 2);
export const whip = a => { const q = (a - TUNE.sweet) / TUNE.sweetBy; return Math.exp(-q * q); };           // 1 for a perfect release, 0 for a sloppy one
const wireAt = (S, x) => { let i = S.wire; while (S.poles[i + 1].x < x) i++; while (i > 0 && S.poles[i].x > x) i--; return i; };
const say = (S, k, more) => S.events.push({ k, x: S.x, y: S.y, ...more });
function lose(S, why) { S.over = why; S.mode = why === 'zap' ? 'zap' : 'splat'; S.overAt = S.t; if (why !== 'zap') S.y = 0; say(S, S.mode, { why }); }

export function step(S, dt, hold) {
  if (S.over) { S.t += dt; return; }
  dt *= pace(S);
  const n = Math.max(1, Math.ceil(dt * 120 - 1e-6)); for (let i = 0; i < n && !S.over; i++) tick(S, dt / n, hold);
  grow(S);
}
function tick(S, dt, hold) {
  S.t += dt;
  if (S.mode === 'run') {
    const W = S.wires[S.wire], end = S.poles[S.wire + 1];
    if (hold) {                                                  // chewing: he stands still, and the wire remembers
      const was = W.chewed; if (!S.held) { S.dash = false; say(S, 'bite'); } W.chewed += dt; S.chewing = true;
      if (Math.floor(was / 0.085) !== Math.floor(W.chewed / 0.085)) say(S, 'crunch');
      if (W.chewed >= (S.dash ? TUNE.dash : TUNE.chew)) snap(S, W, end);
    } else {
      S.dash = S.chewing = false; S.v = Math.max(TUNE.run, S.v - TUNE.calm * dt); S.x += S.v * dt;
      if (S.x >= end.x - TUNE.pole) { S.x = end.x - TUNE.pole; S.y = wireY(S, S.wire, S.x); return lose(S, 'zap'); }
      S.y = wireY(S, S.wire, S.x);
    }
  } else if (S.mode === 'swing') {
    const R = S.rope; R.w -= TUNE.swingG / R.len * Math.sin(R.a) * dt; R.a += R.w * dt; R.t += dt;
    S.x = R.x + R.len * Math.sin(R.a); S.y = R.h - R.len * Math.cos(R.a); S.vx = R.w * R.len * Math.cos(R.a); S.vy = R.w * R.len * Math.sin(R.a);
    if (S.y <= TUNE.street) return lose(S, 'rope');
    if (!R.low && S.x > R.x) { R.low = true; if (S.y < TUNE.street + TUNE.skim) { S.homes += R.homes; say(S, 'skim', { homes: R.homes }); } else say(S, 'whoosh', { v: S.vx }); }
    if (!hold || R.t > TUNE.hang) {
      const good = hold || R.w <= 0 ? 0 : whip(R.a), more = 1 + TUNE.whip * good; S.vx *= more; S.vy *= more;
      S.mode = 'fly'; S.air = 0; S.good = good; S.gone = hold; S.dove = false; say(S, S.gone ? 'gone' : 'go', { good });
    }
  } else if (S.mode === 'fly') {
    S.air += dt; if (hold && !S.held && !S.gone) { S.dove = true; say(S, 'dive'); } const dive = hold && !S.gone;
    S.vy -= TUNE.flyG * (dive ? TUNE.dive : S.vy < 0 ? TUNE.glide : 1) * dt; if (!dive && S.vy < -TUNE.fall) S.vy += (-TUNE.fall - S.vy) * Math.min(1, dt * 6);
    S.x += S.vx * dt; S.y += S.vy * dt; S.diving = dive;
    if (S.y <= 4) return lose(S, S.gone ? 'gone' : S.vx < 40 ? 'back' : 'short');
    if (S.vy <= 0) {
      let i = wireAt(S, S.x); if (S.poles[i + 1].x - S.x < TUNE.pole + 5 && !S.wires[i + 1].gap && !S.wires[i + 1].cut) i++;   // on top of a pole counts as past it
      const W = S.wires[i], x = Math.max(S.x, S.poles[i].x + 1), y = wireY(S, i, x);
      if (!W.gap && !W.cut && Math.abs(S.y - y) < Math.max(TUNE.reach, -S.vy * dt * 1.5)) {
        S.dash = dive && S.dove; S.chain = S.dash ? S.chain + 1 : 0; S.mode = 'run'; S.wire = i; S.x = x; S.y = y; S.diving = false;
        S.v = Math.max(TUNE.run, Math.min(TUNE.carryMax, Math.hypot(S.vx, S.dash ? S.vy * 0.5 : 0) * TUNE.carry)); say(S, 'land', { hard: Math.min(1, -S.vy / 900), dash: S.dash });
      }
    }
  }
  S.held = hold;
}
function snap(S, W, end) {
  const dx = S.x - end.x, dy = end.h - S.y, len = Math.hypot(dx, dy), a = Math.atan2(dx, dy); let homes = homesFor(len, end.h), blocks = 0;
  // the cut takes out every block back to the last one, the ones he flew over too
  for (let j = S.wire - 1; j > S.cutAt; j--) if (S.wires[j].dark === null) { blocks++; S.wires[j].dark = S.t + 0.09 * blocks; }
  homes += TUNE.over * blocks; W.cut = S.x; W.dark = S.t; S.cutAt = S.wire; S.cuts++; S.homes += homes; S.chewing = false; S.mode = 'swing';
  // a snapping wire yanks: every swing is as strong as a drop from level with the pole, plus the speed he brought
  const v = Math.sqrt(TUNE.snap ** 2 + 2 * TUNE.swingG * len * Math.max(0, Math.cos(a)) + (S.v > TUNE.run + 1 ? S.v ** 2 : 0));
  S.rope = { x: end.x, h: end.h, len, a, w: v / len, t: 0, homes, pole: S.wire + 1 };
  say(S, 'snap', { homes, blocks, share: len / end.h, dash: S.dash, chain: S.chain }); S.dash = false;
}
// For the bots: where he'd come down if he did this from here on (dive or glide), or null for the street.
export function comesDown(S, dive) {
  const F = { ...S, events: [], over: null, held: dive, wires: S.wires }; for (let i = 0; i < 900 && F.mode === 'fly' && !F.over; i++) tick(F, 1 / 90, dive);
  return F.mode === 'run' ? { x: F.x, wire: F.wire, room: S.poles[F.wire + 1].x - F.x, h: S.poles[F.wire + 1].h } : null;
}
export function letGo(S, a) {                                     // the same, for letting go at this angle of the swing
  const R = S.rope, m = 1 + TUNE.whip * whip(a), v = m * Math.sqrt(Math.max(0, R.w * R.w * R.len * R.len + 2 * TUNE.swingG * R.len * (Math.cos(a) - Math.cos(R.a))));
  return { ...S, events: [], mode: 'fly', gone: false, dove: false, over: null, x: R.x + R.len * Math.sin(a), y: R.h - R.len * Math.cos(a), vx: v * Math.cos(a), vy: v * Math.sin(a) };
}
