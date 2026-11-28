// wire-interiors.js: glue for modules/interiors.js, Quiet House only (kind 'quiet'). Inlined after interiors.js on the "seed the city" line.
// furnish() runs once, at qhBuild time, with private:false so the layout is identical in both builds and never depends on whether the pack has loaded.
// Every item is drawn first from CC0 props (prGeo) or, when that file is missing, a box of the fb size. When the pack is up (PK.ok and PKL.ready) each
// item whose catalogue entry has a pack id is swapped for the pack model; an id the pack lacks keeps the CC0 or box version (per-item fallback).
// Licensed ids are only ever read from INTERIORS.catalogue inside the PK.ok branch.
const QI={built:0,g:null,list:[],up:0,vis:-1,missing:[],
 // guessed names that are not in the private pack, and the pack names that stand in for them (null = no stand-in, use the fb)
 remap:{'@Stool1':'@Stool','decor.board.1':'decor.cutting_board.1','decor.bread.1':'decor.loaf.1','@Anvil1':null,'decor.plate.1':null},
 // fixed things already in the room that furnish() knows nothing about: hearth, cellar hatch with its rug, the larder shelves
 keep:[{x0:-17.0,x1:-15.3,z0:-9.5,z1:-6.5},{x0:-17.0,x1:-13.8,z0:-6.6,z1:-4.5},{x0:-13.9,x1:-10.9,z0:-5.8,z1:-4.5},{x0:-12.7,x1:-10.9,z0:-11.2,z1:-9.0}],
 bed:{x:-11.8,z:-10.1}, // the keeper's bed stays in the north-east corner, head to the wall; furnish()'s own beds are dropped
 geo:{},mats:{}};
const qiHit=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.z0<b.z1&&a.z1>b.z0;
const qiRect=it=>{const q=Math.abs(Math.sin(it.ry||0))>.7,w=q?it.d:it.w,d=q?it.w:it.d;return{x0:it.x-w/2,x1:it.x+w/2,z0:it.z-d/2,z1:it.z+d/2}};
const qiMat=c=>QI.mats[c]||(QI.mats[c]=new THREE.MeshLambertMaterial({color:c}));
const qiBox=(g,w,h,d,x,y,z,col)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),qiMat(col));m.position.set(x,y,z);g.add(m);return m};
const KEYCOL={table:0x8a6a47,tablelong:0x8a6a47,tablesmall:0x8a6a47,chair:0x7d5d3b,stool:0x7d5d3b,cabinet:0x6e5238,chest:0x6e5238,barrel:0x7d5d3b,sack:0xb8a47a,crate:0x8a6a47,crates:0x8a6a47,lampfl:0xd9b25a,rug:0x2c3a6a,bucket:0x7a6a5a};
// proc.bed: a frame and a pillow at the head end (local -z, the wall side)
function qiBed(it){const g=new THREE.Group,w=it.w,d=it.d;qiBox(g,w,.4,d,0,.2,0,0x6e5238);qiBox(g,w*.8,.12,.4,0,.46,-d/2+.3,0xe9e1d0);return g}
function qiBoxFor(it){const g=new THREE.Group,f=it.fb||it;qiBox(g,f.w,f.h,f.d,0,f.h/2,0,KEYCOL[it.key]||0x8a7a62);return g}
async function qiCC0(it){ // CC0 prop by id (fb id for a pack item), scaled to the catalogue size, or null
 const id=it.fb?it.fb.id:it.id;if(id.startsWith('proc.'))return null;if(typeof prGeo!=='function')return null;
 let g=QI.geo[id];if(g===undefined){try{g=QI.geo[id]=await prGeo(id)}catch(e){g=QI.geo[id]=null}}if(!g)return null;
 const b=g.boundingBox,f=it.fb||it,flat=f.h<.2,s=flat?Math.max(f.w,f.d)/Math.max(.01,Math.max(b.max.x-b.min.x,b.max.z-b.min.z)):f.h/Math.max(.01,b.max.y-b.min.y);
 const m=new THREE.Mesh(g,typeof PR!=='undefined'&&PR.mat?PR.mat:qiMat(0xd4d0cc));m.scale.setScalar(s);m.position.y=-b.min.y*s;const w=new THREE.Group;w.add(m);return w}
async function qiMake(it){ // immediate version: proc.bed, CC0 prop, or fb box
 if(it.id==='proc.bed'||(it.fb&&it.fb.id==='proc.bed'))return qiBed(it);
 return(await qiCC0(it))||qiBoxFor(it)}
function qiPlace(o,it){o.position.set(it.x,it.y,it.z);o.rotation.y=it.ry||0;QI.g.add(o)}
async function qiUp(){ // private build: swap each item for its pack model where the pack has it
 QI.up=1;const C=INTERIORS.catalogue;
 for(const r of QI.list){const e=C[r.it.key],p=e&&e.pk;if(!p)continue;let id=p[0];if(id in QI.remap)id=QI.remap[id];
  let w=null;if(id){try{w=await pkThing2(id)}catch(x){w=null}}
  if(!w){if(QI.missing.indexOf(p[0])<0)QI.missing.push(p[0]);continue}
  if(r.it.key==='bed')pkSize(w,1.95,'max');else pkSize(w,p[3],'y');if(r.o)QI.g.remove(r.o);r.o=w;qiPlace(w,r.it)}
 if(QI.missing.length)console.log('[interiors] pack ids missing, fb used:',QI.missing.join(' '))}
function qiBuild(){
 if(QI.built||typeof QH==='undefined'||!QH.on)return;QI.built=1;
 const room={kind:'quiet',x0:QH.X0,x1:QH.X1,z0:QH.Z0,z1:QH.Z1,y:.1,door:{side:'E',c:QH.DZ,w:1.4},seed:INTERIORS.seedOf('quiet',QH.x,QH.z)};
 const res=INTERIORS.furnish(room,{private:false});
 // furnish() knows nothing of the hearth, the hatch, the larder or the bed corner, and it likes a table on the room centre. Move the table set clear of them
 // (the walk from the door to the middle stays open), then drop whatever still sits on a fixed thing.
 const cen={x0:QH.x-.55,x1:QH.x+.55,z0:-8.55,z1:-7.45},C=INTERIORS.catalogue,solid=it=>!it.top&&it.key&&C[it.key]&&!C[it.key].low;
 const bad=r=>QI.keep.some(k=>qiHit(r,k))||qiHit(r,cen),inside=r=>r.x0>=QH.X0+.45&&r.x1<=QH.X1-.45&&r.z0>=QH.Z0+.45&&r.z1<=QH.Z1-.45;
 let items=res.items.filter(it=>it.key!=='bed');
 const t=items.find(it=>/^table/.test(it.key)&&bad(qiRect(it)));
 if(t){const cl=items.filter(it=>Math.hypot(it.x-t.x,it.z-t.z)<1.6),rest=items.filter(it=>cl.indexOf(it)<0&&solid(it));
  for(const[dx,dz]of[[0,-1.7],[0,-1.3],[0,1.6],[-.8,-1.5],[.8,-1.5],[-.8,1.5],[.8,1.5],[0,-2.2]]){
   const ok=cl.every(it=>{if(!solid(it))return true;const r=qiRect(Object.assign({},it,{x:it.x+dx,z:it.z+dz}));return inside(r)&&!bad(r)&&!rest.some(o=>qiHit(r,qiRect(o)))});
   if(ok){for(const it of cl){it.x+=dx;it.z+=dz}break}}}
 items=items.filter(it=>{if(solid(it)&&bad(qiRect(it)))return false;if(!solid(it)&&!it.top&&it.key!=='rug'&&bad(qiRect(it)))return false;return true});
 items=items.filter(it=>!it.top||items.some(o=>/^table/.test(o.key)&&qiHit({x0:it.x-.05,x1:it.x+.05,z0:it.z-.05,z1:it.z+.05},qiRect(o))));
 const bd=C.bed.cc0,bed={id:'proc.bed',key:'bed',x:QI.bed.x,y:.1,z:QI.bed.z,ry:0,h:bd[3],ax:'y',w:bd[1],d:bd[2],src:'proc',fb:{id:'proc.bed',w:bd[1],d:bd[2],h:bd[3]}};items.unshift(bed);
 const blocks=items.filter(it=>solid(it)).map(qiRect);
 // the old table, chairs and bed (boxes): hide them and drop their colliders; the larder, hearth and hatch stay
 if(typeof pkHideBoxes==='function'){pkHideBoxes(-14.35,-12.45,.25,.95,-9.7,-7.2);pkHideBoxes(-12.6,-11.0,.2,1.0,-11.2,-9.5)}
 for(let i=blk.length-1;i>=0;i--){const b=blk[i];if((b.x0===-14.4&&b.x1===-12.4&&b.z0===-9.1&&b.z1===-7.8)||(b.x0===-12.6&&b.x1===-11&&b.z0===-11.1&&b.z1===-9.1))blk.splice(i,1)}
 for(const b of blocks)blk.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,off:false});
 QI.g=new THREE.Group;QI.g.name='interiors.quiet';scene.add(QI.g);QI.res={items,blocks};
 for(const it of items){const r={it,o:null};QI.list.push(r);qiMake(it).then(o=>{if(r.o)return;r.o=o;qiPlace(o,it)})}
 setInterval(qiTick,250)}
function qiTick(){
 try{if(!QI.up&&typeof PK!=='undefined'&&PK.ok&&typeof PKL!=='undefined'&&PKL.ready)qiUp();
  // interior LOD: only drawn while the player is in the house, or close by with the door open
  const v=(qhIn()||(QH.da>.1&&Math.hypot(PL.x-QH.x,PL.z-QH.z)<12))?1:0;if(v!==QI.vis){QI.vis=v;QI.g.visible=!!v}}catch(e){}}
// pkQuiet (pack.js) draws its own table and bed at the old spots: skip those two lists (it still hides the old boxes); wire-interiors places the room's furniture
const qiSkip=list=>list&&list[0]&&(list[0][0]==='@Table2'&&list[0][3]===-13.4||list[0][0]==='prop.bed');
