// ---------- gardeners.js: terrace gardeners and stair-preferring walkers (idea approved by Forest, 27 Nov 2026) ----------
// One self-contained module. Inlined in the game closure AFTER hill.js and routines.js (see gardeners.ADOPT.md) it declares GARD.
// Under node it is module.exports (pure part, used by gardeners.test.js). Nothing in src/ or build.py is edited; gardeners.py is the build hook.
//
// 1. STAIRS: while a path search runs (route()), tread under the hill's footpaths and stairs is lifted to cfg.pull for that one call and put back,
//    so A* (the base search or pathq.js) finds the meandering stairs cheaper than the straight steep line. Nothing persists, so the siting,
//    wear and paving code never sees it. Walkers also slow on stairs (cfg.stairUp going up, cfg.stairDown coming down).
// 2. GARDENERS: terrace gardens that hill.js has planted get tended. One gardener per two planted terraces (cfg.max 8), spawned at the
//    Diviners' Gate as settlers, derived from HL.U (finished houses), never from a day number. Each owns a contiguous run of terraces.
//    Their day is a schedule table in the routines.js row syntax, resolved by RT.resolve (torrent, hunger, rain, festival and traits all work),
//    with the extra location F = the terrace. They climb in from the uphill back edge, water, weed, prune, tie, gather, carry a basket
//    to the market in the afternoon, eat lunch on the terrace wall, sleep at home (parked indoors like routines.js).
// Every number is a tuning guess. No Math.random and no day-number triggers: choices are hash(worldSeed, gardenerId, day, hour, step).
const GARD=(function(){
const PI=Math.PI;
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const cfg={on:true,
 pull:110,            // tread lifted under hill paths during a search (140 = fully worn; 110 makes them about half cost)
 stairTier:2,stairGrade:.27, // steps appear only on ground paved to this tier (builders lay it after enough walking) and at least this steep
 stairUp:.8,stairDown:.95, // speed multiplier on stair cells
 max:8,per:2,         // one gardener per `per` planted terraces, at most `max`
 spawnEvery:4,        // real seconds between spawns while below target
 gate:[73,-6],hat:true,basket:true,
 stuckFactor:2.5,stuckSnap:true,
 onHarvest:null};     // (a, info {crop,name,n,day}) called once per gardener per day when the basket reaches the market; null = cosmetic only
// ============================ schedule (same row syntax as routines.js; F = terrace, K = market) ============================
const EVE='18 r T Prayer;19 m H Supper;20 s N Social;21 p H Walk home;22 e H Rest;23 z H';
const TABLE={
 A:'0-4 z H;5 w H Wake, breakfast;6 p F Walk up to the terraces;7-9 k F Water and weed;10 k F Prune and tie;11 k F Hoe the rows;12 m F Lunch on the wall;13-14 k F Tend the beds;15 k F Gather the harvest;16 k K Basket to the market;17 p H Walk home;'+EVE,
 B:'0-3 z H;4 w H Wake, wash;5 p F Walk up to the terraces;6-9 k F Water at first light;10 k F Prune and tie;11 k F Hoe the rows;12 m F Lunch on the wall;13-14 k F Tend the beds;15 k F Gather the harvest;16 k K Basket to the market;17 p H Walk home;18 r T Prayer;19 m H Supper;20-21 e H Rest;22-23 z H',
 C:'0-6 z H;7 w H Wake, breakfast;8 p F Walk up to the terraces;9-11 k F Weed and prune;12 m N Lunch;13-14 e H Rest;15 p F Walk up to the terraces;16-17 k F Water and gather;'+EVE};
const NAME=['vines','herbs','vegetables','orchard','flowers'];
const SUB=[['prune the vines','tie in the vines','check the grapes'],['water the herbs','cut the lavender','weed the herb beds'],['weed the beds','hoe the rows','water the vegetables'],['prune the orchard','tidy under the trees','check the fruit'],['water the flowers','deadhead the blooms','cut flowers']];
const SUBF=['turn the soil','rake the fallow bed'];
let regDone=null;
// adds class 'gd' to routines.js: RT.SCHED.gd = {A,B,C,D}. D (rest day or festival) is the shared one every class has.
function register(RT){if(RT.SCHED.gd)return RT;RT.TABLES.gd=Object.assign({},TABLE,{D:RT.TABLES.mc.D});RT.SCHED.gd={};for(const t in RT.TABLES.gd)RT.SCHED.gd[t]=RT.parse(RT.TABLES.gd[t]);return RT}
// ============================ pure helpers ============================
const gardenerCount=(U,c)=>{c=c||cfg;return U<=0?0:Math.min(c.max,Math.ceil(U/c.per))};
// live terraces: planted (id < U) and not removed by a lot placed on them
function liveTerraces(terr,U,dead){return terr.filter(t=>t.id<U&&!(dead&&dead.has(t.id)))}
// contiguous runs, in terrace order (hill.js sorts terraces by nearness to the plaza), so each gardener keeps to one neighbourhood
function assign(live,n){const out=[];for(let k=0;k<n;k++)out.push([]);if(!n)return out;const per=Math.ceil(live.length/n);live.forEach((t,i)=>out[Math.min(n-1,Math.floor(i/per))].push(t));return out}
// a point on a terrace: u 0..1 along it, v 0..1 from the back edge (against the hillside) to the front wall. Entry is 1.3 m behind the back edge, on the bank,
// so the gardener walks in from the uphill side and never has to scale the retaining wall.
function spotOn(t,u,v){const n=t.rows.length-1,fi=Math.max(0,Math.min(n-1,Math.floor(u*n))),fr=Math.max(0,Math.min(1,u*n-fi)),r0=t.rows[fi],r1=t.rows[fi+1],lp=(a,b)=>a+(b-a)*fr,
 px=lp(r0.p[0],r1.p[0]),pz=lp(r0.p[1],r1.p[1]),fx=lp(r0.f[0],r1.f[0]),fz=lp(r0.f[1],r1.f[1]),dx=px-fx,dz=pz-fz,l=Math.hypot(dx,dz)||1;
 return{x:px-dx*v,z:pz-dz*v,y:t.y0,ex:px+dx/l*1.3,ez:pz+dz/l*1.3,face:Math.atan2(dx,dz),out:Math.atan2(-dx,-dz),tid:t.id}}
function subtasks(t){return t.fallow?SUBF:SUB[t.crop]||SUB[2]}
// route cells: grid indexes under every hill path point (1 m spacing, so 8-connected) and a mask of the stair cells
function routeCells(paths,CI,CJ,GW,NC){const set=new Set(),stair=new Uint8Array(NC);for(const P of paths)for(const s of P.S){const c=CJ(s.z)*GW+CI(s.x);set.add(c);if(s.steep)stair[c]=1}return{route:Int32Array.from(set),stair,saved:new Float32Array(set.size)}}
// ============================ gardener state machine (game side) ============================
const S={occ:new Map(),pw:0,ctx:null,list:[],W:{},ids:0,t:0,since:0,spawned:0,stat:{spawn:0,snaps:0,harvests:0,asleep:0}};
const R_=new WeakMap();
const seedOf=()=>S.ctx&&S.ctx.seed?S.ctx.seed()|0:20261126;
function world(){const c=S.ctx,T=c.T(),W=S.W;if(W.T===T)return W;W.T=T;W.day=Math.floor(T)+1;W.hungry=!!(c.hungry&&c.hungry());W.rain=!!(c.rain&&c.rain());W.torrent=!!(c.torrent&&c.torrent());W.festival=!!(c.festival&&c.festival());return W}
function stOf(a){let G=R_.get(a);if(!G){const id=7000+S.ids++;G={id,P:S.ctx.RT.person(seedOf(),id,'gd'),key:null,off:hsh(seedOf(),id,980)*.5,slot:null,dest:null,go:0,at:0,t:0,sub:0,hid:0,home:null,tid:-1,spot:null,basket:0,hv:-1,dw:0};G.P.cls='gd';R_.set(a,G);if(S.list.indexOf(a)<0)S.list.push(a)}return G}
const isGardener=a=>!!a.gard;
const isHidden=a=>!!a.gHid;
// the terraces this gardener works today: index among gardeners picks the contiguous run
function myTerraces(a){const c=S.ctx,t=c.terraces();if(!t.live.length)return[];const k=Math.max(0,S.list.indexOf(a)),runs=assign(t.live,Math.max(1,Math.min(S.list.length,gardenerCount(t.U,cfg)||1)));return runs[Math.min(k,runs.length-1)]||[]}
// home: the finished house door nearest this gardener's terraces (an hour is only 20 game seconds, so a long commute eats the working day), at most about 6 to a house
function homeOf(a,G){const c=S.ctx;if(G.home)return G.home;const h=c.homes?c.homes():[];
 if(!h.length){const f=c.fallbackHome?c.fallbackHome():[7.7,-8.5],r=2+hsh(seedOf(),G.id,31)*7,an=hsh(seedOf(),G.id,32)*PI*2;return{x:f[0]+Math.cos(an)*r,z:f[1]+Math.sin(an)*r,k:-1}}
 const ter=myTerraces(a);let cx=0,cz=0;for(const t of ter){const r=t.rows[t.rows.length>>1];cx+=r.p[0];cz+=r.p[1]}if(ter.length){cx/=ter.length;cz/=ter.length}
 let bk=0,bd=1e9;h.forEach((d,k)=>{const dd=(ter.length?Math.hypot(d.x-cx,d.z-cz):hsh(seedOf(),G.id,40+k)*100)+(S.occ.get(k)||0)*12;if(dd<bd){bd=dd;bk=k}});
 S.occ.set(bk,(S.occ.get(bk)||0)+1);const off=hsh(seedOf(),G.id,33)*1.4-.7,d=h[bk];const home={x:d.x+off,z:d.z+off*.6,k:bk};if(ter.length)G.home=home;return home}
// where a slot sends this gardener: {pts:[[x,z],...] waypoints, spot} for the terrace, else one point
function target(a,G,slot,W,key){const c=S.ctx,L=slot.loc;
 if(L==='F'){const ter=myTerraces(a);if(!ter.length)return null;const hour=((key%24)+24)%24,day=Math.floor(key/24)+1,t=ter[(hsh(seedOf(),G.id,day*3+(hour<13?0:1),5)*ter.length)|0];   // one terrace for the morning (lunch included), one for the afternoon: a walk between terraces would eat the hour (an hour is only 20 game seconds)
  
  const meal=slot.act==='meal',u=hsh(seedOf(),G.id,day*31+hour,6),v=meal?.9:.2+hsh(seedOf(),G.id,day*31+hour,7)*.55,sp=spotOn(t,u,v);G.tid=t.id;G.t0=t;
  return{pts:[[sp.ex,sp.ez],[sp.x,sp.z]],spot:sp,meal}}
 if(L==='H'){const h=homeOf(a,G);return{pts:[[h.x,h.z]]}}
 const p=c.place?c.place(L,a,G):null;if(p){const o=1.5+hsh(seedOf(),G.id,60+L.charCodeAt(0))*2;return{pts:[[p.x+(hsh(seedOf(),G.id,61)-.5)*o,p.z+(hsh(seedOf(),G.id,62)-.5)*o]]}}
 const h=homeOf(a,G);return{pts:[[h.x,h.z]]}}
function decide(a,G,W,key){if(G.gathered){G.gathered=0;harvest(a,G)}
 const hour=((key%24)+24)%24,day=Math.floor(key/24)+1,w2=Object.assign({},W,{hour,day,tired:hour>=21||hour<4});
 let slot=S.ctx.RT.resolve(G.P,w2),L=slot.loc;if(slot.act==='walk'&&L==='P')L=nextLoc(G.P,w2,hour);
 slot=Object.assign({},slot,{loc:L});G.slot=slot;G.key=key;G.hour=hour;G.day=day;G.go=1;G.routed=0;G.at=0;G.t=0;G.sub=0;a.swing=0;if(G.hid&&slot.act!=='sleep')wake(a,G);
 const tg=target(a,G,slot,W,key);G.tg=tg||{pts:[[homeOf(a,G).x,homeOf(a,G).z]]};if(!tg&&L==='F'){G.slot=Object.assign({},slot,{act:'rest',loc:'H',label:'No terrace to tend'})}
 G.why=slot.why;G.basket=slot.loc==='F'&&/Gather/.test(slot.label)||slot.loc==='K'&&slot.act==='work'?1:0;
 showBasket(a,G.basket)}
// the basket is counted when the gather hour ends (the walk to the market is long and an hour is short, so arrival is not required)
// goods chain (Forest chose the full chain, 27 Nov): each gather adds to GARD.stock by crop; grapes press to wine, herbs dry for the Quiet House and healer.
// The stock is the plug point: the econ and shops threads read GARD.stock and take from it (GARD.take). cfg.onHarvest still fires for anyone who wants the event.
const STOCK={grapes:0,wine:0,herbs:0,veg:0,fruit:0,flowers:0},YIELD=[['grapes',6],['herbs',4],['veg',8],['fruit',6],['flowers',5]];
function harvest(a,G){if(G.hv===G.day)return;G.hv=G.day;S.stat.harvests++;const t=G.t0,crop=t?t.crop:2,y=YIELD[crop],n=t&&t.fallow?0:y[1];
 if(n){STOCK[y[0]]+=n;if(crop===0){const p=Math.floor(STOCK.grapes/3);if(p){STOCK.grapes-=p*3;STOCK.wine+=p}}}   // 3 grapes -> 1 wine
 if(cfg.onHarvest)cfg.onHarvest(a,{crop,name:y[0],n,day:G.day,stock:STOCK})}
function take(k,n){const m=Math.min(n,Math.floor(STOCK[k]||0));if(m>0)STOCK[k]-=m;return m}
function nextLoc(P,W,from){for(let k=1;k<=4;k++){const r=S.ctx.RT.resolve(P,Object.assign({},W,{hour:(from+k)%24}));if(r.loc!=='P'&&r.act!=='walk')return r.loc}return'H'}
const HIDE_Y=-400;
function hideA(a,G){G.hid=1;a.gHid=1;G.y0=a.y;a.y=HIDE_Y;if(a.g)a.g.position.y=HIDE_Y;S.stat.asleep++}
function wake(a,G){if(G.hid){G.hid=0;a.gHid=0;const c=S.ctx;a.y=c.hAt?c.hAt(a.x,a.z):G.y0;if(a.g)a.g.position.set(a.x,a.y,a.z);S.stat.asleep--}a.sit=0}
function showBasket(a,on){if(a.gBask)a.gBask.visible=!!on}
function nextSpot(a,G,t){const tt=G.t0||t,n=++G.sub,hour=G.hour,day=G.day,u=hsh(seedOf(),G.id,day*97+hour*7+n,11),v=.2+hsh(seedOf(),G.id,day*97+hour*7+n,12)*.55;return spotOn(tt,u,v)}
function tick(a,dt){const c=S.ctx,W=world(),G=stOf(a);
 const key=Math.floor(W.T*24-G.off);if(key!==G.key)decide(a,G,W,key);
 const s=G.slot,tg=G.tg;if(!tg)return;
 if(a.gBask&&a.gBask.visible!==!!G.basket)a.gBask.visible=!!G.basket;   // other code (pack LOD swaps) may toggle children; the slot decides
 if(G.go){a.sit=0;a.swing=0;if(G.hid)wake(a,G);
  if(!G.routed){const p=tg.pts;let path=c.route(a,p[0][0],p[0][1]);for(let i=1;i<p.length;i++)path=path.concat([[p[i][0],p[i][1]]]);a.path=path;G.routed=1;G.tw=0;G.tExp=Math.hypot(a.x-p[0][0],a.z-p[0][1])/Math.max(.8,a.sp||2.2)*cfg.stuckFactor+20;return}
  if(a.path.length){G.tw+=dt;if(cfg.stuckSnap&&G.tw>G.tExp&&c.far&&c.far(a)){const q=tg.pts[tg.pts.length-1];a.x=q[0];a.z=q[1];a.y=c.hAt?c.hAt(a.x,a.z):a.y;if(a.g)a.g.position.set(a.x,a.y,a.z);a.path=[];S.stat.snaps++}return}
  G.go=0;G.at=0;G.t=0;return}
 if(a.path.length)return;
 const act=s.act;
 if(act==='sleep'){if(!G.hid&&a.g)hideA(a,G);a.sit=1;return}
 if(s.loc==='K'&&act==='work'){ // basket reaches the market: put it down
  showBasket(a,0);G.basket=0;
  a.sit=0;a.swing=0;wander(a,G,dt,tg);return}
 if(s.loc==='F'&&(act==='work'||act==='meal')){
  if(act==='meal'){a.sit=1;a.swing=0;if(tg.spot)a.face=tg.spot.out;return}
  // working: stand and do a task, then step to another place on the same terrace
  if(!G.at){G.at=1;if(/Gather/.test(s.label))G.gathered=1;G.t=7+hsh(seedOf(),G.id,G.day*50+G.hour,20+G.sub)*8;a.swing=1;if(tg.spot)a.face=tg.spot.face;G.say=taskName(G);return}
  G.t-=dt;if(G.t<=0){G.at=0;a.swing=0;const t=G.t0,sp=t?nextSpot(a,G,t):null;if(sp){tg.spot=sp;a.path=[[sp.x,sp.z]]}}
  return}
 a.sit=act==='meal'||act==='rest'||act==='pray'?1:0;if(act==='pray')a.face=PI;
 if(act==='social'||act==='browse'||act==='festival'||act==='idle'||act==='market')wander(a,G,dt,tg)}
function taskName(G){const t=G.t0;if(!t)return'';const L=subtasks(t);return L[(hsh(seedOf(),G.id,G.day*50+G.hour,40+G.sub)*L.length)|0]}
function wander(a,G,dt,tg){G.t-=dt;if(G.t<=0){G.t=5+hsh(seedOf(),G.id,70+(G.dw++),1)*9;const q=tg.pts[tg.pts.length-1],r=1.5+hsh(seedOf(),G.id,90+G.dw,2)*2.2,an=hsh(seedOf(),G.id,110+G.dw,3)*PI*2;a.path=S.ctx.route(a,q[0]+Math.cos(an)*r,q[1]+Math.sin(an)*r)}}
// readable line for the hover card and roleOf
function say(a){const G=R_.get(a);if(!G||!G.slot)return'';const s=G.slot;if(G.hid||s.act==='sleep')return'asleep at home';
 if(s.loc==='F'&&s.act==='work'&&!G.go&&G.say){const t=G.t0;return G.say+(t?', the '+(t.fallow?'fallow bed':NAME[t.crop]):'')}
 if(G.go)return'on the way: '+(s.label||s.act).toLowerCase();return(s.label||s.act).toLowerCase()+(G.why&&G.why!=='schedule'?' ('+G.why+')':'')}
// ============================ spawn, dress, save ============================
function dress(a,THREE){if(!THREE||!a.g)return;const g=a.g;
 if(cfg.hat){const hat=new THREE.Group,m=new THREE.MeshLambertMaterial({color:0xd9c27a});const br=new THREE.Mesh(new THREE.CylinderGeometry(.26,.26,.018,10),m),cr=new THREE.Mesh(new THREE.CylinderGeometry(.115,.14,.1,9),m);br.position.y=1.655;cr.position.y=1.71;hat.add(br,cr);g.add(hat);a.gHat=hat}
 if(cfg.basket){const b=new THREE.Mesh(new THREE.BoxGeometry(.34,.2,.26),new THREE.MeshLambertMaterial({color:0x9a7a4a}));b.position.set(0,.98,.4);b.visible=false;g.add(b);a.gBask=b}}
function save(){return{names:S.list.filter(a=>a.gard).map(a=>a.name),ids:S.ids,sp:S.spawned,stock:Object.assign({},STOCK)}}
function load(d){if(d&&d.stock)Object.assign(STOCK,d.stock);S.pw=0;S.pending=d&&d.names?d.names.slice():null;if(d){S.ids=d.ids|0;S.spawned=d.sp|0}}
// ============================ install ============================
// ctx: {T(), seed(), route(a,x,z), hAt, RT, terraces()->{U,live:[terrace]}, homes(), place(L,a,G)->{x,z}, far(a), hungry(), rain(), torrent(), festival(), fallbackHome()}
function install(ctx){S.ctx=ctx;register(ctx.RT);return GARD}
const GARD={stock:STOCK,take,cfg,S,TABLE,hsh,register,gardenerCount,liveTerraces,assign,spotOn,subtasks,routeCells,install,tick,decide,stOf,say,isGardener,isHidden,dress,save,load,world,wake,myTerraces,
 reset(){for(const k in STOCK)STOCK[k]=0;S.occ=new Map();S.list=[];S.ids=0;S.spawned=0;S.W={};S.stat={spawn:0,snaps:0,harvests:0,asleep:0}}};
return GARD})();
if(typeof module!=='undefined')module.exports=GARD;
// ---- game wiring (only when inlined in the game closure after hill.js and routines.js; skipped under node) ----
if(typeof wTick==='function'&&typeof moveA==='function'&&typeof route==='function'&&typeof hlTick==='function'&&typeof OORT!=='undefined'){
 let _RT=null;try{_RT=RT}catch(e){}
 if(!_RT){console.warn('gardeners.js needs routines.js inlined first; gardeners are off')}
 else{
 const FAR=a=>Math.hypot(a.x-PL.x,a.z-PL.z)>45;
 GARD.install({T:()=>T,seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,route:(a,x,z)=>route(a,x,z),hAt:(x,z)=>hAt(x,z),RT:_RT,far:FAR,
  hungry:()=>hungry,torrent:()=>CAVES.some(c=>step(c.f)===3),rain:()=>!!(OORT.weather&&OORT.weather.rain>.5||typeof WX!=='undefined'&&WX&&WX.rain>.5),festival:()=>!!(OORT.festival&&OORT.festival.on),
  fallbackHome:()=>[7.7,-8.5],
  homes:()=>lots.filter(l=>l.done&&l.kind==='hall').map(l=>({x:l.x+Math.sin(l.rot)*(l.rad+1.4),z:l.z+Math.cos(l.rot)*(l.rad+1.4)})),
  terraces:()=>({U:Math.max(0,HL.U),live:GARD.liveTerraces(HL.terr,Math.max(0,HL.U),HL.dead)}),
  place:(L,a)=>{const pl={K:[0,-66],Z:[0,-40],N:[0,-66],G:[120,-5],V:[73,-4],L:[0,-40],E:[0,-40],X:[0,-66],B:[typeof BK!=='undefined'?BK.x+.5:30,typeof BK!=='undefined'?BK.z+2.6:-42]}[L];
   if(L==='T'){const T0=lots.find(l=>l.kind==='temple'&&l.done);return T0?{x:T0.x+Math.sin(T0.rot)*(T0.rad+2),z:T0.z+Math.cos(T0.rot)*(T0.rad+2)}:{x:-15.4,z:-9.3}}
   return pl?{x:pl[0],z:pl[1]}:null}});
 // frame hook: wraps hlTick (hill.js calls it every frame after pkTick). Builds the stair cells once the hill is planned, keeps the gardener count at its target.
 const _hlTick=hlTick;let CELLS=null,SV=null;
 // STAIRS (Forest, 27 Nov): steps exist only where walking has paved the ground (lvA >= cfg.stairTier) and the ground is steep (grade >= cfg.stairGrade).
 // hill.js no longer pre-places any. The walk height on those cells is quantised to 0.17 m risers through the hlGround hook, and the treads are instances.
 // tread colours are the paved-ground tier colours (170,152,120 and 198,188,168), a touch lighter on top
 const SQ=.17;let STM=null,stSig=0,stMesh=null,stT=0;
 function stairTick(){const m=new Uint8Array(NC),list=[];let sig=0;
  for(let j=2;j<GH-2;j++)for(let i=2;i<GW-2;i++){const c=j*GW+i;if(lvA[c]<GARD.cfg.stairTier||(solid[c]&1)||wz(j)>-3)continue;const gx=(hg[c+1]-hg[c-1])/4,gz=(hg[c+GW]-hg[c-GW])/4;if(Math.hypot(gx,gz)<GARD.cfg.stairGrade)continue;list.push(c);m[c]=1;sig=(Math.imul(sig,31)+c)|0}
  if(sig===stSig&&STM)return;stSig=sig;STM=m;GARD.S.stat.stairCells=list.length;
  if(!stMesh){stMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({}),6000);stMesh.instanceColor=new THREE.BufferAttribute(new Float32Array(6000*3),3);stMesh.frustumCulled=false;scene.add(stMesh)}
  const M=new THREE.Matrix4,Q=new THREE.Quaternion,E=new THREE.Euler,S=new THREE.Vector3,P=new THREE.Vector3,C=new THREE.Color;let n=0;
  for(const c of list){if(n>=6000)break;const i=c%GW,j=(c/GW)|0,cx=wx(i),cz=wz(j),gx=(hg[c+1]-hg[c-1])/4,gz=(hg[c+GW]-hg[c-GW])/4,g=Math.hypot(gx,gz),ux=-gx/g,uz=-gz/g,sd=SQ/g,k0=Math.max(1,Math.min(8,Math.round(2/sd)));
   for(let k=0;k<k0&&n<6000;k++){const o=(k-(k0-1)/2)*sd,x=cx+ux*o,z=cz+uz*o,gr=hAt(x,z),yq=Math.round(gr/SQ)*SQ,h=Math.max(.2,yq-gr+.2);
    E.set(0,Math.atan2(ux,uz),0);Q.setFromEuler(E);const jw=GARD.hsh(c,k,3,1),px=-uz*(jw-.5)*.3,pz=ux*(jw-.5)*.3;M.compose(P.set(x+px,yq-h/2,z+pz),Q,S.set(1.25+jw*.35,h,sd*1.04));stMesh.setMatrixAt(n,M);
    C.setHex(lvA[c]>=3?0xcdc3ae:0xb6a67f).offsetHSL(0,0,(GARD.hsh(c,k,7,1)-.5)*.08);stMesh.setColorAt(n,C);n++}}
  stMesh.count=n;stMesh.instanceMatrix.needsUpdate=true;stMesh.instanceColor.needsUpdate=true;GARD.S.stat.treads=n}
 GARD.stairNow=stairTick;
 const _hg=hlGround;hlGround=function(x,z,y,t){_hg(x,z,y,t);if(STM&&STM[CJ(z)*GW+CI(x)])t(Math.round(hAt(x,z)/SQ)*SQ)};
 hlTick=function(dt){_hlTick(dt);if(!GARD.cfg.on)return;const s=GARD.S;
  if(HL.on&&((stT+=dt)>3||!STM)){stT=0;stairTick()}
  if(!CELLS&&HL.on&&HL.paths&&HL.paths.length)CELLS=GARD.routeCells(HL.paths,CI,CJ,GW,NC);
  s.since+=dt;if(s.since<GARD.cfg.spawnEvery)return;s.since=0;
  if(s.pending){if(++s.pw>5)s.pending=null;else return}
  const have=agents.filter(a=>a.gard).length,want=GARD.gardenerCount(Math.max(0,HL.U));
  if(have<want&&agents.length<90){const a=addAgent(person('common'),GARD.cfg.gate[0],GARD.cfg.gate[1],{sp:2.1});adopt(a);GARD.S.stat.spawn++;GARD.S.spawned++;if(typeof log==='function')log(`Day ${day}: ${a.name} comes up from the village to tend the terrace gardens.`)}};
 function adopt(a){a.gard=1;a.mode='gardener';a.title='Terrace gardener';GARD.dress(a,THREE);GARD.stOf(a)}
 // route: lift tread under the hill's paths for the length of one search, then put it back (nothing persists)
 const _route=route;
 route=function(a,tx,tz){if(!CELLS||!GARD.cfg.pull||!(a.z<-88&&a.z>-230||tz<-88&&tz>-230))return _route(a,tx,tz);
  const R=CELLS.route,sv=CELLS.saved,P=GARD.cfg.pull;for(let i=0;i<R.length;i++){const c=R[i],v=tread[c];sv[i]=v;if(v<P)tread[c]=P}
  try{return _route(a,tx,tz)}finally{for(let i=0;i<R.length;i++)tread[R[i]]=sv[i]}};
 // civilians: gardeners are driven here (a.mode set, so routines.js leaves them alone); everyone else falls through
 const _wT=wTick;wTick=function(a,dt){if(a.gard&&GARD.cfg.on)return GARD.tick(a,dt);return _wT(a,dt)};
 // stairs slow walkers; sleepers parked indoors are not moved
 const _mA=moveA;moveA=function(a,dt){if(a.gHid)return;
  if(STM&&a.path.length&&STM[CJ(a.z)*GW+CI(a.x)]){const w=a.path[0],f=hAt(w[0],w[1])>hAt(a.x,a.z)?GARD.cfg.stairUp:GARD.cfg.stairDown,sp=a.sp;a.sp=sp*f;try{_mA(a,dt)}finally{a.sp=sp}}else _mA(a,dt)};
 OORT.save.register('gardeners',{version:1,order:62,save:()=>GARD.save(),load:d=>{if(d)GARD.load(d)}});
 OORT.sub('save.resumed',()=>{const s=GARD.S;if(s.pending){const names=s.pending;s.pending=null;for(const a of agents)if(names.includes(a.name)&&!a.gard)adopt(a)}});
 window.__gard=GARD}}
