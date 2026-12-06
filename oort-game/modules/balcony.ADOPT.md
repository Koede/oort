# ADOPT: balconies, the Hanging Streets batch 1 (`modules/balcony.js` + `src/adopt/balcony.py`)

3 Dec 2026, thread "Build balcony sockets for Hanging Streets". Design: "The Hanging Streets: Oort's vertical city" (Claude Doc), Forest took the recommended defaults (balcony links first, public once linked with a household gate option, two Overwalk levels, stairs and ladders first, free placement help for the player).

Files: `modules/balcony.js` (pure, no THREE, no globals but `BALC`), `src/adopt/balcony.py` (glue, one IIFE), `modules/balcony.test.js` (59 checks), `qa/balcony-orbit.js` (orbit burst and walk-through), small additions to `modules/enter.js` (stair door) and `modules/houseadd.js` (Balcony add-on). Nothing in `build.py`, `base.html` or other `src/` files.

## What it does
- **Sockets.** A finished hall with a real upper storey (`L.wt` gives 2+ storeys, or `L.storeys>=2`, or `L.realFloor`) can get ONE balcony on the back or a side face (never the front-door face, never into the turret corner). The cliff-side-only rule of the facade design is relaxed: any face that fits.
- **Growth (no day numbers).** At dawn each eligible lot gets a desire `base + tierK*tier/2 + crowdK*crowd + neighK*neighbour`: wealth tier (0..2, the same tier interiors2 uses), lane crowding (footpath wear in front of the face, `tread`), and a building across the lane. It is compared with a per-lot seeded threshold (world seed + lot key), so the same town grows the same balconies and another seed grows others. Crowding rises over time, so balconies appear where the lanes get busy. Gate: nothing until the town has 18 people (`CFG.minPop`, the first hour stays quiet). At most 2 balconies are built at once.
- **Clearance.** A deck never reaches into another building's collider, keeps 2.4 m head room over the lane, and two balconies never overlap.
- **Support rule.** Three stages, piece by piece: corbels (three stepped carved blocks, stone in the stone district, else dark timber) with an iron bracket each and the door cut into the upper storey; then joists, wall plate, edge beam and a lattice deck (planks parallel to the wall with 4.5 cm gaps); then posts, slatted rail on three sides, handrail, painted shutters (district palette, seeded) and a lantern. A light scaffold (two poles, ledger, plank) stands while it is built. Work only advances in work hours.
- **Money.** About 180 dr (60 + 70 + 50, paid at the start of each stage) through econ `pay()`: the richest worker of that lot if they can, else the Hearth when it holds 8 times the stage cost; to the sawpit till. If nobody can pay the stage waits (`hold`), nothing is minted.
- **Age tint.** Each balcony is 6 to 10 percent fresher than its house (seeded) and weathers toward the house's tone over `CFG.weatherDays` game days, so the city reads as accreted.
- **Door from the upstairs room.** A finished balcony sets `L.upDoor`. `enter.js` then builds the room with a doorway in the west wall and a timber stair rising beyond it. Walking into the balcony door from the deck puts you at the top of that stair inside; walking up the stair puts you back on the deck facing out. Furniture is kept off the stair apron (`ENTER.clearUp`). Lots without `upDoor` are unchanged (enter tests: 4,048 checks pass).
- **Standing on it.** `ground()` gets the finished decks (one call next to `__EN.ground`). While the player stands on a deck, the player's own move check uses the deck (inside walkable, outside is the rail or the wall); walkers keep plain `blocked()`.
- **Player's house.** `HOUSEADD` gains `balcony` (needs `upper_floor`, place `facade`, crew 2 builders + 1 porter for 3 days, 18 planks, 6 logs, 22 dr of iron and paint: total 180 dr). `effects().balcony` is true once built. Drawing it on the player's house is one call, `__BAL.B.request(homeLot,{pay})`, once a home lot exists.

## The data contract (for batches 2 to 8)
`__BAL.list` (also `BALC.make().list`, saved as section `balcony`, order 67) holds one record per balcony:

| field | meaning |
|---|---|
| `id` | stable id (`b` + hash of house key and face) |
| `house` | owner lot key (`ENTER.lotKey(L)`: `eid`, `id`, or `name|x,z`) |
| `level`, `h` | gallery level (1 now, 2 later) and its height above the ground-floor datum `L.y + 0.4`: 3.4 m, 6.8 m |
| `y` | world height of the deck top = `L.y + 0.4 + h + 0.1` (the upper storey's threshold) |
| `x`, `z` | the socket: world point on the outer wall face at the deck's middle |
| `nx`, `nz` | facade outward unit normal; `tx`, `tz` unit tangent along the facade |
| `w`, `d`, `u` | deck width along the facade, depth out from the wall (1.35), offset of the deck middle from the door along the tangent. Door at `(x,z) - (tx,tz)*u` (`BALC.door(r)`) |
| `face` | 1 back, 2 +x, 3 -x in the lot's own frame |
| `state`, `prog` | `corbels`, `deck`, `rail`, `done`; progress 0..1 in the current stage; `hold` 1 while a stage waits for coin |
| `paid` | dr paid so far |
| `gate`, `pub` | household gate (false) and public once linked (true): the access choice Forest took, for batch 3 links |
| `bornT`, `shift`, `look` | game time it was finished, age tint shift, shutter colour pick |

Batch 2 hook: when `UPW` (modules/upperwalk.js) is in the build, each finished deck is registered once with `UPW.balcony({id,x,z,nx,nz,y,level,house,w,d})`; a load removes and re-adds them.

Helpers: `BALC.deckPoly(r)` (4 world corners, wall side first), `BALC.onDeck(r,x,z,pad)`, `BALC.door(r)`, `BALC.frame(L,face).P(u,v,y)` (facade frame to world), `BALC.pieces(L,r,{age,scaffold})`. Link growth (batch 3) should read `x,z,nx,nz,y,w,d` and add its bridge between two decks at the same `level`; the path grid (batch 2) should treat each done deck as a node at `y` reachable from the house through `L.upDoor`.

## QA
- `node modules/balcony.test.js` (59 checks), `node modules/enter.test.js`, `node modules/houseadd.test.js`.
- `node qa/check.js <build>`: all pass (compile, smoke, frame loop, W key, three saves).
- `OORT_HTML=<build> node qa/balcony-orbit.js`: orbit frames from the Floor (two distances, five angles), deck frames, the three build stages, a walk deck -> room -> stair -> deck, dusk. Frames in `qa/shots/balc-*.png`; kept ones in `shots/balcony-2026-12-03/`.
- `__BAL.finishNow(n)` finishes n balconies at once for shots; `__BAL.view('near'|'far'|'deck', i, angle)` puts the camera on the Floor or on a deck.

## Tuning
All in `BALC.CFG`: level heights, depth, widths, cost and stage split, stage work days, max sites, desire weights, crowd scale, min population, tint shift range, weathering days.

## Batch 7 (3 Dec): five levels, houses, shops and towers

Thread "Grow Hanging Streets to five floors". Forest, 3 Dec: houses AND shops get balconies, and the network grows to a third, fourth and fifth floor; floors 3 to 5 hang on taller buildings ("houses grow taller first": the taller houses thread, `modules/tall.js`), not on timber stacks.

- **Levels.** `CFG.level` is `[0, 3.4, 6.8, 10.2, 13.6, 17]`, `CFG.maxLevel` 5. Every record has `level` 1..5 and `host`.
- **Hosts.** `BALC.host(L, lv)`: a hall with f storeys carries a `door` deck on levels 1..f-1 (off the storey above) and a `loft` deck on level f, on a gable end (faces 2 and 3, local +x and -x) with a 1.8 m loft door, shorter shutters and the lantern on a rail post. So a one-storey house or shop (Scriptorium) gets a loft balcony on level 1. A round tower or the Great Tower carries `door` decks on levels 1..f-1 on five faces round the back (faces 12..16, angle (face-10)*45 deg from the door), never the level where it already has a stone ring gallery. The storey count comes from `L.storeys`, else `L.wt`, so taller houses carry more levels on their own. `BALC.levels(L)` lists them.
- **Growth.** One deck per lot per level (and never two on one face and level). A level-L deck (L >= 2) needs `CFG.levelPop[L]` people (18, 34, 55, 80, 110), `CFG.denseN` (3) finished level L-1 decks within `CFG.denseR` (24 m), and, when the links group is in the build, a finished level L-1 link within 24 m (`__BAL.dense`). Lower levels are started first. Still seeded per lot and level, still `CFG.maxSites` 2 at once, no day numbers.
- **Taller houses.** `jettyOf(L, lv)` pushes a deck out by `L.jetty` per storey (the tall thread sets 0 today). On `OORT.sub('tall.grown', L)` the glue calls `S.resocket(L)`: decks move with the new jetty, a loft deck becomes a door deck onto the new storey, and they are redrawn and re-registered in the path grid.
- **Ids.** Level 1 ids are unchanged (`'b'+hash(key|face)`), so old saves load as they were; higher levels add `|L<n>`. Saves without `level` or `host` load as level 1, `door`. `L.upDoor` (enter.js stair door) is set by the level-1 deck only.
- **QA.** `__BAL.finishNow(n, lv)` (lv 0 = any level, lowest first).

### Towers and the ring gallery (batch 7)

`BALC.ringAt(L)` gives the floor a tower's ring gallery sits on. While a tower is still being built it reads `L.ps` and caches the answer in `L._ringLv`; once the game frees `L.ps` on a finished lot it uses that cache, and with no cache it assumes a ring at the top floor (f-1), so no deck is ever put where a ring might be. The dawn hook caches `_ringLv` for unfinished towers.
