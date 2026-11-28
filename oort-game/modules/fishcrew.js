// fishcrew.js: real townsfolk crew the Fishers' Quay boats (27 Nov 2026; replaces the drawn stand-ins of fishing.js, see fishcrew.ADOPT.md).
// fishing.js plans each boat's trip at dawn (b.trip = {t0,t1,t2,t3,tx,tz}, absolute game hours) and draws 3 or 2 stand-in figures on a moving boat.
// This module takes REAL agents (civilians of class common or artisan, never workers, named people with a trade, shanty folk, gardeners, the Queen's folk or anyone in a
// conversation) and gives them the crew job: `a.fc` (boat, slot, state) and `a.mode='fishcrew'` so routines.js leaves them alone. Off duty they still
// follow routines.js (RT.tick), so they sleep, eat and pray like everyone. On a trip day:
//   off -> down  (leave home `lead` hours before the boat sails, A* to the stair top, then the Cove Stair on foot)
//       -> wait  (stand on the quay by their boat)         -> aboard (their own figure stands in the boat, rows while it moves; the stand-in is hidden)
//       -> gut   (boat back: land, gut the catch on the quay for a while)
//       -> haul  (carry the day's creels to the Cliff Hoist, ride it up with them, carry them to the fish stall: hoistcarry.js)
//       -> off   (routines.js takes them home).
// Anyone who misses the boat climbs back; a stand-in fills any slot with no real crew, so a thin town still has working boats.
// Everything is seeded: who is recruited is by hash(seed, person id, boat), never by day number. No Math.random.
// Pure part runs under node (fishcrew.test.js); the game wiring at the bottom is skipped there.
const FCW=(function(){
const cfg={on:true,classes:['common','artisan'],maxShare:.4,fixDawn:true,named:'any',lead:[.6,3.5],creelFe:40,gutHours:.7,boardEarly:.2,boardLate:.3,stuckFactor:2,
 // places (fishing.js constants, repeated so the module is testable): sea, quay pad, moorings, the two gutting spots, the Cove Stair walk line
 seaY:-12,padY:-11,moor:{x:-3.5,z:24.5,dx:-2.6},waitZ:21.2,gut:[[-3,16],[3,19.5]],
 stair:[[0,-14],[0,1],[-1.8,2.4],[-11.6,2.4],[-12.6,6.1],[-2.6,6.1],[-.9,8.6],[-.9,17.4]],dest:[0,-66],need:{cove:3,skiff:2}};
const S={crew:[[],[],[]],pend:null,ctx:null,stat:{recruited:0,aboard:0,landed:0,hauled:0,missed:0,snaps:0,standins:0},ids:null};
// ---------- pure helpers ----------
function hsh(){let h=2166136261;for(let i=0;i<arguments.length;i++){h^=(arguments[i]|0)+0x9e3779b9;h=Math.imul(h,16777619);h^=h>>>13}h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^h>>>16)>>>0)/4294967296}
const need=b=>b.crewNeed||cfg.need[b.kind]||2;
// named townsfolk (a.own, from dlg.js) keep their own trades unless their title is the generic one
const GENERIC=/^(townsperson|townsfolk|villager|artisan)$/i;
const eligible=a=>!!a&&!a.rt&&!a.captain&&!a.kid&&!a.mode&&(!a.own||cfg.named==='any'&&!a.shop||GENERIC.test(a.title||''))&&!a.shanty&&!a.gard&&!(a.dlgA&&a.qh)&&!a.fc&&cfg.classes.includes(a.cls);
// deterministic pick: the `n` best-ranked eligible people by hash(seed, id, boat). cands: [{id, a}]
function pick(cands,seed,boat,n){return cands.map(c=>({c,r:hsh(seed,c.id,boat+1,77)})).sort((x,y)=>x.r-y.r||x.c.id-y.c.id).slice(0,n).map(o=>o.c)}
// how many creels a crew member carries up from a boat that landed `fe` fish between `crew` people (fish creel = creelFe, two per person at most)
const creelsFor=(fe,crew)=>Math.max(1,Math.min(2,Math.ceil((fe/Math.max(1,crew))/cfg.creelFe)))
const mooring=(i)=>({x:cfg.moor.x+i*cfg.moor.dx,z:cfg.moor.z});
// where crew slot k of an n-crew boat stands on the quay while waiting, and in the boat (same offsets fishing.js uses for its stand-ins)
const waitSpot=(i,k,n,seed,id)=>{const m=mooring(i);return[m.x+(k-(n-1)/2)*.7+(hsh(seed,id,5)-.5)*.3,cfg.waitZ+(hsh(seed,id,6)-.5)*.4]};
const boatSlot=(bx,bz,yaw,k,n)=>{const o=(k-(n-1)/2)*.7;return[bx+o,bz]};     // fishing.js puts stand-ins along x, not along the hull
// stand-in figures that still need drawing: quay gutters not covered by real crew, and boat slots with no real crew aboard.
// boats: [{x,z,yaw,mv,n,real:[slot..]}]; gutUsed: [spot index..]. Returns [{x,y,z,yaw}] (same shape fishing.js uses).
function standIns(o){const F=[];if(!o.quay)return F;
 [[-3,16,.5],[3,19.5,2.5]].forEach((g,i)=>{if(!o.gutUsed||!o.gutUsed.includes(i))F.push({x:g[0],y:o.padY,z:g[1],yaw:g[2]})});
 for(const b of o.boats){if(!b.mv)continue;for(let k=0;k<b.n;k++){if(b.real&&b.real.includes(k))continue;F.push({x:b.x+(k-(b.n-1)/2)*.7,y:o.seaY+.6,z:b.z,yaw:b.yaw})}}
 return F}
// ---------- the per-person state machine (needs install(ctx)) ----------
function install(ctx){S.ctx=ctx;return FCW}
const now=()=>S.ctx.now();
const trip=a=>{const b=S.ctx.fi.boats[a.fc.boat];return b&&S.ctx.fi.quay?b.trip:null};
function setTitle(a,t){a.title=t}
// leave home early enough to walk (game hours): straight-line distance plus the stair, at 2 m/s, 20 sim seconds per game hour (DAY 480)
function leadFor(a){const c=S.ctx,d=Math.hypot(a.x-cfg.stair[0][0],a.z-cfg.stair[0][1])+70,h=d/Math.max(1,Math.min(2,a.sp||2))*1.25/(c.secPerHour||20);return Math.max(cfg.lead[0],Math.min(cfg.lead[1],h))}
// take a sleeping or routine-driven person off the routine
function takeOver(a){const c=S.ctx;if(c.rt){const R=c.rt.stOf(a);if(R&&R.hid)c.rt.unhide(a,R)}a.sit=0;a.path=[]}
function release(a,st){const c=S.ctx;a.fc.st=st||'off';a.path=[];a.sit=0;a.swing=0;if(c.rt)c.rt.redecide(a);setTitle(a,'Fisher')}
function stairPath(a,dir){const c=S.ctx,P=(c.stair||cfg.stair).map(p=>[p[0],p[1]]);return dir>0?P:P.reverse()}
function startDown(a){const c=S.ctx;takeOver(a);const P=stairPath(a,1),first=c.route(a,P[0][0],P[0][1]);a.path=(first&&first.length?first:[]).concat(P);
 a.fc.st='down';a.fc.tw=0;a.fc.exp=(Math.hypot(a.x-P[0][0],a.z-P[0][1])+70)/Math.max(1,Math.min(2,a.sp||2))*cfg.stuckFactor+20;setTitle(a,'Fisher, going down to the quay')}
function snap(a,x,z,y){const c=S.ctx;a.x=x;a.z=z;a.y=y;if(a.g)a.g.position.set(x,y,z);a.path=[];S.stat.snaps++}
function tick(a,dt){const c=S.ctx,f=a.fc,fi=c.fi,b=fi.boats[f.boat],h=now(),tr=trip(a);
 if(f.st==='hoist'){if(!a.hcT&&!f.hoist)release(a);return}                          // hoistcarry.js drives the walk and ride; done() releases
 if(f.st==='off'){
  if(tr&&h>=tr.t0-leadFor(a)&&h<tr.t0+cfg.boardLate){startDown(a);return}
  if(c.rt)c.rt.tick(a,dt);return}
 if(f.st==='down'){f.tw+=dt;
  if(!tr){release(a);return}
  if(h>=tr.t0+cfg.boardLate+.3&&!c.far(a)){S.stat.missed++;release(a);return}          // too slow, the boat has sailed: carry on with the day
  if(!a.path.length){const w=waitSpot(f.boat,f.slot,f.n,c.seed(),f.id);a.path=[[w[0],w[1]]];f.st='wait';f.tw=0;setTitle(a,'Fisher, waiting for the boat')}
  else if(c.far(a)&&(f.tw>f.exp||h>=tr.t0-cfg.boardEarly)){const w=waitSpot(f.boat,f.slot,f.n,c.seed(),f.id);snap(a,w[0],w[1],cfg.padY);f.st='wait';f.tw=0;a.face=0}
  return}
 if(f.st==='wait'){
  if(!tr){f.st='up';f.tw=0;a.path=stairPath(a,-1);return}
  if(!a.path.length)a.face=0;
  if(h>=tr.t0-cfg.boardEarly){
   if(h<tr.t0+cfg.boardLate){if(!a.path.length||c.far(a)){f.st='aboard';a.path=[];S.stat.aboard++;setTitle(a,'Fisher, out on the cove')}}
   else{S.stat.missed++;f.st='up';f.tw=0;a.path=stairPath(a,-1);setTitle(a,'Fisher, missed the boat')}}
  return}
 if(f.st==='aboard'){
  if(!tr){release(a);return}
  const o=boatSlot(b.x,b.z,b.g?b.g.rotation.y:0,f.slot,f.n);a.x=o[0];a.z=o[1];a.y=(b.g?b.g.position.y:cfg.seaY)+.15;a.path=[];a.mv=0;a.sit=0;
  a.face=b.g?b.g.rotation.y:0;a.swing=b.mv&&(h<tr.t1||h>tr.t2)?1:0;                      // rows going out and coming back, still on the grounds
  if(h>=tr.t3){const m=mooring(f.boat),sp=cfg.gut[(f.boat+f.slot)%2];a.swing=0;a.x=m.x+(f.slot-(f.n-1)/2)*.7;a.z=cfg.waitZ-.6;a.y=cfg.padY;a.path=[[sp[0],sp[1]]];
   f.st='gut';f.gutSpot=(f.boat+f.slot)%2;f.gutEnd=h+cfg.gutHours+hsh(c.seed(),f.id,8)*.3;f.creels=creelsFor(shareFe(f.boat),f.n);S.stat.landed++;setTitle(a,'Fisher, gutting the catch')}
  return}
 if(f.st==='gut'){
  if(!a.path.length){a.swing=h%.1<.05?1:0;a.face=f.gutSpot?2.5:.5}
  if(h>=f.gutEnd){a.swing=0;f.st='hoist';f.hoist=1;
   const ok=c.hc&&c.hc.enlist(a,f.creels,c.dest||cfg.dest,(p,n,why)=>{f.hoist=0;S.stat.hauled+=n;release(p)});
   if(!ok){f.hoist=0;f.st='up';f.tw=0;a.path=stairPath(a,-1)}else setTitle(a,'Fisher, carrying the catch to the stall')}
  return}
 if(f.st==='up'){f.tw+=dt;if(!a.path.length)release(a);else if(c.far(a)&&f.tw>60){snap(a,cfg.stair[0][0],cfg.stair[0][1],0);release(a)}return}}
// recruit and assign: called after fishing.js's dawn plan. Keeps S.crew[i] at need(boat) people for every boat that sails today.
// The 'dawn' event fires at T = n - 0.0001, before the game's own `day` and `dayF` roll over, so fishing.js plans with yesterday's date and sails the boats
// at midnight (trip t0 = now + 0.05) instead of about 05:30 to 06:00. Until the wiring plans after the rollover, move such a trip to the morning (same length).
function fixPlans(){const c=S.ctx,fi=c.fi,h=now();let n=0;if(!cfg.fixDawn)return 0;
 fi.boats.forEach((b,i)=>{const tr=b.trip;if(!tr||tr.t0-h>.2)return;const loc=((h%24)+24)%24;if(loc>1&&loc<23)return;
  const ds=Math.round(h/24)*24,t0=ds+5.5+hsh(c.seed(),i,Math.round(ds),55)*.5,d=t0-tr.t0;tr.t0+=d;tr.t1+=d;tr.t2+=d;tr.t3+=d;n++});return n}
function staff(){const c=S.ctx,fi=c.fi;if(!cfg.on||!fi.quay||!fi.boats)return 0;let n=0;fixPlans();
 let room;const ag=c.agents(),pool=ag.filter(a=>eligible(a)),civ=ag.filter(a=>!a.rt&&!a.kid&&cfg.classes.includes(a.cls)).length,taken=ag.filter(a=>a.fc).length;
 room=Math.max(0,Math.floor(civ*cfg.maxShare)-taken);
 fi.boats.forEach((b,i)=>{if(!b.trip)return;const crew=S.crew[i]=S.crew[i].filter(a=>a.fc&&ag.includes(a)),nd=need(b);
  if(crew.length<nd){const take=Math.min(nd-crew.length,room);
   if(take>0){const ps=pick(pool.map(a=>({id:idOf(a),a})),c.seed(),i,take);for(const p of ps){adopt(p.a,i);crew.push(p.a);pool.splice(pool.indexOf(p.a),1);room--;n++;S.stat.recruited++}}}
  crew.forEach((a,k)=>{a.fc.boat=i;a.fc.slot=k;a.fc.n=nd})});
 return n}
const idOf=a=>a.rtid!=null?a.rtid:(S.ctx.agents().indexOf(a));
function adopt(a,i){a.mode='fishcrew';a.fc={boat:i,slot:0,n:need(S.ctx.fi.boats[i]),st:'off',tw:0,lead:1,id:idOf(a)};a.title='Fisher';if(S.ctx.dress)S.ctx.dress(a);return a}
// stand-ins for fishing.js to draw (see standIns)
function figs(){const c=S.ctx,fi=c.fi,real=[],gut=new Set();
 const boats=fi.boats.map((b,i)=>({x:b.x,z:b.z,yaw:b.g?b.g.rotation.y:0,mv:b.mv,n:need(b),real:S.crew[i].filter(a=>a.fc&&a.fc.st==='aboard').map(a=>a.fc.slot)}));
 for(const cr of S.crew)for(const a of cr)if(a.fc&&a.fc.st==='gut')gut.add(a.fc.gutSpot);
 const r=standIns({quay:fi.quay,boats,gutUsed:[...gut],padY:cfg.padY,seaY:cfg.seaY});S.stat.standins=r.length;return r}
// split of the day's landed fish between boats, by their base catch (fishing.js keeps one daily total, FI.today.fe)
function shareFe(i){const fi=S.ctx.fi,bs=fi.boats.filter(b=>b.trip),sum=bs.reduce((s,b)=>s+b.base,0)||1,b=fi.boats[i];return(fi.today&&fi.today.fe||0)*(b.base/sum)}
function save(){return{v:1,crew:S.crew.map(l=>l.map(a=>a.name))}}
function load(d){S.pend=d&&d.crew?d.crew:null}
function resumed(){if(!S.pend)return;const ag=S.ctx.agents();S.pend.forEach((names,i)=>{S.crew[i]=[];for(const nm of names){const a=ag.find(x=>x.name===nm&&!x.fc);if(a){adopt(a,i);S.crew[i].push(a)}}});S.pend=null}
function ownedBy(a){return!!a.fc}
const FCW={cfg,S,fixPlans,hsh,eligible,pick,creelsFor,waitSpot,mooring,standIns,install,tick,staff,figs,shareFe,save,load,resumed,adopt,ownedBy,need,leadFor,stat:S.stat};
return FCW})();
if(typeof module!=='undefined')module.exports=FCW;
// ---- game wiring (only when inlined in the game closure, after routines.js, cliffhoist.js, carry.js and hoistcarry.js; skipped under node) ----
if(typeof module==='undefined'&&typeof wTick==='function'&&typeof FI!=='undefined'&&typeof RT!=='undefined'&&typeof HCR!=='undefined'&&typeof OORT!=='undefined'){
 FCW.install({fi:FI,hc:HCR,seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,agents:()=>agents,now:()=>(day-1)*24+dayF*24,secPerHour:DAY/24,
  route:(a,x,z)=>route(a,x,z),far:a=>Math.hypot(a.x-PL.x,a.z-PL.z)>45,
  stair:typeof CSW!=='undefined'&&CSW.path?CSW.path:null,  rt:{tick:(a,dt)=>RT.tick(a,dt),stOf:a=>RT.stOf(a),
   unhide:(a,R)=>{R.hid=0;a.y=hAt(a.x,a.z);if(a.g)a.g.position.y=a.y;if(RT.state&&RT.state.stat)RT.state.stat.asleep--;a.sit=0},
   redecide:a=>{const R=RT.stOf(a);R.key=-99999;R.dest=null;R.go=0;R.div=0}},
  dress:a=>{if(!a.carry&&typeof part==='function'&&typeof GB!=='undefined'){a.carry=part(GB,0xe9e1d0,a.g,0,1.1,.42,.5,.24,.3);a.carry.visible=false;a.carry.keep=1}}});
 // crew come after the boats are planned (fishing.js dawn is order 40)
 OORT.on('dawn','fishcrew',()=>FCW.staff(),{order:41});
 // civilians: crew are driven here (a.mode set, so routines.js leaves them alone); everyone else falls through
 const _wTf=wTick;wTick=function(a,dt){if(a.fc&&FCW.cfg.on)return FCW.tick(a,dt);return _wTf(a,dt)};
 // people standing in a boat are not moved (ground() would pull them to the sea floor)
 const _mAf=moveA;moveA=function(a,dt){if(a.fc&&a.fc.st==='aboard')return;return _mAf(a,dt)};
 // the drawn stand-ins only fill the slots real crew do not
 const _ffs=fiFigsStep;fiFigsStep=function(){_ffs();if(!FCW.cfg.on)return;const F=FI.figs;F.length=0;for(const f of FCW.figs())F.push(f)};
 // QA only (never called by the game): add n common and artisan folk at the green so a young test town has civilians to recruit
 FCW.qaSpawn=n=>{for(let k=0;k<n;k++){const a=addAgent(person(k%2?'common':'artisan'),8+k*1.3,-9,{sp:2.2});a.title=a.title||'Townsfolk'}};
 OORT.save.register('fishcrew',{version:1,order:48,save:()=>FCW.save(),load:d=>{if(d)FCW.load(d)}});
 OORT.sub('save.resumed',()=>FCW.resumed());
 window.__fc=FCW}
