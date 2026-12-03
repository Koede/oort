// ---- adopt: upfloors (modules/upfloors.i2.js, spliced into interiors2.js before `const INT=`): rooms for the upper storeys of shops and inns ----
// guest: an inn's guest room (beds, a bedside table, a chest, a washing bucket). store: a storeroom or loft (sacks, barrels, crates, shelves, a ladder).
// Living quarters and workrooms reuse the existing 'house', 'mason' and 'office' programs.
KINDS.push('guest','store');Object.assign(TIER,{guest:1,store:1});
PAL.guest={wall:0xe6dcc4,floor:0x7a5a3a,beam:0x4a3a28,trim:0x8a7660};
PAL.store={wall:0xc8b48c,floor:0x6a5238,beam:0x4a3a28,trim:0x7a6650};
P.guest=C=>{const a=C.Wi*C.Di;bedroom(C,a>40?3:a>27?2:1);
 tableSet(C,'table_s2',['stool_s'],{seats:[1,1],tops:MUGS(C).concat(['candle','jug_1','bowl_s','book_flat']),nTop:[2,3],margin:.5});
 const ch=onWall(C,T2(C)?'chest_m':'chest_s',{walls:['left','right','front','back'],opt:1});if(ch)onTop(C,ch,['pillow','basket_s3','candle'],[0,2]);
 if(T2(C)){const w=onWall(C,'wardrobe_m',{walls:['left','right','back'],clear:.6,opt:1});if(w)onTop(C,w,['basket_s3','smallsack'],[0,1])}
 near(C,null,['bucket_m1','basket_s2','besom'],[1,2]);hang(C,'hanger',{y:.95});const l=inCorner(C,'lamp_m1',{opt:1,anyWin:1});if(l)light(C,l.u,l.v,1.8,0xffd08a,.5,6);
 if(C.chance(.5))rug(C,C.pick(['skin_a','skin_b']),0,0,C.R()<.5?0:HP);light(C,0,0,2.0,0xffcf8a,.4,7)};
P.store=C=>{for(let i=0;i<2;i++){const s=onWall(C,i?'shelf_m':'cupboard_m',{walls:['left','right','back'],clear:.5,opt:1});if(s)onTop(C,s,JARS(C).concat(['smallsack','basket_s3','bowl_metal']),[3,6],'shelves')}
 near(C,null,['sack_m','sack_m1','sack_s','bag_m','bale'],[5,8]);near(C,null,['barrel_s','barrel_m','barrel_m1','crate_s2','crate_s3','boxes_m'],[4,6]);near(C,null,['crate_s1','box_m','supplies_m','vegbasket','basket_s1'],[2,4]);
 hang(C,'ladder',{y:0,walls:['left','right','back']});const wb=onWall(C,'table_s2',{walls:['left','right','back'],clear:.5,opt:1});if(wb)onTop(C,wb,['scroll','candle','mug_s','book_flat'],[1,2]);hang(C,'hanger',{y:.95});light(C,0,0,2.0,0xffd9a0,.35,7)};
