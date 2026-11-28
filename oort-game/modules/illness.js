// ---------- Illness and healers (modules/illness.js): fever spreads where people are packed close; herbs and a healer treat it ----------
// Forest, 27 Nov 2026: sickness is one of the setbacks chains. It spreads in crowded places (the cove overflow), herbs (from the terrace gardens) and a
// healer or apothecary shop treat it, and an untreated fever can turn serious and kill an elder. Every death goes through SETB.die(a,'illness'), so the
// setbacks rules hold: no deaths in the grace dawns after a load, the bug guard freezes deaths, and each death gets a memorial.
// Randomness: H(WORLD_SEED, stable key, dawn counter), no unseeded random calls and no day-number triggers. Inline AFTER setbacks.js and gardeners.js (see illness.ADOPT.md).
// Runs headless under node too. Every number is a tuning guess.
const SICK=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={on:1,
 baseRisk:.003,crowdRisk:.025,spreadRisk:.06,   // catching: a little anywhere, much more in a packed cove, more again when many are already sick (TG)
 restDays:3,lingerDays:2,serDays:4,serDeath:.12,  // a treated fever clears in restDays; untreated lingers, turns serious after serDays (TG)
 ageDeath:60,deathGap:4,deathCap:1,               // only elders (60+) can die of a serious fever; at most one every 4 dawns, one per outbreak by default (TG)
 fee:2,outbreakAt:3,workPer:.5,workCap:.2};      // fee in dr to a healer; outbreak note at 3 sick; work slows at most 20 percent
const fresh=()=>({dawns:0,p:{},cases:0,serious:0,rec:0,deaths:0,totalDeaths:0,lastDeath:-99,out:0,causes:[]});   // deaths resets per outbreak; totalDeaths never does
let S=fresh();
const ENV={};   // hooks: seed,people,key,crowd,herbs,takeHerb,healer,charge,ageOf,die,cause,log,emit
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const seed=()=>ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126);
function H(...p){let h=(2166136261^(seed()|0))>>>0;const s=p.join('|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296}
const clamp01=x=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
const people=()=>ENV.people?ENV.people():(typeof agents!=='undefined'?agents:[]);
const keyOf=a=>ENV.key?ENV.key(a):(a.sid||a.name||('r'+people().indexOf(a)));
const crowd=a=>clamp01(ENV.crowd?ENV.crowd(a):(a.shanty?.8:.15));   // the cove overflow is the packed place
const ageOf=a=>{if(ENV.ageOf)return ENV.ageOf(a);try{if(G.SETB&&G.SETB.ageOf)return G.SETB.ageOf(a)}catch(e){}return a.age||0};
const isElder=a=>ageOf(a)>=cfg.ageDeath;
const gd=()=>G.__gard||(typeof GARD!=='undefined'?GARD:null);
// ---- herbs and the healer: herbs come from the terrace gardens; a healer is a shop named like one (or a hook) ----
const herbStock=()=>ENV.herbs?ENV.herbs()|0:(gd()&&gd().stock?gd().stock.herbs|0:0);
function takeHerb(n){if(n<=0)return 0;if(ENV.takeHerb)return ENV.takeHerb(n)|0;const g=gd();return g&&g.take?(g.take('herbs',n)|0):0}
function healerPurse(){if(ENV.healer)return ENV.healer();try{if(typeof DLG==='undefined'||typeof EC==='undefined')return null;const s=(DLG.shops||[]).find(x=>/heal|apothec|physic/i.test(x.name||''));return s&&EC.shops[s.id]||null}catch(e){return null}}
// a fee moves coin only through the hook; without one the healer treats for nothing and no coin is made or lost
function charge(a,dr){if(ENV.charge)return ENV.charge(a,dr)|0;return 0}
// ---- cause log, the same shape as setbacks ----
function cause(kind,text,mag,ref){const c={sys:'illness',kind,text,mag:mag||1,ref:ref||null,n:S.dawns};S.causes.push(c);if(S.causes.length>30)S.causes.shift();
 try{if(ENV.cause)ENV.cause(c);else if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(c)}catch(e){}emit('illness.cause',c);say(text);return c}
// ---- deaths: only through SETB.die (or the ENV.die hook); a refused death leaves the person sick ----
function die(a,k){let m=null;try{if(ENV.die)m=ENV.die(a,'illness');else if(G.SETB&&G.SETB.die)m=G.SETB.die(a,'illness')}catch(e){m=null}
 if(m){S.deaths++;S.totalDeaths++;S.lastDeath=S.dawns;delete S.p[k];emit('illness.death',{key:k})}return!!m}
// ---- the dawn ----
function dawn(){if(!cfg.on)return;S.dawns++;const A=people().filter(a=>a&&!a.dead);if(!A.length)return;
 const keys=A.map(keyOf),live=new Set(keys);
 for(const k of Object.keys(S.p))if(!live.has(k))delete S.p[k];          // people who left or died elsewhere are no longer sick
 let sickN=0;for(const k of keys)if(S.p[k])sickN++;
 const share=sickN/A.length,pur=healerPurse(),healer=!!pur;let newly=0;
 for(let i=0;i<A.length;i++){const a=A[i],k=keys[i];let r=S.p[k];
  if(!r){const risk=cfg.baseRisk+cfg.crowdRisk*crowd(a)+cfg.spreadRisk*share*crowd(a);
   if(H('catch',k,S.dawns)<risk){r=S.p[k]={s:1,d:0,tr:0};S.cases++;newly++;}else continue}
  r.d++;
  if(!r.tr&&healer&&takeHerb(1)>0){r.tr=1;charge(a,cfg.fee)}       // a healer treats with one herb
  if(r.s===1&&!r.tr&&r.d>=cfg.serDays){r.s=2;S.serious++}
  const need=cfg.restDays+(r.tr?0:cfg.lingerDays)+(r.s===2?1:0);
  if(r.d>=need){delete S.p[k];S.rec++;continue}
  if(r.s===2&&isElder(a)&&S.dawns-S.lastDeath>=cfg.deathGap&&S.deaths<cfg.deathCap&&H('illdie',k,S.dawns)<cfg.serDeath)die(a,k)}
 // outbreak notes: one when it starts, one when the last of it has passed
 sickN=0;for(const k of Object.keys(S.p))sickN++;
 if(newly&&sickN>=cfg.outbreakAt&&!S.out){S.out=1;cause('illness',healer?'A fever is going round the cove, where people sleep close. The healer has herbs for it.':'A fever is going round the cove, where people sleep close. There is no healer in town.',2)}
 if(!sickN&&S.out){S.out=0;S.deaths=0;cause('illness.over','The fever has passed.',1)}
}
// ---- what the rest of the game reads ----
// workMul is for setbacks.mods (multiply it onto builders' and workers' progress)
function mods(){const n=Object.keys(S.p).length,share=n/Math.max(1,people().length),cut=Math.min(cfg.workCap,share*cfg.workPer);return{workMul:+(1-cut).toFixed(3),sick:n,serious:Object.values(S.p).filter(r=>r.s===2).length}}
function view(){const m=mods();return{sick:m.sick,serious:m.serious,cases:S.cases,recovered:S.rec,deaths:S.deaths,outbreak:!!S.out,herbs:herbStock(),healer:!!healerPurse(),workMul:m.workMul}}
function ledgerLine(){const v=view();if(!v.sick)return'';return`Sickness: ${v.sick} abed${v.serious?`, ${v.serious} serious`:''}; ${v.healer?'a healer is in town':'no healer in town'}; ${v.herbs} herbs in store.`}
// a line a townsperson may say while sick; the dialogue thread calls it
function remark(a){const r=S.p[keyOf(a)];if(!r)return null;const pool=r.s===2?['The fever has got into my chest. I cannot lift a bucket.','I am burning and cold at once. Someone fetch the herbwife.']:['I have a fever. Keep your distance, friend.','I am off my feed and my legs are heavy.'];return pool[Math.floor(H('sick.line',keyOf(a),S.dawns)*pool.length)]}
// ---- save, load, migrate ----
const VER=1;
function save(){return{v:VER,dawns:S.dawns,p:S.p,cases:S.cases,serious:S.serious,rec:S.rec,deaths:S.deaths,totalDeaths:S.totalDeaths,lastDeath:S.lastDeath,out:S.out,causes:S.causes.slice(-20)}}
function load(d){const f=fresh();if(!d||typeof d!=='object'){S=f;return}
 const p={};if(d.p&&typeof d.p==='object')for(const k of Object.keys(d.p)){const r=d.p[k];if(r&&(r.s===1||r.s===2)&&Number.isFinite(r.d)&&r.d>=0)p[k]={s:r.s,d:Math.floor(r.d),tr:r.tr?1:0}}
 S=Object.assign(f,{dawns:Math.max(0,d.dawns|0),p,cases:d.cases|0,serious:d.serious|0,rec:d.rec|0,deaths:d.deaths|0,totalDeaths:d.totalDeaths|0,lastDeath:Number.isFinite(d.lastDeath)?d.lastDeath:-99,out:d.out?1:0,causes:Array.isArray(d.causes)?d.causes.slice(-20):[]})}
const migrate={0:d=>Object.assign({v:1},d||{})};
function reset(){S=fresh()}
const api={cfg,ENV,get S(){return S},H,dawn,mods,view,ledgerLine,remark,save,load,migrate,reset,VER,crowd,takeHerb,herbStock};
return api})();
if(typeof module!=='undefined')module.exports=SICK;
// ---- game wiring (inlined after setbacks.js and gardeners.js; skipped under node) ----
if(typeof OORT!=='undefined'&&typeof agents!=='undefined'&&typeof document!=='undefined'){
 (function(){
  OORT.on('dawn','illness',()=>SICK.dawn(),{order:61});
  if(OORT.save&&OORT.save.register)OORT.save.register('illness',{version:SICK.VER,order:79,save:()=>SICK.save(),load:d=>SICK.load(d),migrate:{0:d=>SICK.migrate[0](d)}});
  window.__SICK=SICK})()}
