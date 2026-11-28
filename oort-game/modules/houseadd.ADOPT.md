# ADOPT: house additions (`modules/houseadd.js`)

27 Nov 2026, thread "Add house outbuildings, floors and towers". Test: `node modules/houseadd.test.js` (164 checks, all pass). No edits to `build.py` or `src/`. Design list: `oort-design/house-additions.md`.

## What it does
Players commission 16 kinds of addition around their house from Selvari (or the Plans table), on top of the 8 wings in home-customization.md section 10. It does not repeat the wings: some additions need one (the deep cellar needs the Cellar, parapets need the Terrace or the tower top).

- **Outbuildings** on yard sites: Warehouse (x2), Guest house (x2), Stable, Dovecote, Glasshouse, Bathhouse.
- **Underground**: Deep cellar (cool store, brew vat, cistern), Strongroom vault, Cave stair.
- **Floors**: Real second floor (floor 2 becomes a full storey, the loft moves up to floor 3), Garret (floor 4).
- **Towers**: Watch tower on a seeded corner, then up to 2 more Tower storeys.
- **Trim and posts**: Parapets (up to 8 sides, terrace and tower top), Gate posts with lanterns (6), Hitching posts (2, need the stable).

Costs come from the same 10A.5 prices (brick 0.3, plank 4, log 2.3, rough stone 0.6 dr) and 10A.4 wage bands (builder and mason 9, porter 6 dr a day) as the wings, plus `goods` (beds, glass, iron) bought outright. All numbers TG.

## Commission rules (section 10.2 and 10.4, unchanged)
- `HOUSEADD.commission(kind, {pay, rank, wings, sites, busyElsewhere, cosmeticRnd})` checks rank, needs and limits, picks a place, then takes the deposit (half the wage) with `pay()`. A refused deposit leaves nothing behind.
- `HOUSEADD.work(orderId, {pay, loan, debtElsewhere})` finishes one of 3 stages and charges that stage. If `pay` fails it calls `loan(amount)` to book Hearth Debt, but only while this module's debt plus `debtElsewhere` (what the wings owe) stays within 200 dr. Past that the job pauses at the stage boundary and keeps its progress. Call `work` again to resume.
- `HOUSEADD.repay({pay, amount})` pays debt back, oldest first.
- `HOUSEADD.deliver(orderId, {bricks, planks, logs, stone})` takes materials at the site (only what the job still needs) and credits their 10A.5 value against the coin still due. It returns `took` so the caller removes exactly that from the player's stock.
- `HOUSEADD.balance(orderId).ok` proves the books for a job: spent + debt + credited + still due = total. The tests check it after every step.
- Finished jobs return `yields` (the deep cellar and cave stair digs return rough stone, like the Cellar) for the caller to add to stock.

## Wiring (core thread)
1. Inline `houseadd.js` after `homestore.js`. Browser global is `window.HOUSEADD`. Call `HOUSEADD.init(worldSeed, houseId)` on a new game.
2. **Money only through econ `pay()`.** Pass `pay: a => pay(purse, CROWN_CHEST, a, 'house addition')` (as carts.js does). `loan` must book the Hearth Debt in econ as a transfer from the Crown, never new coin. Pass the wings' current debt as `debtElsewhere` so the 200 dr cap is shared.
3. Pass `rank` (home rank, section 10.2), `wings` (ids of built wings: terrace, cellar, study, kitchen, guest_room, shrine, workshop, observatory) and `busyElsewhere` (true while a wing job runs; it blocks the house lane).
4. **Sites**: pass `sites: [{id, x, z, w, d}]` from the plot or the footpath layout (sites beside the player's paths fit the emergent-layout rule). Without them it falls back to `HOUSEADD.SLOTS` around a 24 x 22 m plot. The choice is seeded by world seed, house id and addition id, keeps big sites for big buildings, and returns `rect.rot = 1` when a building only fits turned.
5. Drive stages from the job runner: each `work()` result carries the next stage's `days` (scale by flow pace as section 10.4 says). Crews come from the town's labour pool like the wings.
6. **Effects** (`HOUSEADD.effects()`): add `kg` to `HOME.chestCap()`; `beds`/`sleepers` to the guest-stay logic; `mounts`/`cartBay` to carts.js and the mounts module; `letters` lets orders and commissions be sent by bird; `herbBeds` to gardeners/gardengoods; `rest` to sleep; `cool` to food spoilage; `brewVat` as a crafting station; `cistern` as a water source; `safe` exempts the vault's contents from disasters and raids; `caveReading` opens a cave-reading spot; `lamps` light at dusk.
7. **Floors**: `HOUSEADD.levels()` lists the house levels top to bottom (Garret 4, Loft 3 or 2, Upper floor 2, Hall 1, Cellar 0, Deep cellar -1, Cave stair -2). The house/interiors thread builds the geometry. homestore.js pieces are placed relative to the loft room, so when the loft moves to floor 3 its furniture moves with it and homestore needs no change. Furnishing the new floor-2 rooms would be a later homestore feature.
8. Visible meshes (outbuildings, tower, parapets, posts) are for the exterior thread, using `HOUSEADD.layout()` (place, rect, look). `look` (0 to 2) is a cosmetic variant from plain random.
9. Save: `OORT.save.register('houseadd', {version: HOUSEADD.VER, order: 66, save: HOUSEADD.save, load: HOUSEADD.load, migrate: {0: HOUSEADD.migrate[0]}})`. Half-built jobs, their books and debt survive. Bad entries are dropped; future versions are refused.

## Job lanes (decided by Forest, 27 Nov 2026)
Section 10.2 says one job at a time. With 24 possible jobs that is slow, so Forest chose `split` (the default): one job on the house (floors, tower, underground, parapets, and any wing) and one in the yard (outbuildings and posts) at once. `HOUSEADD.setJobs('one')` restores the old rule if ever needed.

## Rules kept
No `Math.random` in logic (a test enforces it); seeded placement; cosmetic look from plain random; no top-level names outside the IIFE.
