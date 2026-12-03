# adopt group: uwconn (modules/uwconn.js). The Hanging Streets, batch 4: stairs, ladders, hoists and spiral towers between the Floor, the Overwalk and the
# second tier. See modules/uwconn.ADOPT.md. Named to sort AFTER upperwalk.py and balcony.py (it needs UPW, the layered path grid) and does nothing when
# the build has no UPW (the whole block is skipped, so the file is safe to adopt before batch 2).
# Wires: the module plus glue inlined before OORT.init; OORT.on('dawn') scores each cluster of the Overwalk with no way down (or too few ways) and picks a
# site beside the busiest lower path; OORT.on('tick') builds it stage by stage in work hours; a finished connector is registered with UPW.connector
# (walkers route through it by cost, the player walks it, E climbs ladders and rides hoists). Save section 'uwconn' (order 69).
# One IIFE; top-level names: none. Globals: window.__UWC (QA and later batches), UWC (the pure module, const in the game closure).
import os
_uj=os.environ.get('UWC_JS','/mnt/project-files/oort-game/modules/uwconn.js')
if 'const UPW=(function(){' in s:
  rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: uwconn (uwconn.js): the Hanging Streets, batch 4 ----------
"""+open(_uj,encoding='utf8').read()+r"""
(function(){
const SEED=String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:''),VIEW=new Map(),DYN=new Map(),GLOW=new THREE.MeshBasicMaterial({color:0xffc86a}),ROPE=new THREE.MeshStandardMaterial({color:0xb39c68,roughness:1}),SHARED=new Set([GB,GC,GR]);
const S={list:[],reg:new Set(),acts:[],actsVer:-1};
const lk=L=>L.eid||L.id||((L.name||L.kind||'lot')+'|'+Math.round(L.x)+','+Math.round(L.z));
const lotByKey=k=>{for(const L of lots)if(lk(L)===k)return L;return null};
const geoOf={c:GC,r:GR};
// ---- the world as the module sees it ----
const free=(x,z,r)=>{r=r||.5;for(let i=-1;i<8;i++){const a=i*PI/4,px=x+(i<0?0:Math.cos(a)*r),pz=z+(i<0?0:Math.sin(a)*r),c=CJ(pz)*GW+CI(px);if(c<0||c>=NC||solid[c]||blocked(px,pz)||hAt(px,pz)<-.35)return false;
  for(const Q of lots){const b=Q.b;if(b&&px>b.x0-.3&&px<b.x1+.3&&pz>b.z0-.3&&pz<b.z1+.3)return false}}return true};
const trd=(x,z)=>{let m=0;for(let i=-1;i<8;i++){const a=i*PI/4,px=x+(i<0?0:Math.cos(a)*2.5),pz=z+(i<0?0:Math.sin(a)*2.5),c=CJ(pz)*GW+CI(px);if(c>=0&&c<NC&&tread[c]>m)m=tread[c]}return Math.min(1,m/UWC.CFG.trafficScale)};
const cliff=(x,z)=>{const g=hAt(x,z);let m=0;for(let i=0;i<8;i++){const a=i*PI/4;m=Math.max(m,hAt(x+Math.cos(a)*6,z+Math.sin(a)*6)-g)}return m};
const rich=cost=>{if(typeof EC==='undefined'||!EC)return true;const td=cost*DR;if(EC.hearth&&EC.hearth.v>td*6)return true;for(const g of agents)if(gv(g)>=td*2)return true;return false};
const ctxOf=o=>Object.assign({h:hAt,free,trd,cliff,onDeck:(x,z,y)=>UPW.on(x,z,y),rich},o||{});
// ---- money: the Hearth (public works) pays when it is rich enough, else the richest household of the cluster; to the sawpit till (the mason's yard for the tower) ----
function payer(r,td){const own=r.owners||[];let who=null,best=-1;for(const g of agents)if(g.lot&&own.indexOf(lk(g.lot))>=0&&gv(g)>=td&&gv(g)>best){best=gv(g);who=g}
 if(!who&&EC.hearth&&EC.hearth.v>td*6)who=EC.hearth;return who}
const canPay=(r,a)=>{if(typeof EC==='undefined'||!EC)return true;return!!payer(r,Math.round(a)*DR)};
const payFor=(r,a)=>{if(typeof EC==='undefined'||!EC)return true;const td=Math.round(a)*DR,who=payer(r,td);if(!who)return false;const till=r.kind==='spiral'?(EC.till.yard||EC.till.sawpit||EC.chest):(EC.till.sawpit||EC.chest);return pay(who,till,td,'connector',0)===td};
const say_=s=>{try{if(!fast&&typeof log==='function')log(s)}catch(e){}};
const age=r=>r.bornT==null?0:Math.min(1,Math.max(0,(T-r.bornT)/UWC.CFG.weatherDays));
// ---- drawing: pieces by stage, a light scaffold while it is built; a hoist's car, counterweight and ropes move ----
function drop(id){const v=VIEW.get(id);if(v){for(const m of v.m){scene.remove(m);if(!SHARED.has(m.geometry))m.geometry.dispose()}VIEW.delete(id)}
 const d=DYN.get(id);if(d){for(const m of d.m){scene.remove(m);if(m.material!==ROPE&&m.geometry)m.geometry.dispose()}DYN.delete(id)}}
function build(parts,mat){const Sc=sculpt();for(const p of parts)Sc.add(geoOf[p.geo]||GB,p.c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz);return Sc.mesh(scene)}
function draw(r,force){if(r.kind==='gone'){drop(r.id);return}const a=Math.round(age(r)*10)/10,all=UWC.pieces(r,{age:a,gY:hAt}),v=VIEW.get(r.id);
 if(v&&!force&&v.n===all.length&&v.a===a&&v.s===r.state)return;drop(r.id);const Sc=sculpt(),m=[];
 for(const p of all){if(p.g){const g=new THREE.Mesh(GB,GLOW);g.position.set(p.x,p.y,p.z);g.scale.set(p.sx,p.sy,p.sz);g.rotation.set(p.rx,p.ry,p.rz,'YXZ');scene.add(g);m.push(g);continue}
  Sc.add(geoOf[p.geo]||GB,p.c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz)}
 m.push(Sc.mesh(scene));VIEW.set(r.id,{n:all.length,a,s:r.state,m});
 if(r.kind==='hoist'&&UWC.isDone(r)){const H=UWC.hoistParts(r,{age:a}),car=build(H.car),cw=build(H.cw),r1=new THREE.Mesh(GB,ROPE),r2=new THREE.Mesh(GB,ROPE);scene.add(r1);scene.add(r2);DYN.set(r.id,{H,car,cw,r1,r2,y:null,m:[car,cw,r1,r2]})}}
function placeHoist(r,d,y){const H=d.H;d.car.position.set(H.x,y,H.z);const cy=H.lo+H.hi-y;d.cw.position.set(H.cwx,cy,H.cwz);
 const ry=(top,x,z)=>{const len=Math.max(.01,H.beam-top);return[len,(H.beam+top)/2]},a=ry(y+1.6),b=ry(cy+.8);
 d.r1.scale.set(.03,a[0],.03);d.r1.position.set(H.x,a[1],H.z);d.r2.scale.set(.03,b[0],.03);d.r2.position.set(H.cwx,b[1],H.cwz)}
function hoistTick(){for(const[id,d]of DYN){const r=S.list.find(q=>q.id===id);if(!r)continue;const H=d.H;let y=null;
  if(uwPC&&uwPC.L&&uwPC.L.hoistId===id&&PL.y>=H.lo-.2&&PL.y<=H.hi+.2)y=clamp(PL.y-.05,H.lo,H.hi);
  if(y==null)for(const g of agents){if(!g.path||!g.path.length||Math.abs(g.x-H.x)>1.1||Math.abs(g.z-H.z)>1.1||g.y<H.lo-.2||g.y>H.hi+.3)continue;y=clamp(g.y-.05,H.lo,H.hi);break}
  if(y==null){const u=UWC.carU(r,performance.now());y=H.lo+(H.hi-H.lo)*u}
  if(d.y!==y){d.y=y;placeHoist(r,d,y)}}}
function sync(){for(const r of S.list)draw(r)}
// ---- register finished connectors in the layered grid (after their deck exists) and give the player prompts ----
function register(){let ch=0;for(const r of S.list){if(!UWC.isDone(r)||r.kind==='gone'||S.reg.has(r.id))continue;
  const tk=UPW.nearest(r.top[0],r.top[1],r.top[2],r.level,UPW.cfg.attach);if(tk<0)continue;if(r.footLevel>0&&UPW.nearest(r.foot[0],r.foot[1],r.foot[2],r.footLevel,UPW.cfg.attach)<0)continue;
  UPW.connector(UWC.spec(r));S.reg.add(r.id);ch=1}
 for(const r of S.list)if(r.kind==='gone'&&S.reg.has(r.id)){UPW.remove('uwc:'+r.id);S.reg.delete(r.id);ch=1}
 if(ch||S.actsVer<0)acts_()}
function acts_(){S.actsVer=1;for(const o of S.acts){const i=acts.indexOf(o);if(i>=0)acts.splice(i,1)}S.acts=[];
 for(const r of S.list)if(r.kind==='hoist'&&UWC.isDone(r)&&S.reg.has(r.id)){const tk=UPW.nearest(r.top[0],r.top[1],r.top[2],r.level,UPW.cfg.attach+1);if(tk<0)continue;const L={foot:r.foot,top:r.top,land:[UPW.st.X[tk],UPW.st.Z[tk],UPW.st.Y[tk]],hoistId:r.id};
  S.acts.push({x:r.foot[0],z:r.foot[1],y:r.foot[2],dy:1.6,r:1.8,lab:'Ride the basket up to the gallery',fn:()=>{if(typeof uwClimbStart==='function')uwClimbStart(L,1)}},
   {x:r.top[0],z:r.top[1],y:r.top[2],dy:1.6,r:1.6,lab:'Ride the basket down to the street',fn:()=>{if(typeof uwClimbStart==='function')uwClimbStart(L,0)}})}
 for(const o of S.acts)acts.push(o)}
// ---- growth ----
const busy=()=>{try{return typeof window.__HS_BUSY==='function'?(+window.__HS_BUSY()||0):0}catch(e){return 0}};
function dawnPlan(force){const snap=UWC.snapshot(UPW),pl=UWC.plan(snap,ctxOf(force&&force.ctx),S.list,{pop:force&&force.pop!=null?force.pop:agents.length,seed:SEED,busy:busy(),extra:window.__HS_DEMAND});const out=[];
 for(const q of pl){const r=UWC.record(q.site,{seed:SEED,comp:q.comp.key,owners:Array.from(q.comp.owners).map(String),why:q.why});r.owners=Array.from(q.comp.owners).map(String);
  if(!force&&!canPay(r,UWC.CFG.kinds[r.kind].cost[0]))continue;S.list.push(r);out.push(r);draw(r,1)}return out}
OORT.on('dawn','uwconn',()=>{try{const st=dawnPlan();for(const r of st){const nm={ladder:'a ladder',stair:'a timber stair',hoist:'a hoist basket',spiral:'a spiral stair tower'}[r.kind];say_(`Day ${day}: the neighbours are putting up ${nm} between the lane and the Hanging Streets.`)}}catch(e){console.warn('uwconn dawn',e)}},{order:69});
let acc=0;
OORT.on('tick','uwconn',dt=>{try{if(work&&S.list.some(r=>r.kind!=='gone'&&!UWC.isDone(r))){const ev=UWC.work(S.list,dt/DAY,{pay:(r,a)=>payFor(r,a),T});
   for(const e of ev)if(e.done){const gone=UWC.supersede(S.list,e.r);for(const q of gone){draw(q,1)}say_(`Day ${day}: the ${e.r.kind==='spiral'?'spiral stair tower':e.r.kind==='hoist'?'hoist':e.r.kind} is finished${gone.length?'; the old ladder comes down':''}.`);draw(e.r,1)}}
  acc+=dt;if(acc>2){acc=0;register();sync()}hoistTick()}catch(e){console.warn('uwconn tick',e)}},{order:70});
if(OORT.save&&OORT.save.register)OORT.save.register('uwconn',{version:1,order:69,save:()=>UWC.save(S.list),load:d=>{for(const k of[...VIEW.keys()])drop(k);for(const k of[...DYN.keys()])drop(k);for(const id of S.reg)UPW.remove('uwc:'+id);S.reg.clear();S.list=(d&&d.list)||[];for(const r of S.list)if(r.pts)r.pts=r.pts;sync();register()},migrate:{0:()=>({v:1,list:[]})}});
// ---- QA: a test street on the nearest open patch of Floor, connectors made on demand, camera helpers ----
const PI_=Math.PI;
function demoSite(){if(typeof uwStubSite==='function')return uwStubSite();return[0,0]}
function demo(at){UPW.clear();for(const id of Array.from(S.reg))S.reg.delete(id);const so=at||demoSite(),ox=so[0],oz=so[1];let base=-1e9;for(let x=-6;x<=6;x+=1.5)for(let z=-80;z<=-52;z+=2)base=Math.max(base,hAt(x+ox,z+oz));
 const y1=base+UPW.cfg.lv[1],y2=base+UPW.cfg.lv[2],B=(id,x,z,nx,house)=>UPW.balcony({id,x:ox+x,z:oz+z,nx,nz:0,y:y1,level:1,house});
 B('demo:W1',-3,-70,1,'demo-w1');B('demo:W2',-3,-64,1,'demo-w2');B('demo:W3',-3,-58,1,'demo-w3');UPW.deck({id:'demo:gal',level:1,kind:'gallery',hw:.6,pts:[[ox-2.4,oz-72,y1],[ox-2.4,oz-56,y1]]});
 B('demo:E1',3,-66,-1,'demo-e1');UPW.link('demo:gal','demo:E1',{id:'demo:bridge',kind:'plank'});UPW.deck({id:'demo:up',level:2,kind:'balcony',hw:.6,owner:'demo-up',pts:[[ox-2.4,oz-62,y2],[ox-2.4,oz-57,y2]]});UPW.build();window.__UWC.so=so;
 // the demo balconies and galleries as plain planks so they can be seen (Batches 1 and 3 draw the real ones)
 const G=new THREE.Group();G.name='uwcdemo';const wood=new THREE.MeshStandardMaterial({color:0x8a6a48,roughness:.9}),dark=new THREE.MeshStandardMaterial({color:0x5b4632,roughness:.95});
 const box=(w,hh,d,x,y,z,ry,m)=>{const o=new THREE.Mesh(GB,m||wood);o.scale.set(w,hh,d);o.position.set(x,y,z);o.rotation.y=ry||0;G.add(o);return o};
 for(const d of UPW.decks.values()){for(let i=1;i<d.pts.length;i++){const a=d.pts[i-1],b=d.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(b[0]-a[0],b[1]-a[1]);box(d.hw*2,.1,l,(a[0]+b[0])/2,a[2]-.05,(a[1]+b[1])/2,ry);
   for(const sd of[-1,1])box(.05,.05,l,(a[0]+b[0])/2+Math.cos(ry)*d.hw*sd,a[2]+1,(a[1]+b[1])/2-Math.sin(ry)*d.hw*sd,ry,dark)}
  const np=Math.max(1,Math.round(d.pts[0].length&&Math.hypot(d.pts[d.pts.length-1][0]-d.pts[0][0],d.pts[d.pts.length-1][1]-d.pts[0][1])/3));for(let k=0;k<=np;k++){const u=k/np,a=d.pts[0],b=d.pts[d.pts.length-1],x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u,y=a[2],g=hAt(x,z);if(y-g>.5)box(.14,y-g-.1,.14,x,(y+g)/2-.05,z,0,dark)}}
 scene.add(G);S.demoG=G;return{so,y1,y2}}
function make(kind,o){o=o||{};const snap=UWC.snapshot(UPW);let c=snap.comps.filter(q=>q.L===(kind==='tier'?2:1)).sort((a,b)=>b.nodes.length-a.nodes.length)[0];if(!c)return null;
 const ctx=ctxOf(Object.assign({cliff:()=>9,rich:()=>true},o.ctx)),seed=o.seed||SEED+'|make'+kind,fn={ladder:UWC.siteLadder,stair:UWC.siteStair,hoist:UWC.siteHoist,spiral:UWC.siteSpiral,tier:UWC.siteTier}[kind];
 const cand=fn(snap,c,ctx,seed).filter(s=>UWC.far(s,S.list,ctx));if(!cand.length)return null;cand.sort((a,b)=>b.score-a.score||a.k-b.k);const s=o.pick?cand[Math.min(o.pick,cand.length-1)]:cand[0];
 const r=UWC.record(s,{seed,comp:c.key,owners:Array.from(c.owners).map(String)});r.owners=Array.from(c.owners).map(String);S.list.push(r);if(o.state!=null){r.state=o.state;r.prog=o.prog||0}else{r.state=UWC.STAGES(r.kind).length;r.bornT=T}draw(r,1);if(UWC.isDone(r))register();return r}
const view=(x,z,y,tx,tz,ty)=>{PL.x=x;PL.z=z;PL.y=y;PL.vy=0;const dx=tx-x,dz=tz-z;yaw=Math.atan2(-dx,-dz);pitch=Math.atan2(ty-(y+1.68),Math.hypot(dx,dz))};
window.__UWC={S,UWC,get list(){return S.list},demo,make,register,sync,draw,dawnPlan,view,free,trd,cliff,payFor,canPay,ctxOf,hoistTick,get dyn(){return DYN},get views(){return VIEW.size},get reg(){return S.reg},finishNow:()=>{for(const r of S.list)if(!UWC.isDone(r)&&r.kind!=='gone'){r.state=UWC.STAGES(r.kind).length;r.bornT=T;draw(r,1)}register();sync()}};
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
