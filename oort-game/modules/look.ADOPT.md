# look.js and ground.js: adoption note

From the broad-improvement thread, 26 Nov 2026. Plan: oort-game/IMPROVEMENT-PLAN.md. Before and after shots: oort-game/shots/improve-*-before-after.png.

## What they do
- look.js: soft storybook look (Forest's choice: paint bands and glow, no ink lines, sky untouched). Patches THREE.ShaderChunk.lights_lambert_vertex once at load, so every MeshLambertMaterial is shaded in three soft bands with indigo shadow. Then wraps R.render with a half-resolution bloom (weighted to coloured light: lamps, windows, water), grade and vignette.
- ground.js: grass tufts, wildflower drifts and pebbles within 36 m of the player, placed by a world hash from WORLD_SEED. Clears itself on worn, paved, solid, rocky, river and field cells. Three draw calls.

Both are look only: no sim state, no saves, no colliders. Both are original and procedural, so they are safe for the shareable build.

## Adopt (two lines in build.py, before the final write)
```
exec(open('/mnt/project-files/oort-game/modules/look.py',encoding='utf8').read())
exec(open('/mnt/project-files/oort-game/modules/ground.py',encoding='utf8').read())
```
Each .py adds the module text before `OORT.init(...)`, an init call after it, and one tick call after `OORT.frame(dt);qlFps(dt);`. If another patch has changed those anchors, the rep() assert will say so.

## Things to know
- Name clash avoided: base.html already has `GC` (cylinder geometry), so ground.js uses `GV`. look.js uses `LK` and `lk*`.
- look.js must be inlined before the first frame renders, because the chunk patch only affects programs compiled after it. The .py placement does this.
- Settings: `lkSet(tier, strength)`; tier 0 is direct render (bands stay), 1 one blur round, 2 two. QO.low starts at tier 0. Auto steps down after 2.5 s above 36 ms and never back up. Worth a row in the O settings panel.
- R.render is wrapped. Calls with another scene or with a render target set pass straight through.
- With MSAA the scene target is a WebGLMultisampleRenderTarget (WebGL2); on WebGL1 the post pass loses antialiasing.
- polish.js section 0 (highlight clipping) and this module both touch brightness. look.js lowers the top band to 0.74 of full sun, so check whites with both adopted; one of the two scalings may need to go.
- MeshStandardMaterial (pool B and three others) is not banded. Seen at night: loose bricks on a building site stay bright white-cyan (it is the same before this module); worth a look in base.

## Tested
Headless Chromium (software GL), seed 20261126, private pack loaded: no page errors, day, dusk and night screenshots. Not measured: real GPU frame time. Triangles added by ground.js: up to 144k at the default radius (8,000 tufts of 18 triangles), 54k in low-spec.

## Not done yet
- Ground retint toward Path Dust near the town, hooked to Forest's answer on how lush the ground should be.
- Banding for MeshStandardMaterial.

## Added 26 Nov, 19:30: hud.js, and a ground.js update
- hud.js: Forest chose "almost nothing" on screen. The chronicle panel collapses to one thin bar (day and hour, people, buildings, purse, river flow chip, plus one amber line only when the game is waiting on something). H, or a click on the bar, shows the full panel and key list. The key list fades 40 s after the game starts. No element is removed, so everything that writes to #stat, #omen, #store, #purse and #log still works.
- Adopt: `exec(open('/mnt/project-files/oort-game/modules/hud.py',encoding='utf8').read())` before the final write. It uses the worldSeed anchor. It also adds "H chronicle" to the key list.
- ground.js now follows Forest's "dusty town, meadow beyond": grass is short and sparse within about 26 m of a building or work yard, no flowers there, and each lot gets a soft Path Dust apron painted once into the ground texture (it sets L.gvDust on the lot object, not saved, repainted on resume). No adoption change.
- Shot: oort-game/shots/improve-town-bar-and-dust.png.

## Added 26 Nov, 19:35: feel.js
- Footstep dust on worn paths and trodden earth (not on grass), a 4.5 degree wider view while sprinting (off with QO.rm), and when a lot's done flag turns true a brass toast naming the building plus amber motes rising from it. With hud.js hiding the log, the toast is how the player learns a building is finished. `fxToast(title, sub)` is free for other modules to use (queue, one at a time, 4.6 s each).
- Adopt: `exec(open('/mnt/project-files/oort-game/modules/feel.py',encoding='utf8').read())` before the final write. One shared pool of 14 sprites; no sim state.
- Tested headless with look, ground and hud: no page errors; toast, motes and the bar's amber waiting line seen in oort-game/shots/improve-toast-dusk.png.
