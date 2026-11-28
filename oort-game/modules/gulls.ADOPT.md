# gulls.js: adoption note (seagulls, redone 27 Nov 2026)

Module: `oort-game/modules/gulls.js`, global style like `fishing.js` (names `GLS` and `gu*`), inlined in the game closure.
Replaces the black sky flock in `pack.js` (`pkBirds` / `pkSky`, two 5-bird flocks wheeling inland over the town at 38 to 48 m).
Covers: Living World 6A (gulls only) with Forest's note: "redo seagulls".
Tests: `node oort-game/modules/gulls.test.js` (22 checks, no THREE needed). Every number marked TUNE is a guess.

## What it does

- **Model:** the private `sky.birds` template (birds.glb, five birds on one skin). Each gull is one bird with its own
  skeleton clone and its own flap clock, so 12 gulls never flap in step. Body is a pale grey-white, beak yellow.
  Wing tips are not dark yet (the model has two flat materials only; a tip mask is a later step).
- **Flight:** glide round a haunt circle (the cove and the pier), bank into the turn, bob gently, flap in short bursts.
  Altitude 12 to 34 m over the ground. Heading follows the path.
- **Perching:** a gull picks a free perch near its circle, lands in a descending run (under about 5 m/s down, 8 m/s across),
  sits 20 to 90 s with the wings folded, then takes off and rejoins its circle. One gull per perch (claims by perch id).
- **Count:** `glsCount` by hour (none at night, dawn 0.3, midday 0.4, dusk 0.8), month (`GLS.SEASON`, 12 values) and weather
  (`GLS.WX`, from 6A.5). Cap 12 (4 when `low`). Gulls fade in and out (no pop), and a gull that must go flies off.
- **Seeded:** every gull takes its circle, radius, speed, altitude, flap rate and tint from `hash(GLS.seed, id)`.
- **Scare and hush:** `GLS.scare(x, z, radius, strength)` sends gulls near a point up 25 m for 8 to 12 s, and perched gulls
  leave at once. `GLS.hush(sec)` stops new landings (for the leviathan telegraph in 7A).

## Draw cost

Two draw calls per visible gull (body and beak materials), so 24 at 12 gulls, 8 at low. The spec reserves 12 creature draw
calls; if the budget check fails, lower `GLS.MAX` to 6 (12 draw calls) and say so in the perf notes.

## 1. Build inline

Add `open('modules/gulls.js').read()` to the `talk` rep in `build.py`, next to `fishing.js`. The file uses only `GLS` and `gu*`
names, and reads `THREE` and the scene only inside `GLS.init`.

## 2. Replace the black flock (pack.js)

- In `pkBirds()`, do not add the flock to the scene. Build the gulls from the same template:
  ```js
  const w = await pkGet('sky.birds');
  if (w) GLS.init({THREE, scene, template: w, hAt, low: QO.low, seed: WORLD_SEED});
  ```
  `GLS.init` clones the template, so the flock group itself can be dropped.
- Remove `pkSky(dt)` from the frame loop and the `sky.birds` entries from `PKL.anim`.

## 3. Feed the game state (one line each, in the frame or hour loop)

```js
GLS.frame(realDt);                                   // real seconds, not sim-scaled (like FI.frame)
GLS.setContext({hour: clockHour, month: monthIdx, wx: weatherKey, wind: windLevel}); // on each hour
GLS.setPerches(() => PIER_POSTS.concat(FI.boats.map(b => ({id: b.id, x: b.x, z: b.z, h: 1.4}))));
GLS.setLow(QO.low);
```

- `weatherKey` is one of `clear, haze, mist, overcast, rain, downpour, torrent` (lower case).
- `PIER_POSTS` must be the real pier post positions from `pier.js` stage 0 (ids and x, z). The module's default is a guess.
  Use `h` for the height above the water and set `y` only if a post or deck is not at sea level.

## 4. Events

- `leviathan.breach` telegraph (3 s before): `GLS.hush(3)`. Impact: `GLS.scare(breachX, breachZ, 600, 1)`.
- `sky.gulls.hush` from `fishing.js` maps to `GLS.hush` if that event is used.
- Player sprint within 8 m of a flock: `GLS.scare(PL.x, PL.z, 8, 0.6)` (6A.6, rule for the sparrows; gulls can use it too).
- Storm tell (6A.5, gulls drift inland before a Swift turn) is **not** in this pass.

## 5. Settled (27 Nov, tuning closed)

1. Gull size: wingspan 1.2 m (`GLS.WING_M`), measured from the clip at its widest.
2. Glide pose: `GLS.GLIDE_T = 0.5`. Bone span peaks at half the clip (1.22 m) and is smallest near 0.25 (1.02 m). Flapping gulls run the full clip.
3. Perches: the six stage 0 posts from fishing.js (x ±1.2, z 24, 30, 34), tops at deck height -11. The sea is at -12 (`GLS.SEA_Y`), so gulls cruise above that. Boats: y -11.1. Built pier piles from `PIER.blocks()` can be added as perches the same way (id, x, z, y -11).
4. Month table: `GLS.SEASON` uses seasons.js order (0 Stillwane … 11 Ashtide): winter 0.45, peak Greenledge to Sunspill to Highsun (1.0), autumn tapering to 0.45 at Ashtide.
5. Inland drift: every fourth gull (`drift`) circles at 45 to 60 m and slides its centre toward the lead boat (`GLS.setBoats(() => boats)`, the first entry leads). Without boats it keeps its haunt. Market circling needs a market haunt from the wiring: `GLS.setHaunts` with a third entry.

## 6. Names

All globals are prefixed `GLS` / `gls*` (was `GU`, which clashed with the `GU` colour constants in grain.js and chars.js). `src/wire-gulls.js` still reads `GU.inited` and must be changed to `GLS.inited`.
