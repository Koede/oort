# adopt group: economy (Hearth never negative, Crown grant, famine rescue, mood and harvest chains). 27 Nov 2026.
# Runs inside build.py via exec (rep, s available). Writes only this file. All helpers live in one IIFE exposed as window.__ECOR.
# Coin moves only through pay(); every change keeps ecSum() conserved. Randomness: FNV hash of WORLD_SEED + stable key + day (no Math.random).
# Needs: econ.js (EC, pay, ecPayroll, BAND, DR), setbacks.js (window.__SETB, inlined before this), wire-rescue.js (window.__RES, optional), OORT.cause.
_ECOR_JS = r"""
// ---------- adopt group: economy (adopt/economy.py) ----------
(function(){
 const ECOR={VER:1,S:{low:0,grants:0,moves:0,yr:{y:-1,dry:0,storm:0,flood:0,said:{}}},cfg:{grantDawns:5,grantShare:.05,grantReserveDays:3,rescueEvery:3,topUpStreak:6,minBuilders:3,bufDays:3,bufSpan:24,bufMax:.5,spellDays:3}};
 const S=ECOR.S,cfg=ECOR.cfg,dr=()=>typeof DR==='number'?DR:10;
 const hash=(...p)=>{let h=(2166136261^((typeof WORLD_SEED!=='undefined'?WORLD_SEED:1)|0))>>>0;const t=p.join('|');for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296};
 const quiet=()=>{try{return typeof fast!=='undefined'&&fast}catch(e){return false}};
 const say=t=>{try{if(!quiet())log(t)}catch(e){}};
 const cause=(kind,text,ref)=>{try{OORT.cause&&OORT.cause.log({sys:'economy',kind,text,ref})}catch(e){}};
 // 1. Hearth Fund never goes below zero. A short Hearth pays what it holds; the Crown Chest stands behind a wage (as an IOU, the Chest may go negative), a delivery just waits unpaid.
 ECOR.payW=function(P,a,w){if(!EC)return 0;if(P===EC.hearth){const got=pay(P,a,w,'');if(got<w)pay(EC.chest,a,w-got,'',1);return w}return pay(P,a,w,'',1)};
 ECOR.deliverNeg=L=>(EC&&ecClient(L)===EC.hearth)?0:1;
 ECOR.floor=function(){if(EC&&EC.hearth.v<0)pay(EC.chest,EC.hearth,-EC.hearth.v,'Hearth float',1)};
 // 2. Crown grant: Hearth too low to open sites for about five dawns while the Chest can pay its people -> 5 percent of the Chest to the Hearth
 ECOR.hearthLow=()=>EC&&EC.hearth.v<=2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*dr();
 ECOR.grant=function(){if(!EC)return 0;S.low=ECOR.hearthLow()?S.low+1:0;if(S.low<cfg.grantDawns)return 0;
  const pr=ecPayroll()*dr();if(EC.chest.v<cfg.grantReserveDays*pr||EC.chest.v<=0)return 0;
  const g=Math.round(EC.chest.v*cfg.grantShare),got=pay(EC.chest,EC.hearth,g,'Crown grant for the works');if(!got)return 0;
  S.low=0;S.grants++;say(`Day ${day}: Crown grant for the works, ${fmtC(got)} from the Chest to the Hearth Fund.`);cause('grant','The Crown sent a grant for the works after the Hearth Fund ran low.','hearth');return got};
 // 3. famine rescue: at famine streak 3 (and every third dawn after while farmers are short) one seeded builder or porter becomes a farmer; a bread top-up comes through setbacks.relief('food')
 const farmers=()=>agents.filter(a=>a.job==='farmer').length,need=()=>Math.max(1,Math.ceil(agents.length/25));
 ECOR.short=()=>agents.length>=3&&farmers()<need();
 ECOR.candidates=()=>{const w=agents.filter(a=>!a.kid&&!a.dead&&!a.pk&&a!==el&&!a.captain&&!a.carry_busy&&!a.rt);
  const b=w.filter(a=>a.cls==='worker'&&!a.job),p=w.filter(a=>a.job==='porter');return(b.length>cfg.minBuilders?b:[]).concat(p)};
 ECOR.rescue=function(){const SB=window.__SETB,F=SB&&SB.S&&SB.S.famine;if(!F||!F.on)return null;let moved=null;
  if(F.streak>=3&&F.streak%cfg.rescueEvery===0&&ECOR.short()){const c=ECOR.candidates().sort((x,y)=>String(x.sid||x.name).localeCompare(String(y.sid||y.name)));
   if(c.length){const a=c[Math.min(c.length-1,Math.floor(hash('rescue',day,F.streak)*c.length))],was=a.job==='porter'?'carrying':'building';
    a.job='farmer';a.title='Farmer';a.st=undefined;a.path=[];S.moves++;moved=a;
    say(`Day ${day}: bread has run short, so ${a.name} leaves ${was} to work the fields.`);cause('rescue',a.name+' moved from '+was+' to farming',  'bread')}}
  if(F.on&&F.streak>=cfg.topUpStreak){try{SB.relief('food',1)}catch(e){}}
  return moved};
 // 4. town mood: SETB.mods() already carries workMul (floor 0.8, about 20 percent slower at the lowest mood) and arrivalMul (floor 0.3); build.py multiplies both in. Mood steps back toward zero one point a dawn, so it always recovers. Reported here for tests and the ledger.
 ECOR.mood=()=>{const m=window.__SETB?__SETB.mods():{};return{mood:window.__SETB?__SETB.S.mood:0,workMul:m.workMul||1,arrivalMul:m.arrivalMul||1}};
 // 5. weather to harvest: drought, storm and flood lower the yield; the granary stock buffers part of the loss; the cause is shown in the ledger
 ECOR.buffer=()=>{try{const c=window.__SETB.cfg,n=Math.max(1,agents.length),food=(ST.bread||0)+(ST.flour||0)*(c.flourLoaf||1)+(ST.wheat||0)*(c.wheatLoaf||1),d=food/(n*(c.perDay||1));return Math.max(0,Math.min(cfg.bufMax,(d-cfg.bufDays)/cfg.bufSpan))}catch(e){return 0}};
 ECOR.weatherDay=function(){const W=(typeof OORT!=='undefined'&&OORT.weather)||{},mo=W.month;if(mo==null)return;const y=S.yr;
  if(mo<2||(mo===8&&y.y<0)){if(mo<2&&y.y!==0){y.y=0;y.dry=y.storm=y.flood=0;y.said={}}}
  if(mo<2||mo>7)return;y.y=Math.max(y.y,0);
  const dry=(W.farmWater||0)<.15&&(W.rain||0)<.1,storm=(W.rain||0)>.85,flood=(W.wet||0)>.9;
  const T={dry:['A dry spell is thirsting the fields. The harvest will be lighter.',dry],storm:['Storms are beating the standing crops. The harvest will be lighter.',storm],flood:['Floodwater lies on the low fields. The harvest will be lighter.',flood]};
  for(const k in T){if(T[k][1])y[k]++;if(y[k]>=cfg.spellDays&&!y.said[k]){y.said[k]=1;cause('yield-'+k,T[k][0],'harvest');say(`Day ${day}: ${T[k][0]}`)}}};
 ECOR.harvestLine=function(){try{const SB=window.__SETB,raw=SB.S.harvest.q,m=SB.mods(),y=S.yr,why=[];if(y.dry>=cfg.spellDays)why.push('dry spells');if(y.storm>=cfg.spellDays)why.push('storms');if(y.flood>=cfg.spellDays)why.push('flooding');
  if(raw>=.95&&!why.length)return'';const pct=Math.round(m.yield*100);return` Harvest at ${pct} percent`+(why.length?` (${why.join(', ')} this year)`:raw<.95?' (last year weather)':'')+(m.yieldBuf>.02?`, eased by ${Math.round(m.yieldBuf*100)} percent of the loss from the granary stock.`:'.')}catch(e){return''}};
 // wrap mods() once: yield gets the granary buffer. Raw value stays in yieldRaw.
 ECOR.wrap=function(){try{const SB=window.__SETB;if(!SB||SB.__ecor)return;SB.__ecor=1;const m0=SB.mods;SB.mods=function(){const m=m0.apply(this,arguments);m.yieldRaw=m.yield;if(m.yield<1){const b=ECOR.buffer();m.yieldBuf=+b.toFixed(3);m.yield=+(m.yield+(1-m.yield)*b).toFixed(3)}else m.yieldBuf=0;return m}}catch(e){console.warn('[economy mods]',e)}};
 setTimeout(ECOR.wrap,0);
 // dawn hook, save section
 ECOR.dawn=function(){try{ECOR.wrap();if(!lots.seeded||!EC)return;ECOR.weatherDay();ECOR.rescue();ECOR.grant();ECOR.floor()}catch(e){console.warn('[economy dawn]',e)}};
 const reg=()=>{OORT.on('dawn','economy',ECOR.dawn,{order:62});
  OORT.save.register('economy',{version:ECOR.VER,order:79,save:()=>JSON.parse(JSON.stringify(S)),load:d=>{if(d&&typeof d==='object'){S.low=d.low|0;S.grants=d.grants|0;S.moves=d.moves|0;if(d.yr)S.yr=Object.assign({y:-1,dry:0,storm:0,flood:0,said:{}},d.yr)}},migrate:{0:d=>d||{}}})};
 try{reg()}catch(e){setTimeout(()=>{try{reg()}catch(x){console.warn('[economy reg]',x)}},0)}
 window.__ECOR=ECOR})();
"""
# wages: a short Hearth never goes negative
rep("pay(P,a,w,'',1)}","__ECOR.payW(P,a,w)}")
# deliveries to a Hearth-funded site wait unpaid rather than driving the Hearth negative
rep(",b?'bricks':'beams',1)}",",b?'bricks':'beams',__ECOR.deliverNeg(L))}")
# the helper block sits in front of function ecCheck (after payday); payday ends with the Hearth floor check
rep("ecCheck()}\nfunction ecCheck(","__ECOR.floor();ecCheck()}\n"+_ECOR_JS+"\nfunction ecCheck(")
# ledger: harvest cause line after the recent log
rep("(EC.led.length?' Recent: '+EC.led.slice(-3).join(' '):'')}","(EC.led.length?' Recent: '+EC.led.slice(-3).join(' '):'')+(window.__ECOR?__ECOR.harvestLine():'')}")
