// ---------- NPC daily routines, third slice: dynamic days (market days, payday, season, weather, rest-day outings, errands, neighbour visits) ----------
// Layered on routines.js and routines2.js (RT must exist; inline right after routines2's wiring). Inside the game closure it declares R3 and chains
// RT.cfg.slotHook. Under node it is module.exports(RT) -> R3 (pure part, used by routines3.test.js). No edit to routines.js or routines2.js.
//
// Forest (4 Dec 2026): "more dynamic routines" for the main game's townsfolk. Rules kept: purposeful walks only (every change is a new hourly
// slot that routines.js walks to along the game's own routes; no jitter), every choice is hash(seed, personId, day, hour, salt), never Math.random,
// no day-number triggers (the market weekday and payday are derived from the world seed), one walker per house is untouched.
//
//  1. MARKET DAYS   A full market on one weekday and a half market three days on (weekday picked by the world seed). Merchants man their stalls all
//                   day, farmers and bakers carry produce and bread to the market, idle townsfolk drift to browse, lunch moves to the stalls.
//  2. PAYDAY        One weekday a week (seed-derived) builders, quarriers, farmers and merchants stop at the tavern on the way home, and the
//                   evening pull toward the tavern is stronger.
//  3. EVENINGS      The one free evening hour becomes a seeded choice among tavern, plaza, a neighbour's step, a night in, the Still Pool bench, the
//                   cave mouth, the Tower view or the library. Weights follow the season (winter: hearth and tavern, summer: plaza, steps, views),
//                   the weather (rain: tavern, home, temple, never the cave mouth), snow, trait, and trade. Spring and summer evenings run an hour late.
//  4. LUNCH         Where a person eats at noon varies by day: tavern, the market stalls, home, or where they work.
//  5. REST DAYS     On a person's rest day (template D, not a festival) the afternoon becomes one seeded outing: stay with the table, a view walk, a day
//                   of visiting, a day at home, or a day at the market.
//  6. ERRANDS       Merchants, scholars and court staff now and then leave their post for an hour on a small errand (bakery, workshop, gate, temple,
//                   Tower), and the afternoon siesta can become an errand or a visit.
//  7. NEIGHBOURS    Each cluster of houses has a "step of the night" (one house, seeded by the day). People who choose a visit go to it and stand
//                   about talking; the house's own people sit out front. Emergent, no pairing table.
//  8. SEASON        Winter lie-ins, a hot-afternoon siesta, seasonal evening weights, dusk hour by season.
// Every number is a tuning guess (TG).
const R3f=function(RT){
const hsh=RT.hsh,PI=Math.PI;
const cfg3={on:true,market:true,payday:true,evening:true,lunch:true,rest:true,errands:true,visits:true,season:true,weather:true,
 cell:30,                     // m: houses within a cell share a "step of the night"
 paydayP:.55,errandP:.07,lieinP:.55,
 dusk:{winter:17,spring:19,summer:21,autumn:18}};
const S3={ctx:null,cells:null,cellN:-1,cellOf:new Map(),stat:{}};
const seed=()=>RT.state.ctx&&RT.state.ctx.seed?RT.state.ctx.seed()|0:20261126;
const bump=k=>{S3.stat[k]=(S3.stat[k]||0)+1};
// ============================ calendar (all derived from the seed, no day-number triggers) ============================
const dowOf=day=>(((day-1)%7)+7)%7;
const mktDow=sd=>Math.floor(hsh(sd,7001)*7);
function mktDay(sd,day){const d=dowOf(day),m=mktDow(sd);return d===m?2:d===(m+3)%7?1:0}        // 2 full market, 1 half market, 0 none
const isPayday=(sd,day)=>dowOf(day)===(mktDow(sd)+5)%7;
const seasonOf=m=>m===11||m<=1?'winter':m<=4?'spring':m<=7?'summer':'autumn';
// ============================ weights ============================
const BASE_EVE={N:1.0,Z:.9,U:.6,H:.5,T:.3,V:.25,W:.12,L:.1};
const BASE_DAY={K:1.0,Z:.6,U:.4,H:.6,T:.3,V:.4,W:.25,G:.2,E:.5,L:.15};
const SEA={N:{winter:1.5,spring:1,summer:.9,autumn:1.2},Z:{winter:.5,spring:1.1,summer:1.3,autumn:.8},H:{winter:1.8,spring:.8,summer:.6,autumn:1.1},
 U:{winter:.4,spring:1,summer:1.5,autumn:.9},V:{winter:.1,spring:1.6,summer:2.2,autumn:.9},W:{winter:.1,spring:1.2,summer:1.5,autumn:.8},
 T:{winter:1,spring:1,summer:1,autumn:1},L:{winter:1.4,spring:.9,summer:.6,autumn:1.2},K:{winter:.7,spring:1.1,summer:1.2,autumn:1.3},G:{winter:.3,spring:1,summer:1.1,autumn:.8},E:{winter:.7,spring:1.2,summer:1,autumn:1}};
const WET={N:1.4,Z:.15,H:1.6,U:.2,V:.1,W:.05,T:1.3,L:1.3,K:.3,G:.1,E:.5};     // rain
const SNOW={Z:.5,V:.3,W:.3,U:.5,K:.6,G:.4};
const HOT={H:2.2,T:1.6,Z:.4,V:.5,K:.6,W:.5,G:.5};                              // summer afternoon
const TM={U:{Gossipy:1.8,Cheerful:1.4,Kind:1.3,Shy:.4,'Hard worker':.6,Grumpy:.6,Loyal:1.2},L:{Curious:1.8,Melancholic:1.3,Pious:1.1},
 W:{Romantic:1.8,Curious:1.4,Melancholic:1.3},E:{Curious:1.3,Forgetful:.7,'Hard worker':1.2,Lazy:.6},G:{Curious:1.6,Brave:1.3},N:{Cheerful:1.2,Grumpy:.9}};
const KEYTR={N:'N',Z:'Z',K:'K',H:'H',T:'bench',V:'scenic'};          // routines.js trait-score keys
function tm(P,key){let m=1;for(const k of P.traits){const T=RT.TRAITS[k];if(!T)continue;const kk=KEYTR[key];if(kk&&T.s&&T.s[kk])m*=T.s[kk];if(key==='V'&&T.s&&T.s.V)m*=T.s.V;if(TM[key]&&TM[key][T.n])m*=TM[key][T.n]}return m}
const CLS_TRADE={bld:'N',qs:'N',fm:'N'};                               // trades that get the payday pull
// trade weights: who likes which evening (a scholar the library, a baker an early night, a warden the gate)
function tradeMul(P,key,mode){const c=P.cls;
 if(c==='sc'&&key==='L')return 4;if(c==='sc'&&key==='W')return 1.6;if(c==='wd'&&key==='G')return 2.2;if(c==='wd'&&key==='N')return 1.2;
 if(c==='mc'&&key==='K')return 1.3;if(c==='fm'&&key==='H')return 1.2;if(c==='bld'&&key==='N')return 1.2;if(c==='ct'&&key==='W')return 1.8;return 1}
// ============================ slot specs ============================
const SPEC={N:{act:'social',loc:'N',label:'Social at the tavern'},Z:{act:'social',loc:'Z',label:'Social at the plaza'},U:{act:'social',loc:'U',label:"Gathering on a neighbour's step"},
 H:{act:'rest',loc:'H',label:'A quiet evening in'},T:{act:'rest',loc:'T',label:'A quiet bench at the Still Pool'},V:{act:'rest',loc:'V',label:'A walk to the cave mouth'},
 W:{act:'rest',loc:'W',label:'Looking out from the Tower'},L:{act:'rest',loc:'L',label:'Reading in the library'},K:{act:'market',loc:'K',label:'Browsing the market'},
 G:{act:'idle',loc:'G',label:'Watching the gate'}};
const ERR={mc:[['B','the bakery',.4],['X','the workshop',.3],['G','the gate for a delivery',.3]],sc:[['T','the temple for candles',.5],['B','the bakery',.2],['W','the Tower',.3]],
 ct:[['G','the gate with a message',.4],['T','the temple',.3],['W','the Tower',.3]],_:[['B','the bakery',.4],['K','the market',.3],['T','the temple',.3]]};
function errandSlot(P,r,tpl){const L=ERR[P.cls]||ERR._;let t=0;for(const e of L)t+=e[2];let x=r*t,pick=L[L.length-1];for(const e of L){x-=e[2];if(x<=0){pick=e;break}}
 return{act:'browse',loc:pick[0],label:'Errand to '+pick[1],why:'errand',tpl}}
function pickW(cs,r){let t=0;for(const c of cs)t+=c.u;let x=r*t;for(const c of cs){x-=c.u;if(x<=0)return c}return cs[cs.length-1]}
// ============================ the environment for a slot ============================
function envOf(W){const c=RT.state.ctx,e=(c&&c.env&&c.env())||{},month=e.month==null?4:e.month,season=seasonOf(month),sd=seed();
 const rain=!!W.rain,snow=!!e.snow,hour=W.hour,hot=season==='summer'&&!rain&&hour>=12&&hour<=16;
 return{sd,month,season,rain,snow,hot,hour,day:W.day,mkt:cfg3.market?mktDay(sd,W.day):0,pay:cfg3.payday&&isPayday(sd,W.day),dusk:cfg3.dusk[season]}}
function cands(P,E,base,tab,mode){const out=[];
 for(const k in tab){let u=tab[k];if(!u)continue;
  if(cfg3.season)u*=(SEA[k]&&SEA[k][E.season])||1;
  if(cfg3.weather){if(E.rain)u*=WET[k]||1;if(E.snow)u*=SNOW[k]||1;if(E.hot)u*=HOT[k]||1}
  u*=tm(P,k)*tradeMul(P,k,mode);
  if(k==='U'&&!cfg3.visits)continue;
  if(k==='K')u*=E.mkt===2?3:E.mkt===1?1.8:(mode==='eve'?0:.5);
  if(k==='N'&&E.pay&&CLS_TRADE[P.cls])u*=2.2;
  if(k==='E'&&!cfg3.errands)continue;
  if(u>0)out.push({k,u})}
 return out}
function specOf(k,P,r,tpl,why,E){if(k==='E')return errandSlot(P,r,tpl);const s=Object.assign({},SPEC[k]);s.why=why;s.tpl=tpl;
 if(k==='H'&&E.hour<17){s.act='idle';s.label='Pottering about at home'}
 if(k==='U'&&E.hour<17)s.label='Visiting the neighbours';
 if(k==='N')s.label=E.pay?'Payday round at the tavern':s.label;
 if(k==='K')s.label=E.mkt===2?'Market day, browsing the stalls':E.mkt===1?'The small market, browsing':s.label;
 return s}
// the main reason a chosen key beat the usual (shown in the hover card)
function whyOf(k,E,mode){if(k==='N'&&E.pay)return'payday';if(k==='K'&&E.mkt)return'market day';if(E.rain&&(k==='H'||k==='T'||k==='N'||k==='L'))return'rain';
 if(E.hot&&(k==='H'||k==='T'))return'the heat';if(k==='U')return'neighbours';if(mode==='eve')return E.season+' evening';return'a free hour'}
// ============================ the adjuster (pure given RT state): returns a replacement slot or null ============================
const PROT={sleep:1,pray:1,shop:1};
function adjust(a,R,slot,W){
 if(!cfg3.on||!R||!R.P||a.kid)return null;
 const P=R.P,hour=W.hour;if(slot.act==='shop'||PROT[slot.act]&&slot.act!=='sleep')return null;
 if(W.torrent||W.festival||slot.why==='torrent'||slot.why==='hunger'||slot.why==='shopping'||slot.why==='family'||slot.why==='festival')return null;
 const E=envOf(W),sd=E.sd,id=P.id,tpl=slot.tpl,wk=a.cls==='worker';
 // ---- 8. winter lie-in: a cold morning, a little longer in bed (the wake row becomes one more hour of sleep) ----
 if(cfg3.season&&slot.act==='wake'&&E.season==='winter'&&P.cls!=='bk'&&P.cls!=='kid'&&hsh(sd,id,7010,E.day)<cfg3.lieinP){bump('winter lie-in');return{act:'sleep',loc:'H',label:'A cold morning, a little longer in bed',why:'winter',tpl}}
 if(slot.act==='sleep')return null;
 // ---- 1. market day: trades go to market ----
 if(cfg3.market&&E.mkt){
  if(slot.act==='work'&&!wk&&P.cls==='mc'&&hour>=8&&hour<=17&&slot.loc!=='K'&&E.mkt===2){bump('market stall');return{act:'work',loc:'K',label:'Market day, minding the stall',why:'market day',tpl}}
  if(slot.act==='work'&&wk&&P.cls==='fm'&&hour>=9&&hour<=11&&hsh(sd,id,7020,E.day)<(E.mkt===2?.5:.25)){bump('market produce');return{act:'market',loc:'K',label:'Taking produce to the market',why:'market day',tpl}}
  if(slot.act==='work'&&wk&&P.cls==='bk'&&hour>=8&&hour<=9&&hsh(sd,id,7021,E.day)<.7){bump('market bread');return{act:'market',loc:'K',label:'Selling bread at the market',why:'market day',tpl}}}
 // ---- 2. payday: stop at the tavern on the way home ----
 if(cfg3.payday&&E.pay&&CLS_TRADE[P.cls]&&hour===17&&slot.act==='walk'&&slot.loc==='H'&&hsh(sd,id,7030,E.day)<cfg3.paydayP*tm(P,'N')){bump('payday');return{act:'social',loc:'N',label:'Payday, a cup at the tavern',why:'payday',tpl}}
 // ---- 4. lunch place varies ----
 if(cfg3.lunch&&slot.act==='meal'&&slot.loc==='N'){
  const o=[{k:'N',u:1*(E.season==='winter'?1.3:1)*(E.rain?1.4:1)},{k:'K',u:.35*(E.mkt===2?3:E.mkt===1?1.8:.5)*(E.rain?.2:1)},{k:'H',u:.3*(E.rain?1.5:1)},
   {k:'S',u:wk?.3:0}];
  const c=pickW(o.filter(x=>x.u>0),hsh(sd,id,7040,E.day));
  if(c.k==='N')return null;bump('lunch '+c.k);
  if(c.k==='K')return{act:'meal',loc:'K',label:E.mkt?'Lunch from the market stalls':'Lunch at the market',why:E.mkt?'market day':'a change',tpl};
  if(c.k==='H')return{act:'meal',loc:'H',label:'Lunch at home',why:E.rain?'rain':'a change',tpl};
  return{act:'meal',loc:P.cls==='bld'?'S':P.cls==='fm'?'F':'Y',label:'Lunch where they work',why:'a change',tpl}}
 // ---- 3. evening: the free hour(s) after supper ----
 if(cfg3.evening&&(slot.act==='social')&&hour>=19&&P.cls!=='bk'&&tpl!=='D'){
  const cs=cands(P,E,slot,BASE_EVE,'eve');if(!cs.length)return null;const c=pickW(cs,hsh(sd,id,7050,E.day));
  if(c.k===(slot.loc==='N'?'N':slot.loc==='Z'?'Z':'')&&slot.why!=='utility'){return null}
  bump('evening '+c.k);return specOf(c.k,P,0,tpl,whyOf(c.k,E,'eve'),E)}
 // extended dusk: a spring or summer evening runs an hour late for those who chose to stay out
 if(cfg3.evening&&slot.act==='walk'&&slot.loc==='H'&&hour===21&&E.dusk>=19&&!E.rain&&P.cls!=='bk'&&P.cls!=='wd'&&P.cls!=='kid'&&tpl!=='D'){
  const cs=cands(P,E,slot,BASE_EVE,'eve');if(!cs.length)return null;const c=pickW(cs,hsh(sd,id,7050,E.day));
  if(c.k==='H'||c.k==='N'&&E.season==='spring')return null;bump('late evening '+c.k);return specOf(c.k,P,0,tpl,whyOf(c.k,E,'eve'),E)}
 // ---- 5. rest day: the afternoon is one seeded outing ----
 if(cfg3.rest&&tpl==='D'&&hour>=10&&hour<=16&&hour!==12&&P.cls!=='kid'){
  const o=[{k:'town',u:1},{k:'view',u:.5*(SEA.V[E.season])*(E.rain?.15:1)*(E.snow?.4:1)},{k:'visit',u:.5*SEA.U[E.season]*(E.rain?.2:1)*(cfg3.visits?1:0)},
   {k:'home',u:.4*SEA.H[E.season]*(E.rain?1.6:1)},{k:'market',u:E.mkt===2?2.5:E.mkt===1?1.2:0}].filter(x=>x.u>0);
  const c=pickW(o,hsh(sd,id,7060,E.day));if(c.k==='town')return null;bump('rest '+c.k);
  const why='rest day';
  if(c.k==='view'){if(hour<=11)return{act:'rest',loc:'V',label:'A morning walk to the cave mouth',why,tpl};
   if(hour<=14)return{act:'idle',loc:hsh(sd,id,7061,E.day)<.5?'W':'G',label:'Out to see the view',why,tpl};return{act:'rest',loc:'T',label:'A quiet bench at the Still Pool',why,tpl}}
  if(c.k==='visit'){if(hour<=11)return{act:'idle',loc:'H',label:'Pottering about at home',why,tpl};return{act:'social',loc:'U',label:'Visiting the neighbours',why:'neighbours',tpl}}
  if(c.k==='home')return{act:hour>=15?'rest':'idle',loc:'H',label:'A day at home',why,tpl};
  return{act:'market',loc:'K',label:'A day at the market',why:'market day',tpl}}
 // ---- 6. errands from a post, and the afternoon siesta as a free hour ----
 if(cfg3.errands&&slot.act==='work'&&!wk&&(P.cls==='mc'||P.cls==='sc'||P.cls==='ct')&&(hour===10||hour===11||hour===14||hour===15)&&
  hsh(sd,id,7070,E.day*24+hour)<cfg3.errandP*tm(P,'E')){bump('errand post');return errandSlot(P,hsh(sd,id,7071,E.day*24+hour),tpl)}
 if(cfg3.rest&&slot.act==='rest'&&slot.loc==='H'&&hour>=13&&hour<=15&&P.cls!=='bk'&&P.cls!=='kid'&&tpl!=='D'){
  const tab=Object.assign({},BASE_DAY,{H:1.3});const cs=cands(P,E,slot,tab,'day');if(!cs.length)return null;
  const c=pickW(cs,hsh(sd,id,7080,E.day));if(c.k==='H')return null;bump('siesta '+c.k);
  return specOf(c.k,P,hsh(sd,id,7081,E.day),tpl,whyOf(c.k,E,'day'),E)}
 return null}
// ============================ neighbours: the step of the night ============================
function homes(){const c=RT.state.ctx;return c&&c.homes?c.homes():[]}
const cellKey=(x,z)=>Math.floor(x/cfg3.cell)+','+Math.floor(z/cfg3.cell);
function cellsBuild(){const hs=homes();if(hs.length===S3.cellN&&S3.cells)return S3.cells;S3.cellN=hs.length;const m=new Map();
 for(let i=0;i<hs.length;i++){const k=cellKey(hs[i].x,hs[i].z);let L=m.get(k);if(!L){L=[];m.set(k,L)}L.push(i)}
 S3.cells=m;return m}
function stoopFor(a,R){const hs=homes();if(!hs.length)return null;
 const hp=(RT.cfg.places.H&&RT.cfg.places.H(a,R))||R.home;if(!hp||hp.x===undefined)return null;
 const L=cellsBuild().get(cellKey(hp.x,hp.z));if(!L||!L.length)return null;
 const W=RT.state.W,day=W&&W.day||1,half=(R.hour|0)>=17?1:0,sd=seed();
 let h=0;for(const ch of cellKey(hp.x,hp.z))h=(h*31+ch.charCodeAt(0))|0;
 const host=hs[L[Math.floor(hsh(sd,h,day*2+half,7300)*L.length)]];
 const r=1+hsh(sd,a.rtid||0,7301,day*2+half)*2.2,an=hsh(sd,a.rtid||0,7302,day*2+half)*PI*2;
 return{x:host.x+Math.cos(an)*r,z:host.z+Math.sin(an)*r}}
// ============================ install ============================
function install(ctx){S3.ctx=ctx;const prev=RT.cfg.slotHook;
 RT.cfg.slotHook=(a,R,slot,W)=>{const b=prev?prev(a,R,slot,W):null;const cur=b||slot;let r=null;try{r=adjust(a,R,cur,W)}catch(e){r=null}return r||b};
 const pU=RT.cfg.places.U;RT.cfg.places.U=(a,R)=>stoopFor(a,R)||(pU&&pU(a,R))||null;
 if(ctx&&ctx.ring){const pK=RT.cfg.places.K,g=ctx.ring;RT.cfg.places.K=(a,R)=>{const an=hsh(seed(),a.rtid||0,7500)*PI*2,r=g.r0+hsh(seed(),a.rtid||0,7501)*(g.r1-g.r0);return{x:g.x+Math.cos(an)*r,z:g.z+Math.sin(an)*r}}}   // market and the tavern fallback stand round the basin, never in it
 if(ctx&&ctx.tavern){const pN=RT.cfg.places.N;RT.cfg.places.N=(a,R)=>{const t=ctx.tavern(a);return t||(pN&&pN(a,R))||null}}
 return R3}
const R3={cfg:cfg3,S:S3,install,adjust,envOf,mktDay,mktDow,isPayday,seasonOf,dowOf,stoopFor,cands,
 reset(){S3.cells=null;S3.cellN=-1;S3.stat={}}};
return R3};
if(typeof module!=='undefined')module.exports=R3f;
// ---- game wiring (only when inlined in the game closure after routines2; skipped under node) ----
if(typeof RT!=='undefined'&&typeof R2!=='undefined'&&typeof wTick==='function'&&typeof OORT!=='undefined'){
 var R3=R3f(RT);
 R3.install({ring:{x:0,z:-66,r0:6.4,r1:10.5},env:()=>{const u=OORT.seasons&&OORT.seasons.u||{},w=OORT.weather||{};return{month:u.month==null?4:u.month,snow:(u.snow||0)>.3||!!w.snow}},
  tavern:a=>{const L=lots.find(l=>l.done&&/tavern|\binn\b|alehouse|brass fish/i.test((l.name||'')+' '+(l.kind||'')));return L?{x:L.x+Math.sin(L.rot||0)*((L.rad||3)+1.4)+(RT.hsh(WORLD_SEED,a.rtid||0,7400)-.5)*2.4,z:L.z+Math.cos(L.rot||0)*((L.rad||3)+1.4)+(RT.hsh(WORLD_SEED,a.rtid||0,7401)-.5)*1.6}:null}});
 window.__RT3=R3}
