// ---------- pierworks.js: the Quay pier grows, raised by its own crew of pier builders (27 Nov 2026) ----------
// Forest: "the pier will grow as well, add more builders for the pier."
// A seeded plan of pier pieces (main pier extensions south, finger jetties east and west, a T-head at the tip). Each piece unlocks when the
// town's DEMAND (people, shacks, boats; never a day number) crosses its seeded threshold, is paid for in beams (ST.beam), and is raised by
// the pier crew: dedicated builders (job 'pierwright') who come down the Cove Stair at 06:30, lay piles then stringers then planks piece by
// piece while you watch, and go home at 19:00. The crew grows with the pier (one more builder per 3 pieces built, up to crewMax).
// Decks only go on valid shoreline: inside the cove water box, attached to the pier, clear of the Quay pad, the fishing moorings, the ferry,
// the shanty boats and the hulk, and fishing boat trips are re-aimed so they never sail through a deck (PW.fixTrips).
// Procedural and original: safe for the shareable build. No day numbers; everything seeded from WORLD_SEED.
// Separate from tidewrack2.js on purpose (the mill and shanty thread edits that file).
const PW=(function(){
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const cfg={on:true,
  sea:-12,deckY:-11,                 // sea level and deck top (the Quay pad top is -11)
  startZ:34,maxZ:72,                 // existing pier ends at z 34; Forest chose 50 m past the pad edge (z 22) = z 72
  water:{x0:-26,x1:26,z0:22,z1:80},  // the cove water box decks may stand in (FI_BOX is x -28..28)
  mainW:3,fingW:2,fingerMax:3,tipW:8.4,tipD:2.4,
  thr0:5,step:4.5,                   // demand needed for piece i = thr0 + i*step*(0.8..1.2)
  beamPerM2:2.4,hoursPerM2:.45,      // beams per square metre of deck; crew-hours per square metre
  crewMax:4,crewPer:3,               // crew = 1 + pieces built / crewPer, up to crewMax
  h0:7,h1:17,secPerHour:20,spawnEvery:4,
  spawn:[0,1],top:[0,1],lounge:[4,15.2],   // spawn = top of the Cove Stair (promenade); the crew walks down at dawn and up at dusk
  stair:[[-6,13.4],[-3,19],[-.9,17.6],[-.9,8.6],[-1.4,6.4],[-10.6,6.1],[-12.5,4.2],[-10.6,2.4],[-2.4,2.4],[0,1]],   // bottom to top, tidewrack2.js stairPts (x,z). Replace cfg.stair if the trestle rebuild moves the stair; window.__stairPts() overrides it
  leave:18.5,arrive:6,
  moor:{x:-3.5,z:24.5,n:3,gap:2.6,hx:.9,hz:2.9},   // fishing.js FI_MOOR: three boats, hull about 1.8 x 5.5 m
  clear:.8};
const S={plan:[],built:[],cur:null,crew:[],ctx:null,t:0,since:0,spawned:0,seed:20261126,planKey:'',stat:{started:0,done:0,skipped:0,waits:0,fixed:0},W:{}};

// ============ the plan: pure, seeded ============
function makePlan(seed,c){c=c||cfg;const r=(i,k)=>hsh(seed,i,k,917),items=[];
  const mainEnd=Math.max(c.startZ+6,c.maxZ-Math.floor(r(0,1)*6));let z=c.startZ,i=0,last={E:[],W:[]},nf={E:0,W:0};
  while(z<mainEnd-.01){const len=Math.min(mainEnd-z,3+Math.floor(r(i,2)*3));
    items.push({id:'M'+i,k:'M',x0:-c.mainW/2,x1:c.mainW/2,z0:z,z1:z+len,w:c.mainW});z+=len;i++;
    // a finger now and then, never on top of the last on that side
    if(r(i,3)<.5&&items.length>=2){const side=r(i,4)<.6?'E':'W',zc=Math.round((c.startZ+2+r(i,5)*(z-c.startZ-3))*2)/2;
      if(nf[side]<c.fingerMax&&last[side].every(q=>Math.abs(zc-q)>=6)&&(side==='E'||zc>=30)&&zc>=c.startZ-2&&zc<=z-1){
        const len2=4+Math.floor(r(i,6)*4),sg=side==='E'?1:-1,xa=sg*c.mainW/2;nf[side]++;last[side].push(zc);
        items.push({id:'F'+side+nf[side],k:'F',side,x0:Math.min(xa-sg*.1,xa+sg*len2),x1:Math.max(xa-sg*.1,xa+sg*len2),z0:zc-c.fingW/2,z1:zc+c.fingW/2,w:c.fingW,len:len2,zc,sg})}}}
  items.push({id:'T',k:'T',x0:-c.tipW/2,x1:c.tipW/2,z0:mainEnd,z1:mainEnd+c.tipD,w:c.tipD});
  let n=0;for(const it of items){it.i=n++;it.thr=c.thr0+it.i*c.step*(.8+.4*r(it.i,7));it.area=(it.x1-it.x0)*(it.z1-it.z0);it.cost=Math.ceil(it.area*c.beamPerM2);it.need=it.area*c.hoursPerM2;
    it.st=0;it.work=0;it.paid=0;it.tone=hsh(seed,it.i,8,3)}
  return items}
const rectsHit=(a,b,m)=>a.x0<b.x1+m&&a.x1>b.x0-m&&a.z0<b.z1+m&&a.z1>b.z0-m;
const inWater=(it,c)=>{c=c||cfg;const w=c.water;return it.x0>=w.x0&&it.x1<=w.x1&&it.z0>=w.z0&&it.z1<=w.z1};
// fixed obstacles: the Quay pad and its 3 m strip, the pier that already stands, and the three fishing moorings
function staticRects(c){c=c||cfg;const m=c.moor,o=[{x0:-10,x1:10,z0:8,z1:22,n:'pad'},{x0:-c.mainW/2,x1:c.mainW/2,z0:22,z1:c.startZ,n:'pier'}];
  for(let k=0;k<m.n;k++){const x=m.x-k*m.gap;o.push({x0:x-m.hx,x1:x+m.hx,z0:m.z-m.hz,z1:m.z+m.hz,n:'moor'+k,moor:1})}return o}
// can this piece stand? a piece attached to the main pier is allowed to touch it; everything else must keep clear
function valid(it,c,dyn){c=c||cfg;if(!inWater(it,c))return'shore';
  for(const o of staticRects(c)){if(o.n==='pier'){if(it.k==='M'&&it.z0<c.startZ-.01)return'pier';continue}if(rectsHit(it,o,c.clear*.5))return o.n}
  if(dyn)for(const o of dyn)if(rectsHit(it,o,c.clear*.5))return o.n||'boat';
  return null}
// ============ demand, unlock, crew ============
function demand(d){d=d||{};return(d.pop||0)/8+(d.shacks||0)*.7+(d.boats||0)*1.2+(d.quay?3:0)}
const unlocked=(plan,D)=>plan.filter(p=>p.thr<=D).length;
const crewWanted=(built,active,c)=>{c=c||cfg;return active||built?Math.min(c.crewMax,1+Math.floor(built/c.crewPer)):0};
function builtMainEnd(){let z=cfg.startZ;for(const p of S.built)if(p.k==='M'&&p.st===2)z=Math.max(z,p.z1);return z}
function ready(it){ // is the thing this piece hangs on built?
  if(it.k==='M')return S.plan.filter(p=>p.k==='M'&&p.i<it.i).every(p=>p.st===2);
  if(it.k==='F')return builtMainEnd()>=it.zc+it.w/2+.4;
  return S.plan.filter(p=>p.k==='M').every(p=>p.st===2)}
// ============ building one piece: queue -> paid -> raised ============
function dynObstacles(){return S.ctx&&S.ctx.boats?S.ctx.boats():[]}
function tryStart(){if(S.cur)return false;const D=demand(S.ctx&&S.ctx.demand?S.ctx.demand():{}),U=unlocked(S.plan,D);
  const it=S.plan.find(p=>p.st===0&&p.i<U&&ready(p));if(!it){S.stat.waits++;return false}
  const bad=valid(it,cfg,dynObstacles());if(bad){if(bad==='shore'||bad==='pad'||bad==='pier'||/^moor/.test(bad)){it.st=3;S.stat.skipped++;if(S.ctx&&S.ctx.emit)S.ctx.emit('pier.skipped',{id:it.id,why:bad});return false}S.stat.waits++;return false}   // a boat in the way: wait
  if(S.ctx&&S.ctx.beams&&S.ctx.beams()<it.cost){S.stat.waits++;S.wait='timber';return false}
  if(S.ctx&&S.ctx.take)S.ctx.take(it.cost);it.paid=1;it.st=1;it.work=0;S.cur=it;S.built.push(it);S.stat.started++;S.wait=null;
  if(S.ctx&&S.ctx.onStart)S.ctx.onStart(it);return true}
function finish(it){it.st=2;it.work=it.need;S.cur=null;S.stat.done++;
  if(S.ctx){if(S.ctx.onDone)S.ctx.onDone(it);if(S.ctx.emit)S.ctx.emit('pier.grown',{id:it.id,k:it.k,built:S.stat.done,end:builtMainEnd()})}}
const progress=it=>it.need>0?Math.min(1,it.work/it.need):1;
// ============ where the crew stands ============
function workSpot(it,idx,n){const f=Math.max(.05,progress(it)),lane=n>1?(idx-(n-1)/2)*.7:0;
  if(it.k==='M')return{x:Math.max(-1,Math.min(1,lane*.8)),z:it.z0+f*(it.z1-it.z0)-.5,face:0};
  if(it.k==='F'){const e=it.sg*(1.5+f*it.len-.5);return{x:e,z:it.zc+lane*.5,face:it.sg>0?Math.PI/2:-Math.PI/2}}
  return{x:lane*2.2,z:it.z0+.6+f*(it.z1-it.z0-1.2),face:0}}
function lounge(idx){const L=cfg.lounge;return{x:L[0]+(idx%3)*.9,z:L[1]+Math.floor(idx/3)*.9}}
function routeTo(a,x,z){const p=[];if(a.z<22.4&&z>=22.4)p.push([0,22.6]);else if(a.z<22.4)return[[x,z]];
  if(Math.abs(a.x)>1.3&&a.z>=22.4&&Math.abs(x)<1.5)p.push([0,a.z]);
  if(Math.abs(x)>1.6){p.push([0,z]);}p.push([x,z]);return p}
// ============ per-person tick (pure over ctx) ============
const G_=new WeakMap();
function stOf(a){let G=G_.get(a);if(!G){G={idx:0,hid:0,at:0,mode:'',t:0};G_.set(a,G)}return G}
function stairPts(){let L=null;try{if(typeof window!=='undefined'&&typeof window.__stairPts==='function')L=window.__stairPts()}catch(e){}return(L||cfg.stair).map(p=>[p[0],p[1]])}
const stairDown=()=>stairPts().reverse().filter(p=>p[1]>=1).slice(0,-1).concat([[-.9,17.6]]);   // top of the stair to the pad
const stairUp=()=>[[-.9,17.6]].concat(stairPts().slice(2));                                        // pad to the top
function setHid(a,G,on){if(on&&!G.hid){G.hid=1;a.pHid=1;a.sit=0;a.swing=0;a.path=[];a.y=-400;if(a.g)a.g.position.y=-400}
  if(!on&&G.hid){G.hid=0;G.leaving=0;a.pHid=0;a.x=cfg.top[0];a.z=cfg.top[1];a.y=0;if(a.g)a.g.position.set(a.x,a.y,a.z);a.path=stairDown()}}
function tick(a,dt){const c=S.ctx;if(!c)return;const G=stOf(a),h=c.hour(),night=h>=cfg.leave||h<cfg.arrive;
  if(night){if(G.hid)return;
    if(!G.leaving){G.leaving=1;a.swing=0;a.sit=0;a.path=a.z<2?[]:stairUp()}
    if(a.path.length&&h<cfg.leave+2.5&&h>=cfg.leave)return;       // walking up the stair
    setHid(a,G,1);return}
  setHid(a,G,0);G.leaving=0;const live=S.crew.filter(q=>!stOf(q).hid),idx=Math.max(0,S.crew.indexOf(a)),it=S.cur;
  const working=h>=cfg.h0&&h<cfg.h1&&!(c.torrent&&c.torrent())&&it&&it.st===1;
  if(a.path.length)return;
  if(working){const sp=workSpot(it,idx,Math.max(1,S.crew.length)),d=Math.hypot(a.x-sp.x,a.z-sp.z);
    if(d>.6){a.sit=0;a.swing=0;a.path=routeTo(a,sp.x,sp.z);G.mode='go';return}
    a.sit=0;a.swing=1;a.face=sp.face;G.mode='work';a.y=cfg.deckY;it.work+=dt/(c.secPerHour?c.secPerHour():cfg.secPerHour);
    if(it.work>=it.need)finish(it);return}
  // off the work: wait at the quay, sitting on a crate in the evening
  a.swing=0;const q=lounge(idx),d=Math.hypot(a.x-q.x,a.z-q.z);G.mode='rest';
  if(d>.7){a.sit=0;a.path=routeTo(a,q.x,q.z);return}
  a.sit=h>=17&&h<19||c.rain&&c.rain()?1:0;a.face=Math.PI}
function say(a){const G=G_.get(a);if(!G)return'';if(G.hid)return'gone home up the Cove Stair';const it=S.cur;
  if(G.mode==='work'&&it)return it.k==='F'?'laying planks on the new jetty':it.k==='T'?'building the pier head':'driving piles and laying deck on the pier';
  if(S.wait==='timber')return'waiting for timber for the next stretch of pier';return'resting on the quay'}
// ============ boats never sail through a deck ============
function segHit(x0,z0,x1,z1,r,m){const dx=x1-x0,dz=z1-z0;let t0=0,t1=1;
  for(const[p,q,lo,hi]of[[-dx,x0-(r.x0-m),0,0],[dx,(r.x1+m)-x0,0,0],[-dz,z0-(r.z0-m),0,0],[dz,(r.z1+m)-z0,0,0]]){if(Math.abs(p)<1e-9){if(q<0)return false}else{const t=q/p;if(p<0){if(t>t1)return false;if(t>t0)t0=t}else{if(t<t0)return false;if(t<t1)t1=t}}}
  return t0<=t1}
function hitsPier(x0,z0,x1,z1,items){items=items||S.plan;for(const p of items){if(p.st===3)continue;if(segHit(x0,z0,x1,z1,p,1.2))return true}return false}
function fixTrips(boats,items){let n=0;items=items||S.plan.filter(p=>p.st===1||p.st===2||p.st===0&&p.i<unlocked(S.plan,demand(S.ctx&&S.ctx.demand?S.ctx.demand():{}))+2);
  for(const b of boats||[]){const t=b.trip;if(!t||b.mx==null)continue;
    const bad=(tx,tz)=>hitsPier(b.mx,b.mz,tx,tz,items);
    if(!bad(t.tx,t.tz))continue;
    const cands=[[-Math.abs(t.tx)-3,t.tz],[-Math.abs(t.tx)-12,t.tz+4],[-Math.abs(t.tx),Math.max(cfg.water.z0+1,t.tz-6)],[-24,t.tz],[-20,Math.max(25,t.tz-12)]];
    for(const q of cands){const tx=Math.max(cfg.water.x0+1,q[0]);if(!bad(tx,q[1])){t.tx=tx;t.tz=q[1];n++;S.stat.fixed++;break}}}
  return n}
// ============ queries for ground(), berths, saves ============
function floor(x,z){for(const p of S.built){if(p.st!==2)continue;if(x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1)return cfg.deckY}return null}
function berths(){const o=[];for(const p of S.built)if(p.st===2&&p.k==='F')o.push({x:p.x0+(p.sg>0?p.len+1.2:-1.2-p.len),z:p.zc+(p.sg>0?-1:1)*1.8,id:p.id});return o}
function save(){return{v:1,seed:S.seed,built:S.built.map(p=>({id:p.id,st:p.st,w:Math.round(p.work*100)/100})),sp:S.spawned,names:S.crew.map(a=>a.name)}}
function load(d){if(!d)return;S.pendingNames=d.names||[];S.spawned=d.sp|0;for(const b of d.built||[]){const p=S.plan.find(q=>q.id===b.id);if(!p)continue;if(S.built.indexOf(p)<0)S.built.push(p);p.st=b.st;p.work=b.w;p.paid=1;if(p.st===1)S.cur=p;if(p.st===2)p.work=p.need}}
function reset(seed){S.seed=seed|0;S.plan=makePlan(S.seed,cfg);S.built=[];S.cur=null;S.crew=[];S.stat={started:0,done:0,skipped:0,waits:0,fixed:0};S.spawned=0;S.wait=null}
function install(ctx){S.ctx=ctx;reset(ctx.seed?ctx.seed():S.seed);return PW}
const PWm={cfg,S,hsh,makePlan,valid,staticRects,inWater,rectsHit,demand,unlocked,crewWanted,ready,tryStart,finish,progress,workSpot,lounge,routeTo,tick,stOf,say,segHit,hitsPier,fixTrips,stairDown,stairUp,stairPts,floor,berths,save,load,reset,install,builtMainEnd,setHid};
return PWm})();
if(typeof module!=='undefined')module.exports=PW;
// ---- game wiring (only inside the game closure, after fishing, shantytown, routines; skipped under node) ----
if(typeof jTick==='function'&&typeof moveA==='function'&&typeof builder==='function'&&typeof OORT!=='undefined'&&typeof FI!=='undefined'&&typeof scene!=='undefined'){
 const hourNow=()=>(typeof dayF==='number'?dayF:.5)*24;
 const boxes=[];                                                   // [w,h,d,x,y,z,col] ordered: piles, stringers, planks root to tip, then props
 const MAT=new THREE.MeshLambertMaterial({vertexColors:true});
 function meshOf(q){const n=q.length,pos=new Float32Array(n*108),nor=new Float32Array(n*108),col=new Float32Array(n*108);let o=0;
  for(const b of q){const g=new THREE.BoxGeometry(b[0],b[1],b[2]).toNonIndexed(),c=new THREE.Color(b[6]);g.translate(b[3],b[4],b[5]);const p=g.attributes.position.array,m=g.attributes.normal.array;
   pos.set(p,o*3);nor.set(m,o*3);for(let i=0;i<36;i++){col[(o+i)*3]=c.r;col[(o+i)*3+1]=c.g;col[(o+i)*3+2]=c.b}o+=36;g.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Mesh(g,MAT);m.frustumCulled=false;return m}
 function pieceBoxes(it){const q=[],Y=PW.cfg.deckY-.04,t=it.tone,tone=c=>{const k=.9+t*.2;return((((c>>16&255)*k)|0)<<16)|((((c>>8&255)*k)|0)<<8)|(((c&255)*k)|0)},alongX=it.k==='F';
  const pil=0x4a3a28,str=0x5e4630,pl=[0x9a7a52,0x8f7049,0xa4835a];
  // piles along both long edges
  if(alongX){for(let x=it.x0+.4;x<=it.x1;x+=1.8)for(const s of[-1,1])q.push([.24,4.6,.24,x,Y-2.5,(it.z0+it.z1)/2+s*(it.w/2-.2),pil])}
  else for(let z=it.z0+.4;z<=it.z1;z+=1.8)for(const s of[-1,1])q.push([.24,4.6,.24,s>0?it.x1-.25:it.x0+.25,Y-2.5,z,pil]);
  if(it.k==='T')for(let x=it.x0+.6;x<=it.x1;x+=1.8)for(const s of[-1,1])q.push([.24,4.6,.24,x,Y-2.5,s>0?it.z1-.2:it.z0+.2,pil]);
  // stringers
  if(alongX)for(const s of[-1,1])q.push([it.x1-it.x0,.2,.16,(it.x0+it.x1)/2,Y-.32,(it.z0+it.z1)/2+s*(it.w/2-.2),str]);
  else for(const s of[-1,1])q.push([.16,.2,it.z1-it.z0,s>0?it.x1-.25:it.x0+.25,Y-.32,(it.z0+it.z1)/2,str]);
  // planks, root to tip
  if(alongX){const n=Math.round((it.x1-it.x0)/.4);for(let i=0;i<n;i++){const x=it.sg>0?it.x0+.2+i*.4:it.x1-.2-i*.4;q.push([.36,.12,it.w,x,Y-.06,(it.z0+it.z1)/2,tone(pl[i%3])])}}
  else{const n=Math.round((it.z1-it.z0)/.4),W=it.x1-it.x0;for(let i=0;i<n;i++)q.push([W,.12,.36,(it.x0+it.x1)/2,Y-.06,it.z0+.2+i*.4,tone(pl[i%3])])}
  q.push(null);                                                    // marker: everything after is props, shown when the piece is done
  // props: bollards at the corners, lantern post and a crate or barrel, seeded
  const r=k=>PW.hsh(S_seed(),it.i,k,55),bl=(x,z)=>q.push([.2,.45,.2,x,Y+.22,z,0x3a3026]),lamp=(x,z)=>{q.push([.08,2.0,.08,x,Y+1.0,z,0x3a3026]);q.push([.16,.2,.16,x,Y+2.05,z,0xffd27a])};
  if(it.k==='M'){bl(-1.25,it.z1-.3);bl(1.25,it.z1-.3);if(r(1)<.6)lamp(r(2)<.5?-1.3:1.3,it.z0+(it.z1-it.z0)/2)}
  else if(it.k==='F'){const e=it.sg>0?it.x1-.3:it.x0+.3;bl(e,it.z0+.3);bl(e,it.z1-.3);lamp(e,it.zc);
   if(r(3)<.7)q.push([.5,.42,.5,it.sg>0?it.x0+1.4:it.x1-1.4,Y+.21,it.zc+.3,0x7a5a3a]);if(r(4)<.5)q.push([.46,.62,.46,it.sg>0?it.x0+2.2:it.x1-2.2,Y+.31,it.zc-.3,0x5e4a36])}
  else{bl(it.x0+.4,it.z1-.3);bl(it.x1-.4,it.z1-.3);lamp(it.x0+.5,it.z1-.4);lamp(it.x1-.5,it.z1-.4);q.push([.12,2.6,.12,0,Y+1.3,it.z0+.8,0x4a3a28]);q.push([1.6,.1,.1,.7,Y+2.55,it.z0+.8,0x4a3a28]);q.push([.5,.42,.5,-2,Y+.21,it.z0+1.4,0x7a5a3a])}
  return q}
 const S_seed=()=>PW.S.seed;
 const VIS=new Map();
 function show(it){let v=VIS.get(it);if(!v){const all=pieceBoxes(it),k=all.indexOf(null),body=all.slice(0,k),props=all.slice(k+1);v={m:meshOf(body.concat(props)),nb:body.length,np:props.length};v.m.geometry.setDrawRange(0,0);scene.add(v.m);VIS.set(it,v)}
  const p=PW.progress(it),n=it.st===2?v.nb+v.np:Math.floor(p*v.nb);v.m.geometry.setDrawRange(0,n*36);return v}
 // keep the world's own data out of the way: items on a spawned crew
 const ctx={seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,hour:hourNow,secPerHour:()=>20,
  demand:()=>({pop:agents.length,shacks:typeof SHANTY!=='undefined'?SHANTY.shacks.filter(k=>k.stage>=k.doneDawns).length:0,boats:FI.boats?FI.boats.length:0,quay:FI.quay?1:0}),
  beams:()=>ST.beam,take:n=>{ST.beam-=n},torrent:()=>typeof CAVES!=='undefined'&&CAVES.some(c=>step(c.f)===3),rain:()=>!!(OORT.weather&&OORT.weather.rain>.5),
  emit:(n,d)=>{if(OORT.emit)OORT.emit(n,d)},
  boats:()=>{const o=[];if(window.__TW2)for(const b of window.__TW2.boats){const g=b.g;if(!g)continue;const L=b.kind==='hulk'?9:b.kind==='ferry'?4.6:3.2;o.push({x0:g.position.x-L/2,x1:g.position.x+L/2,z0:g.position.z-1.2,z1:g.position.z+1.2,n:'boat'})}
   for(const b of FI.boats||[])if(b.mv)o.push({x0:b.x-1,x1:b.x+1,z0:b.z-2.5,z1:b.z+2.5,n:'fishboat'});return o},
  onDone:it=>{show(it);if(typeof log==='function'&&!(typeof fast!=='undefined'&&fast))log('Day '+day+': the pier crew finish '+(it.k==='F'?'a new jetty on the '+(it.side==='E'?'east':'west')+' side of the pier':it.k==='T'?'the pier head, with a crane post and lanterns':'another stretch of the pier')+'.')},
  onStart:it=>{show(it)}};
 PW.install(ctx);
 if(typeof JT!=='undefined')JT.pierwright='raising the pier';if(typeof WSJ!=='undefined')WSJ.pierwright='mallet';
 function adopt(a){a.pier=1;a.job='pierwright';a.title='Pier builder';a.mode='pier';PW.S.crew.push(a);PW.stOf(a)}
 const _j=jTick,_b=typeof bTick==='function'?bTick:null;
 jTick=function(a,dt){if(a.pier&&PW.cfg.on)return PW.tick(a,dt/(typeof BS==='number'&&BS>0?BS:1));return _j(a,dt)};
 const _mA=moveA;moveA=function(a,dt){if(a.pHid)return;_mA(a,dt)};

 OORT.on('frame','pierworks',()=>{if(PW.cfg.on)for(const it of PW.S.built)if(it.st===1)show(it)});
 OORT.on('tick','pierworks',dt=>{if(!PW.cfg.on||!FI.quay)return;const s=PW.S;s.since+=dt;
  if(s.since<PW.cfg.spawnEvery)return;s.since=0;
  if(s.pendingNames&&s.pendingNames.length){const nm=s.pendingNames;s.pendingNames=null;for(const a of agents)if(nm.includes(a.name)&&!a.pier)adopt(a)}
  PW.tryStart();
  for(let i=s.crew.length-1;i>=0;i--)if(agents.indexOf(s.crew[i])<0)s.crew.splice(i,1);
  const want=PW.crewWanted(s.built.filter(p=>p.st===2).length,!!s.cur,PW.cfg);
  if(s.crew.length<want&&agents.length<90){const a=builder(PW.cfg.spawn[0],PW.cfg.spawn[1]);adopt(a);if(hourNow()>=PW.cfg.leave||hourNow()<PW.cfg.arrive)PW.stOf(a).hid=0,PW.setHid(a,PW.stOf(a),1);else a.path=PW.stairDown();s.spawned++;
   if(typeof log==='function'&&!(typeof fast!=='undefined'&&fast))log('Day '+day+': '+a.name+(s.crew.length===1?' comes down the Cove Stair to raise the pier.':' joins the pier crew.'))}});
 // fishing boat trips are re-aimed around decks after each dawn plan
 const _dawn=FI.dawn;FI.dawn=function(){_dawn.apply(this,arguments);try{PW.fixTrips(FI.boats)}catch(e){}};
 OORT.save.register('pierworks',{version:1,order:63,save:()=>PW.save(),load:d=>{if(d){PW.load(d);for(const it of PW.S.built)show(it)}}});
 window.__pw=PW;window.pwGround=PW.floor}
