# buildhelp: the player helps build houses (adopt group, 3 Dec 2026)

**What it does.** E at the mason's yard lifts a hod of 12 bricks, E at the sawpit lifts 2 beams (the same on-foot limits as `carry.js`). The load is a visible box in front of the player. E near any active site stacks the load into that site's stock (same effect as a builder's delivery). E near a site with empty hands lays a piece: the player faces any open ground-level slot within 7 m, and that piece is swapped into the build-order slot, then the core `take()` and `place()` lay it with its same-kind neighbours (up to one builder bag). Placement is free (Forest chose "Free placement" on the decision card, 3 Dec).

**Files.** `src/adopt/buildhelp.py` only (inline JS, one IIFE, global `window.BH`). Tests: `qa/buildhelp-test.js` (real E presses: lift, stack, lay), `qa/shots-buildhelp.js` (screenshots). Passed against a production-source build (7 of 7 checks, `qa/check.js` all pass).

**Rules kept.** Existing `acts` list and E key (remappable through the existing `use` action), no new keys, no save data (a load in flight is not saved, like `carry.js`), no randomness, no money moved.

**Choices I made (change on request).** Yard pickups are free. Laying a piece grants `craftDone` skill XP (no build skill exists yet). No hit-stop or particles yet; coordinate with the mining/logging feel thread.

**Not done.** Scaffold climbing: pieces above ground are skipped (the player only picks ground-level slots). Needs a decision (free climb vs ladder points). Reputation with builders, a weight limit tied to the home-chest rules, and the ladder-climb pose from PR #67 are the follow-ups.

**Adopt.** The core thread execs it via `OORT_ADOPT`; it anchors only on `OORT.frame(dt);` and the last `seed the city` marker.
