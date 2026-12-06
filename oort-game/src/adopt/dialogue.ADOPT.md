# dialogue ADOPT: issues #8, #42, #44

One file: `src/adopt/dialogue.py`. No edits to `src/build.py`, `src/dlg.js`, `src/wire-opening.js` or `modules/`. Every change is a `rep()` on the built string, so it runs in the adopt pass with the other groups.

## What it changes

### #8 Haggling rerolls on reload
- `b4Haggle` (dlg-b4.js) already rolled bids with the seeded `b4Roll`, so the three-round haggle was reload-safe. The one remaining `Math.random` in the haggle path was the legacy roll `hr` in `shopG`. It is now `dlgERoll(S,'haggle',day,dlgV)`.
- The price-mood pick (Cheap, Dear, Glut), the greeting, the price line, the goods line and the goodbye are seeded per shop, day and visit (`S.vis`), so opening a shop again on a reload shows the same mood.

### #42 Class dialogue reacts to state
- The talk pool (`hot` versus `idle`) and the line picks use `dlgERoll(a, ...)`, seeded by the person's `npcSeed`, the day and the talk count. The bark timing and picks use a running counter on the same hash. `dlg.js` has no `Math.random` left.
- The weather tag was a constant `'weather:clear'`, so the 64 rain, fog and wind lines never fired. `dlgEWx()` reads `OORT.weather`: wind when gust >= .5, fog when rain >= .5 (U.fog is only 1+1.4*rain; gust is >= .6 whenever rain > .7, so a .7 fog cut was unreachable), rain when rain >= .3, else clear.
- Hunger, shortage, flow step, time of day and house-complete were already wired and are unchanged.

### #44 Selvari's eight-stop tour with reactive lines
- `opStopLine(st)` returns a reactive line for the arriving stop when its condition holds, otherwise the written `TOUR-Sn-SPEECH` plays as before. The eight conditions are in `DLGE_STOP`:
  - S1 gate: one building finished.
  - S2 pillar: rain or fog, or torrent.
  - S3 yard: three buildings finished (the count is read live).
  - S4 sawpit: timber below 12.
  - S5 bakery: hungry.
  - S6 market: still water.
  - S7 grate: night.
  - S8 tower: city of 40 or more (`FLAGS.city_pop_high`).
- No forced timer: the tour's own reply boxes (the first choice and the eight stops) no longer time out, so they stay until the player picks or walks away. Quest offers and the "Enough for now?" skip prompt keep their timers.

## Test record
- `OORT_ADOPT=./adopt python3 build.py` with only `dialogue.py`: builds, 5,123 K.
- Integrated: every other group's `src/adopt/*.py` plus `dialogue.py` (all but `scenarios.py`): builds, 5,362 K, `node qa/check.js` passes (compile, smoke, real frame loop, W moves the player, saves migrate).
- `scenarios.py` on project-files currently fails the default build with `assert s.count(a)==1` on the `CIVIC.forEach((C,i)=>{C[0]+=Math.floor(unit32(WORL` anchor. That is not from this group. Building with no adopt files at all succeeds.
- Visual: a headless screenshot of the reactive S3 line in the Selvari bubble (scratch build only) wraps cleanly, and the untimed tour box stays open with its two chips. Test hook was only in the scratch build, not in the repo.

## Open points
- The reactive stop lines are first drafts in Selvari's voice. Please have Forest or the writing thread tune them, and the Writers' Style Guide (no dashes) applies.
- Whether the tour reply boxes should time out at all is a product call. This build follows the issue text ("no forced timer").
- `dlgERoll` keys on the daily seed, so the same person gives the same line all day. That is intended, but it means repeated talks in one day rotate through the talk count only.
