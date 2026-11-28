# comets.js: adoption note (make comets zoom across the sky)

Module: `oort-game/modules/comets.js` (global `COM`, also `module.exports` for node). Test: `node oort-game/modules/comets.test.js` (438 checks, all pass). Headless Chromium render checked: `head` bright white, Comet Blue tail, one draw object for the ribbon and one for the head.

## What was wrong
In `src/kingdom-of-oort.html` (around line 3847 to 3858) the comets were five fixed billboard planes placed once in `heaven`, a group that only turns at `T*.35` radians per game day. They never moved across the sky, so nothing ever "zoomed by".

## What it does now
- One comet at a time. It is a white-hot head (a glow quad that faces the viewer) with a Comet Blue ribbon tail that streams behind it and fades.
- It crosses a seeded arc of sky in `crossSec` real seconds (default 3.2 s, sweep 63 to 109 degrees). Direction (east or west), start azimuth and elevation, arc height and the first wait all come from the world seed.
- Only in the dark: the countdown runs while `night > 0.55` and is frozen by day. The first comet of a night comes after 30 to 90 s of dark, then one every 150 to 300 s of dark. No day number is read anywhere.
- Cheap: two draw calls, a 25-segment ribbon and one head quad, no allocation per frame, one 64 px canvas glow made once.
- Lives on a shell 1600 units from the camera, in world sky space, so the heaven spin does not bend its path. It stays inside the camera far plane (2600).

## Adopt (for the core thread, which owns `build.py` and `src/`)
1. Inline `modules/comets.js` next to the sky block, before its first use (after `const heaven=`; `WORLD_SEED` is defined earlier, at line 3739).
2. Replace the five static comets. Delete these two lines in `src/kingdom-of-oort.html`:
   - `const cometM=new THREE.MeshBasicMaterial({map:...})` (line 3857)
   - `for(let i=0;i<5;i++){const m=new THREE.Mesh(PLG,cometM)...heaven.add(m)}` (line 3858)
   Also remove `cometM.opacity=.15+night*.85;` from the frame (line 5730). The new module handles its own visibility.
3. Add after the sky lines:
   ```js
   const COMETS=COM.make(THREE,{seed:WORLD_SEED,scene});   // seeded, one at a time, dark only
   ```
4. In `frame(now)`, next to the sky update (after `sky.position.copy(cam.position)`):
   ```js
   COMETS.update(dt,{night,cam:cam.position});
   ```
   `dt` is the real frame time (already clamped to 0.05 in `frame`). If the game clock should drive it instead, pass `dt*SPD[spI]`. Real time is the default because the comet should read as a streak, not a slow drift.
5. Optional, for taste: `COM.make(THREE,{seed,scene,knobs:{crossSec:2.6,gapMin:240,gapMax:420}})` overrides the defaults without touching the file. Knobs are listed in `COM.DEF`.
6. Nothing to save: the schedule resets each session, which is fine for a sky event. If Forest wants a comet tied to an omen (the Omen Library lists `comet`), the core thread can call `COMETS.update` only when the omen is up, or pass a `knobs` override. Not done here.

## Knobs (`COM.DEF`)
- `crossSec` 3.2: speed. Lower is faster.
- `gapMin` 150, `gapMax` 300: frequency, in real seconds of darkness.
- `firstMin` 30, `firstMax` 90: first wait after dark.
- `sweepMin` 1.1, `sweepMax` 1.9: how far it travels.
- `aim` 0, `aimSpread` 1.0: world azimuth it favours. Set `aim` to the player's gaze if comets should appear in view more often (the camera yaw mapping is not wired here; the core thread can pass it).
- `headSize` 40, `tailU` 0.42, `tailWidth` 12: look.
- `R` 1600: shell distance, must stay under the camera far plane.

## Not done
- Not checked inside the full game (the render was a harness with the same camera and fov, not the real build). First look: a night in the game with the player facing east or west.
- Speed and frequency are guesses; they need Forest's taste (decision card in this thread).
- Fog and sky-colour interaction: the head and tail are additive with fog off, the same as the old billboards.
