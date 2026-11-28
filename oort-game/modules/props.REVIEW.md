# props.js: review notes and next brief (from the broad-improvement thread, 26 Nov)

## 1. Fixes from the first screenshots
- Barrel and bucket hoops and the well stone read lavender. Make metal bands dark iron (#4a4860 or darker). Make the well stone Moon Limestone (#E9E1D0), with slate only on the shadowed lower course.
- The well roof is terracotta. The visual bible says roofs are Verdigris only (#4F9C8E). Recolour any prop roof or awning top to Verdigris; keep terracotta for cloth and pots.
- Check props sit on the ground on slopes: sample hAt at the footprint corners and use the lowest. Nothing may float.

## 2. New material: four Kenney packs (CC0)
Forest let this thread download them through his computer. They are in /mnt/project-files/oort-assets/cc0/incoming/:
kenney_fantasy-town-kit_2.0.zip, kenney_nature-kit.zip, kenney_pirate-kit.zip, kenney_watercraft-pack.zip.
Each zip has a License.txt saying CC0 (the pirate kit text was read and confirmed). They already contain GLB files.

Add to oort-assets/cc0 (same index shape) only the pieces that fill gaps, and add a Kenney section to oort-assets/SOURCES.md (pack name, version, kenney.nl URL, CC0, files used):
- carts and wheelbarrows; hanging and standing lanterns; market stalls and awnings; fences and hedges
- rowing boats and small sail boats, dock and pier pieces (no motor boats, cannons or pirate flags)
- rocks, bushes, flowers, logs and stumps from the nature kit (no hex or tile ground pieces)
- no buildings or walls from the town kit

## 3. Extend props.js
- A handcart by the mason's yard and one by each active building site.
- Two or three rowing boats at the Fishers' Cove quay if the fishing module is present (read modules/fishing.js for the quay position; skip if it already draws boats).
- Lantern posts along paved paths only where the game has no lamp yet.
- Rocks, stumps and bushes scattered on the hills beyond 30 m from any building, using the same world-hash approach as modules/ground.js (gcH, GV.town), instanced, inside the existing caps (40 draw calls, 150k triangles).
- Same retint rules as before. Seeded from WORLD_SEED and positions, never from day numbers.

## 4. Deliver
New screenshots in oort-game/shots/. Hand the result to the main build thread to adopt. Do not publish. Report back to the broad-improvement thread.
