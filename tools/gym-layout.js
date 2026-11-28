// ================= gym table layout: THE MEZZANINE (spliced in by tools/make-gym.py) =================
// Two floors. Upstairs is a raised deck across the back (G A I N S lanes, plate-stack bumpers, the pre-workout
// scoop and the lunk alarm). Downstairs is the gym floor (the bench in the middle, the deadlift on the left,
// the yoga ball on the right, the TV at the bottom). The ball gets upstairs by the LEG DAY ramp, the turf
// sled lane on the left or the plunger, and comes back down the stairs, the turf lane or the COOL DOWN rail,
// which ends on top of the yoga ball and bounces the ball off it into the air.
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
// the lunk alarm on the back wall of the deck
const LUNK = { x: 340, y: 44 };
// deadlift: three 45 plates on the left of the gym floor are the drop targets
const NPCS = [266, 290, 314].map((y, i) => ({ y, fall: 0, s: seg(64, y - 10, 64, y + 10, { kind: 'drop', id: i, t: 2, e: .35, draw: false }) }));
// standups: the guy staring on the turf wall, the mirror on the plunger lane wall
const STANDS = [
  { x: 59, y: 404, k: 'STARE' }, { x: 418, y: 420, k: 'MIRROR' },
].map((st, i) => Object.assign(st, { cool: 0, flash: 0, s: seg(st.x, st.y - 8, st.x, st.y + 8, { kind: 'stand', id: i, t: 2, e: .45, draw: false }) }));
const SPIN = { x: -999, y: -999, a: 0, w: 0, base: 0, len: 27, t: 4.5, hub: 9, cool: 0 };
const TREAD = { x0: -999, x1: -998, y0: -999, y1: -998, push: 0 };
// bench press in the middle of the gym floor: the pad is solid, the bar is a rail, each plate counts a rep
const BENCH = { x: 218, y: 300, pad: [207, 308, 229, 356], plates: [[174, 300], [262, 300]], pr: 12, cool: [0, 0], flash: [0, 0] };
chain([[207, 308], [229, 308], [229, 356], [207, 356], [207, 308]], { t: 2, e: .3, kind: 'bench' });
seg(186, 300, 250, 300, { t: 2.5, e: .4, kind: 'bar' });
BENCH.plates.forEach(([x, y], i) => circs.push({ x, y, r: BENCH.pr, e: .55, kind: 'rep', id: i }));
// chalk bucket and the yoga ball
const CHALK = { x: 104, y: 372, r: 10, cool: 0, flash: 0 };
circs.push({ x: CHALK.x, y: CHALK.y, r: CHALK.r, e: .5, kind: 'chalk', id: 0 });
const YOGA = { x: 370, y: 380, r: 18, sq: 0, cool: 0 };
circs.push({ x: YOGA.x, y: YOGA.y, r: YOGA.r, e: .95, kind: 'yoga', id: 0 });
// START rollover: rolls the slots on the TV; the TV sits flush in the floor between the slings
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
// COOL DOWN: the rail off the right end of the deck, down the power rack and onto the yoga ball. It is entered
// from the deck only (a ball falling off the rail's end), so it is kept out of RAMPS, which are shot from below
const COOL = mkRamp({ name: 'COOL DOWN', mx0: 386, mx1: XLANE, my: 240, h: DECK_Z, zEnd: 44, drop: 60, out: 'yoga', layer: 'hi',
  ctrl: [[404, 238], [405, 270], [404, 302], [398, 332], [388, 354], [377, 368], [371, 374]] });
COOL.pts.forEach((p, i) => { p[2] = +(DECK_Z + (44 - DECK_Z) * smooth01(COOL.s[i] / COOL.L)).toFixed(2); }); COOL.crest = 0;
// inlane rollovers: rolling one lights the ramp on the other side
const INLANES = [{ x: 97, y: 591, ramp: 1, flash: 0 }, { x: 339, y: 591, ramp: 0, flash: 0 }];
// L E G standups on the front of the deck, right half
const SUS = [266, 296, 326].map((x, i) => { const y = Math.round(railY(x) + 9); return { x, y, ch: 'LEG'[i], on: 0, flash: 0, cool: 0, s: seg(x - 8, y, x + 8, y, { kind: 'sus', id: i, t: 3, e: .45, draw: false }) }; });
const DRAIN_Y = 684, TOILET = { x: 218, y: 676 };
const X_MIN = -10, X_MAX = 470, Y_MIN = -40, Y_MAX = 720, VIEW_W = X_MAX - X_MIN;
const PF = [[158, 634], [XL, 560], [XL, 110], ...ARC, [XR, 110], [XR, 700], [XLANE, 700], [XLANE, 560], [278, 634], [268, 716], [168, 716]];
const RAMPS_ART = [...RAMPS, COOL];
const GEOX = { TABLE: 'gym', LAYOUT: 'mezz', DECK_Z, TILT, RAIL, ORBIT, MW, LUNK, BENCH, CHALK, YOGA, START, TV, TOILET,
  NPCS: NPCS.map(n => n.y), STANDS: STANDS.map(st => ({ x: st.x, y: st.y, k: st.k })),
  RAMPS: RAMPS_ART.map(R => ({ name: R.name, mx0: R.mx0, mx1: R.mx1, my: R.my, h: R.h, out: R.out, layer: R.layer, pts: R.pts })),
  INLANES: INLANES.map(q => ({ x: q.x, y: q.y })), SUS: SUS.map(q => ({ x: q.x, y: q.y, ch: q.ch })) };
