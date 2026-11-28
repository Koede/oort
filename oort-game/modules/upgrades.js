// ---------- upgrades: building upgrade tiers for houses and shops, with a visible change per tier, and the damage layer read from disasters ----------
// Forest, 27 Nov 2026: houses and shops can be upgraded through tiers with a visible change. Buildings are damaged ONLY by disasters (fires, floods, rockfalls),
// never by age. Repair belongs to disasters.js (its repair jobs); this module only READS disaster state and shows it, and never writes damage.
// Tiers: 0 Plain, 1 Kept, 2 Fine, 3 Grand. Houses and shops only; the Town Hall, temples and the castle are owned by hallup.py and the exterior module.
// Visible change per tier (the exterior module reads look(L) and applies it; this module never touches meshes):
//   tier 1: shutters painted, a lantern by the door. tier 2: a second chimney or dormer, slate or tile roof trim. tier 3: carved lintel, brass weathervane (diviner houses only), window glass.
// Damage layer, from disasters.js state (DIS.save().b[id].st): 'scorched' or 'flooded' -> damage 1 (boarded windows, soot, a wet line), 'ruin' -> damage 2 (roof gone, rubble).
// Rules: a damaged building cannot be upgraded until disasters.js repairs it; upgrades never remove damage; demolish refunds are demolish.js's job.
// Seeded: trim colour and lintel picks come from hash(WORLD_SEED, stable building id, tier), so each game differs. No day numbers are read. No age decay.
// Save: section 'upgrades', version 1; migrate 0 (no section) to 1 keeps every building at tier 0. Keyed by stable id, never by array index.
// Costs are TG (tuning guesses) in dr (coin), cost-plus pricing per Notion "Content: Item Price Tables". Node-testable: require('./upgrades.js') gives UPG.
const UPG=(function(){
'use strict';
const TIER_NAMES=['Plain','Kept','Fine','Grand'];
const cfg={maxTier:3,
 // TG costs in coin (dr), and build time in crew hours
 cost:[0,140,420,1100],hours:[0,6,14,30],
 // a tier needs the building to be standing and open, and at least this many people in town
 minPop:[0,0,20,60],
 trimColours:['#8a5a2b','#4f6b5a','#6b4f7a','#7a6a3a','#3f5d78'],
 kindRe:/(house|cottage|hut|shack|shop|store|stall|bakery|smith|tavern|inn|mill|weaver|tanner|cooper|chandler|bookbinder|apothecary)/i,
 excludeRe:/(town hall|hall of|temple|castle|keep|citadel|gate|tower|wall|shrine|pool|great|foundational|court)/i
};
const S={v:1,tiers:{}};     // stable id -> tier (0..3); damage is never stored here
const hash=(...a)=>{let x=0x9e3779b1;for(const n of a){const s=String(n);for(let i=0;i<s.length;i++){x=Math.imul((x^s.charCodeAt(i))>>>0,0x85ebca6b);x^=x>>>13}x=Math.imul(x,0xc2b2ae35);x^=x>>>16}return(x>>>0)/4294967296};
const ENV={seed:()=>20261126,disasterSave:null};
const seedNow=()=>ENV.seed();
const idOf=L=>L&&(L.sid||L.id||L.key);

// ---- eligibility ----
function eligible(L){if(!L||!idOf(L))return false;const k=String(L.kind||'')+' '+String(L.name||'')+' '+String(L.found||'');
 if(cfg.excludeRe.test(k)&&!cfg.kindRe.test(k))return false;return cfg.kindRe.test(k)||!!L.house||!!L.shop}
const tierOf=L=>{const id=idOf(L);return id!=null&&S.tiers[id]!=null?S.tiers[id]|0:0};

// ---- damage, read only from disasters ----
function damageOf(L,disState){
 if(!L)return 0;const id=idOf(L);const src=disState||(ENV.disasterSave?ENV.disasterSave():null);
 const b=src&&src.b&&src.b[id];if(!b)return 0;
 if(b.st==='ruin')return 2;if(b.st==='scorched'||b.st==='flooded')return 1;return 0}

// ---- can this building move up one tier? ----
function check(L,opts){opts=opts||{};const id=idOf(L);
 if(!eligible(L))return{ok:false,reason:'This building cannot be upgraded.'};
 const t=tierOf(L);if(t>=cfg.maxTier)return{ok:false,reason:'Already at the top tier.'};
 const dmg=damageOf(L,opts.dis);if(dmg>0)return{ok:false,reason:'Repair it first: the builders must fix the damage from the disaster.'};
 if(L.open===false)return{ok:false,reason:'The building is closed.'};
 const nt=t+1;if((opts.pop||0)<cfg.minPop[nt])return{ok:false,reason:`Needs ${cfg.minPop[nt]} people in town.`};
 if((opts.funds||0)<cfg.cost[nt])return{ok:false,reason:`Needs ${cfg.cost[nt]} dr.`,cost:cfg.cost[nt]};
 return{ok:true,to:nt,cost:cfg.cost[nt],hours:cfg.hours[nt]}}

// apply the tier (the caller takes the coin and queues crew hours)
function upgrade(L,opts){const c=check(L,opts);if(!c.ok)return c;const id=idOf(L);S.tiers[id]=c.to;
 const ev={id,tier:c.to,name:TIER_NAMES[c.to]};if(opts&&opts.emit)opts.emit('building.upgraded',ev);return Object.assign({},c,ev)}

// ---- the look for the exterior module: a plain object, deterministic for id and tier ----
function look(L,disState){const id=idOf(L),t=tierOf(L),dmg=damageOf(L,disState);
 const pick=(k,n)=>Math.floor(hash(seedNow(),'upg',id,t,k)*n);
 return{id,tier:t,tierName:TIER_NAMES[t],damage:dmg,
  shutters:t>=1,lantern:t>=1,extraChimney:t>=2,dormer:t>=2&&pick('dormer',2)===1,
  roofTrim:t>=2?(pick('roof',2)?'slate':'tile'):'',
  lintel:t>=3?'carved':'',
  trim:cfg.trimColours[pick('trim',cfg.trimColours.length)],
  boarded:dmg>=1,soot:dmg>=1,rubble:dmg>=2,roofGone:dmg>=2,wetLine:dmg===1}}

// ---- save and migrate ----
function save(){return{v:S.v,tiers:Object.assign({},S.tiers)}}
function load(d){S.tiers={};if(d&&d.tiers&&typeof d.tiers==='object')for(const k of Object.keys(d.tiers)){const n=d.tiers[k]|0;if(n>=0&&n<=cfg.maxTier)S.tiers[k]=n}S.v=1}
const migrate={0:d=>({v:1,tiers:{}})};   // a save before this module had no upgrades section: everything stays at tier 0

function reset(){S.tiers={}}

const api={TIER_NAMES,cfg,S,eligible,tierOf,damageOf,check,upgrade,look,save,load,migrate,reset,VER:1,ENV,hash};
return api})();
if(typeof module!=='undefined')module.exports=UPG;
// ---- game wiring (inlined after disasters.js and exterior.js; skipped under node) ----
if(typeof OORT!=='undefined'&&typeof lots!=='undefined'&&typeof document!=='undefined'){
 (function(){
  UPG.ENV.seed=()=>(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126);
  UPG.ENV.disasterSave=()=>(window.__DIS&&window.__DIS.save)?window.__DIS.save():null;
  if(OORT.save&&OORT.save.register)OORT.save.register('upgrades',{version:UPG.VER,order:81,save:()=>UPG.save(),load:d=>UPG.load(d),migrate:{0:d=>UPG.migrate[0](d)}});
  window.__UPG=UPG})()}
