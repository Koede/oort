# ground.js C1: close-up ground detail (27 Nov 2026)

Nothing new to adopt: modules/ground.py already inlines ground.js, so a rebuild picks this up. Look only, original procedural, safe for the shareable build. Shots in oort-game/shots/ground/ (before and after).

## What was added (all in ground.js, object GNQ, functions gq*)
- Detail map (gqTerrain): a 256 px tileable texture (grain, pebble domes, grass streaks, per-pebble tint), seeded from WORLD_SEED, sampled in world space in the terrain shader within 60 m of the camera, flat ground only (slopes and cliffs untouched). It chains onto the terrain material's onBeforeCompile, so it works with or without polish.js, in either order.
- Pebbles on paths (gqPebbles): up to 900 instanced stones (360 low-spec), 20 m radius, rebuilt with the grass tufts. Trodden cells get a few, gravel many, cobble almost none, plus a margin of kicked-out stones beside worn cells. Skips buildings, river, solid cells.
- Soft plaza edges (gqPlaza): once, on the first tick, the plaza disc rim and the promenade's north edge get a ragged feathered rim painted into the ground texture, coloured from the ground around them. Dust spills out, grass creeps in.

## Cost
+1 draw call, +1 sampler (gqMap) in the terrain shader, about 3 texture reads per ground pixel near the camera. Not measured on a real GPU.

## Known limits
- The plaza rim is painted once; if a save-resume repaints the ground texture from scratch it will not come back until reload with a new game. Say if you want it hooked to the resume path.
- Pebbles drawn from the texture show a slight ring outline up close; fine at walking height.
- Name note: GQ is taken by base.html, so this module uses GNQ.
