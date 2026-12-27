// ---------- civiclife.js: every building does something (Forest, Dec 2026) ----------
// Layered on routines.js: who works at each building, who visits it and when, and a small effect for each building. Illness is modules/illness.js
// (SICK): the sick stay in bed, the Infirmary treats them and the Washhouse lowers the risk. Children arrive once the Schoolhouse stands.
// The rules are data (PLACES below). A new building needs a row there (rule from Forest: new building work comes with routines and a use).
// Money moves only through ctx.pay (a visitor's purse to the Crown Chest). Seeded, no Math.random, no day-number triggers.
// Under node it is module.exports (pure part). In the game it installs itself on the first frame (src/adopt/civiclife.py).
const CL=(function(){
'use strict';
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const code=s=>{let h=7;for(let i=0;i<s.length;i++)h=(Math.imul(h,31)+s.charCodeAt(i))|0;return h};
// staff: [from,to] hours, job title. visit: who, hours, chance per day, fee in dr, what the hover card says, days (every n-th day)
const PLACES={
 school:    {name:'Schoolhouse',staff:[8,15,'Teacher'],   in:1,visit:{who:'kid',h:[9,10,11,13,14],p:1,say:'at lessons'}},
 infirmary: {name:'Infirmary',  staff:[7,19,'Healer'],    in:1},
 limekiln:  {name:'Lime Kiln',  staff:[8,16,'Lime burner']},
 washhouse: {name:'Washhouse',  staff:[8,16,'Washer'],    visit:{who:'adult',h:[10,15],p:.25,say:'doing the washing'}},
 cookshop:  {name:'Cookshop',   staff:[9,15,'Cook'],      in:1,visit:{who:'any',h:[11,12,13],p:.5,meal:1,fee:2,say:'eating at the Cookshop'}},
 teahouse:  {name:'Tea House',  staff:[11,18,'Tea keeper'],in:1,visit:{who:'elder',h:[14,15,16],p:.6,fee:1,say:'taking tea'}},
 cidertap:  {name:'Cider Tap',  staff:[16,23,'Tapster'],  in:1,visit:{who:'adult',h:[20,21],p:.3,fee:2,say:'having a cider'}},
 warehouse: {name:'Warehouse',  staff:[7,17,'Storekeeper'],in:1},
 loomhouse: {name:'Loom House', staff:[8,16,'Weaver'],    in:1,visit:{who:'adult',h:[15],p:.12,fee:4,say:'buying cloth'}},
 cooperage: {name:'Cooperage',  staff:[8,16,'Cooper'],    in:1},
 firewatch: {name:'Fire Watch', staff:[0,23,'Fire watcher']},
 almshouse: {name:'Almshouse',  staff:[8,18,'Warden of the alms'],in:1,beds:8},
 dyeworks:  {name:'Dye Works',  staff:[8,16,'Dyer'],      visit:{who:'adult',h:[11],p:.08,fee:3,say:'choosing a dyed cloth'}},
 posthouse: {name:'Post House', staff:[9,17,'Letter carrier'],in:1,walks:1,visit:{who:'adult',h:[12,16],p:.08,fee:1,say:'sending a letter'}},
 maphouse:  {name:'Map House',  staff:[9,17,'Map maker'], in:1,visit:{who:'scholar',h:[13,14,15],p:.7,say:'poring over maps'}},
 songloft:  {name:'Song Loft',  staff:[17,23,'Singer'],   in:1,visit:{who:'any',h:[20,21],p:.55,fee:1,every:3,say:'listening at the Song Loft'}},
 // older buildings that stood empty
 church:    {name:'Church of the Still Water',visit:{who:'any',h:[18],p:.5,pray:1,say:'at evening prayer'}},
 dome:      {name:'sanctuary',  visit:{who:'adult',h:[16,17],p:.1,say:'sitting in quiet'}},
 workshop:  {name:'workshop',   visit:{who:'artisan',h:[10,11,14,15],p:.8,say:'working at the bench'}},
 scriptorium:{name:'Scriptorium',visit:{who:'scholar',h:[9,10,11],p:.8,say:'copying at the Scriptorium'}}};
const cfg={wage:6,wageHigh:8,reserveDays:3,washMul:.6,beds:8,lessons:8,kidShare:.1,maxKids:14,kidMinPop:24,keepBuilders:12,staffShare:.35,perKeeper:3};
// ---- keepers are townsfolk with a trade: the Crown pays them at payday, like the wardens and masons, while the Chest holds a few days of payroll ----
const WAGE_HIGH={school:1,infirmary:1,almshouse:1,firewatch:1,warehouse:1,posthouse:1};
const wageOf=key=>{const D=PLACES[key];if(!D||!D.staff)return 0;return D.wage||(WAGE_HIGH[key]?cfg.wageHigh:cfg.wage)};
// what each keeper is owed: staff = [[id,key],...]; chest and payroll in drachma. Nobody is paid once the Chest is under its reserve, and the wage bill never goes past the Chest.
function wages(staff,chest,payroll){const out=[];if(chest<cfg.reserveDays*payroll)return out;let left=chest-cfg.reserveDays*payroll;for(const[id,key]of staff){const w=Math.min(wageOf(key),left);if(w<=0)continue;left-=w;out.push([id,w])}return out}
// barks.js tags for a person: where they are this hour (a place they visit or work) and whether they keep it
const tagsFor=(loc,staffKey)=>{const t=[];if(typeof loc==='string'&&loc.startsWith('civ:')){const k=loc.slice(4);t.push('at:'+k);if(staffKey===k)t.push('keeper:'+k)}return t};
const inHours=(st,h)=>h>=st[0]&&h<=st[1];
// a town-kit use {name, job, hours, n, go:[who,hours,chance,fee,say], every, room, beds, give, boost} as a PLACES row
function fromUse(u){const row={name:u.name,in:u.room?1:0};
 if(u.job){row.staff=[u.hours?u.hours[0]:8,u.hours?u.hours[1]:17,u.job];row.need=u.n||1}   // hours: [from,to] for a keeper who works evenings or mornings
 if(u.go)row.visit={who:u.go[0],h:u.go[1],p:u.go[2],fee:u.go[3]||undefined,say:u.go[4],every:u.every};
 for(const k of['beds','give','boost'])if(u[k])row[k]=u[k];return row}
const kindOfPerson=a=>a.kid?'kid':a.old?'elder':a.cls==='scholar'?'scholar':a.cls==='artisan'?'artisan':'adult';
function fits(who,a){const k=kindOfPerson(a);if(who==='any')return true;if(who==='kid')return k==='kid';if(who==='elder')return k==='elder'||a.cls==='merchant';
 if(who==='adult')return k!=='kid';if(who==='artisan')return !a.kid&&(a.cls==='artisan'||a.cls==='merchant');return k===who}
// ---- what the standing buildings add up to: goods a dawn and town bonuses, each capped so a big town does not run away ----
const CAP={give:{bread:24,wheat:12,stone:14,timber:6},boost:{haul:30,build:20,fire:30,health:10,caravan:60,craft:20,trade:12}};
function totals(open,places){const t={give:{},boost:{}};for(const k in open){const D=places[k];if(!D||!open[k])continue;for(const part of['give','boost'])for(const n in D[part]||{})t[part][n]=Math.min(CAP[part][n],(t[part][n]||0)+D[part][n])}return t}
// ---- the slot for one person this hour. P={seed,id,staff:key|null,sick:bool,admitted:bool}, a = agent, slot = routines' slot, W={hour,day,torrent}, open = set of built keys
function slotFor(P,a,slot,W,open){const h=W.hour;
 if(P.sick)return P.admitted&&open.infirmary?{act:'inside',loc:'civ:infirmary',label:'ill, in bed at the Infirmary',why:'sick',tpl:slot.tpl}:{act:'inside',loc:'H',label:'ill at home',why:'sick',tpl:slot.tpl};
 if(P.home&&open[P.home]&&(slot.act==='sleep'||slot.loc==='H'&&slot.act!=='walk'))return{act:slot.act,loc:'civ:'+P.home,label:(slot.act==='sleep'?'asleep at ':'at home at ')+PLACES[P.home].name,why:'alms',tpl:slot.tpl};
 if(slot.act==='sleep'&&!(P.staff==='firewatch'))return null;
 if(P.staff&&open[P.staff]){const D=PLACES[P.staff];
  if(P.staff==='firewatch'){const night=h>=19||h<7;if(night===!!P.night)return{act:'duty',loc:'civ:firewatch',label:'keeping the fire watch',why:'job',tpl:slot.tpl};return null}
  if(D.staff&&inHours(D.staff,h)&&!W.torrent){
   if(D.walks&&(h&1))return{act:'duty',loc:'round',label:'taking letters round',why:'job',tpl:slot.tpl};
   return{act:D.in?'inside':'duty',loc:'civ:'+P.staff,label:'at work, '+D.staff[2].toLowerCase()+' at the '+D.name,why:'job',tpl:slot.tpl}}}
 if(W.torrent)return null;
 if(a.cls==='worker'&&slot.act==='work')return null;            // crews keep building
 // every visit that fits this hour, then one of them by seeded pick; the school keeps its priority. (Taking the first fit starved the later buildings of visitors.)
 const found=[];
 for(const key in PLACES){const D=PLACES[key],v=D.visit;if(!v||!open[key]||!v.h.includes(h)||!fits(v.who,a))continue;
  if(v.meal?!(slot.act==='meal'&&slot.loc!=='H'):v.pray?slot.act!=='pray':v.who!=='kid'&&(slot.act==='meal'||slot.act==='pray'))continue;
  if(v.every&&W.day%v.every)continue;
  if(key==='school'&&hsh(P.seed,P.id,977,Math.floor(W.day/7))<1/7)continue;   // the weekly rest day
  if(hsh(P.seed,P.id,code(key),W.day)>=v.p)continue;
  const r={act:v.pray?'pray':D.in?'inside':'browse',loc:'civ:'+key,label:v.say,why:'visit',fee:v.fee,key,tpl:slot.tpl};
  if(key==='school')return r;found.push(r)}
 return found.length?found[(hsh(P.seed,P.id,W.day*24+h,77)*found.length)|0]:null}
// what the standing workshops and trading houses do to the market for the player's crafts: a bigger daily cap, a better share of the price
const craftCfg=(base,sum)=>({sellCap:Math.round(base.sellCap*(1+(sum.craft||0)/100*2)),sellShare:Math.min(.95,base.sellShare+(sum.trade||0)/100*.5)});
return{PLACES,cfg,hsh,code,fits,wageOf,wages,tagsFor,slotFor,kindOfPerson,fromUse,totals,craftCfg}})();
if(typeof module!=='undefined')module.exports=CL;
// ---------- game side ----------
if(typeof OORT!=='undefined'&&typeof window!=='undefined'){(function(){
const S={wagedDay:-1,ready:false,open:{},spots:{},sum:{give:{},boost:{}},homes:new Map(),staff:new Map(),beds:new Set(),school:new Map(),paid:new Map(),said:{},day:-1,fig:null,stat:{visits:{},treated:0,children:0,takings:0,wages:0}};
const seed=()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126;
const idOf=a=>{if(a.rtid==null)window.__RT.stOf(a);return a.rtid};
const live=a=>a&&!a.dead&&!a.rt&&!a.captain&&!a.qh&&a.cls!=='queen'&&a.cls!=='guide'&&a.cls!=='seer';
const once=(k,msg)=>{if(!S.said[k]){S.said[k]=1;log(msg)}};
const front=l=>({x:l.x+Math.sin(l.rot)*((l.rad||4)+1.2),z:l.z+Math.cos(l.rot)*((l.rad||4)+1.2)});
// which buildings stand, and where people stand or step in
function refresh(){const open={},spots={};
 const add=(k,p)=>{open[k]=true;(spots[k]||(spots[k]=[])).push(p)};
 const C=typeof CIVICS!=='undefined'?CIVICS:null;
 if(C)for(const k of C.KINDS){const p=C.S.built[k.id];if(!p||!p.open||!CL.PLACES[k.id])continue;const sr=Math.sin(p.rot),cr=Math.cos(p.rot),d=k.hd+1;add(k.id,{x:p.x+sr*d,z:p.z+cr*d})}
 for(const l of lots){if(!l.done)continue;const n=l.name||'';if(l.kind==='church')add('church',front(l));else if(l.kind==='dome')add('dome',front(l));
  else if(/ Workshop$/.test(n))add('workshop',front(l));else if(/ Scriptorium$/.test(n))add('scriptorium',front(l))}
 for(const f of window.__ENLOTS||[])for(const l of f())if(l.biz==='shrine'&&!open.church)add('church',{x:l.door?l.door.x:l.x,z:l.door?l.door.z:l.z});
 S.open=open;S.spots=spots}
function placeFor(key,a){const l=S.spots[key];if(!l||!l.length)return null;const id=idOf(a),p=l[(CL.hsh(seed(),id,CL.code(key),3)*l.length)|0];
 return{x:p.x+(CL.hsh(seed(),id,61)-.5)*1.6,z:p.z+(CL.hsh(seed(),id,62)-.5)*1.2}}
function roundFor(a){const h=lots.filter(l=>l.done&&l.kind==='hall');if(!h.length)return placeFor('posthouse',a);const R=window.__RT.stOf(a);return front(h[(CL.hsh(seed(),idOf(a),R.key|0,9)*h.length)|0])}
// ---- staffing: a keeper for each building that needs one (two for the fire watch: day and night) ----
// Ordinary townsfolk first, then builders with no trade, keeping a few of the workers for the building sites. A town has far
// more buildings than spare hands, so a keeper looks after up to three and works at a different one each day.
function hire(){const by=new Map();for(const a of agents)if(live(a))by.set(idOf(a),a);
 for(const[id,j]of S.staff){const a=by.get(id);j.keys=(j.keys||[j.key]).filter(k=>S.open[k]&&CL.PLACES[k]&&CL.PLACES[k].staff);
  if(!a||a.kid||a.job||a.btw||!j.keys.length){if(a&&a.clJob){a.title=a.clTitle;a.clJob=0}S.staff.delete(id)}}
 const free=[...by.values()].filter(a=>!a.kid&&!a.job&&!a.btw&&!a.shop&&!a.gard&&!a.fc&&!S.staff.has(a.rtid)).sort((a,b)=>a.rtid-b.rtid);
 const civ=free.filter(a=>['common','artisan','merchant','scholar'].includes(a.cls)),crew=free.filter(a=>a.cls==='worker');
 let workers=0;for(const a of by.values())if(a.cls==='worker'&&!S.staff.has(a.rtid))workers++;
 let room=Math.max(0,Math.round(by.size*CL.cfg.staffShare)-S.staff.size);const pool=civ.concat(crew.slice(0,Math.max(0,workers-CL.cfg.keepBuilders))).slice(0,room);
 const have={};for(const j of S.staff.values())for(const k of j.keys)have[k]=(have[k]||0)+1;
 // every building gets its first keeper before any gets a second
 for(const round of[1,2,3])for(const key in CL.PLACES){const D=CL.PLACES[key];if(!D.staff||!S.open[key])continue;const need=Math.min(round,key==='firewatch'?2:D.need||1);
  for(let n=have[key]||0;n<need;n++){let a=pool.shift();
   if(a){S.staff.set(a.rtid,{key,keys:[key],night:key==='firewatch'&&n===1});once('staff.'+key,(a.name||'A neighbour')+' takes up work at the '+D.name+'.')}
   else{if(round>1)break;let best=null;for(const j of S.staff.values())if(!j.night&&j.key!=='firewatch'&&j.keys.length<CL.cfg.perKeeper&&(!best||j.keys.length<best.keys.length))best=j;if(!best)break;best.keys.push(key)}
   have[key]=(have[key]||0)+1}}
 const day=OORT.clock.day|0;
 for(const[id,j]of S.staff){j.key=j.keys[day%j.keys.length];const a=by.get(id);if(!a)continue;if(!a.clJob){a.clTitle=a.title;a.clJob=1}
  if(!a.own)a.title=CL.PLACES[j.key].staff[2]}}   // named people keep the title their story gave them
// which buildings have somebody looking after them
const tended=()=>{const w={};for(const j of S.staff.values())for(const k of j.keys||[j.key])w[k]=true;return w};
// ---- beds: townsfolk who sleep somewhere other than a house; elders take the Almshouse first ----
function house(){S.homes.clear();const who=agents.filter(a=>live(a)&&!a.kid).sort((a,b)=>(b.old?1:0)-(a.old?1:0)||CL.hsh(seed(),idOf(a),71)-CL.hsh(seed(),idOf(b),71));let i=0;
 for(const key in CL.PLACES){const n=CL.PLACES[key].beds;if(!n||!S.open[key])continue;for(let k=0;k<n&&i<who.length*.5;k++)S.homes.set(idOf(who[i++]),key)}}
// ---- goods: what the worked buildings bring to the stores each dawn ----
function produce(){const t=CL.totals(tended(),CL.PLACES).give;
 if(typeof ST!=='undefined'){if(t.bread)ST.bread+=t.bread;if(t.wheat)ST.wheat+=t.wheat;if(t.stone)ST.ashlar+=t.stone;if(t.timber)ST.beam+=t.timber}}
// ---- illness (modules/illness.js): who is abed, and who has a bed at the Infirmary ----
const fever=a=>typeof SICK!=='undefined'?SICK.S.p[a.sid||a.name||('r'+agents.indexOf(a))]:null;
function treat(){S.beds.clear();if(!S.open.infirmary)return;
 for(const a of agents){if(S.beds.size>=CL.cfg.beds)break;if(!live(a))continue;const r=fever(a);if(!r)continue;S.beds.add(idOf(a));
  if(!r.tr){r.tr=1;r.s=1;S.stat.treated++;once('bed',(a.name||'A neighbour')+' is put to bed at the Infirmary.')}}}
// ---- children: a family with a young one settles once there is a school, one a dawn ----
function child(){const pop=agents.length;if(!S.open.school||hungry||pop<CL.cfg.kidMinPop)return;
 if(agents.filter(a=>a.kid).length>=Math.min(CL.cfg.maxKids,Math.round(pop*CL.cfg.kidShare)))return;
 const h=lots.filter(l=>l.done&&l.kind==='hall');if(!h.length)return;const p=front(h[(CL.hsh(seed(),OORT.clock.day|0,pop,81)*h.length)|0]);
 const a=addAgent(person('common'),p.x,p.z,{sp:1.9});if(!a.kid){a.kid=1;a.g.scale.multiplyScalar(.7)}a.old=0;S.stat.children++;
 log((a.name||'A child')+' has come to live in town, and starts at the Schoolhouse.')}
function dawn(){refresh();hire();house();S.paid.clear();child();treat();produce();
 // a school day counts towards a child's letters
 if(S.open.school)for(const a of agents){if(!a.kid||!live(a)||fever(a))continue;const id=idOf(a),n=S.school.get(id)|0;if(n<CL.cfg.lessons){S.school.set(id,n+1);if(n+1===CL.cfg.lessons&&a.name)log(a.name+' can read and write now.')}}
 effects()}
// ---- what the buildings change about the town ----
const base={};
function effects(){const o=S.open,worked=tended();
 const sum=CL.totals(o,CL.PLACES).boost;S.sum={give:CL.totals(worked,CL.PLACES).give,boost:sum};const pct=k=>(sum[k]||0)/100;
 if(typeof CP!=='undefined'){if(!base.haul)base.haul=Object.assign({},CP.haul);const m=1+pct('haul')+(o.warehouse?.25:0);CP.haul.ashlar=Math.round(base.haul.ashlar*m);CP.haul.beam=Math.round(base.haul.beam*m)+(o.cooperage?1:0)}
 if(typeof DIS!=='undefined'){const c=DIS.cfg;if(!base.dis)base.dis={bucket:c.bucket,volunteer:c.volunteer,outP:c.outP};c.bucket=base.dis.bucket+(o.cooperage?.1:0)+pct('fire')*.3;c.volunteer=base.dis.volunteer+(o.firewatch?.08:0)+pct('fire')*.3;c.outP=Math.min(.9,base.dis.outP+(o.firewatch?.15:0)+pct('fire')*.4)}
 if(typeof CAR!=='undefined'){if(base.purse==null)base.purse=CAR.cfg.purseBase;CAR.cfg.purseBase=Math.round(base.purse*(1+pct('caravan')+(o.maphouse?.35:0)))}
 if(window.__CRAFT&&window.__CRAFT.cfg){const c=window.__CRAFT.cfg;if(!base.cr)base.cr={sellCap:c.sellCap,sellShare:c.sellShare};Object.assign(c,CL.craftCfg(base.cr,sum))}   // craft and trade bonuses reach the market
 if(typeof SICK!=='undefined'){const c=SICK.cfg;if(!base.sick)base.sick={baseRisk:c.baseRisk,crowdRisk:c.crowdRisk,spreadRisk:c.spreadRisk};for(const k in base.sick)c[k]=base.sick[k]*(o.washhouse?CL.cfg.washMul:1)*(1-pct('health')*4)}}
// ---- keeper wages: once a day after the Crown's own payday, from the Crown Chest ----
function payKeepers(){if(typeof EC==='undefined'||!EC||typeof pay!=='function'||EC.paid!==day||S.wagedDay===day)return;S.wagedDay=day;
 const by=new Map();for(const a of agents)if(live(a))by.set(idOf(a),a);
 const list=[];for(const[id,j]of S.staff)if(by.has(id)&&S.open[j.key])list.push([id,j.key]);
 const pr=typeof ecPayroll==='function'?ecPayroll()*DR:0;let n=0,sum=0;
 for(const[id,w]of CL.wages(list,EC.chest.v/DR,pr/DR)){const a=by.get(id),got=pay(EC.chest,a,w*DR,'Keeper wage')||0;if(got>0){n++;sum+=got}}
 S.stat.wages+=sum;if(n)once('wages','The Crown pays the keepers of its buildings at payday.')}
// ---- the routine hook ----
function hook(a,R,slot,W){if(!live(a))return null;const id=idOf(a),j=S.staff.get(id);
 const r=CL.slotFor({seed:seed(),id,staff:j&&j.key,night:j&&j.night,sick:!!fever(a),admitted:S.beds.has(id),home:S.homes.get(id)},a,slot,W,S.open);
 if(r&&r.key){const k=id+'|'+r.key;if(!S.paid.has(k)){S.paid.set(k,1);S.stat.visits[r.key]=(S.stat.visits[r.key]|0)+1;
   if(r.fee&&typeof pay==='function'&&typeof EC!=='undefined'&&EC&&(a.coin||0)>=r.fee*DR)S.stat.takings+=pay(a,EC.chest,r.fee*DR,CL.PLACES[r.key].name)||0;
   once('visit.'+r.key,(a.name||'A neighbour')+' is '+r.label+'.')}}
 return r}
function install(){const RT=window.__RT;if(!RT)return false;const prev=RT.cfg.slotHook;
 if(typeof TOWN!=='undefined')for(const id in TOWN.USES)CL.PLACES[id]=CL.fromUse(TOWN.USES[id]);
 RT.cfg.slotHook=(a,R,slot,W)=>{const b=prev?prev(a,R,slot,W):null;let r=null;try{r=hook(a,R,b||slot,W)}catch(e){console.warn('[civiclife]',e)}return r||b};
 for(const k in CL.PLACES)RT.cfg.places['civ:'+k]=a=>placeFor(k,a);
 RT.cfg.places.round=a=>roundFor(a);
 refresh();hire();house();treat();effects();S.ready=true;return true}
// ---- people inside: stand-ins for whoever is in the building the player walks into ----
const figs=()=>{const EN=window.__EN,key=EN&&EN.inside()?String(EN.key):null,id=key&&key.startsWith('civ-')?key.slice(4):null;
 const want=id?id+'|'+Math.floor(OORT.clock.T*24):null;if(want===(S.fig&&S.fig.want||null))return;
 if(S.fig){scene.remove(S.fig.g);S.fig=null}if(!want)return;
 const g=new THREE.Group,W=[],b=EN.sh&&EN.sh.bounds;if(!b)return;
 for(let z=b.z0+1;z<b.z1-1.6;z+=.85)for(let x=b.x0+.5;x<b.x1-.4;x+=.8)if(EN.walkable(x,z))W.push({x,z});
 W.sort((p,q)=>CL.hsh(3,Math.round(p.x*10),Math.round(p.z*10))-CL.hsh(3,Math.round(q.x*10),Math.round(q.z*10)));
 let n=0;for(const a of agents){if(n>=8||n>=W.length)break;if(!a.g)continue;const R=window.__RT.stOf(a);if(!R.slot||R.L!=='civ:'+id||R.go)continue;
  let k;try{k=a.g.clone(true)}catch(e){continue}k.visible=true;k.position.set(W[n].x,EN.sh.floor,W[n].z);k.rotation.set(0,Math.PI,0);k.traverse(o=>{o.frustumCulled=false});g.add(k);n++}
 scene.add(g);S.fig={g,want,n}};
OORT.on('dawn','civiclife',()=>{try{if(S.ready)dawn()}catch(e){console.warn('[civiclife] dawn',e)}},{order:96});   // after illness (61)
let tick=0;
OORT.on('frame','civiclife',()=>{try{if(!S.ready){install();return}payKeepers();if((tick=(tick+1)%90)===0){refresh();hire();house();treat();effects()}figs()}catch(e){}},{order:91});
// crews build a little faster once lime mortar is burnt in town
const cpm=window.__CPM;window.__CPM=L=>(cpm?cpm(L):1)*(S.open.limekiln?1.1:1)*(1+(S.sum.boost.build||0)/100);
OORT.save.register('civiclife',{version:1,order:96,save:()=>({school:[...S.school],staff:[...S.staff],said:S.said,wagedDay:S.wagedDay}),
 load:d=>{d=d||{};S.school=new Map(d.school||[]);S.staff=new Map(d.staff||[]);S.said=d.said||{};S.wagedDay=d.wagedDay==null?-1:d.wagedDay}});
// barks.js asks for these tags: where this person is (at:school) and whether they keep it (keeper:school)
function tags(a){if(!S.ready)return null;const R=window.__RT&&window.__RT.stOf(a);if(!R||!R.slot)return null;const j=S.staff.get(idOf(a));return CL.tagsFor(R.L,j&&j.key)}
window.__CL={S,CL,dawn,refresh,hire,install,tags,payKeepers};   // QA only
})()}
