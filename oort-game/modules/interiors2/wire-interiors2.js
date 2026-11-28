// wire-interiors2.js: the Quiet House interior with modules/interiors2.js. Replaces src/wire-interiors.js (same globals the build
// already hooks: QI, qiBuild, qiTick, qiSkip, qiMake, qiPlace). Inlined after interiors2.js on the "seed the city" line.
// The room is laid out once at qhBuild time (kind 'quiet': Hesper Lowe's lived-in seer's cottage) around the fixed things
// (hearth, cellar hatch and rug, larder shelves, her bed, and the middle the visiting diviners walk to), then drawn with the pack.
const QI={built:0,g:null,list:[],vis:-1,missing:[],
 keep:[{x0:-17.0,x1:-15.3,z0:-9.5,z1:-6.5},{x0:-17.0,x1:-13.8,z0:-6.6,z1:-4.5},{x0:-13.9,x1:-10.9,z0:-5.8,z1:-4.5},{x0:-12.7,x1:-10.9,z0:-11.2,z1:-9.0}],
 bed:{x:-11.8,z:-10.1},geo:{},mats:{}};
const qiMat=c=>QI.mats[c]||(QI.mats[c]=new THREE.MeshLambertMaterial({color:c}));
function qiBoxFor(it){const f=it.fb||{w:.5,d:.5,h:.5},g=new THREE.Group,m=new THREE.Mesh(new THREE.BoxGeometry(f.w,f.h,f.d),qiMat(it.role==='f'?0x8a6a47:0xb89a6a));m.position.y=f.h/2;g.add(m);return g}
async function qiMake(it){let o=null;if(it.id&&typeof PK!=='undefined'&&PK.ok&&typeof pkThing2==='function'){try{o=await pkThing2(it.id)}catch(e){o=null}}
 if(o){pkSize(o,it.h,it.hmax?'max':'y');return o}if(it.id&&QI.missing.indexOf(it.id)<0)QI.missing.push(it.id);return qiBoxFor(it)}
function qiPlace(o,it){o.position.set(it.x,it.y,it.z);o.rotation.y=it.ry||0;QI.g.add(o)}
function qiBuild(){
 if(QI.built||typeof QH==='undefined'||!QH.on)return;QI.built=1;
 const cen={x0:QH.x-.55,x1:QH.x+.55,z0:-8.55,z1:-7.45}; // the middle stays open: visiting diviners stand there
 const room={kind:'quiet',x0:QH.X0,x1:QH.X1,z0:QH.Z0,z1:QH.Z1,y:.1,door:{side:'E',c:QH.DZ,w:1.4},seed:INTERIORS2.seedOf('quiet',QH.x,QH.z),tier:1,story:'scholar',
  keep:QI.keep.concat([cen]),windows:[]};
 const res=INTERIORS2.furnish(room,{wallT:.4});
 // Hesper's bed in the north-east corner, head to the north wall (prop.bed, sized by its longest side as before)
 const items=[{key:'bed',id:'prop.bed',a:'prop.bed',x:QI.bed.x,y:.1,z:QI.bed.z,ry:0,h:1.95,hmax:1,role:'f',fb:{id:'proc.box',w:1.0,d:2.0,h:.6}}].concat(res.items);
 // the old table, chairs and bed (boxes): hide them and drop their colliders; the larder, hearth and hatch stay
 if(typeof pkHideBoxes==='function'){pkHideBoxes(-14.35,-12.45,.25,.95,-9.7,-7.2);pkHideBoxes(-12.6,-11.0,.2,1.0,-11.2,-9.5)}
 for(let i=blk.length-1;i>=0;i--){const b=blk[i];if((b.x0===-14.4&&b.x1===-12.4&&b.z0===-9.1&&b.z1===-7.8)||(b.x0===-12.6&&b.x1===-11&&b.z0===-11.1&&b.z1===-9.1))blk.splice(i,1)}
 blk.push({x0:-12.4,x1:-11.2,z0:-11.1,z1:-9.1,off:false});for(const b of res.blocks)blk.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,off:false});
 QI.g=new THREE.Group;QI.g.name='interiors2.quiet';scene.add(QI.g);QI.res={items,blocks:res.blocks};
 for(const it of items){if(it.key==='light'){const l=new THREE.PointLight(it.light.color,it.light.i,it.light.d,1.6);l.position.set(it.x,it.y,it.z);QI.g.add(l);continue}
  const r={it,o:null};QI.list.push(r)}
 setInterval(qiTick,250)}
let qiDrawn=0;
async function qiDraw(){qiDrawn=1;for(const r of QI.list){const o=await qiMake(r.it);r.o=o;qiPlace(o,r.it)}if(QI.missing.length)console.log('[interiors2] Quiet House pack ids missing, box used:',QI.missing.join(' '))}
function qiTick(){
 try{// draw once the pack is up (or after 6 s without it, as boxes)
  if(!qiDrawn&&((typeof PK!=='undefined'&&PK.ok&&typeof PKL!=='undefined'&&PKL.ready)||performance.now()>6000))qiDraw();
  // interior LOD: only drawn while the player is in the house, or close by with the door open
  const v=(qhIn()||(QH.da>.1&&Math.hypot(PL.x-QH.x,PL.z-QH.z)<12))?1:0;if(v!==QI.vis){QI.vis=v;QI.g.visible=!!v}}catch(e){}}
// pkQuiet (pack.js) draws its own table and bed at the old spots: skip those two lists (it still hides the old boxes); this file places the room's furniture
const qiSkip=list=>list&&list[0]&&(list[0][0]==='@Table2'&&list[0][3]===-13.4||list[0][0]==='prop.bed');
