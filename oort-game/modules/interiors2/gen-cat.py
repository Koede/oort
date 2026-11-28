# gen-cat.py: writes catalogue.gen.js (the CAT table inlined into interiors2.js) from measure.json.
# Each entry: key -> pack piece, target height (sets the uniform scale), facing fix, role, and the measured size/surfaces scaled.
# Run: python3 gen-cat.py measure.json catalogue.gen.js
import json,sys,math
M=json.load(open(sys.argv[1]))
IF,MS,DC='interior.furniture','prop.merchant.set','decor.props'
S=lambda n:'slavic.EA03_'+n
S_=lambda n:'slavic.EA_'+n
P2=math.pi/2;PI=math.pi
# key: (asset, node, target height or None for natural, face (yaw so the front looks along +z), role, tier hint)
# role: f floor furniture (collider) | r rug/flat | t small thing (tabletop or floor clutter, no collider) | w wall-hung | s small floor (no collider)
SPEC={
 # beds
 'bed_s':(IF,S('Prop_Town_Bed_01a.004'),.8,-P2,'f'),'bed_m1':(MS,'Bed1',.74,-P2,'f'),'bed_m2':(MS,'Bed2',.72,-P2,'f'),'bed_m3':(MS,'Bed3',.77,0,'f'),'bed_m4':(MS,'Bed4',.72,0,'f'),
 # tables and seats
 'table_s':(IF,S('Prop_Tabble_01a'),.78,0,'f'),'table_s2':(IF,S('Prop_Tabble_02a'),.72,0,'f'),'table_m':(MS,'Table2',.78,0,'f'),'table_m1':(MS,'Table',.76,0,'f'),
 'table_m3':(MS,'Table3',.86,0,'f'),'table_round':(IF,'mega.table.round',.76,0,'f'),'potiontable':(MS,'PotionTable',.85,0,'f'),'counter':(MS,'Cube.001',.9,0,'f'),
 'chair_s':(IF,S('Prop_Stool_02a'),1.0,PI,'f'),'chair_m':(MS,'Chair2',1.0,PI,'f'),'chair_m1':(MS,'Chair1',1.0,PI,'f'),'throne':(MS,'RegalChair',1.5,0,'f'),
 'stool_s':(IF,S('Prop_Stool_01a'),.45,0,'f'),'stool_m':(MS,'Stool',.42,0,'f'),'bench_s':(IF,S('Prop_Town_Bench_01a'),.45,0,'f'),'bench_fur':(IF,S('Prop_Town_Bench_01b'),.45,0,'f'),
 # storage
 'shelf_s':(IF,S('Prop_House_Shelf_01a'),2.0,0,'f'),'shelf_sc':(IF,S('Prop_House_Shelf_01c'),2.0,0,'f'),'platerack':(IF,S('Prop_House_Shelf_01g'),.95,0,'w'),
 'shelf_m':(MS,'Shelf',1.7,0,'f'),'cupboard_m':(MS,'Cube',1.3,0,'f'),'bookshelf_m':(MS,'BookShelf1',1.5,0,'f'),'wardrobe_m':(MS,'Wardrobe',2.0,0,'f'),
 'chest_s':(IF,S('Prop_Container_Chest_02a'),.6,0,'f'),'chest_m':(MS,'SmallChest',.45,0,'f'),
 # hearths and work pieces
 'oven_s':(IF,S('Prop_House_Stove_01b'),2.4,-P2,'f'),'range_m':(MS,'Stove',.85,0,'f'),'forge_m':(MS,'Furnace',3.0,0,'f'),'coals_m':(MS,'FurnaceCoals',.18,0,'r'),
 'anvil':(IF,'mega.anvil.stump',.8,0,'f'),'anvil_b':(IF,'mega.anvil.block',.8,0,'f'),'grindstone':(IF,'mega.grindstone',1.05,0,'f'),'sawhorse':(IF,'mega.sawhorse',.8,0,'f'),
 'orebarrel':(IF,'mega.barrel.ore',.9,0,'f'),'weaprack_m':('prop.armor_rack','prop.armor_rack',1.7,0,'f'),'sword':('prop.swords','prop.sword.3',.95,0,'w'),'armorstand_m':(MS,'ArmorStand',1.7,0,'f'),'stump':(IF,S('Prop_Tool_Stump_02a'),.95,0,'f'),
 'firewood':(IF,S('Items_House_Firewood_01a'),1.05,0,'f'),'sheetstand':(IF,S_('Prop_Stand_Sheet_01a'),1.5,0,'f'),'ladder':(IF,S('Prop_Village_Ladder_02a'),2.2,0,'w'),
 'spearrack':(MS,'FishSpearRack',1.15,0,'f'),'spears':(MS,'FishSpears',1.8,0,'w'),'millsaws':(MS,'MillSaws',.55,0,'w'),
 # containers
 'barrel_s':(IF,S('Prop_Container_Barrel_01d'),.85,0,'f'),'barrel_m':(MS,'Barrel2',.95,0,'f'),'barrel_m1':(MS,'Barrel1',.95,0,'f'),'barrel_m4':(MS,'Barrel4',.9,0,'f'),
 'crate_s1':(IF,S('Prop_Container_Crate_01a'),.6,0,'f'),'crate_s2':(IF,S('Prop_Container_Crate_02a'),.75,0,'f'),'crate_s3':(IF,S('Prop_Container_Crate_03a'),.7,0,'f'),
 'boxes_m':(MS,'Boxes2',.62,0,'f'),'box_m':(MS,'Box1',.55,0,'f'),'supplies_m':(MS,'SuppliesBox2',.5,0,'f'),
 'sack_s':(IF,S('Prop_Container_Bag_02a'),.6,0,'s'),'sack_m':(MS,'Sack2',.55,0,'s'),'sack_m1':(MS,'Sack1',.85,0,'s'),'bag_m':(MS,'SuppliesBag2',.45,0,'s'),
 'bale':(IF,S('Prop_Container_Bale_01a'),.4,0,'s'),'basket_s1':(IF,S('Prop_Container_Basket_01a'),.42,0,'s'),'basket_s2':(IF,S('Prop_Container_Basket_02'),.45,0,'s'),
 'basket_s3':(IF,S('Prop_Container_Basket_03a'),.22,0,'t'),'basket_s4':(IF,S('Prop_Container_Basket_04a'),.42,0,'s'),'vegbasket':(IF,S('Prop_Vegetable_Basket_02'),.4,0,'s'),
 'toolbasket':(IF,S('Prop_Tool_Basket_01'),.6,0,'s'),'bucket_m1':(MS,'Bucket1',.38,0,'s'),'bucket_m2':(MS,'Bucket2',.38,0,'s'),'pot_m1':(MS,'Pot1',.8,0,'s'),'pot_m2':(MS,'Pot2',.6,0,'s'),
 'besom':(IF,S('Items_House_Besom_01a'),1.4,0,'s'),'pick':(IF,S('Prop_Tool_Pick_01a'),.05,0,'t'),
 # wall and soft things
 'hanger':(IF,S('Prop_House_Hanger_01b'),1.0,0,'w'),'trophy':(IF,S_('Prop_Hunter_Animal_Trophy_01a'),.85,0,'w'),
 'stalldiv':(MS,'FencePost2',1.35,0,'f'),'fencepost':(MS,'FencePost1',1.35,0,'f'),'pitchfork':(MS,'SuppliesFrok',1.4,0,'w'),'lantern':(MS,'Lantern1',.28,0,'t'),
 'trough':(IF,S('Prop_Container_Bowl_01'),.35,P2,'f'),'bale_l':(IF,S('Prop_Container_Bale_01a'),.55,0,'f'),'urn':(MS,'Pot3',1.1,0,'f'),'idol_t':(MS,'WoodIdol',.5,0,'t'),
 'cushion':(IF,S('Prop_Pillow_01d'),.1,0,'s'),
 'skin_a':(IF,S('Prop_Town_AnimalSkin_01b'),None,0,'r'),'skin_b':(IF,S('Prop_Town_AnimalSkin_01c'),None,0,'r'),'pillow':(IF,S('Prop_Pillow_01d'),.1,0,'t'),
 # rich floor decor and light
 'lamp_m1':(MS,'Lamp1',2.0,0,'f'),'lamp_m2':(MS,'Lamp2',2.0,0,'f'),'idol':(MS,'WoodIdol',1.1,0,'f'),'obelisk':(MS,'Obelisk',1.5,0,'f'),'plant':(MS,'Tall Plant',1.5,0,'s'),
 'vase_m1':(MS,'Vase1',.7,0,'s'),'vase_m3':(MS,'Vase3',.8,0,'s'),
 # small things (tabletops, shelves, floor clutter)
 'mug_s':(IF,S_('Items_House_mug_01a'),.14,0,'t'),'mug_s2':(IF,S_('Items_House_mug_02a'),.16,0,'t'),'mug_s3':(IF,S_('Items_House_mug_01b'),.15,0,'t'),'cup_s':(IF,S('Items_House_Cup_01a'),.13,0,'t'),
 'mug_d':(DC,'decor.mug.1',.11,0,'t'),'cup_m':(MS,'Cup',.12,0,'t'),'bowl_s':(IF,S_('Items_House_bowl_wod'),.08,0,'t'),'bowl_s2':(IF,S_('Items_House_bowl_wod_2'),.09,0,'t'),
 'flourbowl':(IF,S_('Items_House_bowl_wod_powder_01a'),.09,0,'t'),'bowl_metal':(IF,S_('Items_House_bowl_metal_01c'),.05,0,'t'),'spoon':(IF,S_('Items_House_spoon_wooden_02'),.05,0,'t'),
 'breadboard':(IF,S('Items_House_BredBoard_01a'),.03,0,'t'),'cutboard':(DC,'decor.cutting_board.1',.035,0,'t'),'kettle':(IF,S_('Items_House_kettle_01a'),.26,0,'t'),
 'cauldron':(IF,S_('Items_House_cauldron_01a'),.36,0,'t'),'soup':(IF,S_('Items_House_cauldron_soup_01a'),.42,0,'s'),'pan':(IF,S_('Items_House_pan_empty_01a'),.06,0,'t'),
 'apple_a':(IF,S('Items_House_Apple_01a'),.08,0,'t'),'apple_b':(IF,S('Items_House_Apple_01b'),.08,0,'t'),'apple_c':(IF,S('Items_House_Apple_01c'),.08,0,'t'),
 'carrot':(IF,S('Items_House_Carrot_01a'),.05,0,'t'),'corn':(IF,S('Items_House_Corn_01a'),.07,0,'t'),'bottle_s':(IF,S('Items_House_Bottle_01a'),.34,0,'t'),
 'jug_1':(DC,'decor.jug.1',.36,0,'t'),'jug_2':(DC,'decor.jug.2',.26,0,'t'),'jug_3':(DC,'decor.jug.3',.26,0,'t'),'bottle_1':(DC,'decor.bottle.1',.3,0,'t'),'bottle_2':(DC,'decor.bottle.2',.3,0,'t'),
 'loaf_1':(DC,'decor.loaf.1',.12,0,'t'),'loaf_3':(DC,'decor.loaf.3',.12,0,'t'),'roll_1':(DC,'decor.roll.1',.08,0,'t'),'roll_2':(DC,'decor.roll.2',.08,0,'t'),'roll_3':(DC,'decor.roll.3',.08,0,'t'),
 'sweet_1':(DC,'decor.sweet_bread.1',.09,0,'t'),'sweet_2':(DC,'decor.sweet_bread.2',.09,0,'t'),'fish_1':(DC,'decor.cooked_fish.1',.06,0,'t'),'fish_2':(DC,'decor.cooked_fish.2',.06,0,'t'),
 'fillet':(DC,'decor.fish_fillet.1',.025,0,'t'),'book_flat':(DC,'decor.book.1',.035,0,'t'),'scroll':(DC,'decor.scroll.1',.045,0,'t'),'crystal':(DC,'decor.crystal_ball.1',.16,0,'t'),
 'lute':(DC,'decor.lute.1',.62,0,'t'),'lute_2':(DC,'decor.lute.2',.62,0,'t'),'purse':(DC,'decor.coin_purse.1',.12,0,'t'),'candle':(DC,'decor.lamp.1',.2,0,'t'),'smallsack':(DC,'decor.sack.1',.32,0,'t'),
 'jar_m':(MS,'JarGlass',.24,0,'t'),'bottle_m1':(MS,'Bottle1',.22,0,'t'),'bottle_m2':(MS,'Bottle2',.16,0,'t'),'potions':(MS,'Potions',.26,0,'t'),'flask':(MS,'BurnerFlask',.26,0,'t'),
 'vase_m2':(MS,'Vase2',.36,0,'t'),'hammer':(MS,'Hammer',.06,0,'t'),'saw':(MS,'Saw',.04,0,'t'),'pan_m':(MS,'Pan1',.12,0,'t'),'food':(MS,'Food',.04,0,'t'),'potsoup_m':(MS,'Pot',.24,0,'t'),
}
for i in range(2,10):SPEC['book_%d'%i]=(DC,'decor.book.%d'%i,.2,0,'t')
out={}
for k,(a,n,h,face,role) in SPEC.items():
    m=M.get(n)
    if not m: sys.exit('missing '+n)
    sx,sy,sz=m['size'];s=1.0 if h is None else h/max(sy,1e-3)
    # footprint in the front frame (after the facing turn): a quarter turn swaps x and z
    q=abs(math.sin(face))>.5;w,d=(sz*s,sx*s) if q else (sx*s,sz*s)
    def rot(x0,x1,z0,z1):
        # rotate the rect by face about y (x'=x cos+z sin, z'=-x sin+z cos)
        c,sn=round(math.cos(face)),round(math.sin(face));pts=[(x*c+z*sn,-x*sn+z*c) for x in(x0,x1) for z in(z0,z1)]
        xs=[p[0] for p in pts];zs=[p[1] for p in pts];return min(xs),max(xs),min(zs),max(zs)
    surf=[]
    for y,x0,x1,z0,z1 in m['surf']:
        a0,a1,b0,b1=rot(x0*s,x1*s,z0*s,z1*s);surf.append([round(y*s,3),round(a0,3),round(a1,3),round(b0,3),round(b1,3)])
    pid=('@'+n) if a==MS else n
    out[k]={'a':a,'id':pid,'s':round(s,4),'f':round(face,4),'w':round(w,3),'d':round(d,3),'h':round(sy*s,3),'r':role,'sf':surf}
js='// generated by gen-cat.py from measure.json: do not edit by hand\nconst CAT='+json.dumps(out,separators=(',',':'))+';\n'
open(sys.argv[2],'w').write(js);print(len(out),'entries',len(js),'bytes')
