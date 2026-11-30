/* Bruhball flipper kit: the lower playfield every table will share once one is picked.
   Ball size, flipper length, thickness and angles, the gap between the flipper tips, the inlanes that feed
   the flippers and the slingshots above them. A table can reskin the flippers, ball and slings however it
   likes, but their shape and size (the hitbox) come from here, so a flip plays the same on every table.
   Every table builds its lower playfield from STANDARD (below). KIT0 is the bottom the tables had before it, kept so
   the feel lab and the bot tests can still compare against it.

   Units are the tables' own (the playfield is 412 wide, from x 12 to 424; the flippers' middle is x 218).
   Everything is built for the left side and mirrored (x -> 436 - x) for the right. */
(function () {
  const KIT0 = {
    name: 'NOW',
    br: 8,        // ball radius
    len: 42,      // flipper length, pivot to tip
    r1: 7,        // flipper half-thickness at the pivot
    r2: 4,        // flipper half-thickness at the tip
    rest: .5,     // flipper angle at rest, below flat (radians; .5 = 29 degrees)
    lift: .5,     // flipper angle held up, above flat
    gap: 18.283064801208695,   // clear gap between the two tips at rest (what a ball has to fit through to drain down the middle)
    inw: 25.955926333818454,    // inlane width: from the inlane guide to the bottom edge of the sling (centre lines)
    slW: 64,      // sling length along its bottom edge (x span)
    slH: 64,      // sling height along its outer edge
    slDy: .4576,  // how much lower the sling's inner corner sits than a bottom edge parallel to the inlane
    smooth: 0,    // 1: the inlane runs in one straight line onto the flipper. 0 (today's tables): the inlane ends just
                  // behind the flipper and a short flatter bridge crosses the pivot, which leaves a little shelf the
                  // ball slows on and then drops off
  };
  // THE STANDARD: picked in the feel lab (Slim+ there). Slimmer slings set a little taller, a slightly narrower
  // inlane, a thinner flipper tip, and the inlane running in one straight line onto the flipper. With Grip it beat
  // the old bottom (KIT0) on the bots beyond luck, mostly on aim and cradling.
  const STANDARD = Object.assign({}, KIT0, { name: 'STANDARD', smooth: 1, r2: 3.6, inw: 24.439, slH: 66.927 });
  const CX = 218, PY = 640, GX = 40, GY = 574, SLX = 54;
  // Everything the kit builds. walls: [ax, ay, bx, by, opts] for the table's own seg(); slings: A, B, C corners
  // (the kick edge is C to A); flips: the two flippers; feed: a ball coming down each inlane (x, y, direction).
  function lower(k) {
    const K = Object.assign({}, KIT0, k);
    const tipX = (2 * CX - K.gap) / 2 - K.r2, px = tipX - K.len * Math.cos(K.rest), s = K.r1 / 7;
    let GE = [px - 10 * s, PY - 6 * s], BRG = [px + 1.8 * s, PY - 3.6 * s];
    if (K.smooth) {
      // aim the inlane guide straight at the flipper's pivot so the ball rolls off it and onto the flipper with no
      // shelf: the guide's top edge runs tangent to the top of the pivot (guide half-width 3), and the guide ends there
      const q = K.r1 - 3, ddx = px - GX, ddy = PY - GY, d = Math.hypot(ddx, ddy), a = Math.atan2(ddy, ddx) - Math.asin(q / d);
      GE = [px + q * Math.sin(a), PY - q * Math.cos(a)];
    }
    const dx = GE[0] - GX, dy = GE[1] - GY, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = uy, ny = -ux;
    const ox = GX + nx * K.inw, oy = GY + ny * K.inw, B = [SLX, oy + uy * (SLX - ox) / ux];
    const C = [SLX + K.slW, B[1] + uy * K.slW / ux + K.slDy], A = [SLX, B[1] - K.slH], postTop = A[1] - 20;
    const mx = ox - nx * K.inw / 2, my = oy - ny * K.inw / 2, fx = 58, feed = [fx, my + uy * (fx - mx) / ux, ux, uy];
    const M = p => [436 - p[0], p[1]];
    const mw = w => { const a = M([w[0], w[1]]), b = M([w[2], w[3]]); return [a[0], a[1], b[0], b[1], w[4]]; };
    const post = [GX, postTop, GX, GY, { t: 3 }], guide = [GX, GY, GE[0], GE[1], { t: 3 }];   // outlane post and inlane guide down to the flipper
    const roof = [GX, postTop, A[0], A[1], { t: 2 }];                                         // roof over the slot between guide and sling
    const bridge = [GE[0], GE[1], BRG[0], BRG[1], { t: 3 }];                                  // bridge onto the flipper's pivot
    // (in the order the tables have always built them, so today's kit plays exactly as before)
    const walls = [post, guide, mw(post), mw(guide), roof, mw(roof)].concat(K.smooth ? [] : [bridge, mw(bridge)]);
    const slings = [{ A, B, C }, { A: M(A), B: M(B), C: M(C) }];
    const flips = [
      { px, py: PY, len: K.len, r1: K.r1, r2: K.r2, rest: K.rest, up: -K.lift },
      { px: 436 - px, py: PY, len: K.len, r1: K.r1, r2: K.r2, rest: Math.PI - K.rest, up: Math.PI + K.lift },
    ];
    // inlane: where the left guide ends on the flipper (the right one is its mirror), for tables whose inlane starts
    // somewhere else (the tables without outlanes run it from the side wall)
    return { K, br: K.br, walls, slings, flips, inlaneEnd: [GE, M(GE)], feed: { L: feed, R: [436 - feed[0], feed[1], -ux, uy] } };
  }
  // A kit has to be a real pinball bottom: a ball fits down the middle between the resting tips (so it can drain),
  // fits in the inlanes, and the sling stays clear of the flipper. A kit that breaks one of these isn't a kit.
  function check(k) {
    const g = lower(k), K = g.K, d = 2 * K.br, bad = [];
    if (K.gap < d + 2) bad.push('ball can\'t fall between the tips');
    if (K.inw - 5 < d + 2) bad.push('ball doesn\'t fit the inlane');
    const f = g.flips[0], C = g.slings[0].C;
    if (C[0] > f.px - f.r1 - 4) bad.push('sling runs into the flipper');
    if (K.br > 9) bad.push('ball too big for the plunger lane');
    return bad;
  }
  window.BB = Object.assign(window.BB || {}, { KIT0, STANDARD, lower, checkKit: check });
})();
