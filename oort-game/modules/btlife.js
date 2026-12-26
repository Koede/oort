// ---------- btlife.js: routines for the older keeper buildings (Forest, Dec 2026) ----------
// The tavern, inn, market hall, workshop, shrine and the trade shops (modules/tavern.js, inn.js, market.js, workshop.js, shrine.js, trades.js) hire a keeper or owner and mark
// that person a.btw, but until now nobody walked to the building: keepers followed an ordinary routine and no townsfolk visited the hall, workshop, shrine or shops.
// This layer (on routines.js, beside civiclife.js) gives each keeper hours at their door and sends townsfolk to the places that have no routine yet.
// Crews keep building: a keeper of the worker class keeps their work-slot hours on the site and attends the building in their other hours.
// Money is untouched (the building modules move all coin at dawn); visits here are walks, not sales. Seeded, no Math.random, no day-number triggers.
// Under node it is module.exports (pure part). In the game it installs itself on the first frame (src/adopt/zbtlife.py).
const BL=(function(){
'use strict';
const CLX=typeof CL!=='undefined'?CL:require('./civiclife.js');
const hsh=CLX.hsh,code=CLX.code,fits=CLX.fits;
// keeper hours by what a.btw names (matched in order); trades are every other btw
const KEEP=[
 {re:/^tavern/,name:'Tavern keeper',h:[15,23]},
 {re:/^inn$/,name:'Innkeeper',h:[6,22]},
 {re:/^market$/,name:'Market clerk',h:[9,17]},
 {re:/^workshop$/,name:'Toolmaker',h:[8,17]},
 {re:/./,name:'Workshop owner',h:[8,17]}];
// who looks in, when, how likely per day; the tavern is left to its own regulars (tavern.js) and the inn's guests are travellers
const VISIT=[
 {re:/^bt-market$/,who:'any',h:[10,11,15],p:.3,say:'browsing the market hall'},
 {re:/^bt-workshop$/,who:'adult',h:[11,14],p:.1,say:'looking over the tools'},
 {re:/^bt-shrine$/,who:'any',h:[7,17],p:.15,say:'leaving an offering at the shrine'},
 {re:/^bt-inn$/,who:'adult',h:[12,19],p:.08,say:'taking a meal at the inn'},
 {re:/^bt-tavern/,none:1},
 {re:/^bt-/,who:'adult',h:[10,11,14],p:.06,say:'looking in at a workshop'}];
const keepOf=btw=>KEEP.find(k=>k.re.test(btw));
const visitOf=eid=>VISIT.find(v=>v.re.test(eid));
const inHours=(st,h)=>h>=st[0]&&h<=st[1];
// the keeper's slot, or null to leave the routine alone. a = agent, slot = the slot so far, W = {hour,day,torrent}, L = the lot {eid,name}
function keeperSlot(a,slot,W,L){const K=keepOf(a.btw||'');if(!K||!L)return null;
 if(slot.act==='sleep'||W.torrent||!inHours(K.h,W.hour))return null;
 if(a.cls==='worker'&&slot.act==='work')return null;
 return{act:'duty',loc:'bt:'+L.eid,label:'at work, '+K.name.toLowerCase()+' at '+L.name,why:'job',tpl:slot.tpl}}
// a visit: P={seed,id}, lots = the open lots [{eid,name}], returns a slot or null
function visitSlot(P,a,slot,W,lots){if(W.torrent||slot.act==='sleep'||slot.act==='meal'||slot.act==='pray')return null;
 if(slot.act==='work')return null;
 for(const L of lots){const v=visitOf(L.eid);if(!v||v.none||!v.h.includes(W.hour)||!fits(v.who,a))continue;
  if(hsh(P.seed,P.id,code(L.eid),W.day)>=v.p)continue;
  return{act:'browse',loc:'bt:'+L.eid,label:v.say,why:'visit',key:L.eid,tpl:slot.tpl}}
 return null}
return{KEEP,VISIT,hsh,keepOf,visitOf,keeperSlot,visitSlot}})();
if(typeof module!=='undefined')module.exports=BL;
// ---------- game side ----------
if(typeof OORT!=='undefined'&&typeof window!=='undefined'){(function(){
const S={ready:false,lots:[],by:new Map(),mine:new Map(),placed:{},said:{},stat:{visits:0}};
const hsh=BL.hsh;
const seed=()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126;
const idOf=a=>{if(a.rtid==null)window.__RT.stOf(a);return a.rtid};
const live=a=>a&&!a.dead&&!a.rt&&!a.captain&&!a.qh&&a.cls!=='queen'&&a.cls!=='guide'&&a.cls!=='seer';
const once=(k,msg)=>{if(!S.said[k]){S.said[k]=1;log(msg)}};
// the open keeper buildings, from the lots the interiors system already lists; each keeper (a.btw) gets the building their trade names, in order when a trade has two
function refresh(){const all=[];for(const f of window.__ENLOTS||[]){let l=[];try{l=f()}catch(e){}for(const L of l)if(L&&L.eid&&/^bt-/.test(L.eid)&&L.door&&L.door.nx!=null)all.push(L)}
 all.sort((p,q)=>p.eid<q.eid?-1:p.eid>q.eid?1:0);S.lots=all;S.by=new Map(all.map(L=>[L.eid,L]));
 const keepers=agents.filter(a=>live(a)&&a.btw&&!a.kid).sort((p,q)=>idOf(p)-idOf(q)),taken=new Set();S.mine=new Map();
 const shopOf=new Map();try{for(const sh of window.__TR.T.SH)if(sh.open&&sh.worker)shopOf.set(sh.worker.name,'bt-'+sh.t+sh.k)}catch(e){}   // a trade's keepers by the shop each was taken on for
 for(const a of keepers){const want='bt-'+a.btw;let L=S.by.get(shopOf.get(a.name))||S.by.get(want);if(L&&taken.has(L.eid))L=null;if(L&&!taken.has(L.eid)){taken.add(L.eid);S.mine.set(idOf(a),L);continue}
  L=all.find(q=>q.eid.startsWith(want)&&/^\d*$/.test(q.eid.slice(want.length))&&!taken.has(q.eid));if(L){taken.add(L.eid);S.mine.set(idOf(a),L)}}
 for(const L of all)if(!S.placed[L.eid]){S.placed[L.eid]=1;const d=L.door;
  window.__RT.cfg.places['bt:'+L.eid]=a=>{const id=idOf(a),q=S.by.get(L.eid);if(!q)return null;const e=q.door;
   return{x:e.x+e.nx*1.8+(hsh(seed(),id,63)-.5)*1.6,z:e.z+e.nz*1.8+(hsh(seed(),id,64)-.5)*1.2}}}}
function hook(a,R,slot,W,prev){if(!live(a)||!slot)return null;
 if(prev&&prev.why==='sick')return null;
 const id=idOf(a);
 if(a.btw){const L=S.mine.get(id),r=BL.keeperSlot(a,prev||slot,W,L);if(r){once('keep.'+L.eid,(a.name||'A neighbour')+' opens up at '+L.name+'.');return r}}
 if(prev&&prev.why&&prev.why!=='visit')return null;
 const r=BL.visitSlot({seed:seed(),id},a,prev||slot,W,S.lots);
 if(r){S.stat.visits++;once('visit.'+r.key,(a.name||'A neighbour')+' is '+r.label+'.')}
 return r}
function install(){const RT=window.__RT;if(!RT||!window.__ENLOTS)return false;const prev=RT.cfg.slotHook;
 RT.cfg.slotHook=(a,R,slot,W)=>{const b=prev?prev(a,R,slot,W):null;let r=null;try{r=hook(a,R,slot,W,b)}catch(e){console.warn('[btlife]',e)}return r||b};
 refresh();S.ready=true;return true}
let tick=0;
OORT.on('frame','btlife',()=>{try{if(!S.ready){install();return}if((tick=(tick+1)%90)===0)refresh()}catch(e){}},{order:92});   // after civiclife (91), so its hook wraps that one
window.__BL={S,BL,refresh,install};   // QA only
})()}
