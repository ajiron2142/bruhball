# Bruhball table design rules

Rebel's rules for laying out any Bruhball table, written down so every agent and person follows them. They sit on
top of [ARCHITECTURE.md](ARCHITECTURE.md), which says where code lives; this file says how a table should play
and look. If a layout breaks one of these, change the layout, or ask Rebel.

## Start from the core template

Every new table starts as a copy of `core-table/` (the **core template table**): the standard bottom (flush slings,
inlanes, outlane posts and flippers from `core/kit.js`), the plunger lane and gate, the curved top arch, two orbit
lanes, two ramps, a pop bumper triangle, three top lanes, two target banks and the lit arrow. Its layout is one
`LAYOUT` object at the top of its script, already placed on the flippers' aim map, so a new table begins with
flow that works and then reskins, moves or replaces parts.

## Flow: every shot is planned

1. **Every flipper shot has a planned target and a planned return.** Place parts from the flipper aim map
   (`node tools/flow.js shots <table>`), not by eye: it fires every kind of flip (a cradled ball let go, a ball
   coming down the inlane, a ball falling down the middle) at every frame of timing and reports what each reaches
   first, then where the ball comes back to with no flipping. Every target should come back to a flipper or an
   inlane, not an outlane.
2. **Every drop or exit lands on something specific**, but routes vary so play doesn't go stale. A ramp or orbit
   hands the ball to a side rail and the inlane; pops send it to a flipper; a lane that's too weak falls back out
   of its own mouth. Saves that are always the same (like the gym's spotter) are fine.
3. **Gravity and angles do the guiding.** Use the aim map's shot lines and the way the ball falls to decide where a
   part goes and which way it faces.
4. **Reward aiming over mashing.** Scoring must pay more for chosen shots than for lucky ones. The template does
   it with the lit arrow: one lane at a time is worth far more, and making it moves the light to a lane on the
   other side of a different type, so big points need a fresh aimed shot each time; the streak multiplier counts
   only arrows in a row. Check with `node tools/flow.js bots <table>`: the skilled bot (catches, settles, then
   flips on the frame the aim map gives) should clearly beat the masher (flips on a beat).

## Looks: clean and coherent

5. **As few guides, extra walls and helper shapes as possible.** Guidance comes from placement and angles first.
   Add a guide only where play needs it, shape it flush and aligned with what's next to it, and write down in the
   table's layout notes why each guide you keep is there.
6. **Same-type parts match.** Pops are the same size; targets in a bank are the same size and evenly spaced; edges
   line up and spacing is even. Centred things sit on the table's centre line (x 218).
7. **Hitboxes and shot geometry are built carefully.** The hitbox is the design; art only dresses it. A part's
   hitbox has no gaps a ball can stop in, and nothing behind it a ball can reach unless that's the plan.

## Theme: every toy is a real thing

8. **A toy's hitbox shape and motion map naturally onto the object it stands for.** For each toy, write one line on
   how its shape and motion become the real thing in art (for example: drop targets as the plates of a cable
   machine's weight stack, lowering as they're hit). If a shape can't map cleanly, change the toy type or the prop.
9. **No object type is used for two different toys on one table.** If plates are the pop bumpers, the drop targets
   can't be plates too.
10. **Props can be moved, retyped or replaced** when that plays better. Keep the table's theme, and say what each
    replaced prop became and why it plays better.
11. Original parody art and names only: no real brands.

## The template's numbers

Measured with `tools/flow.js` on `core-table` (bots: 12 seeds of 3 minutes each):

| | Skilled | Human | Novice | Masher |
|---|---|---|---|---|
| Score a minute | 102,292 | 63,398 | 56,417 | 44,982 |
| Arrow shots a minute | 4.44 | 2.58 | 2.06 | 1.42 |
| Seconds a ball | 71 | 44 | 32 | 30 |
| Stuck balls | 0 | 0 | 0 | 0 |

Skill gap (skilled score a minute over masher's): 2.27. Each flipper reaches both ramps, both orbits, the pops and
both banks by timing alone; every ramp and orbit returns down a side rail to an inlane, and the pops return to the
flippers.

## Progress: gym layouts on the template (2026-11-30)

The first whole-gym pass was built as data on the core template (`core-table/layouts/gym-a.json` and
`gym-b.json`, loaded with `node tools/flow.js map core-table <out.png> <layout.json>`). Stills are in
`docs/history/` (27 to 29). Neither was built into the playable gym.

| | Skilled score a minute | Masher score a minute | Skill gap | Seconds a ball, skilled |
|---|---|---|---|---|
| A: speed bag in the middle | 103,034 | 52,824 | 1.95 | 85 |
| B: chalk bucket scoop in the middle | 92,287 | 69,931 | 1.32 | 131 |

What carries forward from this pass:

- Toy mapping (rules 8 and 9): plates are the pop bumpers (plate tree); the drop bank is a cable machine's weight
  stack (it replaced the deadlift blocks); dumbbells appear once; the spin bike is a spinner (flywheel); the rower
  is the right orbit's rail and seat (it replaced the sled); the bench press is the plunger; the spotter is the
  outlane kickback; the TV shows the next arrow shot.
- The old gym's top pops were oversized (r15) and off-centre. That was drift, not a design choice; the template's
  pops are r12 and centred on the table.
- A centre speed bag under the pops (A) rewards aim most. A speed bag guarding the right outlane (B) makes the
  table forgiving but lets mashing score close to aimed play.

Rebel's feedback: both look good, but the next gym design should keep what earlier greyboxes had and these lost:
an asymmetric layout (more depth and layers) and two floors, with balls dropping from the upper floor to the lower
one. Both A and B dropped the upstairs deck.

### Gym C: upper deck with handrail drops (2026-11-30, not picked)

`core-table/layouts/gym-c.json`, still in `docs/history/30-2026-11-30-gym-layout-C-upper-deck.png`. An upstairs deck
at the back left with the pull-up guy off-centre on top, a handrail with two drop gaps (the speed bag gap and a stairs
gap) in place of the stair triangles, and the floor at the back right (squat rack lanes over the plate tree, chalk
bucket scoop firing up into the plates). The speed bag juggles the ball about 1.5 s, then knocks it out to the left
flipper. Jump rope spinner in place of the spin bike. Bots: skilled 134,674 a minute, masher 84,127, skill gap 1.60,
skilled ball 95 s.

Rebel's feedback: too back-heavy. The two ramps on the left start at the same height and both lead to the same
areas, so they add little interest. Next design: spread the action down the table, and give each ramp its own
height and its own destination.

### Gym D: spread out (2026-11-30, removed)

`core-table/layouts/gym-d.json`. Fixed C's back-heaviness: the speed bag, ramp mouths, chalk bucket and a bank of
three JUDGES drop targets sat mid-table. Three ramps with their own starts and landings: LEG DAY (left, curvy climb to
the pull-up guy, who dropped it down the mezzanine handrail into the speed bag), TREADMILL (right, straight over the
top into the squat rack lanes) and PLATFORM (centre, locked behind the judges). Bots: skilled 181k a minute, masher
107k, skill gap 1.69, no stuck balls.

Rebel's feedback: sterile and repetitive. He kept hitting the left ramp, and every left ramp ended in the same speed
bag juggle, which got boring. The table came out of the menu; the layout file stays as history.

### Gym E: a gym that moves (2026-11-30, removed)

`core-table/layouts/gym-e.json` plus its rules in `core-table/layouts/gym-e.js`, built into `gym-e/` by
`tools/layout-page.js`. Answers D's feedback with things that move and modes that change what to aim for:

- Moving toys: a KETTLEBELL swinging by itself mid-table (where it sends the ball depends on its swing), a sliding
  MEDICINE BALL on the left, and a TREADMILL belt on the mezzanine that carries the ball to the pull-up bar.
- Ramps that each start, look and land differently: BATTLE ROPES (left, rippling ropes that cross the whole top and
  come down the right), TREADMILL (right, straight up onto the belt) and PLATFORM (centre, behind the judges: a
  deadlift that slams down onto the medicine ball).
- Pull-up guy as the showcase: every third pull-up sounds the HUNK ALARM, a second ball, every lane a jackpot.
- The speed bag is a treat: hidden under the mezzanine until three hits on the weight stack, then the next pull-up
  drops onto it for one flurry.
- PR attempt from the chalk bucket: the TV calls lifts one at a time against a clock (a ring blinks on the called
  one); each made adds 20 kg; all of them is a new PR and the next attempt calls more lifts with less time.
- FATIGUE: the same lane three times in a row scores half. Five different shots in a row is a FULL BODY CIRCUIT.
- Full banks score a flat 5,000 here: their reward is what they open (speed bag, spotter, platform).

New core-table parts this needed (all optional, the template doesn't use them, golden replay exact): swingers,
belts, deck drop gates and wires, a second ball, feature counting, and a table-script hook (`window.CORE_TABLE`).
`tools/flow.js bots` now prints the hit share: of every aimed thing reached, the share each got.

Bots (12 seeds, 3 min): skilled 142k a minute, masher 87k, skill gap 1.63, no stuck balls. The most-hit thing takes
14-17% of hits for every bot style (D's left ramp dominated).

Rebel's feedback: didn't like it. Gym E came out of the menu and the game (`gym-e/` deleted); its layout and rules
files stay as history.

### Gym H: the gym prototype, tuned for flow (2026-11-30, test table)

`gym-h/index.html` is a copy of the gym prototype (`gym-rust/`, left untouched) with only small geometry changes, after
Rebel found Gym G sterile and its lit goal arrows and countdown rings hand-holdy. Same look, toys, rules and floor lamps
as the prototype; no guidance lights added. Changes:

- The post between LEG DAY and CALF RAISE is now a thin divider (x 125-135 instead of 118-136). Right-flipper shots
  late in the cradle used to clip its corner and die on the left; they now enter LEG DAY.
- LEG DAY's mouth widens to x 80-128, CALF RAISE's mouth moves to x 126-162 with the post inside its chute shifted 4
  right, so each mouth sits on its flipper line.
- The TV's aim point for CALF RAISE and LEG DAY moved with the mouths.

Shot fans from a cradle (flip frame): right flipper CHALK 52-58, START 60, LEG DAY 66-70, DEADLIFT 72-74, SPIN BIKE
76; left flipper DEADLIFT 30-36, LEG DAY 44-46, CALF RAISE 50-58, START 60, SPEED BAG 62-64, BULK 66-72, BENCH 76.

Tried and dropped: shortening the lane walls, shortening BULK's right wall (a stuck pocket by the SLED lane), moving
the speed bag (it sat on the bench) and the deadlift plates; each cost skilled score or helped mashing.

Bots (80 seeds, 3 min), Gym H vs prototype: skilled 1.06M a minute vs 358k, masher 178k vs 136k, skill gap 5.9 vs
2.6, skilled ball 74 s vs 77 s, no stuck balls. Aimed CALF RAISE combos are where the skilled bot gains.

Shape cleanup (Rebel, same day: clean up ugly or unneeded shapes, make the chalk and the blockers look integrated):

- Ramps are drawn above the floor walls (they're in the air), so the deck rail no longer slices across LEG DAY and
  BULK. Each ramp starts with a flared entrance plate across its mouth, with a lip on the mouth line.
- The blocks between ramp mouths are drawn like the slings: plastic fill, wall edges, rounded corners, not flat grey slivers.
- The blade between the CHALK BUCKET and BULK is one clean triangle off the bucket's corner (no notch).
- BULK's right wall runs straight on into the SLED lane wall; the lane wall no longer sticks out below the joint, so
  the V pocket there is gone. Closing that pocket with a floor instead trapped balls against the bag guide's end.
- Removed the chalk bucket's eject arrow. The bag guide is drawn as a thin wire on two posts. Labels moved off parts.
- Kept the chalk bucket's lip: without it, aimed play scored less (gap 5.0).

Bots (96 seeds, 3 min), after vs before cleanup: skilled 1.10M vs 1.13M, masher 182k vs 183k, gap 6.0 vs 6.2,
skilled ball 77 s vs 71 s, no stuck balls: flow unchanged within noise. Still: bruhball-mockups/gym-h-cleanup-before-after.png.

Second pass (Rebel: the little house on the chalk bucket is ugly, the dropper by the speed bag and bench too):

- The CHALK BUCKET is drawn as a tub with a rim and a wire handle; the handle is the old peaked roof, so the physics
  is unchanged. A truly round roof was tried and dropped: it let mashing pay (gap 3.7 instead of 6.0).
- The bag guide ("dropper") is now the end of the SLED lane: the lane's floor runs down to it as a sloped sill, and the
  speed bag hangs off the sill's end on a bracket. The SPIN CLASS and SLED labels and lamps moved off it. Drawing only.
- Physics identical to the first cleanup pass, so its bot numbers stand. Still: bruhball-mockups/gym-h-chalk-bag-before-after.png.

Third pass (Rebel: drop the bench to make the right side dangerous, give the bag its own look, make the chalk cohesive):

- The BENCH above the right sling is gone. Its 0/10 goal moved to the SPEED BAG: every solid punch (ball speed over
  350) is a rep, and 10 reps is a BAG PR for 25K that relights the SPOTTER. Counting every touch let mashing pay
  (gap 4.3), so only solid punches count.
- The bag is a leather-red teardrop hanging off a chain, so it no longer reads as one of the purple toys.
- The CHALK BUCKET is one piece: a tub overflowing with a heap of chalk whose curve follows the scoop's peak. No rim
  or handle lines. The squat rack is now a loaded barbell left on the floor, no label. Drawing only.
- Bots (96 seeds, 3 min), before -> after: skilled 1.10M/min, 77 s a ball -> 1.03M, 83 s; masher right-side drains
  42 -> 103, ball time 40 -> 37 s; skill gap 6.0 -> 4.6. Still: bruhball-mockups/gym-h-bench-bag-chalk-before-after.png.

Shorter for 16:9 (2026-12-02, Rebel: build Gym H around a 16:9 screen as a test; not a rule for other tables yet).
The main target is 16:9 (phones and PC, 270 table units tall on screen at full width), with iPad (4:3, 360 units)
second and a 20:9 phone (216 units) checked too.

- Only the back of the CARDIO DECK and the roof are squeezed: everything above y 140 (above the dumbbells) is pulled
  down towards it, so the roof is at y 90 instead of 20 and the table is 10% shorter (680 to 610 units). On a 16:9
  screen the whole deck down to the top pops now fits on the first screen.
- Everything at y 140 and below doesn't move: dumbbells, deck front rail, pops, ramp mouths, flippers. Squeezing more
  of the table (the mock-up's 16%, everything above the ramp mouths) flattened the deck rail and crowded the pops, and
  aimed play fell below mashing (gap under 1).
- The pull-up belt keeps its old height under the bar, so a ball dropped from it meets the rower as before; the bar is
  drawn 7 units lower so it clears the roof. The deck's side walls reach almost to the roof so a ball can't fly off
  the shallow deck. The orbit lane runs behind the deck's back wall.
- The SLED lane is drawn as TURF (green with yard lines).
- Tried and dropped: DEADLIFT plates on the left wall (the old floor bank is what feeds CALF RAISE returns to the
  flippers; without it skilled score halved, gap 1.7) and the speed bag on the right wall (either it left a gap to the
  right outlane or it sealed it and kicked balls up the SLED lane for free orbits; gap 0.6 to 1.1).
- Second try at the wall plates (2026-12-02, Rebel: keep whatever plays best): plates on the left wall with a plain
  rubber bank left where they stood, so CALF RAISE returns still bank off it. Gap 0.99 (skilled 190k, masher 193k a
  minute): mashing hits wall plates as often as aiming does. Dropped; the floor plates stay.
- ROWER fix (2026-12-02): its slot and flywheel poked into the lower roof. Only the drawing changed: the slot is drawn
  ending just under the roof and the flywheel sits beside the top of the slot. A shorter slide (19 instead of 30)
  was tried first and cost the gap (3.2 down to 2.0), so the physics stays as it was.

Bots (96 seeds, 3 min), shorter Gym H vs before: skilled 675k a minute vs 1.03M, masher 212k vs 225k, skill gap 3.2
vs 4.6, skilled ball 75 s vs 83 s, masher 37 s vs 37 s, no stuck balls.

### Gym G: Bruh Barbell Club (2026-11-30, replaced by Gym H)

`core-table/layouts/gym-g.json` plus `core-table/layouts/gym-g.js`, built into `gym-g/` (rebuild with
`node tools/layout-page.js core-table/layouts/gym-g.json gym-g "Gym G · Bruh Barbell Club" bruhball-gym-g-best`).
Rebel picked this design after the three-concept pass and asked for it as the test table in Gym F's place, greybox
only. Gym F's page is gone; its layout files stay. Stills: `docs/history/` 31 and 32.

- One commercial powerlifting gym seen from above: turf orbit round the walls (SLED PUSH left, TIRE FLIP right), a
  wood-deck mezzanine in the back-right corner with the pull-up guy on its edge, squat racks (top lanes), a lifting
  platform mid-floor with the barbell's plates as the pops, the weight stack (drop targets) on the left wall and the
  dumbbell rack on the right. One gym object per toy.
- THE LIFT: a rollover lamp between the plates, square to the left flipper's line.
- MEET: the chalk bucket starts it. Opener: LIFT, 135 lb, 30 s. Second: SLED PUSH then LIFT, 225 lb, 26 s. Third: a
  pull-up off THE RIG then LIFT, 315 lb, 22 s. All three is a MEET PR (150,000). A missed clock is NO LIFT; chalk up
  again to retry the same attempt.
- HUNK ALARM: 3 pull-ups, second ball, ramps and orbits pay a jackpot. Weight stack opens the speed bag's gate under
  the deck rail for one flurry. Dumbbell rack relights the spotter.
- Landscape is the main way to play, so while aiming only the slings and flippers show. Every main shot has an arrow
  in a fan between the slings, aimed down its line: gold is the meet's goal (with a countdown ring and a tag), blue is
  the lit arrow, grey is off, and CHALK blinks while no meet is running. A hairline timer runs along the top edge of
  the screen while a clock is live, and a ring counts down round the goal's real target. The TV sits under the fan
  and only reacts (LIGHT WEIGHT!, GOOD REP, NO LIFT). Tables with no timed goal leave the timer and rings out.

Bots (12 seeds, 3 min): skilled 204k a minute, masher 140k, skill gap 1.46, skilled ball 64 s, no stuck balls.
Most-hit for the masher: TIRE FLIP 22%, bands 16%. The reverse hyper and bands score 250 a hit so aimed shots pay.
The speed bag almost never fires in bot play (the deck route rarely crosses its gate), so it is a rare treat.

### Gym F: the gym prototype rebuilt on the template (2026-11-30, replaced by Gym G)

`core-table/layouts/gym-f.json` plus `core-table/layouts/gym-f.js`, built into `gym-f/`. Rebel asked to go back to the
original gym prototype (`gym-rust/`, left untouched) as the baseline and bring it up to everything agreed since. Same
toys and rules as the prototype (pull-ups and HUNK ALARM, rower strokes lighting the spotter, bench reps, chalk bucket,
PR attempt from START with a bar that goes up and a clock that gets shorter), changed like this:

- Template geometry: the template's orbit lanes, ramp mouths on the flipper shot lines, standard parts and flush slings.
- One floor change: the cardio deck slopes one way, with a wire drop on the left and a stairs drop; no stair triangles.
- Every ramp lands somewhere planned and returns to a planned flipper: LEG DAY (left) drops onto the pull-up bar and
  back to the left flipper; CALF RAISE (moved to a centre ramp) lands in the dumbbell rack and returns right; BULK
  (right) lands on the rower and returns right.
- The deadlift blocks became a cable weight stack set into the left wall; a full stack lights POWER SET, and the
  chalk bucket then fires into the plates for a bounce.
- Plates (pops) centred, r13. The bench moved from the right outlane to the lower left (the right side drained
  through speed bag and bench ricochets); bench and speed bag score less per hit than in the prototype.
- Skill shot: about 60% plunger charge lands on the pull-up bar.

Bots (12 seeds, 3 min): skilled 151k a minute, masher 109k, skill gap 1.39, skilled ball 56 s, no stuck balls.
Hit share, skilled: bench 22%, spin class 12%, start 11%, speed bag 10%, then every ramp, orbit and toy 3-7%.
The bench is the most-hit thing (22-28% across bot styles) because it sits above the left flipper; no aimed shot
takes more than 13%.


### Classic A: themeless classic layout with the Puck (2026-12-02, test table)

Removed from the repo on 2026-12-03 with Classic A2, Gym G and the six round 1 boards (Rebel liked none of them); all are in the git history.

`classic-a/index.html`. A plain greybox table on the shared core and the approved bottom (two flippers, 620 tall). No theme, no guide lights, no lit arrows.

- **Shots.** Two orbits (spinner in the left one), two ramps that cross over so each feeds the other flipper, three drops in front of a scoop, three stand-ups on the right wall, three pops under three top lanes, a saucer top left, a center lane rollover.
- **The Puck.** One core mover on a short rail in the lower middle. It slides on one axis, slows by friction and stays where it stops: left stop guards the drops, right stop guards the center lane. A clean, hard, off-centre hit that rings an end stop pays 2,000 and doubles that side's ramp until the puck moves again. Plain hits pay 100 with a cooldown, so mashing it pays little.
- **Rules.** Clean shots in a row build a chain (1, 4, 8, 16, 32x). A ramp from its own-side flipper or the scoop raises it, an orbit holds it and cashes a high chain at 3x, repeating the same shot drops it, and touching a sling, pop or target breaks it. Drops open the scoop: lock, lock, multiball. Stand-ups light both outlane saves. Top lanes rotate with the flippers and raise the bonus multiplier. Pops, slings and single targets pay small flat points.
- **Plunge.** Soft lands in the top lanes, harder lands in the saucer, full power runs round to the left inlane.
- **Slings.** Same flush shape, three kicks tested over 96 seeds. Half kick: masher 244 drains, 17,324 a minute. No kick: 309 drains, 19,053 a minute. Full kick: 256 drains, 17,943. Half kick is kept. The table takes back half of the core kick itself; a core kick setting would be the clean way to ship it.
- **Outlane bias.** The stand-ups sat right above the right outlane; moving them down the wall to y 370 evened the split.
- **Numbers (96 seeds, 180 s).** Skilled 87,015 a minute, human 28,267, novice 15,317, masher 17,324. Skill gap 5.02. No stuck balls. Drains left/right/middle: skilled 4/10/0, human 41/45/78, novice 69/51/452, masher 45/84/115.
- **Still weak.** The skilled bot rarely reaches the scoop (about 1% of its hits) or rings the puck, and the novice bot scores a little under the masher.

### Classic A2 (Puck-centred) (2026-12-02, test table)

`classic-a2/index.html`. Classic A rebuilt around the Puck; `classic-a/` is unchanged.

- **The Puck.** Level rail in the lower middle with its two stops in the two backhand lanes. The rail is crowned, so the puck always slides on to the nearer stop: parked left it shuts the scoop, parked right it shuts the saucer. The parked side's ramp and wall bank pay double.
- **Rail direction.** Level, upright and diagonal were tested on every cradle flip timing. Level is hit on 7 timings at each stop from both flippers and shuts one hole each side; upright is hit on 1 timing per flipper and shuts nothing; diagonal is lopsided.
- **Ring.** One clean hit from a trapped ball that carries the puck stop to stop (near flipper k52-56, far flipper k62). Pays 2,000, lights a lock, adds 2,500 to the pot (10,000 cap) and stands the drops back up.
- **Holes.** Scoop: lock, lock, multiball, only when a lock is lit. Saucer: collects the pot. A dark hole pays a flat 250 and ends the chain, so a ball that just falls in earns next to nothing.
- **Banks.** Drops on the left wall light the left outlane save; stand-ups on the right wall light the right one.
- **Chains** as in Classic A; a lit hole also raises the chain and a ring does not break it.
- **Plunge.** Soft is the top lanes, full power runs round to the left inlane. The saucer plunge is cut.
- **Slings.** Half kick kept: masher 101 drains and 16,819 a minute over 48 seeds, against 107 and 18,734 for full kick and 111 and 18,921 for no kick.
- **Numbers (96 seeds, 180 s, `flow.js bots`).** Skilled 82,516 a minute, human 27,052, novice 14,963, masher 16,501. Gap 5.00. No stuck balls. Drains left/right/middle: skilled 19/20/1, human 25/35/73, novice 64/25/449, masher 27/91/94.
- **Ring-aware skilled bot (scratchpad runner, 96 seeds).** `flow.js` aims from a fixed map made with the puck in the middle, so it cannot know the ring timings. A runner that feeds the skilled bot the ring timings for where the puck is parked gives: skilled 103,133 a minute, gap 6.26. Per minute, skilled against masher: rings 0.5 and 0.3, locks 0.6 and 0.4, pot collects 0.2 and 0.1, multiball 0.1 and 0.
- **Still weak.** The masher still earns locks at about two thirds of the skilled rate, multiball is rare in a three-minute game, and the masher's outlane drains lean right.
