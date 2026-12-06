# buildhelp: the player helps build houses (adopt group, 3 Dec 2026)

**What it does.** E at the mason's yard lifts a hod of 12 bricks (21.6 kg), E at the sawpit lifts 2 beams (12 kg); the load is a visible box at the player's hip. E near an active site with a load stacks it into that site's stock (the same effect as a builder's delivery). E near a site with empty hands lays a piece: free placement (Forest, 3 Dec), the player faces any open slot within 7.5 m and that piece is swapped into the build-order slot, then the core `take()` and `place()` lay it with its same-kind neighbours (up to one builder bag).

**Scaffold climbing (Forest chose "Climb at ladder points").** E at the site ladder climbs one deck (decks 1 to `L.nd`, height `L.y + .2 + 1.75*j`, as the builders use), snapping the player to the ladder top and rising at 1.7 m/s. On the top deck E at the ladder climbs down. From a deck the player can lay pieces up to that deck's lift (the top deck also reaches the roof). Walking off the footprint, or the site finishing, drops the player to the ground. Climbing earns the `climbLedge` skill XP. Only the top deck has the way down (lower decks climb up first).

**Weight (27 Nov weight rules).** A load counts against `CRAFT.capacity()` (pack weight from crafting.js, 40 kg base plus perks); lifting is refused when the pack leaves no room, and the walk slows with the same 75% to x0.6 curve as a heavy pack, applied by pulling back the frame's movement.

**Feel (matches `gatherfeel.py`).** Each lay gives a camera nudge (stronger when clean, none under reduced motion) and a short puff of dust at the first piece. A lay about 1.1 s after the last (plus or minus .25 s) is clean; three clean lays give a rhythm bonus: the next lay brings a second bag. Laying is rate-limited to one lay per .35 s.

**Reputation and skills.** Each lay calls `__REP.add('house', .2)` (daily cap from the reputation module) and `PSK.act('craftDone')`. Yard pickups are free (Forest approved).

**Files.** `src/adopt/buildhelp.py` only (inline JS, one IIFE, global `window.BH`). Tests: `qa/buildhelp-test.js` (real E presses, 12 checks: lift, stack, lay, ladder up, top deck, down), `qa/shots-buildhelp.js` (day and dusk orbit burst). The test boots a random world seed each run; after the fixes below it passed 15 of 15 reruns.

**Rules kept.** Existing `acts` list and E key (the `use` action remap applies), no new keys, no save data (a load in flight is not saved, like `carry.js`), no randomness, no money moved. Anchors: `OORT.frame(dt);` and the last `seed the city` marker.

**Not done.** The ladder-climb pose from PR #67 is not wired (the player is first person; no body is shown). Builder NPCs are not told to wait for player-laid pieces; the crew simply continues from the next piece.

**Flake post-mortem (3 Dec).** Real bugs found and fixed in the module: a site standing beside a yard hid the pickup (yard now wins with empty hands), and a neighbouring site could hide another site's ladder (the ladder is now the nearest ladder, not the nearest site's). The rest was the test: random seeds gave an empty yard, walkers or Selvari in E range, and standing beside the ladder; the test now tops up stock, clears walkers, stands away from the ladder and checks the module's own counters.
