# Audit: soft goals, cause chains, randomness (27 Nov 2026)

Read-only audit of oort-game/src and oort-game/modules (build v62 plus modules not yet adopted). Everything below was checked in the code, with file and line. Where a module exists but is not wired into the build I say so. One new module came out of it: `modules/milestones.js` (+ test + ADOPT note). The core thread owns every fix that touches `build.py` or `src/`; those are written as ADOPT items at the end.

---

## 1. Soft goals and milestones

### What exists
- **Opening** (`src/wire-opening.js` + opening.js): staged welcome, 8-stop tour, two optional errands (`op_pillar`, `op_course`) plus q02 bread. Skippable ("Enough for now"), no timer that forces it.
- **Quests q01 to q12** (`src/qst.js`): offered by NPC, accepted or declined ("Not now"), max 5 active, journal shows steps, a beam marks the place. Rewards small (drips, loaves). Nothing is forced.
- **Foundational building announcements** (`src/found.js` `fdAnnounce`): "New in town" bell when the Temple, Fishers' Quay and Pale Lodge finish. This is the only existing milestone-like mechanism, and it covers only those three.
- **Castle stages C1 to C6** (`modules/castle.js` lines 469 to 474): population and state gates, but no moment of celebration for the player.
- **Civic arrivals** (`src/hamlet.js` CIVIC, pop 10 to 68) and "Quay at pop 100", "Smith at pop 20": gates, not goals; the player is told in the log when someone arrives.
- **Act design** exists on paper (oort-design/narrative-and-quests.md section 3: five acts with pop gates), none of it is in the game as a visible beat.

### Gaps
1. No milestone for population (12, 50, 100, 250, 500, 1000), first house, first reading, first festival, first harvest, windmill, granary, market, forge, Tower, castle begun, castle done.
2. No place to read progress: no Goals tab in the Steward ledger.
3. No hand-off to keepsakes (home customization expects "town milestones" as a source of one-time items, home-customization.md line 162).
4. Nothing links a milestone to dialogue (no `FLAGS['ms.*']`).

### Fix delivered
`oort-game/modules/milestones.js` (25 milestones, acts I to V). State-only triggers, one bell per dawn, a small gift capped at 100 dr, optional keepsake event, flags for dialogue, silent catch-up after load so old saves never get a pile of cards or free coin, seeded wording (hash of world seed and id). No HUD element and nothing can fail. `milestones.test.js`: 23 checks pass. ADOPT note: `modules/milestones.ADOPT.md` (includes the list of state names to confirm, since several are best guesses wrapped in try).

---

## 2. Strong chains

### Links that exist and work (verified in code)
| Chain | Where |
| --- | --- |
| Season month to rain odds, and Gauge flow nudges the odds (never decides them) | weather.js C.WET, C.FLOW |
| Rain to work speed, walking speed, farm water, shutters and lamps, gulls, damp bark mood | weather.js, routines.js, gardeners.js, dressing.js, wire-gulls.js, barks.js |
| Flow step to reading fees and pilgrim tolls (coin valves), so a swift flow fills the Chest | econ.js `flowF`, line 47 |
| Omen to harvest yield (`DIV.harvestMul`) and builder pace (`DIV.workMul`) | wire-r1.js, wire-divine2.js |
| Grain: wheat to flour to bread, wind decides milling, moisture spoils stock, granary buffers a bad year | grain.js |
| Bread stock to loaf price (cover curve), loaf price to weekly wage index, a purse too thin for bread means the alms loaf | econ.js `ecPrices`, line 70 |
| Bread stock to "hungry" to settling gate (no newcomers while bread is short) and to hungry barks | build.py line 73, barks.js |
| Treasury to growth: Chest above reserve goes to Hearth Fund, funds admission of new sites, sites make houses, houses give beds, beds allow arrivals (`pop<8+built*4`) | econ.js `ecCanFund`, `payday`, build.py line 73 |
| Population thresholds to civic arrivals (seers, merchants, wardens, Steward, Queen), each starting its own building | hamlet.js |

### Missing or broken links (ranked)
1. **Mood is a dead variable in the running game.** `FS.S.mood` is written by festival cards and the Court (tax, petitions) but nothing in the build reads it. Only the unadopted `setbacks.js` reads it. So raising the tithe "grumbles" in text only.
2. **Weather to harvest:** grain.js yield ignores weather except spoilage. The drought, storm and flood stress chain exists only in `setbacks.js` `chain()` and is not read by grain.js (its `mods().yield` has no reader in src, grain or econ).
3. **Harvest to price:** `EC.P.loaf` is set only by stock cover. A thin harvest does not push prices until stock actually runs down, so the cause is invisible to the player. `setbacks.mods().priceMul` has no reader in econ.js.
4. **Visitors are a number, not people.** Pilgrims (`pil` in econ.js) are pure coin and do not react to storm, snow, season, festivals or a Torrent flow except the fixed 0.7 to 0.8 factors. `FS.U.visitors` is computed by festivals.js and read by nothing.
5. **Price to mood to arrivals:** a dear loaf never touches settling or mood, only the stock does.
6. **Cause log is not hosted.** `setbacks.cause()` calls `OORT.cause.log`; no such API exists in the engine yet (the core status doc says core will host it). Until then causes appear in the town log only, not in the Steward ledger or NPC talk (Forest: causes in the ledger AND in NPC talk).
7. **Court tithe and growth multipliers** (`COURT.taxMul`, `growthMul`) are written but the three wiring lines in court.ADOPT.md are not applied.
8. Flow Torrent to cove and river fields (flood) and festival to market stalls (visitors spend more) are not linked. Nice to have after 1 to 6.

Suggested order: adopt setbacks.js (gives 1, 2, 3, 5 in one step once grain and econ read `SETB.mods()`), host `OORT.cause.log`, then make pilgrims real visitors (read weather, season, `FS.U.visitors`).

### Spirals that cannot recover (the "setbacks plus rescue, no game over" check)
| # | Severity | Spiral | Why it is unrecoverable now | Needed rescue |
| --- | --- | --- | --- | --- |
| S1 | **High, in the current build** | Famine trap. Arrivals need `!hungry && ST.bread>pop*.7` (build.py line 73), and farmers are only ever assigned to arrivals (`hmWorker`, hamlet.js). If farmers are lost or the stock hits zero, nobody settles, so no farmer can be added; there is no job reassignment anywhere (`a.job=` is set only in hamlet.js line 22 and paths.js). | Bread short gives no arrivals gives no farmers, forever. | (a) Adopt `setbacks.relief('food')`, which tops up stock so the gate opens (it auto-fires at famine streak 14). (b) Also: when famine streak >= 3, move one seeded builder or porter to farmer, and let settlers bypass the bread gate while `farmers < ceil(pop/12)` ("people come for the fields"). Without (b) relief only delays the next famine. |
| S2 | Medium | Hearth Fund dead zone. Works budget is 20 percent of Chest above an 8-day reserve; relief mints only when the Chest is below 3 days. Between 3 and 8 days of payroll the Hearth gets nothing, `ecCanFund` stays false, no new sites open, population stops, fees stop growing. | A flat economy with no growth and no rescue trigger. | Let the Hearth float: when `ecCanFund` has been false for N dawns and the Chest is above the pay floor, move a seeded 5 percent of the Chest to the Hearth regardless of reserve (a "Crown grant for the works" log line), or mint a small works relief like valve 4. |
| S3 | Medium | Cap by beds: `pop<8+built*4` plus S2. | Follows from S2. | Same fix. |
| S4 | Low to medium | setbacks.js loop: broke gives wage arrears (x0.7), negative mood gives work x0.8 and arrivals x0.3 (floor), which keeps fees low. | Bounded by floors and auto-relief at streak 14 (food) and 20 (coin), so it recovers, but slowly. | Needs a soak test (the S1 simulator: 1,000 days, 20 seeds, scripted drought plus raid) before adoption; consider lowering `autoCoinStreak` 20 to 12. |
| S5 | Low | Losing the last of a role by death or leaving. | Already guarded: `protectedRole` and `onlyOne` in setbacks.js; emigration never takes CORE roles. Keep the guard when core adopts it. | none |

Everything else checked recovers: coin is conserved with four valves (reading fees, tolls, imports, relief) and a Jubilee brake, wages never skip (IOU), tills in debt are lent to by the Chest, bread price is clamped 0.75 to 1.5, and the alms loaf covers anyone who cannot pay.

---

## 3. Randomness sweep

### Rule being checked
Player-visible things: hash(world seed, stable id [, counter]). World generation: its own seeded stream per module (`OORT.rng(name)`). No day-number triggers.

### Fine already (no action)
Weather (hash of seed and calendar day), comets, castle2, covestair2, fishcrew, gardeners, routines, barks director, stories, court, setbacks, milestones, divine (seeded tome hints), haggling (`b4Roll` in dlg-b4.js hashes seed, person and day, so no reroll on reload), qol forecast (hash of seed and day), foundational roll (`OORT.rng('foundational')`, saved), ore and grain via `OORT.rng`. build.py line 98 uses `Math.random` once to pick the world seed itself; that is the intended entry point.

### Violations: player-visible choices (fix)
| Where | What | Fix |
| --- | --- | --- |
| src/dlg.js:12 (`pk`), 15 (`hr`), 45, 46 | shop greetings, talk line picks, haggle roll in the old path | replace `Math.random` with a hash of (WORLD_SEED, a.id, a.tk). The b4 haggle already overrides the bid roll; the leftover `hr` and greeting still reroll on reload. |
| src/dlg.js:52 to 59 | old bark picker (starved by the barks director but still reachable on any path barks.js does not own) | delete or hash it. |
| src/econ.js:47 | pilgrims' spending at stalls uses `Math.random` and shared `pick`, which moves shop tills and wages | seed with hash(WORLD_SEED, 'pilgrim', day, i). |
| modules/temple.js:41 | `ctx.rnd||Math.random` fallback in the blueprint | make `rnd` mandatory (found.js passes it; throw if missing in tests). |

### Violations: day-number triggers (fix)
| Where | What | Fix |
| --- | --- | --- |
| src/smith.js:25 | `day>=4` gate on the smith arriving | state only (pop >= 20, lots seeded) plus a dawn counter 3 to 5 chosen by hash(seed,'smith'). |
| modules/ore.js:45 | `day>=8` guard and `day-e.d<8` window in `orForced` | keep the window, drop the absolute `day>=8`; use a dawn counter. |
| src/paths.js:9 | `day%2===0` pioneer trail "every other dawn" | a dawn counter with a seeded interval 1 to 3. |
| src/econ.js:70, src/found.js:39 | `day%7===0` Steward's Review and Loafday | calendar rhythm, not progress. Acceptable, but route both through one `OORT.calendar.weekday()` so the weekday can be offset per world if Forest wants. |

Not violations: `day===d` bookkeeping in divine and divine2 (matching a record to its day), weather `plan(n)` (hash of seed and day), qol "while you were away" text.

### Violations: world generation on the shared stream (fix, medium)
`base.html` `rnd()` is one stream seeded from WORLD_SEED and shared by growth (findSite 7 uses, grPioneer), hamlet (CIVIC jitter, hmWorker picks, arrival draws), bazaar (3), grain (4 of its own), chars. Consequences: any change in the order of calls shifts the whole town, and a resumed game restarts that stream where a new game started, so it replays early draws. Fix: split into `OORT.rng('growth')`, `OORT.rng('hamlet')`, `OORT.rng('arrivals')`, `OORT.rng('bazaar')` (saved in the `rnd` section like the others). This changes every seeded world once, so do it at a version boundary and bump the save version.

### Cosmetic `Math.random` (decision for Forest, no gameplay effect)
chars.js:149 blink timing, pack.js:142-143 animals' wander, paths.js:5 grass-dab jitter on the footpath texture, worksite.js:26-28 dust and tool tones, smith.js:30 sparks, seasons.js:136-144 snow and leaf particles, water.js:294-302 bubbles. These are not persisted and not information, so I would exempt them under a written rule "cosmetic particles and sound jitter may use `Math.random`". Two of them are borderline and I would still seed them: animal wander (the same animal doing different things on a reload is noticeable) and the grass-dab (footpath wear is the game's signature and should reload identically).

---

## ADOPT list for the core thread (in order)
1. Adopt `setbacks.js` and `milestones.js`; confirm the state names in `MILE.snap()`; host `OORT.cause.log`.
2. Rescue S1 (famine trap: reassign a builder or porter to farmer, settlers bypass the bread gate while farmers are short) and S2 (Hearth float).
3. Make grain.js and econ.js read `SETB.mods()` (`yield`, `priceMul`, `wageMul`, `arrivalMul`, `workMul`); apply the three COURT wiring lines.
4. Randomness fixes: dlg.js pk/hr/talk, econ.js pilgrim spend, smith.js `day>=4`, ore.js `day>=8`, paths.js `day%2`, temple.js fallback; add a build rule that greps modules for `Math.random` and `day[<>=]` (the check.js pipeline can run it, tests already do so for stories and court).
5. At the next version boundary: per-module streams for growth, hamlet, arrivals, bazaar.
6. Visitors as people (later).
