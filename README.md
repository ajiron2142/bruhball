# Bruhball

Deep-fried meme chaos pinball for phones, tablets, PC and Steam Deck. One HTML file, no build step.

Play: open `index.html` in a browser, or serve the folder (for example with GitHub Pages). There are three tables, and the title screen switches between them: the classic table (`index.html`), the gas station (`gas/index.html`) and stonks (`stonks/index.html`).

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
- **Pop bumpers:** ring lights with a phone clamped in the middle. They glow softly and flash bright when hit, with a camera shutter sound.
- **Deep fry:** each fry level multiplies score (x1, x2, x4, x7, x12). The table gets harder to see and the sound gets crunchier as it fries, with a limiter so it never gets too loud.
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

Controls: tap or hold the left or right side to flip, hold anywhere to charge the plunger. Keys: Z and M (or arrows) flip, Space launches, P pauses, F goes fullscreen.

## Ideas for later

Not built yet. Saved so they don't get lost.

- **More tables:** a messy bedroom, and a table that's just the state of Ohio.
- **Mini-games:** triggered by combos on the table. Test pages live in `minigames/`.
- **Ramp ideas:** a copper wire ramp, a spaghetti ramp, and a Cat 6 cable ramp split into its colored pairs. Early renders are in `mockups/remix/`.
- **Ball ideas:** a meatball, and a COVID-19 virus ball.
