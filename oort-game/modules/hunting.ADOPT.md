# hunting.js: adoption note (wild game, bow, snares, hunters, larder)

Module: `oort-game/modules/hunting.js` (global style like `fishing.js` and `gulls.js`, names `HNT` and `hn*`, no THREE).
Tests: `node oort-game/modules/hunting.test.js` (52 checks, all passing). Every number marked TUNE is a guess.
Decided by Forest (27 Nov 2026): the player hunts with a bow and with snares; animals are not dangerous; hunters are townsfolk.
Open card: closed season for deer, goat and hare in spring (Hunting closed months 2 to 4, fine 12 dr). It is the default in
`HNT.cfg.closed`. Change `mode` to `'warn'` or `'none'`, or the months, if Forest answers differently.

## What it does

- **Herds:** deer (ANI-37 Terrace Deer), goat (ANI-02 Cliff Goat), hare (ANI-04 Wheat Hare), quail (ANI-20 Wheat Quail).
  The Mist Stag (ANI-17) is protected and has no entry. Stock regrows logistically against a seasonal level and never falls
  below 30 percent. Animals are seeded by `hash(HNT.seed, species, index)`.
- **Behaviour:** graze and wander in their region, freeze and alert when the player is in range, bolt when close, go back to
  rest at night. Crouching halves the range, sprinting raises it, and downwind of the player is worse (`HNT.ctx.wind`, `windDir`).
  Nothing attacks.
- **Bow:** `HNT.shoot(px, pz, yaw)` returns `{hit, killed, sp, poach}`. Cone 4 degrees (small game narrower), range 45 m.
  Hit chance falls with range and rises for unaware animals. A wounded animal runs for 20 s and then drops a carcass.
- **Snares:** `HNT.setSnare(x, z)` (max 6), checked at dawn. A snare catches hare or quail near its place. `HNT.collectSnare(id, px, pz)`
  dresses the catch. Snares last `snareDays + 2` dawns, then rust.
- **Carcasses:** `HNT.pickup(px, pz)` dresses the nearest carcass within reach. A carcass left a day rots and is lost.
- **Hunters:** one per 40 townsfolk plus one, up to 6, starting at 20 people. Trips at dawn, none in a downpour or high wind.
  The module only plans trips and says when game lands. The wiring walks a real person along the path with `HNT.hunterPhase(h, hour)`.
- **Larder:** fresh meat keeps 4 days (warm months shorter, cold longer). Smoking turns up to 30 units of fresh meat a day into
  cured meat (85 percent yield) that keeps about 24 days. Hides do not spoil.
- **Market:** `HNT.price(kind, sp)` (winter dearer, a moderate range), `HNT.sell(kind, n, sp)` sells oldest first,
  turning meat is discounted by `HNT.fresh(batch)`. Game is never more than 25 percent of the town's daily food (`HNT.takeFood(demand)`).

## 1. Build inline

Add `open('modules/hunting.js').read()` to the `talk` rep in `build.py`, next to `fishing.js` and `gulls.js`.

## 2. Wire (core thread)

```js
HNT.seed = WORLD_SEED | 0;                                   // before init
OORT.sub('world.seeded', () => HNT.init({
  player: () => ({x: PL.x, z: PL.z, speed: PL.speed || 0, crouch: PL.crouch ? 1 : 0}),
  ground: (x, z) => hAt(x, z),
  canCure: () => true,                                        // false until a smokehouse or salt store stands
  fine: n => { /* take n dr from the Chest, or log it as a Court case */ }
}));
OORT.on('dawn', 'hunting', () => { HNT.setContext({day, wind: GN.wind, wx: WX_KEY, pop: agents.length}); HNT.dawn(); }, {order: 42});
OORT.on('frame', 'hunting', dt => { HNT.setContext({hour: dayF * 24, month: monthIdx, wx: WX_KEY, windDir: WIND_DIR}); HNT.frame(dt, dayF * 24); });
OORT.save.register('hunt', {version: 1, order: 49, save: () => HNT.save(), load: d => HNT.load(d)});
```

Player input (core, not the module): bow key draws and fires `HNT.shoot(PL.x, PL.z, PL.yaw)`; snare key calls
`HNT.setSnare(PL.x, PL.z)`; the interact key calls `HNT.pickup(PL.x, PL.z)` first, then `HNT.collectSnare(id, PL.x, PL.z)` for a snare in reach.
Post the results with HUD text from `r.hit`, `r.killed`, `r.poach`.

## 3. Events (posted with `OORT.post`)

- `hunt.dressed` `{sp, meat, hide}`: a carcass was dressed.
- `hunt.landed` `{day, sp, hunter}`: a townsperson brought game home.
- `hunt.poach` `{sp, fine, warn, day}`: a witnessed kill in closed season. The Court can take the case.
- `hunt.spoiled` `{day, meat}`, `hunt.dawn` `{day, stock}`, `hunt.snare.lost`.

## 4. Save

Section `hunt` (order 49). Holds herd stock, larder, carcasses, snares, totals and the closed-season setting. An old save
with no `hunt` section starts the herds at 80 percent of the seasonal level. Junk values are dropped on load.

## 5. Cost

Animals are plain objects, with no meshes in the module. The wiring draws at most `vis` animals per species (23 in total),
each as one instance, so draw cost is small.
