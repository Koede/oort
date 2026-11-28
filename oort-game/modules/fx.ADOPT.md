# fx.*: drawing for disasters, rubble and walls (adopt notes, 27 Nov 2026)

Thread "Draw disasters, rubble and walls". Three draw modules, one test. Nothing in `build.py` or `src/` was touched; the core thread adopts. Private build only (everything is procedural, no licensed models).

| File | Draws | Fed by |
|---|---|---|
| `fx.disasters.js` (`FXD`) | flames, smoke, flood water, rockfall debris, fire-break lanes | `DIS.ENV` hooks `fireStart fireBlaze fireOut flood bury clearLane` |
| `fx.rubble.js` (`FXRUB`) | soot, boarded windows, flood wet line, rubble pile on ruin, tents for displaced folk | `DIS.ENV` hooks `damage setOpen ruin displace`, and `UPG.look(L)` |
| `fx.walls.js` (`FXW`) | wall blocks with caps, gate posts at every opening and wall end | `E.drawWall(c)` from orders.js, plus `sync()` |

Test: `node modules/fx.test.js`, 40 checks, all pass, with a stub THREE (no WebGL). It covers slot allocation and caps, deterministic flicker, flood quads, debris free and reuse, lane dedupe, every view hook disasters.js calls having a drawer, rubble and wall states, wall take-down, and no `Math.random()` or `Date.now()`. `disasters.test.js` still passes (19). **Not browser-checked** (no WebGL here), so the look, colours and heights are untuned guesses.

## Inline
After `disasters.js` and `upgrades.js`, before the last `// ---------- seed the city ----------` marker. Each file ends with a guarded `module.exports` and sets `window.FXD / FXRUB / FXW`. Needs `THREE` r128 and the `scene` in the closure.

## Wiring (core thread)
```js
const gy=(x,z)=>/* the game's terrain height at x,z */;
const FXD_=FXD.make({THREE,scene,ground:gy,
  grid:()=>({W:GW,H:GH,cs:2,x0:X0,z0:Z0}),      // same cells as DIS.ENV.grid(); cell k = j*W+i, centre x0+(i+.5)*cs
  cfg:{datum:SEA_Y,wind:()=>({x:wx,z:wz})}});    // datum = world y of stage 0; wind optional
const FXRUB_=FXRUB.make({THREE,scene,ground:gy});
const FXW_=FXW.make({THREE,scene,GW,GH,NC:tread.length,solid,ground:gy,
  cellXY:c=>({x:cx(c),z:cz(c)})});               // the same cx/cz orders.js uses, NOT the default
Object.assign(DIS.ENV,FXD_.hooks,FXRUB_.hooks);  // after the other DIS.ENV hooks are set
// orders env: add  drawWall:c=>FXW_.drawWall(c)
```
- Frame: `FXD_.update(dt,t)` and `FXW_.update(dt)` (dt in seconds; it is clamped to 0.25 per call).
- Dawn: after `ORD.dawn(idle)` call `FXW_.sync()`. This also picks up `ORD.wallDown`, which has no draw hook of its own (it clears solid bit 8 only).
- Upgrades: when a building's tier or damage changes (and once per dawn for loaded saves), `FXRUB_.look(L,UPG.look(L))`.
- Save load: disasters.js replays `fireStart`, `fireBlaze`, `ruin`, `bury`, `flood` after load, so nothing extra is saved here. Walls come back from the `orders` section's solid bits via `sync()`.
- Night: fires should also feed `DIS.lights()` to the lantern pass. Flames and smoke use `MeshBasicMaterial`, so they stay bright at night.
- Debug: `window.__FX={D:FXD_,R:FXRUB_,W:FXW_}`, each has `stats()`.

## Cost (perfguard)
Draw calls: 3 instanced (flames, smoke, debris) + 1 flood mesh + 1 per fire lane + up to 3 instanced (wall body, cap, post) + 1 small group per damaged building. Caps (all in `cfg`): 64 flames, 192 smoke puffs, 1,536 debris blocks, 9,000 flood cells, 12,000 wall cells, 900 damaged buildings. Past a cap, extras are dropped and `stats()` shows it (`dropped` for walls). Flood geometry is rebuilt only when the wet set or stage changes. Walls rebuild at most every 0.25 s and only when dirty. Instance counts never change for flames, smoke and debris (idle slots are scaled to zero), so no buffer churn. Suggested perfguard hook: when `PG.d` is below 0.7, set `FXD_.cfg.smokeEvery=1.1` (half the smoke) and `FXD_.cfg.maxSmoke` stays; below 0.5 hide smoke with `smokeM.visible` via a `cfg.smoke=false` change if wanted (not wired).

## What it looks like (intended)
- Smouldering: small dull-red cone with slow grey smoke. Blaze: orange cone twice as tall with flicker (two sine layers, phase from the fire id) and a smoke plume that drifts with the wind.
- Flood: flat translucent blue quads at the stage height over the wet cells, no waves.
- Rockfall: three grey blocks per buried cell, same pile every time for a given cell, cleared when the Court's clear job finishes.
- Fire break: a bare brown strip along the cleared line.
- Scorched house: dark soot patch above the door; boarded (three planks) while shut. Flooded house (shut at full health): a dark band round the footprint. Ruin: a heap of seven blocks, no soot or boards. Displaced: up to three canvas cones beside the house.
- Wall: 2 m stone blocks about 1.2 m high with a lighter cap, height and tone varied per cell by hash. Any wall end (next to a gate, or the run's end) gets a 1.9 m post.

## Known gaps
- Roofs are not touched. `roofGone` from `UPG.look` is only counted in `FXRUB.stats()`; the exterior or dressing module must hide or break the roof.
- Rubble and boards are placed relative to the building's `rad` and `rot` (default 0), not its real door side or window anchors. If `L.anchors` is available, front-face placement should use it.
- Flood has no wave motion, shoreline fade or depth tint; walls have no corner posts and no gate leaves (a gate is the open gap).
- Wall orders have no preview mesh (`orders.js` only gives status text).
- `FXW` default `cellXY` is a plain grid and is only right for tests; pass the game's own.
- No `Math.random` anywhere, but the wind option is read every frame, so smoke drift follows live weather and is not seed-stable. Fire positions, flicker phase and rubble layout are.
