# Adopting real fishing crews and the hoist hauling the catch (`fishcrew.js`, `hoistcarry.js`)

27 Nov 2026, leftovers sweep. Closes two items: `fishing.ADOPT.md` decision 2 ("Crew are drawn stand-ins") and `cliffhoist.ADOPT.md` "Hoist does not carry the carry-thread baskets for real". Both modules are original and procedural (safe for the shareable build). They do not edit `src/`, `build.py`, `fishing.js` or `routines.js`.

## Build line (core thread)

Inline both files just before `OORT.init(...)`, **after** `routines.js`, `fishing.js` / `wire-fishing.js`, `cliffhoist.py`, **`dockhoist.py`**, `carry.py` and `gardeners.py` (it wraps `wTick` and `moveA` outermost, like gardeners):

```python
_A="OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});"
rep(_A,open('/mnt/project-files/oort-game/modules/hoistcarry.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/fishcrew.js',encoding='utf8').read()+"\n"+_A)
```

New names in the game closure: `FCW` (fish crew, also `window.__fc`) and `HCR` (hoist carry, `window.__hc`, `window.__ch` = the `CH` facade). `FC` and `HC` are already taken by the game (`FC` flow colours, `HC` halos), so do not rename them back. Each file's wiring block checks that what it needs exists and skips itself under node.

Needs (all already in the build): `RT` (routines.js), `FI` (fishing.js), `CH` and `CSW` (cliffhoist.js), `CY` (carry.js), and the lift itself `DH` (dockhoist.js: `cliffhoist.js` is now only a facade over it, rewritten by the docks-lift thread on 27 Nov; `hoistcarry.js` talks to that facade: `CH.y`, `CH.goal=`, `CH.atEnd(end)`, `CH.onPlat()`, `CH.step(dt)`, `CH.cargo`, `CH.real`, `CH.sim`).

Save: one section, `fishcrew` (order 48), the crew's names per boat. People restored by name become crew again on `save.resumed`. A trip in flight is not saved (the boats are not either, since `FI.save` keeps no trips); everyone starts "off duty" and routines.js carries on.

## Part 1: real crew (`fishcrew.js`)

- **Who.** At dawn (`OORT.on('dawn','fishcrew',...,{order:41})`, after `fishing.js` plans the trips at order 40) every boat that sails today is staffed: 3 on the cove boat, 2 on each skiff, from civilians of class `common` or `artisan` (never workers, shopkeepers, named townsfolk with a trade, shanty folk, gardeners, children, seers or anyone in a conversation; a named person whose title is the generic Townsperson or Artisan is fine; `FCW.cfg.named='any'` also allows named people without a shop), ranked by `hash(WORLD_SEED, person id, boat)`. At most 40 percent of the town's civilians crew (`cfg.maxShare`), so a young town loses few people and the **drawn stand-ins fill every empty slot** (the old figures stay as the fallback). People get `a.fc` (boat, slot, state) and `a.mode='fishcrew'`, so `routines.js` skips them; off duty `FCW.tick` calls `RT.tick(a,dt)` itself, so they still sleep, eat and pray. Title is "Fisher, <what they are doing>".
- **The day.** `off` -> leave home `lead` hours before sailing (distance based, 0.6 to 3.5 h): A* to the stair top, then the Cove Stair on foot (`CSW.path`) -> `wait` on the quay by their boat -> `aboard` (their own figure stands in the boat at its slot, bobbing with it, rowing out and back, the stand-in for that slot is not drawn) -> boat back: `gut` the catch on the quay for 0.7 to 1.0 h (the two drawn gutters hide when a real crew member takes that spot) -> `hoist` (part 2) -> `off` (routines.js takes them home from the fish stall). A sleeper parked indoors by routines is woken for the sail.
- **Gentle failure.** Far from the player (more than 45 m) a slow walker is snapped to the quay when the boat is due; near the player nobody teleports, they simply miss the boat, the stand-in sails, and they walk back. A boat whose trip is cancelled (weather) leaves its crew at home.
- **Creels.** The day's landing (`FI.today.fe`, split between boats by base catch) gives each crew member 1 or 2 fish creels (`cfg.creelFe` = 40 fe a creel), carried as a shoulder yoke (carry.js kind `creel`).
- **Seeded.** Recruiting, wait spots and gutting times come from `hash(seed, person, ...)`. No `Math.random`, no day numbers as triggers. Same world, same crew; another seed, other people (tested).
- **Dawn-order bug worked around (report to core).** The engine's `dawn` event fires at T = n - 0.0001, before `day` and `dayF` roll over, so `fiPlanTrips` plans with yesterday's date and **sails every boat at midnight** (t0 = now + 0.05, back at 04:30) instead of about 05:30. Proven in the headless build. `FCW.fixPlans()` (switch `FCW.cfg.fixDawn`) moves such a trip to 05:30 to 06:00 with the same length before it staffs. The proper fix is in `wire-fishing.js`: plan after the rollover (for example `OORT.on('dawn','fishing',...)` using `OORT.clock.T`, or call `FI.dawn()` from `dawn()` after `day=d`), after which `fixPlans` finds nothing to do.

## Part 2: the hoist really carries the catch (`hoistcarry.js`)

- Crew with creels call `HCR.enlist(a, n, dest, done)`. They walk the catwalk to the foot landing, wait for the lift (it is called down if it is up), up to 4 step on and **set their creels down on the platform: `CH.cargo` counts them and the lift draws that many baskets of silver fish** (dockhoist.js shows `CH.cargo` baskets). The lift rises, they take the creels up again (carry.js draws them on their shoulders), walk off the jetty and carry them to the fish stall (`cfg.dest`, default the market (0,-66); pass `dest` as a point or function), drop them, and `done(a,n,why)` fires.
- If the player stands on the lift nothing is called or sent; a person who cannot get on for 25 minutes of waiting (far from the player) drops the load where they stand (`done(a,0,'lost')`).
- The lift moves in **sim time** here: `HCR` sets `CH.sim=true` and calls `CH.step(dt)` from the engine `tick` hook (order 46), so people and winch stay in step at any game speed. While `CH.real` is true the decorative haul cycle of the old hoist is off.
- Anyone else can use it: any agent with `a.carry` can be enlisted with a `creel` load (other kinds would need a draw kind in carry.js).

## Knobs

`FCW.cfg`: `on`, `classes`, `maxShare` .4, `lead` [.6, 3.5] h, `creelFe` 40, `gutHours` .7, `boardEarly` .2, `boardLate` .3, `fixDawn`, `dest`, `need` {cove 3, skiff 2}. `HCR.cfg`: `cap` 4 riders, `loadWait` 5 s, `loadMax` 20 s, `walkMax` 240 s, `waitMax` 1500 s, `dest`, `foot`, `ride`, `top`, `catwalk`. Turn the crew off with `FCW.cfg.on=false` (stand-ins draw as before; `fiFigsStep` is wrapped but falls back to the original output when off).

## Tests

- `node oort-game/modules/fishcrew.test.js`: 70 checks, all pass. Pure helpers (determinism, seed variation, eligibility, creel counts, stand-in rules), the hoist against a stub winch (5 people, 2 lifts, 10 creels, platform height, player blocking, lost ticket), a stub town (40 civilians: 7 recruited as 3+2+2, all aboard by 05:42, stand-ins hidden, landed, gutted, hoisted, delivered, back off duty by evening, parked sleepers woken, thin town of 8 recruits at most 3, no trips means nobody moves, far crew who are not snapped miss the boat, the midnight-plan fix, save and load), and carry.js against the real three.js r128 (creel kind, drop, the porter cart rule).
- Real build, headless Chromium (scratch build of the current `src/build.py` plus the two lines above and `dockhoist.py`), see "Real build run" below.

## Real build run (27 Nov 2026)

Scratch build of the current `src/build.py` plus the two lines above plus `dockhoist.py`; headless Chromium, seed 20261126, `qa/fishcrew-run.js` (grows 2 days, adds 14 civilians with `FCW.qaSpawn`, raises the Quay, plays a day) and `qa/fishcrew-shots.js`. No page errors. Result: 5 crew recruited (3 on the cove boat, 2 on a skiff; the other skiff sails with stand-ins), 3 walk down while 2 wait at 04:45, all 5 aboard at 05:30, drawn figures drop from 9 to 4 (2 gutters + the uncrewed skiff's 2), boats back 10:15, 5 gutting at 10:20, 5 hauling at 11:20, **the lift carried 8 creels in the first lift and 2 in the second (10 delivered, 0 lost)**, everyone back off duty at 15:20 and asleep by night. Shots in `oort-game/shots/fishcrew-*.png` (creels on a fisher's shoulders at the lift foot, real crew in the boat). Boat trips in that run were at 05:38 to 05:47, which is the `fixPlans` correction (without it they sailed at midnight).
- Not checked in a headed browser with a visible camera for long stretches; the walk down the Cove Stair was not captured on camera (crew were snapped or walked while the player was elsewhere); no checks with the Tidewrack folk or Hearth/economy numbers.
- In a headless young town every civilian is a named persona with a trade (dlg.js hands out 73), so with the default `named:'generic'` very few people qualify and the stand-ins fill most slots. Set `FCW.cfg.named='any'` (what the headless run used) or ask the dialogue thread for fisher personas.

## Not done

- No dedicated rowing or fishing-rod animation: crew stand and use the game's swing pose while the boat moves. Gutters use it too.
- The crew carry fish to the stall as a visible load only; the economy still gets its fish from `FI` (`fish.landed` post), not from the creels. If the economy thread wants stock to arrive with the creels, hook `done(a,n)` in `fishcrew.js` (the `enlist` callback).
- Crew are drawn from civilians only. A town with few commoners (the hamlet game stays builder-heavy until about pop 40) has a thin crew and the stand-ins fill the rest.
