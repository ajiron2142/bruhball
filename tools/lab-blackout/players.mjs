// Pretend players. Each looks at the game the way a person could and has a thumb that is late or early by a random bit.
import { TUNE, comesDown, letGo, pace } from '../../lab-blackout/rules.js';
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export const KINDS = {
  //          how long a rope he wants (share of what fits), how wrong he judges it, how late or early his thumb is (seconds), where he lets go, if he dives
  beginner: { want: 0.55, off: 0.16, late: 0.1, angle: 1.05 },
  regular: { want: 0.6, off: 0.09, late: 0.055, angle: 1 },
  careful: { want: 0.4, off: 0.05, late: 0.035, look: true },
  sloppy: { want: 0.7, off: 0.05, late: 0.03, angle: 1.25, dive: true },     // good hands, but always lets go late
  skilled: { want: 0.7, off: 0.05, late: 0.03, look: true },
  flyer: { want: 0.7, off: 0.05, late: 0.03, look: true, dive: true },       // the same hands, and he dives into his next bite
  greedy: { want: 0.9, off: 0.05, late: 0.03, look: true, dive: true },
};
export function player(kind, seed) {
  const r = rng(seed * 7919 + 13), g = () => (r() + r() + r() - 1.5) / 0.75;                       // about -2 to 2, mostly under 1
  if (kind === 'masher') { let on = false, next = 0; return S => { if (S.t > next) { on = !on; next = S.t + 0.08 + r() * 0.5; } return on; }; }
  if (kind === 'holder') return () => true;
  if (kind === 'idle') return () => false;
  if (kind === 'metronome') return S => S.t % 1.9 < 1.25;
  const K = KINDS[kind]; let plan = null, hold = false, key = '';
  return S => {
    const k = S.mode + S.cuts, fresh = k !== key; key = k; const room = (h, x) => h - TUNE.street - x;
    if (S.mode === 'run') {
      const end = S.poles[S.wire + 1];
      if (fresh) { const fits = room(end.h, 0); plan = { at: end.x - Math.min(fits * 0.94, K.want * fits) * (1 + g() * K.off) + g() * K.late * pace(S) * S.v }; }
      hold = S.chewing || S.dash || S.x >= Math.min(plan.at, end.x - 45);
    } else if (S.mode === 'swing') {
      if (fresh) plan = { a: K.look ? aim(S) : K.angle, late: g() * K.late * pace(S) };
      const R = S.rope; hold = !(R.w > 0 && R.a - R.w * plan.late > plan.a && R.a < 2.2);
    } else if (S.mode === 'fly') {
      if (fresh) { hold = false; plan = { wait: 0, look: 0 }; }
      if (K.dive && !hold && S.vy < 60 && S.t > plan.look) { plan.look = S.t + 0.05; const d = comesDown(S, true); if (d) { const fits = d.h - TUNE.street; if (d.room < fits * (K.want + 0.1) && d.room > fits * 0.3) { plan.wait += 0.05; if (plan.wait > 0.04 + K.late * r()) hold = true; } } }
      else if (K.look && !K.dive && !hold && S.vy < 0 && S.t > plan.look) { plan.look = S.t + 0.05; if (!comesDown(S, false) && comesDown(S, true)) hold = plan.down = true; }
      if (plan.down && S.t > plan.look + 9) hold = false;
    } else hold = false;
    return hold;
  };
}
// someone who can see the wires ahead: the angle that whips him best and still comes down on a wire
function aim(S) {
  let best = 1.05, top = -1; for (let a = 0.8; a <= 1.4; a += 0.05) { const l = comesDown(letGo(S, a), false); if (!l) continue; const q = 1.2 - Math.abs(a - TUNE.sweet) * 2 + (l.room > 150 ? 0.3 : 0); if (q > top) { top = q; best = a; } }
  return best;
}
