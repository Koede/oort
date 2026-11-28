# ADOPT: Visitable nearby villages (modules/villages.js)

Files: `modules/villages.js`, `modules/villages.test.js` (`node oort-game/modules/villages.test.js`: 98 checks pass). Nothing in `src/` or `build.py` is edited. Private build only (the work uses the licensed-free procedural look, so it is fine for the shareable build too, but keep it behind the same switch until Forest decides).

## What it is
3 to 5 small villages 200 to 540 m from the city centre, each a different kind (farming, fishing, woodcutting, quarry, crossroads). Each has a green with a well and a stall, 6 to 11 cottages on a lane, 3 work spots, and 10 to 14 people with home, work and a daily walk (keeper at the stall by day, others at work, lunch on the green, home by 21:30). Villages are seeded from WORLD_SEED and a stable village id (`hash(seed, id, purpose)`), so the same seed gives the same villages and no day numbers are used.

## Trade
- Each village sells its exports (stock regrows at dawn with season multipliers; a rare good may appear) and buys its imports. Sell price rises as its stock runs low and is seeded per village and good. Buy price is cost-based and falls when the village already has a glut.
- Two standing orders per village (a good it wants, a count, a bonus). Filling one pays a bonus, raises bond and prompts a new order.
- Bond (0 to 100) rises with trade and fades slowly; it gives a small price discount (up to 8 %).
- Pack holds 16 items (34 with a cart, through `ctx.cap`).
- Coins go through the economy's `pay()` against a village purse in `EC.shops`, so `ecCheck` conservation holds. The dawn float top-up mints coin through `mint()` and is logged in EC.minted.

## Hooks for others
- `VIL.take(id, good, n)`: caravans buy surplus from a village stock without coin. The caravans thread pays through the economy.
- `VIL.routes()`: list of villages (position, track, exports, imports, stock) for caravan routing.
- `VIL.shock(good, mult, days, why)` and the `price.shock` event: outside price events.
- Emits: `village.found`, `village.rumour`, `village.trade`, `village.order.done` (also `rep.change` promise_kept), `village.float`, `village.surplus`, `village.rumour`. Cause lines via `OORT.cause.log` for gluts and shocks.
- `VIL.markers()`: found and rumoured villages for the minimap and the Steward ledger (`VIL.rows()` for the ledger).

## Draw cost (distance scaling)
- Beyond 760 m nothing is built. 170 to 760 m: far mesh only (one silhouette and smoke points). Inside 170 m: full cottages, up to 2 villages at once, people only inside 150 m as one instanced mesh. Windows light at night.
- No per-frame allocation in the draw path beyond the instance matrices.

## Save
Section `villages`, version 1, order 81 (dynamic state only: stock, float, bond, found, rumour, orders, glut, pack, shock). Villages are rebuilt from the seed. A save from another seed keeps the fresh villages. Migration from v0 (a bare pack object) is handled.

## Core-thread wiring
1. Inline `villages.js` after `hamlet.js`/`bazaar.js` and before `function lodTick(){` (same anchor as the other modules). It self-wires inside the game closure via `typeof` checks.
2. The wiring assumes these game names exist: `hT`, `EC`, `purse`, `pay`, `mint`, `sink`, `fmtC`, `interact`, `say`, `started`, `PL`, `scene`, `THREE`, `OORT`, and optionally `wetAt`, `treeDensity`, `SEASON`, `DAYF`, `SEA_Y`, `WORLD_HALF`. Check each one. Missing optional names fall back, but the core thread must confirm `purse`, `pay`, `mint`, `sink` and `interact` exist in this form (I read `pay` and `EC.shops` in src/econ.js; I did not read `purse`/`mint`/`sink` definitions into this note).
3. `interact` is wrapped: E near a stall opens the trade panel (Esc closes); E near a villager within 2.6 m talks.

## Settlers
Each village gets `v.culture` from `SETTLE.cultureOfVillage(id)` when settlers.js is inlined (guarded, null otherwise). Use it for village names, foods and festivals. Inline settlers.js before villages.js.

## Not verified
- Not run in the browser. The draw layer (`VIL.view`) and the game wiring have not been seen on screen. Node tests cover the sim, trade conservation, save round trip, determinism and detail levels.
- The house, stall and people placement uses the terrain height from `hT` and is not checked against the real coast or cliff. Villages can land on steep ground; `flat()` rejects steep sites, but a real smoke test is needed.
- Stall and purse text uses the game's `fmtC`; prices are shown in drips (`cfg.dr` = 10 tenth-drips per drip).

## Open for Forest
- Are four to five villages the right count? (Default 3 to 5.)
- Should villages sell rare goods that are not on the city's list (amber, pelts)? Currently yes, as rare exports.
