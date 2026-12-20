// ---------- Caravans and ships: seasonal outside traders with rare goods; famine and windfall price swings ----------
// Forest, 27 Nov 2026: "seasonal caravans and ships bringing outside traders with rare goods; prices move through events (famine, windfall)".
// Inline AFTER econ.js, qol/court.js and (when it lands) crafting.js, before the seeding marker. Also runs headless under node (module.exports) for caravans.test.js.
// Rules kept: no rule reads a day number. Arrivals come from a wait that runs down at each dawn, scaled by the season, the weather, the road and the size of the town,
// and every draw is a pure hash of (WORLD_SEED, stable key). Coin: the town never loses or gains coin except through mint() and sink() (outside valves), tracked in S.out.
// Prices are cost-plus: origin cost, freight, trader margin, then events and a seeded haggle. Every number here is a tuning guess (TG).
const CAR=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={minPop:14,                        // a caravan will not climb to a hamlet smaller than this (the tutorial ramp starts at 11 people)
 waitMin:8,waitMax:15,                       // nominal game days between visits (before season, road, size)
 stay:[2,4],shipStay:[2,3],                  // days a visitor camps
 openH:8,closeH:18,                          // trading hours
 purseBase:150,pursePerPop:4,purseMax:1400,  // outside coin a trader will pay out per visit (dr)
 freightRoad:.4,freightSea:.25,margin:[1.15,1.4],
 grandChance:.25,                            // autumn: chance a caravan is a Grand Caravan (more goods, bigger purse)
 famineBelow:1.5,                            // bread cover in days below which the lowlands hear of it and a famine event can start
 reliefMaxShare:.4,reliefCap:900,loavesPerSack:12,   // famine relief: share of the Crown Chest and cap (dr) the Steward spends on grain
 carryMax:40,                                // fallback pack weight (used only until crafting.js owns the player's pack)
 snowBlocksRoad:.75,stormBlocksSea:.8};
const ENV={seed:null,day:null,hour:null,season:null,snow:null,storm:null,pop:null,quay:null,sites:null,foodDays:null,chest:null,
 coin:null,take:null,give:null,inv:null,skill:null,basePrice:null,stockIn:null,log:null,emit:null,cause:null};
const DRu=()=>(typeof DR==='number'?DR:10);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
// ---- the stuff outsiders carry. cost = origin price in dr; w = weight; r = rarity 1..3; shelf = days before it spoils (0 never); at = [spring,summer,autumn,winter] weight; by = 'road'|'sea'|'both'
const ITEMS={
 saffron:{name:'Saffron threads',cost:18,w:.1,r:3,shelf:240,at:[1,2,2,.5],by:'road',tag:'luxury food',use:'The Hearth Cook and the Feast of the Ripening'},
 silk:{name:'Bolt of silk',cost:60,w:2,r:3,shelf:0,at:[1,2,1.5,.5],by:'road',tag:'luxury cloth',use:'Court dress, banners, the Queen'},
 indigo:{name:'Indigo cake',cost:14,w:.5,r:2,shelf:0,at:[1,1.5,1.5,.5],by:'road',tag:'dye',use:'Dyers; Comet Blue banners'},
 amber:{name:'Sea amber',cost:30,w:.2,r:3,shelf:0,at:[.5,1,2,1],by:'sea',tag:'luxury',use:'Seers, jewellers, tithe gifts'},
 incense:{name:'Resin incense',cost:12,w:.3,r:2,shelf:300,at:[1,1,1.5,1.5],by:'road',tag:'ritual',use:'Temple of the Rising Water, seers'},
 lens_glass:{name:'Ground lens glass',cost:45,w:.5,r:3,shelf:0,at:[1,1,1,1],by:'sea',tag:'instrument',use:'Seers, Gauge Pillar, Tower'},
 oak_gall:{name:'Oak-gall ink powder',cost:9,w:.2,r:2,shelf:0,at:[1,1,1.5,1],by:'road',tag:'writing',use:'The Inked Nib, scholars'},
 vellum:{name:'Fine vellum',cost:16,w:1,r:2,shelf:0,at:[1,1,1,1],by:'road',tag:'writing',use:'Charters, readings, the Records Room'},
 spiced_wine:{name:'Spiced wine',cost:8,w:2,r:2,shelf:400,at:[.5,1.5,2,1.5],by:'sea',tag:'luxury food',use:'Festival tables, the inn'},
 dried_figs:{name:'Dried figs',cost:3,w:.5,r:1,shelf:120,at:[1,1.5,2,1],by:'road',tag:'food',use:'Bakers, winter stores'},
 sea_salt:{name:'Sea salt',cost:2,w:2,r:1,shelf:0,at:[1,1,1,1],by:'sea',tag:'food',use:'Curing fish, bakers'},
 file_set:{name:'Steel file set',cost:25,w:1.5,r:2,shelf:0,at:[1,1,1,1],by:'road',tag:'tool',use:'Smiths and carvers; wears slower'},
 rare_seed:{name:'Lowland seed packet',cost:10,w:.1,r:2,shelf:300,at:[2,1,.5,.3],by:'road',tag:'garden',use:'Gardeners: new beds and herbs'},
 pearl:{name:'River-sea pearl',cost:80,w:.05,r:3,shelf:0,at:[.5,1,1.5,1],by:'sea',tag:'luxury',use:'Gifts, Court favours'},
 ironwood:{name:'Ironwood beam',cost:35,w:4,r:2,shelf:0,at:[1,1,1,.5],by:'sea',tag:'timber',use:'Bridges, timber trestles, finishing a hall'},
 lamp_oil:{name:'Lamp oil (cask)',cost:3,w:1.5,r:1,shelf:0,at:[1,1,1,2],by:'sea',tag:'fuel',use:'Lanterns, winter nights'},
 bronze_bell:{name:'Small bronze bell',cost:70,w:5,r:3,shelf:0,at:[1,1,1,1],by:'sea',tag:'luxury',use:'The Temple, festival bells'}};
// what outsiders buy from the town (dr a unit at base; the crafting market's own table wins through ENV.basePrice). food items spoil in the pack.
const BASE={loaf:1,ashlar:.3,cut_stone:1.15,cypress_plank:2.25,smoked_fish:2,wool:3,cloth:6,lamp_oil:3,ironwork:12,pottery:5,honey:4,cheese:5,ale:2,herbs:2,reading:25};
const FOOD=['loaf','smoked_fish','honey','cheese','ale','herbs','grain_sack'];
const FOODSHELF={loaf:3,smoked_fish:14,honey:0,cheese:20,ale:20,herbs:10,grain_sack:90};
const PW={caravan:['The Saltmarch Company','Harrow and Daughters','The Lantern Road','Brannock Fleece Traders','The Slow Ox','Tamsin Verre\'s Wagons','The Cedar Line','Marrowgate Carriers'],
 ship:['the cog Gannet\'s Tithe','the hulk Long Patience','the ketch Mercy of Wick','the cog Salt Daughter','the tern Quiet Margin','the barge Low Water']};
const TN=['Orsolo Vane','Ilsabet Crowe','Perrin Dask','Wenna Hollis','Marek Oss','Tove Brandle','Edric Lull','Sunniva Rook','Jorund Pell','Casimir Tiel','Neve Ardane','Halric Moss'];
const GREET=['"Lowland prices, lowland weather. Look as long as you like."','"We lost two days to mud and I intend to be repaid by lunch."','"Seers, I am told, have the best tea on the rock. Is that true?"','"Everything here crossed three borders to reach you."','"Do not touch the glass. Do ask the price of the glass."','"Rare means one. Of each. Mostly."'];
// ---- seeded hashing: every draw is a pure function of (world seed, a stable key) ----
const seed=()=>(ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126))|0;
function h32(str,s){let h=(2166136261^(s==null?seed():s))>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;h=Math.imul(h,0xc2b2ae35)>>>0;h^=h>>>16;return h>>>0}
function rs(key){let a=h32(key);return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)%a.length],rng2=(r,a,b)=>a+(b-a)*r(),int2=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const fresh=()=>({v:1,n:0,wait:-1,dawns:0,evN:0,cur:null,ev:[],bag:{},out:{in:0,out:0,relief:0,visits:0},hg:{},log:[]});
let S=fresh();
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const cause=t=>{try{if(ENV.cause)ENV.cause(t);else if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(t)}catch(e){}};
const note=t=>{S.log.push(t);if(S.log.length>10)S.log.shift();say(t)};
const popN=()=>ENV.pop?ENV.pop():(typeof agents!=='undefined'?agents.length:0);
const hourNow=()=>ENV.hour?ENV.hour():(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.hour!=null?OORT.clock.hour:(typeof dayF==='number'?dayF*24:12));
const dayNow=()=>ENV.day?ENV.day():(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.day!=null?OORT.clock.day:(typeof day==='number'?day:0));
// seasons: month 3..5 spring, 6..8 summer, 9..11 autumn, 0..2 winter (seasons.js: 360 day year, game opens mid Greenledge = month 4 = spring)
function season(){if(ENV.season)return ENV.season();const u=typeof OORT!=='undefined'&&OORT.seasons&&OORT.seasons.u;if(!u)return 'spring';return['spring','summer','autumn','winter'][Math.floor(((u.month%12)-3+12)%12/3)]}
const SI={spring:0,summer:1,autumn:2,winter:3};
const snow=()=>ENV.snow?ENV.snow():(typeof OORT!=='undefined'&&OORT.seasons&&OORT.seasons.u?OORT.seasons.u.snow||0:0);
const storm=()=>ENV.storm?ENV.storm():(typeof OORT!=='undefined'&&OORT.weather?OORT.weather.rain||0:0);
const quayUp=()=>ENV.quay?!!ENV.quay():(typeof FI!=='undefined'&&!!FI.quay);
const foodDays=()=>ENV.foodDays?ENV.foodDays():(typeof ST!=='undefined'&&ST&&typeof ST.bread==='number'?ST.bread/Math.max(1,popN()*2):9);
// ---- the market: base prices, tags, event multipliers (CRAFT.event(item,mult,days) is the crafting market's hook; both are told) ----
function basePrice(id){if(ENV.basePrice){const p=ENV.basePrice(id);if(p!=null)return p}
 if(G.CRAFT&&typeof G.CRAFT.price==='function'){const p=G.CRAFT.price(id);if(p!=null)return p}
 if(ITEMS[id])return ITEMS[id].cost*(1+cfg.freightRoad)*1.25;if(id==='grain_sack')return 2;return BASE[id]!=null?BASE[id]:null}
const isFood=id=>FOOD.includes(id)||!!(ITEMS[id]&&/food/.test(ITEMS[id].tag));
const isLux=id=>!!(ITEMS[id]&&/luxury/.test(ITEMS[id].tag))||id==='reading'||id==='cloth';
const ALL=()=>Object.keys(ITEMS).concat(Object.keys(BASE).filter(k=>!ITEMS[k]),['grain_sack']);
const EVK={
 famine:{lab:'Famine in the lowlands',days:[12,20],food:1.8,lux:.9,sale:1,txt:'Hard harvests below. Food costs more everywhere and the Steward is asked to buy grain.'},
 windfall:{lab:'A windfall in the lowlands',days:[6,10],food:1,lux:1.35,sale:1.2,txt:'A good season below: coin is loose, outsiders pay well for luxuries and for your goods.'},
 glut:{lab:'A glut of food',days:[8,12],food:.75,lux:1,sale:.9,txt:'Barges of grain and fish are cheap. Food prices fall, and outsiders pay less for yours.'},
 roadblock:{lab:'Washed-out road',days:[8,14],food:1.1,lux:1.25,sale:1,delay:4,txt:'A bridge is down below the pass. Fewer wagons come, and what comes is dearer.'}};
function evMult(id,side){let m=1;for(const e of S.ev){const k=EVK[e.k];if(!k)continue;m*=isFood(id)?k.food:isLux(id)?k.lux:1;if(side==='sell')m*=k.sale}return clamp(m,.4,3)}
function fireEvent(kind,o){const k=EVK[kind];if(!k)return null;o=o||{};const r=rs('ev.'+kind+'.'+S.evN);const days=o.days||int2(r,k.days[0],k.days[1]);
 const e={k:kind,left:days,id:S.evN};S.ev=S.ev.filter(x=>x.k!==kind);S.ev.push(e);
 if(k.delay&&S.wait>=0)S.wait+=k.delay;
 const crafted=G.CRAFT&&typeof G.CRAFT.event==='function';
 for(const id of ALL()){const m=isFood(id)?k.food:isLux(id)?k.lux:1;if(Math.abs(m-1)>.001&&crafted){try{G.CRAFT.event(id,m,days)}catch(x){}}}
 // villages.js (optional): the same shock reaches the village stalls, one food and one luxury line as the stand-in goods
 try{if(typeof VIL!=='undefined'&&VIL.shock){const mf=k.food,ml=k.lux;if(Math.abs(mf-1)>.001)VIL.shock('loaf',mf,days,k.lab);if(Math.abs(ml-1)>.001)VIL.shock('silk',ml,days,k.lab)}}catch(x){}
 note(k.lab+'. '+k.txt);cause(k.lab+': '+k.txt);emit('caravan.event',{kind,days});return e}
// ---- when and what arrives ----
function rate(){const s=SI[season()];return[1,1.25,1.4,.5][s]*clamp(60/Math.max(20,popN()),.6,1.25)}   // faster in harvest, slow in winter, a bigger town is a richer stop
function waitDraw(){const r=rs('wait.'+S.n);return rng2(r,cfg.waitMin,cfg.waitMax)}
function kindFor(){const s=season(),sn=snow(),st=storm(),roadOk=sn<cfg.snowBlocksRoad&&!S.ev.some(e=>e.k==='roadblock'),seaOk=quayUp()&&st<cfg.stormBlocksSea&&s!=='winter'||quayUp()&&s==='winter'&&st<.4;
 if(!roadOk&&!seaOk)return null;if(roadOk&&!seaOk)return 'caravan';if(seaOk&&!roadOk)return 'ship';
 const w=[1,s==='winter'?.25:.8];const r=rs('kind.'+S.n)();return r*(w[0]+w[1])<w[0]?'caravan':'ship'}
function makeVisit(n,kind){const r=rs('visit.'+n),pop=popN(),sn=season();
 const grand=kind==='caravan'&&sn==='autumn'&&r()<cfg.grandChance;
 const home=pick(r,PW[kind]),who=pick(r,TN),freight=(kind==='ship'?cfg.freightSea:cfg.freightRoad)-(grand?.05:0);
 const stay=kind==='ship'?int2(r,cfg.shipStay[0],cfg.shipStay[1]):int2(r,cfg.stay[0],cfg.stay[1])+(grand?1:0);
 const want=Object.keys(ITEMS).filter(id=>ITEMS[id].by==='both'||ITEMS[id].by===(kind==='ship'?'sea':'road'));
 const pool=want.map(id=>({id,w:ITEMS[id].at[SI[sn]]/(ITEMS[id].r*ITEMS[id].r)}));
 const count=int2(r,4,6)+(grand?3:0),goods=[];
 for(let k=0;k<count&&pool.length;k++){let tot=0;for(const p of pool)tot+=p.w;let x=r()*tot,j=0;while(j<pool.length-1&&x>pool[j].w){x-=pool[j].w;j++}
  const it=pool.splice(j,1)[0].id,I=ITEMS[it],qty=I.r===1?int2(r,6,14):I.r===2?int2(r,3,7):int2(r,1,3);
  const mg=rng2(r,cfg.margin[0],cfg.margin[1]);goods.push({id:it,qty:qty+(grand?1:0),unit:Math.max(.1,Math.round(I.cost*(1+freight)*mg*10)/10)})}
 const wants=[];const wp=Object.keys(BASE).slice();for(let k=0;k<3;k++)wants.push({id:wp.splice(Math.floor(r()*wp.length),1)[0],prem:Math.round(rng2(r,1.15,1.45)*100)/100});
 const purse=Math.round(clamp((cfg.purseBase+pop*cfg.pursePerPop)*rng2(r,.8,1.3)*(kind==='ship'?1.4:1)*(grand?1.6:1),50,cfg.purseMax));
 return{n,kind,home,who,grand,stay,left:stay,arrived:false,goods,wants,purse,flex:Math.round(rng2(r,.05,.14)*100)/100,greet:pick(r,GREET),hue:Math.floor(r()*360),relief:0,phase:'in'}}
// villages.js (optional): the village nearest the road the visitor came in by (VIL.routes gives positions)
function nearestVillage(kind){try{if(typeof VIL==='undefined'||!VIL.routes)return null;const s=SITES(),p=kind==='ship'?s.quay:s.road,f=p.from||p;let best=null,bd=1e18;
 for(const r of VIL.routes()){const d=Math.hypot(r.x-f.x,r.z-f.z);if(d<bd){bd=d;best=r}}return best?best.name:null}catch(e){return null}}
function arrive(kind){const v=makeVisit(S.n,kind);S.n++;S.cur=v;S.out.visits++;v.arrived=true;
 let rel=0;if(S.ev.some(e=>e.k==='famine'))rel=relief(v);const vg=villageGoods(v,kind);
 note((v.grand?'A Grand Caravan, ':kind==='ship'?'A ship, ':'A caravan, ')+v.home+', has arrived with '+v.goods.length+' rare goods. '+v.who+' keeps the books.'+(rel?' The Steward bought '+rel+' sacks of grain'+(v.villages&&v.villages.length?', some from '+v.villages.join(' and '):'')+'.':'')+(vg?' They have bought village stock to sell.':''));
 cause(kind==='ship'?'A ship made fast at the Quay.':'A caravan climbed the road and camped.');
 const near=nearestVillage(kind);if(near)note('The road brings them past '+near+'.');emit('caravan.arrive',{kind,home:v.home,n:v.n,grand:v.grand});return v}
function leave(){const v=S.cur;if(!v)return;note(v.home+' packs up and goes.');emit('caravan.leave',{n:v.n,kind:v.kind});S.cur=null;S.hg={};S.wait=waitDraw()}
// famine relief: the Steward buys grain from the visitor with Crown Chest coin (coin leaves the town: sink) and the stores rise
function relief(v){const unit=Math.round(2*(1+(v.kind==='ship'?cfg.freightSea:cfg.freightRoad))*evMult('grain_sack')*10)/10;
 let n=int2(rs('relief.'+v.n),30,60),got=0,fromVil=0;const E=ECo();
 // villages.js: barley from village stalls is bought with Crown Chest coin, paid into the village purse (coin conserved)
 if(E&&E.chest){for(const q of vList()){if(got>=n)break;const b=q.sell.find(x=>x.g==='barley');if(!b||b.stock<=0)continue;const purse=vpurse(q.id);if(!purse)continue;
  const cap=Math.min(cfg.reliefCap,Math.floor(chestDr()*cfg.reliefMaxShare));const m=Math.min(n-got,b.stock,Math.floor(cap/Math.max(.1,b.price)));if(m<=0)continue;
  const t=VIL.take(q.id,'barley',m)|0;if(t<=0)continue;payFn(E.chest,purse,Math.round(t*b.price*DRu()),'barley for the relief of the town');
  got+=t;fromVil+=t;v.villages=(v.villages||[]).concat([q.name])}}
 // the rest: the Chest sells grain at the caravan's price, capped
 const rest=n-got;let fromChest=0;
 if(rest>0){const chest=chestDr(),cap=Math.min(cfg.reliefCap,Math.floor(chest*cfg.reliefMaxShare));const k=Math.min(rest,Math.floor(cap/unit));
  if(k>0){const td=Math.round(k*unit*DRu()),took=chestTake(td);fromChest=Math.floor(took/DRu()/unit);S.out.in+=took}}
 const total=fromVil+fromChest;if(total<=0)return 0;
 S.out.relief+=total;v.relief=total;stockIn('grain_sack',total);return total}
function chestDr(){if(ENV.chest&&ENV.chest.have)return ENV.chest.have();if(typeof EC!=='undefined'&&EC&&EC.chest)return Math.floor(EC.chest.v/DRu());return 0}
function chestTake(td){if(ENV.chest&&ENV.chest.take)return ENV.chest.take(td)|0;if(typeof EC!=='undefined'&&EC&&EC.chest&&typeof sink==='function')return sink(EC.chest,td);return 0}
function stockIn(id,n){if(ENV.stockIn){ENV.stockIn(id,n);return}if(typeof ST!=='undefined'&&ST&&typeof ST.bread==='number')ST.bread+=n*cfg.loavesPerSack}
// ---- villages.js bridge (optional): village purses are economy purses named VIL-<id>; VIL.quote gives exports with price and stock ----
const ECo=()=>ENV.ec?ENV.ec():(typeof EC!=='undefined'?EC:null);
const payFn=(f,t,td,why)=>{if(ENV.pay)return ENV.pay(f,t,td,why);if(typeof pay==='function')return pay(f,t,td,why,0);return 0};
const mintFn=(to,td,why)=>{if(ENV.mint)return ENV.mint(to,td,why);if(typeof mint==='function'){mint(to,td,why);return td}return 0};
const vpurse=id=>{const E=ECo();return E&&E.shops?E.shops['VIL-'+id]:null};
function vList(){if(typeof VIL==='undefined'||!VIL.quote||!VIL.list)return[];const out=[];for(const v of VIL.list){const q=VIL.quote(v.id);if(q)out.push(q)}return out}
const VILGOODS=['barley','flour','wool','cheese','honey','salt_fish','salt','rope','resin','charcoal','pelts','iron_ore','cut_stone','clay','amber','lamp_oil','iron_tools','cloth','ale','bread','cypress_plank'];
// caravans buy up to two surplus goods from village stalls on arrival; the coin goes into the village purse (minted from the caravan's own purse, so ecCheck holds)
function villageGoods(v,kind){let added=0;
 for(const q of vList()){if(added>=2)break;for(const b of q.sell){if(added>=2)break;if(b.stock<=0||v.goods.some(g=>g.id===b.g)||!vpurse(q.id))continue;
  const afford=Math.floor(v.purse/Math.max(.1,b.price));const n=Math.min(Math.min(b.stock,8),afford);if(n<=0)continue;
  const t=VIL.take(q.id,b.g,n)|0;if(t<=0)continue;const td=Math.round(t*b.price*DRu());mintFn(vpurse(q.id),td,'caravan bought surplus in '+q.name);
  v.purse-=Math.round(t*b.price);S.out.out+=td;
  v.goods.push({id:b.g,qty:t,unit:Math.max(.1,Math.round(b.price*(1+(kind==='ship'?cfg.freightSea:cfg.freightRoad))*1.2*10)/10),src:q.name});added++}}
 return added}
// ---- the dawn tick ----
function dawn(){S.dawns++;
 for(const e of S.ev)e.left--;S.ev=S.ev.filter(e=>e.left>0);
 spoilBag();
 // events: seeded per draw, shaped by the town's real state, never by a day number
 const r=rs('evroll.'+S.evN);S.evN++;const roll=r(),fd=foodDays(),famine=S.ev.some(e=>e.k==='famine');
 if(!famine&&fd<cfg.famineBelow&&roll<.25)fireEvent('famine');
 else if(roll<.012)fireEvent('windfall');else if(roll<.024&&fd>6)fireEvent('glut');else if(roll<.034)fireEvent('roadblock');
 if(S.cur){S.cur.phase='camp';S.cur.left--;if(S.cur.left<=0)leave();return}
 if(popN()<cfg.minPop){S.wait=-1;return}
 if(S.wait<0)S.wait=waitDraw();
 S.wait-=rate();
 if(S.wait<=0){const k=kindFor();if(k){S.wait=0;arrive(k)}}}      // road or sea shut: stay at 0 and try again at the next dawn
// ---- trading ----
const open=()=>{const h=hourNow();return!!S.cur&&h>=cfg.openH&&h<cfg.closeH&&!(S.cur.phase==='in'&&h<cfg.openH)};
function hgKey(side,id){return S.cur.n+':'+side+':'+id}
function hgMult(side,id){const k=S.cur&&S.hg[hgKey(side,id)];return k?k.m:1}
function buyUnit(v,g){return Math.max(.1,Math.round(g.unit*evMult(g.id,'buy')*hgMult('buy',g.id)*10)/10)}
function sellUnit(v,id){const b=basePrice(id);if(b==null)return 0;const w=v.wants.find(x=>x.id===id),m=(w?w.prem:.65)*evMult(id,'sell');return Math.max(.1,Math.round(b*m*hgMult('sell',id)*10)/10)}
function skillN(){try{return ENV.skill?ENV.skill():(G.CRAFT&&typeof G.CRAFT.skill==='function'?G.CRAFT.skill('haggle'):0)||0}catch(e){return 0}}
// haggle: one attempt per good, side and visit. seeded by (visit, good, side); skill widens the odds. success moves the price by up to the trader's flex; failure hardens it 3 percent
function haggle(side,id){const v=S.cur;if(!v||!open())return{ok:0,why:'The books are shut.'};const k=hgKey(side,id);if(S.hg[k])return{ok:0,why:'You have haggled that one already.'};
 if(side==='buy'&&!v.goods.find(g=>g.id===id))return{ok:0,why:'They do not carry that.'};
 const r=rs('hg.'+k),p=clamp(.45+.05*skillN(),.2,.9);let m,text;
 if(r()<p){const d=v.flex*(.5+.5*r());m=side==='buy'?1-d:1+d;text=side==='buy'?v.who+' sighs and shaves the price.':v.who+' grumbles and adds to the offer.'}
 else{m=side==='buy'?1.03:.97;text=v.who+' folds their arms. The price hardens.'}
 S.hg[k]={m};return{ok:1,text,mult:m}}
function player(){return{coin:()=>ENV.coin?ENV.coin():(typeof EC!=='undefined'&&EC&&EC.player?EC.player.v:0),
 take:td=>ENV.take?ENV.take(td):(typeof sink==='function'&&typeof EC!=='undefined'&&EC?sink(EC.player,td):0),
 give:(td,why)=>{if(ENV.give)return ENV.give(td,why);if(typeof mint==='function'&&typeof EC!=='undefined'&&EC){mint(EC.player,td,why||'sold to an outside trader');return td}return 0}}}
// the player's pack: crafting.js owns it once it lands (ENV.inv or CRAFT.inv with add/take/count); until then a small weighted pack of my own
const wOf=id=>ITEMS[id]?ITEMS[id].w:(id==='grain_sack'?4:1);
function pack(){if(ENV.inv)return ENV.inv;const C=G.CRAFT&&G.CRAFT.inv;if(C&&C.add&&C.take&&C.count)return C;return{
 add(id,n){const free=cfg.carryMax-bagWeight(),m=Math.min(n,Math.floor(free/wOf(id)));if(m<=0)return 0;(S.bag[id]=S.bag[id]||[]).push({n:m,born:S.dawns});return m},
 take(id,n){const L=S.bag[id]||[];let t=0;while(L.length&&t<n){const b=L[0],k=Math.min(b.n,n-t);b.n-=k;t+=k;if(!b.n)L.shift()}if(!L.length)delete S.bag[id];return t},
 count(id){return(S.bag[id]||[]).reduce((s,b)=>s+b.n,0)}}}
function bagWeight(){let w=0;for(const id in S.bag)for(const b of S.bag[id])w+=b.n*wOf(id);return w}
function spoilBag(){for(const id in S.bag){const sh=ITEMS[id]?ITEMS[id].shelf:FOODSHELF[id];if(!sh)continue;let lost=0;S.bag[id]=S.bag[id].filter(b=>{if(S.dawns-b.born>sh){lost+=b.n;return false}return true});if(!S.bag[id].length)delete S.bag[id];if(lost)note('Your '+nameOf(id).toLowerCase()+' has spoiled ('+lost+' lost).')}}
const nameOf=id=>ITEMS[id]?ITEMS[id].name:id.replace(/_/g,' ');
function buy(id,n){const v=S.cur;n=Math.max(1,n|0);if(!v)return{ok:0,why:'No traders are in town.'};if(!open())return{ok:0,why:'The wagons are shut. They trade from '+cfg.openH+' to '+cfg.closeH+'.'};
 const g=v.goods.find(x=>x.id===id);if(!g||g.qty<=0)return{ok:0,why:'Sold out.'};n=Math.min(n,g.qty);
 const P=player(),u=buyUnit(v,g),pk=pack();const afford=Math.floor(P.coin()/Math.round(u*DRu()));if(afford<=0)return{ok:0,why:'You count your coin. It is not enough for the '+nameOf(id).toLowerCase()+' at '+u+' dr.'};
 n=Math.min(n,afford);const fit=pk.add(id,n);if(fit<=0)return{ok:0,why:'You cannot carry any more.'};
 const td=Math.round(u*fit*DRu()),took=P.take(td);   // sink: coin leaves for the outside
 if(took<td){pk.take(id,fit);return{ok:0,why:'The coin would not come to hand.'}}
 g.qty-=fit;S.out.in+=took;v.purse+=Math.round(took/DRu());
 return{ok:1,got:fit,paid:took,text:'You buy '+fit+' '+nameOf(id).toLowerCase()+' for '+(took/DRu())+' dr.'}}
function sell(id,n){const v=S.cur;n=Math.max(1,n|0);if(!v)return{ok:0,why:'No traders are in town.'};if(!open())return{ok:0,why:'The wagons are shut.'};
 const u=sellUnit(v,id);if(!u)return{ok:0,why:'They have no price for that.'};const pk=pack(),have=pk.count(id);if(have<=0)return{ok:0,why:'You are not carrying any.'};
 n=Math.min(n,have,Math.floor(v.purse/u));if(n<=0)return{ok:0,why:v.who+' has no coin left to pay with today.'};
 const td=Math.round(u*n*DRu()),got=pk.take(id,n);if(got<=0)return{ok:0,why:'You are not carrying any.'};
 const pay=Math.round(u*got*DRu()),paid=player().give(pay,'sold '+got+' '+id+' to '+v.home);   // mint: coin enters from the outside purse
 v.purse-=Math.round(paid/DRu());S.out.out+=paid;
 return{ok:1,sold:got,paid,text:'You sell '+got+' '+nameOf(id).toLowerCase()+' for '+(paid/DRu())+' dr.'}}
// ---- what the panel and the ledger read ----
function view(){const v=S.cur;if(!v)return null;
 return{open:open(),kind:v.kind,home:v.home,who:v.who,grand:v.grand,daysLeft:v.left,greet:v.greet,purse:v.purse,relief:v.relief,
  goods:v.goods.filter(g=>g.qty>0).map(g=>({id:g.id,name:nameOf(g.id),qty:g.qty,unit:buyUnit(v,g),use:(ITEMS[g.id]||{}).use||(g.src?'From the stalls of '+g.src:'Village stock'),rare:(ITEMS[g.id]||{r:1}).r,haggled:!!S.hg[hgKey('buy',g.id)]})),
  wants:v.wants.map(w=>({id:w.id,unit:sellUnit(v,w.id),have:pack().count(w.id)})),events:S.ev.map(e=>({k:e.k,lab:EVK[e.k].lab,left:e.left}))}}
function ledgerLine(){const v=S.cur,ev=S.ev.map(e=>EVK[e.k].lab+' ('+e.left+' days)').join('; ');
 return(v?' Traders: '+v.home+' camped ('+v.left+' days left).':' No traders in town.')+(ev?' Price news: '+ev+'.':'')+(S.out.visits?' Visits so far '+S.out.visits+'.':'')}
// ---- save: version 1; older or damaged data loads clean ----
function save(){return JSON.parse(JSON.stringify({v:1,n:S.n,wait:S.wait,dawns:S.dawns,evN:S.evN,cur:S.cur,ev:S.ev,bag:S.bag,out:S.out,hg:S.hg,log:S.log}))}
function migrate(d){if(!d||typeof d!=='object')return fresh();const o=fresh();const num=(x,a)=>typeof x==='number'&&isFinite(x)?x:a;
 o.n=Math.max(0,num(d.n,0)|0);o.wait=num(d.wait,-1);o.dawns=Math.max(0,num(d.dawns,0)|0);o.evN=Math.max(0,num(d.evN,0)|0);
 if(Array.isArray(d.ev))o.ev=d.ev.filter(e=>e&&EVK[e.k]&&num(e.left,0)>0).map(e=>({k:e.k,left:e.left|0,id:e.id|0}));
 const c=d.cur;if(c&&typeof c==='object'&&PW[c.kind]&&Array.isArray(c.goods)){const goods=c.goods.filter(g=>g&&(ITEMS[g.id]||VILGOODS.includes(g.id))&&num(g.qty,-1)>=0&&num(g.unit,0)>0).map(g=>({id:g.id,qty:g.qty|0,unit:g.unit}));
  const base=makeVisit(num(c.n,0)|0,c.kind);o.cur=Object.assign(base,{goods,left:Math.max(1,num(c.left,1)|0),purse:Math.max(0,num(c.purse,0)),phase:c.phase==='in'?'in':'camp',arrived:true,relief:Math.max(0,num(c.relief,0)|0),stay:Math.max(1,num(c.stay,base.stay)|0),grand:!!c.grand});
  if(typeof c.home==='string')o.cur.home=c.home;if(typeof c.who==='string')o.cur.who=c.who;if(typeof c.greet==='string')o.cur.greet=c.greet;
  if(o.cur.n>=o.n)o.n=o.cur.n+1}
 if(d.bag&&typeof d.bag==='object')for(const id in d.bag)if(Array.isArray(d.bag[id])){const L=d.bag[id].filter(b=>b&&num(b.n,0)>0).map(b=>({n:b.n|0,born:num(b.born,0)|0}));if(L.length)o.bag[id]=L}
 if(d.out&&typeof d.out==='object')for(const k of['in','out','relief','visits'])o.out[k]=Math.max(0,num(d.out[k],0));
 if(d.hg&&typeof d.hg==='object')for(const k in d.hg)if(d.hg[k]&&num(d.hg[k].m,0)>0)o.hg[k]={m:d.hg[k].m};
 if(Array.isArray(d.log))o.log=d.log.filter(x=>typeof x==='string').slice(-10);
 return o}
function load(d){S=migrate(d)}
function reset(){S=fresh()}
// ---- the camp: a few cheap procedural meshes, colours from the company hue. Sites come from the core (ENV.sites) ----
const SITES=()=>(ENV.sites?ENV.sites():null)||{road:{x:0,z:-60,y:0,ry:0,from:{x:0,z:-130}},quay:{x:4.6,y:-11,z:30,ry:0,from:{x:12,z:70}}};
function colour(h,s,l){const c=h/360,a=s*Math.min(l,1-l),f=n=>{const k=(n+c*12)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return[f(0),f(8),f(4)]}
function makeCamp(THREE,scene){const root=new THREE.Group();root.visible=false;if(scene)scene.add(root);let built=null,parts=null;
 const mat=c=>new THREE.MeshLambertMaterial({color:c});
 const MM={wood:mat(0x6b4a2e),dark:mat(0x3b2a1a),rope:mat(0x9a8a62),sail:mat(0xe8dfc8),hull:mat(0x4a3a2a)};
 function wagon(cv){const g=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(1.8,.5,3.2),MM.wood);body.position.y=.9;g.add(body);
  const hoop=new THREE.Mesh(new THREE.CylinderGeometry(1,1,3,10,1,false,0,Math.PI),mat(cv));hoop.rotation.x=Math.PI/2;hoop.scale.set(.9,1,.7);hoop.position.y=1.15;g.add(hoop);
  for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.14,10),MM.dark);w.rotation.z=Math.PI/2;w.position.set(sx*.95,.55,sz*1.0);g.add(w)}
  return g}
 function stall(cv){const g=new THREE.Group(),top=new THREE.Mesh(new THREE.BoxGeometry(3,.1,1.8),mat(cv));top.position.y=2.2;g.add(top);
  const tab=new THREE.Mesh(new THREE.BoxGeometry(2.6,.9,.8),MM.wood);tab.position.set(0,.45,.3);g.add(tab);
  for(const sx of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.2,6),MM.dark);p.position.set(sx*1.4,1.1,-.8);g.add(p)}
  for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(.5,.4,.5),MM.wood);c.position.set(-1+i*1,1.1,.3);g.add(c)}return g}
 function ship(cv){const g=new THREE.Group(),hull=new THREE.Mesh(new THREE.BoxGeometry(2.6,1.2,9),MM.hull);hull.position.y=.3;g.add(hull);
  const bow=new THREE.Mesh(new THREE.ConeGeometry(1.4,2.4,4),MM.hull);bow.rotation.x=Math.PI/2;bow.position.set(0,.3,5.6);bow.scale.set(1,1,.9);g.add(bow);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,8,6),MM.dark);mast.position.y=4.4;g.add(mast);
  const sl=new THREE.Mesh(new THREE.PlaneGeometry(4,5),mat(cv));sl.position.set(0,5,.2);sl.material.side=2;g.add(sl);return g}
 function rebuild(v){if(parts){root.remove(parts);parts=null}if(!v){built=null;return}built=v;const cc=colour(v.hue,.45,.55),cv=(Math.round(cc[0]*255)<<16)|(Math.round(cc[1]*255)<<8)|Math.round(cc[2]*255);
  parts=new THREE.Group();if(v.kind==='ship'){parts.add(ship(cv))}else{const n=v.grand?4:2+(v.n%2);for(let i=0;i<n;i++){const w=wagon(cv);w.position.set(-3.2+i*3.4,0,0);parts.add(w)}const s=stall(cv);s.position.set(0,0,3.2);parts.add(s)}
  root.add(parts)}
 // u: 0..1 along from -> site. position and visibility follow the game clock: in at 6 to 8, out at 17 to 19 on the last day
 function update(){const v=S.cur;if(!v){root.visible=false;return 0}if(built!==v)rebuild(v);const sites=SITES(),s=v.kind==='ship'?sites.quay:sites.road,h=hourNow();
  const hh=h>20?0:h;let u=1;if(v.phase==='in'&&hh<8)u=clamp((hh-6)/2,0,1);   // dawn fires just before midnight rolls over, so late hours count as the small hours
  if(v.left<=1&&h>=17)u=1-clamp((h-17)/2,0,1);
  root.visible=u>0.02;root.position.set(s.from.x+(s.x-s.from.x)*u,s.y||0,s.from.z+(s.z-s.from.z)*u);root.rotation.y=s.ry||0;return u}
 return{root,update,rebuild}}
// ---- panel: parchment list of goods; buttons buy one, haggle, sell. DOM only in the browser ----
function openPanel(){if(typeof document==='undefined')return false;const v=view();if(!v){say('No traders are in town.');return false}
 let el=document.getElementById('car-panel');if(!el){el=document.createElement('div');el.id='car-panel';el.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);max-width:560px;max-height:80vh;overflow:auto;background:#efe2c1;color:#3a2a14;border:2px solid #7a5a2c;border-radius:6px;padding:14px 18px;font:15px Georgia,serif;z-index:40;box-shadow:0 6px 28px #0008';document.body.appendChild(el)}
 const draw=()=>{const w=view();if(!w){el.remove();return}const B=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='margin:2px 4px 2px 0;font:inherit;padding:2px 8px;cursor:pointer';b.onclick=()=>{const r=f();if(r&&(r.text||r.why))say(r.text||r.why);draw()};return b};
  el.innerHTML='';const h=document.createElement('div');h.innerHTML='<b>'+w.home+'</b><br><i>'+w.greet+'</i><br>'+(w.open?'':'<span style="color:#8a2a1a">The wagons are shut until '+cfg.openH+'.</span>');el.appendChild(h);
  for(const e of w.events){const d=document.createElement('div');d.style.color='#8a2a1a';d.textContent='Price news: '+e.lab+' ('+e.left+' days)';el.appendChild(d)}
  const t=document.createElement('div');t.innerHTML='<br><b>For sale</b>';el.appendChild(t);
  for(const g of w.goods){const d=document.createElement('div');d.append(g.name+' x'+g.qty+' at '+g.unit+' dr ('+g.use+') ');d.appendChild(B('Buy 1',()=>buy(g.id,1)));d.appendChild(B('Buy all',()=>buy(g.id,g.qty)));if(!g.haggled)d.appendChild(B('Haggle',()=>haggle('buy',g.id)));el.appendChild(d)}
  const s=document.createElement('div');s.innerHTML='<br><b>They buy</b>';el.appendChild(s);
  for(const x of w.wants){const d=document.createElement('div');d.append(nameOf(x.id)+' at '+x.unit+' dr (you carry '+x.have+') ');if(x.have>0){d.appendChild(B('Sell 1',()=>sell(x.id,1)));d.appendChild(B('Sell all',()=>sell(x.id,x.have)))}el.appendChild(d)}
  const c=document.createElement('div');c.appendChild(B('Close',()=>{el.remove();return null}));el.appendChild(c)};
 draw();return true}
const API={cfg,ENV,ITEMS,BASE,EVK,PW,S:()=>S,view,buy,sell,haggle,open,dawn,arrive,leave,fireEvent,evMult,basePrice,buyUnit,sellUnit,rate,kindFor,makeVisit,season,save,load,migrate,reset,ledgerLine,makeCamp,openPanel,rs,h32,pack,bagWeight,spoilBag,relief,isFood,nameOf,SITES,hgMult};
// ---------- game wiring (browser only; skipped under node) ----------
try{if(typeof OORT!=='undefined'&&OORT.on&&OORT.save){
 OORT.on('dawn','caravans',dawn,{order:48});   // after fishing/fishcrew (40, 41), court (46), before tidewrack2 raids (47 is before; this is a clean slot after them)
 OORT.save.register('caravans',{version:1,order:64,save,load:d=>{load(d)}});
 OORT.caravans=API;
 OORT.sub('world.seeded',()=>{try{
  if(typeof THREE!=='undefined'&&typeof scene!=='undefined'){const camp=makeCamp(THREE,scene);OORT.on('frame','caravans',()=>{camp.update()},{order:80})}
  if(typeof acts!=='undefined'){const here=()=>{const v=S.cur;if(!v)return null;const s=SITES(),p=v.kind==='ship'?s.quay:s.road;return p};
   acts.push({get x(){const p=here();return p?p.x:1e9},get z(){const p=here();return p?p.z:1e9},get y(){const p=here();return p?(p.y||0):0},get r(){return 5},lab:()=>S.cur?'Trade with '+S.cur.who:'',fn(){if(!S.cur)return'';if(!open())return S.cur.who+' is not trading yet. The wagons open at '+cfg.openH+'.';openPanel();return S.cur.greet.replace(/"/g,'')}})}
 }catch(e){if(typeof console!=='undefined')console.error('caravans: late wiring skipped',e)}})}}
catch(e){if(typeof console!=='undefined')console.error('caravans: wiring skipped',e)}
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=CAR;
