# skygrade.py: adoption note (issue #38, task 3 of NEEDS-OPUS-FABLE-2026-12-03)

Adopt file: `oort-game/src/adopt/skygrade.py`. build.py runs it after `look-ground.py` (sorted order), no other wiring. It replaces the call to `lgSkyAt` from look-ground; the `LGSKY` table stays in that file but is no longer read.

## What it changes
- **Three-band sky.** The dome now blends horizon, middle and zenith (was horizon and zenith only). The middle band carries the painted colours, so a golden hour has a gold rim, an orange belly and a dusty violet top, as in the Figma paintings.
- **Hour table** `SKGT` `[hour, zenith, middle, horizon, sun key]`. Painted rows, sampled from the board colours: 18:12 Cliff promenade (`#5a5992 / #df966d / #fecb5e`, sun `#fee27e`), 18:55 Scale of the cliff (`#1c3870 / #5d517f / #e7997a`), 19:30 Cliffside kingdom (`#15235c / #947296 / #9675a5`). None of the paintings is dawn or noon, so dawn (06:30 gold-rose), morning, noon and afternoon come from Comet Blue and the visual bible; night is a lifted Night Indigo (the Plaza painting's `#30418f` is brighter than anything the game could carry, so night is darker than the painting on purpose).
- **Fog colour** equals the horizon colour (sky and fog meet with no seam). Only the colour is set here; density stays with `weather.js`.
- **Sun**: key colour from the table (warm at the golden hours), a glow and a small disc painted in the sky shader, and a warm bounce into the hemisphere ground colour.
- **Golden-hour light**: sun and hemisphere intensity get a lift of up to +0.6 and +0.3 around 06:30 and 18:12. Before this the town was nearly black under a bright gold sky.
- **Stars** fade in once `night` passes 0.55, so none show at 18:12 (the paintings have none) and all show by 19:30.
- **Seasons** (`SKGM`, read from `SZ.u.seasonT`, so no day-number trigger): winter is pale, cool and desaturated; spring is clear and slightly cool; summer is the deepest blue with a warm golden hour; autumn adds amber haze at the horizon. Tints fade with night. Strengthened on Forest's 3 Dec card (winter clearly grey and cold, autumn amber, summer deep blue).
- QA hook: set `window.OORT_SKY={season:0..1}` to force a season (seasonT, 0 is the winter_snow month). Normal play never sets it.

## Not done
- The paintings themselves were not sampled pixel by pixel; the colours are the zenith, middle and horizon values the previous thread read from the board.
- Ground and grass colour are not season-graded here (winter noon still shows green meadow). That belongs to the vegetation group.
- Cloud layer is not added; the painted clouds (`#73607f`) are a separate sky feature.

## Test
`OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js <built.html>`. Visual: `qa/skyshots.js` (any hour, tp, yaw, season) and `qa/skyorbit.js` (12-frame orbit per hour); both need the built html in OORT_HTML.
