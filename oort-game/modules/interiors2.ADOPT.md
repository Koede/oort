# interiors2: furniture and interiors overhaul (ADOPT for the core thread)

Private build only. Every piece comes from Forest's private pack. Forest's decisions:
- **Lived-in**: furniture plus everyday clutter such as cups, books and laundry, so each room tells who lives there.
- **Mix by wealth**: poor homes and cove shacks use the rough Slavic set; richer houses and shops use the brighter merchant-set pieces.

## Files
| file | what |
|---|---|
| `modules/interiors2.js` | Layout engine and catalogue (153 keys). Global `INTERIORS2`; under node it uses `module.exports`. |
| `modules/interiors2.test.js` | `node modules/interiors2.test.js` should print "all 694201 checks pass over 2880 rooms". |
| `modules/interiors2/wire-enter2.js` | Replaces `src/wire-enter.js`. Same globals: ENF, EN, enFrame, enKeeper, window.__EN. |
| `modules/interiors2/wire-interiors2.js` | Replaces `src/wire-interiors.js` for the Quiet House. Same globals: QI, qiBuild, qiTick, qiSkip, qiMake, qiPlace. |
| `private-pack/props/interior.furniture.glb` | 68 pieces, 24k triangles, 2.0 MB: 62 Slavic props plus 6 painted mega-kit pieces (anvil stump and block, grindstone, round table, sawhorse, ore barrel). |
| `private-pack/index.d/interior.furniture.json` | Index entry with `children` list. |
| `modules/interiors2/preview.html` | Headless preview of rooms. See "Preview" below. |
| `modules/interiors2/{build-pack.mjs,measure.mjs,gen-cat.py,assemble.py}` | Tools that regenerate the pack, measurements and catalogue. |

## Steps
1. **build.py**
   - Inline `modules/interiors2.js` immediately after `enter.js`.
   - Swap `src/wire-enter.js` for `modules/interiors2/wire-enter2.js`, at the same spot (the "\n// foundational roll\n" anchor).
   - Swap `src/wire-interiors.js` for `modules/interiors2/wire-interiors2.js`. Keep `qhRegister();qhBuild();qhActs();qiBuild();` as it is.
   - The `pkQuietSet` hook keeps calling `qiSkip`.
2. **mkpack.py**
   - Load `index.d/interior.furniture.json` like `animals-rigged.json`:
     ```python
     extra += [json.load(open(P+'index.d/interior.furniture.json'))]
     ```
     The file holds one asset entry (a dict), so it is wrapped in a list here.
   - Add `'interior.furniture'` to `want`.
   - `prop.swords`, `prop.armor_rack`, `prop.merchant.set` and `decor.props` are already in `want`.
   - `INTERIORS2.assets()` returns exactly these five assets, and the tests check that.
3. **Lot data (optional; the glue already guesses):**
   - `L.tier` (0 poor, 1 middling, 2 rich) overrides the guess.
   - Without it, the guess works like this:
     - Cove, shanty and Tidewrack lots are tier 0.
     - Villas and manors are tier 2.
     - Homes get a seeded tier that is richer nearer the Town Hall.
     - Shops use their kind's default: shack, cottage and stable 0; house, quiet, mason and granary 1; the others 2.
   - The story comes from the lot worker's job: fisher, hunter, farmer, laundry, scholar or carpenter. A lot with `L.eid==='mill'` gets story 'mill'.
4. Rebuild and walk into a cove shack, a home near the Town Hall, the smithy, the bakery, the tavern and the Quiet House.
   - If a pack id is missing, the console logs `[interiors2] pack id missing, box used: <id>` and that piece is drawn as a plain box.

## Contract kept
- Door positions and room footprints are unchanged. Rooms take ENTER's own room box, so the "Overhaul building exteriors" thread is not affected.
- In every room, the door apron and a short corridor stay clear, and at least 92 percent of the floor is reachable from the door. enter.js re-floods to check this.
- Each room has at most 3 point lights: the hearth or forge glow plus lamps.
- Layouts are seeded per lot and deterministic.

## Town Hall loft quarters: extra lived-in clutter
The walkability thread owns the loft layout, so this is only an addition to `PKD` in `src/pack.js`. It uses the existing slots and the same row format: `[asset, node, size, where, level, dx, dz, turn]`. Every id is in `interior.furniture` or `decor.props`.
```js
 ['interior.furniture','slavic.EA_Items_House_mug_01b',.12,'loft.desk',0,-.35,.15,.4],
 [null,'decor.book.6',.22,'loft.desk',0,-.05,-.2,1.2],[null,'decor.scroll.1',.25,'loft.desk',0,.05,.2,.2],
 ['interior.furniture','slavic.EA03_Items_House_Cup_01a',.1,'loft.bedside',0,-.12,.1],
 [null,'decor.book.2',.22,'loft.chest',0,-.15,0,.5],[null,'decor.book.7',.22,'loft.chest',0,.15,.05,-.3],
 ['interior.furniture','slavic.EA03_Prop_Pillow_01d',.55,'loft.chest',0,0,0,.2],
 ['interior.furniture','slavic.EA03_Prop_House_Hanger_01b',1.7,'loft.wardrobe',0,1.0,.1,0],
 ['interior.furniture','slavic.EA03_Prop_Container_Basket_03a',.4,'loft.wardrobe',0,-.9,.25,.4],
```
- If a slot does not take `level 0` as its top, drop the level.
- Check the hanger for clearance in front of the wardrobe and move it if the slot frame differs.

## Preview
1. Serve a folder that holds three.min.js, GLTFLoader.js, enter.js, interiors2.js, preview.html, and the five glb files under `pp/`.
2. Open `preview.html?rooms=smithy:7.5:6.5:9:2:scholar,shack:5:5:12:0:fisher&t=520`. Each room spec is `kind:W:D:seed:tier:story`.
3. The page draws two tiles per room: a cutaway from above and the view from the doorway. When it finishes, `window.INFO` holds the reach and the missing ids.

Screenshots are in `shots/interiors2/`.
