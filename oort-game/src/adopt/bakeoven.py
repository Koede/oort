# bakeoven: the Daily Loaf bakery gets a modelled brick bread oven (dome, arched mouth with voussoirs, iron door, chimney,
# firewood niche, tool rack, wood-fire glow), a real table and real bread from the private pack.
# The old box oven, box table and five box loaves (base.html, "part(GS,LIME[1],scene,BK.x...") are replaced.
# Pack models: Slavic/merchant table, breadboards, loaves, rolls, sweet bread, baskets (all already in the private pack).
# Without the pack the oven still stands (it is procedural) and a box counter with box loaves stands in for the table.
JS = r'''
// ---------- the Daily Loaf: brick bread oven, table and bread (adopt/bakeoven.py) ----------
var bkO={g:null,flames:[],coals:[],fb:null,fi:null,ik:'',done:0,fire:null,t:0};
function bkTex(kind,rx,ry){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let sd=kind==='brick'?11:kind==='stone'?5:9;const R=()=>(sd=sd*16807%2147483647)/2147483647;
 if(kind==='brick'){g.fillStyle='#d9ceb4';g.fillRect(0,0,256,256);const rows=8,bh=256/rows,bw=64;
  for(let r=0;r<rows;r++){const off=r%2?bw/2:0;for(let x=-bw;x<256;x+=bw){const t=R(),k=R();g.fillStyle='rgb('+(168+t*46|0)+','+(88+t*40|0)+','+(58+t*28|0)+')';g.fillRect(x+off+2,r*bh+2,bw-4,bh-4);
    if(k>.7){g.fillStyle='rgba(60,30,15,.18)';g.fillRect(x+off+2,r*bh+bh*.55,bw-4,bh*.4)}}}}
 else if(kind==='stone'){g.fillStyle='#a8a190';g.fillRect(0,0,256,256);let y=0;while(y<256){const h=34+R()*24;let x=-R()*40;while(x<256){const w=46+R()*52,t=R();g.fillStyle='rgb('+(150+t*40|0)+','+(142+t*36|0)+','+(126+t*30|0)+')';g.fillRect(x+2,y+2,w-4,h-4);x+=w}y+=h}}
 else if(kind==='glow'){const q=g.createRadialGradient(128,170,6,128,150,130);q.addColorStop(0,'#fff0a0');q.addColorStop(.28,'#ffa22e');q.addColorStop(.7,'#b83a10');q.addColorStop(1,'#3a1006');g.fillStyle=q;g.fillRect(0,0,256,256)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=4;return t}
var bkM={};
function bkMat(kind,n,c){const k=kind+(n?n.join(','):'')+(c||'');return bkM[k]||(bkM[k]=kind==='bas'?new THREE.MeshBasicMaterial({color:c}):kind==='glow'?new THREE.MeshBasicMaterial({map:bkTex('glow')}):new THREE.MeshLambertMaterial(c!=null?{map:bkTex(kind,n[0],n[1]),color:c}:{map:bkTex(kind,n[0],n[1])}))}
function bkKit(G0){const K={G0,wood:lam(TIMBER),wood2:lam(0x6b4f33),iron:lam(0x34353d),lime:lam(0xe6dcc6),bas:c=>bkMat('bas',0,c),brick:n=>bkMat('brick',n),stone:n=>bkMat('stone',n,0xfff0dc)};
 K.M=(geo,mat,x,y,z,sx,sy,sz,ry,rx,rz)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);if(sx!=null)o.scale.set(sx,sy,sz);if(ry)o.rotation.y=ry;if(rx)o.rotation.x=rx;if(rz)o.rotation.z=rz;G0.add(o);return o};return K}
// the oven proper (plinth, niche, dome, arched mouth, door, flue, fire). I=1: the indoor one, flue ends at height H under the ceiling
function bkOven(K,I,H){const {G0,wood,wood2,iron,lime,bas,brick,stone,M}=K,flames=[],coals=[];
 // stone plinth, firewood niche, hearth slab
 M(GB,stone([3,1]),0,.45,.1,2.5,.9,2.6);
 M(GB,stone([3,1]),0,.95,.2,2.72,.1,2.9);
 {const sh=new THREE.Shape;sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(.5,.3);sh.absarc(0,.3,.5,0,Math.PI,false);sh.lineTo(-.5,0);
  const gm=new THREE.ExtrudeGeometry(sh,{depth:.04,bevelEnabled:false});M(gm,bas(0x1c130e),0,.05,1.405);
  for(let r=0;r<3;r++)for(let k=0;k<(r?2:3);k++){M(GC,k%2?wood:wood2,-.3+k*.3+(r?.15:0),.12+r*.17,1.52,.085,.62,.085,0,0,Math.PI/2);}
  for(let k=0;k<5;k++){const l=M(GC,wood2,-.22+k*.12,.16,1.5,.06,.28,.06,0,Math.PI/2,0);l.rotation.z=.1*(k%3-1)}}
 // the dome (a hemisphere of brick, lime plaster band at its foot)
 const dome=M(new THREE.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI/2),brick([7,2.4]),0,1.0,-.25,1.24,1.38,1.22);
 M(new THREE.TorusGeometry(1,.06,6,40),lime,0,1.03,-.25,1,1,1,0,Math.PI/2,0).scale.set(1.24,1.22,1);
 M(GS,lime,0,2.38,-.25,.1,.1,.1);
 // vestibule: a brick front with the arched mouth, carries the chimney
 const sh=new THREE.Shape;sh.moveTo(-.75,0);sh.lineTo(.75,0);sh.lineTo(.75,1.0);sh.lineTo(-.75,1.0);sh.lineTo(-.75,0);
 const hole=new THREE.Path;hole.moveTo(-.39,0);hole.lineTo(.39,0);hole.lineTo(.39,.42);hole.absarc(0,.42,.39,0,Math.PI,false);hole.lineTo(-.39,0);sh.holes.push(hole);
 const vg=new THREE.ExtrudeGeometry(sh,{depth:.9,bevelEnabled:false});const vm=M(vg,brick([1.5,1]),0,1.0,.3);
 M(GB,lime,0,2.03,.75,1.62,.08,1.04); // coping slab
 // arch trim: alternating voussoir blocks round the mouth, jamb blocks down the sides
 for(let i=0;i<9;i++){const a=i*Math.PI/8,R=.48;M(GB,i===4?lime:lam(i%2?0xc9774d:0xb4623e),Math.cos(a)*R,1.0+.42+Math.sin(a)*R,1.23,.15,.14,.07,0,0,a-Math.PI/2)}
 for(const sx of[-1,1])for(let k=0;k<3;k++)M(GB,lam(k%2?0xc9774d:0xb4623e),sx*.48,1.0+.07+k*.14,1.23,.14,.14,.07);
 // mouth interior: dark vault, glowing back wall, coals, flames
 M(GB,bas(0x2a0f08),0,1.37,.62,.8,.8,.06);
 M(GQ,bkMat('glow'),0,1.37,.69,.76,.72,1);
 M(GB,bas(0x14090a),0,1.46,.8,.8,.04,.4);
 M(GB,lam(0x4a2410),0,1.025,.9,.78,.05,.5);
 for(let k=0;k<7;k++){const c=M(GS,new THREE.MeshBasicMaterial({color:k%2?0xff6a1a:0xffa43a}),-.28+k*.093,1.06,.85+(k%3)*.1,.07,.045,.07);coals.push(c)}
 for(let k=0;k<3;k++){const f=M(GK,bas([0xffd34a,0xff8a2a,0xffb23a][k]),-.2+k*.2,1.28,.86+(k===1?.08:0),.1,.4,.1);f.userData.bf=[1,.85+.15*k,.5+k*1.7];flames.push(f)}
 M(GC,lam(0x2a1a12),.05,1.1,.95,.05,.5,.05,0,0,Math.PI/2).rotation.y=.4;
 // iron door standing open on its left hinge: arched plate, rivets, ring handle
 {const ds=new THREE.Shape;ds.moveTo(0,0);ds.lineTo(.84,0);ds.lineTo(.84,.44);ds.absarc(.42,.44,.42,0,Math.PI,false);ds.lineTo(0,0);
  const dp=new THREE.Group;dp.position.set(-.43,1.0,1.28);dp.rotation.y=-1.35;G0.add(dp);
  const dm=new THREE.Mesh(new THREE.ExtrudeGeometry(ds,{depth:.04,bevelEnabled:false}),iron);dp.add(dm);
  for(let k=0;k<8;k++){const a=k*Math.PI/7,r=new THREE.Mesh(GS,lam(0x55565e));r.position.set(.42+Math.cos(a)*.34,.44+Math.sin(a)*.34,.05);r.scale.setScalar(.022);dp.add(r)}
  const h=new THREE.Mesh(GTo,lam(0x8a8a90));h.position.set(.66,.3,.06);h.scale.set(.05,.05,.05);dp.add(h);
  const v=new THREE.Mesh(GB,bas(0x14090a));v.position.set(.42,.62,.045);v.scale.set(.3,.045,.02);dp.add(v);
  const hg=new THREE.Mesh(GC,iron);hg.position.set(0,.2,.03);hg.scale.set(.03,.08,.03);dp.add(hg)}
 // iron lintel bar above the mouth
 M(GB,iron,0,2.0,1.26,1.2,.05,.05);
 // chimney: tapering hood, square flue, capped top (rises through the shed roof)
 M(new THREE.CylinderGeometry(.2,.62,.6,4,1),brick([1,1]),0,2.35,.75,1,1,1,Math.PI/4);
 if(I){M(GB,brick([1,2]),0,(2.6+H)/2,.75,.4,H-2.6,.4);M(GB,lime,0,H-.04,.75,.5,.08,.5)}
 else{M(GB,brick([1,2]),0,3.1,.75,.4,1.6,.4);
 M(GB,lime,0,3.93,.75,.62,.08,.62);
 for(const sx of[-1,1])for(const sz of[-1,1])M(GB,lime,sx*.22,4.02,.75+sz*.22,.08,.12,.08);
 M(GK,lam(0x6b4f33),0,4.19,.75,.34,.2,.34,Math.PI/4)}
 return{flames,coals}}
function bkBuild(){
 const y0=hAt(BK.x,BK.z),G0=new THREE.Group;G0.position.set(BK.x,y0,BK.z);scene.add(G0);bkO.g=G0;
 const K=bkKit(G0),{wood,wood2,iron,lime,bas,brick,stone,M}=K;
 // flagstone floor under the whole bakery shed
 M(GB,stone([6,4]),.85,-.06,.55,6.6,.22,4.2);
 const R=bkOven(K,0);bkO.flames=R.flames;bkO.coals=R.coals;
 // tool rack to the left: posts, crossbar, peel, ash rake, poker, besom
 for(const x of[-2.15,-1.35])M(GB,wood2,x,.9,1.0,.09,1.8,.09);
 M(GB,wood,-1.75,1.62,1.0,.9,.07,.07);
 for(const x of[-2.0,-1.78,-1.56])M(GB,iron,x,1.56,1.04,.03,.06,.05);
 // peel: long handle, flat round board at the foot
 M(GC,wood,-2.0,.86,1.07,.02,1.5,.02);{const p=M(GC,wood2,-2.0,.2,1.07,.17,.02,.17);p.rotation.x=Math.PI/2}
 // ash rake: handle and a small iron blade
 M(GC,wood,-1.78,.82,1.07,.02,1.5,.02);M(GB,iron,-1.78,.17,1.07,.28,.12,.02);
 // poker
 M(GC,iron,-1.56,.95,1.07,.013,1.2,.013);M(GS,iron,-1.56,.33,1.07,.03,.03,.03);
 // besom: stick and a bundle of twigs
 M(GC,wood,-1.67,.9,1.1,.015,1.4,.015).rotation.z=.04;M(GK,lam(0xb59a62),-1.665,.3,1.1,.12,.34,.12).rotation.x=Math.PI;
 // box counter and box loaves, only until the pack table arrives
 const fb=new THREE.Group;G0.add(fb);bkO.fb=fb;{const t=new THREE.Mesh(GB,wood);t.position.set(2.75,.5,.7);t.scale.set(1.8,1,.9);fb.add(t);
  for(let k=0;k<5;k++){const l=new THREE.Mesh(GB,lam(0xc98a4a));l.position.set(2.2+k*.3,1.08,.7);l.scale.set(.22,.14,.4);l.rotation.y=.3;fb.add(l)}}
 halo(HC,BK.x,y0+1.45,BK.z+1.45,0xff8a2a);
 bkO.fire=new THREE.Vector3(BK.x,y0+1.3,BK.z+1);
 (function loop(){requestAnimationFrame(loop);let w=null;try{w=PL}catch(e){}if(!w)return;const near=Math.hypot(w.x-BK.x,w.z-BK.z)<=70,ins=bkO.fi&&w.y<-50;if(!near&&!ins)return;bkO.t+=.033;const t=bkO.t;const FL=ins?bkO.fi.flames:bkO.flames,CO=ins?bkO.fi.coals:bkO.coals;
  for(const f of FL){const b=f.userData.bf;f.scale.y=.4*(b[1]+.22*Math.sin(t*9*b[0]+b[2])+.12*Math.sin(t*23+b[2]*3));f.scale.x=f.scale.z=.1*(1+.18*Math.sin(t*13+b[2]));f.position.y=1.06+f.scale.y*.5}
  for(const c of CO)c.material.color.setHex(Math.sin(t*5+c.position.x*17)>0?0xff6a1a:0xffb04a)})();
}
function bkOvenInt(it){const w=new THREE.Group,G0=new THREE.Group;G0.position.z=-.2;w.add(G0);w.scale.setScalar(.67);bkO.fi=bkOven(bkKit(G0),1,(it.h||2.4)/.67);
 w.position.set(it.x,it.y,it.z);w.rotation.y=(it.ry||0)+Math.PI/2;return w}
async function bkPack(){
 if(!PK.ok||bkO.done||!bkO.g)return;bkO.done=1;const G0=bkO.g,got=[];
 const add=async(n,h,ax,x,y,z,ry)=>{const w=await pkThing2(n);if(!w)return null;pkSize(w,h,ax);w.position.set(x,y,z);w.rotation.y=ry||0;G0.add(w);got.push(w);return w};
 // a real table, long side along x, under the shed beside the oven
 const T=await add('slavic.EA03_Prop_Tabble_01a',2.1,'max',2.65,0,.75,Math.PI/2);if(!T)return;bkO.fb.visible=false;
 const th=T.userData.size.y*T.scale.y,Y=th+.01,X=2.65;
 // bread boards, loaves, rolls, sweet bread, a flour bowl and a basket on the counter
 await add('slavic.EA03_Items_House_BredBoard_01a',.62,'max',X-.55,Y,.78,.1);
 await add('decor.loaf.3',.4,'max',X-.62,Y+.03,.82,.2);await add('decor.sweet_bread.2',.22,'max',X-.5,Y+.03,.7,-.3);await add('decor.loaf.3',.38,'max',X-.38,Y+.03,.86,.1);
 await add('slavic.EA03_Items_House_BredBoard_01a',.5,'max',X+.3,Y,.58,-.15);
 for(const[n,x,z,r]of[['decor.roll.1',.15,.52,.3],['decor.roll.3',.28,.62,1.2],['decor.roll.2',.4,.5,.2],['decor.roll.1',.22,.7,2.1]])await add(n,.21,'max',X+x-.08,Y+.03,z,r);
 await add('decor.sweet_bread.2',.28,'max',X+.78,Y,.88,.6);await add('decor.sweet_bread.1',.26,'max',X+.55,Y,.95,1.4);
 await add('slavic.EA_Items_House_bowl_wod_powder_01a',.2,'max',X-.95,Y,.6,0);
 await add('decor.cutting_board.1',.46,'max',X-.15,Y,.98,.05);
}
'''


rep("// ---------- the works: quarry, mason's yard, sawpit, wheat fields, windmill, bakery ----------", JS + "// ---------- the works: quarry, mason's yard, sawpit, wheat fields, windmill, bakery ----------")
rep("part(GS,LIME[1],scene,BK.x,.9,BK.z,1.5,1.3,1.5);put(K,BK.x,.7,BK.z+1.42,.7,.5,.1,0xff8a2a,0,0,0,0);halo(HC,BK.x,.8,BK.z+1.6,0xff8a2a);put(H,BK.x,2.6,BK.z-.6,.5,1.6,.5,LIME[3]);\nput(H,BK.x+2.6,.5,BK.z+.6,1.8,1,.9,TIMBER);for(let k=0;k<5;k++)put(H,BK.x+2+k*.3,1.08,BK.z+.6,.22,.14,.4,0xc98a4a,.3);", "bkBuild();")
# the pack's own bakery yard cluster keeps sacks and the barrel; its stove, table and loaves are now part of the oven set
rep("bakery:[['@Stove',.8,'y',0,0,0],['@Table1',.8,'y',2.3,0,0],['decor.loaf.3',.26,'max',1.8,0,.3,.8],['decor.roll.1',.18,'max',2.2,.15,0,.8],['decor.roll.3',.18,'max',2.45,-.1,0,.8],['decor.sweet_bread.2',.26,'max',2.85,.05,.6,.8],['@Sack1',.62,'y',-1.5,.35,.4]", "bakery:[['@Sack1',.62,'y',-1.5,.35,.4]")
rep("pkYards();pkQuiet();", "pkYards();bkPack();pkQuiet();")

# the indoor Daily Loaf (bakery rooms): the same oven replaces the Slavic stove ('oven_s') in rooms of kind bakery only
rep("async function en2Piece(it){let o=null;","async function en2Piece(it){if(it.key==='oven_s'&&bkO.ik==='bakery')return bkOvenInt(it);let o=null;")
rep("build:({room,shell,layout})=>{const B=ENTER.build(","build:({room,shell,layout})=>{bkO.ik=room.kind;const B=ENTER.build(")
