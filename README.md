# Bruhball

Deep-fried meme chaos pinball for phones, tablets, PC and Steam Deck. One HTML file, no build step.

Play: open `index.html` in a browser, or serve the folder (for example with GitHub Pages). There are four tables, and the title screen switches between them: the classic table (`index.html`), the gas station (`gas/index.html`), stonks (`stonks/index.html`) and the gym (`gym/index.html`).

**Working on Bruhball (people and agents): read [ARCHITECTURE.md](ARCHITECTURE.md) first.** It says what goes in the shared Rust core, the shared standard, a table's data and a table's script, and the rules every table follows.

The gym prototype is `gym-rust/index.html` (map H), with its physics on the Rust core in `core-rs/`. It is the only gym prototype; the JavaScript gym it was ported from (`gym-greybox-h/`) is retired.

## How it's made

- **Game:** plain JavaScript and canvas in `index.html`. Custom ball physics, chaos events, and a fry level that crunches the picture more each time you microwave the ball.
- **Art:** every asset is modeled and rendered from code in Blender (EEVEE), in a soft glossy 3D style. No hand drawing.
  - `table.webp` is the whole static playfield, seen straight down.
  - `atlas.webp` holds every moving part (bumpers, flippers, ball, spinner, targets) on one sheet. Its map is the `MAN` object in `index.html` and `art/atlas.json`.
  - `ramps-lo.webp` and `ramps-hi.webp` are the two ramp heights, each with its own baked shadow. The game draws the low ramp, then balls on it, then the high ramp, so a ball on NUKE really passes under SEND IT.
  - `shadow.webp` is a blurred copy of the atlas used for soft shadows.

## The table

- **Ramps:** laid out like a real machine, at two heights. SEND IT (left mouth) is the high ramp: a plain steel wireform up and over the top and down the right side onto the right inlane. NUKE (right mouth) is the low ramp, also steel wire: it loops under SEND IT at the upper left and drops into the microwave. A weak shot rolls back out. Ramps in a row stack a combo.
- **Inlanes:** rolling over one lights the opposite ramp for double points.
- **SUS targets:** light all three letters for a bonus and a chaos event.
- **Skins:** clean white flippers and a pearl ball by default. Hit 3 ramps in one game to unlock hot dog flippers, and reach fry level 3 to unlock the googly-eyed ball. Swap them on the title screen.
- **Inlanes:** each inlane runs in one straight line onto its flipper (the shared standard), so a slow ball rolls straight on with no bump or shelf. Every table has it.
- **Pop bumpers:** ring lights with a phone clamped in the middle. They glow softly and flash bright when hit, with a camera shutter sound.
- **Deep fry:** each fry level multiplies score (x1, x2, x4, x7, x12). The table gets harder to see and the sound gets crunchier as it fries, with a limiter so it never gets too loud. On this table there is no cap: past five fries it keeps going as a joke (x18, x27 and up, more crust and stickers, a new line each time), while the ball and flippers stay drawn clean on top so it is still playable, and nothing new flashes. The themed tables still top out at five.
- Plus the original toys: YEET slings, BRUH lanes, NPC drop targets, the fidget spinner, W/L and camera standups, and the toilet drain.

## The gas station table

A second table, laid out from scratch like a real machine, at a gas station at midnight. Steel ball, steel wire ramps, same physics and deep fry.

- **Left orbit (car wash):** a lane up the left side and around the top. Every third wash is a deluxe wash bonus.
- **SNACK RUN** (high ramp, left of center): over the top lanes and down the right side onto the right inlane.
- **PUMP IT** (low ramp, right of center): under the pop bumpers and onto the hot dog grill.
- **Hot dog grill:** the scoop. The ball rolls on the grill and deep fries the table, like the microwave on the classic table.
- **Slushie cup pop bumpers:** a nest of three under the P U M P lanes. Spell PUMP to fill the tank and raise the multiplier.
- **ICE targets** under the bumpers, **scratch-off ticket** drop targets on the right (random prizes), the **bathroom key** standup on the orbit wall (three hits unlock the restroom and turn ball save on), a **security camera**, a spinning **sunglasses rack**, **wet floor sign** slings, and an out of order toilet drain.
- Made by `tools/make-gas.py` (layout, rules and jokes, applied to a copy of the classic game) and `tools/gasgame.py` (the art). Re-render with `sh tools/render-gas.sh`.

## The stonks table

A third table: a parody of finance meme culture with a more finished look (gold, chrome, gem bumpers, a studio light setup, a space to trading floor to marble playfield). Everything on it is made up: $RUG, GameStock, RobbingHood and Grandma's Inheritance are original names and art. Steel ball and the same physics, but no deep fry look: the picture and sound stay clean, and the money printer runs QE rounds instead (the same x1 to x12 aura multiplier).

- **The price of $RUG** shows live on a candle chart in the middle of the table and under your score. Ramps, bumpers, the BUY sling, the money printer and buying the dip pump it; the SELL sling dumps it.
- **TO THE MOON** (high ramp) pumps the price the most; **PUMP** (low ramp) drops into the **money printer**, which starts the next QE round and sprays cash.
- **Ring the bell** (left, on the orbit wall) to sell. You score the price, and selling at $4 or more cashes out **Grandma's Inheritance** (50,000). Grandma's eyes follow the ball, and her face follows the price: she smiles when it goes up, worries when it dips and cries at a rug pull or a drain. The plate under her portrait shows what's left of her money, SHE IS PROUD once you cash it out, or SORRY GRANDMA if you lose it.
- **Rug pulls:** past $40 the devs might sell, the price crashes and grandma's money halves.
- **Shorts:** knock down the three hedge fund drop targets for the **GameStock short squeeze**. Ramps pump three times harder for 20 seconds, until the **RobbingHood** app switches buying off: the BUY sling goes dead and grey, its smug mascot sits on it, and the left flipper sticks for a moment.
- **Fake stock market:** shots buy made-up stocks, about $100 a shot: the PUMP ramp and the BUY sling buy $RUG, TO THE MOON buys $WOOF (Doggocoin), the shorts $GSTK (GameStock), gem bumpers $COPE (AMCope), buy the dip $BBB (Bed Bath & Bankrupt), the money printer $GREED (NGreedia), the latte guru $LOST (WeLost), A-P-E $LUNA (LUNAtic), H-O-D-L $OFF (Enroff) and the YOLO paddle on the wheel $EXIT (FTXit). Each has its own price personality: $BBB sinks toward zero, $GREED mostly climbs, $LUNA, $EXIT and $OFF crash out of nowhere, $WOOF moons at random, and news flashes move them. The bell sells everything and turns the profit or loss into aura (100 aura per $1); the SELL sling panic sells your $RUG; a drain is a margin call that sells it all at 30% off. A portfolio panel under the score shows holdings and P/L, and the sponsor tape shows live prices. The flippers stay ordinary flippers.
- **YOLO:** lighting **A P E** bets a fifth of your aura (at least 5,000) on 0DTE calls. Each ramp then doubles it (70%, or 85% during a squeeze) or liquidates it, gem bumpers add 3%, and the bell cashes it out. A drain, a rug pull or the 30 second timer loses the lot. It runs on its own from your shots; there is nothing extra to press.
- **The sponsor tape** scrolls across the band above the flippers: live $RUG, made-up tickers, fake sponsor reads (NerdVPN, HelloFrash, BetterHelpless, Raid: Shadow Loans, AG-Zero, Lambo Academy and more) and money guru tips.
- **The money guru** standup on the right wall is a latte with a no sign. Each hit is +1 rental property; five is the LANDLORD ARC bonus.
- **H O D L** lanes raise the multiplier, **A P E** gold bars start APE MODE, a chaos event and a YOLO, the left orbit is **buy the dip**, and the chaos events have finance names (flash crash, dead cat bounce, stock split).
- Made by `tools/make-stonks.py` with `tools/stonks.js` (rules) and `tools/stonkgame.py` (the art). Re-render with `sh tools/render-stonks.sh`.

## The gym table

A fourth table with its own layout, THE MEZZANINE: a commercial gym on two floors, parodying internet gym culture. Every character and brand on it is original (Sir Lightweight, CrushFit, IronVision, Gainz); no real people, logos or likenesses. It plays with leg flippers and a spring steel ball by default (a hollow open coil of bright steel with nothing inside, so the floor shows through between its four wide turns) (the other flippers and balls are on the title screen), and has no deep fry look: the pre-workout scoop raises the pump instead (the same x1 to x12 aura multiplier). The art has a slight tilt, so the deck, the stairs and the ramps show their height, and the ball rides up and down with the floor under it.

- **Upstairs** is a wooden deck across the back: the G-A-I-N-S top lanes, three plate-stack pop bumpers, the pre-workout scoop, the lunk alarm with its LUNK target under it, and L-E-G standups on the front rail. **Downstairs** is the gym floor: the flat bench in the middle (a low padded bench the ball rolls over, with the bar racked high so the ball rolls under it; only the plates on each end are in play), the treadmill under it, the deadlift corner and chalk bucket on the left, a speed bag on the right wall, the START rollover and the TV in the floor at the bottom. The drain is an unzipped gym bag that zips shut when it swallows a ball.
- **Getting upstairs:** the LEG DAY ramp (lands on the deck heading into the bumpers), the SLED PUSH turf lane on the left (it climbs from the floor to the deck, and the ball can roll back down it), or the plunger. **Coming down:** the stairs in the middle, the turf lane, or the **COOL DOWN** rail off the right end of the deck, which sets the ball back on the floor right onto the speed bag. Nothing leaves the floor. The two ramp mouths have clean steel entries: a plate between two smooth blade walls that flare out from the ramp rails.
- **TV and referee lights:** roll over START for a PR attempt. The TV loads the bar and shows three referee lights, then names three shots one after another, all on one countdown (30 s, 2 s less after each good lift this game, never under 18 s). Each shot made turns a light white and adds 7 s back. Three whites before the clock runs out is a GOOD LIFT and the bar goes up a plate a side; running out of time is NO LIFT and the bar stays put, to retry as often as you like. Losing a ball drops the attempt but keeps the weight. Every game starts at 135 lb (225, 315, 405...), and 405 is a FOUR PLATES moment. The best lift ever is saved on the device, shown on the TV as the one to beat, and beating it is a NEW PR. The start weight, plate step and clock are constants at the top of the TV code (PR_START, PR_STEP, PR_TIME, PR_BONUS). The TV also scrolls gym announcements in between.
- **Bench:** each hit on the plates is a rep; ten reps is a BENCH PR. **Treadmill:** a wide belt framed in glowing cyan rails, with chevrons that roll the way it runs. It grabs any ball that rolls over it and throws it sideways, flips direction after every ride and speeds up as the rides add up; eight rides is a 12-3-30. **Speed bag:** a small bag under a rebound board on the right wall, under the end of the COOL DOWN rail, which drops the ball onto it. A hit sets it rattling back and forth against the board, and while it swings out it can punch the ball back; four quick hits is a FLURRY. It hangs far enough off the wall that the ball always fits past it. **Chalk:** the bucket throws soft white chalk clouds. **Deadlift:** knock down all three plates for Sir Lightweight. **LUNK ALARM:** knock down the LUNK target tucked under the alarm upstairs, past the last lane. For 15 seconds the alarm sounds, the gym goes dark purple, the alarm's beacon sweeps the table, the balls glow, every point is doubled, and each ramp pays the LUNK CLIMB jackpot (15K, then 10K more each time) and adds 3 seconds, up to 24 in all.
- **LEG DAY** missed for a whole ball counts as a skipped leg day (the HUD keeps count, and the game over screen says so). **L-E-G** standups start Never Skip Leg Day: LEG DAY scores three times for 20 seconds.
- **BULK** (low ramp, on the right) drops into the **pre-workout scoop**: +5 g creatine per scoop (saturated at 25 g), the pump goes up, and the anabolic window doubles your next ramp for 6 seconds.
- **G-A-I-N-S** lanes raise the multiplier and start the shuffle lights. Grunt too much and the lunk alarm goes off.
- Made by `tools/make-gym.py` with `tools/gym-layout.js` (the layout and floor heights), `tools/gym.js` (rules) and `tools/gymmezz.py` (the art, built on `tools/gymgame.py`). Re-render with `sh tools/render-gym.sh`, and test the physics with `node tools/test-gym.js gym` (needs `@napi-rs/canvas`).

## Core template table

`core-table/index.html` is the plain template every new table starts from: the standard bottom, plunger lane and
top arch, two orbits, two ramps, centred pops, top lanes, two wall target banks and a lit arrow that moves to a
new lane each time it's made. Its parts are placed on the flippers' aim map so each flipper reaches every lane by
timing. Design rules are in [DESIGN.md](DESIGN.md); lay a table out with `node tools/flow.js shots|map|bots <table>`.

## Gym prototype (map H)

Menu names (2026-12-03): `gym-rust/` is Gym Tall, `gym-h/` is Gym Wide, `core-table/` is Core. The main menu groups them under Prototypes, with Gym, Gas station and Stonks under Themed tables.

`gym-rust/index.html` is map H: G cleaned up and laid out like a real gym, so every shot is easy to read. It is the only gym prototype now; the earlier greyboxes (B, F and G) are in the git history and docs/history. The gym table with art and the H title screen link to each other. The plan is in `design/gym-greybox-H.png` (drawn by `tools/shotmap2.py H`).

- **Zones:** floor signs name each part of the room: the CARDIO DECK upstairs, FREE WEIGHTS in the middle, the FRONT DESK (the TV) at the bottom and the TURF in the SLED lane.
- **CARDIO DECK (upstairs):** one deck across the back with an angled front edge. Every stretch slopes down into an opening (a GAP on the left, the STAIRS in the middle, a GAP on the right), so a ball upstairs is back on the floor in about 1.1 s on average. The openings are open from above and solid from below. A MIRROR runs along the back wall (decoration only). The tire and the deck pop are gone.
- **PULL-UP BAR (replaces the gym scale):** a little guy hangs from a bar on the back wall of the deck with a dip belt round his waist. A ball that comes down the plunge or off LEG DAY drops into the belt, he grunts out one pull-up with it dangling (about a second), then lets it drop back into play. Each catch is a rep; every 5 reps (`PULL_LUNK` in the code) sets off HUNK ALARM (the only thing that starts it) and moves you up a weight class (+1 multiplier, up to 5x). A soft plunge that lands in the belt is the skill shot.
- **Ramps that never cross:** both left ramps now finish upstairs. LEG DAY (right flipper, the tall, long one) climbs straight up the left wall and drops the ball into the PULL-UP BAR's belt. CALF RAISE (right flipper, short and low) is a quick hop onto the left end of the deck, into the DUMBBELLS. BULK (left flipper) is unchanged and drops the ball into the ROWER.
- **DUMBBELLS:** three stand-up dumbbells on a rack at the left end of the deck, far enough apart that a ball rolls between them. Knock all three for a DROP SET (15K, then 10K more each time).
- **CHALK BUCKET (replaces the shaker):** same spot and same physics, at the side of a squat rack (floor art only). It catches the ball, puffs chalk and fires it sideways through the pops; it still starts PUMP PARTY multiball, and with all three DEADLIFT plates down it fires a POWER SET (a hard eject that pays double on the pops).
- **Pops as weight plates:** the three pops are white 45 lb plates.
- **Floor lamps:** an arrow in front of every shot. When the TV calls a shot in a PR attempt, an arrow on the TV points at it and that shot's lamp flashes; a ramp an inlane has lit glows steady.
- **Speed bag and BENCH, moved:** both now hang on the right side of the floor, square on to a direct flipper shot, so a PR call for either has a clear shot of its own. A one-way BAG GUIDE at the foot of the SLED lane turns a ball coming down the lane (an orbit from the left, or a weak shot rolling back) onto the bag, so it swats it from above like the old speed bag; a ball going up the lane passes through it. The BENCH is bigger, drawn as a barbell on its rack, and its bar presses down and springs back.
- **SPIN BIKE, moved left:** it now sits in the left orbit lane, which is called SPIN CLASS. The right lane is the SLED lane (with the TURF sign).
- **No endless loops:** a hidden one-way cover just above the DEADLIFT plates is steeper than they are, so a ball landing there slides straight off instead of stopping. (A ball that stopped there rolled off onto a grazing sling kick and could bounce sling to sling and back onto the plates forever.) `node tools/loop-gym.js gym-greybox-h 1920 1080 x 300` checks that no ball lives forever with no flips.
- **No feel menu, no board shake:** the old screen-effect presets (Bruh, Arcade, Real, Deep fried) and their sliders are gone. The board never shakes or jolts; the phone still buzzes. The score sits straight on the table with a dark outline, with no band behind it.
- Kept as they were in G: the ROWER, the SPOTTER, the TV and START, the DEADLIFT plates and the sounds.
- Test with `node tools/test-greybox-h.js gym-rust` (needs `@napi-rs/canvas`): every ramp landing upstairs and what it hits, the pull-up bar (reps, HUNK ALARM every 5) and its skill shot, the dumbbells and DROP SET, the chalk bucket eject and POWER SET, the circuit and multiball, the TV with all nine PR shots counting and a lamp for each, balls dropped all over the deck coming back down, spotter saves, a flipper sweep, a 2,400-drop trap hunt and the 30/60/144 Hz check.
- Crash check with `node tools/test-audio-strict.js gym-rust`. The headless tests run without sound, so this one turns on a strict fake sound card; it caught a rower stroke freezing the table.

## Ball feel lab

`feel-lab/index.html`, kept for the feel bots (`tools/feel-sim.js`) and no longer on the menu. One small plain table (two flippers, two slings, two loop lanes, three pop bumpers, three targets) for trying flipper setups. It plays with Grip, the core feel, and the Centre camera, like every table. It has two setups: STANDARD, the one every table now uses, and BASELINE, the old one (with the smoothed inlane) to compare against. Tap a chip at the top, or press 1 or 2, to switch; the ball resets and the counters start over. NEW BALL (or N / Space) serves a fresh ball, and balls never run out. Under the chips: what the setup changes from the old one, its sim numbers, and your own counts. "All the numbers" (title and pause screens) shows every measure for every setup.

Grip was picked by hand after four rounds of bot-tuned feels (Bruh, GRIP+, GRIP SPIN, GRIP LITE, SNAP and the GRIP++ search). Those feels, their scores and the old camera choices (Now, Ahead) were taken out of the lab once Grip and Centre were chosen; they are in the git history up to commit 991bc64. The other flipper setups tried (TODAY, SLIM, TAPER and the searches behind them) are in the history up to commit b7d8a81.

The sims score stand-ins for "satisfying": catch rate on a held flipper, the timing window for each key shot (up a loop lane, each target), a catch-settle-let-go-flip cradle shot, post pass and drop catch windows, how freely a ball rolls down a held flipper, time at a lively speed, ball life against simple bots, a full flip's punch next to the tables' old feel, and "easy to pick up, hard to master" (a sloppy beginner bot still keeps a ball, a skilled bot that cradles scores clearly more per ball). A ball through a wall halves the score. The final score is three quarters lab, one quarter gym greybox, so a setup can't be tuned to the lab table alone. They rank setups; playing them makes the call. The bots never see the camera, so the camera doesn't change any score.

The board never shakes, jolts or freezes in the lab, so only the ball is judged; phone vibration stays. Physics runs at a fixed 120 steps a second whatever the screen's refresh rate. `P0` in `feel-lab/index.html` keeps the tables' old physics numbers as the reference the bots measure punch against; the lab plays Grip on top of it.

## Shared core physics

`core/physics.js` holds the one ball and flipper feel every table plays with: old Grip (round 3's fixed Grip). Bruh, gas station, stonks, the gym table and gym greybox H all load it, and none of them changes it, so a flip, a bounce and a drop feel the same on every table. A table can still change how things look and its own toys (ramps, the BOUNCY and ZOOMIES events, ramp and tower gravity on the gym), just not the core feel. The lab keeps its own copy of Grip.

- What lives there: gravity and drag, flipper swing and drop, flipper hits (bounce, slide loss, bite, power), wall bounce and grip, top speed, sling and pop kick.
- Changes that came with it: the Bruh-style tables used to give walls a random bounce (0.75x to 1.3x each hit), which is gone, so a wall shot plays the same every time; and gym greybox H's panel no longer has physics knobs (snap, power, gravity, bounce): its screen-effect presets went later too (Nov 30), so it has no feel menu at all.
- `tools/make-gym.py`, `make-gas.py` and `make-stonks.py` point their tables at `../core/` for physics, the kit and the camera.
- `node tools/feel-sim.js tables <set.json>` plays bots on the tables with any core settings (pick tables with `TBL=index.html,gym/index.html,...`) without changing the tables.

## Shared flipper setup (kit) and camera

`core/kit.js` holds the lower playfield every table shares: ball size, flipper length, thickness and taper, rest and up angles, the gap between the flipper tips, inlane width and slingshot shape. `BB.STANDARD` is the setup every table uses (SLIM+ in the lab's last round): slimmer slings set a little taller (66.9 high), an inlane a little narrower (24.4), a flipper tip 7.2 wide instead of 8, and the inlane running straight onto the flipper. `BB.KIT0` is the old setup, kept for comparing. `BB.lower(kit)` builds the walls, slings, flippers and inlane feed spot from a kit, and `BB.addSlings(KIT, seg)` builds the standard flush slings (rounded tip, filled out to the post, roof straight on from the kick edge, all edges 3 wide) from `KIT.flush`, and `BB.checkKit(kit)` lists anything that breaks (ball doesn't fit between the tips or down the inlane, sling hits a flipper, ball too big for the plunger lane).

- Bruh, gas station, stonks, the gym table, gym greybox H and the lab all build their flippers, inlanes and slings from `BB.STANDARD`. The Bruh-style tables have no outlanes, so their inlane runs from the side wall to where the standard's guide meets the flipper. Their pre-rendered art still shows the old bottom; the shapes moved by under 2 units, and re-rendering (`tools/render*.sh`) would line it up exactly.
- `core/camera.js` holds the Centre camera every table and the lab use (`BB.centreCam`). The gym table's camera button still offers its two zone cameras, but Centre is the default (an old saved Follow lands on it).
- `smooth: 1` runs the inlane guide in one straight line onto the flipper's pivot. The old guide ended behind the pivot with a short flatter bridge over it: that left a little shelf the ball slowed on, then dropped off (the bump). Smoothing it raised the old setup's bot score from 82.8 to 85.5.
- The kit tests also run a button-masher bot (both flippers nonstop, never looking) and count balls lost straight down the middle. The lab's "All the numbers" page shows every measure for every setup.
- Flipper hitboxes stay the same on every table. A table can reskin its flippers, never reshape them.
- How STANDARD was picked (43 setups searched around Today and Slim on 48 games each, the best 9 checked again on 120 fresh games): SLIM+ (now STANDARD: Slim with a tip 7.2 wide, between Slim's 6.7 and Today's 8) scores 87.1 against Today's 85.7 over 168 games, a real gap, but mashing pays a little more and more skilled balls go down the middle. TAPER (Slim's tips on a 13.1-wide base, inlanes a little narrower) is level with Today overall, with the longest balls, the biggest skill payoff, the least for mashing and almost no skilled balls down the middle.
- `node tools/feel-sim.js kits <set.json> <firstSeed> <count>` plays the lab bots and gym greybox H's bots on each kit (`FIXED=1` adds the fixed catch, aim, cradle and punch tests, averaged over five feed spots), with the same seeds for every kit.

## Tools

| File | What it does |
|---|---|
| `tools/feel-sim.js` | Plays the feel lab with bots and scores ball feels (catch, aim window, cradle shot, post pass and drop catch, natural roll, flow, ball life, punch, beginner vs skilled); also checks a feel on the gym greybox and Bruh tables without changing them; also runs the random search that picked the lab's feels. Plain node, nothing to install |
| `tools/feel-refine.js` | Refines feels round after round with `feel-sim.js` (four bot workers) until they stop improving |
| `tools/export-geom.js` | Pulls the table layout out of `index.html` so the art lines up with the physics |
| `tools/bbgame.py` | Blender script that builds and renders the table, the ramps and the sprite sheet (also the mock-up options) |
| `tools/render.sh` | Runs all three renders and converts them to webp |
| `tools/test.js` | Headless play test with real canvas drawing |
| `tools/make-gas.py` | Builds `gas/index.html` from `index.html` with the gas station layout and rules |
| `tools/gasgame.py` | Blender script for the gas station art (reuses `bbgame.py`) |
| `tools/render-gas.sh` | Renders the gas station art and rebuilds its page |
| `tools/make-stonks.py` | Builds `stonks/index.html` from `index.html` with the stonks layout, rules (`tools/stonks.js`) and theme |
| `tools/stonkgame.py` | Blender script for the stonks art: studio lighting, gold, chrome and gem materials (reuses `bbgame.py`) |
| `tools/render-stonks.sh` | Renders the stonks art and rebuilds its page |
| `tools/make-gym.py` | Builds `gym/index.html` from `index.html` with the gym layout, rules (`tools/gym.js`) and theme |
| `tools/gymgame.py` | Blender parts for the gym art: turned parts, metaball characters, bump-mapped materials, new lighting (reuses `bbgame.py`) |
| `tools/gymmezz.py` | Blender script for the gym table's two-floor layout and its tilt (reuses `gymgame.py`) |
| `tools/gym-layout.js` | The gym table's layout, floor heights and ramps, spliced in by `make-gym.py` |
| `tools/trap-gym.js` | Drops balls all over the gym table and reports any spot where one sits still for 3 seconds |
| `tools/shotmap2.py` | Draws the shot map for gym greybox H in the playable greybox's own coordinates (`python3 tools/shotmap2.py H design/gym-greybox-H.png`) |
| `tools/loop-gym.js` | Endless-loop check for a gym table: balls dropped all over with no flips must all drain (exits 1 if one is still alive after 60 s) |
| `tools/test-greybox-h.js` | Headless checks for the gym prototype (map H): every ramp landing upstairs, the PULL-UP BAR and skill shot, the DUMBBELLS, the CHALK BUCKET, the TV PR attempts and floor lamps, multiball, spotter saves, a flipper sweep, a trap hunt, and the same result at 30, 60 and 144 Hz |
| `tools/test-audio-strict.js` | Crash check for greybox H with a fake Web Audio that throws on a bad value, the way iPad Safari does: rower strokes, ramps and random play must never stop the game loop |
| `tools/test-gym.js` | Headless physics checks for the gym table: ramps, stairs, rail, turf lane, COOL DOWN onto the speed bag, bench, referee lights, treadmill, speed bag, LUNK ALARM |
| `tools/render-gym.sh` | Renders the gym art and rebuilds its page |

Controls: tap or hold the left or right side to flip, hold anywhere to charge the plunger. Keys: Z and M (or arrows) flip, Space launches, P pauses, F goes fullscreen.

iPad and iPhone: the page never asks for fullscreen there (iPad Safari warns about typing in fullscreen, and iPhone has none). It fills the screen sideways instead. Every page, the root table included, carries the Home Screen tags (`manifest.webmanifest`, `apple-touch-icon.png`, the web app meta tags), so once the game is served from its own web address, Share then Add to Home Screen plays it full screen from a Bruhball icon. Inside the Claude viewer those tags do nothing. Android keeps its Fullscreen button as it was, and Install app there opens full screen too. The fix lives in `tools/iosfs.py`, which the table builders run; the root page and the greybox pages are patched with `python3 tools/iosfs.py <page>`. The icons come from `node tools/make-icons.js .`.

## Ideas for later

Not built yet. Saved so they don't get lost.

- **More tables:** a messy bedroom, a table that's just the state of Ohio, a gamer incel parody table, a Russia table full of goofy Moscow tropes (bears, onion domes, nesting dolls and over-the-top Soviet propaganda jokes), an America table that goes over the top on freedom (bald eagles, flags, fireworks, big trucks and a mountain of guns played for laughs), a censorship-themed table, an AI table that pokes self-aware fun at people who lean on AI for everything, us included (token-maxxing, vibe-coding it all, outsourcing their brains), a generic gamer table (off-brand cheese chips, neon energy soda, a military shooter and a block-building game, all generic parodies; it overlaps the gamer incel table, and both stay on the list for now), and **Root Access**, a Linux neckbeard table (separate from the gamer one): an "I use Arch btw" bumper, a sudo target that unlocks the ramps, a terminal-style TV, a kernel panic drain and distro-hopping multiball that swaps the theme.
- **Mini-games:** triggered by combos on the table. Test pages live in `minigames/`.
- **Ramp ideas:** a copper wire ramp, a spaghetti ramp, and a Cat 6 cable ramp split into its colored pairs. Early renders are in `mockups/remix/`.
- **Ball ideas:** a meatball, and a COVID-19 virus ball.
- **Gym art ideas (for the art pass, after the layout is final):** during HUNK ALARM the pull-up guy rips his shirt off and is suddenly super buff.
