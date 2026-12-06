# ADOPT: tiered boardwalks, coves and sea stacks ported from the top-down sim (`modules/boardwalk.js` + `src/adopt/zjboardwalk.py`)

6 Dec 2026. Forest: "Let's build it for real" after the minimap sim's boardwalk upgrades. Source of truth: the sim, `/mnt/project-files/oort-sim/src-2026-12-05/index.html` (`platformDawn`, `noTris`, `platFeatures`, `drawUnder`, `drawPav`) and `gen2.js` (coast). Builds on PR 199 (`hsgrow`, level-1 merge) and PR 196 (Tidewrack cliff layout).

Files: `modules/boardwalk.js` (pure rules, `modules/boardwalk.test.js` 52 node checks), `src/adopt/zjboardwalk.py` (glue, sorts after `zhsgrow.py`), `qa/bw-orbit.js` (visual review). Nothing in `build.py`, `base.html` or another group's file. Needs balcony, tall, upperwalk, uwlinks and hsgrow in the build; with any missing it prints a line and changes nothing. `BOARDWALK_JS` overrides the module path.

## Adopting
`BOARDWALK_JS=<repo>/oort-game/modules/boardwalk.js OORT_ADOPT=./adopt python3 build.py`, then `node qa/check.js <built html>`. All wiring is lazy at dawn (orders 72 and 74, after hsgrow's 73 tune and merge) and on `save.resumed`. No save section: everything is recomputed from finished balconies and links.

## What changed, against the sim

| sim rule | game before (PR 199) | now |
|---|---|---|
| boardwalks merge on every level 1..5 (4+ houses, spans of 12 m or less, decks with 2+ spans, leaves pruned) | level 1 only | `BWK.tiers`: levels 1..5 |
| level k only over houses that are core (3+ spans) of a boardwalk at level k-1: tiers stack and narrow (Forest's TAPER pick, 5 Dec) | none | `BWK.tiers` `allow` filter; a house that has merged at its level stays |
| core houses grow above their boardwalk, edge houses stop one storey above it | density target only | `TALL.desire` wrapped: core may reach `pmax+2` storeys (fake neighbours lift the density target; pop, stone and stand-time gates still apply), edge capped at `pmax+1` |
| no tiny closed triangles: the longest span of a triangle under 260 m2 is dropped | none | `BWK.noTris` before pruning |
| features on boardwalks of 6+ houses: stalls, performers, tarot tents, ring beds, fountains (from 8 houses), on long spans (gap 5 m+), 8 m apart, up to 10 | none | `BWK.features`, drawn on a 3.8 m square bay with its own cross of walk decks in UPW |
| a house ringed on all eight sides by one boardwalk opens that storey into a pavilion, a pagoda when it is the top storey from level 2 | none | `BWK.ringed` (8 rays, 44 m, 1.2 m hit), `pavilionPieces` |
| undercroft: lanterns, door mats from day 6, lean-to rooms from day 18, counted from the link's birth | none | `BWK.under`, `underPieces`, one glow mesh per boardwalk (lanterns are `MeshBasicMaterial`) |
| coast: seeded coves, points and sea stacks | straight baked cliff | `BWK.coast`: 7 stacks and 2 curved headland points of rock meshes in the sea off Tidewrack, keep-clear |x| < 34 (Quay, pier, Cove Stair). The baked terrain is not touched |

hsgrow's own level-1 merge is switched off (`__HSG.HSG.CFG.minDecks = 1e9`); this group does level 1 as well, with the same rule plus no-triangles. hsgrow's storeys, links and strolls stay.

## Honest notes
- Pavilions and pagodas are drawn as an open canopy ring (posts, three tiers) and a tiered teal roof topper on the house; the house wall at that storey is not hollowed out.
- Lean-to rooms are visual only (no collider, no door use), like the sim's undercroft. Under level 2+ boardwalks they stand on the boardwalk below.
- Upper boardwalks hang posts down only where a lower boardwalk exists; otherwise they hang from the houses.
- The game town is sparse next to the sim (sim arrivals run 2x), so tiers above 1 need a big town. Numbers are the sim's, in `BWK.CFG`.
- Coves are rock meshes, not carved terrain (Forest's card, 6 Dec; see PR).
