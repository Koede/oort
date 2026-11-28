# water.js: adopt notes (pond and river beds thread, 26 Nov 2026)

What it does
- Carves the surface Murmur and a new Town Hall pond into the height grid (hV) before the terrain mesh is built, so they are real dips in the ground. A 1 m bed mesh shares the terrain material, so the banks blend with the ground; silt, wet sand and dry sand are painted into the terrain canvas.
- One separate water surface (1 m grid, one ShaderMaterial, fog aware) over the river and pond. Colour follows the flow step (visual bible section 6), depth bands, flow-mapped streaks, foam on shallows and rapids. Levels ease with the omen and never top their banks. The water always runs downhill: in WT.mode 'bend' (default, pending Forest's card) both reaches drain into the deep Bend pool at (88.5, -138), with a dark sink painted under it; 'climb' restores the old toward-the-pond flow.
- Retires the old flat ribbon and the black Swallow disc at (22,-24). river.js stays as is (RIV, FORDS and the solid cells are untouched; WT.riv and WT.fords are copies and must be kept in step).
- Pond at (25,-24.5), 13 x 10 m, just outside the Great Garden's east gate. Pond cells are solid (not walkable, never built on).
- Pond upgrades: OORT_WATER.set(key, 0|1) with keys rim, lilies, koi, bridge, lanterns, fountain, garden. The Town Hall code owns buying and saving them.
- Underwater: when the camera goes below the river, pond or sea (y -12, cove side), a tint overlay with moving light and bubbles fades in and the fog closes in (render wrapper, no extra draw calls). No sound change yet: the game's sounds go straight to the speakers, so a muffle needs one shared output node first.
- Cost: bed 8.9k tris, water 3.4k tris, about 11 draw calls with every upgrade on (bed, water, rocks, reeds, dressed stone, pads, flowers, blooms, koi, bridge 2, lanterns 2 each, fountain 2).

Adopt (main build thread only)
1. In src/build.py, just before `open('kingdom-of-oort.html','w').write(s)`, add:
   `exec(open('/mnt/project-files/oort-game/modules/water.py',encoding='utf8').read())  # carved river beds, Town Hall pond, underwater view`
2. Optional, to walk over the footbridge: in ground(), after the HF line, add `if(typeof wtFloor==='function'){const b=wtFloor(x,z);if(b!=null)t(b)}` (same shape as the HF hook townhall.py adds) and clear solid on the two cells under the deck.

Town Hall thread (hallup.py)
- Add the pond upgrades to HUP (Selvari's menu) once Forest picks the ladder, and in huApply call `window.OORT_WATER&&OORT_WATER.set(k,HU.u[k]?1:0)` for each pond key plus `OORT_WATER.set('garden',HU.u.garden?1:0)`.
- In oort-house.js, drop the Great Garden's little round pond at local (3.4,-10.2): the big pond outside the east gate replaces it, and the 'garden' key lays a gravel walk from that gate to the shore.

Tested: headless build from a copy of src/ with this exec line; no page errors; screenshots in oort-game/shots/water/.

Note: the main build thread anchors a rep on "window.OORT_WATER={set:wtSet," (adds bridgeAt), and src/wire-shanty.js wtClearBridge clears solid under the deck. Tell that thread before renaming either.
