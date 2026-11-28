// build-pack.mjs: builds the private asset `interior.furniture` (props/interior.furniture.glb) for interiors2.
// Pieces: LOD0 of the Slavic village props that rooms use, plus four mega kit props that had no texture (anvil, grindstone,
// round table, sawhorse, ore barrel) painted with vertex colours per connected part, so they read as iron, stone and wood.
// Run: node build-pack.mjs <slavic.props.glb> <mega/prop dir> <out.glb>   (needs @gltf-transform/core@3 and /functions@3)
// Licence: Slavic set is EmaceArt "Slavic World Free" (personal use); mega kit as in the private pack index. PRIVATE BUILD ONLY.
import {NodeIO} from '@gltf-transform/core';import {prune,dedup} from '@gltf-transform/functions';
const [,,SLAV,MEGA,OUT]=process.argv;
export const SLAVIC_KEEP=`Items_House_Apple_01a Items_House_Apple_01b Items_House_Apple_01c Items_House_Besom_01a Items_House_Bottle_01a Items_House_BredBoard_01a
Items_House_Carrot_01a Items_House_Corn_01a Items_House_Cup_01a Items_House_Firewood_01a Items_House_Spoon_01a Prop_Container_Bag_02a Prop_Container_Bale_01a
Prop_Container_Barrel_01d Prop_Container_Basket_01a Prop_Container_Basket_02 Prop_Container_Basket_03a Prop_Container_Basket_04a Prop_Container_Bowl_01
Prop_Container_Chest_02a Prop_Container_Crate_01a Prop_Container_Crate_02a Prop_Container_Crate_03a Prop_House_Hanger_01b Prop_House_Shelf_01a Prop_House_Shelf_01c
Prop_House_Shelf_01g Prop_House_Shelf_02c Prop_House_Stove_01b Prop_Pillow_01d Prop_Shelf_01b Prop_Stool_01a Prop_Stool_02a Prop_Tabble_01a Prop_Tabble_02a
Prop_Tool_Basket_01 Prop_Tool_Pick_01a Prop_Tool_Stump_02a Prop_Town_AnimalSkin_01b Prop_Town_AnimalSkin_01c Prop_Town_Bed_01a.004 Prop_Town_Bench_01a
Prop_Town_Bench_01b Prop_Vegetable_Basket_02 Prop_Village_Ladder_02a Prop_Village_Whell_01d`.split(/\s+/).map(s=>'slavic.EA03_'+s).concat(
`bowl_metal_01c bowl_wod bowl_wod_2 bowl_wod_powder_01a cauldron_01a cauldron_01d cauldron_soup_01a kettle_01a kettle_empty_01a mug_01a mug_01b mug_02a pan_empty_01a spoon_wooden_02`
 .split(/\s+/).map(s=>'slavic.EA_Items_House_'+s),['slavic.EA_Prop_Hunter_Animal_Trophy_01a','slavic.EA_Prop_Stand_Sheet_01a']);
// mega pieces: [file number, new name, colour rule(part bbox, whole bbox) -> rgb]
// linear colours (glTF vertex colours are linear): iron, oiled wood, dark wood, stone, ore
const IRON=[.045,.05,.055],WOOD=[.2,.11,.05],DARK=[.09,.05,.025],STONE=[.3,.29,.25],ORE=[.08,.065,.055];
const MEGA_KEEP=[
 ['191','mega.anvil.stump',(p,w)=>p.min[1]>w.min[1]+.3*(w.max[1]-w.min[1])?IRON:WOOD],
 ['192','mega.anvil.block',(p,w)=>p.min[1]>w.min[1]+.3*(w.max[1]-w.min[1])?IRON:STONE],
 ['286','mega.grindstone',(p,w)=>{const s=[p.max[0]-p.min[0],p.max[1]-p.min[1],p.max[2]-p.min[2]];return(s[1]>.45&&Math.min(s[0],s[2])<.3&&Math.max(s[0],s[2])>.45)?STONE:WOOD}],
 ['209','mega.table.round',()=>WOOD],
 ['247','mega.sawhorse',(p,w)=>p.max[1]-p.min[1]<.12&&p.min[1]>w.max[1]-.25?DARK:WOOD],
 ['246','mega.barrel.ore',(p,w)=>p.min[1]>w.max[1]-.2?ORE:(p.max[1]-p.min[1]<.12?IRON:WOOD)]];
const io=new NodeIO();const doc=await io.read(SLAV);const scene=doc.getRoot().listScenes()[0];const keep=new Set(SLAVIC_KEEP);let tris=0,kept=[];
for(const n of scene.listChildren()){if(!keep.has(n.getName())){n.dispose();continue}kept.push(n.getName());
 for(const c of n.listChildren()){if(/_LOD[1-9]/.test(c.getName())){c.dispose();continue}const m=c.getMesh();if(m)for(const p of m.listPrimitives()){const i=p.getIndices();tris+=(i?i.getCount():p.getAttribute('POSITION').getCount())/3}}}
const miss=SLAVIC_KEEP.filter(k=>!kept.includes(k));if(miss.length)console.log('missing slavic',miss);
// connected parts of one primitive by shared positions (union-find over the index buffer)
function parts(pos,idx,n){const P=new Int32Array(n).map((_,i)=>i),f=i=>{while(P[i]!==i)i=P[i]=P[P[i]];return i};const key=new Map();
 for(let i=0;i<n;i++){const k=pos.slice(i*3,i*3+3).map(v=>v.toFixed(4)).join(',');if(key.has(k))P[f(i)]=f(key.get(k));else key.set(k,i)}
 for(let t=0;t<idx.length;t+=3){const a=f(idx[t]);P[f(idx[t+1])]=a;P[f(idx[t+2])]=a}return Array.from({length:n},(_,i)=>f(i))}
for(const[num,name,rule]of MEGA_KEEP){const d2=await io.read(`${MEGA}/mega.prop.${num}.glb`);
 const mat=d2.getRoot().listMaterials()[0]||d2.createMaterial();mat.setBaseColorFactor([1,1,1,1]).setRoughnessFactor(.9).setMetallicFactor(0).setBaseColorTexture(null);
 for(const m of d2.getRoot().listMeshes())for(const p of m.listPrimitives()){p.setMaterial(mat);const A=p.getAttribute('POSITION'),n=A.getCount(),pos=A.getArray(),I=p.getIndices(),idx=I?I.getArray():Array.from({length:n},(_,i)=>i);
  tris+=idx.length/3;const lab=parts(pos,idx,n),bb={},W={min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]};
  for(let i=0;i<n;i++){const l=lab[i];const b=bb[l]||(bb[l]={min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]});for(let a=0;a<3;a++){const v=pos[i*3+a];b.min[a]=Math.min(b.min[a],v);b.max[a]=Math.max(b.max[a],v);W.min[a]=Math.min(W.min[a],v);W.max[a]=Math.max(W.max[a],v)}}
  const col=new Float32Array(n*4);const cc={};for(const l in bb)cc[l]=rule(bb[l],W);
  for(let i=0;i<n;i++){const c=cc[lab[i]],sh=.92+.08*((i*2654435761>>>0)%100)/100;col.set([c[0]*sh,c[1]*sh,c[2]*sh,1],i*4)}
  p.setAttribute('COLOR_0',d2.createAccessor().setType('VEC4').setArray(col).setBuffer(d2.getRoot().listBuffers()[0]))}
 const top=d2.getRoot().listScenes()[0].listChildren();top[0].setName(name);
 doc.merge(d2)}
// move merged scenes' roots into the main scene
for(const s of doc.getRoot().listScenes()){if(s===scene)continue;for(const n of s.listChildren()){s.removeChild(n);scene.addChild(n)}s.dispose()}
const bufs=doc.getRoot().listBuffers();for(const a of doc.getRoot().listAccessors())a.setBuffer(bufs[0]);for(const b of bufs.slice(1))b.dispose();
await doc.transform(prune(),dedup());await io.write(OUT,doc);
console.log('pieces',scene.listChildren().length,'tris',tris|0,'->',OUT);
