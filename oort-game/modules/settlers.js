// ---------- Settlers with mixed cultures: names, food, customs, festivals, faith leanings, garb tints, home mixing (Forest, 27 Nov 2026) ----------
// "Foreigners and new arrivals can settle with their own cultures in mixed districts." Six origins (settlers.data.js). Every choice is a pure hash of
// (WORLD_SEED, stable id, purpose): no Math.random, no day-number triggers, no shared random stream. Saves migrate; people with no record are Riverfolk and untouched.
// Culture never decides skin, eyes or hair (the NPC builder seeds those per person); it decides names, garb tints, a held or home prop, food, customs, speech, faith lean.
// Inline AFTER stories.voices.js, caravans.js and faith.js (all optional; every hook is guarded), before the seeding marker. Runs under node (module.exports) for settlers.test.js.
// Adoption: settlers.ADOPT.md. Every number is a tuning guess (TG).
const SETTLE=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:{};
const D=(typeof module!=='undefined'&&module.exports&&typeof require==='function')?require('./settlers.data.js'):G.SETTLERS_DATA;
const VER=1;
const cfg={on:1,
 minPop:11,                 // the tutorial ramp: before this many people everyone who arrives is Riverfolk (the Greenledge opening stays calm)
 capShare:.45,              // no origin may exceed this share of the town once it has mixOn people (arrival weights fall steeply past it)
 mixOn:12,
 rareBoost:1.6,             // an origin with nobody here yet is this much likelier, so the town mixes instead of drifting to one voice
 stay:.14,                  // chance a departing caravan or ship crew leaves one person behind (needs a bed and bread, checked by the core)
 clusterPull:.35,           // home siting: mild pull toward kin, never a quarter of one culture
 clusterCap:.6,             // a cell where one origin is above this share repels more of it
 mixIdeal:.55,              // district mix index at which neighbours feel the shared life (0..1)
 moodCap:4,                 // personal culture mood, kept small
 festMood:2,festGuestMood:1,festMinFolk:3,festDemand:1.25,
 maxPeople:3000,maxFest:12,cell:32};
const ENV={seed:null,month:null,fair:null,pop:null,emit:null,cause:null,log:null,people:null,mood:null,faith:null};
let S=fresh();
function fresh(){return{people:new Map(),fest:{},homes:new Map(),cnt:{arrivals:0,stayed:0,fests:0,rejected:0},last:{month:null}}}
// ---- hashing: FNV-1a over (seed|purpose|key), mapped to 0..1; independent of every other stream
const seed=()=>String(ENV.seed!=null?ENV.seed:(typeof WORLD_SEED!=='undefined'?WORLD_SEED:0));
function hsh(){let h=2166136261>>>0;const s=Array.prototype.join.call(arguments,'|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}h^=h>>>13;h=Math.imul(h,1274126177)>>>0;h^=h>>>16;return h>>>0}
const u01=(...a)=>hsh(seed(),...a)/4294967296;
const pickI=(n,...a)=>Math.min(n-1,Math.floor(u01(...a)*n));
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const IDS=D.ids,C=D.CULTURES;
function emit(t,d){try{if(ENV.emit)ENV.emit(t,d);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(t,d)}catch(e){}}
function cause(kind,text,mag,ref){const c={sys:'settlers',kind,text,mag:mag||0,ref:ref||null};try{if(ENV.cause)ENV.cause(c);else if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(c)}catch(e){}emit('settlers.cause',c)}
function note(t){try{if(ENV.log)ENV.log(t)}catch(e){}}
const share=()=>{const n=S.people.size,o={};for(const id of IDS)o[id]=0;for(const p of S.people.values())o[p.c]++;return{n,by:o}};
// ---- which origin does this arrival come from?
// via: gate | caravan | ship | village. from: for caravan/ship the company or ship name, for village the village id. The same company or village always maps to the same origin.
function weights(via,from,pop){
 const V=D.VIA[via]||D.VIA.gate,sh=share(),w={};
 for(const id of IDS){let x=V[id];
  if((via==='caravan'||via==='ship'||via==='village')&&from!=null){const a=hsh(seed(),'orig',via,from)%IDS.length;x*=(IDS[a]===id?3.2:1)}
  const mine=sh.n?sh.by[id]/sh.n:0;
  if(sh.n>=cfg.mixOn){if(mine>cfg.capShare)x*=Math.max(.02,1-(mine-cfg.capShare)*8);if(!sh.by[id]&&id!=='oort')x*=cfg.rareBoost}
  w[id]=x}
 return w}
function origin(sid,via,from,pop){
 const n=pop!=null?pop:(ENV.pop!=null?ENV.pop:S.people.size);
 if(!cfg.on||n<cfg.minPop)return'oort';
 const w=weights(via,from,n);let tot=0;for(const id of IDS)tot+=w[id];
 let r=u01('cult',sid)*tot;for(const id of IDS){r-=w[id];if(r<=0)return id}return IDS[0]}
// ---- build one person's cultural profile (does not store anything)
function profile(sid,c,o){o=o||{};const def=C[c],sex=o.sex||(u01('sex',sid)<.48?'f':u01('sex',sid)<.96?'m':'n');
 const pool=def.names[sex]||def.names.n,first=pool[pickI(pool.length,'nf',sid)];
 const fam=def.names.fam[pickI(def.names.fam.length,'nl',sid)];
 return{sid:String(sid),c,sex,first,fam,gi:pickI(def.garb.length,'garb',sid),pi:pickI(def.props.length,'prop',sid)}}
function fullName(pr,taken){let nm=pr.first+' '+pr.fam;
 if(taken&&taken.has(nm)){const def=C[pr.c];for(let k=0;k<def.names.fam.length;k++){const f=def.names.fam[(pickI(def.names.fam.length,'nl2',pr.sid,k))];const t=pr.first+' '+f;if(!taken.has(t)){nm=t;pr.fam=f;break}}
  if(taken.has(nm)){const ns=def.names.n;const t=pr.first+' the '+(ns[pickI(ns.length,'nn',pr.sid)]);if(!taken.has(t))nm=t}}
 return nm}
const takenNames=()=>{const s=new Set();for(const p of S.people.values())s.add(p.name);if(ENV.people){try{for(const a of ENV.people())if(a&&a.name)s.add(a.name)}catch(e){}}return s};
// settle(info): register a newcomer. info {sid, via, from, sex, age, cls, name?}. Returns the record {sid,c,name,via,from,tint,prop,home}.
// If a record already exists for sid it is returned unchanged (idempotent, safe on load).
function settle(info){if(!cfg.on||!info||info.sid==null)return null;const sid=String(info.sid);
 if(S.people.has(sid))return S.people.get(sid);
 if(S.people.size>=cfg.maxPeople){S.cnt.rejected++;return null}
 const via=info.via||'gate',c=info.culture&&C[info.culture]?info.culture:origin(sid,via,info.from);
 const pr=profile(sid,c,info),nm=info.name||fullName(pr,takenNames());
 const rec={sid,c,via,from:info.from==null?null:String(info.from),name:nm,sex:pr.sex,gi:pr.gi,pi:pr.pi,n:S.cnt.arrivals++,home:null};
 S.people.set(sid,rec);if(via==='caravan'||via==='ship')S.cnt.stayed++;
 emit('settlers.settled',{sid,culture:c,via,name:nm});
 if(c!=='oort')cause('settle',nm+' of '+C[c].name+' has settled here'+(via==='gate'?'.':via==='village'?', from a nearby village.':via==='ship'?', off a ship.':', from a caravan.'),1,c);
 return rec}
// a stable record for any sid; people with none are Riverfolk and are NOT stored (old saves stay exactly as they were)
const of=sid=>S.people.get(String(sid))||{sid:String(sid),c:'oort',legacy:1};
const culture=sid=>of(sid).c;
// ---- appearance: garb tint [main, trim, sash] as hex strings, plus a prop id from the pack. Apply onto g.garb pieces' c arrays after OortNPC.genome().
function tint(sid){const r=of(sid),d=C[r.c];const gi=r.gi!=null?r.gi:pickI(d.garb.length,'garb',sid);return{main:d.garb[gi][0],trim:d.garb[gi][1],sash:d.garb[gi][2],c:r.c,idx:gi}}
function prop(sid){const r=of(sid),d=C[r.c];const pi=r.pi!=null?r.pi:pickI(d.props.length,'prop',sid);return d.props[pi]}
// ---- speech: the culture's own greeting, farewell, address term, voice archetypes it favours, and table grace
function greet(sid,salt){const d=C[culture(sid)];return d.greet[pickI(d.greet.length,'greet',sid,salt|0)]}
function farewell(sid,salt){const d=C[culture(sid)];return d.bye[pickI(d.bye.length,'bye',sid,salt|0)]}
function voiceBias(sid){const d=C[culture(sid)];return{addr:d.addr,arch:d.arch.slice(),grace:d.grace}}
function aboutOther(sidA,sidB,salt){const a=culture(sidA),b=culture(sidB);if(a===b)return null;const db=C[b],T=D.NEIGHBOUR;
 const t=T[pickI(T.length,'about',sidA,sidB,salt|0)],cu=db.customs[pickI(db.customs.length,'about2',sidB)];
 return cap(t.replace('{b}',D.ABOUT[b]).replace('{dish}',db.foods.dishes[pickI(db.foods.dishes.length,'about3',sidB)]).replace('{custom}',cu.text.charAt(0).toLowerCase()+cu.text.slice(1).replace(/\.$/,'')))}
// ---- food and customs
function food(sid){const d=C[culture(sid)];return{staple:d.foods.staple,dish:d.foods.dishes[pickI(d.foods.dishes.length,'dish',sid)],likes:d.foods.likes.slice(),feast:d.foods.feast}}
function custom(sid){const d=C[culture(sid)];return d.customs[pickI(d.customs.length,'cust',sid)]}
// ---- faith: leaning weights over faith.js ids (culture weight with a seeded per-person wobble), and a pick if the faith module wants one
function faithLean(sid){const d=C[culture(sid)],o={};for(const f in d.faith)o[f]=Math.round(d.faith[f]*(.8+.4*u01('fl',sid,f))*100)/100;return o}
function faithPick(sid){const o=faithLean(sid);let tot=0;for(const f in o)tot+=o[f];let r=u01('fp',sid)*tot;for(const f in o){r-=o[f];if(r<=0)return f}return'rising'}
// ---- visitors and villages: the culture a caravan company, ship or village always belongs to, and the rare goods that culture trades
function cultureOfVisitor(who,kind){const sea=kind==='ship',V=D.VIA[sea?'ship':'caravan'];let tot=0;for(const id of IDS)tot+=V[id];let r=u01('visit',who)*tot;for(const id of IDS){r-=V[id];if(r<=0)return id}return IDS[0]}
function cultureOfVillage(vid){const V=D.VIA.village;let tot=0;for(const id of IDS)tot+=V[id];let r=u01('vill',vid)*tot;for(const id of IDS){r-=V[id];if(r<=0)return id}return IDS[0]}
function goodsBias(c){return(C[c]||C.oort).goods.slice()}
// does a departing visitor stay behind? A seeded decision per visitor, made once; the core supplies whether the town can take one more (bread and a bed).
function staysBehind(visitKey,canTake){if(!cfg.on||!canTake)return false;return u01('stay',visitKey)<cfg.stay}
// ---- homes and mixed districts. cell = 32 m grid. setHome records where a person lives; pickLot scores candidate lots for a newcomer.
const cellOf=(x,z)=>Math.floor(x/cfg.cell)+','+Math.floor(z/cfg.cell);
function setHome(sid,x,z){const r=S.people.get(String(sid));if(!r)return;const k=cellOf(x,z);if(r.home&&S.homes.has(r.home))S.homes.get(r.home).delete(r.sid);
 r.home=k;if(!S.homes.has(k))S.homes.set(k,new Set());S.homes.get(k).add(r.sid)}
function district(x,z){const k=cellOf(x,z),set=S.homes.get(k),by={};for(const id of IDS)by[id]=0;let n=0;
 if(set)for(const s of set){const r=S.people.get(s);if(r){by[r.c]++;n++}}
 let simpson=0;if(n>1){let t=0;for(const id of IDS)t+=by[id]*(by[id]-1);simpson=1-t/(n*(n-1))}
 return{cell:k,n,by,mix:Math.round(simpson*100)/100,label:n<3?'Few homes':simpson>=cfg.mixIdeal?'Mixed quarter':simpson>=.3?'Leaning quarter':'One people'}}
// score for placing sid's home at (x,z): higher is better. 0 is neutral. Never forbids anything; core adds it to its own lot score.
function homeScore(sid,x,z){const d=district(x,z),c=culture(sid);if(d.n<2)return 0;const kin=d.by[c]/d.n;
 let s=cfg.clusterPull*Math.min(2,d.by[c])/2;               // a little pull toward a kinsperson or two
 if(kin>cfg.clusterCap)s-=(kin-cfg.clusterCap)*3;          // but a quarter that is nearly all one origin repels more of it
 if(d.mix>=cfg.mixIdeal)s+=.1;return Math.round(s*100)/100}
function pickLot(sid,lots){let best=null,bs=-1e9;for(const L of lots){if(!L)continue;const s=homeScore(sid,L.x,L.z)+(L.score||0);if(s>bs){bs=s;best=L}}return best}
// ---- mood: small, capped, explained. Kin nearby +, a festival of your own +, a shared festival +, mixed quarter +, customs + while the town stays mixed.
function mood(sid){const r=of(sid);if(r.legacy)return{level:0,why:[]};const why=[];let m=0;const d=r.home?(()=>{const [cx,cz]=r.home.split(',').map(Number);return district((cx+.5)*cfg.cell,(cz+.5)*cfg.cell)})():null;
 if(d&&d.n>=3){const kin=d.by[r.c]-1;if(kin>=1){m+=1;why.push('Kin on the lane')}if(d.mix>=cfg.mixIdeal){m+=1;why.push('A mixed, friendly quarter')}if(kin===0&&r.c!=='oort'){m-=1;why.push('No one of your own people nearby')}}
 const f=activeFestival();if(f){if(f.culture===r.c){m+=cfg.festMood;why.push('Your own festival: '+f.name)}else{m+=cfg.festGuestMood;why.push('Guest at '+f.name)}}
 const cu=custom(sid);if(cu.mood>0&&r.c!=='oort'){m+=cu.mood*.5;why.push('Keeping a custom')}
 return{level:clamp(Math.round(m*10)/10,-cfg.moodCap,cfg.moodCap),why}}
function townMood(){let t=0,n=0;for(const r of S.people.values()){t+=mood(r.sid).level;n++}return n?Math.round(t/n*100)/100:0}
// ---- festivals: each origin has one. State-based: it opens on the first fair dawn of its month (and never before the town has festMinFolk of that origin and minPop people),
// and closes when the month changes. Dawn only checks calendar month and weather, no day count.
function folk(c){let n=0;for(const p of S.people.values())if(p.c===c)n++;return n}
function activeFestival(){for(const id in S.fest)if(S.fest[id]===1){const c=IDS.find(i=>C[i].fest.id===id);if(c)return{id,culture:c,name:C[c].fest.name,faith:C[c].fest.faith,dish:C[c].fest.dish}}return null}
function festivalDemand(item){const f=activeFestival();if(!f)return 1;return C[f.culture].fest.items.indexOf(item)>=0?cfg.festDemand:1}
function dawn(env){env=env||{};const month=env.month!=null?env.month:ENV.month,fair=env.fair!=null?env.fair:ENV.fair,pop=env.pop!=null?env.pop:(ENV.pop!=null?ENV.pop:S.people.size);const out=[];
 if(month!=null&&S.last.month!==month){ // month turned: close any open festival
  for(const id in S.fest)if(S.fest[id]===1){S.fest[id]=2;out.push({kind:'end',id});emit('settlers.festival',{id,state:'end'});const c=IDS.find(i=>C[i].fest.id===id);if(c)note('The '+C[c].fest.name+' is over. The lane is quiet, and a little fuller of leftovers.')}
  S.last.month=month}
 if(month!=null&&pop>=cfg.minPop&&!activeFestival()&&fair!==false){
  for(const c of IDS){const f=C[c].fest;if(f.month!==month||S.fest[f.id]===1||S.fest[f.id]===2)continue;if(folk(c)<(c==='oort'?1:cfg.festMinFolk))continue;
   S.fest[f.id]=1;S.cnt.fests++;out.push({kind:'start',id:f.id,culture:c});emit('settlers.festival',{id:f.id,state:'start',culture:c,faith:f.faith,dish:f.dish});
   emit('audio.cue',{id:'settlers_'+c,kind:'instrumental'});note(f.name+': '+f.text);cause('festival',C[c].name+' are keeping '+f.name+'. '+f.text,2,c);
   try{if(ENV.faith)ENV.faith(f.faith,{boost:3})}catch(e){}
   if(ENV.mood){try{ENV.mood(cfg.festGuestMood)}catch(e){}}
   break}}
 // a festival of a past month resets next year: states 2 are cleared when its month comes round again
 for(const id in S.fest)if(S.fest[id]===2){const c=IDS.find(i=>C[i].fest.id===id);if(c&&C[c].fest.month!==month)S.fest[id]=0}
 return out}
// ---- the whole mix at a glance, for the Steward ledger. rows: [label,value,detail]
function rows(){const sh=share(),R=[];if(!sh.n)return R;const parts=IDS.filter(i=>sh.by[i]).map(i=>C[i].short+' '+sh.by[i]);
 R.push(['Peoples in town',String(IDS.filter(i=>sh.by[i]).length),parts.join(', ')]);
 const f=activeFestival();if(f)R.push(['Festival today',f.name,C[f.culture].fest.text]);
 R.push(['Culture mood',String(townMood()),'Kin, festivals and mixed quarters, kept small']);
 return R}
function summary(){const sh=share();return{n:sh.n,by:sh.by,mood:townMood(),festival:activeFestival(),cnt:{...S.cnt}}}
// ---- save: one section, 'settlers', version 1. Old saves have no section; load of junk or missing data gives an empty, valid state.
function save(){const P=[];for(const r of S.people.values())P.push([r.sid,r.c,r.via,r.from,r.name,r.sex,r.gi,r.pi,r.n,r.home]);
 return{v:VER,people:P,fest:{...S.fest},cnt:{...S.cnt},last:{...S.last}}}
function load(d){S=fresh();if(!d||typeof d!=='object')return S;
 const P=Array.isArray(d.people)?d.people:[];
 for(const x of P){if(!Array.isArray(x)||x.length<5||!C[x[1]])continue;const r={sid:String(x[0]),c:x[1],via:x[2]||'gate',from:x[3]==null?null:String(x[3]),name:String(x[4]),sex:x[5]||'n',gi:Number.isInteger(x[6])?x[6]%C[x[1]].garb.length:0,pi:Number.isInteger(x[7])?x[7]%C[x[1]].props.length:0,n:x[8]|0,home:typeof x[9]==='string'?x[9]:null};
  S.people.set(r.sid,r);if(r.home){if(!S.homes.has(r.home))S.homes.set(r.home,new Set());S.homes.get(r.home).add(r.sid)}}
 if(d.fest&&typeof d.fest==='object')for(const k in d.fest)if(IDS.some(i=>C[i].fest.id===k)&&[0,1,2].includes(d.fest[k]))S.fest[k]=d.fest[k];
 if(d.cnt&&typeof d.cnt==='object')for(const k in S.cnt)if(Number.isFinite(d.cnt[k]))S.cnt[k]=d.cnt[k];
 if(d.last&&d.last.month!=null)S.last.month=d.last.month;
 return S}
function migrate(d){if(!d||typeof d!=='object')return{v:VER,people:[],fest:{},cnt:{},last:{month:null}};if(d.v===VER)return d;return{v:VER,people:Array.isArray(d.people)?d.people:[],fest:d.fest||{},cnt:d.cnt||{},last:d.last||{month:null}}}
function reset(){S=fresh()}
function config(o){ENV&&Object.assign(ENV,o||{});return ENV}
const API={cfg,ENV,config,list:()=>IDS.map(id=>({id,name:C[id].name,short:C[id].short,blurb:C[id].blurb,home:!!C[id].home})),def:id=>C[id],ids:IDS,
 origin,profile,settle,of,culture,tint,prop,greet,farewell,voiceBias,aboutOther,food,custom,faithLean,faithPick,cultureOfVisitor,cultureOfVillage,goodsBias,staysBehind,
 setHome,district,homeScore,pickLot,mood,townMood,dawn,activeFestival,festivalDemand,rows,summary,save,load,migrate,reset,share,hsh,VER,get state(){return S}};
try{if(typeof OORT!=='undefined'&&OORT.on&&OORT.save){
 OORT.on('dawn','settlers',()=>{try{dawn({month:typeof OORT.month==='function'?OORT.month():ENV.month,fair:typeof OORT.fair==='function'?OORT.fair():ENV.fair,pop:typeof agents!=='undefined'?agents.length:undefined})}catch(e){console.error('settlers dawn',e)}},{order:49});
 OORT.save.register('settlers',{version:VER,order:66,save,load:d=>{load(migrate(d))}});
 OORT.settlers=API}}catch(e){if(typeof console!=='undefined')console.error('settlers: wiring skipped',e)}
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=SETTLE;
