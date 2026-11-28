// ---------- market fees and road tolls (Court-set rates; coin moves only through econ.js pay()) ----------
// Forest, 27 Nov 2026: income from market fees on sales and tolls on roads, beside the tithe dial. Caravans and villagers pay road tolls to the Crown Chest;
// the player pays the same rates from a purse that is never taken below a small floor. Nothing here blocks passage, takes a life or shuts a shop: a payer who
// cannot pay is waived the rest (no debt, nothing minted). No rule reads a day number: rates come from the Court's level and a seeded spread per stall or road.
// Every number is a tuning guess (TG). Runs headless under node (module.exports). See tolls.ADOPT.md for the reps and wiring.
const TOLLS=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={
 levels:{                        // Court-set rates. The Court picks one of these; nothing changes by itself.
  lenient:{market:.02,road:.5,lab:'lenient'},
  standard:{market:.05,road:1,lab:'standard'},
  strict:{market:.08,road:1.5,lab:'strict'}},
 court:'standard',
 marketCap:.1,                   // a market fee is never more than this share of one sale
 roadBase:1,                     // dr per road crossing at the standard rate, before the seeded spread
 spread:[.85,1.15],              // each stall and each road gets a seeded rate inside this band
 playerFloor:5                   // dr: the player's purse is never charged a toll below this, so the player can always buy bread and walk home
};
// ENV: hooks for the core thread and for tests. Empty means "use the game's globals".
const ENV={seed:null,pay:null,chest:null,player:null,exempt:null};
const S={court:'standard',market:0,road:0,waived:0,dayMarket:0,dayRoad:0,last:{market:0,road:0}};
const DRN=()=>typeof G.DR==='number'?G.DR:10;
const seed=()=>(ENV.seed?ENV.seed():(typeof G.WORLD_SEED!=='undefined'?G.WORLD_SEED:20261127))|0;
// FNV-1a over the world seed plus a stable name: the same town always gets the same stall and road rates, and no two rates depend on the date
function hash(name){let h=(2166136261^seed())>>>0;for(let i=0;i<name.length;i++){h^=name.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h}
const cur=()=>cfg.levels[S.court]||cfg.levels.standard;
function spreadOf(kind,id){const h=hash('tolls.'+kind+'.'+String(id)),lo=cfg.spread[0],hi=cfg.spread[1];return lo+(h%10000)/10000*(hi-lo)}
const marketRate=id=>cur().market*spreadOf('market',id);
const roadRate=id=>cur().road*spreadOf('road',id);
const gv=p=>p.v!==undefined?p.v:(p.coin||0);
const chestP=()=>ENV.chest?ENV.chest():((G.EC&&G.EC.chest)||null);
const playerP=()=>ENV.player?ENV.player():((G.EC&&G.EC.player)||null);
const exempt=a=>ENV.exempt?!!ENV.exempt(a):!!(a&&(a.kid||a.cls==='common'||a.cls==='guide'));
// every coin move goes through econ.js pay(); pay() caps at what the payer holds, so a short payer never goes negative
function payFn(f,t,td,why){td=Math.round(td);if(td<=0)return 0;if(ENV.pay)return ENV.pay(f,t,td,why)|0;if(typeof G.pay==='function')return G.pay(f,t,td,why,0)|0;return 0}
const dr=td=>Math.round(td/DRN()*10)/10;

// A sale at a stall. The buyer pays the seller; the seller then pays the market fee to the Crown Chest out of the takings.
// id is the stall's stable name (defaults to the purse name). Returns the coin that moved.
function sale(buyer,shop,td,why,id){
 const sid=id!=null?id:((shop&&(shop.name||shop.n))||'stall');
 const paid=payFn(buyer,shop,td,why||'purchase');
 if(paid<=0)return{paid:0,fee:0};
 const chest=chestP();if(!chest)return{paid,fee:0};
 const want=Math.round(paid*Math.min(cfg.marketCap,marketRate(sid)));
 const fee=payFn(shop,chest,want,'Market fee to the Crown');
 S.market+=fee;S.dayMarket+=fee;
 return{paid,fee}}

// A crossing of a toll gate on a road. Caravans and villagers pay the Chest. The player pays the same rate but never below the floor.
// Always passes: the return value says what was paid and what was waived, and passed is always true.
function crossing(payer,roadId){
 const out={passed:true,paid:0,waived:0};
 if(!payer||exempt(payer))return out;
 const chest=chestP();if(!chest)return out;
 const due=Math.round(cfg.roadBase*roadRate(roadId)*DRN());  // td (tenth-drips): dr times the drip ratio
 let td=due;
 if(payer===playerP())td=Math.min(td,Math.max(0,gv(payer)-cfg.playerFloor*DRN()));
 const paid=payFn(payer,chest,td,'Road toll to the Crown');
 out.paid=paid;out.waived=due-paid;
 S.road+=paid;S.dayRoad+=paid;S.waived+=out.waived;
 return out}

// The Court sets the level. Unknown levels are refused and the current one stands.
function setCourt(level){if(!cfg.levels[level])return false;S.court=level;return true}
// The Court's mode (court.js) picks the level: protect favours the traders (lenient), tax favours the Crown Chest (strict), expose stays standard.
// Starting level is standard; the Court's default mode is protect, so a town on protect runs lenient once the Court applies it.
const MODE_LEVEL={protect:'lenient',expose:'standard',tax:'strict'};
function courtMode(mode){return MODE_LEVEL[mode]?setCourt(MODE_LEVEL[mode]):false}

// Once a day: roll yesterday's fees and tolls into the ledger figure. No rate changes here.
function dawn(){S.last={market:S.dayMarket,road:S.dayRoad};S.dayMarket=0;S.dayRoad=0}
function ledgerLine(){const t=S.last.market+S.last.road;return 'Market fees and road tolls brought in '+dr(t)+' dr yesterday, at the '+cur().lab+' rate the Court has set.'}

function save(){return{court:S.court,market:S.market,road:S.road,waived:S.waived,last:S.last}}
function load(d){if(!d)return;S.court=cfg.levels[d.court]?d.court:'standard';S.market=d.market|0;S.road=d.road|0;S.waived=d.waived|0;
 S.last=d.last&&typeof d.last==='object'?{market:d.last.market|0,road:d.last.road|0}:{market:0,road:0};S.dayMarket=0;S.dayRoad=0}
function reset(){Object.assign(S,{court:'standard',market:0,road:0,waived:0,dayMarket:0,dayRoad:0,last:{market:0,road:0}})}

const API={cfg,ENV,S,setCourt,courtMode,MODE_LEVEL,marketRate,roadRate,spreadOf,sale,crossing,dawn,ledgerLine,save,load,reset};
// wire into the game's order-based hooks when OORT is there (save order 53 is free; dawn order 53 runs after fiscal's 52)
try{if(typeof OORT!=='undefined'&&OORT.on&&OORT.save){
 OORT.on('dawn','tolls',dawn,{order:53});
 OORT.save.register('tolls',{version:1,order:53,save,load:d=>{load(d)}})}}catch(e){if(typeof console!=='undefined')console.error('tolls: wiring skipped',e)}
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=TOLLS;
