// ---------- fishing (Design: Fishing v1.1 sections 2 to 5 and 8) ----------
// Written for the global game closure, in the style of smith.js and bazaar.js. Every number is a tuning guess (TG).
// Covers: the cove's fish schools (shoals), the Fishers' Quay boats and fishermen once the Quay stands, the cove stock and
// the daily catch.
// Leaves out on purpose: money (landings are posted as 'fish.landed' for the economy to sell), cooking, the river, the Shoal
// Sign, the vertex-shader swim, real townsfolk crew, and any personal-use model. Everything here is procedural, so the
// shareable build needs nothing else.
// Seeds: every roll is fiRng(name), a named stream from FI.seed, so the same world gives the same sea.
// Growth: nothing here reads a day number as a trigger. The Quay is set by the lot system (FI.setQuay).
// Adoption and hooks: see fishing.ADOPT.md.

const FI_SEA=-12,FI_PAD_Y=-11,FI_MAXF=200,FI_MAXFIG=24;
const FI_BOX={x0:-28,x1:28,z0:24,z1:53};   // Z-C: 0 to 45 m seaward of the cliff edge at z about 8
const FI_MOOR={x:-3.5,z:24.5};
const FI_ZC={K0:8000,r:.08,K:[.5,.5,.6,.8,1,1.3,1.4,1.4,1.2,1,.7,.5]};
const FI_WX_GLINT={clear:1,haze:.5,mist:.3,overcast:0,rain:.2,downpour:0};
const FI_WX_CATCH={clear:1,haze:1,mist:.9,overcast:1.1,rain:.9,downpour:0};
const FI_FLOW_CATCH={Still:1,Steady:1,Swift:.8,Torrent:0};

const FI={inited:0,seed:0,t:0,H:0,quay:0,S:0,K:1,shoals:[],boats:[],figs:[],today:{fe:0,trips:0},total:0,
  ctx:{wx:'clear',flow:'Steady',monthIdx:5,wind:.2,omenSea:false}};

// seeded stream: mulberry32 over an FNV hash of the name and FI.seed
function fiRng(name){let s=(2166136261^(FI.seed|0))>>>0;for(let i=0;i<name.length;i++){s^=name.charCodeAt(i);s=Math.imul(s,16777619)>>>0}
  return function(){s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const fiDay=()=>typeof day==='number'?day:1;
const fiNow=()=>typeof day==='number'&&typeof dayF==='number'?(day-1)*24+dayF*24:FI.H;   // absolute game hours
const fiHour=()=>{const h=fiNow();return((h%24)+24)%24};
const fiNight=h=>h<5.5||h>=20;
const fiK=()=>FI_ZC.K0*FI_ZC.K[(FI.ctx.monthIdx|0)%12];
function fiPost(type,p){if(typeof OORT!=='undefined'&&OORT.post){try{OORT.post(type,p)}catch(e){}}}

// ---- the cove stock and the daily catch ----
function fiStockStep(){const K=fiK();FI.K=K;if(!FI.S)FI.S=.8*K;FI.S+=FI_ZC.r*FI.S*(1-FI.S/K);FI.S=Math.min(K,Math.max(.3*K,FI.S))}

function fiPlanTrips(d){const c=FI.ctx,base=(d-1)*24,h=fiNow();FI.today={fe:0,trips:0};
  for(const b of FI.boats)b.trip=null;
  const ok=FI.quay&&(c.wind||0)<=.7&&c.wx!=='downpour'&&c.flow!=='Torrent';
  if(!ok||!FI.shoals.length)return;
  let tg=FI.shoals[0];for(const s of FI.shoals)if(s.k>tg.k)tg=s;
  const K=FI.K||fiK(),sf=Math.min(1.2,Math.max(.35,FI.S/K/.6));
  const eff=Math.min(1,Math.max(0,(FI.S/K-.4)/.3));                  // fishers ease off as the cove thins (no trips under 40 percent)
  const wm=c.wx in FI_WX_CATCH?FI_WX_CATCH[c.wx]:1,fm=c.flow in FI_FLOW_CATCH?FI_FLOW_CATCH[c.flow]:1;
  let fe=0,n=0;
  FI.boats.forEach((b,i)=>{
    const R=fiRng('fish.trip.'+b.id+'.d'+d);
    const go=R(),t0=Math.max(h+.05,base+5.5+R()*.5);
    if(go>eff)return;
    const got=Math.max(0,Math.min(b.base*sf*wm*fm*1.3*(.9+.2*R()),FI.S-.3*K));   // 1.3 is the dawn catch factor
    FI.S-=got;fe+=got;n++;
    b.trip={t0,t1:t0+1,t2:t0+3.5,t3:t0+4.5,tx:tg.x+i*2.5,tz:tg.z};
  });
  FI.today={fe:Math.round(fe),trips:n};FI.total+=fe;
  if(n)fiPost('fish.landed',{day:d,fe:Math.round(fe),zone:'C',trips:n});
}

// ---- shoals: the visible schools in the cove ----
function fiSeedShoals(d){const R=fiRng('fish.shoal.C.d'+d),K=FI.K||fiK(),sf=Math.min(1,Math.max(.35,FI.S/K));
  const n=Math.max(2,Math.round((8+R()*6)*sf));FI.shoals=[];
  for(let i=0;i<n;i++){
    const k=Math.min(12,Math.max(3,Math.round((8+R()*192)/16)));   // fish drawn per school, at most 12
    const s={x:FI_BOX.x0+R()*(FI_BOX.x1-FI_BOX.x0),z:FI_BOX.z0+R()*(FI_BOX.z1-FI_BOX.z0),y:FI_SEA-(1.5+R()*3.5),
      h:R()*6.283,turn:(R()-.5)*.3,speed:.6+R()*.6,spread:2.5+k*.25,panic:0,k,f:[]};
    s.spreadNow=s.spread;
    for(let j=0;j<k;j++)s.f.push({x:R()*2-1,z:R()*2-1,y:R()*2-1,ph:R()*6.283,col:R()<.5?0xc9d6df:0x6f8fa3});
    FI.shoals.push(s);
  }
}

function fiShoalsStep(dt){const P=typeof PL!=='undefined'&&PL?PL:null;
  for(const s of FI.shoals){
    if(P&&Math.hypot(P.x-s.x,P.z-s.z)<9)s.panic=1;               // the player, close to the water, scares the school
    for(const b of FI.boats)if(b.mv&&Math.hypot(b.x-s.x,b.z-s.z)<8)s.panic=1;   // a moving boat does too
    s.panic=Math.max(0,s.panic-dt/8);
    const fl=s.panic>.05,sp=s.speed+(fl?3*s.panic:0);
    s.h+=s.turn*dt*(fl?3:1);
    let nx=s.x+Math.cos(s.h)*sp*dt,nz=s.z+Math.sin(s.h)*sp*dt;
    if(nx<FI_BOX.x0||nx>FI_BOX.x1){s.h=Math.PI-s.h;nx=Math.min(FI_BOX.x1,Math.max(FI_BOX.x0,nx))}
    if(nz<FI_BOX.z0||nz>FI_BOX.z1){s.h=-s.h;nz=Math.min(FI_BOX.z1,Math.max(FI_BOX.z0,nz))}
    s.x=nx;s.z=nz;s.spreadNow=s.spread*(1+1.2*s.panic);
  }
}

function fiDrawFish(){const M=FI.m,F=FI.fish;let n=0;
  for(const s of FI.shoals){
    for(let i=0;i<s.k&&n<FI_MAXF;i++){const f=s.f[i],ph=f.ph+FI.t*(3+s.speed*2);
      const cs=Math.cos(s.h),sn=Math.sin(s.h),ox=f.x*s.spreadNow,oz=f.z*s.spreadNow;
      FI.v.set(s.x+ox*cs-oz*sn,s.y+f.y*.6+Math.sin(ph*.7)*.15,s.z+ox*sn+oz*cs);
      FI.e.set(0,Math.atan2(cs,sn)+Math.sin(ph)*.3,0);FI.q.setFromEuler(FI.e);
      M.compose(FI.v,FI.q,FI.one);F.setMatrixAt(n,M);F.setColorAt(n,FI.tc.setHex(f.col));n++}
  }
  F.count=n;F.instanceMatrix.needsUpdate=true;if(F.instanceColor)F.instanceColor.needsUpdate=true;
}

// glint: sparkle on the cove surface, strongest at dawn and dusk (low sun), none at night
function fiGlint(h){if(fiNight(h))return 0;const d=Math.max(0,1-Math.abs(h-6.5)/2.5),k=Math.max(0,1-Math.abs(h-18.5)/2),w=FI.ctx.wx;
  return Math.min(1,Math.max(d,k)+.15)*(w in FI_WX_GLINT?FI_WX_GLINT[w]:.3)}

// ---- shareable kit (oort-assets/models/dist/oort-models.js) when it is inlined; null otherwise ----
function fiKit(id,seed){try{if(typeof OortModels==='undefined'||!OortModels.MODELS[id])return null;return OortModels.toThree(THREE,OortModels.build(id,{seed,lod:0,level:1}))}catch(e){console.warn('[fishing] kit',id,e);return null}}
// fallback hull: clinker-like stations, flat floor, flared sides, sheer rising to a pointed stem and a narrow transom (bow +z)
function fiHullGeo(L,B,D){const NS=9,P=[],idx=[],sec=t=>{const u=t*2-1,w=B/2*(u>0?Math.sqrt(Math.max(0,1-u*u*u*u))*(1-u*.25):Math.sqrt(1-u*u*.55)),sh=D*(.15+.35*u*u);return[w,sh]};
  for(let i=0;i<=NS;i++){const t=i/NS,z=(t-.5)*L,[w,sh]=sec(t);for(const[x,y]of[[-w,sh+D*.45],[-w*.82,D*.05],[-w*.3,-D*.32],[w*.3,-D*.32],[w*.82,D*.05],[w,sh+D*.45]])P.push(x,y,z)}
  for(let i=0;i<NS;i++)for(let k=0;k<5;k++){const a=i*6+k,b=a+6;idx.push(a,b,a+1,a+1,b,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(idx);g.computeVertexNormals();
  return g}

// ---- boats and fishermen (stand-ins: crew are drawn, not real townsfolk agents) ----
function fiBoatsInit(){
  FI.boats=[{id:'B1',kind:'cove',crew:3,base:135,seed:1.3},{id:'B2',kind:'skiff',crew:2,base:70,seed:2.1},{id:'B3',kind:'skiff',crew:2,base:70,seed:.4}];
  FI.boats.forEach((b,i)=>{
    b.mx=FI_MOOR.x-i*2.6;b.mz=FI_MOOR.z;b.x=b.mx;b.z=b.mz;b.mv=0;b.crew=0;b.trip=null;
    const g=new THREE.Group(),sc=b.kind==='cove'?1.25:1,kit=fiKit(b.kind==='cove'?'COVE_BOAT':'SKIFF',i+1);
    // polish pass (QA-UGLY.md): the shareable kit's clinker boats when OortModels is loaded, else a shaped hull, never a box
    if(kit){kit.position.y=-.2;g.add(kit)}
    else{const hull=new THREE.Mesh(fiHullGeo(4.4*sc,1.6*sc,.75*sc),FI.mat.hull);g.add(hull);
      const mast=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,3.2*sc,6),FI.mat.mast);mast.position.set(0,1.8*sc,.5*sc);g.add(mast)}
    g.visible=false;b.g=g;scene.add(g);
  });
}

function fiBoatsStep(h){for(const b of FI.boats){const tr=b.trip;let x=b.mx,z=b.mz,yaw=0,mv=0;
  if(FI.quay&&tr&&h>=tr.t0&&h<tr.t3){mv=1;
    if(h<tr.t1){const p=(h-tr.t0)/(tr.t1-tr.t0);x=b.mx+(tr.tx-b.mx)*p;z=b.mz+(tr.tz-b.mz)*p;yaw=Math.atan2(tr.tx-b.mx,tr.tz-b.mz)}
    else if(h<tr.t2){x=tr.tx;z=tr.tz;yaw=Math.atan2(tr.tx-b.mx,tr.tz-b.mz)}
    else{const p=(h-tr.t2)/(tr.t3-tr.t2);x=tr.tx+(b.mx-tr.tx)*p;z=tr.tz+(b.mz-tr.tz)*p;yaw=Math.atan2(b.mx-tr.tx,b.mz-tr.tz)}
  }
  b.x=x;b.z=z;b.mv=mv;b.crew=mv?fiCrew(b):0;
  b.g.position.set(x,FI_SEA+.2+Math.sin(FI.t*1.3+b.seed)*(mv?.08:.04),z);b.g.rotation.y=yaw;b.g.visible=!!FI.quay;
}}

// crew size by boat kind: a cove boat takes three, a skiff two
const fiCrew=b=>b.kind==='cove'?3:2;

function fiFigsStep(){const F=FI.figs;F.length=0;if(!FI.quay)return;
  F.push({x:-3,y:FI_PAD_Y,z:16,yaw:.5},{x:3,y:FI_PAD_Y,z:19.5,yaw:2.5});     // two fishers gutting on the quay
  for(const b of FI.boats){const n=b.mv?fiCrew(b):0;
    for(let i=0;i<n;i++)F.push({x:b.x+(i-(n-1)/2)*.7,y:FI_SEA+.6,z:b.z,yaw:b.g.rotation.y});}
}

function fiFigsDraw(){const M=FI.m,n=Math.min(FI.figs.length,FI_MAXFIG);
  for(let i=0;i<n;i++){const f=FI.figs[i];FI.e.set(0,f.yaw,0);FI.q.setFromEuler(FI.e);FI.v.set(f.x,f.y,f.z);M.compose(FI.v,FI.q,FI.one);
    FI.figBody.setMatrixAt(i,M);FI.figHead.setMatrixAt(i,M);FI.figHat.setMatrixAt(i,M)}
  for(const m of[FI.figBody,FI.figHead,FI.figHat]){m.count=n;m.instanceMatrix.needsUpdate=true}
}

// ---- lifecycle ----
FI.init=function(){if(FI.inited)return true;if(typeof THREE==='undefined'||typeof scene==='undefined')return false;
  if(!FI.seed&&typeof WORLD_SEED!=='undefined')FI.seed=WORLD_SEED>>>0;   // QA: without the wiring line every game had the same sea (seed 0)
  FI.inited=1;
  FI.m=new THREE.Matrix4();FI.v=new THREE.Vector3();FI.q=new THREE.Quaternion();FI.e=new THREE.Euler();
  FI.one=new THREE.Vector3(1,1,1);FI.tc=new THREE.Color();
  FI.mat={hull:new THREE.MeshLambertMaterial({color:0x6b4a2e,side:THREE.DoubleSide}),mast:new THREE.MeshLambertMaterial({color:0xd9c7a0}),
    fish:new THREE.MeshLambertMaterial({color:0xffffff}),
    glint:new THREE.PointsMaterial({color:0xfff3c4,size:1.6,transparent:true,opacity:0,depthWrite:false}),
    deck:new THREE.MeshLambertMaterial({color:0x8a6a48}),post:new THREE.MeshLambertMaterial({color:0x4d3b28}),
    body:new THREE.MeshLambertMaterial({color:0x7a5a3e}),head:new THREE.MeshLambertMaterial({color:0xe0b08a}),hat:new THREE.MeshLambertMaterial({color:0xc9b27c})};
  // schools: one instanced mesh, one draw call (a tapered body, flattened)
  const fg=new THREE.CylinderGeometry(.1,.42,1.6,5,1);fg.rotateX(-Math.PI/2);fg.scale(1,.75,1);
  FI.fishGeoProc=fg;FI.fishModel=0;   // the drawn fish stays the default; FI.setFishGeometry swaps in a model
  FI.fish=new THREE.InstancedMesh(fg,FI.mat.fish,FI_MAXF);FI.fish.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(FI_MAXF*3).fill(1),3);FI.mat.fish.emissive=new THREE.Color(0x1c2c3a);FI.fish.frustumCulled=false;FI.fish.count=0;scene.add(FI.fish);
  // glint: a fixed scatter of sparkles over the cove, one points object
  const gp=new Float32Array(60*3),GR=fiRng('fish.glint');
  for(let i=0;i<60;i++){gp[i*3]=FI_BOX.x0+GR()*(FI_BOX.x1-FI_BOX.x0);gp[i*3+1]=FI_SEA+.05;gp[i*3+2]=FI_BOX.z0+GR()*(FI_BOX.z1-FI_BOX.z0)}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  FI.glint=new THREE.Points(gg,FI.mat.glint);FI.glint.frustumCulled=false;scene.add(FI.glint);
  // the Quay: landing pad, pier and posts, shown only once the Quay stands
  {const q=fiKit('QUAY_SLAB',7),pr=fiKit('PIER',7);
   if(q){FI.pad=q;q.position.set(0,FI_PAD_Y-2.8,17)}else{FI.pad=new THREE.Mesh(new THREE.BoxGeometry(14,.6,10),FI.mat.deck);FI.pad.position.set(0,FI_PAD_Y-.3,17)}
   if(pr){FI.pier=pr;pr.position.set(0,FI_PAD_Y-.9,22);pr.scale.z=12/9}else{FI.pier=new THREE.Mesh(new THREE.BoxGeometry(3,.5,12),FI.mat.deck);FI.pier.position.set(0,FI_PAD_Y-.25,28)}}
  // the old link slab and cliff stair from the polish pass are gone: covestair.js now gives the walkable Cove Stair down to the pad
  FI.posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.18,6,5),FI.mat.post,6);
  [[-1.2,24],[1.2,24],[-1.2,30],[1.2,30],[-1.2,34],[1.2,34]].forEach((p,i)=>{FI.v.set(p[0],FI_PAD_Y-3,p[1]);FI.m.compose(FI.v,FI.q.set(0,0,0,1),FI.one);FI.posts.setMatrixAt(i,FI.m)});
  FI.posts.instanceMatrix.needsUpdate=true;
  scene.add(FI.pad);scene.add(FI.pier);scene.add(FI.posts);
  // figures: body, head and hat as three instanced meshes sharing one matrix per figure
  // figures: a smock that flares to the hem, a head, a wide-brimmed rush hat (was a box, a ball and a disc)
  const bodyG=new THREE.CylinderGeometry(.13,.26,.85,7,1);bodyG.translate(0,.43,0);
  const headG=new THREE.SphereGeometry(.15,8,6);headG.translate(0,1.0,0);
  const hatG=new THREE.ConeGeometry(.34,.2,10,1);hatG.translate(0,1.19,0);
  FI.figBody=new THREE.InstancedMesh(bodyG,FI.mat.body,FI_MAXFIG);FI.figHead=new THREE.InstancedMesh(headG,FI.mat.head,FI_MAXFIG);FI.figHat=new THREE.InstancedMesh(hatG,FI.mat.hat,FI_MAXFIG);
  for(const m of[FI.figBody,FI.figHead,FI.figHat]){m.frustumCulled=false;m.count=0;scene.add(m)}
  fiBoatsInit();
  FI.pad.visible=!!FI.quay;FI.pier.visible=!!FI.quay;FI.posts.visible=!!FI.quay;
  fiStockStep();fiSeedShoals(fiDay());
  return true};

FI.dawn=function(){if(!FI.inited&&!FI.init())return;const d=fiDay();
  fiStockStep();fiSeedShoals(d);fiPlanTrips(d)};

FI.frame=function(dt){if(!FI.inited&&!FI.init())return;
  dt=Math.min(.25,Math.max(0,+dt||0));FI.t+=dt;
  if(typeof day!=='number')FI.H+=dt;
  const h=fiNow();
  fiBoatsStep(h);
  fiShoalsStep(dt);
  fiDrawFish();
  fiFigsStep();fiFigsDraw();
  FI.glint.material.opacity=.85*fiGlint(fiHour());
};

FI.setQuay=function(on){FI.quay=on?1:0;
  if(FI.inited){FI.pad.visible=!!on;FI.pier.visible=!!on;FI.posts.visible=!!on;if(!on)for(const b of FI.boats)b.trip=null}};

FI.setContext=function(o){if(o)for(const k in o)FI.ctx[k]=o[k]};

// ---- optional fish model for the schools (no model is named here, so the shareable build stays procedural) ----
// fiFishFit: pure, so the test runs headless. Takes xyz positions in the model's own space and returns them centred on
// the box, long axis on z with the nose at +z (the model's convention), scaled so the length is FI_FISH_LEN.
const FI_FISH_LEN=1.3;
function fiFishFit(pos){
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
  for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2,len=(z1-z0)||1,s=FI_FISH_LEN/len;
  const out=new Float32Array(pos.length);
  for(let i=0;i<pos.length;i+=3){out[i]=(pos[i]-cx)*s;out[i+1]=(pos[i+1]-cy)*s;out[i+2]=(pos[i+2]-cz)*s}
  return out};

// FI.setFishGeometry(geo): geo is a BufferGeometry with position (and optional color, normal, index) in the model's own
// space, no transform applied. Pass null to go back to the drawn fish. Returns true when the swap happened.
// Caller owns the model and its licence; this module only reads the attributes.
FI.setFishGeometry=function(geo){
  if(!FI.inited&&!FI.init())return false;
  let g;
  if(geo&&geo.attributes&&geo.attributes.position){
    g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(fiFishFit(geo.attributes.position.array),3));
    if(geo.attributes.normal)g.setAttribute('normal',new THREE.BufferAttribute(geo.attributes.normal.array,3));
    if(geo.attributes.color)g.setAttribute('color',new THREE.BufferAttribute(geo.attributes.color.array,geo.attributes.color.itemSize));
    if(geo.index)g.setIndex(geo.index);
  }else g=FI.fishGeoProc;
  const old=FI.fish,cap=old.instanceMatrix?old.instanceMatrix.count:FI_MAXF;
  FI.mat.fish.vertexColors=!!(g.attributes&&g.attributes.color);FI.mat.fish.needsUpdate=true;
  const I=new THREE.InstancedMesh(g,FI.mat.fish,cap);
  I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
  I.frustumCulled=false;I.count=old.count;I.visible=old.visible;
  scene.remove(old);scene.add(I);FI.fish=I;FI.fishModel=(g!==FI.fishGeoProc)?1:0;
  return true};


FI.save=function(){return{
  fish:{v:1,C:FI.S,quay:FI.quay,total:Math.round(FI.total)}}};

FI.load=function(d){if(!d)return;const f=d.fish||{};   // an old save's lev block is ignored
  FI.S=+f.C||0;FI.total=+f.total||0;FI.setQuay(!!f.quay)};
