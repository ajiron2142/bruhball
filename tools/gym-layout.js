// ================= gym table layout: THE MEZZANINE (spliced in by tools/make-gym.py) =================
// Two floors. Upstairs is a raised deck across the back (G A I N S lanes, plate-stack bumpers, the pre-workout
// scoop and the lunk alarm). Downstairs is the gym floor (the bench press in the middle, a walking treadmill under it,
// the deadlift on the left, the kettlebell swinger on the right, the TV at the bottom). The ball gets upstairs by the LEG DAY ramp, the
// turf sled lane on the left or the plunger, and comes back down the stairs, the turf lane or the COOL DOWN rail,
// which sets it down on the floor heading into the kettlebell swinger. Nothing leaves the floor.
// The art is drawn with a slight tilt: anything at height z shows TILT * z units further up the screen.
const DECK_Z = 30, TILT = .35, DK = DECK_Z * TILT;
const smooth01 = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const ARC = [...arcPts(102, 110, 90, Math.PI, 1.5 * Math.PI, 22), ...arcPts(358, 110, 90, 1.5 * Math.PI, 2 * Math.PI, 22)];
chain([[XL, 560], [XL, 110]], { t: 3 });
chain(ARC, { t: 3, e: 0.45 });
chain([[XR, 110], [XR, 690]], { t: 3 });
chain([[XLANE, 672], [XLANE, 140]], { t: 2 });                  // plunger lane wall
const GATE = seg(XLANE, 140, XR, 126, { oneway: true, kind: 'gate', t: 1, e: 0.2 });
const plSeg = seg(XLANE, 664, XR, 664, { kind: 'plunger', e: 0.05, t: 2, draw: false });
chain([[XL, 560], [158, 634]], { t: 3 });                      // inlane slopes down to the flippers
chain([[XLANE, 560], [278, 634]], { t: 3 });
seg(158, 634, 169.8, 636.4, { t: 3 }); seg(278, 634, 266.2, 636.4, { t: 3 });
// the deck's front rail: the left half slopes down to the stairs, the right half down to the COOL DOWN rail
const RAIL = { l: [[54, 206], [196, 222]], r: [[240, 222], [386, 238]], stairs: [196, 240], cool: [386, XLANE] };
chain(RAIL.l, { t: 3, e: .4 }); chain(RAIL.r, { t: 3, e: .4 });
function railY(x) {
  if (x <= 196) return 206 + (x - 54) * 16 / 142;
  if (x <= 240) return 222;
  if (x <= 386) return 222 + (x - 240) * 16 / 146;
  return 238;
}
// height of the floor under a point: the deck, the stairs, the turf lane and the plunger lane climb up to it
function floorZ(x, y) {
  if (x > XLANE) return y > 320 ? 0 : DECK_Z * smooth01((320 - y) / 180);
  if (x < 54) return DECK_Z * smooth01((430 - y) / 224);
  const ry = railY(x);
  if (x > 196 && x < 240 && y > ry) return DECK_Z * Math.max(0, 1 - (y - ry) / 30);
  if (y >= ry) { const P = BENCH_PAD; if (x > P[0] - 4 && x < P[2] + 4 && y > P[1] - 4 && y < P[3] + 4) return 7 * smooth01(Math.min(x - P[0] + 4, P[2] + 4 - x, y - P[1] + 4, P[3] + 4 - y) / 4); }
  return y < ry ? DECK_Z : 0;
}
// the stairs and the gap under the COOL DOWN rail are solid from below only: a ball upstairs drops through
const DECKGATES = [
  { s: seg(196, 222, 240, 222, { t: 3, kind: 'stairs', e: .35, draw: false }), y: 222 },
  { s: seg(386, 250, XLANE, 250, { t: 2, e: .35, draw: false }), y: 250 },
];
// the turf lane (SLED PUSH): the inner wall runs from the gym floor up to the deck, so the lane joins both floors
const ORBIT = { x: 54, y0: 430, cy: 206, r: 0, a1: 0, sense: [300] };
chain([[ORBIT.x, ORBIT.y0], [ORBIT.x, 206]], { t: 2.5, e: .4 });
const ORBIT_R = { x: 9999, y0: 0, cy: 0, r: 0, sense: [-9999] };
// top lanes: G A I N S, on the deck
const LANE_X = [150, 184, 218, 252, 286], LANE_Y = 62, LETTERS = 'GAINS';
for (const x of [133, 167, 201, 235, 269, 303]) seg(x, 48, x, 76, { t: 2.5, e: 0.5, kind: 'post' });
// slingshots: plyo boxes
const SLING = [
  { A: [54, 488], B: [54, 552], C: [118, 585] },
  { A: [382, 488], B: [382, 552], C: [318, 585] },
];
SLING.forEach((s, i) => { seg(...s.A, ...s.B, { e: .4 }); seg(...s.B, ...s.C, { e: .4 }); s.kick = seg(...s.C, ...s.A, { kind: 'sling', id: i, e: 0.5 }); s.flash = 0; s.cool = 0; });
// plate-stack pop bumpers on the deck
const BUMPERS = [{ x: 180, y: 128, r: 17 }, { x: 256, y: 128, r: 17 }, { x: 218, y: 176, r: 17 }];
BUMPERS.forEach((b, i) => { b.flash = 0; b.cool = 0; b.ring = 0; b.blink = Math.random() * 4; circs.push({ x: b.x, y: b.y, r: b.r, e: 0.5, kind: 'bumper', id: i }); });
// pre-workout scoop on the deck, open to the left; the BULK ramp drops into it from behind
const MW = { x: 352, y: 152, bx0: 344, bx1: 366, by0: 138, by1: 166 };
chain([[MW.bx0, MW.by0], [MW.bx1, MW.by0], [MW.bx1, MW.by1], [MW.bx0, MW.by1]], { t: 2, kind: 'mwbox', e: .3 });
// the scoop's top is tipped a little to the left, so a ball that lands on it rolls off instead of sitting there
seg(MW.bx0, MW.by0 - 1, MW.bx1 + 2, MW.by0 - 6, { t: 1, e: .3, draw: false });
// the lunk alarm on the back wall of the deck
const LUNK = { x: 340, y: 44 };
// the LUNK target: a drop target tucked under the alarm, past the last lane. Knock it down to set off LUNK ALARM mode
const LUNKT = { x: 338, y: 58, fall: 0, resetT: 0, s: seg(326, 54, 350, 62, { kind: 'lunk', t: 2, e: .4, draw: false }) };
// deadlift: three 45 plates on the left of the gym floor are the drop targets
const NPCS = [266, 290, 314].map((y, i) => ({ y, fall: 0, s: seg(64, y - 10, 64, y + 10, { kind: 'drop', id: i, t: 2, e: .35, draw: false }) }));
// standups: the guy staring on the turf wall, the mirror on the plunger lane wall
const STANDS = [
  { x: 59, y: 404, k: 'STARE' }, { x: 418, y: 420, k: 'MIRROR' },
].map((st, i) => Object.assign(st, { cool: 0, flash: 0, s: seg(st.x, st.y - 8, st.x, st.y + 8, { kind: 'stand', id: i, t: 2, e: .45, draw: false }) }));
// no spinner on this table (the engine's spinner is parked off the table)
const SPIN = { x: -999, y: -999, a: 0, w: 0, base: 0, len: 24, t: 4, hub: 8, cool: 0 };
// the kettlebell swinger on the right of the gym floor: a guy swinging a kettlebell back and forth toward the middle.
// He is a fixed post (circ), the bell is a moving circle that bats the ball (see gymMoving). The COOL DOWN rail feeds him
const KB = { px: 374, py: 364, dx: -.41, dy: .912, L0: 17, A: 11, w: 3.4, ph: 0, r: 8.5, x: 0, y: 0, vx: 0, vy: 0, swings: 0, flash: 0, cool: 0, guyCool: 0 };
circs.push({ x: KB.px, y: KB.py, r: 9, e: .6, kind: 'kbguy', id: 0 });
// a speed bag on the left wall where the turf lane comes out, above the left sling: a small teardrop bag hanging under a round rebound board. The bag
// hangs far enough off the wall that the ball can always roll between them. A hit sets it rattling back and forth
// against the board, and while it swings out it can punch the ball back (see sbStep and sbTouch in gym.js)
const SB = { px: 43, py: 456, lo: -3, hi: 4, d: 0, v: 0, r: 6.5, x: 43, y: 506, vx: 0, vy: 0, wob: 0, hits: 0, rattles: 0, flurry: 0, flurryT: -9, cool: 0, flash: 0 };
// a walking treadmill flush in the floor under the bench: its belt pushes a ball that rolls over it sideways, and flips
// direction each time the ball comes back. Open at both ends, so nothing can pin the ball on it
const TREAD = { x0: 166, x1: 270, y0: 392, y1: 410, dir: -1, v: 60, rides: 0, steps: 0, inside: false, flash: 0, belt: 0 };
// the bench press in the middle: the bar is racked high on the uprights at the head of the bench, so the ball rolls
// under the bar and over the pad (the pad is a low bump in the floor, not a wall). Only the plates are in play: each hit is a rep
const BENCH_PAD = [207, 304, 229, 352];
const BENCH = { x: 218, y: 300, pad: BENCH_PAD, plates: [[174, 300], [262, 300]], pr: 12, barZ: 24, cool: [0, 0], flash: [0, 0] };
BENCH.plates.forEach(([x, y], i) => circs.push({ x, y, r: BENCH.pr, e: .55, kind: 'rep', id: i }));
// chalk bucket
const CHALK = { x: 104, y: 372, r: 10, cool: 0, flash: 0, puffs: [] };
circs.push({ x: CHALK.x, y: CHALK.y, r: CHALK.r, e: .5, kind: 'chalk', id: 0 });
// START rollover: starts a PR attempt with referee lights on the TV; the TV sits flush in the floor between the slings
const START = { x: 218, y: 440, flash: 0 };
const TV = { x: 218, y: 505, w: 96, h: 52 };
const POSTER = { horizon: -999, sun: [0, 0, 0], statue: [-999, -999], chad: [-999, -999], knight: [-999, -999] };
// flippers
const FLIP = [
  { px: 168, py: 640, L0: 42, len: 42, r1: 7, r2: 4, rest: 0.5, up: -0.5, a: 0.5, w: 0, side: 0 },
  { px: 268, py: 640, L0: 42, len: 42, r1: 7, r2: 4, rest: Math.PI - 0.5, up: Math.PI + 0.5, a: Math.PI - 0.5, w: 0, side: 1 },
];
/*RAMP_FNS*/
const RAMPS = [
  // LEG DAY (high): up the left side, over the deck rail, and down onto the deck heading into the bumpers
  mkRamp({ name: 'LEG DAY', mx0: 122, mx1: 158, my: 440, h: 62, zEnd: DECK_Z, drop: 130, out: 'deck', layer: 'hi',
    ctrl: [[140, 440], [140, 390], [139, 340], [136, 292], [128, 248], [114, 206], [100, 170], [95, 136], [102, 110], [120, 98], [146, 97]] }),
  // BULK (low): up the right side and over the rail, into the pre-workout scoop
  mkRamp({ name: 'BULK', mx0: 300, mx1: 336, my: 440, h: 46, zEnd: DECK_Z + 1, drop: 90, out: 'mw', layer: 'lo',
    ctrl: [[318, 440], [318, 392], [322, 344], [332, 300], [342, 262], [348, 226], [351, 196], [352, 174], [352, 156]] }),
];
for (const R of RAMPS) { seg(R.mx0, R.my, R.mx0 - 6, R.my + 26, { t: 2 }); seg(R.mx1, R.my, R.mx1 + 6, R.my + 26, { t: 2 }); }
// COOL DOWN: the rail off the right end of the deck, down past the plunger lane and onto the gym floor, aimed
// at the spin bike flywheel. It is entered from the deck only (a ball rolling off the rail's end), so it is kept out of RAMPS
const COOL = mkRamp({ name: 'COOL DOWN', mx0: 386, mx1: XLANE, my: 240, h: DECK_Z, zEnd: 4, drop: 30, out: 'floor', layer: 'hi',
  ctrl: [[404, 238], [405, 262], [404, 284], [400, 302], [394, 318], [387, 330]] });
COOL.pts.forEach((p, i) => { p[2] = +(DECK_Z - (DECK_Z - 3) * smooth01(COOL.s[i] / COOL.L)).toFixed(2); }); COOL.crest = 0;
// inlane rollovers: rolling one lights the ramp on the other side
const INLANES = [{ x: 97, y: 591, ramp: 1, flash: 0 }, { x: 339, y: 591, ramp: 0, flash: 0 }];
// L E G standups on the front of the deck, right half
const SUS = [266, 296, 326].map((x, i) => { const y = Math.round(railY(x) + 9); return { x, y, ch: 'LEG'[i], on: 0, flash: 0, cool: 0, s: seg(x - 8, y, x + 8, y, { kind: 'sus', id: i, t: 3, e: .45, draw: false }) }; });
const DRAIN_Y = 684, TOILET = { x: 218, y: 676 };
const X_MIN = -10, X_MAX = 470, Y_MIN = -40, Y_MAX = 720, VIEW_W = X_MAX - X_MIN;
const PF = [[158, 634], [XL, 560], [XL, 110], ...ARC, [XR, 110], [XR, 700], [XLANE, 700], [XLANE, 560], [278, 634], [268, 716], [168, 716]];
const RAMPS_ART = [...RAMPS, COOL];
const GEOX = { TABLE: 'gym', LAYOUT: 'mezz', DECK_Z, TILT, RAIL, ORBIT, MW, LUNK, LUNKT: { x: 338, y: 58 }, BENCH, CHALK, START, TV, TOILET, KB, TREAD, SB,
  NPCS: NPCS.map(n => n.y), STANDS: STANDS.map(st => ({ x: st.x, y: st.y, k: st.k })),
  RAMPS: RAMPS_ART.map(R => ({ name: R.name, mx0: R.mx0, mx1: R.mx1, my: R.my, h: R.h, out: R.out, layer: R.layer, pts: R.pts })),
  INLANES: INLANES.map(q => ({ x: q.x, y: q.y })), SUS: SUS.map(q => ({ x: q.x, y: q.y, ch: q.ch })) };
