# ADOPT: scenarios.js (new-game starts as seeded data), 27 Nov 2026

Files: `modules/scenarios.js`, `modules/scenarios.test.js` (`node oort-game/modules/scenarios.test.js`, 44 checks pass). Nothing in `src/` or `build.py` is edited. Declares `const SCEN` in the game closure (module.exports under node). Pure: no Three.js, no DOM, no unseeded randomness, no day numbers. Writing has no dashes.

## What is in it
Four scenarios, Greenledge first and default (Forest: "Greenledge stays one", a few more besides):

| id | Name | Month | Shape | Expect |
|---|---|---|---|---|
| greenledge | Greenledge Green | Greenledge | Today's hamlet: 6 hands, 3 cottages + 1 rising, bread 36 to 46, ashlar 800 to 1000, Chest 2000 | Balanced, quiet first hour |
| harbour | Landing at the Cove | Sunspill | Quay half built, 3 to 4 fishers, ferryman, net-mender, Tidewrack seeded with 2 to 3 shacks, fish 60 to 90, bread 10 to 16, ashlar 180 to 260 | Hungry gap in summer, stone short, trade by stair and barge |
| ruins | The Old Works | Reedfall | Ghost-plan ruin (watchtower, granary, chapel or bathhouse by seed) plus 1 to 2 lesser ruins, ashlar 1500 to 1900, timber 50 to 90, a scholar, first seer comes sooner | Stone rich, firewood before the frost, rebuild or build new |
| millford | Mill Ford | Lanternhaze | Bakery done, 2 to 3 farmers, wheat 60 to 90, bread 90 to 130, ashlar 120 to 200 | Bread easy, stone is the game, carts and roads early |

Each has: `blurb`, `tags`, `expect` (for the card), `yearDay` (month plus a seeded day of month), `dayFrac` (just after dawn), `player` start, `people.jobs` (counts as `[lo,hi]`), `people.civic` (named extra roles), `buildings` (kind, done fraction, site spec, ruin variants), `stock` and `purse` ranges (drips), `civicShift` (moves the CIVIC thresholds), `mapFeatures`, `quests` (soft goals, never forced) and `hooks`.

## API
```
SCEN.list()                  // [{id,name,blurb,tags,expect,month,default}] for the new-game cards
const plan = SCEN.resolve(id, WORLD_SEED)   // JSON-safe, deterministic: same (id, seed) always gives the same start
const HK = SCEN.hooks(plan, savedFired)     // HK.check(state) -> actions to apply; each hook fires once
SCEN.save(plan, HK) / SCEN.load(section)    // save section 'scenario'
SCEN.migrate(section, worldSeed)            // old save: Greenledge, every hook marked 'legacy' so nothing new fires
```
`resolve` uses `FNV(seed|'scen'|id|key)`: no Math.random, no shared stream, so it cannot disturb `rnd()`. 60 seeds of any scenario give 40+ different starts (tested).

## Wiring (core thread)
1. **New-game screen.** Read `SCEN.list()` for the cards. The pick and the difficulty preset together make the new game; the scenario does NOT set difficulty (Gentle stays the default). Pass `?scenario=harbour` or the chosen id, and call `plan=SCEN.resolve(id,WORLD_SEED)` right after `WORLD_SEED` is set.
2. **Calendar.** Set `SZ.YEAR0 = plan.yearDay - 1` and `dayF` to `plan.dayF` before `riverInit()`. The scenario section stores `plan.yearDay`, so loads must set YEAR0 from the saved plan, not from the 134 constant. `migrate` already sets `yearDay` 135 (the old constant) for old saves.
3. **Seed block** (`if(!OORT.save.resuming){ ... }` in src/kingdom-of-oort.html, "the old trails"): replace the hard-coded `hire(...)` list with `for (const j in plan.jobs)` calling `hire(j, plan.jobs[j], ...)` at the job's anchor (quarrier at QW, mason at MY, farmer at `farm`, baker at BK, porter at MY+4; fisher at the quay; builder uses `builder(x,z)`). `plan.civic` entries call `hmCivic(cls)` (or addAgent with the job). Set `ST[k]=plan.stock[k]` for rough, ashlar, log, beam, wheat, flour, bread; `fish` belongs to the fishing module's stock (`FI.S`), so the core applies it there. Purses: after `ecInit()` set `EC.chest.v=plan.purse.chest*DR`, `EC.hearth/tower/granary` likewise, `EC.player.v=plan.purse.player*DR`.
4. **Buildings.** For each `plan.buildings` entry: `done:1` uses `inst0(q,kind,at)`, a fraction uses `seedLot(fr,kind,at)`, both exist today. `site.anchor` is a fixed spot from `SCEN.ANCHORS` (coordinates copied from the source); `site.near` + `r` + `prefer` ('worn', 'shore', 'terrace', 'flat') go to `findSite()` with a score that prefers that ground. `kind:'quay'` and `kind:'ruin'` are new: quay maps to the existing Fishers' Quay build (fishing.js, `FI.quay`), `ruin` is a ghost-plan lot (Forest 26 Nov: show the plan on site, swap to the kit look once enough bricks are laid) with `variant` choosing the blueprint. If the core has no ruin lot yet, skip them: the scenario still plays (bread, stone and people still differ).
5. **Hooks.** Each tick (or each game hour) call `HK.check(state)` with `{pop, built, stock:{bread,ashlar,log,...}, season:'Sunspill', flow, flags:{}, events:[], jobs:{}}` and apply each returned action: `log` -> `log()`, `stock`/`purse` deltas, `quest` -> offer the quest from `plan.quests`, `spawn` -> `hmCivic`, `event` -> `OORT.emit`. Clear `events` after each check. Conditions are state only: pop, built, stock, jobs, season, flow, flag, event, `after` another hook, plus a seeded `chance` decided at resolve time (so reloading never re-rolls).
6. **Flags the core should set** (once, when true): `quay.done` (Fishers' Quay finished), `ruin.cleared` (ruin site cleared of fallen stone), `ruin.rebuilt` (a ruin completed). Events used: `opening.done` (opening.js), `seer.reading`, `shanty.lantern`, `story.deed` (stories.js).
7. **Map features.** `mapFeatures[].do` names the module hook to call: `shanty.seed` (shantytown plots), `covestair.tier`, `cliffhoist.state`, `fishing.boats`, `props.scatter`, `ground.ghoststair`, `nature.moss`, `carry.cart`, `builders.bridge`. The first four exist; the others are small asks for the owning threads. Unknown `do` values must be ignored, not thrown.
8. **Save.** `svMod('scenario', 1, ()=>SCEN.save(plan,HK), d=>{({plan,fired}=SCEN.load(d)); HK=SCEN.hooks(plan,fired)})`, order after 'world'. The saved plan is the resolved start, so editing this data later never changes an old game. A save with no section, or junk, loads as Greenledge with every hook 'legacy'.

## Opening tours (Forest, 27 Nov: "yes variant tours")
- Greenledge keeps the full 8-stop Selvari tour in opening.js (`tour: {full:true}`).
- Harbour, Ruins and Mill Ford each get a short 3-stop tour in `tour.stops` (`place`, `line`), a `firstQuest` (the first errand, so the bread-first rule of opening.js is replaced for them), and a `close` line. Places are the same anchors (quay, sea, bakery; ruin, quarry, plaza; farm, mill, quarry).
- Wiring: opening.js builds its stops from `plan.tour` when `plan.tour.full` is false; reuse `walkTo(place)`, `say(line)` and close with `firstQuest` offered via qst.js. Selvari's lines are the `line` and `close` strings here; the dialogue thread may polish them.

## Quests (soft goals)
`hb_bread_run`, `hb_finish_quay`, `ru_firewood`, `ru_clear_old_work`, `mf_stone_cart`. Each has `title`, `hint` and a `done` condition in the same grammar as hooks, plus a small reward. They are offered by a hook or at the start and never block anything. Hook-offered ids are all defined (tested).

## Not done / for the core thread
- Not run in the browser (node tests only). `findSite` preferences (`worn`, `shore`, `terrace`, `flat`) and the `ruin` and `quay` lot kinds are specs; the core decides how to score them.
- `ANCHORS.quay` (0,17) is from the fishing and shantytown design pages, the rest from the source constants. `ruin`, `ford`, `sea`, `farm` are DYNAMIC (resolved at start).
- Numbers are tuning guesses. `civicShift` stacks with the existing +-2 jitter in hamlet.js.
- The tutorial design assumes the hamlet start (Selvari at the plaza, bread errand). For the other three, run `opening.js` as is but with her start point from `plan.player.at`; the first errand ("bread first") may read oddly in Harbour (fish, no bread) and Ruins. A small variant line set is a good follow-up for the dialogue thread.
- Difficulty presets and the speed list stay with the core thread.
