# ADOPT note: redev (redevelopment and displacement), 3 Dec 2026

Forest's request: bigger buildings that replace smaller ones over time (apartment blocks replace houses; the shrine grows to church, temple, cathedral). Things get torn down to make room; displaced people are angry, remember it, but the game never stops.

Forest's cards (3 Dec): **"Real friction"** (grumbles, rumours, a Court petition, some refuse to work on the new building, forgive after amends or about 30 days), **"Town decides, you soften"** (clearing comes from need; a notice goes up days ahead; the player can pay amends, find rooms, hold a farewell supper or buy a delay), **"Diviner style"** (lime brick, indigo bands, teal roofs; church bell tower, temple dome, cathedral great dome with twin spires and a brass armillary).

## Files

- `modules/redev.js`: pure module `REDEV` (planner, blueprints, memory and anger, amends, lines). No DOM, no `rnd()`, no `Math.random`; every choice hashes position plus world seed, so blueprints rebuild the same on save load.
- `modules/redev.test.js`: `node modules/redev.test.js` (130 checks).
- `src/adopt/redev.py`: glue. Reads the module from `OORT_RD_MOD` (default `/mnt/project-files/oort-game/modules/redev.js`) and inlines it before `OORT.init(...)`.
- `qa/redev-orbit.js`: orbit burst of all four buildings plus notice post and card (uses `__RD.qaPlan/qaLay/qaFinish`, debug only in spirit; they are harmless in play).

Prefix `RD`. Globals: `REDEV`, `window.__RD`. Save section `redev` (v1, order 86). Dawn hook order 62, frame hook order 89. Blueprint handler `lot.blueprint` for kinds `apartment`, `church`, `fane`, `cathedral`.

## Reps (all must match exactly once, except the homes line which matches twice by design)

1. `KR={hall:5,...}` gains the four new kinds.
2. `EF.bl` adds `__RD.extraHalls()` (a finished apartment block counts as 5 halls of beds; bed cap rises 18 to 54 in the test).
3. `ovTownBeds` adds `__RD.aptBeds()` (Tidewrack overflow sees the new beds).
4. The two routines `homes:()=>` lines use `__RD.homes()` (houses plus 6 door entries per apartment block).
5. Module plus glue inlined before `OORT.init`.

## How it plays

- **Apartments**: from 36 people, when beds are short (`pressure`) and the Hearth can build, the planner looks for 2 or 3 clearable houses close together on land value 0.3+ whose combined footprint (16 by 9 m, 4 or 5 floors) covers only them. Houses with Hanging Streets balconies, the shrine, civic lots and anything unfinished are never cleared.
- **Faith**: the shrine becomes a church (40 people, 12 offerings), a temple (90, 45) and a cathedral (170, 120), at least 8 days apart, each a bigger footprint on the shrine site (stepping back up to 6 m if blocked).
- **Clearing**: a notice post appears at the door 3 days ahead (E: "Read the notice"). On the day, `DB.execute` clears the houses, residents lose their home (routines and households both), overflow rehomes them, so nobody is ever homeless-locked. Cooldown 6 days between plans, at most 4 houses at once.
- **Memory and anger**: each displaced person remembers the house, the new building and the day. Anger starts at 0.35 at the notice, rises 0.6 at clearing (cap 1), decays about 3% a day; forgiveness at 0.12 or after about 30 days. Above 0.5 they refuse to work on that building (a crew of 0 for them; others still build). Above 0.3 they grumble in barks and talk; rumours run 12 days. One person files a Court petition. Moving into the new block cuts anger 0.25.
- **Softening** (notice card, keys 1 to 5): amends from your purse (8 dr each, at least 16), ask the Hearth to pay (smaller cut), find rooms with neighbours (free), a farewell supper (10 dr plus 4 per person, to the bakery), or buy 3 more days (25 dr to the Hearth). All money moves through `pay()`. REP gets `gift`/`festival_host` for kindness and `demolish_home` for the clearing.
- No day-number triggers anywhere: everything gates on population, beds, offerings and land value.

## Test results (3 Dec, seed 20261126)

- Forced run from day 40 (debug build): apartment "Halewick Buildings" noticed, Brassward House cleared, 5 displaced (anger 0.85), built, beds 18 to 54, the five moved in, anger fell to 0.11 and they forgave by day 63. Church, temple and cathedral followed on the shrine site; cathedral 9,229 pieces. 0 page errors.
- Natural 58-day sim: no plan yet (population under 36, houses sparse), as intended. Founding houses (finished day 1) and the player's own home are never cleared.
- `qa/check.js` on the player build: all checks passed.
- Visual review: 4 orbit runs (days 40 and 60). Fixes from it: stone (not lavender) plinths, no stray corner pillars, front steps up the plinth, faith tiers turn or step back to fit a crowded shrine, and the steepness test now matches how the game sets lot height (a cathedral had landed on a 12 m podium against the cliff).

## For core

- Merge order: runs after `demolish`, `overflow`, `balcony`, `bldtypes` (alphabetical name order already gives this).
- Perf: the cathedral is about 9k pieces; walls with small height bake as quads like other lots. Worth one look on Saturn.

## Update 2 (3 Dec, after v118)

Core asked for two things: review the apartment and the displacement arc on a town big enough to have one, and make the cathedral lighter.

**Weight.** A finished lot is already baked into one merged mesh (one draw call; glass goes to the shared pool), so the cost was the piece count while it is built (instanced pool, builder trips, bake time) and the vertex count. New in `redev.js`: `runs()` merges neighbouring bricks and roof tiles in a course (same size, colour, angle, end to end) into one piece of up to `RUN[kind]` bricks (cathedral 6, others 4). The bake splits each run back into its original bricks, so the finished building is the same shape, brick for brick (node check: expanded pieces match the unmerged blueprint). While it is still being built, a run shows as one long brick.
- Pieces: cathedral 9,224 to 4,543; apartment 4,940 to about 2,350 to 3,200 (depending on floors); church 3,060 to about 1,390; temple 3,068 to about 2,220.
- Baked vertices are unchanged (cathedral about 82k, about 4 houses). To cut them further the roof tiles would have to merge into slabs, and that visibly flattened the roof in the before-and-after frames, so it is not done.
- About 1,500 pieces is not reachable without bigger bricks (a visible look change). The remaining count is mostly 70 courses of tower wall broken up by openings, plus dome and spire tiles that each sit at their own angle.

**New reps in `redev.py`.**
- `function* RDX` is added before `function bake(`, and `bake` iterates `RDX(L.ps)`.
- `bksGen` sets `ps=RDX(ps)`.
- `__BAL` exports `drop`.

**Fixes from the end-to-end arc and the orbit review.**
- People were keyed by persona id (`pn.id`), which several people share, so one memory, payment and name served several people. They are now keyed by name. A v118 save is re-keyed on load (`rekey()`).
- Balconies: nearly every house has a level-1 deck, so no apartment could ever be planned. Now only houses with a deck above level 1 (the Hanging Streets) are protected. A lone deck comes down with its house (`__BAL.drop`, plus the UPW deck removed).
- Refusal: everyone displaced refused at once (anger sat exactly at the threshold). Now the angriest always refuse, and those under threshold plus 0.25 refuse about half the time (seeded per person). Never when the crew is under 2.
- Faith on a hilltop shrine: the cathedral could not fit (a 12 m podium against the cliff, or no site at all). The site search now turns and steps back, then tries rings out to 62 m for flatter ground. The steepness test now samples the same square `startLot` uses to set lot height (faith limit 5 m). The log says when the cathedral rises below the hill shrine instead of on it.
- Look: stone (not lavender) plinths; front steps up any plinth deeper than 0.25 m; no stray corner pillars; the cathedral's dome drum now sits on a brick crossing tower instead of floating over the roof slopes.
- Text: "One person lives there" and "Nobody lives there", "only 3 days to pack" and "a day", "One person still bitter".

**QA helpers** (`__RD`):
- `qaPlan(kind)`: from then on, founding and new houses may be cleared too.
- `qaFill(L)`: finishes any lot.
- `qaWhyNot(L)`: why a house cannot be cleared.
- `homeOf(a)`

**QA scripts**:
- `qa/redev-orbit.js` (`EXTRA=n` raises n extra houses first, `KINDS=`)
- `qa/redev-arc.js` (the end-to-end displacement arc)

Arc result (seed 20261126, 4 extra houses):
- 3 houses cleared for Lantern Court and 14 people displaced.
- Amends from the card (112 dr) calmed them before the clearing, and the clearing brought anger back to 0.5.
- Rumours, talk lines, the ledger line and the Court petition all appeared.
- The block gave 36 beds and the displaced moved in first.
- Everyone forgave by about day 57.
- 0 page errors.
