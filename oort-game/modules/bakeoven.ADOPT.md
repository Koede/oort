# bakeoven (adopt file: src/adopt/bakeoven.py)
Replaces the Daily Loaf's box oven, box table and five box loaves (base.html "part(GS,LIME[1],scene,BK.x...") with:
- a modelled brick bread oven (dome, arched mouth with trim, iron door, chimney through the shed roof, firewood niche, tool rack, flickering fire, flagstone floor), all procedural, drawn by bkBuild();
- from the private pack (bkPack(), called after pkYards()): Slavic trestle table, breadboards, loaves, rolls, sweet bread, flour bowl, cutting board. Without the pack a box counter stays as stand-in.
Also thins PK_YARD.bakery (pack.js) to sacks and the barrel, since the stove, table and loaves now live in this set. BK position unchanged (rats still spawn there).
Test: OORT_ADOPT=./adopt python3 build.py; node qa/check.js; shots config oort-plan/bakeoven/shots.bakery-orbit.config.js (needs the pack served: chromium flag --allow-file-access-from-files).
Names used: bkO, bkTex, bkBuild, bkPack.

## Indoor oven (added later 27 Nov)
bakeoven.py also hooks wire-enter.js (en2Piece and the build hook, both exact single-match reps): in rooms of kind bakery the Slavic stove ('oven_s') is replaced by the same oven model (bkOvenInt, scale .67, flue trimmed to the room height). Homes and other rooms keep the Slavic stove. Test: node oort-plan/bakeoven/interior-shots.js (forces entry to a fake bakery lot, shoots the oven from four sides).
