// ---------- Fiscal rules: a small Crown overdraft (building pauses, never game over), wages by job AND skill, price events ----------
// Inline AFTER src/econ.js and after the crafting module (CRAFT, optional). See fiscal.ADOPT.md for the six small reps in econ.js. Also runs headless under node (module.exports).
// Forest, 27 Nov 2026: a small overdraft after which building pauses; town wages that vary by job and skill; events (famine, windfalls) that temporarily
// move prices through CRAFT.event(item,mult,days). Coin is conserved: this module moves coin only with econ.js pay() (Hearth to Chest loans) and mints nothing.
// Every number is a tuning guess (TG). No rule looks at a day number: events come from a seeded stream (WORLD_SEED + a counter) and from the town's state.
const FISCAL=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={
 odBase:200,odPerHead:2,      // overdraft limit in dr: 200 + 2 per person (12 people: 224, 300 people: 800). The Chest may go below zero by this much.
 rescueAfter:5,rescueCool:10, // paused this many dawns: the Hearth and Tower Funds lend the Chest back to zero (once per rescueCool dawns). No game over.
 rescueShare:.6,              // a Fund lends at most this share of what it holds
 tiers:[{n:'Apprentice',m:.85,d:0},{n:'Journeyman',m:1,d:60},{n:'Skilled',m:1.12,d:240},{n:'Master',m:1.25,d:600}], // raw pay multiplier and paid days to reach it
 apt:[.75,1.25],              // each person's seeded aptitude scales those paid-day thresholds
 prior:500,                   // people arrive with 0..prior paid days of experience (seeded by id), so a new game is not all apprentices
 clampMul:[.8,1.3],           // after normalising inside a job
 evChance:.07,evCool:6,evMax:1,// chance of an event stirring on a dawn, quiet days after one ends, events at once
 signDays:[1,3]               // a vague warning sign this many dawns before an event starts
};
const ENV={seed:null,day:null,agents:null,chest:null,lend:null,funds:null,pop:null,cover:null,log:null,emit:null,cause:null,craft:null};
const S={od:'ok',since:-1,pausedDays:0,rescues:0,rescueCool:0,lent:0,ev:[],pending:[],evN:0,quiet:0,done:0,skill:{},mean:{},stamp:-1,log:[]};
const DRN=()=>typeof G.DR==='number'?G.DR:10;
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof G.log==='function')G.log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const cause=c=>{try{if(ENV.cause)ENV.cause(c);else if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(c.text,{sys:'fiscal',kind:c.kind})}catch(e){}return c};
const day=()=>ENV.day?ENV.day():(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.day!=null?OORT.clock.day:(typeof G.day==='number'?G.day:0));
const seed=()=>(ENV.seed?ENV.seed():(typeof G.WORLD_SEED!=='undefined'?G.WORLD_SEED:20261126))|0;
function hash(name){let h=(2166136261^seed())>>>0;for(let i=0;i<name.length;i++){h^=name.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h}
function rng(name){let h=hash(name);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const agentsList=()=>ENV.agents?ENV.agents():(typeof G.agents!=='undefined'?G.agents:[]);
const pop=()=>ENV.pop?ENV.pop():agentsList().length;
const chestTd=()=>ENV.chest?ENV.chest():(typeof G.EC!=='undefined'&&G.EC&&G.EC.chest?G.EC.chest.v:0);

// ================= overdraft =================
const limit=()=>Math.round(cfg.odBase+cfg.odPerHead*pop());           // dr
const chestDr=()=>chestTd()/DRN();
function lend(td,why){td=Math.round(td);if(td<=0)return 0;
 if(ENV.lend)return ENV.lend(td,why)|0;
 const E=G.EC;if(!E||typeof G.pay!=='function')return 0;let got=0;
 for(const F of [E.hearth,E.tower]){if(got>=td)break;const take=Math.min(td-got,Math.floor(Math.max(0,F.v)*cfg.rescueShare));if(take>0)got+=G.pay(F,E.chest,take,why||'Fund lent to the Chest')}
 return got}
function evalOd(){const c=chestDr(),L=limit(),was=S.od;
 if(S.od==='paused'){if(c>=0){S.od='ok';S.pausedDays=0}else S.pausedDays++}
 else if(c<=-L){S.od='paused';S.since=day();S.pausedDays=0}
 else S.od=c<0?'red':'ok';
 if(S.od==='ok'&&was!=='ok')note('The Crown Chest is clear of the red. Building goes on.',{kind:'od.clear'});
 if(S.od==='red'&&was==='ok')note('The Chest is in the red. The Steward asks the town to go lightly.',{kind:'od.red'});
 if(S.od==='paused'&&was!=='paused')note('The Chest has run past its overdraft. The builders stand easy until the Crown is paid up.',{kind:'od.pause'});
 if(S.rescueCool>0)S.rescueCool--;
 if(S.od==='paused'&&S.pausedDays>=cfg.rescueAfter&&S.rescueCool<=0){const got=lend(-chestTd(),'Hearth and Tower Funds lent to the Chest');
  if(got>0){S.rescues++;S.lent+=got;S.rescueCool=cfg.rescueCool;note(`The Hearth and Tower Funds lend the Chest ${Math.round(got/DRN())} dr. It is paid back out of the works budget.`,{kind:'od.rescue'})}}
 return S.od}
const paused=()=>S.od==='paused';
const workMul=()=>paused()?0:1;
const canStart=()=>!paused();
const slowedText=()=>paused()?' · Building paused: the Crown Chest is past its overdraft':S.od==='red'?' · The Crown Chest is in the red':'';

// ================= wages by job and skill =================
const person=a=>a.id!=null?String(a.id):a.name!=null?String(a.name):String(agentsList().indexOf(a));
function rec(a){const k=person(a);let r=S.skill[k];if(!r){const h=hash('fiscal.skill.'+k);r={d:Math.floor((h%1000)/1000*cfg.prior),ap:cfg.apt[0]+((h>>>10)%1000)/1000*(cfg.apt[1]-cfg.apt[0]),j:null};S.skill[k]=r}return r}
function tierOf(r){let t=0;for(let i=0;i<cfg.tiers.length;i++)if(r.d>=cfg.tiers[i].d*r.ap)t=i;return t}
const tierName=a=>cfg.tiers[tierOf(rec(a))].n;
// Called once at the start of a payday with everyone who will be paid. Adds a paid day to each, then normalises the raw multipliers inside each job so
// the job's total payroll stays what the tuned bands say: skill moves pay between people of one trade, it does not inflate the wage bill.
function prepare(list,jobOf){const d=day(),sum={},n={};
 for(const a of list){const r=rec(a),j=jobOf?jobOf(a):(a.job||a.cls);if(r.j!==j){r.j=j;r.d=Math.floor(r.d*.5)}   // changing trade keeps half the experience
  if(r.last!==d){r.d++;r.last=d}const m=cfg.tiers[tierOf(r)].m;a._fm=m;a._fj=j;sum[j]=(sum[j]||0)+m;n[j]=(n[j]||0)+1}
 S.stamp=d;S.mean={};for(const j in sum)S.mean[j]=sum[j]/n[j];return S.mean}
function wageMul(a,j){const m=a._fm!=null?a._fm:cfg.tiers[tierOf(rec(a))].m,mean=S.mean[j||a._fj]||1;return Math.max(cfg.clampMul[0],Math.min(cfg.clampMul[1],m/mean))}

// ================= price events =================
// items use plain names; CRAFT.event(item,mult,days) gets them as written (the crafting module maps names to its ids), core prices use priceMul(k)
const KINDS={
 famine:{lab:'A lean spell',w:(c)=>Math.max(0,Math.min(1,(3-c.cover)/3))*1.2+.05,days:[8,14],
  items:[['loaf',1.5],['flour',1.4],['wheat',1.6]],sign:'The millers talk of thin sacks and a late carter.',start:'Bread is dear. The granary is being counted twice a day.',end:'The lean spell breaks. Carts of grain are on the road.'},
 harvest:{lab:'A fat harvest',w:(c)=>Math.max(.1,Math.min(1,(c.cover-1.5)/3)),days:[8,14],
  items:[['loaf',.8],['flour',.8],['wheat',.7]],sign:'The farmers are in a good mood. Nobody will say why.',start:'The barns are full. Grain is cheap this week.',end:'The glut is sold through. Grain finds its price again.'},
 timber:{lab:'A timber glut',w:()=>.6,days:[6,10],items:[['plank',.75],['beam',.8],['log',.8]],sign:'A raft of logs was seen coming down the river.',start:'Rafts of timber have come in. Planks are cheap.',end:'The last of the raft is sawn. Timber is back to its price.'},
 fish:{lab:'A run of fish',w:()=>.5,days:[4,8],items:[['fish',.6]],sign:'The gulls are loud over the cove.',start:'A great run of fish. The quay stinks of luck.',end:'The run thins. The nets come in light.'},
 buyers:{lab:'Lowland stone buyers',w:()=>.4,days:[6,12],items:[['brick',1.25],['stone',1.2]],sign:'A stranger in a good coat asked the masons about prices.',start:'Lowland buyers are paying well for dressed stone.',end:'The buyers have gone home. Stone is back to its price.'},
 cold:{lab:'A cold snap',w:()=>.5,days:[5,9],items:[['wool',1.3],['oil',1.3],['firewood',1.4]],sign:'The old women are bringing their washing in early.',start:'A hard cold. Wool, oil and firewood go dear.',end:'The cold lets go. Hearths burn lower.'}
};
const KEYS=Object.keys(KINDS);
const CANON={bread:'loaf',grain:'wheat',stone:'brick',ashlar:'brick',timber:'log',cypress_plank:'plank',lamp:'oil'};
function stateNow(){let cover=3;try{if(ENV.cover)cover=ENV.cover();else if(G.ST&&typeof G.ST.bread==='number')cover=G.ST.bread/Math.max(1,pop()*2)}catch(e){}return{cover,pop:pop()}}
function priceMul(name){const n=String(name||'').toLowerCase(),cn=CANON[n]||n;let m=1;
 for(const e of S.ev){if(e.left<=0)continue;for(const it of e.items){const k=it[0],hit=cn===k||cn.indexOf(k)>=0||n.indexOf(k)>=0;if(hit)m*=it[1]}}
 return m}
function craftEvent(item,mult,days){try{if(ENV.craft)return ENV.craft(item,mult,days);if(typeof G.CRAFT!=='undefined'&&G.CRAFT&&typeof G.CRAFT.event==='function')return G.CRAFT.event(item,mult,days)}catch(e){}}
function note(text,c){S.log.push('Day '+day()+': '+text);if(S.log.length>14)S.log.shift();say(text);cause({kind:(c&&c.kind)||'fiscal',text,mag:(c&&c.mag)||0})}
function pick(r,st){const w=KEYS.map(k=>KINDS[k].w(st)),t=w.reduce((a,b)=>a+b,0);let x=r()*t;for(let i=0;i<KEYS.length;i++){x-=w[i];if(x<=0)return KEYS[i]}return KEYS[KEYS.length-1]}
function startEvent(kind,days){const K=KINDS[kind];if(!K)return null;const e={kind,left:days,days,items:K.items.map(i=>i.slice()),at:day()};S.ev.push(e);
 for(const it of e.items)craftEvent(it[0],it[1],days);
 note(K.start,{kind:'ev.'+kind,mag:1});emit('fiscal.event',{kind,days,items:e.items});return e}
// a seeded dawn roll: the stream is (WORLD_SEED, counter), never the date. A sign comes first, then the event follows a few dawns later.
function dawnEvents(){
 for(const e of S.ev)e.left--;
 const ended=S.ev.filter(e=>e.left<=0);S.ev=S.ev.filter(e=>e.left>0);
 for(const e of ended){note(KINDS[e.kind].end,{kind:'ev.end.'+e.kind});emit('fiscal.eventEnd',{kind:e.kind});S.quiet=cfg.evCool}
 for(const p of S.pending)p.in--;
 const due=S.pending.filter(p=>p.in<=0);S.pending=S.pending.filter(p=>p.in>0);
 for(const p of due)if(S.ev.length<cfg.evMax)startEvent(p.kind,p.days);
 if(S.quiet>0){S.quiet--;return}
 if(S.ev.length+S.pending.length>=cfg.evMax)return;
 const r=rng('fiscal.ev.'+(S.evN++));if(r()>=cfg.evChance)return;
 const kind=pick(r,stateNow()),K=KINDS[kind],days=K.days[0]+Math.floor(r()*(K.days[1]-K.days[0]+1)),lead=cfg.signDays[0]+Math.floor(r()*(cfg.signDays[1]-cfg.signDays[0]+1));
 S.pending.push({kind,days,in:lead});note(K.sign,{kind:'ev.sign.'+kind})}

function dawn(){evalOd();dawnEvents()}
function ledgerLine(){const b=[];
 if(S.od==='red')b.push('The Chest is in the red by '+Math.round(-chestDr())+' dr (limit '+limit()+').');if(S.od==='paused')b.push('Building is paused: the Chest owes '+Math.round(-chestDr())+' dr, past its limit of '+limit()+'.');
 for(const e of S.ev)b.push(KINDS[e.kind].lab+', '+e.left+' more day'+(e.left===1?'':'s')+'.');return b.join(' ')}
function save(){return{od:S.od,since:S.since,pausedDays:S.pausedDays,rescues:S.rescues,rescueCool:S.rescueCool,lent:S.lent,ev:S.ev.map(e=>({kind:e.kind,left:e.left,days:e.days,at:e.at})),pending:S.pending.map(p=>({kind:p.kind,days:p.days,in:p.in})),evN:S.evN,quiet:S.quiet,skill:S.skill,log:S.log.slice(-14)}}
function load(d){if(!d)return;S.od=['ok','red','paused'].includes(d.od)?d.od:'ok';S.since=d.since|0;S.pausedDays=d.pausedDays|0;S.rescues=d.rescues|0;S.rescueCool=d.rescueCool|0;S.lent=d.lent|0;
 S.ev=(d.ev||[]).filter(e=>KINDS[e.kind]).map(e=>({kind:e.kind,left:e.left|0,days:e.days|0,at:e.at|0,items:KINDS[e.kind].items.map(i=>i.slice())}));
 S.pending=(d.pending||[]).filter(p=>KINDS[p.kind]).map(p=>({kind:p.kind,days:p.days|0,in:p.in|0}));S.evN=d.evN|0;S.quiet=d.quiet|0;S.skill=d.skill&&typeof d.skill==='object'?d.skill:{};S.log=Array.isArray(d.log)?d.log.slice(-14):[];
 for(const e of S.ev)for(const it of e.items)craftEvent(it[0],it[1],Math.max(1,e.left))}   // the crafting market forgets across a reload, so re-announce what is still running
function reset(){Object.assign(S,{od:'ok',since:-1,pausedDays:0,rescues:0,rescueCool:0,lent:0,ev:[],pending:[],evN:0,quiet:0,done:0,skill:{},mean:{},stamp:-1,log:[]})}
const API={cfg,ENV,S,KINDS,limit,evalOd,paused,workMul,canStart,slowedText,prepare,wageMul,tierName,tierOf,rec,priceMul,startEvent,dawn,dawnEvents,ledgerLine,save,load,reset};
try{if(typeof OORT!=='undefined'&&OORT.on&&OORT.save){
 OORT.on('dawn','fiscal',dawn,{order:52});
 OORT.save.register('fiscal',{version:1,order:52,save,load:d=>{load(d)}})}}catch(e){if(typeof console!=='undefined')console.error('fiscal: wiring skipped',e)}
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=FISCAL;
