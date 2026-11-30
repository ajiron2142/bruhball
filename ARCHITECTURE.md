# Bruhball architecture: what lives where

Read this before changing any table, the core, or the tools. It is the plan every agent and person working on
Bruhball follows. If a change doesn't fit these rules, ask Rebel before making it.

How a table should play and look (shot flow, clean looks, theming) is in [DESIGN.md](DESIGN.md). **New tables start
as a copy of the core template table, `core-table/`.**

## The goal

Every table plays the same: one ball, one flipper feel, one flipper shape. Tables differ in layout, toys, rules
and art, never in how the ball and flippers play. Table code stays small, so a table can move to a new engine by
rewriting only its thin scripts.

## The four layers

| Layer | What goes in it | Where it lives |
|---|---|---|
| **Core** | Ball motion, gravity and drag, collision with walls, posts, slings, pop bumpers, flippers and moving toys, ball against ball, flipper swing, sling and pop kicks, top speed. The fixed time step. | `core-rs/` (Rust, compiled to WebAssembly: `core/bruhcore.wasm`), loaded by `core/rs.js`. Older tables still use `core/physics.js` (the JavaScript core) until they move over. |
| **Shared standard** | The lower playfield every table uses (flippers, inlanes, slings, ball size) and the camera. | `core/kit.js` (`BB.STANDARD`) and `core/camera.js` (`BB.centreCam`). |
| **Table data** | Layout: walls, posts, ramps, targets and their shapes and places. Scores, timers and mode lengths. | Data in the table: plain arrays and objects at the top of the table's script today, moving into a data file per table (`<table>/table.json`) next. |
| **Table script** | Thin event handlers that react to what the core reports: on a hit add points, light a lamp, start or end a mode, play a sound, vibrate. They read and set table state and call into the core; they never do physics. | The table's own script. |

Art and drawing are separate from all four. A table can draw and reskin anything (sprites, Blender renders,
greybox blocks), but the hitboxes come from the core and the data, never from the art.

## The rules

1. **No per-table core tweaks.** A table never sets its own gravity, drag, flipper speed, bounce, grip, kick or
   top speed, and never changes the core's code paths. If a table seems to need one, the change goes into the core
   for every table, or it doesn't happen.
2. **The standard is fixed for every table** (picked by Rebel in the feel lab, Nov 2026):
   - **Feel: Grip** (gravity 1.1x of 620, drag .0427, flipper up 39.1 rad/s and down 22, flipper bounce .301
     swinging and .0673 still, slide loss .0039, grip .325, power .995). The numbers are in `core-rs/src/lib.rs`
     and `core/physics.js`, and the two must agree.
   - **Flippers: STANDARD** (Slim+ in the lab): `BB.STANDARD` in `core/kit.js`. Every table builds its flippers,
     inlanes and slings from it.
   - **Slings: flush** (picked by Rebel, 2026-11-30): rounded tip (radius 7), filled solid out to the outlane post,
     the roof running straight on from the kick edge to the top of the post, every edge one wall width (3), so the
     outline has no step or sliver and the drawing is the hitbox. `KIT.flush` in `core/kit.js` holds the points and
     `BB.addSlings(KIT, seg)` builds them. In use on the gym prototype (`gym-rust/`) and the feel lab; the art tables
     (Bruh, gas station, stonks, gym art) still have the old triangle slings and switch when their art is redone.
   - **Camera: Centre** (`core/camera.js`). It moves up and down only, with no zoom, and the whole table width
     always fits.
   - **The board never shakes or jolts**, on any table (`shake()` and `kick()` are no-ops); no hit-freeze in anything
     that judges feel. **Phone vibration stays on.**
   - **The same flipper hitbox everywhere.** A table reskins how flippers look, never their shape or size.
3. **Fixed time step.** Physics always runs at 120 steps a second with 8 substeps each (1/960 s), whatever the
   screen's refresh rate. A frame runs as many whole steps as the time owed, so play is the same on every device
   and replays are exact.
4. **Table scripts are event handlers.** The core reports contacts (which wall, bumper, flipper or toy, how hard,
   which way). The script decides what that means for the game. A script may move a ball outright for a toy (a
   ramp ride, a scoop that holds the ball, a kickback) by setting its position and speed through the core, but it
   never writes collision or bounce code.
5. **Layout is data.** Shapes, positions, scores and timings are numbers in data, not logic. New tables put them
   in data from the start.
6. **The core is `no_std` and uses no heap.** It is written in Rust's `no_std` style: only the `core` library,
   fixed-capacity arrays (the caps are constants at the top of `core-rs/src/lib.rs`), and `libm` for the math, so
   every platform gets the same numbers. It keeps floating point (no fixed-point). A `std` feature is there for
   desktop dev tools and logging. This costs nothing today and only keeps a port to tiny hardware (like a GBA)
   possible someday. That port must never drive any other decision: if `no_std` ever adds real friction, or costs
   feel or speed on web, iPad or Steam, drop it and tell Rebel.
7. **Keep the JavaScript version live until a port matches.** A table moves to the Rust core only after its golden
   replays and bot scores match (see Testing).

## The future path

- **Now:** the Rust core compiled to WebAssembly, running in the browser, with JavaScript table scripts, so it
  still plays on GitHub Pages and on a phone. The gym prototype (`gym-rust/`) is the first table on it, and the
  only gym prototype: edit `gym-rust/index.html` directly. The JavaScript gym it was ported from (`gym-greybox-h/`)
  is retired; it is in git history. The art gym (`gym/`) stays as it is until the prototype's layout is final.
  Other tables move over one at a time, each after its own replays match.
- **Next:** layouts move into data files, and the table scripts shrink to event handlers on the core's contacts.
- **Maybe later:** a native Rust app (iPhone, iPad, Steam) with the same core and Luau table scripts. Because the
  core already holds all the physics and tables are data plus thin scripts, that move means rewriting only the
  thin scripts. Nothing about this is decided yet.

## Building

- The Rust core's only dependency is `libm`. Build it with `tools/build-core.sh`: `core-rs/rust-toolchain.toml`
  picks the Rust version and the `wasm32-unknown-unknown` target. It writes `core/bruhcore.wasm`.
- The core's interface is plain functions over numbers (`bb_*` in `core-rs/src/lib.rs`): the table hands it the
  layout once, moves its toys each substep, and reads back the ball and a list of contact events (wall, bumper,
  flipper, toy), each with its speed and direction. `core/rs.js` loads it in the browser.
- GitHub Actions (`.github/workflows/core.yml`) builds the core on every push and commits `core/bruhcore.wasm` if
  it changed, so a change made from a phone still reaches GitHub Pages without building anything locally.

## Testing

- `tools/golden.js record gym-rust 60` plays the gym prototype with fixed, seeded inputs and saves its ball paths
  and scores in `tools/golden/gym-rust-<seed>.json`. `tools/golden.js check gym-rust` plays it again with the same
  inputs and fails unless every path and score matches; CI runs it on every push. After a change that is meant to
  change play, record again and commit the new replays with it. The older `gym-greybox-h-*.json` replays were
  recorded on the retired JavaScript gym and stay as the reference the Rust port was checked against.
- `tools/golden.js compare <a> <b>` plays two tables side by side and fails unless every ball path and score is
  identical (with `TRIG=core`, both use the core's sin and cos, since browsers can differ in the last bit).
- `node tools/feel-sim.js tables <set.json>` plays bots on any table (`TBL=...`) for ball life, liveliness and
  skill payoff. It sets the JavaScript core's feel from the set file on top of the lab's old base feel, so for the
  standard pass `tools/golden/grip.json` (an empty feel there is not Grip). Tables on the Rust core always play the
  standard. Baselines for the gym are in `tools/golden/bots-*.jsonl`.
- The table tests (`tools/test*.js`) boot a table headless and check every shot and toy.
- `node tools/flow.js shots|map|bots <table>` is for laying a table out: the flipper aim map with each target's
  return, the flow map drawn over the table, and bot scores (skill gap, arrow shots, ball life, drains, stuck
  balls). See DESIGN.md. CI also checks `core-table` against its own replays.
