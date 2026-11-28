# wire-interiors: Quiet House furniture (modules/interiors.js, kind 'quiet')

Glue: `src/wire-interiors.js` (one file, no edits to existing source). Tested in a scratch copy of src/build.py: 0 page errors in the shareable run (cc0 props only) and in the private run (pack loaded).

## build.py: three edits
1. On the existing `rep("// ---------- seed the city ----------",open('/mnt/project-files/oort-engine/adopt/e4-game.js'...` line (the one that inlines temple.js and found.js), insert this between the temple/castle part and `"\n// foundational roll\n"`:
```
+"\n// interiors module\n"+open('/mnt/project-files/oort-game/modules/interiors.js',encoding='utf8').read()+"\n"+open('wire-interiors.js',encoding='utf8').read()
```
   i.e. `...castle.js'...).read()+"\n// interiors module\n"+open(.../interiors.js...).read()+"\n"+open('wire-interiors.js'...).read()+"\n// foundational roll\n"+open('found.js'...`. (A separate `rep` on the seed marker does not work: the marker occurs twice once the other modules are in.)
2. Anywhere before the final `open('kingdom-of-oort.html','w')`:
```
rep("qhRegister();qhBuild();qhActs();","qhRegister();qhBuild();qhActs();qiBuild();")  # interiors (Quiet House)
rep("async function pkQuietSet(list){","async function pkQuietSet(list){if(typeof qiSkip==='function'&&qiSkip(list))return 1;")  # pkQuiet leaves the table and bed to wire-interiors
```
Each matches exactly once. The second makes pack.js skip its own table and bed lists (it returns 1, so pkQuiet still hides the old boxes), so the private build does not draw two tables.

## What it does
- `qiBuild()` (called at the end of qhInit) calls `INTERIORS.furnish` once with `private:false`, so the layout is the same in both builds and does not depend on when the pack finishes loading. Seed: `seedOf('quiet',QH.x,QH.z)`; room box X0..X1, Z0..Z1, y .1, door E at z -8.
- Post-filter (furnish knows nothing of the old fixtures): hearth, cellar hatch with rug, larder shelves and the bed corner are keep-outs; the table set is shifted clear of the room centre (otherwise it sits on it); anything still on a keep-out is dropped. The keeper's bed is always the proc bed at (-11.8,-10.1), head to the north wall; furnish's own beds are dropped.
- Drawing: every item first from CC0 (`prGeo`, needs props.py exec'd and cc0/props served) and, if that file is missing, a box of the `fb` size. `proc.bed` is two boxes (frame, pillow). With PK.ok and PKL.ready each item that has a pack id is swapped for the pack model (`pkThing2`, `pkSize`); a missing id keeps the CC0 or box version and is logged once: `[interiors] pack ids missing, fb used: ...`. Licensed ids are read only in that branch (from `INTERIORS.catalogue[key].pk`).
- Old table, chairs and bed boxes are hidden with `pkHideBoxes` and their two `blk` rects removed; the new colliders (`blocks`) are pushed to `blk`.
- LOD: `QI.g` is visible only when `qhIn()` or the door is open and the player is within 12 m (checked every 250 ms).

## Pack name check (private-pack/index.json plus the node names in prop.merchant.set.glb)
Missing: `@Stool1` (the node is `@Stool`), `@Anvil1` (no anvil in the pack), `decor.plate.1` (no plate), `decor.board.1` (it is `decor.cutting_board.1`), `decor.bread.1` (loaves are `decor.loaf.1..3`, `decor.sweet_bread.*`). Present: `decor.lamp.1`, `decor.lute.1`, `decor.cooked_fish.1`. The glue remaps the three that have a stand-in (`QI.remap`); `@Anvil1` and `decor.plate.1` fall back to the fb. None of the missing ones is placed in the Quiet House layout today. Better to fix the names in modules/interiors.js catalogue (stool `@Stool`, board `decor.cutting_board.1`, bread `decor.loaf.1`) and drop `QI.remap`.

## Known issues
- Chromium and Node give different layouts from the same seed (the module is the same text), so `interiors.test.js` results do not describe what the game shows. Cause not found.
- Scratch build of the current src/build.py throws `Cannot access 'acts' before initialization` at load: `modules/divine.js` (pulled in by e4-game.js) tests `typeof acts` before `const acts` is declared. Not from this change; I worked around it in the scratch HTML only.
