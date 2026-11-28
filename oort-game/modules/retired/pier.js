// ---------- The Fishers' Pier grows (modules/pier.js, 27 Nov 2026) ----------
// Forest: "the pier will grow as well, add more builders for the pier".
// Global-closure style like fishing.js / shantytown.js. Needs scene, THREE for drawing; everything else is optional, so the sim runs in node.
// The pier fishing.js draws (landing pad z 12..22, pier x -1.5..1.5, z 22..34, six posts) is stage 0 and is left alone. This module adds
// SIX stages seaward and sideways (z 34..54, x -9..9). A stage starts when the town and fleet are big enough (PIER.load(), see below),
// never on a day number. Each stage adds deck planks, piles, a berth, lamps, crates and a crane or hoist stub, and is BUILT BY A CREW:
// builder agents walk to the timber, take a load (2 beams, one per shoulder), carry it out along the pier and nail it down. The crew grows
// with the pier (2 builders at stage 1, up to 8 at stage 6). Unbuilt parts of the active stage show as scaffolding and stacked planks.
// Seeds: every roll is pierRng(name) from PIER.seed (WORLD_SEED): which side the first finger jetty goes, plank run lengths, crate piles,
//   crane side, lamp spacing, threshold jitter (+-8%). Different worlds, different piers.
// Clear of Tidewrack (shantytown.js, tidewrack2.js): everything here is inside PIER_BOX = x -9..9, z 22.4..54. Tidewrack stays z <= 21
//   (shacks z 9..17, boardwalk z 12.2..13.8, stair landing z 17..21, pad z 12..22). pier.test.js checks that against shantytown.js.
// Adoption, hooks, save: see pier.ADOPT.md.

const PIER_Y=-11,PIER_SEA=-12,PIER_BOX={x0:-9,x1:9,z0:22.4,z1:54};
const PIER_NEED=[.12,.2,.3,.42,.55,.7];                         // load index thresholds per stage (TG), jittered per world
const PIER_POP=[60,90,130,180,240,320];                         // and minimum population (TG)
const PIER_CAP=8;                                               // most pier builders at once

const PIER={inited:0,seed:0,stage:0,active:0,work:0,built:{},stages:null,crew:[],ctx:{quay:0,pop:0,boats:3,landed:0,trade:0},
  hooks:{},stats:{units:0,loads:0,fallback:0},mesh:null,t:0,lastLoad:0};

function pierRng(name){let s=(2166136261^(PIER.seed|0))>>>0;for(let i=0;i<name.length;i++){s^=name.charCodeAt(i);s=Math.imul(s,16777619)>>>0}
  return function(){s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pierClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function pierPost(t,p){if(typeof OORT!=='undefined'&&OORT.post){try{OORT.post(t,p)}catch(e){}}}
function pierLog(s){if(typeof log==='function'&&!(typeof fast!=='undefined'&&fast)){try{log(s)}catch(e){}}}

// ---- stage plans (derived from the seed, so never saved) ----
// part kinds and work cost: plank 1 (a 2 m deck run, 3 m wide unless w says), pile 2, lamp 1, crate 1, berth 2, crane 6
const PIER_COST={plank:1,pile:2,lamp:1,crate:1,berth:2,crane:6};
function pierPlan(){
  const R=pierRng('pier.plan'),side=R()<.5?-1:1,S=[];                  // side of the first finger jetty
  const jit=()=>1+(R()-.5)*.16;
  const run=(x,z0,z1,w)=>{const a=[];for(let z=z0;z<z1-.01;z+=2)a.push({k:'plank',x,z:z+1,w,d:Math.min(2,z1-z)});return a};
  const across=(x0,x1,z,d)=>{const a=[];for(let x=x0;x<x1-.01;x+=2)a.push({k:'plank',x:x+Math.min(2,x1-x)/2,z,w:Math.min(2,x1-x),d});return a};
  const pilesAlong=(xs,zs)=>{const a=[];for(const z of zs)for(const x of xs)a.push({k:'pile',x,z});return a};
  const lamp=(x,z)=>({k:'lamp',x,z});
  const crates=(x,z,n)=>{const a=[];for(let i=0;i<n;i++)a.push({k:'crate',x:x+(R()-.5),z:z+(R()-.5)*1.2,s:.5+R()*.3,yaw:R()*3});return a};
  // 1: seaward planks z 34..40, piles, a west-side berth, two lamps
  S.push({id:1,name:'Seaward planks',parts:[].concat(run(0,34,40,3),pilesAlong([-1.6,1.6],[36,40]),[{k:'berth',id:'B1',x:-2.6,z:37,yaw:Math.PI/2,ax:-1.25,az:37,al:'z'},lamp(-1.4,38),lamp(1.4,38)])});
  // 2: finger jetty off the spine (side from seed) at z 29..31.4, berths either side, lamps, first crates
  const fx=side*1.5,fe=side*(6.4+Math.round(R()*1.5));
  S.push({id:2,name:'Finger jetty',parts:[].concat(
    across(Math.min(fx,fe),Math.max(fx,fe),30.2,2.4),pilesAlong([fe+side*.2],[29.1,31.3]).concat(pilesAlong([fx+side*3.6],[29.1,31.3])),
    [{k:'berth',id:'B2',x:fx+side*3.4,z:27.9,yaw:0,ax:fx+side*3.4,az:29.1,al:'x'},{k:'berth',id:'B3',x:fx+side*3.4,z:32.5,yaw:Math.PI,ax:fx+side*3.4,az:31.3,al:'x'},lamp(fe-side*.4,29.2),lamp(fe-side*.4,31.2)],
    crates(side*4,30.2,3))});
  // 3: the hoist: a crane stub on the spine head near the landing end, more crates (fish boxes)
  S.push({id:3,name:'Hoist and crates',parts:[].concat([{k:'crane',x:-side*1.9,z:26.5,yaw:side>0?Math.PI/2:-Math.PI/2,small:1}],crates(-side*.6,25,4),crates(side*.6,33,3),[lamp(-side*1.4,24),lamp(side*1.4,27.5)])});
  // 4: seaward again z 40..48, piles, an east berth, lamps
  S.push({id:4,name:'Outer run',parts:[].concat(run(0,40,48,3),pilesAlong([-1.6,1.6],[42,44.5,48]),[{k:'berth',id:'B4',x:2.6,z:44.5,yaw:-Math.PI/2,ax:1.25,az:44.5,al:'z'},{k:'berth',id:'B5',x:-2.6,z:44.5,yaw:Math.PI/2,ax:-1.25,az:44.5,al:'z'},lamp(-1.4,44),lamp(1.4,44),lamp(-1.4,47.4)])});
  // 5: second finger on the other side at z 40.8..43.2 (stage 4 spine is there), berths, crates
  const gx=-side*1.5,ge=-side*(6+Math.round(R()*2.5));
  S.push({id:5,name:'Second finger',parts:[].concat(
    across(Math.min(gx,ge),Math.max(gx,ge),38.2,2.4),pilesAlong([ge-side*-.2],[37.1,39.3]),[{k:'berth',id:'B6',x:gx-side*3.2,z:35.9,yaw:0,ax:gx-side*3.2,az:37.1,al:'x'},{k:'berth',id:'B7',x:gx-side*3.2,z:40.5,yaw:Math.PI,ax:gx-side*3.2,az:39.3,al:'x'},lamp(ge+side*.4,37.2),lamp(ge+side*.4,39.2)],
    crates(-side*4,37.6,4))});
  // 6: T-head z 48..52 across x -6..6, big crane, lamps, last berths
  S.push({id:6,name:'T-head and crane',parts:[].concat(across(-6,6,50,4),run(0,48,48,3),pilesAlong([-5.8,-3,0,3,5.8],[48.2,51.8]),
    [{k:'crane',x:side*3.4,z:50,yaw:side>0?-Math.PI/2:Math.PI/2},{k:'berth',id:'B8',x:0,z:53,yaw:0,ax:0,az:51.6,al:'x'},{k:'berth',id:'B9',x:-5.2,z:53,yaw:0,ax:-5.2,az:51.6,al:'x'},lamp(-5.6,49),lamp(5.6,49),lamp(0,49.2)],crates(-side*3.2,50.4,4))});
  const J=pierRng('pier.jit');for(let i=0;i<S.length;i++){const s=S[i];s.need=PIER_NEED[i]*(1+(J()-.5)*.16);s.pop=Math.round(PIER_POP[i]*(1+(J()-.5)*.16));
    s.cost=s.parts.reduce((a,p)=>a+PIER_COST[p.k],0);let c=0;for(const p of s.parts){c+=PIER_COST[p.k];p.at=c}}
  return S}

// ---- load index: how hard the town leans on the pier (0..1) ----
PIER.setContext=function(c){Object.assign(PIER.ctx,c||{})};
PIER.load=function(){const c=PIER.ctx;
  return pierClamp(.3*Math.min(1,c.pop/260)+.25*Math.min(1,c.boats/8)+.25*Math.min(1,c.landed/600)+.2*Math.min(1,c.trade),0,1)};

// ---- state ----
PIER.init=function(){if(PIER.stages)return;PIER.stages=pierPlan();PIER.inited=1;PIER.drawInit()};
PIER.cur=function(){return PIER.stages&&PIER.active?PIER.stages[PIER.stage]:null};
PIER.builtParts=function(){const o=[];if(!PIER.stages)return o;
  for(let i=0;i<PIER.stages.length;i++){const s=PIER.stages[i];if(i<PIER.stage)o.push(...s.parts);else if(i===PIER.stage&&PIER.active)for(const p of s.parts)if(p.at<=PIER.work+1e-9)o.push(p)}return o};
PIER.nextPart=function(){const s=PIER.cur();if(!s)return null;return s.parts.find(p=>p.at>PIER.work+1e-9)||null};
PIER.berths=function(){return PIER.builtParts().filter(p=>p.k==='berth')};
PIER.fleetCap=function(){return 3+PIER.berths().length*2};         // boats the pier can keep: for the fishing module to read
PIER.size=function(){return PIER.stage+(PIER.active?PIER.work/PIER.cur().cost:0)};   // 0..6, fractional while building
PIER.crewTarget=function(){const s=PIER.cur();if(!s)return 0;return Math.min(PIER_CAP,2+PIER.stage+(s.cost>14?1:0))};
PIER.wantHires=function(){return Math.max(0,PIER.crewTarget()-PIER.crew.length)};   // core: bring this many builders to the pier

// dawn: maybe start the next stage; nobody needed => the stage still creeps on (gentle failure: a pier never stalls for lack of builders)
PIER.dawn=function(){PIER.init();const c=PIER.ctx;
  if(!PIER.active&&PIER.stage<PIER.stages.length&&c.quay){const s=PIER.stages[PIER.stage];
    if(PIER.load()>=s.need&&c.pop>=s.pop){PIER.active=1;PIER.work=0;PIER.crew.length=0;
      pierPost('pier.stage.start',{stage:s.id,name:s.name});pierLog(`The builders lay out the next stage of the Fishers' Pier: <b>${s.name}</b>.`)}}
  else if(PIER.active&&PIER.stats.units===PIER.lastUnits){PIER.addWork(.6);PIER.stats.fallback++}   // no crew work since yesterday: a little happens anyway
  PIER.lastUnits=PIER.stats.units;
  PIER.spawnBoats();PIER.drawSync()};
PIER.lastUnits=0;
PIER.addWork=function(u){const s=PIER.cur();if(!s)return;const old=PIER.work;PIER.work=Math.min(s.cost,PIER.work+u);PIER.stats.units+=PIER.work-old;
  if(PIER.work>=s.cost-1e-9){PIER.active=0;PIER.stage++;PIER.work=0;for(const a of PIER.crew)PIER.release(a);PIER.crew.length=0;
    pierPost('pier.stage.done',{stage:s.id,name:s.name,berths:PIER.berths().length});pierLog(`The <b>${s.name}</b> is finished: the Pier reaches further into the cove.`)}
  PIER.drawSync()};

// ---- the crew: real builder agents (existing builder fields: a.path, a.st, a.t, a.carry, a.w) ----
const PIER_HOOK=(n,f)=>PIER.hooks[n]||f;
function pierRoute(a,x,z){const f=PIER_HOOK('route',typeof route==='function'?route:null);return f?f(a,x,z):[[x,z]]}
function pierYard(){return PIER.hooks.yard||(typeof SP!=='undefined'?{x:SP.x+3,z:SP.z+4}:{x:0,z:8})}
function pierStock(){return PIER.hooks.stock||(typeof ST!=='undefined'?ST:null)}
function pierCarry(a,on,n){if(PIER.hooks.carry)return PIER.hooks.carry(a,on,n);
  if(typeof carry==='function'&&on){try{carry(a,0x8a6a47,'beam',n)}catch(e){}}else if(a.carry)a.carry.visible=!!on}
// an idle builder (no live lot) may join while the crew is short; core calls this at the top of bTick
PIER.claim=function(a){if(a.pier)return true;if(!PIER.active||PIER.crew.length>=PIER.crewTarget())return false;
  if(a.lot&&!a.lot.done)return false;if(a.cls&&a.cls!=='builder'&&a.job!=='builder')return false;
  a.pier=1;a.lot=null;a.st='idle';a.bag=null;PIER.crew.push(a);return true};
PIER.release=function(a){a.pier=0;a.st='idle';a.n=0;pierCarry(a,0,0);if(a.path&&a.path.length)a.path.length=0};
PIER.standAt=function(p){                                       // where a builder stands to set a part: the deck short of it
  if(p.k==='plank'||p.k==='crane'){const x=pierClamp(p.x,-1.3,1.3);return[x,p.z-1.6]}
  return[pierClamp(p.x,-1.3,1.3),p.z-1.2]};
PIER.bTick=function(a,dt){if(a.path&&a.path.length)return;
  const s=PIER.cur();if(!s){PIER.release(a);const i=PIER.crew.indexOf(a);if(i>=0)PIER.crew.splice(i,1);return}
  const y=pierYard(),stk=pierStock(),mu=(typeof mul==='number'&&mul>0?mul:1);
  if(a.st==='idle'||a.st==='rest'||a.st==='back'){a.st='go';a.path=pierRoute(a,y.x,y.z);return}
  if(a.st==='go'){const k=2;if(stk&&stk.beam!==undefined){if(stk.beam<k){a.t=3;a.st='wait';return}stk.beam-=k}
    a.n=k;pierCarry(a,1,k);a.st='haul';const p=PIER.nextPart();if(!p){a.st='idle';return}
    const st=PIER.standAt(p);a.path=pierRoute(a,st[0],st[1]);a.w=2;a.target=p;return}
  if(a.st==='wait'){a.t-=dt;if(a.t<=0)a.st='go';return}
  if(a.st==='haul'){const p=a.target||PIER.nextPart();if(!p){pierCarry(a,0,0);a.st='idle';return}a.st='nail';a.t=(p.k==='crane'?3:p.k==='pile'?1.6:.9)/mu;a.face=Math.atan2(p.x-a.x,p.z-a.z);return}
  if(a.st==='nail'){a.t-=dt;if(a.t>0)return;
    PIER.stats.loads++;const p=a.target;pierCarry(a,0,0);a.n=0;PIER.addWork(Math.max(.5,PIER_COST[p&&p.k]||1)*.5+.5);a.target=null;a.st='back';
    if(!PIER.active){const i=PIER.crew.indexOf(a);if(i>=0)PIER.crew.splice(i,1)}return}
  a.st='idle'};

// ---- ground and collisions for the core (csGround style): call twGround-like hooks from base ----
PIER.groundY=function(x,z){if(!PIER.stages)return null;
  if(x>-1.5&&x<1.5&&z>=22&&z<34)return PIER_Y;                   // stage 0, drawn by fishing.js
  for(const p of PIER.builtParts()){if(p.k!=='plank')continue;if(Math.abs(x-p.x)<=p.w/2&&Math.abs(z-p.z)<=p.d/2)return PIER_Y}return null};
PIER.blocks=function(){const o=[];for(const p of PIER.builtParts()){
  if(p.k==='pile')o.push({x0:p.x-.2,x1:p.x+.2,z0:p.z-.2,z1:p.z+.2,y0:PIER_SEA-1,pier:1});
  else if(p.k==='crane')o.push({x0:p.x-.4,x1:p.x+.4,z0:p.z-.4,z1:p.z+.4,y0:PIER_Y,pier:1});
  else if(p.k==='crate')o.push({x0:p.x-p.s/2,x1:p.x+p.s/2,z0:p.z-p.s/2,z1:p.z+p.s/2,y0:PIER_Y,pier:1})}return o};
PIER.box=PIER_BOX;

// ---- drawing: one InstancedMesh per part kind + scaffold, all procedural ----
const PIER_CAPS={plank:140,pile:60,lamp:20,crate:40,bit:24,crane:2,scaf:60,stack:12};
PIER.drawInit=function(){if(typeof THREE==='undefined'||typeof scene==='undefined'||PIER.mesh)return;
  const M=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r||.9}),G=new THREE.Group();G.name='pier';
  const mk=(g,m,n)=>{const i=new THREE.InstancedMesh(g,m,n);i.count=0;i.frustumCulled=false;G.add(i);return i};
  const deck=new THREE.BoxGeometry(1,.22,1),pile=new THREE.CylinderGeometry(.17,.2,5,6),lampg=new THREE.CylinderGeometry(.05,.06,2.2,5),crate=new THREE.BoxGeometry(1,1,1),bit=new THREE.CylinderGeometry(.1,.14,.4,6),scaf=new THREE.CylinderGeometry(.04,.04,2.6,4),stack=new THREE.BoxGeometry(1.6,.5,.4);
  PIER.mesh={G,plank:mk(deck,M(0x9a7c56),PIER_CAPS.plank),pile:mk(pile,M(0x4b3a2a),PIER_CAPS.pile),lamp:mk(lampg,M(0x2f2a26),PIER_CAPS.lamp),
    crate:mk(crate,M(0xa98458),PIER_CAPS.crate),bit:mk(bit,M(0x3a3a3a),PIER_CAPS.bit),scaf:mk(scaf,M(0xb9a37a),PIER_CAPS.scaf),stack:mk(stack,M(0xc8a874),PIER_CAPS.stack),
    head:mk(new THREE.SphereGeometry(.16,6,5),new THREE.MeshBasicMaterial({color:0xffd27a}),PIER_CAPS.lamp),crane:new THREE.Group()};
  PIER.mesh.glow=new THREE.PointLight(0xffc870,0,26,2);PIER.mesh.glow.position.set(0,PIER_Y+2.6,40);G.add(PIER.mesh.glow);
  G.add(PIER.mesh.crane);scene.add(G);PIER.drawSync()};
PIER.drawSync=function(){const m=PIER.mesh;if(!m||!PIER.stages)return;
  const v=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=new THREE.Vector3(),mt=new THREE.Matrix4(),n={};
  const put=(k,x,y,z,sx,sy,sz,yaw)=>{const i=n[k]|0;if(i>=m[k].instanceMatrix.count)return;n[k]=i+1;
    q.setFromEuler(e.set(0,yaw||0,0));mt.compose(v.set(x,y,z),q,sc.set(sx,sy,sz));m[k].setMatrixAt(i,mt)};
  for(const p of PIER.builtParts()){
    if(p.k==='plank')put('plank',p.x,PIER_Y-.11,p.z,p.w,1,p.d,0);
    else if(p.k==='pile')put('pile',p.x,PIER_SEA-.2,p.z,1,1,1,0);
    else if(p.k==='lamp'){put('lamp',p.x,PIER_Y+1.1,p.z,1,1,1,0);put('head',p.x,PIER_Y+2.3,p.z,1,1,1,0)}
    else if(p.k==='crate')put('crate',p.x,PIER_Y+p.s/2,p.z,p.s,p.s,p.s,p.yaw);
    else if(p.k==='berth'){const dx=p.al==='x'?.55:0,dz=p.al==='z'?.55:0;put('bit',p.ax-dx,PIER_Y+.2,p.az-dz,1,1,1,0);put('bit',p.ax+dx,PIER_Y+.2,p.az+dz,1,1,1,0)}}
  // scaffolding for the active stage: poles beside the next three parts, and stacked planks at the pier foot
  if(PIER.active){const s=PIER.cur();let c=0;for(const p of s.parts){if(p.at<=PIER.work+1e-9||c>=6)continue;c++;
      put('scaf',p.x-.6,PIER_Y+1.1,p.z-.6,1,1,1,0);put('scaf',p.x+.6,PIER_Y+1.1,p.z+.6,1,1,1,0)}
    const left=Math.ceil((s.cost-PIER.work)/3);for(let i=0;i<Math.min(left,PIER_CAPS.stack);i++)put('stack',2.4+(i%2)*.1,PIER_Y+.25+Math.floor(i/2)*.24,23.4,1,1,1,0)}
  for(const k of['plank','pile','lamp','crate','bit','scaf','stack','head']){m[k].count=n[k==='head'?'lamp':k]|0;m[k].instanceMatrix.needsUpdate=true}
  // cranes: a post, a jib, a rope; rebuilt only when the count changes (at most two)
  const cr=PIER.builtParts().filter(p=>p.k==='crane');if(m.crane.children.length!==cr.length){
    while(m.crane.children.length)m.crane.remove(m.crane.children[0]);
    for(const p of cr){const g=new THREE.Group(),s=p.small?.7:1,wd=new THREE.MeshStandardMaterial({color:0x6b4a2e,roughness:.9});
      const post=new THREE.Mesh(new THREE.BoxGeometry(.3,3.2*s,.3),wd);post.position.y=1.6*s;const jib=new THREE.Mesh(new THREE.BoxGeometry(.18,.18,2.6*s),wd);jib.position.set(0,3.1*s,1.1*s);
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,1.6*s,4),new THREE.MeshStandardMaterial({color:0xd8c9a6}));rope.position.set(0,2.3*s,2.3*s);
      g.add(post,jib,rope);g.position.set(p.x,PIER_Y,p.z);g.rotation.y=p.yaw;m.crane.add(g)}}};

// ---- boats at the new berths: wraps fishing.js without editing it ----
// spawnBoats(FI) adds one skiff per built berth (id 'P'+berth id) while FI.boats.length < PIER.fleetCap(). Idempotent, so call it each dawn
// (and after a load). Boats use the same fields fiPlanTrips/fiBoatsStep read (id,kind,crew,base,seed,mx,mz,trip,g), so they fish and come home to the berth.
// installBoats(FI) wraps FI.frame once to turn moored pier boats to the berth's yaw (fiBoatsStep resets yaw to 0 every frame).
PIER.spawnBoats=function(F){F=F||(typeof FI!=='undefined'?FI:null);if(!F||!F.boats||!PIER.stages)return 0;let n=0;
  for(const p of PIER.berths()){const id='P'+p.id;if(F.boats.length>=PIER.fleetCap())break;if(F.boats.some(b=>b.id===id))continue;
    const R=pierRng('pier.boat.'+p.id),b={id,kind:'skiff',crew:2,base:60+Math.round(R()*20),seed:R()*6,mx:p.x,mz:p.z,x:p.x,z:p.z,mv:0,trip:null,pier:p.id,yaw:p.yaw};
    if(typeof THREE!=='undefined'&&typeof scene!=='undefined'){const g=new THREE.Group();let kit=null;
      if(typeof fiKit==='function')kit=fiKit('SKIFF',20+F.boats.length);
      if(kit){kit.position.y=-.2;g.add(kit)}else if(typeof fiHullGeo==='function'&&F.mat){g.add(new THREE.Mesh(fiHullGeo(4.4,1.6,.75),F.mat.hull));
        const m=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,3.2,6),F.mat.mast);m.position.set(0,1.8,.5);g.add(m)}
      g.visible=false;b.g=g;scene.add(g)}else b.g={position:{set(){}},rotation:{y:0},visible:false};
    F.boats.push(b);n++}
  return n};
PIER.installBoats=function(F){F=F||(typeof FI!=='undefined'?FI:null);if(!F||F.__pierBoats)return;F.__pierBoats=1;const f=F.frame;
  F.frame=function(dt){const r=f.apply(this,arguments);for(const b of F.boats)if(b.pier&&!b.mv&&b.g)b.g.rotation.y=b.yaw;return r}};

// ---- lamps lit by the night cycle ----
// level 0..1: the game's `night` number when it exists (0 day, 1 night), else from the hour (dayF*24): dusk 18..20, dawn 5..7. Same signal as tidewrack2.
PIER.lampLevel=function(hr){if(typeof night==='number')return pierClamp(night,0,1);
  const h=hr!==undefined?hr:(typeof dayF==='number'?dayF*24:12);return h>=20||h<5?1:h>=18?(h-18)/2:h<7?(7-h)/2:0};
PIER.lamp=0;
PIER.frame=function(dt,hr){const L=PIER.lampLevel(hr);if(Math.abs(L-PIER.lamp)<.01)return;PIER.lamp=L;
  const m=PIER.mesh;if(m&&m.head){const c=m.head.material.color;c.setRGB(.3+.7*L,.25+.65*L,.2+.35*L)}
  if(m&&m.glow)m.glow.intensity=L*.9};

// ---- save and load (engine E4 section 'pier'); crew is not saved: builders re-claim after load ----
PIER.save=function(){return{v:1,stage:PIER.stage,active:PIER.active,work:PIER.work,units:PIER.stats.units,loads:PIER.stats.loads,fallback:PIER.stats.fallback}};
PIER.load2=function(d){if(!d)return;PIER.init();PIER.stage=pierClamp(d.stage|0,0,PIER.stages.length);PIER.active=d.active&&PIER.stage<PIER.stages.length?1:0;
  PIER.work=PIER.active?pierClamp(+d.work||0,0,PIER.stages[PIER.stage].cost):0;PIER.stats.units=+d.units||0;PIER.stats.loads=d.loads|0;PIER.stats.fallback=d.fallback|0;
  PIER.lastUnits=PIER.stats.units;PIER.crew.length=0;PIER.drawSync()};
if(typeof module!=='undefined')module.exports={PIER,PIER_BOX,PIER_Y,pierRng};
