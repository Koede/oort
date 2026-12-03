# dock: adoption note (one connected dock network that grows by need; 3 Dec 2026)

Report (Forest): "none of the docks are connecting, 3 separate docks, a shantytown in the middle of the water with no dock connection." Then: "I want the piers to grow dynamically as well." Decided: **by need** (decision card, 3 Dec).

## Root cause
Tidewrack's boardwalk (`shantytown.js` `twBoardwalk`) is two stubs on the z 13 lane: west x -30..-8, east x 12.6..31. The Quay pad (`pierworks.js` staticRects, x -10..10, z 8..22) sits between them. The west stub overlaps the pad, so it is joined. The east stub stops at x 12.6, 2.6 m of open water short of the pad's edge. Nothing joined it, and the pier (x ±1.5 from the pad's south edge) never touches the lane. So the east boardwalk and its shacks were their own island, and residents (who walk the z 13 lane, `tidewrack2.js`) could not reach them.

## What it does
Files: `src/adopt/dock.py` (build group), `modules/dock.js` (logic, inlined by dock.py inside one IIFE, one global `__DK` for QA), `modules/dock.test.js`.
- **Bay.** A 3.2 m deck x 9.6..12.8 on the lane at boardwalk height (-10.4), stilts to the sea, rail and a lamp. Built when `SHANTY.init` runs. Pad, pier root, both stubs and the bay are one network.
- **Growth by need.** After each shanty dawn roll: if every shore plot is taken, the Quay stands, it is not a raid dawn, and people are waiting (overflow gap `OV.want - OV.room - OV.rising()` above 0, or shanty pressure at least 0.6), ONE 4.4 m segment with two plots is added onto the current outer end of the east or west stub (the side with fewer segments, ties by a seeded stream). So every new piece is attached to a finished piece, and plots only ever sit on deck. Cap 3 segments a side (east to x 44.2, west to -43.2). Once capped, pierhomes.js (piers group) takes the overflow, as decided. Shore plots always fill first.
- **Save.** `SHANTY.save` carries `dock:{E,W,order}`; `SHANTY.load` rebuilds the decks and plots in growth order before shacks are placed. Old saves load unchanged.
- No Math.random; growth order uses `twR('dock.side.N')`.
- Tuning: `__DK.DK.cfg` (`step` 4.4, `maxExt` 3, `needPressure` .6, `on:false` turns growth off).

Known: the bay and the extensions sit 0.6 m above the pad top (-11), the same step the west stub already has. Shacks stand on their own stilts beside the lane, as before.

## Test
`node modules/dock.test.js` (15 checks): one connected network; the bay is what joins the east stub; every plot within 1 m of a deck; no growth while a shore plot is free, with nobody waiting, on a raid dawn, or before the Quay; exactly one segment per dawn; cap 3 a side; attached after every dawn; no overlaps; plot ids unique; same seed same order; save/load round trip; pressure also counts.

## Build and QA (scratch copy, not published)
- `OORT_ADOPT=./adopt python3 build.py` builds; `qa/check.js` compile of 10 inline scripts passes. Its lint step fails on `e4-tsave.js:21`, `econ.pre-fiscal.js:47`, `econ.pre-tune.js:45`, which this change does not touch, so the smoke step is skipped by check.js. `qa/smoke.js` run separately: 15 pass; SM-02 and SM-17 fail only for the missing `pack/` folder in the scratch copy; SM-11b and SM-12 are sim and step-cost checks not compared against a baseline build.
- In the real build (headless Chromium): filled the shore, grew 6 segments, 30 shacks on deck, `SHANTY.save()` holds the dock section, no new page errors.
- Visual review: 10 day frames and 4 dusk frames (lane level, from the pad, from the pier tip, high east and high west). Kept: `shots/dock-2026-12-03/` (d8 pier-tip wide, d9 and d10 high wide, dusk-d9, d3 lane through the bay). Verdict: one row of stilt shacks along the cliff foot on both sides of the Cove Stair, lane continuous through the bay, no shack out in open water, the far east and west ends stand against the cliff. Stills only; walking the bay step in motion is not tested, and dusk frames are dark with rain.

## Core thread
Nothing in src/ besides `src/adopt/dock.py` is touched. The adopt group needs no build.py change.
