# ADOPT: air and light, the Hanging Streets batch 5 (`modules/uwopen.js` + `src/adopt/uwopen.py`)

3 Dec 2026, thread "Keep upper walks airy and sunlit". Design: "The Hanging Streets: Oort's vertical city" (Claude Doc 4s6wjqp8idUB1isdcjTZwU), section "Air and light": open bays, airwells, lattice decks, cover cap, breeze score, never smothered. Forest's rules: no day-number triggers, seeded variation, first hour quiet, no shadow maps.

Files: `modules/uwopen.js` (pure module `UWO`, no THREE, DOM or Math.random), `src/adopt/uwopen.py` (glue, one IIFE), `modules/uwopen.test.js` (44 node checks), `qa/uwopen-orbit.js` (in-game checks and the visual review). Nothing in `build.py`, `base.html` or other groups' files.

## Adopting
Sorts after `uwlinks.py`. Needs batches 1 to 3 in the build (`balcony.py`, `upperwalk.py`, `uwlinks.py`; the last is in HOLD.txt until core adopts it). If the anchor in the uwlinks glue is missing it prints `uwopen: skipped` and changes nothing, so it is safe to drop in now. Then `OORT_ADOPT=./adopt python3 build.py`, `node qa/check.js`, `node modules/uwopen.test.js`, `OORT_HTML=<build> TAG=v1 node qa/uwopen-orbit.js`. `UWO_JS` overrides the module path.

Anchors (each once): the head of the uwlinks glue's `function clear(g,A,B2){const own=...` (one line added: `if(window.__UWO&&!__UWO.allow(g,A,B2))return false;`) and the `OORT.init(...)` line (block goes in front of it, after the uwlinks block). `UWL.pieces` is wrapped at load, so no other edit.

Dormant until balconies and links exist: no balcony, no link, nothing to gate, nothing drawn differently. The first hour is untouched.

## What it does
- **Gate on every new link** (the "gating hooks into the link module"). `UWO.judge` is asked for each candidate pair at dawn through `clear`; the pair is dropped when:
  - **cover**: more than 45 % of the lane cells of its 50 m cell (cells with footpath wear above 6, sampled every metre) would lie under a deck, and the span adds cover. A cell with fewer than 8 lane samples has nothing to smother, so no cap. Balcony decks count; links count less where they are open (see below);
  - **spanopen**: a plank bridge would leave under 40 % of the lane open to the sky within 3 m either side along the lane axis (so two bridges can not stand side by side);
  - **sun**: any finished plot within 16 m would lose more than 35 % of its lit samples (16 points round its walls, 1 m up, at four noon sun elevations, 24, 36, 50, 64 degrees, due south: `sun.position.set(ch*300, .., 140)` puts the noon sun over +z). The existing decks are the baseline;
  - **breeze**: the lane breeze along the span would fall below 0.55 and the span itself lowers it;
  - **corridor**: a span within 1.2 m plus the half width of a view corridor. Corridors are read from `window.__UWO_CORR` (`[[x1,z1,x2,z2,half],...]`); nothing in the build exposes the castle corridors yet (castle.js has `ENV.corridors`, empty at run time), so today this is inert. The single open rope bridge exception is not built.
  Counters are in `__UWO.veto`, the last reason in `__UWO.lastVeto`.
- **Open bays.** Each gallery link opens a window in the middle of its run: the lane-side half of the planks and the slats go, a rope (and a post at each end) takes the slats' place, the frame, the handrail and the facade-side planks stay, so the walk is unchanged. Window length is chosen so that, counting one balcony bay of 2.4 m per link, at least a third of the gallery has no deck over the lane (34 % measured on the QA chain, short links open all but 0.2 m). It is a pure function of the link's length, so no state is saved. The cover maths counts the cut area as open.
- **Airwells.** At dawn each chain of finished gallery links (balcony widths included) is measured; one link per full 12 m gets an airwell, chosen farthest from the others, longest first, seeded tie-break. A 2 m window of that link loses its decking except a 0.5 m catwalk. Airwells are never removed. Saved as section `uwopen` (order 70).
- **Lattice decks, slatted rails, shutters facing the lane**: already so in batches 1 and 3 (4.5 cm plank gaps, slatted outer rail).
- **Breeze score.** `UWO.breeze(x,z)` is 0 to 1: 55 % openness (16 points on two rings, 3 and 6 m) and 45 % the sea wind's line (open points 4, 8, 12 m up and downwind; wind `[0,-1]`, the castle design's). At dawn it is sampled under up to 40 decks, giving `OORT.air = {breeze, worst, at, smoke, dry, summerMood, airwells}`: `smoke` 0.6 to 1 (cooking smoke clears), `dry` 0.85 to 1.15 (laundry), `summerMood` 0 to 0.04 only above breeze 0.75. These are published values: the game has no smoke or laundry system yet (batch 6 hangs the washing), and nothing reads `summerMood` yet. A lane under 0.35 gets one Steward-style note in the log (at most one per 30 game days), no penalty.
- **API** (QA and later batches): `__UWO.allow`, `judge(g)`, `breezeAt(x,z)`, `coverAt(x,z)`, `sunAt(lot)`, `scoreBreeze()`, `air` (Set of link ids with an airwell), `airNow()`, `veto`, `lastVeto`, `rects`. `window.__UWO_LANE=(x,z)=>bool` overrides the lane test (QA site has no footpaths).

## Tuning
All in `UWO.CFG`: cell, capCover, laneTread, sample, openShare, openPad, airEvery, airLen, airWalk, spanOpen, spanWin, sunDrop, sunReach, sunElev, breezeMin, wind, hintBreeze, hintGap, corrPad.

## QA results (3 Dec)
- `node modules/uwopen.test.js`: 44 of 44.
- `node qa/check.js` on a build with batches 1 to 3, connectors and this group: all pass.
- `qa/uwopen-orbit.js` (street of six hall clones, a 37 m gallery chain, a bridge): 15 of 15 in-game checks (no outer plank left in an open bay or airwell, catwalk stays, ropes, 34 % open, 3 airwells for 37 m, cover 2.7 %, breeze 0.84, every rule can veto, the link module's candidates drop to none when the cap is 0, `OORT.air` set at dawn, no page errors). 49 frames: 24 orbit (3 radii x 8 angles), lane view up, on the gallery, from above, off versus on at three links (top, outside, underside), angle, dusk.
- Visual verdict: from above the gap in the lane-side deck shows grass and the catwalk (frames `uwo-v5/30` off against `40` on); from the lane the effect is subtle, the cut is a metre or two long. The orbit frames mostly show the facades because the street's frontage is the back of the halls.

## Known limits
- No balcony-growth gate: batch 1 balconies are small and grow on their own; only links are gated. A balcony pair can still push a cell over the cap, after which only links are refused.
- Airwells are not "over a stair or lane crossing" and are 2 m long by the lane-side width (about 1 m), not 2 x 2 m: the walk has to stay on the planks.
- Sun is checked at noon only (four elevations), not through the day; the plot's own roof and neighbours' walls are ignored.
- Sea wind is a fixed vector; the effect values are not read by any system yet.
- Balconies are not cut by the open-bay rule (they are the houses' own doors).
