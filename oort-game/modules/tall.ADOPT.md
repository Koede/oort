# tall: houses and shops grow taller (Hanging Streets batch 7a)

Forest 3 Dec 2026: "Houses grow taller first", so floors 3 to 5 have something to hang on. Halls (the generic house and shop lot) rise from 1 or 2 storeys up to 5 over time.

Files: `modules/tall.js` (pure rules, 26 checks in `tall.test.js`), `src/adopt/tall.py` (glue, runs in build.py's adopt loop), `qa/tall-orbit.js` (orbit burst), `qa/tall-save.js` (save round trip).

## What happens in the game
- Each dawn at most one house starts a new storey. Gates, all state-based, no day numbers: the town has at least 18 people, and more for higher floors (3rd 30, 4th 55, 5th 90); the house has stood 3 game days (T difference); the house's own seeded ambition (2 to 5 storeys, busier near the plaza) allows it; from the 3rd storey up it must be supported (a neighbour within 16 m with at least one storey fewer, two neighbours for the 4th and 5th, or ground rising behind it); no more than one growth at once and no more than 3 lots under scaffold; homes first (if the town is more than 12 people short of beds, builders build houses). After a finished storey the house waits 3 to 8 game days.
- The household pays 90 dr times (new storey number minus 1) through econ `pay()` (a seeded head of household, else the Hearth when it has 8 times the fee). Nothing is paid without an economy.
- The lot's blueprint is rerun from its own saved seed (`L.bseed`) with one more floor, on a copy first so a failure changes nothing. Old floors (foundation, walls, bands, windows, doors) are put back instantly and the house shows the old walls; the roof comes off, scaffold goes up from the ground, and the normal builders lay the new walls, windows and roof with real stone and beams from the stock (`need()`), carrying and climbing as for any lot. Glass already built keeps its instances.
- Footprint (`L.shape`, `L.rot`, `L.kind`, `L.b`, door, `L.sx/sz`) and the footpath logic are untouched. The global `rnd()` stream is saved and restored around the rebuild.
- Upper storeys are jettied: every storey line above the ground floor gets a timber sill beam and joist ends that project 0.22 m (ph 5 trim, baked into the house mesh). This applies to every hall of 2 or more floors, new or old.

## Contract with the balcony module (five-floors thread)
- `L.storeys` (1 to 5) is on every generic hall from blueprint time, and `L.wt = .4 + storeys*3.5` as before. `L.jetty = 0` (the walls do not move; the jetty is timber trim).
- While a storey is going up the lot has `L.done=false`, `L.tallUp=true`. When it finishes, `L.done` is true again and `OORT.emit('tall.grown', L)` fires.
- Domes, towers, the great tower and business lots with their own door do not grow.

## Interiors
Extra storeys have no rooms yet; the ground-floor room and any balcony door stay as they are. A house under construction cannot be entered (`L.done` false), as for any lot.

## Wiring (adopt)
`tall.py` does two `rep`s: the floor count in `blueprint()` (`Math.max(L.tallF|0, 1+(rnd()<.5?1:0))`, same rnd consumption) and the module plus glue inserted before `if(!OORT.save.resuming){` so seeded houses also get jetty timbers. It wraps `blueprint`, wraps `complete`, hooks `OORT.on('dawn','tall')`, and registers save section `tall` (order 19, before `lots`) holding `{key: {f, f0}}` so a load rebuilds a regrown lot at the right height and an unfinished storey with the same piece order. Debug handle `window.__TALL` (`finishNow(n,to)`, `growLot`, `layPart`, `finishLot`, `flushBake`).

## A bug found on the way (fixed here, core please keep)
bakeslice queues the fused mesh a few frames after `complete()`, but wire-exterior's `exAdd` reads `L.ps` at that moment and `complete()` has already swapped it for `{length}`: the exterior bake threw "pieces is not iterable", so houses finished interactively had no plaster rects and showed the dark core. `tall.py` keeps the piece array on the lot until the queued job is done. If core fixes it inside bakeslice or wire-exterior instead, delete that block from the `complete` wrapper.

## Not done (asked of Forest)
Rooms and a stair for storeys above the ground floor (and what to do with the balcony door).
