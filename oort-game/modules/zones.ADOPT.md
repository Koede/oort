# ADOPT: zones, plots and the map picker (`modules/zones.js`)

27 Nov 2026. Forest's choices: the player marks zones and plots, and builders choose where to build inside them, with soft neighbour preferences (bakers by the mill, bad neighbours lower mood), no hard rules; growth stakes placed from a map picker, not fixed 40 m compass offsets; build orders cancellable free before materials are used; the skyline rewards variety by district. Organic footpath growth is untouched. Seeded; saves migrate.

Tests: `node modules/zones.test.js` and `node modules/zpick.test.js` (all checks pass). No edits to `src/` or `build.py` were made.

## What it provides (pure, no DOM, no Three.js)
- **Zones**: `makeZone(id, kind, x0, z0, x1, z1)` for rectangles, or `makeZonePoly(id, kind, [[x,z],...])` for polygons (3 or more corners, point-in-polygon test). Kinds `any, housing, trade, craft, civic, farm`.
- **Plots**: `layoutPlots(zone, worldSeed, want, {rad, gap, ground})`. Deterministic from the seed and the zone id. Keeps 2*rad+gap apart. `ground(x,z)` is the core's buildable check.
- **Soft pulls**: `pairPull(a, b, d)` and `neighbourScore(kind, x, z, built)`. Table `PREF` (baker and mill, mason and quarry, tannery against houses, and so on). Symmetric. Beyond 60 m nothing counts.
- **Site choice**: `chooseSite(kind, plots, built, seed, {counts, district, stakeBonus, loose})`. Zone fit scores +1, a mismatch is skipped unless `loose`. Ties break on the seed.
- **Skyline line**: `skylineLine(counts)` returns a stat-tile string, e.g. "Mix 97%: stone 4, whitewash 3, timber 2".
- **Variety**: `varietyScore(counts)` (0 to 1, normalised entropy over stone, whitewash, timber) and `varietyBonus(counts, district)` (at most +-0.3, favours the least-represented district).
- **Orders**: `newOrder`, `useMaterials(order, units, mat)` (mat `bricks`, `planks` or `other`), `cancelOrder(order, plots)`. Cancel is free while nothing is used. After materials are used it refunds at demolish rates (70% bricks, 90% planks, other 0) and frees the plot; the result has `refund` and `refunded`.
- **Map picker**: `worldToPx` / `pxToWorld` (north at the top, scale in px per metre), `snap(x,z,g)` (2 m grid), `checkStake(x,z,env)` returning `ok` or `edge | built | steep`, and `drawPicker(ctx, view, W, H, items)` for any 2D-like context.
- **Save**: `save(state)` returns section `{v:1, zones, plots, orders, stake}`. `migrate(sec)` accepts a missing section (empty), v1, or the old steer section `{s:{x,z}}` (becomes the stake). It never throws.

- **Map picker** (`modules/zpick.js`, `ZPICK`): `step(state, event, env)` is pure. Events: click (corner or stake, snapped to 2 m), drag (pan), wheel (zoom), keys. Actions out: `{type:'zone', zone:{id,kind,pts}}`, `{type:'stake',x,z}`, `{type:'stakePull'}`, `{type:'close'}`, all for the game to apply. Keys: arrows pan 10 m, + and - zoom, Z zone or stake mode, K cycles kind, Backspace removes a corner, Enter closes a zone (3+ corners), Delete pulls the stake, Escape drops the draft then closes.
- **Panel DOM**: `ZPICK.mount(doc, host, onAction, envFns)` builds a modal dialog with a canvas and a polite status line, and wires mouse, wheel and key events. `envFns` gives `inLand`, `solid`, `slope`, and optionally `steepMax`, `zones()` and `start` (view centre and scale). Needs a real document; tested with a fake one.

## Wiring (core thread)
1. **build.py**: inline `modules/zones.js` in the game closure before `steer.js` (it is a `const ZONES`; under node it exports).
2. **Save**: register section `zones` with `ZONES.save` and load with `ZONES.migrate`. Its stake replaces steer's `stake` section once the picker is live. Until then keep steer's section, since `migrate` reads it.
3. **Site choice**: `findSite` in grow.js is still the organic path search. Keep it. Call `ZONES.chooseSite` only for kinds the player has zoned, and fall back to `findSite` when no open plot fits. This keeps footpath-driven growth as it is.
4. **Picker**: inline `zpick.js` after `zones.js`. Open it with a key (suggest M) or from the Steering page. Its `onAction` does: zone -> `ZONES.makeZonePoly(a.zone.id, a.zone.kind, a.zone.pts)` and store it in state; stake -> `skPlace(a.x, a.z)`; stakePull -> `skPull()`. Pass `solid`, `slope` and `inLand` from the core's grid. Replace the Steering page's compass offsets with the picker.
5. **Orders**: each build order gets `ZONES.newOrder`; call `useMaterials` where stock is taken out, and `cancelOrder` from the order menu.
6. **Variety**: pass the finished-building district counts into `chooseSite` via `opts.counts` and `opts.district`, and show `skylineLine(counts)` on a stat tile. The building colours in the skyline are not changed by this module.

## Not done
- No browser run of the panel. The picker is tested with a fake DOM only, so how it looks and feels on a real screen is unchecked.
- The picker draws zones but takes no plot preview (`plots: []`); the core can pass `plots` through `zones()` if wanted.
- Cancel after materials refunds at demolish rates. Forest replied "do that" on 27 Nov, read as the recommended option (demolish rates). The 'other' stock rate of 0 is a guess (TG).
- Zone rectangles and polygons are both stored as bounding boxes plus optional `poly`; a zone cannot be edited after it is closed (delete and redraw).
- Phone layout of the panel not checked.
