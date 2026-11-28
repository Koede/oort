# ADOPT: Temple of the Rising Water (modules/temple.js)

One module, original procedural geometry, no Three.js, no day numbers. Inline it in the game closure like hamlet.js (it declares `const TEMPLE`). Tested headless: 3 variants x 2 seeds, deterministic from `rnd`, all pieces finite, sorted by `ord`.

## Wiring (the core thread does these, I touched nothing)
1. **build.py**: inline `modules/temple.js` before the e2 wiring block.
2. **blueprint(L,kind)**: first line `if(kind==='temple')return TEMPLE.blueprint(L,{rnd,LIME,SLATE,BRASS,TIMBER,AMBER,INDIGO,CYAN,blk,mark})`. It sets `L.ps, nf, n, placed, nsc, crew(12), wt, shape, rad, sx, sz, b, ring, lad, nd, hgt, name` the same way the hall branch does, and uses the game `rnd`, so E4 `L.bseed` restores the same temple.
3. **startLot**: `KR.temple=TEMPLE.radius()`; before calling it set `FK='temple'` and `AFF.temple=TEMPLE.aff` (East Spur first, Bazaar Ring edge second). Siting rotates the plot so +z (door and steps) faces the path.
4. **bake**: add `||p.nobake` to `if(p.sc||p.strike)continue` (inner wall skins and column hubs are hidden; this keeps LOD0 near the 9,000 triangle budget). Thin ph2 column wedges carry `oc` (column centre) so the existing outer-face quad path works.
5. **Foundational roll** (new162b): per roll, call `TEMPLE.candidate({seersTower,pop,readingIncome,pathTier,waited})`. It returns null or `{id:'temple',need,variant,radius}`; `need` feeds the weighted pick. If it wins, call `startLot(false,'temple')` (or `OORT.first('foundational.start','temple'...)`). Hooks registered by `TEMPLE.install(OORT,{startLot,lots:()=>lots,isLoafday})`: filter `foundational.eligible`, handler `foundational.start`, dawn rite (emits `temple.rite` on Loafday if `isLoafday` is given). One per city: `candidate` returns null once started.
6. **Save (E4)**: add a section using `TEMPLE.saveState()/loadState()` (variant, started, rites, offerings). The variant is picked once from stream `temple.variant`, so it must be saved with the world seed state.
7. **Upgrades**: `TEMPLE.upgrade(L,2)` (bell cote, or oculus ring for the tholos) and `(L,3)` (water stair and gauge basin) return new pieces in the same format. Append and re-bake. `TEMPLE.waterLine(L,step)` gives the gauge line y for flow step 0 to 3.

## What it builds
Prostyle 50%, peripteral 30%, tholos 20% by world seed; capital (plain, leaf, waterleaf), fluted or smooth, 7 to 9 steps, lamps are seeded. Stage order (`st`, `ord`): foundation and stylobate, front steps, scaffold levels climbing with the work, cella and columns rising together course by course, sheerlegs for capitals above 4 m (struck after the capitals), entablature, pediment, roof (slate, or dome with 1.6 m oculus), interior (flagstones, basin under the oculus, altar, up to 40 benches), fixtures (bronze door, lamps, banners, offering bowl), final strike.
Piece counts (structural, excluding scaffold): prostyle about 6,600, peripteral about 8,500, tholos about 5,000 against the 7,600 target. Scaffold adds 350 to 600 timber pieces.

## Differences from 9.11 and open points
- Peripteral plot is 16 x 22 m (design said 22 x 14 but 6 front and 8 flank columns only work with a long flank); pad needs about 26 x 24 with steps. `TEMPLE.radius()` is 16 / 20 / 15 for prostyle / peripteral / tholos, including scaffold and steps.
- Lv2 and Lv3 are about 50 pieces each, not the 3,040 pieces (40% of base) in 9.11. Either raise the detail later or lower their cost in the economy.
- Benches: 40 only on the wide prostyle cella; narrower cellae seat fewer.
- Column course height is a tuning knob per variant (`ctx.colCourse`) to hit the piece count.
- Visual check was done on flat projections only, not in the live game. Please screenshot in the game after wiring.

## QA pass, 26 Nov 2026 (pipeline audit thread)

- The core roll now exists in `src/found.js`. Its state passes `waited` as a function (`id=>days`), but `candidate()` reads `s.waited` as a number, so the temple need is NaN. Fix in found.js or here.
- `variant()` reads `OORT.rng('temple.variant')`. Until `OORT.init` is given `worldSeed: WORLD_SEED`, every game rolls the same variant.

## Looks pass (26 Nov 2026, "Rethink ugly parts" thread)
- Footing, stylobate paving and cella floor use warm stone (FOOT, PAVE, FLAG) instead of the lavender SLATE, which read as a lilac band and a lilac floor. Roof tiles are a softer grey (0x6f6a76).
- On sloping ground (when the game's `hAt` is in scope) the footing is carried down to the ground as a battered rubble terrace, and the front stair carries on down as a lower flight with stone cheeks. Under node, with no `hAt`, nothing changes.
- `L.wt=0`: the temple has no dark core block. The old core was centred on the lot, so it filled the porch and showed black between the front columns.
- Column courses are 8 aligned faces (was 6 staggered), so the shafts read as stacked drums instead of fish scales.
- polish.js section 8 adds one warm PointLight inside each finished temple.
- Builders should check: the player and walkers can climb the lower flight on a sloped site.
