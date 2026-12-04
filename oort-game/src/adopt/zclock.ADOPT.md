# zclock: Relaxed day length and core clock (thread K)

One module, `src/adopt/zclock.py` (reps only, runs last because its name sorts after `uiqol.py` and `zones.py`). Plus one line fix in `src/e4-tsave.js`.

## What changes

1. **Relaxed is the default day length: 2400 s (40 real minutes at x1).** `let DAY=2400`, Settings default 2400, and the Settings label for 2400 is now "Relaxed (40 min)" (it was "Long"). A day length the player already saved in Settings (`oort.settings2`) still wins. The engine clock follows through `r1SyncDay` as before.
2. **A game day delivers the same at any day length.** Work timers counted in real seconds are scaled by `WK()=1200/DAY`: the builder's place timer in `bTick`, and every trade's work timer in `jTick` (plus the copy of `jTick` inside `grain.js`). 1200 s is the day length every QA run and tuning pass (towngrow, economy, causes) was measured on, so at Standard nothing changes and at Relaxed a day still produces the same stone, bread and coin. Everything else already counts in game days or day fractions: work hours (`dayF`), payday, wages, grain (`dt/DAY`), smith timers, the calendar, seasons, festivals, weather (hash of seed and day), the Hearth stipend and fees. Walking speed is deliberately not scaled (people should not walk in slow motion), so builders spend a smaller share of a longer day walking; measured drift is in the PR.
3. **Autosave every 5 real minutes** as well as at dawn and when the tab hides, because a dawn is now 40 minutes apart.
4. **No day-number triggers (lint R2).** `smith.js day>=4` becomes a saved dawn counter with a seeded threshold of 3 to 5 (`zcAge`), `paths.js day%2===0` (pioneer trail) becomes `zcEvery('pioneer',1,3)`, and `ore.js day>=8&&` is dropped (its 8-day window stays). `econ.js` and `found.js` `day%7` stay (calendar rhythm, accepted in the audit). Counters are saved in section `zclock`.
5. **Per-module random streams.** `findSite`, `grPioneer` (stream `growth`), `hmArrive` (`arrivals`) and `bzSite`, `bzBuild`, `bzNext` (`bazaar`) draw from `OORT.rng(name)` instead of the shared `rnd()` stream, by swapping the stream state in and out around the call (`zcWith`), so no module's code is edited and changing how often one system draws no longer shifts the town. The engine already saves named streams. **This changes every seeded layout once.** Saves from before the change load and keep going: the new streams start from `hash(seed, name)`.
6. **Ambient `Math.random` that reloads differently is now seeded:** the foot-path texture salt (`FSsalt`), the Town Hall keeper's rare line and ambient chatter, the divination "Cast the stones" and "Draw a card" extras (`zcHash` / `window.zcH`: a pure hash of world seed, key, day and a counter). Left alone on purpose (cosmetic, not persisted): particles, bubbles, sparks, blink timing, sound jitter, the texture grain in `chars.js`, `bakeslice` brick tint, and the world seed's own entry point.
7. **Lint (`qa/lint.js`, issue #59).** `src/e4-tsave.js:21` waited for `OORT.clock.day>1` after a resume; it now waits for the day the save was taken (`A.day`), which is also the correct condition. That was the only R2 hit outside the baseline.

## Tests

`OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js` (compile, smoke, real frame loop, every save in `qa/saves` resumes).
Per-day invariance: headless games at 480, 1200, 2400 and 3600 s days, two seeds, 30 game days, comparing bricks placed, stock, population and purse per game day.

## For the core thread

- Merge after `uiqol.py` and `zones.py` (name order does it), and before any module that edits `let DAY=` or the `STG` defaults (none known).
- If another PR changes the `jTick` or `bTick` timer lines, rebase the three `WK()` reps (`zcrep` states the expected count of 2 for the `jTick` anchor: base plus `grain.js`).
- Design docs and the Settings text should call 40 minutes "Relaxed".
