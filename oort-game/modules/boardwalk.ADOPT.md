# ADOPT: tiered boardwalks, coves and sea stacks ported from the top-down sim (`modules/boardwalk.js` + `src/adopt/zjboardwalk.py`)

6 Dec 2026. Forest: "Let's build it for real" after the minimap sim's boardwalk upgrades. Source of truth: the sim, `/mnt/project-files/oort-sim/src-2026-12-05/index.html` (`platformDawn`, `noTris`, `platFeatures`, `drawUnder`, `drawPav`) and `gen2.js` (coast). Builds on PR 199 (`hsgrow`, level-1 merge) and PR 196 (Tidewrack cliff layout).

Files: `modules/boardwalk.js` (pure rules, `modules/boardwalk.test.js` 79 node checks), `src/adopt/zjboardwalk.py` (glue, sorts after `zhsgrow.py`), `qa/bw-orbit.js` and `qa/bw-coves.js` (visual review). Nothing in `build.py`, `base.html` or another group's file. Needs balcony, tall, upperwalk, uwlinks and hsgrow in the build; with any missing it prints a line and changes nothing. `BOARDWALK_JS` overrides the module path.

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
| undercroft: lanterns, door mats from day 6, rooms from day 18, counted from the link's birth | none | `BWK.under`, `underPieces`. Rooms (level 1 only) fill the storey from ground to the deck underside, so the deck is their ceiling; no room where the gap is over 4.4 m. Upper tiers get lanterns only. One glow mesh per boardwalk |
| upper-tier buildings (Forest 6 Dec: not just towers bridged by walkways) | none | `BWK.uppers`, `perchPieces`, `aptPieces`: a house whose highest boardwalk this is may carry one or two cabins set off-centre so they overhang on corbels and turned off its axis (seeded, 60%, not on round towers or pavilion houses). On 4+ house boardwalks the longest spans between two houses that top out there carry a 2 to 4 storey block of flats over an arcade the walkway passes through (one per 6 houses, at most 3) |
| coast: seeded coves and sea stacks | straight baked cliff | `BWK.coves(seed)` picks three seeded coves in the clear zones (x 128..168, -168..-130, -118..-78); `BWK.recess` is a cosine bowl (half width 14..20 m, 9..14 m deep, eased in below y -2.5, full by y -8.5) subtracted from the real `ugCliff` vertex z at the first frame, normals recomputed, so the cliff face is genuinely cut back below the lip. One sea stack of strata cylinders sits at each cove mouth. Quay, Cove Stair, Murmur, Tidewrack lanes and the lip are not touched |

hsgrow's own level-1 merge is switched off (`__HSG.HSG.CFG.minDecks = 1e9`); this group does level 1 as well, with the same rule plus no-triangles. hsgrow's storeys, links and strolls stay.

## Honest notes
- Pavilions and pagodas are drawn as an open canopy ring (posts, three tiers) and a tiered teal roof topper on the house; the house wall at that storey is not hollowed out.
- Rooms, cabins and flats are visual only (no collider, no door use), like the sim's undercroft.
- Upper boardwalks hang posts down only where a lower boardwalk exists; otherwise they hang from the houses.
- The game town is sparse next to the sim (sim arrivals run 2x), so tiers above 1 need a big town. Numbers are the sim's, in `BWK.CFG`.
- Coves are real carved terrain (Forest's card, 6 Dec): an in-place vertex edit of `ugCliff`, runs once, no save impact, seeded by world seed only.
