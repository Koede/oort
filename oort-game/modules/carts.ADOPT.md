# ADOPT: Cart travel between known stops (modules/carts.js)

Files: `modules/carts.js`, `modules/carts.test.js` (`node oort-game/modules/carts.test.js`: 77 checks, all pass; the picker render was also smoke-run against a fake DOM). Nothing in `src/` or `build.py` is edited. Thread: "Add cart travel between known stops". Forest's choice (27 Nov): no teleport. Carts are in-world fast travel between places the player has already seen.

## What it does
- **Stops.** Three kinds: city quarters, the Quay, and found villages (`VIL.markers()` with `found`). A stop is offered only once seen. A stop is seen when the player comes within 14 m of it, or when the game calls `CARTS.seen(id)` (a quarter gate, a first visit to a shop street).
- **Fare.** Base 1.5 dr plus 0.8 dr per 100 m, rounded to a tenth, never under 1 dr. Paid from the player purse to the Crown Chest through the economy's `pay()`, so `ecCheck` holds. A caravan camped at either end halves it. Riding your own mount (mounts thread) costs nothing.
- **Ride.** A quick fade out (0.6 s), the clock moves on by the ride's game minutes (about 6 plus 1 per 50 m), the player is placed at the stop, and a quick fade in (0.6 s). One line in the parchment note and one cause line for the ledger. Rides run only from a tick, never from a day number.
- **Seeded mishap.** About one ride in five hits a stuck wheel (+12 game minutes, its own line). It is `hash(WORLD_SEED, from, to, ride count)`, so the same game always has the same mishaps and a new day does not change them.
- **Limits.** Over 2,200 m the cart will not take you (go by foot). One ride at a time. A refused ride (too poor, unseen stop, same stop) moves nothing and takes no coin.

## Stop picker and cart mesh (added 27 Nov, on the coordinator's request)
- **Picker.** Parchment panel, centred, DOM only in the browser. Header "Carts from <stop>", one row per other seen stop with the fare in dr, minutes, and "(caravan)" or "your mount, free" where they apply. Refused rows (far, unseen, no coin) show why and cannot be ridden. The start stop is the last stop you arrived at, else the seen stop nearest you.
- **Keys.** T opens it (not while riding). Up/Down or W/S move (wraps). Enter or Space rides. Escape or Backspace closes. While open, these keys are swallowed in the capture phase, so movement keys do not walk the player.
- **Gamepad.** Y opens. D-pad or left stick up/down moves. A rides. B closes. Read in the frame tick with edge detection (`padStep`, pure, tested).
- **Mouse.** Click a row to ride to it; hover moves the highlight.
- **Mesh.** One small procedural cart (wood bed, boards, shafts, two wheels) at every seen stop, seeded yaw, shown only within 260 m. Built only when a three.js scene is present: `ENV.THREE` and `ENV.scene` (defaults to the closure's `THREE` and `scene`), and `ENV.groundY(x,z)` for the height (default 0, so the core must set it). Checked every half second. Shared, procedural, no licensed model.
- **Key conflicts.** T and Y are new. The core thread must check them against the existing key map (settings has key remap; check there).

## Adoption (for the core thread, which owns `build.py` and `src/`)
1. **Inline order.** Inline `modules/carts.js` after `econ.js`, `caravans.js` and `villages.js`, before `// ---------- seed the city ----------`. Without any ENV hooks it reads `EC`, `pay`, `PL`, `DR`, `OORT` from the closure, and it wires itself (see 2).
2. **Self-wiring.** Inside the game closure `wire()` runs (under a browser with `OORT` reachable as a global). It does:
   - `OORT.on('frame','carts', dt => tick(dt), {order:85})`
   - `OORT.save.register('carts', {version:1, order:84, save, load, migrate:{0:...}})`
   - `OORT.carts = API`
   If `OORT` is a closure constant and not a window global, call `CARTS.wire()` from the game closure instead (`wire` is on the API).
3. **Hooks (set them in the closure with `Object.assign(CARTS.ENV, {...})`):**
   - `quarters: () => [{id, name, x, z}]`: the city quarters (the core's quarter table).
   - `quay: () => FI.quay` (or `{x, z}`) and the id is fixed as `'quay'`.
   - `villages: () => VIL.markers()` (only `found` ones are offered).
   - `visited: id => ...` (optional): the game's own visit record, if there is one.
   - `caravanAt: stop => ...`: true when a caravan is camped at that stop. Suggested: `stop.kind==='quay' && CAR.S().cur && CAR.S().cur.kind==='sea'` or `stop.kind==='road' && cur.kind==='road'`. Check the real `kind` values in caravans.js first (not checked here).
   - `mounted: () => ...` (mounts thread): true while the player rides their own mount.
   - `playerXZ: () => ({x: PL.x, z: PL.z})` (default already reads `PL`).
   - `place: (x, z) => ...`: move the player and set the ground height. Default only sets `PL.x` and `PL.z`, so the height must come from the game's ground function.
   - `advance: minutes => ...`: move the clock on. Use the game's own minute/hour setter; nothing here reads `dayF` or a day number.
   - `say: text => ...`: the parchment note (default uses `OORT.toast` if present).
   - `fade: (alpha, secs) => ...`: the screen fade. Default is a DOM overlay in the browser (a dark div, opacity transition, aria-hidden).
   - `purse: () => EC.player`, `chest: () => EC.chest`, `DR` (defaults read the closure's `EC` and `DR`).
   - `seed: () => WORLD_SEED`.
   - `cause: c => OORT.cause.log(c)` (ledger line; defaults to `OORT.cause.log` if present).
4. **Interaction.** The cart is a parchment picker, a fade and a stand-in mesh at each seen stop (see above). If the routines or crowd modules want a cart on the road later, read `CARTS.S.riding` (the ride in progress) and `CARTS.S.rides`.
5. **Start a ride.** From a menu or a `Travel` act: `CARTS.start(fromId, toId)`. `CARTS.quote(fromId, toId)` gives the fare and time without moving anyone, so a menu can show the price first. Both refuse with `{ok:0, why}` where `why` is `stop`, `same`, `unseen`, `far`, `busy` or `coin`.

## Save
Section `carts`, version 1, order 84. Holds the seen stop ids, ride count, fares, mishap count, the last stop pair and the stop you last arrived at (`at`). No ride in progress is saved (a reload never resumes a fade). `CARTS.migrate` takes a missing section, a version 0 shape (`seen` and `rides` only) and damaged values, and never sends the ride count backwards. Tested: 7 junk shapes load clean, a v0 save migrates, a saved game keeps its seen stops and count.

## Rules
- No rule reads a day number. The ride's time is a game-minute count from the distance. The mishap is a hash of `WORLD_SEED`, the two stop ids and the ride count. A test forbids any `ENV.day` read (a throwing getter).
- No `Math.random` in the module (checked by the test on code, not comments).
- Coin moves only through `pay()` (or the sink/mint fallback the test uses). Refused rides move nothing.

## Tests (`carts.test.js`, 77 checks)
- Picker: rows exclude the start stop, cursor wraps, far rows refused without starting a ride, a good pick rides and closes, arrival is remembered, gamepad edges (A, B, Y, stick, d-pad, held button fires once), keyboard swallowing and Escape, nothing to pick from.
- Stops: unseen refused, seen offered, unfound villages never offered, proximity marks seen, seen kept after leaving.
- Quotes: distance, fare in tenth-drips, same-stop and unknown-stop refusals, the 2,200 m limit, minimum fare.
- Seeded mishaps: same seed, same count; rare (between 0 and 60 percent of pairs).
- Booking: coin moves from the player to the Chest and conserves; busy refusal; both fades end the ride; the player is placed; the clock moves by the ride minutes; a note and a cause line.
- Refusals: empty purse moves nothing and no drift.
- Caravan halves the fare exactly; mount rides free and quicker.
- Save, reset, load, migrate (junk shapes, v0 shape, seen and count survive).
- No `Math.random`, no day read.

## Not done
- **Not run in the game.** Headless only, with stubs for `pay`, the purses, the clock and the fade. A scratch build is needed to check the DOM fade, the `PL` ground height after `place`, and the real `OORT.on` order.
- **Picker not seen on screen.** The DOM panel and the mesh were checked against a fake DOM and in node only. A scratch build must confirm the look, the focus, the ground height of the carts, and that the T and Y keys do not clash.
- **Start stop is a guess.** The picker starts from the last arrival or the nearest seen stop, not from a true player-standing check. A quarter gate could set `CARTS.S.at` directly if it should be exact.
- **Mesh is a stand-in.** It is a plain procedural cart, not a licensed model. Forest's taste on how it reads is still needed.
- **Numbers are guesses.** Fare, time per distance, mishap chance, fade length and the 2,200 m limit all need Forest's taste.
- **Quarter ids.** `CARTS` needs the core's quarter ids (`quarters()`). Until the core provides them, the only stops are the Quay and found villages.
