# Model QA, 26 Nov 2026 (private pack in the game)

Method: every model in oort-assets/private-pack/index.json (plus index.d/animals-rigged) was rendered with the game's own GLB reader (pack.js) under the game's lights in a contact sheet (front, side and three-quarter views; idle, walk and work clips). The wired ones were then checked in game in headless Chromium (software GL, seed 20261126). No GPU, so frame rate is not measured.

## Fixed (src/pack.js, src/mkpack.py)
1. **Near-black townsfolk.** char.body.male/female are the paladin's bare undersuit (no face, dark purple cloth, sampled from the knight atlas). char.hero.* is full plate. The 14 nearest townsfolk were wearing them, so masons and bakers read as black mannequins or knights. The materials, textures and alpha load correctly, so this was the wrong model choice, not a loading bug. Now townsfolk keep their seeded OortNPC class figures. Wardens wear Hoplite Chan or a plate knight (seeded per warden), and Selvari wears her own model.
2. **Cat faced sideways** (authored facing +X): turned -90 degrees. **Rats walked backwards** (Rat1-3 face -Z): turned 180 degrees. PK_FACE in pack.js holds per-model facing fixes.
3. **Skinned bounds**: pkBox now skins a sample of vertices instead of using bone 0 only. Character and animal sizes are unchanged (checked), and recentring is now correct for any future rig.
4. **Crown Chest coins**: prop.coin.heap is a 3 m scatter of coins, so shrinking it to 45 cm left 1 cm specks. It is replaced by prop.purse.pile at purse size (0.45 m) with its own spill.
5. **Unused furniture and props wired in (Forest's ask)**:
   - pkYards: a cluster at each working place, on free ground 6 m or more from its anchor, off fields and building lots, and solid to walkers and the player. Mason's yard: Table3 with Hammer and Saw, Boxes2, Barrel2, Bucket2, SuppliesBag1. Sawpit: MillTable, MillSaws, Barrel3, SuppliesBox2. Bakery: Stove, Table1 with loaf.3, roll.1, roll.3 and sweet_bread.2, two Sack1, prop.barrel. Mill: Sack1, two Sack2, SuppliesBag2, Boxes1. Fields: Well, Bucket1, SuppliesFrok. Smithy, once Nasir arrives: WeaponRack, Barrel4, the Blacksmithing sign from the mining kit, SuppliesBox1.
   - pkQuiet (Quiet House interior): Table2 with two Chair2, a mug and a roll in place of the box table. prop.bed for Hesper's bed. 15 pack jars, pots, bottles and jugs on the larder shelves. Barrel1-5, sacks and a supplies bag in the root cellar. The procedural boxes are hidden only when the pack set loads (pkHideBoxes finds them by position in the instanced mesh H).

## Second pass (19:41): more of the pack in use (QA-PACK-USAGE A1 to A8)
- Selvari: the pack model at every distance (Forest's pick). Guards: male and female plate armour by the warden's seeded sex. Hoplite Chan only for the army's captain (a.captain); the build thread is asked to create her as one named NPC.
- Street lamps: the merchant Lamp2 stand replaces every post-and-box lamp, including ones added later by paving (instanced).
- Smithy: brick Furnace in place of the box forge, Table3 workbench with a sword, Gladius and Katana, and an ArmorStand.
- Tools in hand: the mining-kit pickaxe, hammer, axe and saw (sickle and baker's peel stay procedural).
- Ground cover: 300 mushrooms, ferns, daisies, blue tulips, flowers, tufts, bushes and stones round the trees (120 in low-spec).
- Coin heap back by the Crown Chest at coin size. Crystal ball and books on the Quiet House table.
- Heaps (A5) stay with polish.js, whose stock-driven stacks are better than any pack match. Fish goods wait for a fish trade.

## Checked and fine
Hoplite Chan (height 1.7 m, her own clips mapped), plate knights, Selvari (alpha hair and skirt look right, 8 clips play). Rigged horse, deer, dog, chicken, tiger and penguin face +Z, and their idle, walk, run, eat and sleep clips play. The birds' flap clip plays. Chest open/close and coin spin clips play. Armour rack, spears, mining kit, quarry rocks (5 stages), seasonal trees and the bed are fine. Colour pipeline: textures decode as sRGB with a 1.45 boost on linear output. I tried a gamma-correct variant and it washed wood pink (chest) and flattened the armour, so the current look stays.

## Known, not fixed
- Townsfolk figures: the procedural NPCs have no pack clips. Their work poses come from hiPose, which is not my code.
- Two Selvari looks: the procedural one (blue hair, white coat) and the pack one (pink hair, black dress) swap at 60 m. Forest should pick which is canon. The Figma sheet supersedes both.
- prop.chest.kit renders white (its textures are missing from the GLB). Unused.
- village.mega.kit is untextured (known, off). village.slavic.* is too heavy (361k tris). Both unused.
- Trees: 300 seasonal trees cost about 290k triangles with no LOD (audit item 3).
- Unused and fine to stay unused for now: tiger, penguin, leviathan (needs the sea), fish (needs fish.swim.js and the fishing work), nature/forest/cozy/lowpoly/mushroom/crystal/snow/winter kits and seasonal rocks (seasons milestone), quarry.ore (ore chain), swords and weapons.rpg (forge stock), castle.stonewall (castle).
- Merchant-set pieces still unused: Bed1-4, Campfire1-4, CampTent*, Hut, Lamp1/2, Lantern1, LanternString*, Furnace*, Obelisk, PotionTable, Potions, BurnerFlask, TrainingDummy, Glaves, SignBoard, SmallChest, Table, Chair2 (outside the Quiet House), FishSpearRack and FishSpears (fishing), FarmPlants, FencePost1-5, Well Water. decor: crystal_ball, book.2/4/6/7/9, lute.2/3, fish_fillet, cooked_fish.1/2. Town Hall swaps are listed for the walkability thread, which owns that layout (sent 19:10).
- Enterable buildings today: the Town Hall (oort-house.js, pack bed, wardrobe, chairs, shelves and decor already in; more swaps proposed) and the Quiet House (now pack furniture). Other businesses are brick shells you cannot enter, so they get the yard clusters above.

## Publishing
Built and tested from oort-game/src at 19:17. The live private artifact had meanwhile been published (19:16) from a source outside oort-game/src that inlines the procedural kit "Oort models v1.0", so I did not overwrite it. The main build thread was asked to rebuild from src and publish with pack/index.json and pack/props/prop.barrel.glb.json.
Debug hook: window.__pk exposes PK, PKL, pkGet, pkPart, pkBox, pkFig and pkPlay for tests.
