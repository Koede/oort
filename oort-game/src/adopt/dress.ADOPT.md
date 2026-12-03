# dress.py: adoption note (issues #16, #33, #37; 3 Dec round)

Adopt file: `oort-game/src/adopt/dress.py` (build.py runs it before the final write, no other wiring). It sorts before `look-ground.py` and does not touch the lines that file patches.
Test: `node qa/check.js <built.html>` and `node qa/look-ground.test.js <built.html>` both pass. Visual: orbit burst at a building site (6 frames midday, 4 frames dusk), grain stack, yard tool kit, pebble presets. Images in `/mnt/project-files/oort-plan/dress-2026-12-03/`.

## Pebbles (#33)
- `gqPebbles` now walks cells nearest first (`GDO`), so the cap trims the far fade-out edge. Before, rows were walked top to bottom and a dense town stopped at the cap with one side of the ground bare.
- `GNQ.dm` scales density (default 0.6 = Sparse, Forest chose it 3 Dec), `GNQ.cap` is the cap (default 900). Presets for the taste card: sparse dm 0.6 cap 900, medium dm 1 cap 1200, dense dm 1.6 cap 2000.
- Palette: the lavender slates are gone. Earth and limestone only.

## Dressing (#37)
- Building site pile: the 12 limestone boxes and the indigo box in `L.pile` are hidden and replaced by an irregular ashlar heap with rubble chips, a draped tarp (weight stones at the corners), and a tool crate (shovel, pick, hammer standing, shovel and mallet on the ground, rope coil). CC0 crate, sack and bucket props stand beside them (props.js `prAdd`). All freed when the site completes.
- Grain stack: the six yellow boxes and the slate box become six sacks under a draped tarp that follows `GN.stack.m.scale.y` (grain level).
- Mason's yard and sawpit: one tool kit each, placed on open ground by `prOk` and `prClear`.
- Three instanced meshes (heap, tarp, kit, cap 24 each), one draw call each. Seeded from lot position only, no sim state, no saves.
- Debug: `__dress.DS`, `__dress.at()`. `__dress.DS.on=0` stops new placements.

## Limits
- Stills only: no motion check of the tarp following the grain level over days, only the start frame.
- The mason's yard pale benches and blocks are not these placeholders and were left alone.
- Run on a loop through `performance.now()`, not frame dt, so slow software rendering still places things.
