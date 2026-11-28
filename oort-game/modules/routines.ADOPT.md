# Adopting NPC daily routines (`modules/routines.js`) for the core build thread

27 Nov 2026. Plan item B3. Design: `oort-design/npc-ai.md` sections 3 to 6, schedules from Notion "Content: NPC Schedules and Traits" v1.0 (compiled into the file). One file, no edits to `src/` or `build.py` from this thread. Every number is a tuning guess.

## One line to add to build.py

Inline it **after grain.js, ore.js and every other module that wraps `jTick`/`bTick`** (it wraps outermost), before the seeding marker. Use the last occurrence, as for grain:

```python
_m='// ---------- seed the city ----------';_i=s.rindex(_m)
s=s[:_i]+open('modules/routines.js',encoding='utf8').read()+'\n'+s[_i:]
```

Names it adds to the game closure: `RT` only (everything else is inside its IIFE), plus `window.__RT` for tests. The wiring block at the bottom of the file is skipped under node (`require` gives the pure part).

## What it does

- Compiles the 9 class tables x 4 templates (A standard, B early, C split, D rest or festival) plus a children table (not in Notion, TG).
- Per person, all seeded by `hash(WORLD_SEED, personId, ...)`: template (A 55, B 15, C 20 style weights per class), 2 or 3 of the 30 traits (never Early riser with Night owl), a home door, a weekly rest day (template D, 1 in 7, from `hash(seed, id, week)`; no day-number triggers).
- Once per game hour, staggered up to half an hour per person: schedule row, trait time shifts (Early riser, Night owl, Lazy), interrupts in strict order **Torrent, Hunger, Rain, Festival**, then a small utility nudge on free slots only (social, browse, market, evening rest). Work, prayer, meals and sleep are protected. Trait torrent and rain responses are in (Cynical ignores, Brave works under cover, Nervous goes home, Pious prays, Curious watches).
- Task machine: walk (A* through the game's `route`), then dwell. Sleep parks the person underground (see below). Prayer and meals sit. Social and browse drift about the place. Stuck guard: if a walk takes 2.5 times its expected time and the player is more than 45 m away, snap to the destination.
- `RT.say(a)` returns a short readable line for the hover card or `roleOf`: "asleep at home", "on the way: walk to the library", "lay brick (rain)".

## Worker hours: Forest chose the STRICT Notion schedule (27 Nov)

`RT.cfg.workers` is `'strict'` by default. Builders, quarriers, farmers and bakers follow templates A to D: about 8 work hours, lunch at the tavern or on site, prayer at 18:00, social evenings, sleep at home. On a **work** slot the game's own job code runs untouched (`jTick`/`bTick` run as before). On any other slot the module takes the worker and walks them. Resuming work resets a worker's state unless they were carrying or placing.

**Growth cost measured small**: headless, seed 20261126, to day 5 midnight, bricks placed 9,588 with routines off against 9,176 in strict mode (about 4 percent less), bread stock 470 against 110. Early game is stock-limited, not hours-limited, so the 8-hour day barely shows; it may bite later when crews are the bottleneck, so re-measure with a bigger town. Switches, no code edits needed:

- `RT.cfg.workers='light'`: workers keep daylight hours but take lunch at 12:00 and sleep at home.
- `RT.cfg.workers='off'`: only civilians get routines.
- Or retune: raise builder counts, hod speed or `BS` to compensate.

## What the module changes in the running game

Four function declarations are wrapped by assignment (same pattern as grain.js): `wTick` (civilians: common, merchant, artisan, scholar, warden, ruler, children), `jTick` and `bTick` (workers, non-work slots only), `moveA` (skips people parked indoors). Not covered: seers (their `sTick` cave rota stays), `queen`, `guide`, anyone with `a.rt`, `a.captain` or `a.mode` set. Adds fields `a.rtid` (stable person id; set on first sight).

**Indoors = parked at y -400.** Do not use `g.visible`: `lodTick` in qol.js rewrites it every frame and its far proxy copies `g.position`. While parked, `moveA` is skipped, so `ground()` does not pull them up. `dlg.js` already ignores anyone more than 9 m off the player's height, so a sleeper cannot be talked to. If core adds a real indoors flag later, change `hideA` and `wake` in routines.js.

## Hooks the core thread should spell out (all optional, ranked)

1. **Save `a.rtid`** in the E4 agent record. If agents restore in the same order the ids come back the same; if not, people get new homes and traits on load (nothing breaks).
2. **`ctx.rain()` and `ctx.festival()`**: the wiring looks for `OORT.weather.rain` or `WX.rain`, and `OORT.festival.on`. Neither exists yet, so those branches are dormant until the weather and festival work lands. Torrent works now (any cave at step 3).
3. **Places**: the wiring has `where` fallbacks (market (0,-66), plaza (0,-40), temple lot door, great-hall door for the court, gate (120,-5), tower (70,-12), cave mouth (73,-4), yard by job). The Town Hall, tavern, library, gate and court positions are guesses. Pass real points: `RT.cfg.places.N=a=>({x,z})` per location letter (H home, P path, S site, Y yard, M mill, B bakery, K market, Z plaza, T temple, L library, E lecture steps, W tower, C court, V cave mouth, G gate, N tavern, F field, X workshop, O wardens' post). The tavern (Brass Fish) falls back to the market until it exists.
4. **Homes**: any finished `kind==='hall'` lot, 6 per house by least-loaded of 3 hashed candidates. Before any house stands people use the hamlet green. The Town Hall loft, Quiet House and shanties could register more homes through `ctx.homes`.
5. **Hover card**: call `RT.say(a)` in `roleOf` for non-workers, and show `R.why` (`RT.stOf(a).why`) in the debug view.
6. **Not done (npc-ai build ranks E to K)**: shopping trips and queues (G), bark director (H), player memory (I), conversations (J), households (K), porter and builder behaviour trees (E), LOD tiers of thinking (C). The module is the A, B, D slice the design recommends as a first cut. Per-person hunger is the global `hungry` flag only.

## Tests

`node oort-game/modules/routines.test.js` runs 25 headless checks: 24 hours covered per class and template, 6 hours of sleep, prayer at 18:00, determinism, population shape (03:00 asleep, 12:00 eating, 18:00 praying), utility only on free slots, the interrupt order, trait rules, one rest day in seven, no day-number drift, and a stub-world task machine in strict and light modes.

In the real build (headless Chromium, shareable build plus this module, seed 20261126): no page errors, sleepers disappear at night and return in the morning, people walk to the temple at 18:00 and the tavern or market at 12:00. Not checked in a real browser with a visible camera.

## Known gaps

- The pack (rigged) people were not checked: parked-underground should work for them too since it moves `a.y`, but the pack's own LOD (`PKL`) was not exercised headless.
- `a.sit=1` at meals and prayer uses the game's sit pose; there is no kneel.
- Pious "plus 20 minutes of prayer" and Hard worker "plus 2 work hours" are not applied (they need minute-level slots).
- Bakers in template D are not given a rest day (they bake through).
