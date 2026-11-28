# Bruhball

Deep-fried meme chaos pinball for phones, tablets, PC and Steam Deck. One HTML file, no build step.

Play: open `index.html` in a browser, or serve the folder (for example with GitHub Pages).

## How it's made

- **Game:** plain JavaScript and canvas in `index.html`. Custom ball physics, chaos events, and a fry level that crunches the picture more each time you microwave the ball.
- **Art:** every asset is modeled and rendered from code in Blender (EEVEE), in a soft glossy 3D style. No hand drawing.
  - `table.webp` is the whole static playfield, seen straight down.
  - `atlas.webp` holds every moving part (bumpers, flippers, ball, spinner, targets) on one sheet. Its map is the `MAN` object in `index.html` and `art/atlas.json`.
  - `ramps-cable.webp`, `ramps-copper.webp` and `ramps-wire.webp` are the raised ramps for each rail skin, with their shadow baked in, drawn over balls on the floor and under balls riding them.
  - `shadow.webp` is a blurred copy of the atlas used for soft shadows.

## The table

- **Ramps:** SEND IT (left mouth) loops over the top and drops the ball onto the right inlane. NUKE (right mouth) sends it into the microwave. A weak shot rolls back out. Ramps in a row stack a combo.
- **Inlanes:** rolling over one lights the opposite ramp for double points.
- **SUS targets:** light all three letters for a bonus and a chaos event.
- **Skins:** clean white flippers and a pearl ball by default. Hit 3 ramps in one game to unlock hot dog flippers, and reach fry level 3 to unlock the googly-eyed ball. Swap them on the title screen.
- **Ramp skins:** charging cable (USB plug at the mouth, phone on 2%), copper wire (insulation stripped back to bare twisted copper, with a STOLEN tag), or the classic wireform. Same ramp physics in all three. Swap them on the title screen.
- **Deep fry:** each fry level multiplies score (x1, x2, x4, x7, x12). The table gets harder to see and the sound gets crunchier as it fries, with a limiter so it never gets too loud.
- Plus the original toys: fart cushion bumpers, YEET slings, BRUH lanes, NPC drop targets, the fidget spinner, W/L and camera standups, and the toilet drain.

## Tools

| File | What it does |
|---|---|
| `tools/export-geom.js` | Pulls the table layout out of `index.html` so the art lines up with the physics |
| `tools/bbgame.py` | Blender script that builds and renders the table, the ramps and the sprite sheet |
| `tools/render.sh` | Runs all three renders and converts them to webp |
| `tools/test.js` | Headless play test with real canvas drawing |

Controls: tap or hold the left or right side to flip, hold anywhere to charge the plunger. Keys: Z and M (or arrows) flip, Space launches, P pauses, F goes fullscreen.

## Ideas for later

Not built yet. Saved so they don't get lost.

- **More tables:** a gas station bathroom, a messy bedroom, and a table that's just the state of Ohio.
- **Mini-games:** triggered by combos on the table. Test pages live in `minigames/`.
