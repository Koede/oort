# ADOPT: Interiors (modules/interiors.js)

Pure layout module (no THREE, no DOM, no day numbers). Inline it in the game closure like temple.js (`const INTERIORS`; `module.exports` under node). I did not touch `build.py` or `oort-game/src`. Tests: `node oort-game/modules/interiors.test.js` (3,360 rooms, all pass: every CC0 id exists in oort-assets/cc0/index.json, 92 percent or more of free floor reachable from the door, nothing in the door apron, deterministic, no licensed id in a shareable layout).

## API
`INTERIORS.furnish(room,{private})` returns `{items,blocks,reach,apron,dropped}`.
- `room`: `{kind,x0,x1,z0,z1,y,door:{side:'N'|'S'|'E'|'W',c,w},seed}` in world metres. `x0..z1` is the outer box (walls are inside it; pass `{wallT}` if not 0.4 m). `seed` should be `INTERIORS.seedOf(lot.id,x,z)`, so each building looks the same every visit and differs between games.
- `kind`: house, cottage, villa, bakery, smithy, fishmonger, grocer, tavern, seer, mason, office, granary, stable, temple. Aliases (quiet, home, hall, forge, baker, market, inn, chapel, sawyer...). `INTERIORS.kindFor(lot)` picks one from a lot's type string.
- `items`: `{id,x,y,z,ry,h,ax,src,fb,top}`. `asList(res)` gives the pkQuietSet form `[id,h,'y',x,y,z,ry]`. `fb` is the shareable fallback (id, w, d, h) for a pack id.
- `blocks`: furniture-body colliders in the `blk` shape (`{x0,x1,z0,z1}`). Rugs and tabletop things have none. Push them into `blk` when the room is built.

## Wiring (core thread)
1. Inline the module; for each enterable room build (Quiet House, Town Hall rooms, any new business) call `furnish` once at build and place `items` through the existing placer: private build uses `pkQuietSet(asList(res))` and falls back to `fb` per item if the pack id is missing; shareable build loads `prop.*`/`furn.*`/`rest.*` from the CC0 pack (`oort-assets/cc0/props`).
2. `proc.bed` is not a CC0 model: draw it as the two-box bed (frame plus pillow) the Quiet House already uses.
3. Hide any old boxes at the same spot (as pkQuiet does with `pkHideBoxes`). Town Hall furniture stays slot-driven in oort-house.js; use `furnish` only for rooms that have no slots yet.
4. Interior LOD: hide the whole item group when the player is outside, as qol.js does for the pack furniture.

## Check these
- **Licensing**: the private branch emits `@Table2`, `@Chair2`, `@Barrel2`, `@Sack1`, `prop.bed`, `prop.chest.basic`, `prop.armor_rack`, `decor.*`. The shareable branch never emits them (the test enforces it). `prop.bed` is CC-BY (Jordan F): credit if the private build is ever shared.
- **Update (27 Nov, after core wiring)**: pack names fixed (`@Stool`, `decor.cutting_board.1`, `decor.loaf.1`); `@Anvil1` and `decor.plate.1` removed, those use CC0 ids. Pack footprints now measured from prop.merchant.set (Table2 is 0.71 x 1.74 m after scaling, long axis along Z, so private tables used to be laid out as if 1.2 x 0.8 and overlapped; tables now rotate by their long axis). A random-comparator sort was replaced with a stable one. Chromium and node now give identical JSON for 112 rooms (`NODE_PATH=$(npm root -g) node modules/interiors.browser-check.js`). If the game still differs from node, the input differs (room box, seed, `private`, `wallT`, door); log `JSON.stringify(room)` in the game and compare.
- **Old note on names (superseded)**: `@Stool1`, `@Anvil1`, `decor.lamp.1`, `decor.plate.1`, `decor.board.1`, `decor.lute.1`, `decor.bread.1`, `decor.cooked_fish.1` are my guesses from the decor catalogue. The placer must use `fb` when a name is missing. Please check against pack/index.json in the private build.
- **Only two rooms are enterable today** (Town Hall, Quiet House). Shops and houses get interiors once the architecture or bazaar threads give them a door and floor box; the module needs nothing else from them.
- I could not run the game here, so nothing was seen on screen. First visual check: walk the Quiet House with `kind:'quiet'`.
