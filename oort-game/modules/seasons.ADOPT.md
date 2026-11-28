# Adopting the seasons module (for the "Build Quiet House and core features" thread)

Module: `oort-game/modules/seasons.js`. Design: Living World v1.7, sections 2 (seasonT), 8.10 (seasonal variants) and 13.2 (QA). Written 26 Nov 2026. Hold until you choose the milestone boundary.

## What it does

- **Calendar:** `seasonT` = (days into the year + day fraction) / 360, a 360-day year with 12 named months. Game day 1 is mid Greenledge (`SZ.YEAR0 = 134`), so the game opens in spring with full seasons. The month and snow are refreshed once per game hour.
- **Trees (packed build):** each of the 20 tree families swaps between its pack variants (summer, spring, spring blossom for the cherry, autumn, autumn snow, bare, winter snow, leaves snow). Each tree's swap date is shifted by a hashed ±5 days. Spring is the summer mesh with the green tint `#9fd37a`.
- **Tree LOD:** trees beyond 60 m draw as one instanced trunk-and-crown proxy (50 triangles, vertex-shaded; was a 6-sided cone). Trees within 60 m draw their real variant mesh. Felled trees (`t.cut`) are polled each tick, so `setTree` in base needs no change.
- **Rocks:** `OORT.seasons.addRock(x, y, z, ry, r, zone)` places a rock. Zone is `'warm'`, `'cold'` or `'dark'`. Each rock swaps to its snow cap when snow passes 0.3 and clears below 0.1, with a hashed threshold. Beyond 45 m, rocks draw as an icosahedron proxy coloured by zone and cap.
- **Snow:** one value, `OORT.seasons.u.snow` (0 to 1), interpolated from per-month keyframes. About 1,500 falling flakes follow the camera when snow is above 0.15. The ground and roof snow layer is the terrain shader's job (spec 5.5): it should read `OORT.seasons.u.snow`.
- **Shareable build (no pack):** trees tint toward the season and snow (the `TR` instance colours), rocks draw as the stone proxy with snow caps, and flakes fall. Nothing here loads a pack file.

## Requirements

- Engine E2 hooks (`OORT.on`, `OORT.emit`). Engine 0.2.0 or later.
- `pack.js` loaded in the same closure (`PK`, `PKT`, `pkGet`). The module only runs its pack path when `PK.ok` is set.
- Game globals: `trees`, `TR`, `scene`, `cam`, and `day` / `dayF` (or `OORT.clock`, which wins when present).
- `oort-assets/private-pack/index.json` (children of `nature.seasonal.trees` and `nature.seasonal.rocks`).

## Wiring

1. Inline `seasons.js` inside the game closure, after the pack block and before `// ---------- seed the city ----------`. It reads nothing at load time except `THREE` and `OORT`.
2. The module registers itself at the bottom of the file. **Do not copy these lines into `adopt/e2-wiring.js`:**
   - `OORT.on('hour', 'seasons', szHour, { order: 50 })`
   - `OORT.on('frame', 'seasons', szFrame)`
   - `OORT.seasons = { addRock, u }`
3. Packed mode takes over the pack's summer tree families. When the module switches on, it hides the `PKT.fam` parts, sets `PKT.on = 0` and sets `TR.visible = false`. Nothing else in `pack.js` needs to change.
4. The module waits up to 20 s for `PKT.on` after the seed. After that it runs in procedural mode.

## Open items and known gaps

1. **Evergreen families:** `SZ.EVERGREEN` is empty. The index has no species flag. The art thread should give the family numbers (cypress, cragoak) so they keep the summer set in autumn and bare months.
2. **Tint crossfade:** the spec's 3-day tint crossfade is not built. Swaps are instant at each tree's hashed date.
3. **Brightwater** is treated as spring, as the spec says.
4. **Not in this module:** mushrooms, winter props (drifts, snowmen, sleds, snowy pines), the seasonal fruit and crop stages, and the grass height curve. These are later 8.10 and 11A work.
5. **Snow keyframes** (`SZ.SNOW`) are tuning guesses. Stillwane 0.85 and Ashtide 0.3 are not from the spec table.
6. **Rock callers:** no code calls `addRock` yet. The cliff and quarry work (V8) should use it. The quarry boulders from `pkQuarry` are still managed by `pack.js`.
7. **Triangle budget:** not measured in the game. The estimate: the pack's summer families were about 294k triangles because every tree drew its full mesh. With the 60 m LOD the near set is roughly 50 to 80 full meshes. Check with `[pack] trees` in the console before and after.
8. **Tested off-browser:** a Node harness with stubbed `THREE` ran the calendar (all 12 months, both Dimwater splits), snow, family parsing against the real `index.json`, and variant resolution (160 of 160 resolve), plus a mock tick loop in packed and procedural modes, with no errors. Nothing was checked in a real browser. Do the seasons contact sheet (spec 13.2) before calling it done.

## Scale notes

- Trees are normalised to their own height and rocks to a 2-unit span, so the module does not rely on the index's assumed 0.3 scale.
- Seasonal assets are visible only through the buckets. Items with no variant in their family fall back along the chain in `VFB`, and then to any variant the family has.

## QA pass, 26 Nov 2026 (pipeline audit thread)

- Snow keyframes now follow the Living World 3.1 table: Stillwane 0.7, Rimefall 0.4, Ashtide 0.2 (were 0.85 and 0.3).
- `szWrite` never draws more instances than a bucket holds (more than `ROCK_CAP` rocks would have drawn past the buffer).
- Ran in the shareable build for 160 days on 3 seeds with no errors. The packed path (pack trees, LOD swap) was not run: the pack cannot load from a file page headless.
