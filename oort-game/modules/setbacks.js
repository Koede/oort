// ---------- Setbacks: famine, bankruptcy, raids that change tactics, deaths and memorials, always a rescue ----------
// Forest, 27 Nov 2026: setbacks hurt but never end the game; townsfolk can die (age, famine, raids) and get a memorial, promoted people keep their story;
// raiders against a strong town change tactics (theft, smuggling, sabotage); warnings are vague signs that can be misread; systems chain (weather, harvest,
// prices, mood); causes are logged for the Steward ledger and townsfolk. Inline AFTER stories.js, court.js, grain.js (see setbacks.ADOPT.md). Runs headless under node too.
// Randomness: hash of WORLD_SEED plus a stable id or a per-system counter, own stream per system. No day-number triggers (counters and state only). Every number is a tuning guess (TG).
const SETB=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={on:1,
 yearDays:24,spanMin:66,spanMax:92,elderShare:.12,         // notional years pass fast: one year per 24 dawns (TG)
 minPop:10,graceDawns:3,ageGap:5,ageChance:.3,              // no deaths under 10 people, none in the first 3 dawns after a load, at most one old-age death per 5 dawns
 perDay:2,flourLoaf:1.2,wheatLoaf:.8,leanDays:3,famineDays:.5,
 famineDeathStreak:6,famineDeathGap:4,famineDeathCap:2,autoFoodStreak:14,   // famine: only the frail may die, at most 2 an episode, relief arrives on its own by streak 14
 brokeDays:1,wageArrears:.7,brokeLeaveGap:3,autoCoinStreak:20,reliefFoodDays:6,reliefPayDays:10,repay:.05,repayAbove:5,
 strongAt:5,heatRate:.04,heatMin:.45,falseSign:.06,silent:.2,signDays:[1,3],respDays:2,
 floorFoodDays:3,floorPayDays:5,raidCoin:.18,theftCoin:.06,smuggleCoin:.04,spoil:.2,
 raidDeathChance:.35,stayDays:4,moodStep:1,memCap:60};
const CORE=['builder','farmer','baker','quarrier','mason','porter','warden','seer','scholar','ruler','queen'];
const ENV={};   // override anything: seed,snap,key,agents,take,give,addFood,spoil,remove,mood,cause,log,emit,story,memPos,pickWarden
const fresh=()=>({dawns:0,n:{},people:{},dead:{},mem:[],heat:0,raidN:0,adapt:0,pending:null,signs:[],resp:{},offers:[],causes:[],log:[],
 famine:{streak:0,deaths:0,gap:0,on:0},broke:{streak:0,gap:0,on:0},debt:0,harvest:{q:1,n:0,stress:0,mo:-1},stats:{raids:0,theft:0,smuggle:0,sabotage:0,repelled:0,deaths:{age:0,famine:0,raid:0},relief:0,left:0},
 disp:{},mood:0,low:0,frozen:'',lastPop:null,expected:0,responded:0});
let S=fresh();
let grace=cfg.graceDawns;   // not saved: every load or start gets a few quiet dawns
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
// ---- seeded streams: hash(WORLD_SEED, name) ----
const seed=()=>ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126);
function H(...p){let h=(2166136261^(seed()|0))>>>0;const s=p.join('|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296}
const R=(sys,i)=>H('setb',sys,i);                          // one roll of a system's stream, by counter or stable id
const tick=sys=>S.n[sys]=(S.n[sys]|0)+1;                   // each system has its own counter
const pick=(arr,x)=>arr[Math.min(arr.length-1,Math.floor(x*arr.length))];
// ---- the world, read through snap(): the game supplies it, or globals are read guardedly ----
const num=v=>Number.isFinite(v)?v:0;
function defSnap(){const g=G,A=typeof agents!=='undefined'?agents:[],E=typeof EC!=='undefined'?EC:null,T=typeof ST!=='undefined'?ST:null,W=(typeof OORT!=='undefined'&&OORT.weather)||{},D=typeof DR==='number'?DR:10;
 const pop=A.length,kids=A.filter(a=>a.kid).length,wardens=A.filter(a=>a.job==='warden'||a.cstaff==='guard').length;
 const food=T?num(T.bread)+num(T.flour)*cfg.flourLoaf+num(T.wheat)*cfg.wheatLoaf:0;
 const payroll=typeof ecPayroll==='function'?ecPayroll()/D:0;
 const castle=!!(g.CASTLE&&g.CASTLE.state&&g.CASTLE.state.sites&&g.CASTLE.state.sites.hall===2);
 return{started:typeof started==='undefined'?1:!!started,pop,kids,adults:pop-kids,wardens,castle,defense:wardens+(castle?2:0),
  foodDays:pop?food/(pop*cfg.perDay):9,chest:E?E.chest.v/D:0,payroll:Math.max(payroll,pop*.4),loaf:E&&E.P?E.P.loaf:1,
  rain:num(W.rain),wet:num(W.wet),farmWater:num(W.farmWater),month:W.month!=null?W.month:4,stalls:(g.SHANTY&&g.SHANTY.shacks?g.SHANTY.shacks.length:0),
  stock:T?num(T.bread)+num(T.beam)/4+num(T.ashlar)/8:0,mood:(g.FS&&g.FS.S&&typeof g.FS.S.mood==='number')?g.FS.S.mood:0}}
const snap=()=>{const s=ENV.snap?ENV.snap():defSnap();return Object.assign({started:1,pop:0,kids:0,adults:0,wardens:0,defense:0,foodDays:9,chest:0,payroll:1,loaf:1,rain:0,wet:0,farmWater:0,month:4,stalls:0,stock:0,mood:0},s)};
const people=()=>ENV.agents?ENV.agents():(typeof agents!=='undefined'?agents:[]);
const keyOf=a=>ENV.key?ENV.key(a):(a.sid||a.name||('r'+(a.rtid!=null?a.rtid:people().indexOf(a))));
const isKid=a=>!!(a.kid||a.minor||a.age<15);
const protectedRole=a=>CORE.includes(a.job)||CORE.includes(a.cls)||a.own===1&&false;
function onlyOne(a){const j=a.job||a.cls;if(!j||!CORE.includes(j))return false;return people().filter(b=>!b.dead&&(b.job===j||b.cls===j)).length<=1}
// ---- money, through hooks (dr; EC holds tenth-drips) ----
const D10=()=>typeof DR==='number'?DR:10;
function take(n){n=Math.max(0,Math.floor(n));if(!n)return 0;if(ENV.take)return ENV.take(n)|0;if(typeof EC!=='undefined'&&EC&&typeof sink==='function'){const p=Math.min(n,Math.floor(EC.chest.v/D10()));return sink(EC.chest,p*D10())/D10()|0}return 0}
function give(n,why){n=Math.max(0,Math.floor(n));if(!n)return 0;if(ENV.give)return ENV.give(n,why)|0;if(typeof EC!=='undefined'&&EC&&typeof mint==='function'){mint(EC.chest,n*D10(),why);return n}return 0}
function addFood(days){const s=snap();const need=Math.max(0,days*s.pop*cfg.perDay-s.foodDays*s.pop*cfg.perDay);if(ENV.addFood)return ENV.addFood(need);if(typeof ST!=='undefined'&&ST){ST.bread=num(ST.bread)+need;return need}return 0}
function spoil(frac){if(ENV.spoil)return ENV.spoil(frac);if(typeof ST!=='undefined'&&ST){for(const k of['bread','flour','wheat'])if(ST[k])ST[k]=Math.floor(ST[k]*(1-frac))}}
function moodAdd(n){if(!n)return;if(ENV.mood){ENV.mood(n);return}try{const F=G.FS||(typeof FS!=='undefined'?FS:null);if(F&&F.S&&typeof F.S.mood==='number')F.S.mood=Math.max(-10,Math.min(10,F.S.mood+n))}catch(e){}}
// ---- cause log: for the Steward ledger and townsfolk talk. {sys,kind,text,mag,ref}; core's OORT.cause.log(obj) receives it too ----
function cause(kind,text,mag,ref){const c={sys:'setbacks',kind,text,mag:mag||1,ref:ref||null,n:S.dawns};S.causes.push(c);if(S.causes.length>40)S.causes.shift();
 try{if(ENV.cause)ENV.cause(c);else if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(c)}catch(e){}emit('setb.cause',c);return c}
const note=t=>{S.log.push(t);if(S.log.length>14)S.log.shift();say(t)};
// ---- stages ----
// harvest and weather: wet and dry stress during the growing months decide the year's harvest (0.45..1.25); read by grain through mods().yield
function chain(s){const h=S.harvest;
 if(s.month>=2&&s.month<=7){const dry=s.farmWater<.15&&s.rain<.1?1:0,storm=s.rain>.85?1:0,flood=s.wet>.9?1:0;h.stress+=dry*.012+storm*.02+flood*.008-(s.rain>.2&&s.rain<=.85?.004:0)}
 if(s.month===8&&h.mo!==8){h.n++;h.q=Math.max(.45,Math.min(1.25,1.05-h.stress+(R('harvest',h.n)-.5)*.3));h.stress=0;
  if(h.q<.8)cause('harvest',h.q<.6?'A hard harvest: too dry or too wet through the growing months. Bread will be dear.':'A thin harvest this year.',2);
  else if(h.q>1.12)cause('harvest','A fat harvest. The granary will fill.',1)}
 h.mo=s.month}
const sickMul=()=>{try{const K=typeof SICK!=='undefined'?SICK:G.SICK;return K&&K.mods?(K.mods().workMul||1):1}catch(e){return 1}};
function mods(){const s=snap(),lean=Math.max(0,Math.min(1,(cfg.leanDays-s.foodDays)/cfg.leanDays)),hq=S.harvest.q,m=Math.max(-10,Math.min(10,S.mood));
 return{yield:hq,priceMul:+(1+lean*.8+Math.max(0,1-hq)*.4).toFixed(3),wageMul:S.broke.on?cfg.wageArrears:1,
  workMul:+(Math.max(.8,1+Math.min(0,m)*.02-(S.famine.on?.1:0))*sickMul()).toFixed(3),arrivalMul:+(Math.max(.3,Math.min(1.15,1+m*.04-(S.famine.on?.3:0)-(S.broke.on?.2:0)))).toFixed(3),
  moodDrift:S.mood,debt:S.debt}}
function moodStage(s){let t=0;if(s.foodDays<cfg.leanDays)t-=2;if(S.famine.on)t-=2;if(S.broke.on)t-=1;if(S.harvest.q>1.1&&s.foodDays>6)t+=1;if(s.foodDays>8&&!S.broke.on)t+=1;
 const cur=S.mood;S.mood+=Math.sign(t-cur)*Math.min(cfg.moodStep,Math.abs(t-cur));const d=S.mood-cur;if(d)moodAdd(d);
 S.low=S.mood<=-3?S.low+1:0}
function removeAgent(a,why){if(ENV.remove){ENV.remove(a,why);return}a.dead=1;try{if(a.g)a.g.visible=false}catch(e){}
 const A=people(),i=A.indexOf(a);if(i>=0&&A.splice)A.splice(i,1)}
function gone(a,why){const A=people(),before=A.length;removeAgent(a,why);S.expected+=Math.max(0,before-people().length)}
// gentle leaving (emigration): the person walks away, nothing dies
function leave(a,why){const k=keyOf(a),nm=a.name||'A neighbour';gone(a,'leave');S.stats.left++;cause('left',`${nm} has left Oort: ${why}.`,1,k);note(`${nm} has left to look for work elsewhere.`);emit('setb.left',{key:k,name:nm,why})}
// Forest: people who lose a home or job crowd into the cove overflow first; some then leave town if conditions stay bad
function displace(a,why){const k=keyOf(a),nm=a.name||'A neighbour';S.disp[k]={n:S.dawns,why};
 try{if(ENV.overflow)ENV.overflow(a);else if(G.__OV&&G.__OV.assign)G.__OV.assign(a)}catch(e){}
 cause('displaced',`${nm} has lost their place (${why}) and has gone to the cove with the others.`,1,k);emit('setb.displaced',{key:k,name:nm,why})}
function hardship(a,why){const k=keyOf(a),d=S.disp[k];if(!d){displace(a,why);return}if(S.dawns-d.n>=cfg.stayDays){delete S.disp[k];leave(a,why)}}
function rehome(){for(const k of Object.keys(S.disp)){const a=people().find(b=>keyOf(b)===k);if(!a){delete S.disp[k];continue}
 if(!crisis()){delete S.disp[k];emit('setb.rehomed',{key:k,name:a.name});cause('rehomed',`${a.name||'A neighbour'} has found a place again.`,1,k)}}}
const leaver=(s,kidsOk)=>{const dl=people().filter(a=>S.disp[keyOf(a)]&&S.dawns-S.disp[keyOf(a)].n>=cfg.stayDays&&!a.dead);if(dl.length)return dl[0];const l=people().filter(a=>!a.dead&&!a.own&&!(a.pn&&a.pn.story)&&!protectedRole(a)&&(kidsOk||!isKid(a)));if(!l.length)return null;return l[Math.floor(R('leaver',tick('leaver'))*l.length)]}
function food(s){const F=S.famine;
 if(s.foodDays<cfg.famineDays)F.streak++;else{if(F.on)note('Bread is on the tables again. The lean days are over.');F.streak=0;F.on=0;F.deaths=0;F.gap=0}
 if(F.streak>=3&&!F.on){F.on=1;cause('famine','Bread has run short for days. Folk are going hungry.',3);note('The bakers have run out. Folk go hungry.');
  S.offers=S.offers.filter(o=>o.id!=='relief.food');S.offers.push({id:'relief.food',since:S.dawns})}
 if(F.on){F.gap++;
  if(F.streak>=cfg.autoFoodStreak)relief('food',1);   // rescue always comes: by itself at the latest
  else{
   if(F.streak%2===0&&s.pop>cfg.minPop){const a=leaver(s,false);if(a&&R('famine.leave',tick('fl'))<.5)hardship(a,'the bread ran out')}
   if(F.streak>=cfg.famineDeathStreak&&F.gap>=cfg.famineDeathGap&&F.deaths<cfg.famineDeathCap){const fr=frail();if(fr&&R('famine.die',tick('fd'))<.5){F.gap=0;F.deaths++;die(fr,'famine')}}}}}
const frail=()=>{const l=people().filter(a=>!a.dead&&okToDie(a)&&ageOf(a)>=60&&!(a.coin>0));return l.length?l[Math.floor(R('frail',tick('fr'))*l.length)]:null};
function money(s){const B=S.broke,pay=s.payroll*cfg.brokeDays;
 if(S.debt>0&&s.chest>s.payroll*cfg.repayAbove){const r=Math.min(S.debt,Math.max(1,Math.floor(s.chest*cfg.repay)));const p=take(r);S.debt-=p;if(p&&S.debt<=0){S.debt=0;note('The old loan is paid off.')}}
 if(s.chest<pay)B.streak++;else{if(B.on)note('The Chest can pay the wages again.');B.streak=0;B.on=0;B.gap=0}
 if(B.streak>=3&&!B.on){B.on=1;cause('bankrupt','The Crown Chest cannot meet a day of wages. Pay is cut while the town waits for coin.',3);note('The Chest is empty. Wages are cut until coin returns.');
  S.offers=S.offers.filter(o=>o.id!=='relief.coin');S.offers.push({id:'relief.coin',since:S.dawns})}
 if(B.on){B.gap++;if(B.streak>=cfg.autoCoinStreak)relief('coin',1);
  else if(B.gap>=cfg.brokeLeaveGap&&s.pop>cfg.minPop){B.gap=0;const a=leaver(s,false);if(a&&R('broke.leave',tick('bl'))<.6)hardship(a,'wages went unpaid')}}}
// ---- rescue: always there. relief('food'|'coin') is also what the player's accept() calls ----
function relief(kind,auto){const s=snap();let text='';S.stats.relief++;
 if(kind==='food'){addFood(cfg.reliefFoodDays);S.famine.streak=0;S.famine.on=0;S.famine.deaths=0;text=auto?'A grain convoy from the river towns reaches Oort on its own errand. The ovens are lit again.':'The Steward buys grain from the river towns on credit. A convoy arrives and the ovens are lit again.';
  S.debt+=Math.round(s.pop*cfg.perDay*cfg.reliefFoodDays*s.loaf*.3);}
 else{const amt=Math.round(s.payroll*cfg.reliefPayDays);give(amt,'Crown relief');S.broke.streak=0;S.broke.on=0;S.broke.gap=0;S.debt+=amt;
  text=auto?'A merchant house in the river towns lends the Chest a purse against the harvest. No hard terms.':'The Steward signs for a purse from the river towns, to be repaid slowly out of the Chest.'}
 S.offers=S.offers.filter(o=>o.id!=='relief.'+kind);cause('relief',text,2);note(text);emit('setb.relief',{kind,auto:!!auto,debt:S.debt});return{ok:1,text}}
const accept=id=>{const o=S.offers.find(x=>x.id===id);if(!o)return{ok:0,why:'Nothing is on offer. The town is not in want of that.'};return relief(id==='relief.food'?'food':'coin',0)}
const crisis=()=>!!(S.famine.on||S.broke.on)
// ---- raiders: vague signs, tactics by strength, the player may misread ----
const SIGN={any:['Strangers were seen at the ferry landing at dusk.','A lamp burned on the far ridge, then went out.','The dogs barked half the night at nothing.','Wheel ruts on the north track that nobody remembers.','A boatman asked an odd lot of questions about the Chest.'],
 raid:['A warden says the traders on the road are fewer, and quieter.','Smoke on the hills, too thin for a charcoal burner.'],
 theft:['A shopkeeper counts her stock twice and still comes up short.','Someone has been at the latches again.'],
 smuggle:['The tide tables at the cove are being asked about by people with no boat.','Casks at the cove that nobody owns.'],
 sabotage:['A cart axle that was sound last week.','The miller says the stones sound wrong, and cannot say why.']};
function signText(kind,real,i){const pool=real&&R('sign.kind',i)<.35?SIGN[kind]:SIGN.any;return pick(pool,R('sign.text',i))}
function addSign(kind,real){const i=tick('sign'),t=signText(kind,real,i);S.signs.push({id:'sg'+i,text:t,n:S.dawns,real:real?1:0,kind:real?kind:null});if(S.signs.length>8)S.signs.shift();cause('sign',t,1,'sg'+i);note(t)}
function lure(s){return Math.max(0,Math.min(2,s.chest/Math.max(1,s.payroll*10)*.6+s.stock/400*.4+(s.stalls?.1:0)))}
function strong(s){return s.defense>=cfg.strongAt}
function chooseKind(s,i){const r=R('raid.kind',i),st=strong(s),a=Math.min(.5,S.adapt*.12);
 if(!st){return r<.7-a?'raid':(r<.85?'theft':'sabotage')}
 const t=.4+a*.3,sm=.3+(s.stalls?.1:0);return r<t?'theft':r<t+sm?'smuggle':'sabotage'}
function threats(s){
 if(s.pop<cfg.minPop||!cfg.on)return;
 // an answered response lasts respDays dawns
 for(const k of Object.keys(S.resp)){S.resp[k]--;if(S.resp[k]<=0)delete S.resp[k]}
 const P=S.pending;
 if(!P){S.heat+=lure(s)*cfg.heatRate*(.7+.6*R('heat',tick('h')));
  if(S.heat>=cfg.heatMin&&S.heat>=.8+.8*R('raid.th',S.raidN)){const i=S.raidN+S.stats.raids+S.stats.theft+S.stats.smuggle+S.stats.sabotage,k=chooseKind(s,i);
   S.pending={kind:k,left:cfg.signDays[0]+Math.floor(R('raid.lead',i)*(cfg.signDays[1]-cfg.signDays[0]+1)),silent:R('raid.silent',i)<cfg.silent,signed:0};S.heat=0;S.raidN++}
  else if(R('sign.false',tick('sf'))<cfg.falseSign*(1+lure(s)))addSign(null,0)}   // a sign with nothing behind it
 else{if(!P.silent&&!P.signed){addSign(P.kind,1);P.signed=1}
  P.left--;if(P.left<=0){S.pending=null;strike(s,P.kind)}}}
const COVERS={watch:['raid','theft'],lock:['theft','sabotage'],inspect:['smuggle','sabotage'],parley:['raid','smuggle']};
const COST={watch:12,lock:6,inspect:8,parley:20};
function act(k){if(!COVERS[k])return{ok:0,why:'Nothing like that is in the Steward\'s power.'};const s=snap(),c=COST[k];
 const paid=take(Math.min(c,Math.floor(s.chest)));S.resp[k]=cfg.respDays;S.responded++;const text={watch:'You put extra wardens on the gates and the river path.',lock:'You have the stores locked and counted.',inspect:'You send a clerk to count the casks at the cove and the mill gear.',parley:'You send word of a purse to anyone who will leave Oort be.'}[k];
 note(text);return{ok:1,text,paid:paid}}
const covered=k=>Object.keys(S.resp).some(r=>COVERS[r].includes(k));
function strike(s,kind){const ch=Math.max(0,s.chest),floor=s.payroll*cfg.floorPayDays,safe=covered(kind);let text='',lost=0;
 if(safe){S.stats.repelled++;S.adapt++;text={raid:'Raiders came down the north track and found the gates watched. They turned back.',theft:'A thief was caught at the stores. The locks held.',smuggle:'The casks at the cove were counted and the dealers slipped off.',sabotage:'Someone tried the mill gear and was seen. Nothing broke.'}[kind];
  cause('threat.repelled',text,2,kind);note(text);emit('setb.repelled',{kind});return}
 if(kind==='raid'){lost=Math.max(0,Math.min(Math.floor(ch*cfg.raidCoin),Math.floor(ch-floor)));take(lost);spoil(.1);S.stats.raids++;moodAdd(-2);S.mood=Math.max(-10,S.mood-1);
  text=`Raiders came down off the north track by night. The Chest is lighter by ${lost} dr and the stores are thinner.`;
  if(s.pop>=cfg.minPop&&R('raid.death',S.stats.raids)<cfg.raidDeathChance){const w=warden();if(w)die(w,'raid')}
  emit('setb.raid',{lost})}
 else if(kind!=='raid'&&smug()){const r=smug().strike(kind==='smuggle'?'smuggling':kind,{strength:Math.min(1,s.defense/(cfg.strongAt*2))});S.stats[kind==='smuggle'?'smuggle':kind]++;S.lastHit={kind,lost:0,n:S.dawns,by:'smuggle.js'};cause('threat.'+kind,'The cove trade made its move ('+kind+').',3,kind);return}
 else if(kind==='theft'){lost=Math.max(0,Math.min(Math.floor(ch*cfg.theftCoin),Math.floor(ch-floor)));take(lost);S.stats.theft++;moodAdd(-1);text=`Thieves worked the stores in the dark. ${lost} dr and some stock are gone, quietly.`;emit('setb.theft',{lost})}
 else if(kind==='smuggle'){lost=Math.max(0,Math.min(Math.floor(ch*cfg.smuggleCoin),Math.floor(ch-floor)));take(lost);S.stats.smuggle++;text=`Goods went through the cove with no fee paid. The Chest is ${lost} dr short of what it should be.`;emit('setb.smuggle',{lost})}
 else{spoil(cfg.spoil);S.stats.sabotage++;S.sab=2;moodAdd(-1);text='Someone fouled the grain and the mill gear in the night. Work will be slow for a day or two.';emit('setb.sabotage',{})}
 cause('threat.'+kind,text,3,kind);note(text);S.lastHit={kind,lost,n:S.dawns}}
const smug=()=>{const m=ENV.smug!==undefined?ENV.smug:(typeof SMUG!=='undefined'?SMUG:G.SMUG);return m&&typeof m.strike==='function'?m:null};
const warden=()=>{if(ENV.pickWarden)return ENV.pickWarden();const l=people().filter(a=>!a.dead&&a.job==='warden'&&okToDie(a));return l.length?l[Math.floor(R('raid.victim',S.stats.raids)*l.length)]:null}
// ---- age and death ----
function profile(a){const k=keyOf(a);let p=S.people[k];if(p)return p;
 const kid=isKid(a),el=!kid&&H('elder',k)<cfg.elderShare;
 const age0=a.age!=null&&Number.isFinite(a.age)?a.age:kid?4+Math.floor(H('age',k)*10):el?63+Math.floor(H('age',k)*15):20+Math.floor(H('age',k)*38);
 p={a0:age0,d0:S.dawns,span:cfg.spanMin+H('span',k)*(cfg.spanMax-cfg.spanMin)};if(p.span<age0+1)p.span=age0+1+H('span2',k)*6;S.people[k]=p;return p}
const ageOf=a=>{const p=profile(a);return p.a0+(S.dawns-p.d0)/cfg.yearDays};
function okToDie(a){if(!a||a.dead||S.dead[keyOf(a)])return false;if(!Number.isFinite(a.x)||!Number.isFinite(a.z))return false;if(onlyOne(a))return false;return true}
function healthy(){if(S.frozen)return false;if(grace>0)return false;return true}
function die(a,why){if(!healthy()||!okToDie(a)||people().length<cfg.minPop)return null;const k=keyOf(a),age=Math.floor(ageOf(a)),nm=a.name||'A neighbour';
 const story=storyOf(a);const m={key:k,name:nm,job:a.job||a.cls||'',cause:why,age,n:S.dawns,story,line:'',pos:memPos(S.mem.length)};
 m.line=memLine(m);S.dead[k]=1;gone(a,why);S.stats.deaths[why]=(S.stats.deaths[why]|0)+1;S.mem.push(m);if(S.mem.length>cfg.memCap)S.mem.shift();
 moodAdd(-1);S.mood=Math.max(-10,S.mood-1);
 const t={age:`${nm} has died in their sleep, aged ${age}. The town gathers.`,famine:`${nm} has died in the lean days, aged ${age}. The town grieves, and is angry.`,raid:`${nm} fell when the raiders came, aged ${age}. A stone will mark the place.`,illness:`${nm} went to the fever in the cove, aged ${age}. The healers could not reach them in time.`}[why]||`${nm} has died.`;
 note(t);cause('death.'+why,t,4,k);emit('setb.death',{key:k,name:nm,why,mem:m});
 try{const T=G.STORY||(typeof STORY!=='undefined'?STORY:null);if(ENV.story)ENV.story(a,m);else if(T&&T.deed){const o=people().find(b=>b!==a&&story&&story.other&&b.name===story.other);if(o)T.deed(o,'loss',{other:nm,mag:2})}}catch(e){}
 return m}
function storyOf(a){try{const T=G.STORY||(typeof STORY!=='undefined'?STORY:null);const i=T&&T.info?T.info(a):null;if(i)return{kind:i.kind,other:i.other||null,job:i.job||null,home:i.home||null,extra:i.extra||null,name:i.name||a.name};
 if(a.pn&&a.pn.story)return{kind:a.pn.story.kind||'story',other:a.pn.story.other||null,job:a.pn.story.job||null,home:a.pn.story.home||null,extra:null,name:a.pn.name||a.name}}catch(e){}return null}
function memLine(m){const j=m.job?`, ${m.job}`:'';const st=m.story;const t=st&&st.other?` Remembered by ${st.other}.`:st?' Their story is kept.':'';
 return `${m.name}${j}, aged ${m.age}. ${{age:'Gone in their own time.',famine:'Gone in the lean days.',raid:'Fell at the gate.',illness:'Gone to the fever.'}[m.cause]||''}${t}`}
function memPos(i){if(ENV.memPos)return ENV.memPos(i);const c=(typeof ENV.memCentre==='function'?ENV.memCentre():null)||{x:0,z:0},ang=H('mem',i)*6.283,r=3+Math.floor(i/8)*1.6+H('memr',i);return{x:c.x+Math.cos(ang)*r,z:c.z+Math.sin(ang)*r}}
function ageing(s){if(s.pop<cfg.minPop)return;S.sinceAge=(S.sinceAge|0)+1;if(S.sinceAge<cfg.ageGap)return;
 const due=people().filter(a=>!a.dead&&okToDie(a)&&ageOf(a)>=profile(a).span);if(!due.length)return;
 const a=due[Math.floor(R('age.pick',tick('ap'))*due.length)];if(R('age.die',tick('ad'))<cfg.ageChance){S.sinceAge=0;die(a,'age')}}
// bug guard: if the town shrank by more than we removed ourselves, something else is wrong: freeze every death and say so
function guard(s){const n=people().length;if(S.lastPop!=null){const drop=S.lastPop-n-S.expected;if(drop>0){S.frozen=`Town shrank by ${drop} without cause`;cause('guard',S.frozen+'. Deaths are paused.',1)}}S.lastPop=n;S.expected=0}
// ---- the dawn ----
function dawn(){if(!cfg.on)return;S.dawns++;if(grace>0)grace--;const s=snap();if(!s.started)return;
 guard(s);rehome();chain(s);food(s);money(s);threats(s);ageing(s);moodStage(s);
 if(S.sab>0)S.sab--;
 const m=mods();emit('setb.mods',m);return m}
// ---- views for the ledger and for talk ----
function view(){const s=snap();return{crisis:crisis(),famine:S.famine.on?S.famine.streak:0,broke:S.broke.on?S.broke.streak:0,debt:S.debt,offers:S.offers.slice(),signs:S.signs.slice(-3).map(x=>({id:x.id,text:x.text})),harvest:+S.harvest.q.toFixed(2),mood:S.mood,
 memorials:S.mem.length,pending:!!S.pending,responses:Object.keys(S.resp),frozen:S.frozen,stats:S.stats,mods:mods()}}
function ledgerLine(){const bits=[];if(S.famine.on)bits.push(`famine, day ${S.famine.streak}`);if(S.broke.on)bits.push('wages cut, Chest empty');if(S.debt>0)bits.push(`owing ${S.debt} dr to the river towns`);
 const last=S.causes.slice(-1)[0];if(last&&S.dawns-last.n<8&&last.kind!=='sign')bits.push(last.text);const n=S.mem.length;if(n)bits.push(`${n} remembered`);return bits.length?'Setbacks: '+bits.join('; ')+'.':''}
const causes=()=>S.causes.slice();
const memorials=()=>S.mem.map(m=>({...m}));
// a line a townsperson may say; the dialogue thread calls it. Looks at what is recent and true.
function remark(a){const c=S.causes.slice(-6).filter(x=>x.kind!=='sign'&&x.kind!=='guard'&&S.dawns-x.n<24);if(!c.length&&!S.signs.length)return null;
 const pool=[];for(const x of c)pool.push(x.text);const sg=S.signs.slice(-1)[0];if(sg&&S.dawns-sg.n<6)pool.push(sg.text);
 const m=S.mem.slice(-1)[0];if(m&&S.dawns-m.n<30)pool.push(`I still think of ${m.name.split(' ')[0]}.`);return pool.length?pick(pool,H('remark',keyOf(a),S.dawns)):null}
// ---- save, load, migrate ----
const VER=1;
function save(){return{v:VER,dawns:S.dawns,n:S.n,people:S.people,dead:S.dead,mem:S.mem.slice(-cfg.memCap),heat:+S.heat.toFixed(4),raidN:S.raidN,adapt:S.adapt,pending:S.pending,signs:S.signs.slice(-8),resp:S.resp,offers:S.offers,causes:S.causes.slice(-40),log:S.log.slice(-14),
 famine:S.famine,broke:S.broke,debt:S.debt,harvest:S.harvest,stats:S.stats,mood:S.mood,low:S.low,sab:S.sab|0,sinceAge:S.sinceAge|0,disp:S.disp}}
function load(d){const f=fresh();if(!d||typeof d!=='object'){S=f;grace=cfg.graceDawns;return}
 const o=(x,def)=>(x&&typeof x==='object'&&!Array.isArray(x))?Object.assign({},def,x):def;
 S=Object.assign(f,{dawns:d.dawns|0,n:o(d.n,{}),people:o(d.people,{}),dead:o(d.dead,{}),mem:Array.isArray(d.mem)?d.mem.slice(-cfg.memCap):[],heat:num(d.heat),raidN:d.raidN|0,adapt:d.adapt|0,pending:d.pending&&d.pending.kind?d.pending:null,
  signs:Array.isArray(d.signs)?d.signs.slice(-8):[],resp:o(d.resp,{}),offers:Array.isArray(d.offers)?d.offers:[],causes:Array.isArray(d.causes)?d.causes.slice(-40):[],log:Array.isArray(d.log)?d.log.slice(-14):[],
  famine:o(d.famine,f.famine),broke:o(d.broke,f.broke),debt:Math.max(0,d.debt|0),harvest:o(d.harvest,f.harvest),stats:Object.assign({},f.stats,d.stats,{deaths:Object.assign({},f.stats.deaths,d.stats&&d.stats.deaths)}),mood:num(d.mood),low:d.low|0,sab:d.sab|0,sinceAge:d.sinceAge|0,disp:o(d.disp,{})});
 S.lastPop=null;S.expected=0;grace=cfg.graceDawns}
const migrate={0:d=>Object.assign({v:1},d||{})};
// after a load the dead must stay gone: the game re-creates its people from the seed, so remove them again once agents exist
function reattach(){let n=0;if(!Object.keys(S.dead).length)return 0;const A=people().slice();for(const a of A){if(S.dead[keyOf(a)]){gone(a,'reattach');n++}}S.lastPop=people().length;S.expected=0;return n}
function reset(){S=fresh();grace=cfg.graceDawns}
const api={cfg,ENV,get S(){return S},H,R,dawn,mods,view,ledgerLine,causes,memorials,remark,act,accept,relief,crisis,die,ageOf,profile,addSign,strike,strong,lure,save,load,migrate,reattach,reset,VER,setGrace:n=>{grace=n|0}};
return api})();
if(typeof module!=='undefined')module.exports=SETB;
// ---- game wiring (inlined after stories.js, court.js, grain.js; skipped under node) ----
if(typeof OORT!=='undefined'&&typeof agents!=='undefined'&&typeof document!=='undefined'){
 (function(){
  OORT.on('dawn','setbacks',()=>SETB.dawn(),{order:60});
  if(OORT.save&&OORT.save.register)OORT.save.register('setbacks',{version:SETB.VER,order:78,save:()=>SETB.save(),load:d=>{SETB.load(d);setTimeout(()=>SETB.reattach(),1700)},migrate:{0:d=>SETB.migrate[0](d)}});
  window.__SETB=SETB})()}
