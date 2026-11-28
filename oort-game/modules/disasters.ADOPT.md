# disasters.js: adopt notes (27 Nov 2026, "Add fires, floods and rockfalls")

Forest chose all three: fires, floods, rockfalls and landslides. Rules that came with it: builders and the Court respond; counters (fire lanes, flood walls, sandbags, retaining walls, rock nets); vague warning signs that can be misread; setbacks never end the game; townsfolk can die (rarely, and only when warnings were missed) and get a memorial through `setbacks.js`; night is dark and lit by lanterns; no day-number triggers; seeded; saves migrate.

Own files: `modules/disasters.js`, `modules/disasters.test.js`, this note. Nothing in `src/` or `build.py` was touched. The hooks below are the game's job (core thread).

## Test
`node modules/disasters.test.js`: 19 checks, 0 failed. Covers determinism, seeded variation, no fire before the calm period, 120-day run without errors, foundational buildings never ruined, rain soaking and the river rising, flood cells following the river bed, a flood wall above the stage keeping a bank dry, save and load, a v0 migrate, signs, paid responses, and no `Math.random` or wall-clock use.

Bugs the test found and fixed during the build: the flood spread stopped one cell past the river (the BFS never queued new cells); the test had also overwritten its own seed.

## What it does
- **Fire.** Ignition is chance per game hour, weighted by roof (thatch 3, timber 1.8, shingle 1.4, tile 0.8, slate 0.4), material, hearth (smith, kiln and forge highest), dryness (rain and soak), wind and night. Smoulders for 1 to 3 hours, then blazes for 2 to 5. It is noticed by day or night depending on the lantern and warden cover. It spreads to neighbours across the gap, the wind carries it, a fire lane slows it, and bucket and well coverage cut it down. Builders repair a scorched house afterwards. Burnt-out plain houses can become ruins (`loss: 'rare'` by default). Foundational buildings are never ruined.
- **Flood.** Soak from rain (and spring thaw in months 2 and 3) fills a shared store, which drains slowly. Over a bank threshold the river rises: a flood-fill over the river bed and low ground, stopped by walls and sandbags. Wet buildings close and their stock spoils. The river recedes when the soak drains. Each episode ends with a lesson: builders put a flood wall at the low ground that was hit.
- **Rockfall and landslide.** Rolled per dawn from slope, cuts, trees, thaw and soak. A sign comes first, 1 to 3 days ahead, and it is vague. Covered slopes (retaining walls, nets, shoring, a closed path) repel it. Otherwise it buries cells along the run and can ruin or damage houses in its line. Critical routes are dug out first at priority 0.
- **Rescue and calm.** A quiet spell (72 hours) comes before any new episode, and only one episode runs at a time. A severe episode can trigger one merchant loan through `SETB.relief` when the Chest is short. Deaths only happen when nobody was warned and the place was unwatched.
- **Court and Steward responses.** Policies `fireWatch`, `floodWorks`, `slopeWatch` (paid per dawn, stood down when the Chest cannot pay). Acts: `bucket`, `lane`, `sandbag`, `shore`, `close`.
- **Cause log.** Each step writes `{sys:'disasters', kind, text, mag, ref, because}` to `OORT.cause.log` and `dis.cause`, so the ledger and talk can use them. Remarks come from `DIS.remark(agent)`.

## Adopt (core thread)
1. Inline `modules/disasters.js` after `setbacks.js`, `waterguard.js`, `weather.js` and `demolish.js`, before the seed-the-city marker. Its wiring block registers `hour` order 40, `dawn` order 62 and save `disasters` order 80. Under node it exports `DIS`.
2. Provide the game hooks through `DIS.ENV` (each optional, guarded):
   - `grid()` returns `{GW, GH, cs, x0, z0, h(i,j), water(i,j), river(i,j)}` from the terrain, the same cell grid as `paths.js`.
   - `buildings()` returns `[{id, x, z, y, kind, name, roof, mat, found, beds, rad}]` for finished lots. `found` should be true for temple, castle, granary, windmill, quay and similar.
   - `world()` can override `{rain, wet, wind, windDir, month, night, hour, pop, builders, idle, porters, wardens, chest, payroll, beam, ashlar, bread}`. The default reads `OORT.weather`, `OORT.clock` and `EC`.
   - `agentsNear(x,z,r)`, `lanterns(x,z)`, `wells()`, `trees(x,z)`, `cuts(x,z)` and `critical(x,z)` (routes that must be dug first).
   - `take(n)`, `takeMat(k,n)`, `haveMat(k,n)`, `giveMat(k,n)`, `spoil(frac)`, `mood(n)`.
   - `die(agent, why)`: point this at `SETB.die` (the default already does).
   - `relief(kind)`: point this at `SETB.relief`.
   - `crisis()`: defaults to `SETB.crisis()`.
   - View hooks, which the core thread owns: `damage(bld, hp, why)`, `setOpen(bld, bool)`, `ruin(bld)`, `fireStart(fire, bld)`, `fireBlaze(fire, bld)`, `fireOut(fire, bld)`, `flood(cellSet, stage)`, `bury(cells, on, debris)`, `clearLane(x,z,x2,z2,w)`, `displace(bld, days, beds)`.
3. Lights: `DIS.lights()` returns `{x,z,i,r,kind,id}` for each fire (blaze brighter and bigger than smoulder). Feed these to the night lantern pass so fires read from far off.
4. Frame and HUD: the context line can show `DIS.ledgerLine()` (also added to the Steward ledger).
5. Save: section `disasters` (version 1, order 80). Restore runs 1.9 s after load so the buildings exist first.
6. Optional: call `DIS.siteRisk(x,z)` from `hmSites` or `findSite` as a soft nudge away from the river bed and slide runs. `DIS.keepClear(x,z,rad)` keeps fire lanes open.

## Knobs (`DIS.cfg`, tuning guesses, TG)
`loss` ('rare' | 'real' | 'damage'), `firesPerDay` 0.05, `spreadP` 0.14, `bucket` 0.45, `soakRain` 0.07, `drain` 0.018, `gain` 1.1, `floodAt` 0.35, `rockRate` 0.05, `slideSoak` 1.5, `calmHours` 72, `minPop` 14, `minBuilt` 8, `fireDeath` 0.05, `floodDeath` 0.02, `rockDeath` 0.06, `policyCost`, `act`.

## Not done (needs the core thread)
- No view code in this module. The hooks above need drawing: flame and smoke sprites, the flood plane (`flood` cells lifted to `stage`), rubble and slide cells, lanes. Not browser-checked.
- Not checked in the live build. No `build.py` change was made.
- Tuning is unproven. The fire-rate and ruin numbers need a headless 120-day run in the real build, then a playtest.
- The Court decision card on loss levels (`loss` 'rare' recommended) is posted in this thread. Until Forest answers, `rare` stays.
