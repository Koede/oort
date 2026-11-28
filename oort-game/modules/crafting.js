// ---------- crafting.js: deep crafting, gathering, the open market and commissions (Forest, 27 Nov 2026: "deep crafting", linked to the economy by BOTH an open
// shared market the player's output moves AND commissions from townsfolk and the Court) ----------
// What it is: the player gathers raw goods at seeded nodes, carries them (weight-limited), works recipes (CR-001..061 from the Game Bible) in rented workshop
// benches over game hours, owns skills that unlock harder recipes, spoiling food, and sells output to the Market (price moves with supply, seeded haggle) or
// delivers commissions from the notice board (townsfolk and the Court). Coin only moves through the econ's pay(), so the total stays conserved.
// Rules: no Math.random and no day-number triggers (seeded: hash(WORLD_SEED, stable id, ...)); the save section 'crafting' tolerates every older shape.
// Inline AFTER crafting.data.js, econ.js, court.js, bazaar.js (everything is guarded). Under node: module.exports for crafting.test.js. See crafting.ADOPT.md.
const CRAFT=(function(){
const CRDx=typeof CRD!=='undefined'?CRD:require('./crafting.data.js');
const G=typeof globalThis!=='undefined'?globalThis:window;
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const hs=s=>{let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ENV={};   // tests fill ENV; in the game each name is read lazily from the closure
const gv=n=>{if(ENV[n]!==undefined)return ENV[n];try{return(0,eval)(n)}catch(e){}try{return eval(n)}catch(e){return undefined}};
const safe=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
// ---- tuning (every number is a guess) ----
const cfg={on:true,plotCost:300,plotCap:25,plotRent:.2,plotMinPop:60,cap:40,yokeBonus:20,slowFrom:.75,slowTo:.6,        // carry kg; walking slows from 75% of the cap down to x0.6 at the cap
 J:30,M:120,                                                        // xp for Journeyman and Master (xp = 3 per craft hour at the recipe's own level)
 sellShare:.72,sellCap:60,sellCapStep:30,ringless:.9,float:200,    // market pays 72% of cost-plus; per-day sales cap (dr) grows with trade skill; float lent to the market till
 mkMin:.8,mkMax:1.25,toolSpeed:.85,restPct:.5,
 board:4,boardChance:.55,dueMin:6,dueSpan:7,premium:[1.3,1.7],courtPremium:1.45,earlyBonus:.1,
 hand:{yard:9,kiln:9,sawpit:8,glass:12,brass:12,weave:8,tailor:8,dye:8,rope:7,chandler:7,brew:8,mill:7,bakery:8,gravel:6,lantern:7},   // dr/day, from the price page
 share:{food:.05,cloth:.012,light:.03,tool:.008,brick:.012,stone:.012,timber:.012,tile:.005,glass:.007,brass:.005,div:.006,off:.01,raw:.004}};   // market demand per person per day
// ---- tables ----
const ITEM={},REC=[],RBY={},WS={},NODEDEF=[];
for(const l of CRDx.ITEMS.trim().split('\n')){const p=l.split('|');ITEM[p[0]]={id:p[0],name:p[1],price:+p[2],kg:+p[3],shelf:+p[4],cat:p[5],tier:+p[6]}}
const lst=s=>s==='-'?[]:s.split(',').map(x=>{const q=x.split('*');return{id:q[0],n:+q[1]}});
for(const l of CRDx.RECIPES.trim().split('\n')){const p=l.split('|');const r={id:p[0],name:p[1],ws:p[2],tool:p[3]==='-'?null:p[3],inp:lst(p[4]),out:lst(p[5]),hours:+p[6],crew:+p[7],min:+p[8]};REC.push(r);RBY[r.id]=r}
for(const l of CRDx.WORKSHOPS.trim().split('\n')){const p=l.split('|');WS[p[0]]={id:p[0],name:p[1],line:p[2],till:p[3],jobs:p[4]?p[4].split(','):[],gate:+p[5],rent:+p[6]}}
for(const l of CRDx.NODES.trim().split('\n')){const p=l.split('|'),z=p[7].split(',').map(Number);NODEDEF.push({kind:p[0],name:p[1],raw:p[2],yield:+p[3],hours:+p[4],regrow:+p[5],months:p[6]?p[6].split(',').map(Number):null,zone:z,water:p[8]==='1',count:+p[9]})}
const LINES={masonry:'Masonry',carpentry:'Carpentry',glass:'Glasswork',brass:'Brasswork',cloth:'Cloth and rope',food:'Baking and brewing',light:'Lamps and candles',trade:'Trade and haggling'};
const LVL=['Apprentice','Journeyman','Master'];
const HAGGLE={1:.10,2:.15,3:.15,4:.05,5:.05};
// ---- state ----
const S={inv:{},stash:{},jobs:[],xp:{},nodes:{},board:[],mk:{},ev:[],sold:{day:-1,v:0},hag:{},seq:0,bseq:0,lastDay:-1,stats:{gathered:0,crafted:0,sold:0,earned:0,commissions:0,spoiled:0,haggleWon:0,haggleLost:0},msg:'',visits:{}};
let NODES=[];
// ---- environment ----
const seed=()=>ENV.seed!==undefined?ENV.seed:(typeof G.WORLD_SEED==='number'?G.WORLD_SEED:safe(()=>+gv('WORLD_SEED'),0)||20261126);
const DR=()=>{const v=ENV.DR!==undefined?ENV.DR:safe(()=>gv('DR'),10);return typeof v==='number'&&v>0?v:10};
const day=()=>ENV.day!==undefined?ENV.day:safe(()=>{const o=gv('OORT');return o&&o.clock&&o.clock.day!=null?o.clock.day:gv('day')},0)||0;
const hourOfDay=()=>ENV.hour!==undefined?ENV.hour:safe(()=>{const o=gv('OORT');if(o&&o.clock&&o.clock.hour!=null)return o.clock.hour;return gv('dayF')*24},12);
const now=()=>day()*24+hourOfDay();               // game hours since day 0
const EC_=()=>ENV.EC!==undefined?ENV.EC:safe(()=>gv('EC'),null);
const payf=(...a)=>ENV.pay?ENV.pay(...a):gv('pay')(...a);
const pop=()=>ENV.pop!==undefined?ENV.pop:safe(()=>gv('agents').length,0);
const month=()=>ENV.month!==undefined?ENV.month:safe(()=>gv('OORT').seasons.u.month,5);
const flow=()=>ENV.flow!==undefined?ENV.flow:safe(()=>{const f=gv('step')(gv('omen').f);return f},1);   // 0 Still 1 Steady 2 Swift 3 Torrent
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else{const o=gv('OORT');o&&o.emit&&o.emit(n,p)}}catch(e){}};
const fmt=dr=>{const f=safe(()=>gv('fmtC'),null);return typeof f==='function'?f(Math.round(dr*DR())):(Math.round(dr*10)/10)+' dr'};
const playerP=()=>{const E=EC_();return E&&E.player};
const log=t=>{S.msg=t;try{const l=gv('log');if(!ENV.quiet&&typeof l==='function')l(t)}catch(e){}return t};
// ---- skills ----
const xpOf=l=>S.xp[l]||0;
const lvl=l=>xpOf(l)>=cfg.M?2:xpOf(l)>=cfg.J?1:0;
function addXp(l,n){const was=lvl(l);S.xp[l]=xpOf(l)+n;if(lvl(l)>was){const t=`Your ${LINES[l]} is now ${LVL[lvl(l)]} level.`;log(t);emit('craft.skill',{line:l,level:lvl(l)})}}
// ---- the pack (lots with freshness) and the home stash ----
const itemOf=id=>ITEM[id];
const ageDays=l=>(now()-l.t)/24;
const fresh=(id,l)=>{const s=ITEM[id].shelf;return s?clamp(1-ageDays(l)/s,0,1):1};
const count=(box,id,minFresh)=>(box[id]||[]).reduce((s,l)=>s+(minFresh&&fresh(id,l)<minFresh?0:l.n),0);
const has=(id,n,mf)=>count(S.inv,id,mf)>=(n||1);
const weightOf=box=>{let w=0;for(const id in box)for(const l of box[id])w+=l.n*ITEM[id].kg;return w};
const weight=()=>weightOf(S.inv);
const capacity=()=>cfg.cap+(has('TL-012')?cfg.yokeBonus:0)+(S.plot?cfg.plotCap:0);
function put(box,id,n,q,t){if(!ITEM[id]||n<=0)return;const L=box[id]||(box[id]=[]),tt=t==null?now():t,qq=q|0,top=L[L.length-1];
 if(top&&top.q===qq&&Math.abs(top.t-tt)<.5)top.n+=n;else L.push({n,t:tt,q:qq})}
// add as many as the weight allows; returns how many went in
function add(id,n,q,t){const it=ITEM[id];if(!it)return 0;const room=Math.floor((capacity()-weight())/it.kg+1e-9),k=Math.max(0,Math.min(n,room));if(k)put(S.inv,id,k,q,t);return k}
function take(id,n,mf,box){box=box||S.inv;let need=n,lots=0;const L=box[id]||[];if(count(box,id,mf)<n)return null;const got=[];
 // oldest first, skipping lots that are too stale when a freshness floor is asked for
 for(const l of L){if(need<=0)break;if(mf&&fresh(id,l)<mf)continue;const k=Math.min(need,l.n);l.n-=k;need-=k;got.push({n:k,t:l.t,q:l.q})}
 box[id]=L.filter(l=>l.n>0);if(!box[id].length)delete box[id];return got}
function drop(box,id,n){return take(id,n,0,box)}
const speedMul=()=>{const f=weight()/Math.max(1,capacity());return f<=cfg.slowFrom?1:+(1-(1-cfg.slowTo)*clamp((f-cfg.slowFrom)/(1-cfg.slowFrom),0,1)).toFixed(3)};
function stashMove(id,n,toStash){const src=toStash?S.inv:S.stash,dst=toStash?S.stash:S.inv;const have=count(src,id);n=Math.min(n,have);if(n<=0)return 0;
 if(!toStash){const room=Math.floor((capacity()-weight())/ITEM[id].kg+1e-9);n=Math.min(n,Math.max(0,room));if(n<=0)return 0}
 const got=take(id,n,0,src);for(const g of got)put(dst,id,g.n,g.q,g.t);return n}
// ---- the market: price follows supply (cover against ten days of demand), events and the day's flow ----
const demandPerDay=id=>Math.max(.5,pop()*(cfg.share[ITEM[id].cat]||.005));
const mkStock=id=>count(S.mk,id);
function evMult(id){let m=1;const c=ITEM[id].cat;for(const e of S.ev)if(e.sel===id||e.sel===c)m*=e.mult;return m}
function flowMult(id){const c=ITEM[id].cat,f=flow();let m=1;if(f===3){if(c==='food'||c==='light')m*=1.2;if(c==='cloth'||c==='brass')m*=.85}return m}
function mult(id){const d=demandPerDay(id),r=(mkStock(id)+d*5)/(d*10),supply=clamp(Math.pow(r,-.35),cfg.mkMin,cfg.mkMax);return +(supply*evMult(id)*flowMult(id)).toFixed(4)}
function lotValue(id,l){const it=ITEM[id];return it.price*mult(id)*(l.q?1.2:1)*(it.shelf?.5+.5*fresh(id,l):1)}
const ringOpen=()=>ENV.ringOpen!==undefined?ENV.ringOpen:safe(()=>!!gv('BZ').open,false);
const dayCap=()=>cfg.sellCap+cfg.sellCapStep*lvl('trade');
function soldToday(){if(S.sold.day!==day()){S.sold.day=day();S.sold.v=0}return S.sold.v}
function marketTill(){const E=EC_();if(!E)return null;if(!E.till.market){E.till.market={n:'Market Ring till',v:0};
  const chest=E.chest;if(chest&&chest.v>cfg.float*DR()*3)payf(chest,E.till.market,Math.round(cfg.float*DR()),'Market float',1)}return E.till.market}
// ---- haggling: seeded by world seed, item, day and attempt, and moved by the player's trade level ----
const haggleKey=id=>id+':'+day();
const haggleChance=()=>clamp(.35+.12*lvl('trade'),.2,.8);
function haggle(id){const E=playerP();if(!ITEM[id])return{ok:0,why:'Nothing like that.'};const k=haggleKey(id),h=S.hag[k]||(S.hag[k]={tries:0,mult:1,done:0});
 if(h.done)return{ok:0,why:h.mult>1?'You already won a better price for the '+ITEM[id].name.toLowerCase()+' today.':'The buyer will not bargain again today.'};
 const roll=hsh(seed(),hs(id),day()*7+h.tries,91),lim=HAGGLE[ITEM[id].tier]||.1;h.tries++;
 if(roll<haggleChance()){const gain=+(lim*(.5+.5*hsh(seed(),hs(id),day(),92))).toFixed(3);h.mult=1+gain;h.done=1;S.stats.haggleWon++;addXp('trade',2);return{ok:1,gain,text:`The buyer sighs and agrees to ${Math.round(gain*100)} percent more for the ${ITEM[id].name.toLowerCase()}.`}}
 h.done=1;S.stats.haggleLost++;addXp('trade',1);return{ok:0,why:'The buyer shakes their head and keeps to the posted price.'}}
// quote for selling n of an item from the pack
function quote(id,n){const L=S.inv[id]||[];let rem=n,v=0;for(const l of L){if(rem<=0)break;const k=Math.min(rem,l.n);v+=k*lotValue(id,l);rem-=k}
 const h=S.hag[haggleKey(id)],hm=h&&h.mult||1,rate=cfg.sellShare*(ringOpen()?1:cfg.ringless);return{n:n-rem,dr:+(v*rate*hm).toFixed(2),hm}}
function sell(id,n){if(!cfg.on)return{ok:0,why:'The market is closed.'};const E=EC_(),P=playerP();if(!E||!P)return{ok:0,why:'No market yet.'};const it=ITEM[id];if(!it)return{ok:0,why:'Unknown item.'};
 n=Math.min(n,count(S.inv,id));if(n<=0)return{ok:0,why:'You have none to sell.'};
 const t=marketTill();if(!t)return{ok:0,why:'No market yet.'};const cap=dayCap(),room=cap-soldToday();if(room<=.5)return{ok:0,why:`The market has taken ${fmt(cap)} from you today. Try a commission, or come back tomorrow.`};
 // cap by value: sell the most units that fit under the day cap
 let k=n,q=quote(id,k);while(k>1&&q.dr>room){k--;q=quote(id,k)}if(q.dr>room+1e-9)return{ok:0,why:'That is over the market limit for today.'};
 const td=Math.round(q.dr*DR()),paid=payf(t,P,td,'Market sale: '+it.name,1);if(!paid)return{ok:0,why:'The till has nothing to pay with.'};
 const got=take(id,k,0);for(const g of got)put(S.mk,id,g.n,g.q,g.t);S.sold.v+=q.dr;S.stats.sold+=k;S.stats.earned+=q.dr;addXp('trade',Math.max(1,Math.round(q.dr/20)));
 emit('craft.sold',{id,n:k,dr:q.dr});return{ok:1,n:k,dr:q.dr,text:`You sell ${k} ${it.name.toLowerCase()} for ${fmt(q.dr)}.`}}
// the market's dawn: townsfolk buy from the shared stock at the full posted price (this is what repays the till), food and goods go stale
function marketDay(c){const out={bought:0,spent:0,spoiled:0};if(!c.till)return out;const nb=c.buyers.length;
 for(const id in S.mk){const it=ITEM[id];if(!it)continue;
  // spoil
  if(it.shelf){const keep=[];for(const l of S.mk[id]){if(fresh(id,l)<=0){out.spoiled+=l.n}else keep.push(l)}if(keep.length)S.mk[id]=keep;else delete S.mk[id]}
  if(!S.mk[id]||!nb)continue;
  const want=Math.min(mkStock(id),Math.max(1,Math.ceil(nb*(cfg.share[it.cat]||.005)*evMult(id)))),i0=Math.floor(hsh(seed(),c.day,hs(id),93)*nb);let bought=0;
  for(let u=0;u<want;u++){const l=S.mk[id]&&S.mk[id][0];if(!l)break;const price=Math.round(lotValue(id,l)*c.DR);let ok=0;
   for(let t=0;t<nb;t++){const b=c.buyers[(i0+u+t)%nb];if((b.v!==undefined?b.v:b.coin||0)>=price){if(c.pay(b,c.till,price,'Market goods',0)>0){ok=1;out.spent+=price;break}}}
   if(ok){l.n--;bought++;if(l.n<=0){S.mk[id].shift();if(!S.mk[id].length)delete S.mk[id]}}else break}
  out.bought+=bought}
 return out}
// ---- gathering: seeded nodes in the world ----
function rngFor(name){let s=(2166136261^seed())>>>0;for(let i=0;i<name.length;i++){s^=name.charCodeAt(i);s=Math.imul(s,16777619)>>>0}return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const landOk=(x,z,wet)=>ENV.landOk?ENV.landOk(x,z,wet):safe(()=>{const W=G.OORT_WATER;if(W&&W.level&&W.level(x,z)>0)return false;const sol=gv('solid'),CJ=gv('CJ'),CI=gv('CI'),GW=gv('GW');if(sol&&CJ&&(sol[CJ(z)*GW+CI(x)]&1))return false;
 if(wet&&W&&W.level){let near=false;for(let a=-7;a<=7&&!near;a+=3.5)for(let b=-7;b<=7;b+=3.5)if(W.level(x+a,z+b)>0){near=true;break}if(!near)return false}return true},true);
function genNodes(){if(NODES.length)return NODES;let id=0;for(const d of NODEDEF){const r=rngFor('craft.nodes.'+d.kind);let made=0,tries=0;
  while(made<d.count&&tries++<400){const x=d.zone[0]+r()*(d.zone[1]-d.zone[0]),z=d.zone[2]+r()*(d.zone[3]-d.zone[2]);if(!landOk(x,z,d.water))continue;
   if(NODES.some(n=>Math.hypot(n.x-x,n.z-z)<3))continue;NODES.push({i:id++,kind:d.kind,def:d,x:+x.toFixed(1),z:+z.toFixed(1)});made++}}
 return NODES}
const inSeason=d=>!d.months||d.months.includes(month());
function gatherCheck(n){const d=n.def;if(!inSeason(d))return{ok:0,why:`Not the season for ${d.name.toLowerCase()}.`};
 const st=S.nodes[n.i];if(st&&st.t>now())return{ok:0,why:`${d.name} needs about ${Math.ceil((st.t-now()))} more hours to recover.`};return{ok:1}}
function gather(i){const n=NODES[i];if(!n)return{ok:0,why:'Nothing there.'};const c=gatherCheck(n);if(!c.ok)return c;const d=n.def,v=(S.visits[i]=(S.visits[i]|0)+1);
 let k=d.yield+(hsh(seed(),i,v,94)<.25?1:0);const got=add(d.raw,k);if(got<=0)return{ok:0,why:'You cannot carry any more. Put something down at your bench.'};
 if(d.regrow)S.nodes[i]={t:now()+d.regrow};S.stats.gathered+=got;try{if(typeof ENV.spend==='function')ENV.spend(d.hours)}catch(e){}
 emit('craft.gathered',{id:d.raw,n:got});return{ok:1,n:got,text:`You gather ${got} ${ITEM[d.raw].name.toLowerCase()}.`+(got<k?' That is all you can carry.':'')}}
// ---- workshops and jobs ----
const jobsHere=ws=>S.jobs.filter(j=>j.ws===ws);
const tradeHere=w=>safe(()=>ENV.hasTrade?ENV.hasTrade(w.jobs):w.jobs.some(j=>gv('jobN')(j)>0),false);
const wsOpen=id=>{const w=WS[id];if(!w)return false;if(ENV.wsOpen)return ENV.wsOpen(id);return w.gate===0||tradeHere(w)||pop()>=w.gate};
function handFor(w,k){return ENV.hands?ENV.hands(w.jobs,k):safe(()=>{const as=gv('agents').filter(a=>!a.kid&&w.jobs.includes(a.job));return as.length?as[(k*7+day())%as.length]:null},null)}
function skillMult(a,k){return .9+.35*hsh(seed(),(a&&a.id!=null?a.id:k)|0,hs('hand'),95)}   // hired hands: 0.9 to 1.25 by skill
function recipeStatus(r,where){if(where==='own'){if(!S.plot)return{ok:0,why:'You have no plot yet.'};const L=lvl(WS[r.ws].line);if(L<r.min)return{ok:0,why:`Needs ${LVL[r.min]} ${LINES[WS[r.ws].line]} (you are ${LVL[L]}).`};return{ok:1}}
 const w=WS[r.ws];if(!w)return{ok:0,why:'No such workshop.'};if(!wsOpen(r.ws))return{ok:0,why:`${w.name} is not open in town yet.`};
 if(lvl(w.line)<r.min)return{ok:0,why:`Needs ${LVL[r.min]} ${LINES[w.line]} (you are ${LVL[lvl(w.line)]}).`};return{ok:1}}
function ownBench(r){return{id:'own',name:'Your plot bench',line:WS[r.ws].line,till:null,jobs:[],gate:0,rent:cfg.plotRent}}
function plan(rid,qty,hire,where){const r=RBY[rid];if(!r)return{ok:0,why:'Unknown recipe.'};qty=Math.max(1,qty|0);const own=where==='own';if(own)hire=0;const st=recipeStatus(r,own?'own':null);if(!st.ok)return st;const w=own?ownBench(r):WS[r.ws],L=lvl(WS[r.ws].line);
 const toolHave=!!r.tool&&has(r.tool);let hours=r.hours*qty*(1-.1*clamp(L-r.min,0,3));if(toolHave)hours*=cfg.toolSpeed;hours=Math.max(.25,Math.round(hours*4)/4);
 const crewN=r.crew;      // hired hands: the base time. Alone: you take 0.9 x crew as long
 const hrs=Math.max(.25,Math.round((hire?hours:hours*crewN*.9)*4)/4);
 const hands=hire?crewN-1:0,wageEach=(cfg.hand[w.id]||8)/8*hrs;const rent=w.rent*hrs;
 const needs=r.inp.map(i=>({id:i.id,n:i.n*qty,have:count(S.inv,i.id)})),short=needs.filter(x=>x.have<x.n);
 return{ok:1,r,w,qty,hours:hrs,hire:!!hire,hands,wageEach:+wageEach.toFixed(2),rent:+rent.toFixed(2),needs,short,toolHave,toolNote:r.tool&&!toolHave?`${ITEM[r.tool].name} in your pack makes it ${Math.round((1-cfg.toolSpeed)*100)} percent quicker.`:''}}
function start(rid,qty,hire,where){const p=plan(rid,qty,hire,where);if(!p.ok)return p;if(p.short.length)return{ok:0,why:'You are short of '+p.short.map(x=>`${x.n-x.have} ${ITEM[x.id].name.toLowerCase()}`).join(', ')+'.'};
 if(jobsHere(p.w.id).length)return{ok:0,why:`Your ${p.w.name} bench is busy.`};if(S.jobs.length>=5)return{ok:0,why:'You have five jobs going already. Collect one first.'};
 const E=EC_(),P=playerP(),cost=p.rent+p.wageEach*p.hands;if(E&&P&&P.v<cost*DR())return{ok:0,why:`That costs ${fmt(cost)} in rent and hands. You have ${fmt(P.v/DR())}.`};
 // pay rent and wages (coin moves only through pay)
 if(E&&P){const till=p.w.till&&E.till&&E.till[p.w.till]||E.hearth;if(p.rent>0)payf(P,till,Math.round(p.rent*DR()),'Bench rent: '+p.w.name,0);
  for(let h=0;h<p.hands;h++){const a=handFor(p.w,h);const td=Math.round(p.wageEach*skillMult(a,h)*DR());payf(P,a||E.hearth,td,'Hired hand',0)}}
 const taken=[];for(const i of p.r.inp){const g=take(i.id,i.n*p.qty,0);if(!g)return{ok:0,why:'Something went missing from your pack.'};taken.push([i.id,g])}
 // outputs are decided now from the seed so a reload gives the same result: yield bonus for skill above the recipe, "fine" quality chance
 const L=lvl(p.w.line),over=Math.max(0,L-p.r.min),out=[];S.seq++;
 for(const o of p.r.out){let n=o.n*p.qty,fine=0;for(let b=0;b<p.qty;b++){if(over&&hsh(seed(),S.seq,hs(o.id)+b,96)<.15*over)n++;if(hsh(seed(),S.seq,hs(o.id)+b,97)<.08+.12*over)fine++}
  out.push({id:o.id,n,fine:Math.min(fine,n)})}
 const job={id:S.seq,rid:p.r.id,qty:p.qty,ws:p.w.id,t0:+now().toFixed(2),t1:+(now()+p.hours).toFixed(2),out,hire:p.hire?1:0};S.jobs.push(job);emit('craft.started',{rid,qty});
 return{ok:1,job,text:`You start ${p.r.name.toLowerCase()} at the ${p.w.name}. It will be ready in about ${p.hours} hours.`}}
const ready=j=>now()>=j.t1;
function collect(jid){const j=S.jobs.find(x=>x.id===jid);if(!j)return{ok:0,why:'No such job.'};if(!ready(j))return{ok:0,why:`Not finished. About ${Math.ceil(j.t1-now())} hours to go.`};
 let moved=0,left=0;for(const o of j.out){if(o.n<=0)continue;const fineN=Math.min(o.fine,o.n),std=o.n-fineN;let a=0;if(std)a+=add(o.id,std,0);if(fineN)a+=add(o.id,fineN,1);moved+=a;
  // what did not fit stays in the job
  const rest=o.n-a;if(rest>0){o.fine=Math.max(0,o.fine-Math.max(0,fineN-Math.max(0,a-std)));o.n=rest;left+=rest}else{o.n=0;o.fine=0}}
 if(left>0)return{ok:1,partial:1,moved,text:`You take ${moved} and leave ${left} on the bench: you cannot carry more.`};
 const r=RBY[j.rid],w=WS[r.ws],L=lvl(w.line),full=L<=r.min?1:.4;S.jobs=S.jobs.filter(x=>x!==j);S.stats.crafted+=j.qty;addXp(w.line,Math.round(3*r.hours*j.qty*full));emit('craft.made',{rid:j.rid,qty:j.qty});
 return{ok:1,moved,text:`${r.name} is done. You collect ${moved} goods.`}}
// ---- the own workshop plot: buy a plot (paid to the Hearth Fund through pay), raise a bench there with extra carry ----
function plotSite(){const H=safe(()=>{const h=gv('home');return{x:h.office.x,z:h.office.z}},{x:14,z:-12});for(let k=0;k<40;k++){const a=hsh(seed(),k,hs('plot'),99)*Math.PI*2,r=24+hsh(seed(),k,hs('plot'),100)*18,x=+(H.x+Math.cos(a)*r).toFixed(1),z=+(H.z+Math.sin(a)*r).toFixed(1);if(landOk(x,z,0))return{x,z}}return null}
function canClaim(){if(S.plot)return{ok:0,why:'You have a plot already.'};if(pop()<cfg.plotMinPop)return{ok:0,why:`No plots are for sale until the town has ${cfg.plotMinPop} people.`};const pos=plotSite();if(!pos)return{ok:0,why:'No free ground for a plot yet.'};return{ok:1,x:pos.x,z:pos.z}}
function claimPlot(){const c=canClaim();if(!c.ok)return c;const E=EC_(),P=playerP(),cost=cfg.plotCost;if(E&&P&&P.v<cost*DR())return{ok:0,why:`A plot costs ${fmt(cost)}. You have ${fmt(P.v/DR())}.`};
 if(E&&P)payf(P,E.hearth,Math.round(cost*DR()),'Workshop plot',0);
 S.plot={x:c.x,z:c.z,t:now()};addXp('trade',2);emit('craft.plot',{x:c.x,z:c.z});return{ok:1,text:`You claim a plot at ${c.x}, ${c.z} and raise a bench there. It carries ${cfg.plotCap} kg more.`}}
// ---- the notice board: commissions from townsfolk and the Court ----
const courtOn=()=>ENV.courtOn!==undefined?ENV.courtOn:safe(()=>!!gv('COURT'),false);
const royal=()=>ENV.royal!==undefined?ENV.royal:safe(()=>gv('COURT').royalSits(),false);
function reachable(){const out=[];for(const r of REC){const w=WS[r.ws];if(!w||!wsOpen(r.ws)||lvl(w.line)+1<r.min)continue;for(const o of r.out)if(ITEM[o.id]&&ITEM[o.id].cat!=='raw')out.push({id:o.id,r})}return out}
function clients(){return ENV.clients?ENV.clients():safe(()=>gv('agents').filter(a=>!a.kid&&a.name&&(a.coin||0)>0),[])}
function makeCommission(d){const R=reachable();if(!R.length)return null;const rn=k=>hsh(seed(),d,S.bseq,k);const court=courtOn()&&rn(1)<(royal()?.45:.2);
 const pool=R.filter(x=>{const t=ITEM[x.id].tier;return court?t>=2&&(t<=3||royal()):t<=3&&ITEM[x.id].kg<=12}),use=pool.length?pool:R.filter(x=>ITEM[x.id].tier<=2);if(!use.length)return null;
 const pick=use[Math.floor(rn(2)*use.length)],it=ITEM[pick.id],maxN=Math.max(1,Math.floor(30/Math.max(.1,it.kg))),per=Math.max(1,pick.r.out.find(o=>o.id===pick.id).n),n=Math.max(1,Math.min(maxN,Math.round(per*(1+Math.floor(rn(3)*3)))*(it.price<1?4:1)));
 const cs=clients();let who={name:'The Steward',court:1,id:-1};
 if(!court&&cs.length){const a=cs[Math.floor(rn(4)*cs.length)];who={name:a.name||a.n,court:0,id:a.id!=null?a.id:-2}}
 else if(court)who={name:royal()?'The Crown':'The Court clerk',court:1,id:-1};
 const pr=cfg.premium,base=it.price*n,reward=+(base*(pr[0]+(pr[1]-pr[0])*rn(5))*(court?cfg.courtPremium:1)).toFixed(1);
 if(!court&&who.id>=-1){const a=cs.find(x=>(x.name||x.n)===who.name);if(a&&(a.coin||0)<reward*DR())who={name:'The Steward',court:1,id:-1}}
 return{id:++S.bseq,client:who.name,court:who.court,item:pick.id,n,mf:it.shelf?.6:0,reward,due:d+cfg.dueMin+Math.floor(rn(6)*cfg.dueSpan),made:d}}
function boardDay(){const d=day();S.board=S.board.filter(c=>c.due>=d);let g=0;while(S.board.length<cfg.board&&g++<2){if(hsh(seed(),d,S.bseq,98)>=cfg.boardChance){S.bseq++;continue}const c=makeCommission(d);if(!c)break;S.board.push(c)}}
function deliver(cid){const c=S.board.find(x=>x.id===cid);if(!c)return{ok:0,why:'That order is gone.'};const E=EC_(),P=playerP();if(!E||!P)return{ok:0,why:'No coin to pay with yet.'};
 if(count(S.inv,c.item,c.mf)<c.n)return{ok:0,why:`You need ${c.n} ${ITEM[c.item].name.toLowerCase()}${c.mf?' (fresh)':''}. You have ${count(S.inv,c.item,c.mf)}.`};
 const td=Math.round(c.reward*DR());let from=c.court?E.chest:null;if(!from){const a=safe(()=>gv('agents').find(x=>(x.name||x.n)===c.client),null);from=a&&(a.coin||0)>=td?a:null}
 let paid=0;if(from)paid=payf(from,P,td,'Commission: '+ITEM[c.item].name,c.court?1:0);if(paid<td)paid+=payf(E.hearth,P,td-paid,'Commission topped up',1);
 take(c.item,c.n,c.mf);const early=c.due-day()>=(c.due-c.made)*cfg.restPct;let bonus=0;if(early&&!c.court){bonus=Math.round(td*cfg.earlyBonus);if(bonus)payf(E.hearth,P,bonus,'Early delivery',1)}
 S.board=S.board.filter(x=>x!==c);S.stats.commissions++;S.stats.earned+=(paid+bonus)/DR();addXp('trade',Math.max(2,Math.round(c.reward/10)));emit('craft.commission',{id:c.id,court:c.court,client:c.client,item:c.item,n:c.n});
 return{ok:1,text:`${c.client} takes the ${c.n} ${ITEM[c.item].name.toLowerCase()} and pays ${fmt((paid+bonus)/DR())}.`+(bonus?' Early, so a little extra.':'')}}
// ---- events from other systems (famine, windfall, caravans): price multiplier on an item id or category for some days ----
function event(sel,m,days,why){S.ev.push({sel,mult:m,until:day()+Math.max(1,days|0),why:why||''});emit('craft.event',{sel,mult:m,days})}
// ---- the day ----
function spoilPack(){let lost=0;for(const box of[S.inv,S.stash])for(const id in box){if(!ITEM[id].shelf)continue;const keep=[];for(const l of box[id]){if(fresh(id,l)<=0)lost+=l.n;else keep.push(l)}if(keep.length)box[id]=keep;else delete box[id]}
 if(lost){S.stats.spoiled+=lost;log(`${lost} of your goods have spoiled.`)}return lost}
function dawn(){const d=day();if(d===S.lastDay)return;S.lastDay=d;S.ev=S.ev.filter(e=>e.until>d);for(const k in S.hag)if(!k.endsWith(':'+d))delete S.hag[k];spoilPack();boardDay();
 const E=EC_();if(E&&cfg.on){const buyers=safe(()=>gv('agents').filter(a=>!a.kid&&(a.coin||0)>0),[]);marketDay({day:d,DR:DR(),till:E.till.market||null,buyers,pay:payf})}}
// ---- save: every field optional so older and partial saves load ----
function save(){return{v:1,plot:S.plot,inv:S.inv,stash:S.stash,jobs:S.jobs,xp:S.xp,nodes:S.nodes,board:S.board,mk:S.mk,ev:S.ev,sold:S.sold,seq:S.seq,bseq:S.bseq,lastDay:S.lastDay,stats:S.stats,visits:S.visits}}
function load(d){d=d||{};const arr=(v)=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 const box=b=>{const o={};for(const id in obj(b))if(ITEM[id]){const L=arr(b[id]).filter(l=>l&&l.n>0).map(l=>({n:+l.n|0,t:+l.t||0,q:l.q|0}));if(L.length)o[id]=L}return o};
 S.inv=box(d.inv);S.stash=box(d.stash);S.mk=box(d.mk);S.jobs=arr(d.jobs).filter(j=>j&&RBY[j.rid]&&WS[j.ws]).map(j=>({id:j.id|0,rid:j.rid,qty:j.qty|0||1,ws:j.ws,t0:+j.t0||0,t1:+j.t1||0,out:arr(j.out).filter(o=>o&&ITEM[o.id]).map(o=>({id:o.id,n:o.n|0,fine:o.fine|0})),hire:j.hire|0}));
 S.xp=Object.assign({},obj(d.xp));S.nodes=obj(d.nodes);S.board=arr(d.board).filter(c=>c&&ITEM[c.item]).map(c=>({id:c.id|0,client:String(c.client||'The Steward'),court:c.court|0,item:c.item,n:c.n|0||1,mf:+c.mf||0,reward:+c.reward||0,due:c.due|0,made:c.made|0}));
 S.ev=arr(d.ev).filter(e=>e&&typeof e.mult==='number');S.sold=Object.assign({day:-1,v:0},obj(d.sold));S.seq=d.seq|0;S.bseq=d.bseq|0;S.lastDay=d.lastDay==null?-1:d.lastDay|0;S.stats=Object.assign({gathered:0,crafted:0,sold:0,earned:0,commissions:0,spoiled:0,haggleWon:0,haggleLost:0},obj(d.stats));S.visits=obj(d.visits);S.plot=d.plot&&typeof d.plot.x==='number'&&typeof d.plot.z==='number'?{x:+d.plot.x,z:+d.plot.z,t:+d.plot.t||0}:null;S.hag={}}
function reset(){load({});NODES=[]}
// ---- the book (parchment panel; key B) ----
const TABS=[['pack','Pack'],['craft','Craft'],['market','Market'],['board','Board'],['skills','Skills']];
const UI={tab:'pack',open:0,P:null,ws:null,rid:null,qty:1,hire:0,sel:null,where:'bench'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function css(){if(typeof document==='undefined'||document.getElementById('crcss'))return;const s=document.createElement('style');s.id='crcss';
 s.textContent='#cr{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,14,8,.45);font-family:Georgia,serif}#cr[hidden]{display:none}#cr .bk{background:#e8dcc0;color:#3a2a18;border:2px solid #7a5a34;border-radius:6px;padding:16px 20px;max-width:760px;width:94vw;max-height:88vh;overflow:auto;box-shadow:0 6px 30px #000a}#cr h2{margin:0 0 4px;font-size:22px}#cr .sub{opacity:.75;font-size:13px;margin-bottom:8px}#cr nav{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}#cr button{font:inherit;background:#d6c49c;color:#3a2a18;border:1px solid #7a5a34;border-radius:4px;padding:4px 10px;cursor:pointer}#cr button[aria-pressed=true]{background:#7a5a34;color:#f4ead2}#cr button:disabled{opacity:.45;cursor:default}#cr table{width:100%;border-collapse:collapse;font-size:14px}#cr td{padding:3px 6px;border-bottom:1px solid #b9a67c;vertical-align:top}#cr .msg{min-height:1.4em;margin-top:8px;font-style:italic}#cr .bar{height:8px;background:#b9a67c;border-radius:4px;margin:4px 0 8px}#cr .bar i{display:block;height:8px;background:#7a5a34;border-radius:4px}#cr .ft{margin-top:8px;font-size:12px;opacity:.6}#cr .acts{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap}';document.head.appendChild(s)}
const btn=(a,t,on,dis)=>`<button data-a="${esc(a)}"${on?' aria-pressed="true"':''}${dis?' disabled':''}>${esc(t)}</button>`;
const freshTxt=(id,l)=>ITEM[id].shelf?` (${Math.round(fresh(id,l)*100)}% fresh)`:'';
function packRows(box,stash){const rows=[];for(const id in box)for(const l of box[id])rows.push(`<tr><td>${esc(ITEM[id].name)}${l.q?' (fine)':''}${freshTxt(id,l)}</td><td>${l.n}</td><td>${(l.n*ITEM[id].kg).toFixed(1)} kg</td><td>${stash?btn('take:'+id,'Take 1'):btn('stash:'+id,'Stash 1')}</td></tr>`);return rows.join('')||'<tr><td colspan=4>Nothing.</td></tr>'}
function render(){const w=weight(),cap=capacity();let body='';
 if(UI.tab==='pack'){body=`<div>Carrying ${w.toFixed(1)} of ${cap} kg${speedMul()<1?' (slowing you)':''}.</div><div class="bar"><i style="width:${Math.min(100,w/cap*100)}%"></i></div><table>${packRows(S.inv,0)}</table><h3>Stash at the Hall</h3><table>${packRows(S.stash,1)}</table>`}
 else if(UI.tab==='craft'){const ws=Object.values(WS),cur=UI.ws||ws[0].id;UI.ws=cur;body=`<nav>${ws.map(x=>btn('ws:'+x.id,x.name,x.id===cur,!wsOpen(x.id))).join('')}</nav>`;
  const recs=REC.filter(r=>r.ws===cur);if(!UI.rid||!recs.some(r=>r.id===UI.rid))UI.rid=recs[0]&&recs[0].id;
  body+=`<table>${recs.map(r=>{const st=recipeStatus(r);return`<tr><td>${btn('rec:'+r.id,r.name,r.id===UI.rid,0)}</td><td>${r.inp.map(i=>i.n+' '+ITEM[i.id].name.toLowerCase()).join(', ')||'nothing'} → ${r.out.map(o=>o.n+' '+ITEM[o.id].name.toLowerCase()).join(', ')}</td><td>${r.hours} h · crew ${r.crew}${st.ok?'':' · '+esc(st.why)}</td></tr>`}).join('')}</table>`;
  body+=`<div class="acts">${S.plot?btn('where:bench','Hall bench',UI.where!=='own')+btn('where:own','Your plot bench',UI.where==='own'):btn('plot','Claim a plot ('+fmt(cfg.plotCost)+')',0,!canClaim().ok)}</div>`;
  const p=UI.rid&&plan(UI.rid,UI.qty,UI.hire,UI.where);if(p&&p.ok){body+=`<div class="acts">${btn('qty:-1','−')} ${p.qty} batch${p.qty>1?'es':''} ${btn('qty:1','+')} ${p.r.crew>1?btn('hire','Hire '+p.hands+' hand'+(p.hands===1?'':'s'),UI.hire):''}</div><div>${p.hours} hours · rent ${fmt(p.rent)}${p.hire?' · hands '+fmt(p.wageEach*p.hands):''}${p.short.length?' · short: '+p.short.map(x=>(x.n-x.have)+' '+ITEM[x.id].name.toLowerCase()).join(', '):''}</div>${p.toolNote?`<div>${esc(p.toolNote)}</div>`:''}<div class="acts">${btn('start','Start work',0,p.short.length>0)}</div>`}
  body+=`<h3>Under way</h3><table>${S.jobs.map(j=>`<tr><td>${esc(RBY[j.rid].name)} ×${j.qty}</td><td>${esc(WS[j.ws].name)}</td><td>${ready(j)?btn('collect:'+j.id,'Collect'):Math.ceil(j.t1-now())+' h left'}</td></tr>`).join('')||'<tr><td>Nothing on the benches.</td></tr>'}</table>`}
 else if(UI.tab==='market'){const rows=[];for(const id in S.inv){const n=count(S.inv,id),q=quote(id,n),m=mult(id),h=S.hag[haggleKey(id)];rows.push(`<tr><td>${esc(ITEM[id].name)} ×${n}</td><td>${Math.round(m*100)}%</td><td>${fmt(q.dr)}${q.hm>1?' (haggled)':''}</td><td>${btn('sell1:'+id,'Sell 1')} ${btn('sellall:'+id,'Sell all')} ${btn('hag:'+id,'Haggle',0,!!(h&&h.done))}</td></tr>`)}
  body=`<div>The market pays ${Math.round(cfg.sellShare*100)} percent of the posted price. Sold today: ${fmt(soldToday())} of ${fmt(dayCap())}. ${S.ev.length?'Now: '+S.ev.map(e=>esc(e.why||e.sel)+' ×'+e.mult).join(', ')+'.':''}</div><table><tr><td><b>Goods</b></td><td><b>Price now</b></td><td><b>You get</b></td><td></td></tr>${rows.join('')||'<tr><td colspan=4>Your pack is empty.</td></tr>'}</table>`}
 else if(UI.tab==='board'){body=`<table>${S.board.map(c=>`<tr><td><b>${esc(c.client)}</b>${c.court?' (Court)':''}</td><td>${c.n} ${esc(ITEM[c.item].name.toLowerCase())}${c.mf?' (fresh)':''}</td><td>${fmt(c.reward)} · by day ${c.due}</td><td>${btn('deliver:'+c.id,'Deliver',0,count(S.inv,c.item,c.mf)<c.n)}</td></tr>`).join('')||'<tr><td>The board is bare. Check at dawn.</td></tr>'}</table>`}
 else{body=`<table>${Object.keys(LINES).map(l=>`<tr><td>${LINES[l]}</td><td>${LVL[lvl(l)]}</td><td>${xpOf(l)} xp${lvl(l)<2?' / '+(lvl(l)?cfg.M:cfg.J):''}</td></tr>`).join('')}</table><div>Gathered ${S.stats.gathered}, made ${S.stats.crafted} batches, sold ${S.stats.sold} goods, ${S.stats.commissions} commissions, ${S.stats.spoiled} spoiled.</div>`}
 return`<div class="bk" role="document"><h2 id="crt">Your workbench</h2><div class="sub">Purse ${fmt((playerP()?playerP().v:0)/DR())}. Carrying ${w.toFixed(1)}/${cap} kg.</div><nav aria-label="Pages">${TABS.map((t,i)=>btn('tab:'+t[0],(i+1)+' '+t[1],UI.tab===t[0])).join('')}</nav>${body}<div class="msg" aria-live="polite">${esc(S.msg||'')}</div><div class="acts">${btn('close','Close')}</div><div class="ft">Keys: 1 to 5 turn pages · Esc or B closes</div></div>`}
function draw(){if(UI.P)UI.P.innerHTML=render()}
function run(a){const p=a.split(':');let r=null;
 if(p[0]==='tab')UI.tab=p[1];else if(p[0]==='close')return close();else if(p[0]==='ws'){UI.ws=p[1];UI.rid=null;UI.qty=1}else if(p[0]==='rec'){UI.rid=p[1];UI.qty=1}
 else if(p[0]==='qty')UI.qty=Math.max(1,UI.qty+ +p[1]);else if(p[0]==='hire')UI.hire=UI.hire?0:1;else if(p[0]==='start')r=start(UI.rid,UI.qty,UI.hire,UI.where==='own'?'own':null);else if(p[0]==='plot')r=claimPlot();else if(p[0]==='where'){if(p[1]==='own'&&!S.plot)r={ok:0,why:'Claim a plot first.'};else UI.where=p[1]==='own'?'own':'bench'}else if(p[0]==='collect')r=collect(+p[1]);
 else if(p[0]==='stash')stashMove(p[1],1,1);else if(p[0]==='take'){if(!stashMove(p[1],1,0))r={ok:0,why:'You cannot carry more.'}}
 else if(p[0]==='sell1')r=sell(p[1],1);else if(p[0]==='sellall')r=sell(p[1],1e9);else if(p[0]==='hag')r=haggle(p[1]);else if(p[0]==='deliver')r=deliver(+p[1]);
 if(r)S.msg=r.ok?(r.text||''):(r.why||'');else if(p[0]!=='close')S.msg='';draw()}
function ui(){if(typeof document==='undefined')return null;if(UI.P)return UI.P;css();const P=UI.P=document.createElement('div');P.id='cr';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-labelledby','crt');document.body.appendChild(P);
 P.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-a]');if(b&&!b.disabled)run(b.getAttribute('data-a'))});return P}
function open(tab){if(!ui())return null;if(tab)UI.tab=tab;UI.open=1;UI.P.hidden=false;S.msg='';draw();const b=UI.P.querySelector('button');b&&b.focus&&b.focus();return UI.P}
function close(){if(!UI.P||UI.P.hidden)return;UI.P.hidden=true;UI.open=0}
function key(e){if(typeof started!=='undefined'&&!started)return;const c=e.code;
 if(UI.open&&UI.P&&!UI.P.hidden){if(c==='Escape'||c==='KeyB'){e.preventDefault();e.stopImmediatePropagation();close();return}
  if(/^Digit[1-5]$/.test(c)){e.preventDefault();e.stopImmediatePropagation();UI.tab=TABS[+c[5]-1][0];S.msg='';draw();return}e.stopImmediatePropagation();return}
 if(c==='KeyB'&&e.type==='keydown'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA')return;e.preventDefault();e.stopImmediatePropagation();open()}}
// ---- wiring into the game closure ----
function benchPos(){if(ENV.pos)return ENV.pos();return safe(()=>{const h=gv('home');return{x:h.office.x+2.4,z:h.office.z,y:0,r:2.2}},{x:16,z:-12,y:0,r:2.2})}
function wire(){if(typeof addEventListener==='function')addEventListener('keydown',key,true);
 try{const O=gv('OORT');if(O&&O.on)O.on('dawn','crafting',dawn,{order:62});if(O&&O.save&&O.save.register)O.save.register('crafting',{version:1,order:63,save,load});
  if(O&&O.sub)O.sub('world.seeded',()=>{genNodes();place()});
  if(O&&O.sub)O.sub('save.resumed',()=>{genNodes();place()})}catch(e){}
 try{const A=gv('acts');if(A&&A.push)A.push({get x(){return benchPos().x},get z(){return benchPos().z},get y(){return benchPos().y||0},get r(){return benchPos().r},lab:()=>'Your workbench (B)',fn(){open();return'You clear a space on the bench.'}})}catch(e){}}
let placed=0;
function place(){if(placed||typeof gv('acts')==='undefined')return;placed=1;const A=gv('acts'),Hm=safe(()=>gv('H'),null),pu=safe(()=>gv('put'),null),hA=safe(()=>gv('hAt'),()=>0);
 const COL={clay:0x8a5a3a,pale_clay:0xcfc0a0,trunk:0x5a3a22,offcuts:0x7a5a32,ironwood:0x3a2a1a,cave_sand:0xd8c690,brass_ore:0xb08a3a,flax:0x8aa0c0,wool:0xeeeadc,hemp:0x9aae6a,wheat:0xd6b84a,tallow:0xe8dcb0,wax:0xe0b040,red_madder:0xa03a2a,blue_dye:0x2a4a8a,sawdust:0xc8aa70,fuel:0x6a4a2a,wick:0xcfc7a0,water:0x4a7ab0};
 for(const n of NODES){const y=safe(()=>hA(n.x,n.z),0);if(pu&&Hm)try{pu(Hm,n.x,y+.3,n.z,1.1,.6,1.1,COL[n.kind]||0x888888)}catch(e){}
  A.push({x:n.x,z:n.z,y,r:2.2,lab:()=>{const c=gatherCheck(n);return(c.ok?'Gather at the ':'The ')+n.def.name.toLowerCase()},fn(){const r=gather(n.i);return r.ok?r.text:r.why}})}}
function ringAct(){try{const A=gv('acts'),Z=safe(()=>gv('BZC'),{x:0,z:-66});A.push({get x(){return Z.x},get z(){return Z.z},r:20,lab:()=>ringOpen()?'Sell at the Market Ring (B, Market page)':'The Steward takes goods (B, Market page)',fn(){open('market');return'The factor lays out the day\'s prices.'}})}catch(e){}}
const SKILLS={haggle:'trade',trade:'trade',masonry:'masonry',carpentry:'carpentry',glass:'glass',brass:'brass',cloth:'cloth',food:'food',light:'light'};
const alias={price:id=>ITEM[id]?+(ITEM[id].price*mult(id)).toFixed(2):0,skill:n=>lvl(SKILLS[n]||n),inv:{add:(id,n,q)=>add(id,n,q),take:(id,n)=>take(id,n,0),count:id=>count(S.inv,id),get weight(){return weight()},get capacity(){return capacity()}}};
return Object.assign({UI,alias,cfg,ENV,S,ITEM,REC,RBY,WS,NODEDEF,LINES,LVL,hsh,lvl,xpOf,addXp,add,take,count,has,weight,capacity,speedMul,stashMove,mult,quote,sell,haggle,marketDay,genNodes,gather,gatherCheck,plan,start,collect,claimPlot,canClaim,plotSite,ready,makeCommission,boardDay,deliver,event,dawn,spoilPack,save,load,reset,open,close,draw,render,run,key,wire,ringAct,fresh,now,wsOpen,inSeason,nodes:()=>NODES,skillMult},{price:alias.price,skill:alias.skill,inv:alias.inv})})();
if(typeof module!=='undefined'&&module.exports)module.exports=CRAFT;
else if(typeof window!=='undefined'){window.__CRAFT=CRAFT;try{CRAFT.wire();CRAFT.ringAct()}catch(e){}}
