// ---------- seasons (Design: Living World v1.7, sections 2, 8.10 and 13.2; module by the vegetation thread) ----------
// One calendar, one snow value, the seasonal tree and rock variants from the private pack, a tree and rock LOD, falling snow.
// Shareable build (no pack): trees tint by season, rocks draw as the stone proxy, snow is flakes and tints.
// Hooks only: nothing here edits base.html or src/. Adoption and open items: seasons.ADOPT.md.

const SZ={
  MON:['Stillwane','Rimefall','Thawmere','Brightwater','Greenledge','Sunspill','Highsun','Lanternhaze','Reedfall','Cragharvest','Dimwater','Ashtide'],
  YEAR0:134,                          // game day 1 is day 135 of the year (mid Greenledge): the game opens in spring with full seasons
  SNOW:[.7,.4,0,0,0,0,0,0,0,0,0,.2],  // snow per month, read at mid-month: the Living World 3.1 table (Stillwane 0.7, Rimefall 0.4, Ashtide 0.2)
  EVERGREEN:[],                       // family numbers that keep the summer set in autumn and bare months, e.g. ['06','09'] (TODO: art thread)
  LOD_TREE:300,BUSHLIKE:['15','20'],LOD_ROCK:45,ROCK_CAP:600,
  VCOL:{summer:[0x2f5a44,0],spring:[0x9fd37a,.25],spring_blossom:[0xf0b6c6,.35],autumn:[0xc0862a,.55],autumn_snow:[0xd8c9a8,.5],bare:[0x6b5b4d,.7],winter_snow:[0xf2f6fa,.8],leaves_snow:[0xdde6ee,.4]},
  SET_COL:{warm:0xa39a86,cold:0x8c96a0,dark:0x4c4a58},
  // fallback chain when a family has no variant of the wanted name
  VFB:{summer:['summer'],spring:['summer'],spring_blossom:['spring_blossom','summer'],autumn:['autumn','summer'],autumn_snow:['autumn_snow','autumn','leaves_snow','summer'],bare:['bare','winter_snow','summer'],winter_snow:['winter_snow','bare','summer'],leaves_snow:['leaves_snow','summer']},
  u:{seasonT:0,month:4,snow:0},       // the one shared state (read it; do not write it). Emitted as 'season.hour' each game hour
  B:{},dirty:new Set(),colC:{},
  fams:[],rockSet:{warm:[],cold:[],dark:[]},rockHas:{},
  items:[],rocks:[],packed:0,ready:0,wait:0,acc:0,t:0,ph:0,flakes:null,base:null,PG:null,
};
const _szP=new THREE.Vector3(),_szS=new THREE.Vector3(),_szQ=new THREE.Quaternion(),_szY=new THREE.Vector3(0,1,0),_szW=new THREE.Color(0xf2f6fa);

function szHash(n){let x=Math.imul(n|0,0x9e3779b1)^0x7f4a7c15;x=Math.imul(x^(x>>>15),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return(x^(x>>>16))>>>0}

// days into the year, 0 to 360, from the game clock (engine clock when adopted, else the game's own day and dayF)
function szPhase(){const C=typeof OORT!=='undefined'&&OORT.clock;const d=C?C.day:day,f=C?(C.dayF!=null?C.dayF:(C.hour||0)/24):(typeof dayF!=='undefined'?dayF:0);return((d-1+SZ.YEAR0+f)%360+360)%360}

// the variant name a tree shows at phase p (days); evergreen families keep the summer set
function szVar(p,ever){const m=Math.floor(p/30)%12;let v;
  if(m===0)v='winter_snow';else if(m===1)v='leaves_snow';else if(m<5)v='spring';else if(m<8)v='summer';else if(m<10)v='autumn';
  else if(m===10)v=p-300<15?'autumn_snow':'bare';else v='bare';
  if(ever&&(v==='autumn'||v==='autumn_snow'||v==='bare'))v='summer';
  return v}

// the concrete pack id for family f and variant name; spring is the summer id with a green tint ('|g')
function szRes(f,name,h){if(name==='spring'&&f.by.spring_blossom)name='spring_blossom';const ch=SZ.VFB[name]||['summer'];
  for(const n of ch){const L=f.by[n];if(L&&L.length)return{key:L[h%L.length]+(name==='spring'&&n==='summer'?'|g':''),name}}
  for(const n in f.by){const L=f.by[n];if(L.length)return{key:L[h%L.length],name}}  // family without a summer set: any variant it has
  return null}

// snow from seasonT: keyframes at mid-month, linear between neighbours, wrapping at the year end
function szSnow(t){const x=t*12-.5,i=Math.floor(x),f=x-i,a=SZ.SNOW[(i%12+12)%12],b=SZ.SNOW[((i+1)%12+12)%12];return a+(b-a)*f}

// proxy and procedural colour for a variant name (cached per hour)
function szCol(name){let c=SZ.colC[name];if(!c){const V=SZ.VCOL[name]||SZ.VCOL.summer;c=SZ.colC[name]=new THREE.Color(0x2f5a44).lerp(new THREE.Color(V[0]),V[1]).lerp(_szW,SZ.u.snow*.5)}return c}
function szRCol(set,cap){const k=set+(cap?'+':'');let c=SZ.colC[k];if(!c)c=SZ.colC[k]=new THREE.Color(SZ.SET_COL[set]||SZ.SET_COL.warm).lerp(_szW,cap?.7:0);return c}

// family and rock-set tables from the pack index (ids are the stable keys; duplicate ids are merged)
function szFamilies(){const A=PK.idx.assets,T=A.find(a=>a.id==='nature.seasonal.trees'),R=A.find(a=>a.id==='nature.seasonal.rocks'),fams={};
  for(const c of(T&&T.children)||[]){const id=c.id||c,m=/^seasonal\.tree\.(\d\d)\.([a-z_]+?)(?:\.\d+)?$/.exec(id);if(!m)continue;
    const f=fams[m[1]]||(fams[m[1]]={num:m[1],by:{},ever:SZ.EVERGREEN.includes(m[1])});const L=f.by[m[2]]||(f.by[m[2]]=[]);if(!L.includes(id))L.push(id)}
  SZ.fams=Object.keys(fams).sort().map(k=>fams[k]).filter(f=>f.by.summer&&f.by.summer.length&&!SZ.BUSHLIKE.includes(f.num));   // BUSHLIKE: families 15 and 20 are round berry bushes (27 Nov, Forest saw bush looks standing as trees)
    // families with no summer set (06 09 12 13 14 16 17 18 19: bare or winter only) used to resolve to a snowy variant in spring
  const rs={warm:[],cold:[],dark:[]};SZ.rockHas={};
  for(const c of(R&&R.children)||[]){const id=c.id||c,m=/^seasonal\.rock\.(\d\d)\.(warm|cold|dark)(\.snow)?$/.exec(id);if(!m)continue;SZ.rockHas[id]=1;if(!m[3]&&!rs[m[2]].includes(m[1]))rs[m[2]].push(m[1])}
  for(const k in rs)rs[k].sort();SZ.rockSet=rs;
  return SZ.fams.length>0}

// tree matrix, same maths as pack.js pkTreeSet (felled trees squash to a stump)
function szTreeM(it){const t=it.t,c=!!t.cut,h=t.h*1.15*(c?.08:1),s=h*(c?6:1)*t.s/1.2;it.m.compose(_szP.set(t.x,t.y-.05,t.z),_szQ.setFromAxisAngle(_szY,t.ry),_szS.set(s,h,s))}
// rock matrix: geometry is normalised to a 2-unit span, so r is the half-size
function szRockM(r){r.m.compose(_szP.set(r.x,r.y,r.z),_szQ.setFromAxisAngle(_szY,r.ry),_szS.set(r.r,r.r,r.r))}

function szItems(){SZ.items=trees.map((t,k)=>{const h=szHash(Math.round(t.x*10)*7919+Math.round(t.z*10)|0);
  const it={t,h,dl:(szHash(h+5)%11)-5,fam:SZ.fams[h%SZ.fams.length],far:false,B:null,cut:!!t.cut,m:new THREE.Matrix4(),col:new THREE.Color()};szTreeM(it);return it})}

// a loaded pack variant: one InstancedMesh per mesh part, count set by the items in it
function szBucket(key,kind){let B=SZ.B[key];if(B)return B;B=SZ.B[key]={kind,ready:0,dead:0,parts:[],items:[]};
  const id=key.split('|')[0],tint=key.indexOf('|g')>0;
  (async()=>{try{const w=await pkGet(id);if(!w){B.dead=1;B.ready=1;return}
    const s=w.userData.size,norm=kind==='rock'?Math.max(s.x,s.y,s.z)/2:s.y;w.scale.setScalar(1/Math.max(.01,norm));w.updateMatrixWorld(true);
    const cap=kind==='rock'?SZ.ROCK_CAP:Math.max(1,SZ.items.length);
    w.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.clone().applyMatrix4(m.matrixWorld),mat=tint?m.material.clone():m.material;
      if(tint)mat.color.multiply(new THREE.Color(0x9fd37a));
      const I=new THREE.InstancedMesh(g,mat,cap);I.count=0;I.frustumCulled=false;scene.add(I);B.parts.push(I)});
    B.ready=1;szWrite(B)}
  catch(e){B.dead=1;B.ready=1;console.warn('[seasons] '+id,e)}})();
  return B}

// far tree proxy (polish pass, QA-UGLY.md): a 6-sided cone read as a grey spike at 60 m against round-crowned pack trees.
// Now a short trunk and a faceted two-lobe crown, 50 triangles, vertex-shaded (dark trunk and crown underside, lit crown top).
function szTreeProxyGeo(){const T=new THREE.CylinderGeometry(.035,.055,.42,5,1,true).translate(0,.21,0).toNonIndexed(),
  C1=new THREE.IcosahedronGeometry(1,0).scale(.29,.27,.29).translate(0,.62,0),C2=new THREE.IcosahedronGeometry(1,0).scale(.19,.18,.19).rotateY(.6).translate(.08,.83,-.04);
  const P=[],Col=[];for(const[g,trunk]of[[T,1],[C1,0],[C2,0]]){const a=g.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i);P.push(a.getX(i),y,a.getZ(i));
    if(trunk)Col.push(.42,.3,.22);else{const k=.62+.5*Math.max(0,Math.min(1,(y-.42)/.55));Col.push(k,k,k)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Col,3));g.computeVertexNormals();return g}
// the stone proxy and the cheap tree proxy: used for far away and for the whole city in the shareable build
function szProxy(key){let B=SZ.B[key];if(B)return B;const tree=key==='proxy.tree';
  if(tree&&typeof tlProxy==='function'){const X=tlProxy();if(X)return X}   // treelod.js: far trees as baked crossed quads
  if(!SZ.PG)SZ.PG={tree:szTreeProxyGeo(),rock:new THREE.IcosahedronGeometry(1,0)};
  B=SZ.B[key]={kind:'proxy',ready:1,dead:0,parts:[],items:[]};
  const I=new THREE.InstancedMesh(tree?SZ.PG.tree:SZ.PG.rock,new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:tree,flatShading:true}),tree?Math.max(1,SZ.items.length):SZ.ROCK_CAP);
  I.count=0;I.frustumCulled=false;scene.add(I);B.parts.push(I);return B}

function szWrite(B){if(!B.ready||B.dead)return;if(B.write)return B.write(B);   // treelod.js: the impostor bucket writes itself
  const col=B.kind==='proxy';let n=B.items.length;if(B.parts[0]&&n>B.parts[0].instanceMatrix.count)n=B.parts[0].instanceMatrix.count;   // never draw past the buffer (more than ROCK_CAP rocks)
  for(const I of B.parts){for(let i=0;i<n;i++){const it=B.items[i];I.setMatrixAt(i,it.m);if(col)I.setColorAt(i,it.col)}
    I.count=n;I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}}
function szMove(it,B){if(it.B===B)return;if(it.B){const a=it.B.items,i=a.indexOf(it);if(i>=0)a.splice(i,1);SZ.dirty.add(it.B)}B.items.push(it);it.B=B;SZ.dirty.add(B)}

// per tick (0.25 s): the variant, the LOD and the snow cap of every tree and rock
function szLOD(){const c=cam.position,P=SZ.packed,PX=P?szProxy('proxy.tree'):null,RX=szProxy('proxy.rock');
  if(P)for(const it of SZ.items){const t=it.t,d=Math.hypot(t.x-c.x,t.z-c.z),far=it.far?d>SZ.LOD_TREE-6:d>SZ.LOD_TREE;it.far=far;
    const cu=!!t.cut;if(cu!==it.cut){it.cut=cu;szTreeM(it);if(it.B)SZ.dirty.add(it.B)}
    const vn=szVar(((SZ.ph+it.dl)%360+360)%360,it.fam.ever),rr=szRes(it.fam,vn,it.h),r=far?null:rr;it.rk=rr?rr.key:'';   // it.rk: the variant's pack key even when far (treelod.js bakes its picture)
    let B=r?szBucket(r.key,'tree'):PX;
    if(!B.ready)B=it.B||PX;
    if(B.dead)B=PX;
    if(B.kind==='proxy'){const col=szCol(r?r.name:vn);if(!it.col.equals(col)){it.col.copy(col);SZ.dirty.add(B)}}
    szMove(it,B)}
  for(const q of SZ.rocks){const d=Math.hypot(q.x-c.x,q.z-c.z),far=!P||(q.far?d>SZ.LOD_ROCK-5:d>SZ.LOD_ROCK);q.far=far;
    const s=SZ.u.snow;q.cap=q.cap?s>.1:s>.3+((q.h%11)-5)*.01;
    let B=RX;
    if(!far){const L=SZ.rockSet[q.set];if(L&&L.length){let id='seasonal.rock.'+L[q.h%L.length]+'.'+q.set;if(q.cap&&SZ.rockHas[id+'.snow'])id+='.snow';B=szBucket(id,'rock')}}
    if(!B.ready)B=q.B||RX;
    if(B.dead)B=RX;
    if(B.kind==='proxy'){const col=szRCol(q.set,q.cap);if(!q.col.equals(col)){q.col.copy(col);SZ.dirty.add(B)}}
    szMove(q,B)}
  for(const B of SZ.dirty)szWrite(B);SZ.dirty.clear()}

// procedural trees (no pack): tint each instance from its base colour, toward the season and snow
function szTR(){if(typeof TR==='undefined'||!TR||!TR.instanceColor)return;const A=TR.instanceColor.array;
  if(!SZ.base||SZ.base.length!==A.length)SZ.base=Float32Array.from(A);
  const V=SZ.VCOL[szVar(SZ.ph,false)]||SZ.VCOL.summer,tgt=new THREE.Color(V[0]),c=new THREE.Color();
  for(let i=0;i<TR.count;i++){c.setRGB(SZ.base[i*3],SZ.base[i*3+1],SZ.base[i*3+2]).lerp(tgt,V[1]).lerp(_szW,SZ.u.snow*.5);TR.setColorAt(i,c)}
  TR.instanceColor.needsUpdate=true}

// the game hour: phase, season names, snow, and the procedural tint
function szHour(){SZ.ph=szPhase();SZ.u.seasonT=SZ.ph/360;SZ.u.month=Math.floor(SZ.ph/30)%12;SZ.u.snow=szSnow(SZ.u.seasonT);SZ.colC={};
  if(SZ.ready&&!SZ.packed)szTR();
  if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit('season.hour',SZ.u)}

// falling snow: 1,500 flakes in a box that follows the camera
function szFlakes(dt){const vis=SZ.u.snow>.15;
  if(!SZ.flakes){if(!vis)return;const N=1500,p=new Float32Array(N*3),c=cam.position;
    for(let i=0;i<N;i++){p[i*3]=c.x+(Math.random()-.5)*60;p[i*3+1]=c.y+Math.random()*24-8;p[i*3+2]=c.z+(Math.random()-.5)*60}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
    SZ.flakes=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.16,transparent:true,opacity:.8,depthWrite:false}));
    SZ.flakes.frustumCulled=false;scene.add(SZ.flakes)}
  const F=SZ.flakes;F.visible=vis;if(!vis)return;
  F.material.opacity=Math.min(1,SZ.u.snow)*.85;
  const P=F.geometry.attributes.position.array,c=cam.position;
  for(let i=0;i<P.length;i+=3){P[i+1]-=1.2*dt;P[i]+=Math.sin(SZ.t*.7+i)*.35*dt;
    if(P[i+1]<c.y-8||P[i+1]>c.y+18||Math.abs(P[i]-c.x)>32||Math.abs(P[i+2]-c.z)>32){P[i]=c.x+(Math.random()-.5)*60;P[i+1]=c.y+Math.random()*24-6;P[i+2]=c.z+(Math.random()-.5)*60}}
  F.geometry.attributes.position.needsUpdate=true}

// switch from procedural to packed once the pack has built its tree families (or give up after 20 s)
function szReady(packed){
  SZ.packed=packed&&szFamilies()?1:0;
  if(SZ.packed){for(const f of PKT.fam)for(const I of f.parts)I.visible=false;PKT.on=0;TR.visible=false;szItems()}
  SZ.ready=1;szHour()}

function szFrame(dt){SZ.t+=dt;
  if(!SZ.ready){if(!trees.length)return;SZ.wait+=dt;
    const packed=PK.ok&&PKT.on&&PK.idx;
    if(packed||(!PK.ok&&SZ.wait>6)||SZ.wait>20)szReady(!!packed);   // pack index is fetched async: give it 6 s before settling for procedural (it used to give up on the first frame, so packed mode never started)
    if(!SZ.ready)return}
  szFlakes(dt);
  SZ.acc+=dt;if(SZ.acc<.25)return;SZ.acc=0;
  SZ.ph=szPhase();szLOD()}

// a rock for any system that places stone: zone is 'warm', 'cold' or 'dark' (the spec's three stone sets)
function szRock(x,y,z,ry,r,set){const q={kind:'rock',x,y,z,ry:ry||0,r:r||1,set:SZ.rockSet[set]?set:'warm',h:szHash(Math.round(x*10)*31+Math.round(z*10)),
  cap:false,far:false,B:null,m:new THREE.Matrix4(),col:new THREE.Color()};szRockM(q);SZ.rocks.push(q);return q}

// ---- wiring (the only registrations; see seasons.ADOPT.md) ----
OORT.on('hour','seasons',szHour,{order:50});
OORT.on('frame','seasons',szFrame);
OORT.seasons={addRock:szRock,u:SZ.u};
