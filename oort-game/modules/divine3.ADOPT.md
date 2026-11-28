# ADOPT: Divination part 3, real forecasts (`modules/divine3.js`)

27 Nov 2026. Forest's decision: diviner readings truly predict weather and events, with errors (a Vivid forecast is right 90 percent of the time). Warnings stay vague signs; a reading never names a raid. Headless tests: `node modules/test-divine3.js` (29 checks, all pass). `test-divine.js`, `test-divine2.js`, `setbacks.test.js` and `weather.test.js` still pass. No edits to `src/` or `build.py`. Every number is a tuning guess (TG).

## What a reading now says
- **Faint**: nothing new (verse only, as before).
- **Clear**: one extra sentence in the gloss: tomorrow may be wet or dry (right about 78 percent).
- **Vivid**: the Forecast line now comes from divine3, not the exact sim: tomorrow's river step and flood or bounty on a Torrent (right about 90 percent), then "Then ..." for the next two days' weather (about 82 and 74 percent), a storm warning when a storm is called (about 73 percent came true), a flood warning, and in the growing months (Brightwater to Cragharvest) a harvest outlook called early, with a shortage line when thin or hard.
- **Errors are plausible, never wild**: weather and steps are off by one class or one step, a storm can be called as plain rain (missed storms) or rain as a storm (false alarms, about 680 against about 2,000 real storms over 20,000 days). A flood call can be the wrong coin.
- **Stable**: each error is a pure hash of (world seed, cave, target day, horizon, topic), so reloading never rerolls. The two caves can disagree.
- **Rank**: Gauge-keeper adds 2 points of accuracy, Roll-seer 3.
- **Scored**: at each dawn the forecasts that came due are judged. The dawn steward line says when a storm warning came true or not. The Seers' Book shows "Your forecasts, kept score: weather 93 of 114, river 97 of 114 ...".
- **The real world never changes**: asking for forecasts does not touch the river, omens or effects (test 12).

## Wiring (core thread)
1. **build.py**: inline `modules/divine3.js` immediately AFTER `modules/divine2.js`, same insertion point. No new `OORT.on`, no new save section. It rides on `DIV.save` (adds a `d3` block), `DIV.load`, `DIV.reset`, and the `DIV.dawn` and `DIV.forecastOf` wrappers already in place. Old saves load clean (test 10).
2. **Weather truth**: divine3 reads `WX.plan(n)` and `WX.clockN(day)` from weather.js. It finds them through `typeof WX`, then `OORT.weatherApi`. Nothing else is needed. Without weather.js it falls back to the old Forecast line.
3. **Harvest outlook**: it reads `SETB.S.harvest` (stress and n) when setbacks.js is in the build. Set `DIV.ENV.harvest=()=>yourHarvestState` if the core keeps it elsewhere. Without it, no harvest line appears.
4. **Stores**: set `DIV.ENV.foodDays=()=>days` if you have a better number. Default reads the game's `ST` (bread, flour, wheat) over the agents count. It warns when under 4 days.
5. **Dusk warning and town effects are untouched.** The warden dusk warning still uses the real river, so it stays the truth.
6. **Card UI**: divine.js's card prints `cd.forecast.line` and `cd.forecast.bread`, and now also `cd.forecast.why` (divine.js has a fallback). No UI edits needed.

## Changes to divine.js (already made, one-line each)
- The Forecast card line falls back to `cd.forecast.why` when it exists.
- The Seers' Book line appends `DIV.trackLine()` when divine3 is loaded.

## Tests run (test-divine3.js)
Forecast does not reroll on reload; accuracy over 20,000 days: tomorrow's weather 90.3 percent, days 2 and 3 81.7 and 73.8 percent, tomorrow's step 89.9 percent, flood calls 89.9 percent; every error one class or step off; two caves disagree on about 20 percent of days; Vivid card has the Forecast line; the Clear hint is right 78.3 percent (target 78); scoring and the Book line; storm warnings come true about 73 percent of the time; harvest outlook marked early at the start of the growing months, hard on heavy stress, fat on a wet season; 30 seeded years of setbacks.js: shortage called correctly in 30 of 30; rank helps; no weather API falls back; old saves and junk d3 blocks load; save round trip identical; no day-number triggers.

## Known gaps (follow-ups, not blocking)
- The harvest outlook projects stress from the real plan, so it does not see setbacks' random +-0.15 luck. Its shortage calls are very accurate in the test (30 of 30), which probably means the test's projection is too kind; check it against the real game's harvest before tuning.
- Storm warnings have too many false alarms in winter (rare storms, more calls than truth). Tuning, not a bug.
- The Clear hint sits about 5 points above its target. Tune `C.acc.clear` if needed.
- Forecasts are not yet shown on the home panel or the Tower desk (desk sells readings by the same card, so it already carries the new lines).
