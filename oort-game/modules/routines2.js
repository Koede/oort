// ---------- NPC routines, second slice: shopping and queues (G), households (K), porter and builder state machines (E) ----------
// Layered on routines.js (RT must already exist: inline this file right after routines.js). Inside the game closure it declares R2 and wraps
// wTick, jTick and bTick OUTSIDE routines.js's wrappers. Under node it is module.exports(RT) -> R2 (pure part, used by routines2.test.js).
// Nothing in src/ or build.py is edited; the one change to routines.js is the optional cfg.slotHook that decide() calls. Every number is a tuning guess.
//
//  G  Shopping: at a free slot (browse, market, social, or a meal away from home) a person with coin and a need picks a stall (nearest, shortest
//     queue), walks to the end of its line, waits politely at 1 m spacing (max 4 in line, then they give up and browse), is served for a few seconds,
//     and pays through the economy's pay(from,to,amount,why). Needs: 'food' (the household pantry is short and it is this person's day to shop)
//     and 'treat' (a small spend while browsing). Stock is NOT touched (the dawn bread ration already feeds the town; a second draw would double count).
//  K  Households: adults and children are grouped (seeded, greedy by routine id, never reshuffled), share one home door and one wake offset
//     (they go to bed and get up together), children stay within a few metres of home unless an adult of the house is at the plaza or market, and the
//     house keeps a pantry of meals: home meals eat from it, a short pantry sends the day's shopper to buy loaves.
//  E  Porter and builder: a small state machine (work -> break -> work, and for porters idle -> loiter at the yard). It acts only on a 'work' slot,
//     only when the game's own job code is at a safe point (nothing carried, no path, not climbing), and hands control straight back afterwards.
const R2f=function(RT){
const hsh=RT.hsh,PI=Math.PI;
const cfg2={shopping:true,households:true,breaks:true,loiter:true,
 queueMax:4,gap:1.0,patience:45,serve:[2.2,3.6],coinScale:10,price:{food:3,treat:1},   // price in coin units x coinScale (the game's DR)
 shopOpen:[8,18],tripP:{food:.9,treat:.45},kidRange:14,kidEscort:.35,pantryDays:2,
 breakHours:[10,15],breakP:.45,breakLen:[6,12]};
const S2={ctx:null,shops:[],hh:new Map(),hhN:-1,homeN:-1,of:new WeakMap(),st:new WeakMap(),bt:new WeakMap(),stat:{trips:0,buys:0,balks:0,spent:0,meals:0,empty:0,breaks:0}};
const seed=()=>RT.state.ctx&&RT.state.ctx.seed?RT.state.ctx.seed()|0:20261126;
const agentsOf=()=>S2.ctx&&S2.ctx.agents?S2.ctx.agents():[];
// ================= K households =================
function hhBuild(){const L=agentsOf();if(!L.length)return;const hl=RT.state.ctx&&RT.state.ctx.homes?RT.state.ctx.homes().length:0;
 if(L.length===S2.hhN&&hl===S2.homeN)return;S2.hhN=L.length;S2.homeN=hl;
 for(const a of L)RT.stOf(a);                                   // gives every agent a routine id, in list order
 const ord=L.filter(a=>a.rtid!=null&&!S2.of.has(a)&&RT.classOf(a)).sort((x,y)=>x.rtid-y.rtid),sd=seed();
 const mk=a=>{const h={id:a.rtid,m:[],ad:0,kd:0,cap:1+(hsh(sd,a.rtid,801)<.62?1:0),pan:0,home:null};S2.hh.set(h.id,h);return h};
 let open=null;
 for(const a of ord){if(a.kid)continue;
  let h=null;if(open&&open.ad<open.cap&&hsh(sd,a.rtid,802)<.7)h=open;
  if(!h){h=mk(a);open=h}
  hhAdd(h,a)}
 const withAd=[...S2.hh.values()].filter(h=>h.ad>0);
 for(const a of ord){if(!a.kid)continue;let h=null;
  if(withAd.length){let bk=1e9;for(const c of withAd){const sc=c.kd*10+hsh(sd,a.rtid,810+c.id)*5;if(sc<bk){bk=sc;h=c}}}
  if(!h){h=mk(a)}hhAdd(h,a)}
 for(const h of S2.hh.values())if(h.home&&h.home.k<0)h.home=null}
function hhAdd(h,a){h.m.push(a);if(a.kid)h.kd++;else h.ad++;h.pan+=cfg2.pantryDays;S2.of.set(a,h);
 const R=RT.stOf(a);R.off=hsh(seed(),h.id,981)*RT.cfg.stagger+hsh(seed(),a.rtid,982)*.04}   // one house, one bedtime: wake offsets within about two minutes
function hhOf(a){if(!cfg2.households)return null;hhBuild();return S2.of.get(a)||null}
function hhHome(a){const h=hhOf(a);if(!h)return null;
 if(!h.home){const c=RT.state.ctx,hs=c.homes?c.homes():[];
  if(!hs.length){const f=c.fallbackHome?c.fallbackHome():[7.7,-8.5],r=2+hsh(seed(),h.id,803)*7,an=hsh(seed(),h.id,804)*PI*2;h.home={k:-1,x:f[0]+Math.cos(an)*r,z:f[1]+Math.sin(an)*r}}
  else{let bk=0,bo=1e9;const occ=S2.hhOcc||(S2.hhOcc=new Map());for(let t=0;t<3;t++){const k=(hsh(seed(),h.id,805+t)*hs.length)|0,o=occ.get(k)||0;if(o<bo){bo=o;bk=k}}
   occ.set(bk,(occ.get(bk)||0)+1);const d=hs[bk];h.home={k:bk,x:d.x+(hsh(seed(),h.id,806)-.5)*1.2,z:d.z+(hsh(seed(),h.id,807)-.5)*1.2}}}
 const j=hsh(seed(),a.rtid,808);return{x:h.home.x+(j-.5)*.8,z:h.home.z+(hsh(seed(),a.rtid,809)-.5)*.8}}
// the children's yard: a point within a few metres of home, drifting by hour
function yardOf(a,R){const h=hhOf(a),H=h&&h.home||{x:a.x,z:a.z},k=R.key|0,r=2+hsh(seed(),a.rtid,820+k)*Math.min(cfg2.kidRange*.5,6),an=hsh(seed(),a.rtid,830+k)*PI*2;
 return{x:H.x+Math.cos(an)*r,z:H.z+Math.sin(an)*r}}
const FREE={social:1,browse:1,market:1,festival:1};
function adultOut(h,hour){for(const m of h.m){if(m.kid)continue;const R=RT.stOf(m);if(R.slot&&!R.hid&&(R.L==='Z'||R.L==='K')&&FREE[R.slot.act])return m}return null}
// ================= G shops and queues =================
const qSpot=(s,i)=>({x:s.x+s.fx*(1.0+cfg2.gap*i),z:s.z+s.fz*(1.0+cfg2.gap*i)});
function pickShop(a,hour){let b=null,bs=1e9;for(const s of S2.shops){const d=Math.hypot(s.x-a.x,s.z-a.z),sc=d+(s.q?s.q.length:0)*8+hsh(seed(),a.rtid,840+(s.id.length))*15+hsh(seed(),a.rtid,850,s.n|0)*10;if(sc<bs){bs=sc;b=s}}return b}
const stOf2=a=>{let s=S2.st.get(a);if(!s){s={state:'',need:'',shop:null,w:0,sv:0,last:-1,seen:0};S2.st.set(a,s)}return s};
const price=need=>Math.max(1,Math.round(cfg2.price[need]*cfg2.coinScale));
function slotHook(a,R,slot,W){
 const hour=W.hour,wk=a.cls==='worker';
 // ---- K: children stay near home ----
 if(cfg2.households&&a.kid&&(slot.loc==='Z'||slot.loc==='K'||slot.loc==='L'||slot.loc==='E')&&slot.act!=='sleep'&&slot.act!=='pray'){
  const h=hhOf(a),adult=h&&adultOut(h,hour);
  if(adult&&hsh(seed(),a.rtid,860+(R.key|0))<cfg2.kidEscort)return Object.assign({},slot,{why:'family',label:'Tagging along with family'});
  return Object.assign({},slot,{loc:'J',act:slot.act==='meal'?'meal':'browse',label:'Playing near home',why:'family'})}
 // ---- K: a meal at home eats from the pantry ----
 if(cfg2.households&&slot.act==='meal'&&slot.loc==='H'){const h=hhOf(a);if(h){if(h.pan>0){h.pan-=1;S2.stat.meals++}else S2.stat.empty++}}
 // ---- G: shopping ----
 if(!cfg2.shopping||a.kid||wk||!S2.shops.length||hour<cfg2.shopOpen[0]||hour>=cfg2.shopOpen[1]||W.torrent||W.festival)return null;
 const free=FREE[slot.act]||slot.act==='meal'&&slot.loc!=='H';if(!free)return null;
 const st=stOf2(a);if(st.last===R.key)return null;
 const h=hhOf(a);let need='';
 if(h&&h.pan<h.m.length){const ad=h.m.filter(m=>!m.kid),me=ad[(hsh(seed(),h.id,870,W.day)*ad.length)|0];if(me===a&&hsh(seed(),a.rtid,871,W.day*24+hour)<cfg2.tripP.food)need='food'}
 if(!need&&(slot.act==='browse'||slot.act==='market')&&hsh(seed(),a.rtid,872,W.day*24+hour)<cfg2.tripP.treat)need='treat';
 if(!need||(a.coin||0)<price(need))return null;
 const shop=pickShop(a,hour);if(!shop)return null;
 st.need=need;st.shop=shop;st.state='walk';st.w=0;st.last=R.key;S2.stat.trips++;
 return{act:'shop',loc:'Q',label:need==='food'?'Shopping for the household':'Browsing the stalls',why:'shopping',tpl:slot.tpl}}
function placeQ(a){const st=S2.st.get(a);if(!st||!st.shop)return null;const s=st.shop,n=s.q?s.q.length:0;return qSpot(s,Math.min(n,cfg2.queueMax))}
function leave(a,st,why){const s=st.shop;if(s&&s.q){const i=s.q.indexOf(a);if(i>=0)s.q.splice(i,1)}
 if(why==='balk')S2.stat.balks++;st.state=why==='done'?'done':'gone';st.need=''}
function buy(a,st,W){const s=st.shop,p=price(st.need);let n=1;
 if(st.need==='food'){const h=hhOf(a),want=h?Math.max(1,Math.ceil((h.m.length*cfg2.pantryDays-h.pan)/2)):1;n=Math.max(1,Math.min(want,Math.floor((a.coin||0)/p)))}
 const pay=S2.ctx.pay||defPay,paid=pay(a,s.purse,p*n,st.need==='food'?'groceries':'a treat');
 if(paid>0){S2.stat.buys++;S2.stat.spent+=paid;if(st.need==='food'){const h=hhOf(a);if(h)h.pan+=Math.round(paid/p)*2}}
 return paid}
const defPay=(f,t,n)=>{n=Math.min(Math.round(n),f.coin||0);if(n<=0)return 0;f.coin-=n;if(t.v!==undefined)t.v+=n;else t.coin=(t.coin||0)+n;return n};
// civilians: returns true when R2 owns this tick (in a line or being served), false to let routines.js walk or dwell
function civ(a,dt){if(!S2.ctx||!cfg2.shopping)return false;const st=S2.st.get(a);if(!st||st.state===''||st.state==='gone'||st.state==='done')return false;
 const R=RT.stOf(a),W=RT.refreshW(),key=Math.floor(W.T*24-R.off);
 if(key!==R.key||!R.slot||R.slot.act!=='shop'){leave(a,st,'gone');return false}
 if(R.go||R.hid)return false;                                   // still walking to the stall: routines.js does that
 const s=st.shop;if(!s.q)s.q=[];
 if(st.state==='walk'){if(s.q.length>=cfg2.queueMax){leave(a,st,'balk');R.slot=Object.assign({},R.slot,{act:'browse',label:'The stall is busy, browsing instead',why:'shopping'});R.t=0;return false}
  s.q.push(a);st.state='queue';st.w=0;st.sv=0}
 st.seen=W.T;
 // drop ghosts (agents that stopped ticking): anyone not seen for 12 game minutes
 for(let i=s.q.length-1;i>=0;i--){const o=s.q[i];if(o===a)continue;const so=S2.st.get(o);if(!so||W.T-so.seen>.01)s.q.splice(i,1)}
 const i=s.q.indexOf(a);if(i<0){leave(a,st,'gone');return false}
 st.w+=dt/(S2.ctx.timeScale?S2.ctx.timeScale():1);
 if(i>0&&st.w>cfg2.patience){leave(a,st,'balk');R.slot=Object.assign({},R.slot,{act:'browse',label:'Gave up waiting, browsing',why:'shopping'});R.t=0;return false}
 const sp=qSpot(s,i),d=Math.hypot(a.x-sp.x,a.z-sp.z);
 if(d>.35){if(!a.path.length||st.sp!==i){a.path=S2.ctx.route(a,sp.x,sp.z);st.sp=i}return true}
 a.sit=0;a.swing=0;a.face=Math.atan2(-s.fx,-s.fz);
 if(i===0){if(!st.sv)st.sv=cfg2.serve[0]+hsh(seed(),a.rtid,880,key)*(cfg2.serve[1]-cfg2.serve[0]);
  st.sv-=dt/(S2.ctx.timeScale?S2.ctx.timeScale():1);
  if(st.sv<=0){buy(a,st,W);leave(a,st,'done');R.slot=Object.assign({},R.slot,{act:'browse',label:'Carrying the shopping',why:'shopping'});R.t=0}}
 return true}
// ================= E porter and builder state machines =================
// states: 'work' (game code runs) | 'break' (sit, timer) ; porter extra: 'loiter' flag while idle. Control is always handed back by returning false.
function safe(a){if(a.path.length||a.air||a.on||a.climb)return false;if(a.carry&&a.carry.visible)return false;
 if(a.job==='porter')return a.st==='idle';
 return a.st==='back'&&!(a.bag&&a.bag.length)||a.st==='idle'||a.st==='rest'}
function work(a,dt){if(!S2.ctx||a.cls!=='worker'||a.rt||a.captain||RT.cfg.workers==='off')return false;
 const porter=a.job==='porter',builder=!a.job;if(!porter&&!builder)return false;
 if(!cfg2.breaks&&!cfg2.loiter)return false;
 const R=RT.stOf(a);if(!R.cls||!R.slot)return false;let B=S2.bt.get(a);if(!B){B={s:'work',t:0,key:-1,done:-2,loit:0};S2.bt.set(a,B)}
 const onWork=R.slot.act==='work'&&!R.div;
 if(B.s==='break'){if(!onWork||R.key!==B.key){B.s='work';a.sit=0;return false}
  B.t-=dt/(S2.ctx.timeScale?S2.ctx.timeScale():1);a.sit=1;a.swing=0;if(B.t<=0){B.s='work';B.done=B.key;a.sit=0;return false}return true}
 if(!onWork)return false;
 if(cfg2.breaks&&cfg2.breakHours.includes(R.hour)&&B.done!==R.key&&safe(a)&&hsh(seed(),a.rtid,890,R.key)<cfg2.breakP&&S2.ctx.isWork()){
  B.s='break';B.key=R.key;B.t=cfg2.breakLen[0]+hsh(seed(),a.rtid,891,R.key)*(cfg2.breakLen[1]-cfg2.breakLen[0]);S2.stat.breaks++;a.sit=1;a.swing=0;return true}
 if(cfg2.loiter&&porter){if(a.st!=='idle')B.loit=0;else if(!B.loit&&!a.path.length&&S2.ctx.yard){const y=S2.ctx.yard(a);if(y){B.loit=1;a.path=S2.ctx.route(a,y.x+(hsh(seed(),a.rtid,892)-.5)*2,y.z+(hsh(seed(),a.rtid,893)-.5)*2);return false}}}
 return false}
// ================= readable state, save, install =================
function say(a){const st=S2.st.get(a),B=S2.bt.get(a);if(B&&B.s==='break')return'taking a break';
 if(st&&st.state==='queue'){const i=st.shop.q.indexOf(a);return i===0?'being served at the stall':'waiting in line ('+i+' ahead)'}
 const h=S2.of.get(a);return h&&a.kid&&RT.stOf(a).slot&&RT.stOf(a).slot.why==='family'?'playing near home':''}
// pantry is the only household state worth saving; the rest is recomputed from routine ids
const save=()=>{const o={};for(const h of S2.hh.values())o[h.id]=h.pan;return{pan:o}};
const load=d=>{if(!d||!d.pan)return;hhBuild();for(const k in d.pan){const h=S2.hh.get(+k);if(h)h.pan=d.pan[k]}};
function install(ctx){S2.ctx=ctx;RT.cfg.slotHook=slotHook;
 const prevH=RT.cfg.places.H,prevQ=RT.cfg.places.Q,prevJ=RT.cfg.places.J;
 RT.cfg.places.H=(a,R)=>(cfg2.households&&hhHome(a))||(prevH&&prevH(a,R))||null;
 RT.cfg.places.Q=(a,R)=>placeQ(a)||(prevQ&&prevQ(a,R))||null;
 RT.cfg.places.J=(a,R)=>yardOf(a,R);
 S2.shops=ctx.shops?ctx.shops():[];return R2}
function refreshShops(){if(S2.ctx&&S2.ctx.shops){const n=S2.ctx.shops();if(n.length!==S2.shops.length){const q=new Map(S2.shops.map(s=>[s.id,s.q]));for(const s of n)if(q.get(s.id))s.q=q.get(s.id);S2.shops=n}}}
let tk=0;
const R2={cfg:cfg2,S:S2,install,civ:function(a,dt){if(((tk=(tk+1)%120)===0))refreshShops();return civ(a,dt)},work,say,save,load,hhOf,hhBuild,hhHome,slotHook,qSpot,price,
 reset(){S2.hh=new Map();S2.hhN=-1;S2.homeN=-1;S2.hhOcc=null;S2.of=new WeakMap();S2.st=new WeakMap();S2.bt=new WeakMap();S2.shops=[];S2.stat={trips:0,buys:0,balks:0,spent:0,meals:0,empty:0,breaks:0}}};
return R2};
if(typeof module!=='undefined')module.exports=R2f;
// ---- game wiring (only when inlined in the game closure after routines.js; skipped under node) ----
if(typeof RT!=='undefined'&&typeof wTick==='function'&&typeof jTick==='function'&&typeof bTick==='function'&&typeof OORT!=='undefined'){
 var R2=R2f(RT);
 R2.install({agents:()=>agents,route:(a,x,z)=>route(a,x,z),pay:(f,t,n,w)=>typeof pay==='function'&&typeof EC!=='undefined'&&EC?pay(f,t,n,w):0,
  coinScale:typeof DR!=='undefined'?DR:10,timeScale:()=>1,isWork:()=>work,
  yard:a=>({x:MY.x+3,z:MY.z+5}),
  shops:()=>{if(typeof BZ==='undefined'||!BZ.open||typeof EC==='undefined'||!EC)return[];
   return BZ.stalls.map((s,i)=>({id:'bz'+i,n:i,x:s.x,z:s.z,fx:Math.sin(s.ry||0),fz:Math.cos(s.ry||0),purse:(s.shop&&EC.shops[s.shop.id])||EC.till.bakery,q:[]}))}});
 if(typeof DR!=='undefined')R2.cfg.coinScale=DR;
 const _w2=wTick,_j2=jTick,_b2=bTick;
 wTick=function(a,dt){if(R2.civ(a,dt))return;return _w2(a,dt)};          // _w2 is routines.js's wTick: it covers civilians
 jTick=function(a,dt){if(R2.work(a,dt))return;return _j2(a,dt)};          // _j2 is routines.js's jTick: it runs RT.divert, then grain/job code
 bTick=function(a,dt){if(R2.work(a,dt))return;return _b2(a,dt)};
 window.__RT2=R2}
