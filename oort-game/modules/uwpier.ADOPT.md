# ADOPT: the Overwalk over Tidewrack, Hanging Streets batch 7 (`modules/uwpier.js` + `src/adopt/uwpier.py`)

3 Dec 2026, thread "Grow Hanging Streets to five floors". Design: "The Hanging Streets: Oort's vertical city", "Meeting what is already there": "the connected pier network can grow its own Overwalk: shacks on piers get rope bridges between their roofs. Same rules, same link score."

Files: `modules/uwpier.js` (pure, one global `UWP`), `src/adopt/uwpier.py` (glue, one IIFE, `window.__TWU` for QA), `modules/uwpier.test.js` (27 node checks). Nothing in `build.py`, `base.html`, shantytown.js, dock.js, pierhomes.js or pierworks.js changes.

## Adopting

Drop `uwpier.py` into `src/adopt/`. It sorts after `balcony.py`, `upperwalk.py` and `uwlinks.py` (it chains into the balcony group's step check and registers with the path grid when they are there) and after `dock.py` and `piers.py`. Without a shantytown in the build it prints `uwpier: skipped`. Anchors (each once): `OORT.init({THREE,...})` (block goes in front) and the balcony group's ground line `if(window.__EN)window.__EN.ground(x,z,t);`.

## What it does

- **Roof decks.** A finished shack on the boardwalk or on the pier (never the Red Lantern) can get a deck: four posts from its floor up past the lean-to roof, cross braces, a lattice deck 3.5 m over its floor (the shack footprint plus 0.3 m), a slatted rail and a ladder down to the lane side (shore) or the pier deck (pier shacks, turned with them). A lantern on a pole and a strip of coloured cloth on the rail.
- **Rope bridges.** Two finished roof decks 0.6 to 7 m apart (deck edge to deck edge, under 0.9 m of height step, leaving each deck squarely through a side) get a rope bridge: end posts, hand ropes and foot ropes in short chords along a sag (0.12 m + 3.5 % of the span), ties, planks. Never across another deck, the Red Lantern or another bridge; at most 2 per deck. Decks never cover more than half the shacks within reach of each other (cover cap 0.5), so the roofs stay mostly roofs. Rails are cut where a bridge or the ladder meets a deck.
- **Growth, no day numbers.** Nothing before 18 people and 4 finished shacks. Deck desire = 0.08 + 0.45 x shanty pressure + 0.3 x neighbours within 6 m (up to 4) + 0.06 for a shop, against a seeded threshold per shack (0.3 to 0.85). Bridge score = 0.3 + 0.35 x pressure + 0.15 if either end is already bridged - 0.18 x gap/7 m, against a seeded threshold per pair (0.25 to 0.75). One deck and one bridge under way at a time. Shanty folk build their own, one stage a dawn, like the shacks (deck 3 dawns, bridge 2); no builders borrowed, no coin, as with shacks. A shack that is gone takes its deck and bridges.
- **Walking.** `ground()` gets deck and bridge surfaces; the player cannot step off a roof deck or a bridge (the ladder is climbed with E like every Overwalk ladder). Finished decks, ladders and bridges join the layered path grid as `twp:<id>`, `twl:<id>` and `twb:<id>` (level 1).
- **Cost.** The whole tier is one merged mesh plus one glow mesh (2 draw calls), rebuilt only on a dawn that changed something.
- **Save.** Section `uwpier` (order 70): decks and bridges. Old saves load with none.

## QA

`__TWU.now(n)` raises n decks on the most crowded finished shacks and every bridge that fits; `__TWU.view(mode,i,a)`.

## QA result (3 Dec)

`qa/b7-orbit.js` run v3: 9 roof decks and 8 rope bridges on the seeded shanty, 2 draw calls for the whole tier, no page errors.
