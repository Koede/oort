# ADOPT: original procedural stand-ins (modules/standins.js)

Inline after `interiors.js` and `enter.js` (declares `const STAND`; `module.exports` under node). Needs THREE only inside `STAND.make` / `STAND.geo`. No files, no licensed data, no Math.random, so it is shareable-build safe. Nothing in `build.py`, `src/`, `smith.js`, `interiors.js` or `enter.js` was touched. Tests: `node oort-game/modules/standins.test.js` (120 checks); add `--shots` for the screenshots in `oort-game/shots/standins-bed.png`, `standins-anvil.png`, `standins-all.png` (headless Playwright, swiftshader).

## What exists
`STAND.make(name, THREE, {seed, stump})` returns one `Mesh` (one draw call, vertex colours, flat normals, one shared `MeshLambertMaterial`, geometry cached per name and seed%4). Origin is the footprint centre on the floor (y 0), width on x, depth on z, bed head at local -z, anvil horn at +x. Position and `rotation.y` are set by the caller exactly as for any other item. `STAND.size[name]` gives `{w,d,h}`; `STAND.build(name, seed)` gives raw arrays with `tris` and `bbox` (no THREE, used by the test).

| name | triangles | w x d x h (m) | parts |
|---|---|---|---|
| bed | 736 | 1.0 x 2.0 x 0.95 | 4 turned posts with finials, headboard (top rail, 2 panels), low footboard, side rails, low stretchers, 5 slats, straw mattress, sheet, pillow, blanket over the feet with turned-down edge and folded top, blanket hanging over both rails |
| anvil | 496 | 0.86 x 0.46 x 0.70 | iron-banded stump, base, flared waist, body, face plate with a square hardy hole (dark floor) and a pritchel mark, horn tapering and lifting to +x, heel step. `stump:false` drops the stump (0.32 m tall) |
| barrel | 400 | 0.66 x 0.66 x 0.85 | bulged 10-stave body, 4 iron hoops, rim, lid |
| crate | 288 | 0.55^3 | corner posts, 3 slats a side, floor, lid |
| crates | 1152 | 0.85 x 0.85 x 0.74 | stack of 4 crates, each turned slightly |
| chest | 208 | 0.70 x 0.54 x 0.50 | body, vaulted lid, 2 iron straps, lock plate |
| sack | 224 | 0.40 x 0.36 x 0.50 | slumped belly, tied neck with frill and cord |
| bucket | 352 | 0.44 x 0.42 x 0.52 | tapered staves, 2 hoops, dark inside, rope handle arc |

Seed picks one of 4 wood tones and 4 blanket colours; pass `INTERIORS.seedOf(id,x,z)` or any hash of the item position and `WORLD_SEED`. No day numbers are used. Of the audit's placeholder list, mushrooms are already original procedural code in `nature.js`; boats/pier/nets are not in a shareable interior path, so they are left alone. Barrels, crates, chests, sacks and buckets are included because the shareable `INTERIORS` catalogue draws them from CC0 ids and `ENTER.build`'s default place draws them as boxes when a CC0 asset is missing.

## Where to swap them in (core thread)

### 1. Catalogue (`modules/interiors.js` lines 21 to 26, 31, 54; one-line edits, id must start with `proc.`, which `interiors.test.js` accepts)
```
bed:   {cc0:['proc.bed',1.0,2.0,.95], pk:['prop.bed',1.0,2.0,.9]},      // h .6 -> .95 (posts)
anvil: {cc0:['proc.anvil',.86,.46,.7]},                                 // was prop.crate_long_empty .7x.35x.55
```
Optional (same shape, only if the CC0 crate/barrel look worse in play; otherwise leave the CC0 ids and let STAND be the fallback in step 2): `chest:'proc.chest',.7,.54,.5`, `barrel:'proc.barrel',.66,.66,.85`, `crate:'proc.crate',.55,.55,.55`, `crates:'proc.crates',.85,.85,.74`, `sack:'proc.sack',.4,.36,.5`, `bucket:'proc.bucket',.44,.42,.52`. The bed `pk` entry and the anvil have no pack twin in the shareable path, so the private build keeps the pack bed and gets the procedural anvil. Collider sizes come from these numbers, so keep them equal to `STAND.size`.

### 2. Placement (`src/wire-interiors.js`, the core thread's file)
Add `qiStand` and one first line to `qiMake` (lines 26 to 28); `qiBed` stays as a fallback:
```js
function qiStand(it){const id=it.fb?it.fb.id:it.id;if(!id||id.indexOf('proc.')!==0)return null;const n=id.slice(5);
 return(typeof STAND!=='undefined'&&STAND.has(n))?STAND.make(n,THREE,{seed:INTERIORS.seedOf(it.key,it.x,it.z)}):null}
// in qiMake, first line:  const s=qiStand(it);if(s)return s;   (the existing proc.bed / CC0 / box lines stay below it as fallbacks)
```
`qiCC0` already returns null for `proc.*`, so the order is STAND, old box bed, CC0 model, box. The returned mesh is not a Group; `qiPlace` only needs `position` and `rotation`, so it works. Do not dispose the geometry or material when the room goes away (they are cached and shared); `ENTER.build`'s dispose already only detaches the group.

For the default (no glue) path in `modules/enter.js` line 127 you can add, inside `place`, `if(ENTER.stand&&it.id&&it.id.indexOf('proc.')===0){const s=ENTER.stand(it);if(s){s.position.set(it.x,it.y,it.z);s.rotation.y=it.ry||0;grp.add(s);return}}`, then set `ENTER.stand=it=>STAND.has(it.id.slice(5))?STAND.make(it.id.slice(5),THREE,{seed:it.x*31+it.z*17|0}):null` in the glue. Not needed if `place:qiPlace2` is used (the documented wiring).

### 3. Forge yard anvil (`smith.js` line 12, the two `put(H,...)` calls)
Remove `put(H,x+.4,y+.35,z-.4,.5,.7,.5,0x5a3b26);put(H,x+.4,y+.8,z-.4,.8,.22,.32,0x3a3c42);` (stump box and anvil box) and add after the coal mesh:
```js
SM.anvil=STAND.make('anvil',THREE,{seed:SM.x*31+SM.z*17|0});SM.anvil.position.set(x+.4,y,z-.4);scene.add(SM.anvil);
```
`smTick` stands Nasir at (SM.x+.4, SM.z+.5) facing the anvil and `wsChip` sparks at (SM.x+.4, y+.95, SM.z-.4); the new anvil face plate is at y+.68 so sparks at +.95 are 0.27 m above it; change `+.95` to `+.72` in smith.js line 30 for exact contact. `smith2.js` draws no anvil (it adds walls, sign, grindstone and trough in `sxBox`), so it needs no change; the smithy interior gets the anvil through step 1 (`smithy:[['anvil','centre',...]]`).

### 4. Not changed on purpose
`house/oort-house.js` (the player's house) already builds its own detailed bed (HOUSE_03, lines 1057 to 1076) and only offers `slot('loft.bed', ...)` for the private pack bed to replace it, so the shareable house already has a proper bed. Use `STAND.make('bed',THREE,{seed})` only for the generic cottage/house rooms from `interiors.js`.

## Knobs and gentle failure
`{stump:false}` for an anvil on a workbench; `seed` for the 4 variants. If `STAND` is missing, `qiStand` returns null and the old paths run, so a missing module never breaks a room. Unknown names throw from `STAND.build` (use `STAND.has(name)` first).

## Tested
`standins.test.js`: every model builds, triangle budget, no NaN, sits on y 0, bbox inside and filling the catalogue size, centred, deterministic per seed, 4 variants cached and different, bed head (-z) taller than foot, anvil horn at +x and hardy and pritchel holes present, stump toggle, THREE mesh with shared material and geometry, unknown name throws. Screenshots checked by eye. Total for all 8 models 3,856 triangles.

## Not done
Not wired (core owns `src/`, `smith.js`, interiors catalogue). Cat, dog, fire and other items stay as they are. Winding of the concave parts was checked by the screenshots, not by an automated test (the test only checks 60 percent of normals face outward). No normal maps or textures, by design.
