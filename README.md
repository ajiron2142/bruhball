# Bruhball

Deep-fried meme chaos pinball for phones, tablets, PC and Steam Deck. One HTML file, no build step.

Play: open `index.html` in a browser, or serve the folder (for example with GitHub Pages). There are four tables, and the title screen switches between them: the classic table (`index.html`), the gas station (`gas/index.html`), stonks (`stonks/index.html`) and the gym (`gym/index.html`).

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
- **Inlanes:** each inlane wall ends in a short bridge onto the top of its flipper, so a slow ball rolls onto the flipper instead of resting in the crease between them. All four tables have it.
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
- **TV and referee lights:** roll over START for a PR attempt. The TV loads the next PR weight and shows three referee lights. Each light is one timed shot named on the TV (14 s): LEG DAY, BULK, the bench plates, a deadlift plate, the treadmill or the speed bag. Make it and the light goes white, run out of time and it goes red. Two whites is a GOOD LIFT (the PR banks, and the next attempt is 20 lb heavier); two reds is NO LIFT. The TV also shows reps, the lunk alarm and the ramps, and scrolls gym announcements in between.
- **Bench:** each hit on the plates is a rep; ten reps is a BENCH PR. **Treadmill:** a wide belt framed in glowing cyan rails, with chevrons that roll the way it runs. It grabs any ball that rolls over it and throws it sideways, flips direction after every ride and speeds up as the rides add up; eight rides is a 12-3-30. **Speed bag:** a small bag under a rebound board on the right wall, under the end of the COOL DOWN rail, which drops the ball onto it. A hit sets it rattling back and forth against the board, and while it swings out it can punch the ball back; four quick hits is a FLURRY. It hangs far enough off the wall that the ball always fits past it. **Chalk:** the bucket throws soft white chalk clouds. **Deadlift:** knock down all three plates for Sir Lightweight. **LUNK ALARM:** knock down the LUNK target tucked under the alarm upstairs, past the last lane. For 15 seconds the alarm sounds, the gym goes dark purple, the alarm's beacon sweeps the table, the balls glow, every point is doubled, and each ramp pays the LUNK CLIMB jackpot (15K, then 10K more each time) and adds 3 seconds, up to 24 in all.
- **LEG DAY** missed for a whole ball counts as a skipped leg day (the HUD keeps count, and the game over screen says so). **L-E-G** standups start Never Skip Leg Day: LEG DAY scores three times for 20 seconds.
- **BULK** (low ramp, on the right) drops into the **pre-workout scoop**: +5 g creatine per scoop (saturated at 25 g), the pump goes up, and the anabolic window doubles your next ramp for 6 seconds.
- **G-A-I-N-S** lanes raise the multiplier and start the shuffle lights. Grunt too much and the lunk alarm goes off.
- Made by `tools/make-gym.py` with `tools/gym-layout.js` (the layout and floor heights), `tools/gym.js` (rules) and `tools/gymmezz.py` (the art, built on `tools/gymgame.py`). Re-render with `sh tools/render-gym.sh`, and test the physics with `node tools/test-gym.js gym` (needs `@napi-rs/canvas`).

## Gym greybox H

`gym-greybox-h/index.html` is map H: G cleaned up and laid out like a real gym, so every shot is easy to read. It sits beside G and F, and the title screens link to it. The plan is in `design/gym-greybox-H.png` (drawn by `tools/shotmap2.py H`).

- **Zones:** floor signs name each part of the room: the CARDIO DECK upstairs, FREE WEIGHTS in the middle, the FRONT DESK (the TV) at the bottom and the TURF in the SLED lane.
- **CARDIO DECK (upstairs):** one deck across the back with an angled front edge. Every stretch slopes down into an opening (a GAP on the left, the STAIRS in the middle, a GAP on the right), so a ball upstairs is back on the floor in about 1.1 s on average. The openings are open from above and solid from below. A MIRROR runs along the back wall (decoration only). The tire and the deck pop are gone.
- **GYM SCALE (replaces the tire):** a floor switch where the plunge comes down. Every ball that rolls onto it is a weigh-in and moves the needle; five fill the dial for +1 multiplier (up to 5x). A plunge that lands on it (a soft one, not full power) is the skill shot. It never touches the ball.
- **Ramps that never cross:** both left ramps now finish upstairs. LEG DAY (right flipper, the tall, long one) climbs straight up the left wall and drops the ball onto the GYM SCALE. CALF RAISE (right flipper, short and low) is a quick hop onto the left end of the deck, into the DUMBBELLS. BULK (left flipper) is unchanged and drops the ball into the ROWER.
- **DUMBBELLS:** three stand-up dumbbells on a rack at the left end of the deck, far enough apart that a ball rolls between them. Knock all three for a DROP SET (15K, then 10K more each time).
- **CHALK BUCKET (replaces the shaker):** same spot and same physics, at the side of a squat rack (floor art only). It catches the ball, puffs chalk and fires it sideways through the pops; it still starts PUMP PARTY multiball and LUNK ALARM.
- **Pops as weight plates:** the three pops are white 45 lb plates.
- **Floor lamps:** an arrow in front of every shot. When the TV calls a shot in a PR attempt, that shot's lamp flashes; a ramp an inlane has lit glows steady.
- Kept as they were in G: the ROWER, the SPIN BIKE and both orbits, the speed bag, the BENCH and SPOTTER, the TV and START, the DEADLIFT plates, the feel presets and the sounds.
- Test with `node tools/test-greybox-h.js gym-greybox-h` (needs `@napi-rs/canvas`): every ramp landing upstairs and what it hits, the scale and its skill shot per preset, the dumbbells and DROP SET, the chalk bucket eject and POWER SET, the circuit and multiball, the TV with all nine PR shots counting and a lamp for each, balls dropped all over the deck coming back down, spotter saves, a flipper sweep per preset, a 2,400-drop trap hunt and the 30/60/144 Hz check.
- Crash check with `node tools/test-audio-strict.js gym-greybox-h` (also G). The headless tests run without sound, so this one turns on a strict fake sound card; it caught a rower stroke freezing the table.

## Gym greybox G

`gym-greybox-g/index.html` is map G, now on two floors: an UPSTAIRS deck across the back (the idea from the gym table's mezzanine) over a floor where the two sides are different. It sits beside H and F, and all three are on the title screens. Earlier versions of G (crossing ramps; then one floor with uneven sides) are in the git history and docs/history.

- **UPSTAIRS:** a raised deck across the back with the TIRE, a pop and the ROWER. The plunge lands up here, and BULK drops the ball off up here. Its front edge slopes down into three gaps (a drop over the ramp mouths, the STAIRS over the pops, a drop beside the SHAKER), so a ball upstairs is back on the floor in about 1.4 s on average. The gaps are open from above and solid from below.
- **Three ramps at three heights:** each mouth starts at a different height and each ramp runs a different length. LEG DAY (far left, the right flipper's tip shot, mouth in the middle) is the long one: over the deck and down the right side onto the right inlane. CALF RAISE (the right flipper's mid shot) runs up a slanted chute to the highest mouth and curls straight back down to the left inlane. BULK (the left flipper's tip shot) has the lowest mouth, under the SHAKER, climbs the right side and drops the ball off upstairs straight into the ROWER. The same ramp again within 6 s is REPS (each one pays more); a different ramp is a SUPERSET.
- **Sideways SHAKER:** a scoop on the right, on the left flipper's upper shot. It holds the ball, shakes, and fires it flat across into the three pops under the STAIRS. A plain centre shot from either flipper hits the lowest pop.
- **PUMP PARTY:** the full CIRCUIT lights it: LEG DAY, CALF RAISE, BULK and either orbit, in any order. Sinking the SHAKER then starts 3-ball multiball with 10 s of ball save. Every ramp or orbit is a JACKPOT (25K, +5K each), the SHAKER is a SUPER JACKPOT, and it ends when one ball is left.
- **DEADLIFT and LUNK:** the plates sit low on the left, on the right flipper's tip line, angled so a ball that drops one mostly falls onto the left sling instead of straight back at the flippers. All three down lights the SHAKER for LUNK: the next sink starts LUNK ALARM and fires a POWER SET, a harder eject aimed through all three pops that pays 2,000 a pop hit for 4 s.
- **ROWER (upstairs, right):** a rowing machine at the top of BULK (it replaced the med ball). The ball knocks the SEAT back along its rail; slide it all the way back hard and it's a full STROKE: the flywheel spins up and the monitor shows a joke split per 500 m. Every third STROKE (a 2K PR) relights the SPOTTER. With the ROWER upstairs and the plates downstairs, the two are no longer a matching pair close to the flippers.
- **TIRE (upstairs, top):** a truck tire on a stiff spring. Five heaves flip it for +1 multiplier (up to 5x). A plunge that drops onto it first is the skill shot (TIRE TOSS).
- **TV and START (PR attempts):** a TV set into the floor between the slings, with a START rollover above it. Rolling over START loads a PR attempt: the TV names a shot and gives 14 s for it, three times (LEG DAY, CALF RAISE, BULK, the SHAKER, a DEADLIFT plate, the BENCH, the speed BAG, an orbit or a full ROW stroke). Each shot made in time is a white light, each miss a red one. Two whites is a GOOD LIFT (20K plus 5K for each good lift so far, and the next attempt is 20 lb heavier); two reds is NO LIFT. A drain ends the attempt.
- Kept as they were: the orbit with the SPIN BIKE, the SLED lane, the speed bag, the BENCH (10 reps relights the SPOTTER), the SPOTTER lift wire, the feel presets and the sounds. The table size is unchanged.
- Test with `node tools/test-greybox-g.js gym-greybox-g` (needs `@napi-rs/canvas`): every shot, BULK into the ROWER, balls dropped all over the deck coming back down, the gaps holding from below, the TV (start, a good lift, a no lift, and all nine PR shots counting), REPS and SUPERSET, the SHAKER eject and POWER SET, the circuit and multiball start to finish, TIRE and ROWER, 240 spotter saves, the skill shot per preset, a flipper sweep per preset, a 2,400-drop trap hunt and the 30/60/144 Hz check.

## Gym greybox F

`gym-greybox-f/index.html` is map F. It replaced greybox E (E is in the git history and docs/history). Greybox B stays at `gym-greybox/index.html` for comparison, and the art table's title screen links to F and G.

- **Orbit:** the SLED lane (right flipper tip) and the SPIN CLASS lane (left flipper tip) are the two ends of one orbit. A ball that reaches the top of a lane fast enough rides round under the roof and comes down the other lane; a weak one rolls back. Every fifth orbit is CARDIO. The SPIN BIKE, a spinner across the SPIN CLASS lane, pays for every turn, and a hard shot through it is a SWEAT.
- **Ramps:** LEG DAY (right flipper, just inside the tip) is a tight hook round the top-left that wires down to the left inlane, which lights BULK. BULK (left flipper) is the long one, a lasso round the pops that wires down to the right inlane, which lights LEG DAY. Back to back is a SUPERSET. Both mouths are solid blocks joined to the lane walls, with no loose posts.
- **Middle:** three pops straight up the centre, where a clean centre hit goes. The DEADLIFT plates sit on the right flipper's mid line and only drop when hit from the front; all three down lights LUNK, on the left flipper's mid line, which starts LUNK ALARM (rising sting and soft sparkle).
- **Lower:** the speed bag (four quick hits is a FLURRY, which doubles the SPIN BIKE for 20 s) and the BENCH (10 reps is a BENCH PR) catch the orbits. The SPOTTER in the left outlane is lit each ball and by a BENCH PR, with its chirp; it lifts the ball up a short wire past the speed bag and drops it back into play.
- **Feel presets:** one tap for Bruh (the tuned default), Arcade, Real or Deep fried; the sliders still fine-tune.
- Test with `node tools/test-greybox-f.js gym-greybox-f` (needs `@napi-rs/canvas`): shots, a flipper sweep per preset, a 2,400-drop trap hunt and the 30/60/144 Hz check.

## Gym greybox B

`gym-greybox/index.html` is the gym table as a plain grey prototype, map B with two flippers, for judging flow and shots before any art. The art version stays at `gym/index.html`, and each title screen links to the other.

- **Shots:** the right flipper feeds the SLED lane (tip), LEG DAY (just inside the tip) and the deadlift plates; the left flipper mirrors it with R LANE, BULK and the speed bag. A clean hard hit near either flipper's base climbs the treadmill to the LUNK target; a weak one gets carried back down.
- **Rules:** each inlane lights the ramp its flipper shoots, BULK then LEG DAY (or the other way) within 6 s is a SUPERSET, the three plates light LUNK, and LUNK starts the LUNK ALARM (15 s, double aura, every ramp or lane shot climbs the jackpot and adds 3 s, up to 24 s). The plunger skill shot is A, I or N, picked with the flippers.
- **Feel panel** (title screen): hit-stop, screen shake, screen kick, flipper snap, flipper power, gravity and bounce. Settings stay in the browser.
- **Fixed timestep:** physics runs in steps of 1/120 s whatever the screen's refresh rate, so 30, 60 and 144 Hz give the same game.
- Test with `node tools/test-greybox.js gym-greybox` and `node tools/trap-gym.js gym-greybox 640 360 x 600` (both need `@napi-rs/canvas`).

## Tools

| File | What it does |
|---|---|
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
| `tools/shotmap2.py` | Draws the round 2 gym shot maps (C: two small lofts, D: one open floor, E: balanced but not mirrored, F, and H: G laid out like a gym) in the playable greybox's own coordinates |
| `tools/test-greybox-h.js` | Headless checks for gym greybox H: every ramp landing upstairs, the GYM SCALE and skill shot, the DUMBBELLS, the CHALK BUCKET, the TV PR attempts and floor lamps, multiball, spotter saves, a flipper sweep per feel preset, a trap hunt, and the same result at 30, 60 and 144 Hz |
| `tools/test-audio-strict.js` | Crash check for greybox G and H with a fake Web Audio that throws on a bad value, the way iPad Safari does: rower strokes, ramps and random play must never stop the game loop |
| `tools/test-greybox-g.js` | Headless checks for gym greybox G: every shot, the upstairs deck and its gaps, the TV PR attempts, multiball, spotter saves, a flipper sweep per feel preset, a trap hunt, and the same result at 30, 60 and 144 Hz |
| `tools/test-greybox-f.js` | Headless checks for gym greybox F: every shot, a flipper sweep per feel preset, a trap hunt, and the same result at 30, 60 and 144 Hz |
| `tools/test-greybox.js` | Headless checks for the gym greybox: ramps, lanes, treadmill, plates, LUNK ALARM, speed bag, the deck draining, plunger lanes, flipper shots, and the same result at 30, 60 and 144 Hz |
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
