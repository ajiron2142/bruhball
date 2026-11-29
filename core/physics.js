/* Bruhball core physics: the ONE ball and flipper feel every table plays with.
   This is GRIP, picked in the feel lab (Nov 2026). Every table loads this file and calls these functions;
   no table sets its own gravity, drag, flipper speed, bounce or grip. A table can change how things LOOK
   (flipper skins, art), and its own toys and events, but never how the ball and flippers PLAY.
   The feel lab (feel-lab/index.html) and the bots (tools/feel-sim.js) use the same numbers. */
(function () {
  const CORE = {
    name: 'Grip',
    grav: 1.1,     // gravity, times the tables' 620
    drag: .0427,   // air drag per second, the same at every speed
    qdrag: 0,      // extra drag that grows with speed (per second, per 1000 speed)
    maxv: 1700,    // top speed
    up: 39.1,      // flipper swing speed going up (radians a second)
    down: 22,      // flipper fall speed
    ramp: 0,       // 0 = the flipper hits full speed at once; above 0 it speeds up through the swing
    fe: .301,      // flipper bounce while it swings
    ce: .0673,     // flipper bounce while it sits still (low = a falling ball dies on it, so you can cradle)
    ffr: .0039,    // flipper slide loss each physics step the ball touches a flipper (small, or it feels glued)
    fmu: .325,     // flipper grip on a hit: rubber that bites when the ball hits or is hit, never while it rolls
    power: .995,   // how much of the flipper's speed goes into the ball
    shot: 0,       // the slowest a ball can leave a swinging flipper (0 = no floor)
    wallE: 1,      // wall and post bounce, times each wall's own value (capped at .92)
    wallFr: .0015, // wall grip
    spin: 0,       // ball spin (0 = the ball slides and never spins)
    tip: 0,        // hit spot: above 0 the flipper tip hits harder than the base
    slingK: 1,     // slingshot kick, times 360
    popK: 1,       // pop bumper kick, times 520
    hitVn: 60      // the flipper's grip only bites on a hit faster than this
  };
  // Ball against a surface moving at (svx, svy): push out, bounce by e, lose fr of the sliding speed,
  // and on a real hit let the rubber bite (mu) so shots leave true.
  function resolve(b, nx, ny, pen, e, svx, svy, fr, mu = 0) {
    b.x += nx * pen; b.y += ny * pen;
    const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      const tvx = rvx - vn * nx, tvy = rvy - vn * ny; b.vx -= tvx * fr; b.vy -= tvy * fr;
      if (mu > 0 && vn < -CORE.hitVn) {
        const tl = Math.hypot(tvx, tvy) * (1 - fr);
        if (tl > 1e-6) { const d = Math.min(tl, mu * (1 + e) * -vn) / tl * (1 - fr); b.vx -= tvx * d; b.vy -= tvy * d; }
      }
      if (CORE.spin > 0) {
        const tx = -ny, ty = nx, slip = ((b.vx - svx) * tx + (b.vy - svy) * ty) - (b.w || 0) * b.r, k = Math.min(1, CORE.spin) * slip;
        b.vx -= tx * k * 2 / 7; b.vy -= ty * k * 2 / 7; b.w = (b.w || 0) + k * 5 / 7 / b.r;
      }
    }
    return vn;
  }
  // gravity and drag for one physics step (g: an event's gravity multiplier, 1 normally)
  function fall(b, dt, g = 1) {
    b.vy += 620 * CORE.grav * g * dt;
    const damp = 1 - (CORE.drag + CORE.qdrag * Math.hypot(b.vx, b.vy) / 1000) * dt; b.vx *= damp; b.vy *= damp; b.w = (b.w || 0) * damp;
  }
  // turn one flipper toward up or rest; sets f.a (angle) and f.w (angular speed)
  function flip(f, pressed, dt) {
    const target = pressed ? f.up : f.rest, prev = f.a;
    let sp = pressed ? CORE.up : CORE.down;
    if (pressed && CORE.ramp > 0) { f.sv = Math.min(CORE.up, (f.sv || 0) + CORE.ramp * dt); sp = f.sv; } else f.sv = 0;
    const dir = Math.sign(target - f.a); f.a += dir * sp * dt; if ((target - f.a) * dir < 0) { f.a = target; f.sv = 0; }
    f.w = (f.a - prev) / dt;
  }
  // ball against a flipper: t = where along it (0 base, 1 tip), (cx, cy) = the contact point
  function flipHit(b, f, t, nx, ny, pen, cx, cy) {
    const pw = CORE.power * (1 + CORE.tip * (t - .5)), moving = Math.abs(f.w) > 1;
    const vn = resolve(b, nx, ny, pen, moving ? CORE.fe : CORE.ce, -f.w * (cy - f.py) * pw, f.w * (cx - f.px) * pw, CORE.ffr, CORE.fmu);
    if (moving && CORE.shot > 0 && vn < 0 && f.a !== f.rest && Math.sign(f.w) === Math.sign(f.up - f.rest)) {
      const s2 = Math.hypot(b.vx, b.vy); if (s2 < CORE.shot && s2 > 1) { b.vx *= CORE.shot / s2; b.vy *= CORE.shot / s2; }
    }
    return vn;
  }
  const wall = e => Math.min(.92, e * CORE.wallE);           // bounce off a plain wall or post
  function cap(b, maxv = CORE.maxv) { const s2 = b.vx * b.vx + b.vy * b.vy; if (s2 > maxv * maxv) { const k = maxv / Math.sqrt(s2); b.vx *= k; b.vy *= k; } }
  window.BB = Object.assign(window.BB || {}, { CORE, resolve, fall, flip, flipHit, wall, cap });
})();
