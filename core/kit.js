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
    return { K, br: K.br, walls, slings, flips, inlaneEnd: [GE, M(GE)], feed: { L: feed, R: [436 - feed[0], feed[1], -ux, uy] }, flush: flushen(walls, slings[0], M) };
  }
  // THE FLUSH SLING (the standard look and hitbox since 2026-11-30): the tip rounded off (radius 7), the sling filled
  // solid out to its outlane post, and the roof running straight on from the kick edge to the top of the post, so the
  // post, the roof and the kick edge read as one outline, all one wall width (3), with no step or sliver between them.
  // Physics and drawing come from the same points: walls (replaces the kit's own), and for each sling its kick edge,
  // the arc round the tip, its back edge down to the post, and the outline to fill.
  function flushen(walls, q, M) {
    const R = 7, T = 3, { A, B, C } = q, GX = walls[0][0];
    const u1 = norm([B[0] - C[0], B[1] - C[1]]), u2 = norm([A[0] - C[0], A[1] - C[1]]);
    const th = Math.acos(u1[0] * u2[0] + u1[1] * u2[1]), d = R / Math.tan(th / 2), bis = norm([u1[0] + u2[0], u1[1] + u2[1]]), k = R / Math.sin(th / 2);
    const c = [C[0] + bis[0] * k, C[1] + bis[1] * k], p1 = [C[0] + u1[0] * d, C[1] + u1[1] * d], p2 = [C[0] + u2[0] * d, C[1] + u2[1] * d];
    let a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]), a2 = Math.atan2(p2[1] - c[1], p2[0] - c[0]);
    while (a2 - a1 > Math.PI) a2 -= 2 * Math.PI; while (a1 - a2 > Math.PI) a2 += 2 * Math.PI;
    const arc = [0, 1, 2, 3, 4, 5, 6].map(j => [c[0] + Math.cos(a1 + (a2 - a1) * j / 6) * R, c[1] + Math.sin(a1 + (a2 - a1) * j / 6) * R]);
    const top = A[1] + (GX - A[0]) * (A[1] - C[1]) / (A[0] - C[0]);          // the kick edge's line, carried on to the post
    const ey = B[1] + (GX - B[0]) * (C[1] - B[1]) / (C[0] - B[0]);           // the back edge's line, down to the post
    const L = { A, B, C, kick: [p2, A], arc, back: [p1, [GX, ey]], poly: [[GX, top], A, ...arc.slice().reverse(), [GX, ey]] };
    const Rt = { A: M(A), B: M(B), C: M(C), kick: [M(p2), M(A)], arc: arc.map(M), back: [M(p1), M([GX, ey])], poly: L.poly.map(M) };
    const post = [GX, top, GX, walls[0][3], { t: T }], roof = [GX, top, A[0], A[1], { t: T }], mw = w => { const a = M([w[0], w[1]]), b = M([w[2], w[3]]); return [a[0], a[1], b[0], b[1], w[4]]; };
    return { walls: [post, walls[1], mw(post), walls[3], roof, mw(roof)], slings: [L, Rt] };
  }
  function norm(v) { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }
  // Builds a table's lower walls and flush slings with the table's own seg(), and returns its SLING list (each with
  // its kick seg, flash and cooldown). extra: options added to every seg (the feel lab tags its kit segs).
  function addSlings(KIT, seg, extra = {}) {
    const o = x => Object.assign({}, extra, x);
    for (const w of KIT.flush.walls) seg(w[0], w[1], w[2], w[3], o(w[4]));
    return KIT.flush.slings.map((q, i) => {
      const s = Object.assign({}, q, { flash: 0, cool: 0 });
      s.kick = seg(...q.kick[0], ...q.kick[1], o({ kind: 'sling', id: i, e: 0.5, t: 3 }));
      for (let j = 0; j < 6; j++) seg(...q.arc[j], ...q.arc[j + 1], o({ e: .4, t: 3 }));
      seg(...q.back[0], ...q.back[1], o({ e: .4, t: 3 }));
      return s;
    });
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
  window.BB = Object.assign(window.BB || {}, { KIT0, STANDARD, lower, addSlings, checkKit: check });
})();
