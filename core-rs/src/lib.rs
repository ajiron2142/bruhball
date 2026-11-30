//! Bruhball core: the ONE ball and flipper feel every table plays with.
//!
//! This is the clean-slate Rust core (see ARCHITECTURE.md). It holds only physics: ball motion, gravity and drag,
//! collision with walls, posts, slings, pop bumpers, flippers and moving toys, ball against ball, flipper swing,
//! sling and pop kicks and the top speed. It reports every contact as an event; the table's script decides what a
//! contact means for the game (points, lights, modes, sounds).
//!
//! Rules this file keeps:
//! - `no_std`, no heap: fixed-capacity arrays only. Floats stay (no fixed-point). Math goes through `libm`, so every
//!   platform gets the same numbers. This only keeps a tiny-hardware port possible someday; it must never cost the
//!   web, iPad or Steam builds anything.
//! - The feel is GRIP, the shared standard. No table sets its own numbers. `core/physics.js` (the JavaScript core,
//!   still used by tables that haven't moved over) has the same numbers, and the two must agree.
//! - Operation order follows the JavaScript core exactly, so a table on this core replays the same as on the old one.
//!
//! The interface is plain `extern "C"` functions over numbers, so any host can call it: WebAssembly from the
//! browser today (`core/rs.js`), a native app later.
#![cfg_attr(not(feature = "std"), no_std)]

// ---------------------------------------------------------------- the standard feel (Grip)
const GRAV: f64 = 1.1; // gravity, times 620
const DRAG: f64 = 0.0427; // air drag per second
const MAXV: f64 = 1700.0; // top speed
const UP: f64 = 39.1; // flipper swing speed going up (radians a second)
const DOWN: f64 = 22.0; // flipper fall speed
const FE: f64 = 0.301; // flipper bounce while it swings
const CE: f64 = 0.0673; // flipper bounce while it sits still
const FFR: f64 = 0.0039; // flipper slide loss per substep of contact
const FMU: f64 = 0.325; // flipper grip on a real hit
const POWER: f64 = 0.995; // share of the flipper's speed that goes into the ball
const WALL_E: f64 = 1.0; // wall and post bounce, times each wall's own (capped at .92)
const WALL_FR: f64 = 0.0015; // wall grip
const SLING_K: f64 = 1.0; // slingshot kick, times 360
const POP_K: f64 = 1.0; // pop bumper kick, times 520
const HIT_VN: f64 = 60.0; // flipper grip bites only on a hit faster than this
const SLING_VN: f64 = -30.0; // a sling kicks on a hit faster than this
const SLING_COOL: f64 = 0.08; // and then rests this long

// ---------------------------------------------------------------- capacities
pub const MAX_SEGS: usize = 512;
pub const MAX_CIRCS: usize = 32;
pub const MAX_FLIPS: usize = 4;
pub const MAX_MOVERS: usize = 8;
pub const MAX_EVENTS: usize = 64;
pub const EV_LEN: usize = 8;

// segment flags
pub const SEG_ONEWAY: u32 = 1; // solid from one side only
pub const SEG_PLAIN: u32 = 2; // a plain wall or post: bounce is min(.92, e * WALL_E)
pub const SEG_SLING: u32 = 4; // a slingshot face: kicks the ball
// circle flags
pub const CIRC_POP: u32 = 1; // a pop bumper: kicks the ball out

// event types: [type, index, vn, nx, ny, x, y, extra]
pub const EV_SEG: f64 = 1.0; // extra = 1 if a sling kicked; x, y = the ball
pub const EV_CIRC: f64 = 2.0; // x, y = the ball
pub const EV_FLIP: f64 = 3.0; // x, y = contact point; extra = flipper angular speed
pub const EV_MOVER: f64 = 4.0; // vn = closing speed before the bounce; extra = the toy's own speed along the normal
pub const EV_SHOVE: f64 = 5.0; // a ball hung around a toy too long and got shoved off

#[derive(Clone, Copy)]
struct Seg {
    ax: f64, ay: f64, bx: f64, by: f64, t: f64, e: f64, flags: u32, on: bool,
    dx: f64, dy: f64, l2: f64, nx: f64, ny: f64, x0: f64, x1: f64, y0: f64, y1: f64, cool: f64,
}
#[derive(Clone, Copy)]
struct Circ { x: f64, y: f64, r: f64, e: f64, flags: u32 }
#[derive(Clone, Copy)]
struct Flip { px: f64, py: f64, len: f64, r1: f64, r2: f64, rest: f64, up: f64, a: f64, w: f64 }
#[derive(Clone, Copy)]
struct Mover { x: f64, y: f64, vx: f64, vy: f64, r: f64, e: f64, fr: f64, push_x: f64, push_y: f64, rest: f64 }
#[derive(Clone, Copy)]
struct Ball { x: f64, y: f64, vx: f64, vy: f64, r: f64 }

const SEG0: Seg = Seg { ax: 0., ay: 0., bx: 0., by: 0., t: 0., e: 0., flags: 0, on: false, dx: 0., dy: 0., l2: 0., nx: 0., ny: 0., x0: 0., x1: 0., y0: 0., y1: 0., cool: 0. };
const CIRC0: Circ = Circ { x: 0., y: 0., r: 0., e: 0., flags: 0 };
const FLIP0: Flip = Flip { px: 0., py: 0., len: 0., r1: 0., r2: 0., rest: 0., up: 0., a: 0., w: 0. };
const MOVER0: Mover = Mover { x: 0., y: 0., vx: 0., vy: 0., r: 0., e: 0., fr: 0., push_x: 0., push_y: 0., rest: 0. };

pub struct Core {
    segs: [Seg; MAX_SEGS], nsegs: usize,
    circs: [Circ; MAX_CIRCS], ncircs: usize,
    flips: [Flip; MAX_FLIPS], nflips: usize,
    movers: [Mover; MAX_MOVERS], nmovers: usize,
    margin: f64,
    /// the host's window onto one ball (x, y, vx, vy, r) or, for `pair`, two
    pub io: [f64; 10],
    pub ev: [f64; MAX_EVENTS * EV_LEN],
    nev: usize,
}

impl Core {
    pub const fn new() -> Self {
        Core { segs: [SEG0; MAX_SEGS], nsegs: 0, circs: [CIRC0; MAX_CIRCS], ncircs: 0, flips: [FLIP0; MAX_FLIPS], nflips: 0,
            movers: [MOVER0; MAX_MOVERS], nmovers: 0, margin: 0.0, io: [0.; 10], ev: [0.; MAX_EVENTS * EV_LEN], nev: 0 }
    }
    pub fn reset(&mut self, ball_max_r: f64) {
        self.nsegs = 0; self.ncircs = 0; self.nflips = 0; self.nmovers = 0; self.nev = 0; self.margin = ball_max_r + 2.0;
    }

    // ------------------------------------------------------------ layout
    fn place_seg(s: &mut Seg, ax: f64, ay: f64, bx: f64, by: f64, margin: f64) {
        s.ax = ax; s.ay = ay; s.bx = bx; s.by = by;
        let dx = bx - ax; let dy = by - ay; let l = js_hypot(dx, dy);
        s.dx = dx; s.dy = dy; s.l2 = dx * dx + dy * dy;
        let mut nx = -dy / l; let mut ny = dx / l;
        if ny > 0.0 { nx = -nx; ny = -ny; }
        s.nx = nx; s.ny = ny;
        let m = s.t + margin;
        s.x0 = min(ax, bx) - m; s.x1 = max(ax, bx) + m; s.y0 = min(ay, by) - m; s.y1 = max(ay, by) + m;
    }
    /// flip_normal: the one-way side faces down instead of up (a drop gap, solid from below)
    pub fn add_seg(&mut self, ax: f64, ay: f64, bx: f64, by: f64, t: f64, e: f64, flags: u32, flip_normal: bool) -> i32 {
        if self.nsegs >= MAX_SEGS { return -1; }
        let margin = self.margin;
        let s = &mut self.segs[self.nsegs];
        *s = SEG0; s.t = t; s.e = e; s.flags = flags; s.on = true;
        Self::place_seg(s, ax, ay, bx, by, margin);
        if flip_normal { s.nx = -s.nx; s.ny = -s.ny; }
        self.nsegs += 1; (self.nsegs - 1) as i32
    }
    pub fn move_seg(&mut self, i: usize, ax: f64, ay: f64, bx: f64, by: f64) {
        if i >= self.nsegs { return; }
        let margin = self.margin; let s = &mut self.segs[i];
        let (fnx, fny) = (s.nx, s.ny);
        Self::place_seg(s, ax, ay, bx, by, margin);
        // keep the side the segment was built facing
        if s.nx * fnx + s.ny * fny < 0.0 { s.nx = -s.nx; s.ny = -s.ny; }
    }
    pub fn set_seg_on(&mut self, i: usize, on: bool) { if i < self.nsegs { self.segs[i].on = on; } }
    pub fn seg_on(&self, i: usize) -> bool { i < self.nsegs && self.segs[i].on }
    pub fn add_circ(&mut self, x: f64, y: f64, r: f64, e: f64, flags: u32) -> i32 {
        if self.ncircs >= MAX_CIRCS { return -1; }
        self.circs[self.ncircs] = Circ { x, y, r, e, flags }; self.ncircs += 1; (self.ncircs - 1) as i32
    }
    pub fn add_flip(&mut self, px: f64, py: f64, len: f64, r1: f64, r2: f64, rest: f64, up: f64) -> i32 {
        if self.nflips >= MAX_FLIPS { return -1; }
        self.flips[self.nflips] = Flip { px, py, len, r1, r2, rest, up, a: rest, w: 0.0 }; self.nflips += 1; (self.nflips - 1) as i32
    }
    pub fn flip_state(&self, i: usize) -> (f64, f64) { if i < self.nflips { (self.flips[i].a, self.flips[i].w) } else { (0.0, 0.0) } }
    pub fn set_flip(&mut self, i: usize, a: f64, w: f64) { if i < self.nflips { self.flips[i].a = a; self.flips[i].w = w; } }
    pub fn add_mover(&mut self, r: f64, e: f64, fr: f64, push_x: f64, push_y: f64) -> i32 {
        if self.nmovers >= MAX_MOVERS { return -1; }
        self.movers[self.nmovers] = Mover { r, e, fr, push_x, push_y, ..MOVER0 }; self.nmovers += 1; (self.nmovers - 1) as i32
    }
    pub fn set_mover(&mut self, i: usize, x: f64, y: f64, vx: f64, vy: f64) {
        if i < self.nmovers { let m = &mut self.movers[i]; m.x = x; m.y = y; m.vx = vx; m.vy = vy; }
    }

    // ------------------------------------------------------------ time
    /// once a frame: sling rest timers run down
    pub fn tick(&mut self, dt: f64) { for s in self.segs[..self.nsegs].iter_mut() { if s.flags & SEG_SLING != 0 { s.cool -= dt; } } }

    /// turn each flipper toward up (pressed) or rest; bit i of `pressed` is flipper i
    pub fn move_flippers(&mut self, dt: f64, pressed: u32) {
        for (i, f) in self.flips[..self.nflips].iter_mut().enumerate() {
            let p = pressed >> i & 1 != 0;
            let target = if p { f.up } else { f.rest }; let prev = f.a;
            let sp = if p { UP } else { DOWN };
            let dir = js_sign(target - f.a);
            f.a += dir * sp * dt;
            if (target - f.a) * dir < 0.0 { f.a = target; }
            f.w = (f.a - prev) / dt;
        }
    }

    fn event(&mut self, kind: f64, i: usize, vn: f64, nx: f64, ny: f64, x: f64, y: f64, extra: f64) {
        if self.nev >= MAX_EVENTS { return; }
        let o = self.nev * EV_LEN;
        self.ev[o..o + EV_LEN].copy_from_slice(&[kind, i as f64, vn, nx, ny, x, y, extra]);
        self.nev += 1;
    }

    /// one substep for the ball in `io[0..5]`: gravity and drag, move, collide with everything, cap the speed.
    /// Writes the ball back and returns how many events are in `ev`.
    pub fn step_ball(&mut self, dt: f64) -> usize {
        self.nev = 0;
        let mut b = Ball { x: self.io[0], y: self.io[1], vx: self.io[2], vy: self.io[3], r: self.io[4] };
        // gravity and drag
        b.vy += 620.0 * GRAV * 1.0 * dt;
        let damp = 1.0 - DRAG * dt; b.vx *= damp; b.vy *= damp;
        b.x += b.vx * dt; b.y += b.vy * dt;
        let r0 = b.r;
        // walls, posts, gates, slings and everything else made of segments
        for i in 0..self.nsegs {
            let s = self.segs[i];
            if !s.on || b.x < s.x0 || b.x > s.x1 || b.y < s.y0 || b.y > s.y1 { continue; }
            let t = clamp01(((b.x - s.ax) * s.dx + (b.y - s.ay) * s.dy) / s.l2);
            let qx = s.ax + s.dx * t; let qy = s.ay + s.dy * t; let ex = b.x - qx; let ey = b.y - qy;
            let d2 = ex * ex + ey * ey; let rr = r0 + s.t;
            if d2 >= rr * rr { continue; }
            if s.flags & SEG_ONEWAY != 0 && (b.vx * s.nx + b.vy * s.ny >= 0.0 || (b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny < 0.0) { continue; }
            let d = or_tiny(libm::sqrt(d2)); let nx = ex / d; let ny = ey / d;
            let e = if s.flags & SEG_PLAIN != 0 { min(0.92, s.e * WALL_E) } else { s.e };
            let vn = resolve(&mut b, nx, ny, rr - d, e, 0.0, 0.0, WALL_FR, 0.0);
            let mut kicked = 0.0;
            if s.flags & SEG_SLING != 0 && vn < SLING_VN && s.cool <= 0.0 {
                b.vx += nx * 360.0 * SLING_K; b.vy += ny * 360.0 * SLING_K; self.segs[i].cool = SLING_COOL; kicked = 1.0;
            }
            self.event(EV_SEG, i, vn, nx, ny, b.x, b.y, kicked);
        }
        // pop bumpers and other round things
        for i in 0..self.ncircs {
            let c = self.circs[i];
            let ex = b.x - c.x; let ey = b.y - c.y; let d2 = ex * ex + ey * ey; let rr = r0 + c.r;
            if d2 >= rr * rr { continue; }
            let d = or_tiny(libm::sqrt(d2)); let nx = ex / d; let ny = ey / d;
            let vn = resolve(&mut b, nx, ny, rr - d, c.e, 0.0, 0.0, WALL_FR, 0.0);
            if c.flags & CIRC_POP != 0 {
                let out = b.vx * nx + b.vy * ny; let want = 520.0 * POP_K;
                if out < want { b.vx += nx * (want - out); b.vy += ny * (want - out); }
            }
            self.event(EV_CIRC, i, vn, nx, ny, b.x, b.y, 0.0);
        }
        // flippers: a capsule from base (radius r1) to tip (r2)
        for i in 0..self.nflips {
            let f = self.flips[i];
            let ca = libm::cos(f.a); let sa = libm::sin(f.a);
            let tx = f.px + ca * f.len; let ty = f.py + sa * f.len; let dx = tx - f.px; let dy = ty - f.py;
            let t = clamp01(((b.x - f.px) * dx + (b.y - f.py) * dy) / (f.len * f.len));
            let r = f.r1 + (f.r2 - f.r1) * t; let qx = f.px + dx * t; let qy = f.py + dy * t;
            let ex = b.x - qx; let ey = b.y - qy; let d2 = ex * ex + ey * ey; let rr = r0 + r;
            if d2 >= rr * rr { continue; }
            let d = or_tiny(libm::sqrt(d2)); let nx = ex / d; let ny = ey / d; let cx = qx + nx * r; let cy = qy + ny * r;
            let moving = libm::fabs(f.w) > 1.0;
            let vn = resolve(&mut b, nx, ny, rr - d, if moving { FE } else { CE }, -f.w * (cy - f.py) * POWER, f.w * (cx - f.px) * POWER, FFR, FMU);
            self.event(EV_FLIP, i, vn, nx, ny, cx, cy, f.w);
        }
        // moving toys (the table moves them; the core only bounces the ball off them)
        for i in 0..self.nmovers {
            let m = self.movers[i];
            let ex = b.x - m.x; let ey = b.y - m.y; let d2 = ex * ex + ey * ey; let rr = r0 + m.r;
            // a ball that keeps hanging around a toy (wedged against a wall) gets shoved off after a moment
            if d2 < (rr + 8.0) * (rr + 8.0) && js_hypot(b.vx, b.vy) < 200.0 {
                self.movers[i].rest += dt;
                if self.movers[i].rest > 0.5 {
                    self.movers[i].rest = 0.0; b.vx = m.push_x; b.vy = m.push_y;
                    self.event(EV_SHOVE, i, 0.0, 0.0, 0.0, b.x, b.y, 0.0);
                    continue;
                }
            } else if d2 > (rr + 24.0) * (rr + 24.0) { self.movers[i].rest = 0.0; }
            if d2 >= rr * rr { continue; }
            let d = or_tiny(libm::sqrt(d2)); let nx = ex / d; let ny = ey / d;
            let close = (b.vx - m.vx) * nx + (b.vy - m.vy) * ny; let jab = m.vx * nx + m.vy * ny;
            resolve(&mut b, nx, ny, rr - d, m.e, m.vx, m.vy, m.fr, 0.0);
            self.event(EV_MOVER, i, close, nx, ny, b.x, b.y, jab);
        }
        // top speed
        let s2 = b.vx * b.vx + b.vy * b.vy;
        if s2 > MAXV * MAXV { let k = MAXV / libm::sqrt(s2); b.vx *= k; b.vy *= k; }
        self.io[0] = b.x; self.io[1] = b.y; self.io[2] = b.vx; self.io[3] = b.vy;
        self.nev
    }

    /// two balls (io[0..5] and io[5..10]) knock each other about: equal mass, a little lively.
    /// Returns the closing speed (below 0 if they hit), or 0 if they don't touch.
    pub fn pair(&mut self) -> f64 {
        let io = &mut self.io;
        let dx = io[5] - io[0]; let dy = io[6] - io[1]; let d2 = dx * dx + dy * dy; let rr = io[4] + io[9];
        if d2 >= rr * rr || d2 < 1e-6 { return 0.0; }
        let d = libm::sqrt(d2); let nx = dx / d; let ny = dy / d; let pen = (rr - d) / 2.0;
        io[0] -= nx * pen; io[1] -= ny * pen; io[5] += nx * pen; io[6] += ny * pen;
        let vn = (io[7] - io[2]) * nx + (io[8] - io[3]) * ny;
        if vn < 0.0 { let j = -(1.0 + 0.9) * vn / 2.0; io[2] -= j * nx; io[3] -= j * ny; io[7] += j * nx; io[8] += j * ny; }
        vn
    }
}

// ---------------------------------------------------------------- helpers
/// Ball against a surface moving at (svx, svy): push out, bounce by e, lose fr of the sliding speed, and on a real
/// hit let the rubber bite (mu) so shots leave true.
#[inline(always)]
fn resolve(b: &mut Ball, nx: f64, ny: f64, pen: f64, e: f64, svx: f64, svy: f64, fr: f64, mu: f64) -> f64 {
    b.x += nx * pen; b.y += ny * pen;
    let rvx = b.vx - svx; let rvy = b.vy - svy; let vn = rvx * nx + rvy * ny;
    if vn < 0.0 {
        b.vx -= (1.0 + e) * vn * nx; b.vy -= (1.0 + e) * vn * ny;
        let tvx = rvx - vn * nx; let tvy = rvy - vn * ny; b.vx -= tvx * fr; b.vy -= tvy * fr;
        if mu > 0.0 && vn < -HIT_VN {
            let tl = js_hypot(tvx, tvy) * (1.0 - fr);
            if tl > 1e-6 { let d = min(tl, mu * (1.0 + e) * -vn) / tl * (1.0 - fr); b.vx -= tvx * d; b.vy -= tvy * d; }
        }
    }
    vn
}
#[inline(always)]
fn clamp01(t: f64) -> f64 { if t < 0.0 { 0.0 } else if t > 1.0 { 1.0 } else { t } }
/// `Math.sqrt(d2) || 1e-4`: a zero (or NaN) distance becomes a tiny one
#[inline(always)]
fn or_tiny(d: f64) -> f64 { if d == 0.0 || d != d { 1e-4 } else { d } }
/// JavaScript's Math.min for the values we use (no NaN)
#[inline(always)]
fn min(a: f64, b: f64) -> f64 { if a < b { a } else { b } }
#[inline(always)]
fn max(a: f64, b: f64) -> f64 { if a > b { a } else { b } }
/// JavaScript's Math.sign: 0 stays 0
#[inline(always)]
fn js_sign(x: f64) -> f64 { if x > 0.0 { 1.0 } else if x < 0.0 { -1.0 } else { x } }
/// JavaScript's Math.hypot as V8 computes it (scaled Kahan sum), so the two cores agree to the last bit
pub fn js_hypot(a: f64, b: f64) -> f64 {
    let a = libm::fabs(a); let b = libm::fabs(b);
    if a == f64::INFINITY || b == f64::INFINITY { return f64::INFINITY; }
    if a != a || b != b { return f64::NAN; }
    let m = max(a, b);
    if m == 0.0 { return 0.0; }
    let mut sum = 0.0f64; let mut comp = 0.0f64;
    for v in [a, b] {
        let n = v / m; let summand = n * n - comp; let prelim = sum + summand;
        comp = (prelim - sum) - summand; sum = prelim;
    }
    libm::sqrt(sum) * m
}

// ---------------------------------------------------------------- the C interface (WebAssembly and native hosts)
static mut CORE: Core = Core::new();
#[inline(always)]
fn core() -> &'static mut Core { unsafe { &mut *core::ptr::addr_of_mut!(CORE) } }

#[no_mangle] pub extern "C" fn bb_reset(ball_max_r: f64) { core().reset(ball_max_r) }
#[no_mangle] pub extern "C" fn bb_add_seg(ax: f64, ay: f64, bx: f64, by: f64, t: f64, e: f64, flags: u32, flip_normal: u32) -> i32 { core().add_seg(ax, ay, bx, by, t, e, flags, flip_normal != 0) }
#[no_mangle] pub extern "C" fn bb_move_seg(i: u32, ax: f64, ay: f64, bx: f64, by: f64) { core().move_seg(i as usize, ax, ay, bx, by) }
#[no_mangle] pub extern "C" fn bb_set_seg_on(i: u32, on: u32) { core().set_seg_on(i as usize, on != 0) }
#[no_mangle] pub extern "C" fn bb_seg_on(i: u32) -> u32 { core().seg_on(i as usize) as u32 }
#[no_mangle] pub extern "C" fn bb_add_circ(x: f64, y: f64, r: f64, e: f64, flags: u32) -> i32 { core().add_circ(x, y, r, e, flags) }
#[no_mangle] pub extern "C" fn bb_add_flip(px: f64, py: f64, len: f64, r1: f64, r2: f64, rest: f64, up: f64) -> i32 { core().add_flip(px, py, len, r1, r2, rest, up) }
#[no_mangle] pub extern "C" fn bb_flip_a(i: u32) -> f64 { core().flip_state(i as usize).0 }
#[no_mangle] pub extern "C" fn bb_flip_w(i: u32) -> f64 { core().flip_state(i as usize).1 }
#[no_mangle] pub extern "C" fn bb_set_flip(i: u32, a: f64, w: f64) { core().set_flip(i as usize, a, w) }
#[no_mangle] pub extern "C" fn bb_add_mover(r: f64, e: f64, fr: f64, push_x: f64, push_y: f64) -> i32 { core().add_mover(r, e, fr, push_x, push_y) }
#[no_mangle] pub extern "C" fn bb_set_mover(i: u32, x: f64, y: f64, vx: f64, vy: f64) { core().set_mover(i as usize, x, y, vx, vy) }
#[no_mangle] pub extern "C" fn bb_tick(dt: f64) { core().tick(dt) }
#[no_mangle] pub extern "C" fn bb_move_flippers(dt: f64, pressed: u32) { core().move_flippers(dt, pressed) }
#[no_mangle] pub extern "C" fn bb_step_ball(dt: f64) -> u32 { core().step_ball(dt) as u32 }
#[no_mangle] pub extern "C" fn bb_pair() -> f64 { core().pair() }
#[no_mangle] pub extern "C" fn bb_io() -> *mut f64 { core().io.as_mut_ptr() }
#[no_mangle] pub extern "C" fn bb_events() -> *const f64 { core().ev.as_ptr() }
#[no_mangle] pub extern "C" fn bb_hypot(a: f64, b: f64) -> f64 { js_hypot(a, b) }
#[no_mangle] pub extern "C" fn bb_sin(a: f64) -> f64 { libm::sin(a) }
#[no_mangle] pub extern "C" fn bb_cos(a: f64) -> f64 { libm::cos(a) }

#[cfg(all(not(feature = "std"), not(test), target_arch = "wasm32"))]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { core::arch::wasm32::unreachable() }
