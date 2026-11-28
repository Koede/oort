# Adopting routines2 (`modules/routines2.js`): shopping and queues, households, porter and builder breaks

27 Nov 2026. npc-ai build ranks G, K and E (the "not done" item 6 of `routines.ADOPT.md`). Bark director, conversations and player memory are in barks.js, not here. Every number is a tuning guess. No `Math.random`; everything is `hash(seed, personId, ...)`.

## One line to add to build.py

Inline it **immediately after routines.js** (same string concatenation in `src/build.py` line 140), before `// foundational roll`:

```python
+open('/mnt/project-files/oort-game/modules/routines2.js',encoding='utf8').read()
```
Names added to the game closure: `R2`, `R2f` (and `window.__RT2`). The wiring block is skipped under node.

## Wrapper order (R1 finding M1, checked 27 Nov)

`build.py:140` already inlines routines.js after grain.js, temple.js and castle.js, so M1 is fixed there. With routines2 the exact inline order, and so the call order of `jTick`/`bTick`, is:

    ... grain.js, temple.js, castle.js, routines.js, routines2.js, found.js
    jTick call chain:  R2.work  ->  RT.divert  ->  grain/ore/smith jTick  ->  base jTick
    bTick call chain:  R2.work  ->  RT.divert  ->  grain bTick           ->  base bTick
    wTick call chain:  R2.civ   ->  (RT.covers ? RT.tick : base wTick)

Rules that keep routines.js's wrappers intact: R2 only returns true while it owns the agent (a break, or standing in a shop line); on any hour change, non-work slot, or finished job it returns false and the call falls through to routines.js. R2 never writes `a.st` or `a.path` of a working builder or porter, and only starts a break when the game's own job code is at a safe point (nothing carried, no path, not climbing, porter idle or builder with an empty bag). Any module added later that wraps these three must go **before** routines.js (it would otherwise skip both layers).

## H2 (R1): routine ids after a resume, fixed in routines.js

`stOf` now calls `RT.resync()` before handing out each new `a.rtid`: it scans `agents` and sets the counter to 1 + the highest saved `rtid`, so people who arrive after a resume never reuse a founder's id (traits, template, home, rest day). `RT.reset()` clears it. Tested (routines2.test.js 7). Core only needs to save `a.rtid` (hook 1 in routines.ADOPT.md); routines.js now also reads `ctx.agents()` if given, else the closure's `agents`.

Other change to routines.js: an optional `cfg.slotHook(a,R,slot,w2)` that `decide()` calls once per person per hour; returning a slot replaces it. routines2 uses it. Without routines2 it is null and nothing changes.

## What it does

**G Shopping and queues.** At a free slot (browse, market, social, or a meal away from home), 08:00 to 18:00, not in a Torrent or festival, a non-worker adult with coin may decide on a trip: `food` (the household pantry is short and it is this person's turn, one adult per house per day, p 0.9) or `treat` (browsing, p 0.45). They take the stall with the best mix of distance, line length and a seeded taste, walk to the end of the line, wait at 1.0 m spacing facing the counter, wait at most 45 s if someone is ahead, are served in 2.2 to 3.6 s, and pay with the economy's `pay(from,to,amount,why)` (price 3 coins per loaf, 1 per treat, times `DR`). If the line is already 4 long they give up and browse (`why: 'shopping'`). A person leaves any line when the hour changes. Stock (`ST.bread`) is not touched: dawn already deducts one loaf per person, a second draw would double count. Workers do not shop in this version (they take lunch at the tavern or on site). Money only moves person to stall purse, so `ecCheck` stays balanced.
Shop list: `ctx.shops()` returns `{id,x,z,fx,fz,purse}` (fx,fz = unit vector from the counter toward the customers). The wiring maps `BZ.stalls` (only after the Market Ring opens; before that nobody shops) with `fx=sin(s.ry)`, `fz=cos(s.ry)`, purse `EC.shops[s.shop.id]` or the bakery till. **Guess to check by eye:** that +v of the stall's rotated frame (see `bzBuild` in bazaar.js) is the open front. If the lines form behind the awnings, negate `fx,fz` in the wiring.

**K Households.** Adults are grouped greedily by routine id (62 percent of households can hold two adults, 70 percent chance an adult joins the open one), children join the house with the fewest children. Assignment is cached per person and never reshuffled; people arriving later join or found households. Members share one door (through `RT.cfg.places.H`, using the real finished houses as before) and one wake offset within two minutes, so a family goes to bed and gets up together. Children never go to the plaza, market, library or lecture steps alone: they play in a "yard" point (`loc J`) within about 6 m of home, except one hour in three when an adult of the house is out at the plaza or market, when they tag along (`why: 'family'`). Prayer and sleep are untouched. The pantry starts at 2 meals a head; every home meal eats one meal, shopping adds 2 meals per loaf. An empty pantry only sends the shopper out (and counts in `R2.S.stat.empty`); nobody starves and the global `hungry` flag is unchanged.

**E Porter and builder machines.** Small state machines on work slots only. Builders (workers with no job) and porters: `work -> break -> work`: at 10:00 and 15:00 each has a 45 percent chance (per person per day) of a 6 to 12 s sit-down break at a safe point. Porters also: `idle -> loiter`: when the game leaves them idle (nothing to carry), they wait at the mason's yard rather than in the road. Both hand control straight back. Turn off with `R2.cfg.breaks=false` / `R2.cfg.loiter=false`. The old bTick `rest` branch (night) is the game's and is untouched.

## Hooks for the core thread (optional)

1. `R2.say(a)` returns "waiting in line (2 ahead)", "being served at the stall", "taking a break", "playing near home" or "": append it in `roleOf` or the hover card after `RT.say(a)`.
2. Save: `R2.save()` returns `{pan:{householdId:meals}}`, `R2.load(d)` restores it (call after agents are restored). Without it pantries restart at 2 meals a head, harmless.
3. If the shopping should also use pre-bazaar shopkeepers, pass positions in `ctx.shops()`.
4. Knobs: `R2.cfg` (`queueMax, gap, patience, serve, price, shopOpen, tripP, kidRange, kidEscort, pantryDays, breakHours, breakP, breakLen, shopping, households, breaks, loiter`). `R2.S.stat` has trips, buys, balks, spent, meals, empty, breaks.

## Tested

`node oort-game/modules/routines2.test.js` (26 checks) and `routines.test.js` (still all pass): household shape, shared door and bedtime, no reshuffle on growth, determinism, three-day stub run with 92 civilians, 12 workers and 2 stalls (79 trips, 33 purchases, line never over 4, 1 m spacing held, coin conserved exactly, children never beyond 14 m of home, breaks taken, no NaN), pantry refill, full-line give-up, no stalls, H2 ids, save round-trip, wrapper order. Syntax-checked with `node --check`.
**Not done:** no real-browser run and no scratch build (the headless stub world only); `route()` is assumed to return an empty path when already at the goal; stall facing is the guess above; tuning (the stub pantry is empty about 80 percent of home meals because stub coin runs out, real coin per person is 10 to 1200 times DR); children and workers do not shop; no sit or queue animation beyond standing facing the counter.
