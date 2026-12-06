# ADOPT note: upperwalk (Hanging Streets Batch 2, layered path grid), 3 Dec 2026

Files: `modules/upperwalk.js` (pure module `UPW`), `src/adopt/upperwalk.py` (glue and reps), tests `modules/upperwalk.test.js` (node, 11 checks) and `qa/upperwalk-reach.js` (in game, 22 checks), visual review `qa/upperwalk-orbit.js`.
Design: "The Hanging Streets: Oort's vertical city" (Claude Doc 4s6wjqp8idUB1isdcjTZwU), "Walking on two levels"; organic-city-layout.md 13.8.

## Adopting

Remove `upperwalk.py` from `src/adopt/HOLD.txt`, then `OORT_ADOPT=./adopt python3 build.py`, `node qa/check.js`, and `node qa/upperwalk-reach.js` on the built page. The file is named to sort after `pathing.py` and `people.py`: its anchors are the text those groups leave (pathq astar with the pathing group's cost terms, route with `PATHW.dual`, moveA after the pathing rewrite). It also passes the deck height through the gardeners' `route` wrapper.

Dormant until a deck exists. With no deck, `UW_N` is 0 and every inserted branch is one integer test; routes are byte-identical to before (checked by `UW1` and `UW3`).

## What it does

- Three layers: 0 the Floor (the existing 2 m grid, costs untouched), 1 the Overwalk (about +3.4 m), 2 the second tier (about +6.8 m). Upper layers are a sparse node graph sampled every 1.5 m along each deck's centre line, so two unlinked balconies never join even in one 2 m cell. Samples within 0.9 m (and 0.6 m in height) of a node on the same layer merge into it: that is how a bridge or gallery joins a balcony.
- Stairs, ladders, ramps and hoists are the only edges between layers. A connector's foot is a Floor cell (a portal) or a node on the layer below (`footLevel`).
- One A* over Floor cells and upper nodes (states 0..NC-1 and NC..NC+4095). `gS`, `cameF`, `stamp` are sized NC+4096. Same heap, same 7000 cap, same per-step budget. For a goal on a deck, the Floor heuristic aims at the six connector feet nearest the goal (without it the search floods the Floor under the deck).
- Mover classes (design table): walker 0.7 on stairs, 0.4 on ladders; porter or anyone carrying a load 0.6 on stairs, never ladders; carts and mounts (`a.cart`, `a.mounted`, `a.mount`, `a.uwFloor`) Floor only; builders everything at full speed. Planks cost 0.8 per metre, plus 2 for getting on any connector, so walkers do not flap between layers. Direct `astar()` callers (siting, wear seeding, quest trail) search the Floor only.
- Waypoints: Floor `[x,z]` as before; deck `[x,z,y,1,layer,0]`; connector `[x,z,y,speed,layer,kind]` (kind 1 stair, 2 ladder). moveA walks deck points in its exact (air) mode: no wander, no Floor wear, no side-step settle. Stairs use the walk pose with the height rising evenly; ladders use the climb pose. `a.lyr` is the walker's layer. A walker on a deck handed a plain Floor point by other code is re-routed down a connector instead of stepping off.
- `ground()` gets deck and stair surfaces, so the player walks up stairs and stands on decks. A deck edge holds (a 3.4 m drop is refused). Above the Floor, deck cells ignore the Floor's building colliders. The player does not wear Floor paths from a deck. E at a ladder foot or top climbs it ("Climb the ladder to the gallery"; E is the beat-tap key). Talk targets must be within 2.2 m in height once a deck exists, and Floor acts without a height are not offered from a deck.

## API for the other batches

- `UPW.balcony({id, x, z, nx, nz, y, level, house, w=2.4, d=1.2})` (Batch 1 socket: facade point at deck height, outward facade normal, owner house id).
- `UPW.deck({id, level, pts:[[x,z,y],...], hw, kind, owner})`, `UPW.link(idA, idB, {id, kind, hw})` (Batch 3 bridges and galleries).
- `UPW.connector({id, kind:'stair'|'ladder'|'ramp'|'hoist', pts: foot..top, level, footLevel})` (Batch 4).
- `UPW.close(id, on)` (decay rope), `UPW.remove(id)`, `UPW.clear()`, `UPW.stats()`. The graph rebuilds lazily on the next route or frame.
- `route(a, tx, tz, ty)`: pass a deck height `ty` to send someone to a point on the Overwalk.

## Batch 1 balconies (modules/balcony.js, `window.__BAL`)

Every finished balcony record (`state==='done'`) joins the graph as deck `bal:<id>` through `UPW.balcony` (the record already carries the socket: `x, z, nx, nz, y, w, d, level, house`). The list is checked every 30 frames or routes; a balcony that is gone leaves the graph. Until Batch 3 links them and Batch 4 adds connectors, each balcony is its own island: no portal, so no walker routes onto it. Gates (`r.gate`) are left to the link batch. Both groups feed `ground()` the same deck surface, which is harmless. The player's move check: the balcony group wraps the line, so this group anchors on the collider test only.

## Stub (test street)

`?uwstub` in the URL or `window.OORT_UWSTUB=1` (or `[ox,oz]` to fix the site) builds a test street on the nearest open level patch of Floor: three balconies merged into a gallery, a plank bridge to a balcony across the lane, a stair, two ladders, a ladder-only balcony and a second-tier deck, drawn as plain slatted planks on posts. Never on by default; the meshes are placeholders for Batches 1, 3 and 4.

## Measured (3 Dec, headless Chromium in this container; compare ratios, not ms)

`qa/dawn/contprobe.js`, NB=150, NA=600, DAYS=2, on the current source with and without this group:

| | without | with, dormant | with, stub street live |
|---|---|---|---|
| first game day, mean step | 56.0 ms | 35.2 ms | 40.3 ms |
| second game day, mean step | 5.6 ms | 3.7 ms | 5.6 ms |
| second day, steps over 16 ms | 63 | 24 | 50 |

The differences are run-to-run noise (the grown town differs between runs: 35, 32 and 46 lots); no regression. A* with a goal on a deck: the stub's 28 nodes all reach within the 7000 cap once the connector-foot heuristic is in.

Visual review: `qa/upperwalk-orbit.js` (21 frames, Floor ring at 9, 14 and 20 m, views from the gallery, the bridge and the second tier, two dusk frames). Kept frames in project files `oort-game/qa/shots/upperwalk-keep/`. Walkers stand on the stair treads and the gallery planks at the right height, none float or sink, the ladder-only balcony and the second tier are reached. Seen: five walkers sent together climb the stair nose to tail (no spacing on connectors and decks yet, see below).

## Not done here (later batches)

- No art for real balconies, bridges or connectors (Batches 1, 3, 4). No link scoring or growth (Batch 3).
- People on decks do not side-step each other (exact mode). Fine while decks are quiet; Batch 3 or 8 should add deck crowd spacing before galleries get busy.
- The player climbs a ladder with E; there is no hand-over-hand camera animation yet (Batch 4).
- Saves: `a.lyr` is not saved. An agent loaded on a deck snaps to the deck surface (it is in `ground()`) and the next route starts from the Floor if no node is within 3 m.

## Batch 7 (3 Dec): five levels

`cfg.lv` is `[0, 3.4, 6.8, 10.2, 13.6, 17]` and `cfg.maxL` 5. `deck()` and `connector()` clamp the level to 1..5 (was `level===2?2:1`); a connector's `footLevel` to 0..4. Nothing else changed: upper layers stay a sparse node graph, so five levels cost only their nodes (cap 4096) and edges. The ladder prompt names the floor ("Climb the ladder to the third gallery"). Tidewrack's roof decks (modules/uwpier.js) join as level-1 decks `twp:*`, rope bridges `twb:*`, ladders `twl:*`.
