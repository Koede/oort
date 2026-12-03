// Economy adoption tests (adopt/economy.py). Run: OORT_HTML=../kingdom-of-oort.html node economy.test.js
const {boot,begin,Rec}=require('./lib');
(async()=>{const R=new Rec(),{b,p,errs,warns}=await boot();await begin(p,1500);
const T=await p.evaluate(()=>{const o=__oort,E=()=>o.EC,out={},days=n=>{for(let i=0;i<n*2000;i++)o.sim(.25)},cons=()=>Math.abs(o.ecSum()-(E().total+E().minted-E().sunk))<=2;
 days(3);const e=E(),C=window.__ECOR;out.hasEcor=!!C;
 // 1. Hearth never negative under a hard squeeze (wages and deliveries), coin conserved
 const set=(h,c)=>{e.total+=h-e.hearth.v+c-e.chest.v;e.hearth.v=h;e.chest.v=c};set(0,40000);let minH=0,okc=true;for(let d=0;d<6;d++){days(1);minH=Math.min(minH,e.hearth.v);okc=okc&&cons()}out.minH=minH;out.cons1=okc;
 set(0,0);minH=0;for(let d=0;d<3;d++){days(1);minH=Math.min(minH,e.hearth.v);okc=okc&&cons()}out.minH2=minH;out.cons1b=okc;
 // 2. Crown grant
 set(0,60000);C.S.low=4;const c0=e.chest.v,h0=e.hearth.v,g0=C.S.grants;C.dawn();out.grant={g:C.S.grants-g0,moved:h0===0&&e.hearth.v>0,share:Math.round((c0-e.chest.v)/c0*1000)/1000,cons:cons(),log:e.led.some(x=>/Crown grant for the works/.test(x))};
 set(0,100);C.S.low=9;const g1=C.S.grants;C.dawn();out.noGrantPoorChest=C.S.grants===g1;
 // 3. Famine rescue
 const SB=window.__SETB;SB.S.famine.on=1;SB.S.famine.streak=3;
 for(const a of o.agents)if(a.job==='farmer')a.job=undefined;
 const f0=o.agents.filter(a=>a.job==='farmer').length,bw=o.agents.filter(a=>a.cls==='worker'&&!a.job).length+o.agents.filter(a=>a.job==='porter').length;
 const m=C.rescue();out.rescue={f0,f1:o.agents.filter(a=>a.job==='farmer').length,bw,moved:!!m};
 const pick2=(()=>{ // deterministic: same state, same pick
   const c=C.candidates().length;return c})();out.cands=pick2;
 SB.S.famine.streak=6;const bread0=o.ST.bread;for(const k of['bread','flour','wheat'])o.ST[k]=0;C.rescue();out.topUp=o.ST.bread>0;
 // 4. mood
 SB.S.famine.on=0;SB.S.famine.streak=0;SB.S.mood=-10;let mm=C.mood();out.moodLow=mm;SB.S.mood=10;out.moodHigh=C.mood();SB.S.mood=-10;days(12);out.moodAfter=SB.S.mood;
 // 5. yield and weather cause
 for(const k of['bread','flour','wheat'])o.ST[k]=0;SB.S.harvest.q=.6;const y0=SB.mods();o.ST.bread=o.agents.length*SB.cfg.perDay*30;const y1=SB.mods();SB.S.harvest.q=1;out.yield={bare:y0.yield,fed:y1.yield,raw:y1.yieldRaw};
 SB.S.harvest.q=.6;const W=OORT.weather;const keep={m:W.month,r:W.rain,f:W.farmWater};try{W.month=4;W.rain=0;W.farmWater=0}catch(x){}
 C.S.yr={y:0,dry:0,storm:0,flood:0,said:{}};for(let i=0;i<3;i++)C.weatherDay();out.weatherSaid=C.S.yr.said;out.cause=(OORT.cause.recent?OORT.cause.recent(5):[]).map(x=>x.text||x).join(' | ');out.ledger=(window.__ECOR.harvestLine()||"");
 try{W.month=keep.m;W.rain=keep.r;W.farmWater=keep.f}catch(x){}
 return out});
const chk=(id,name,ok,d)=>R.check(id,'P0',name,ok,d===undefined?'':JSON.stringify(d).slice(0,300));
chk('E0','economy block present',T.hasEcor);
chk('E1','Hearth never negative (wages and deliveries), coin conserved',T.minH>=0&&T.minH2>=0&&T.cons1&&T.cons1b,{minH:T.minH,minH2:T.minH2});
chk('E2','Crown grant: 5 percent of the Chest, logged, conserved',T.grant.g===1&&T.grant.moved&&Math.abs(T.grant.share-.05)<.002&&T.grant.cons&&T.grant.log,T.grant);
chk('E2b','no grant when the Chest cannot cover pay',T.noGrantPoorChest);
chk('E3','famine streak 3 moves exactly one builder or porter to farmer',T.rescue.f1===T.rescue.f0+1&&T.rescue.moved,T.rescue);
chk('E3b','famine streak 6 tops up bread through setbacks.relief',T.topUp);
chk('E4','mood low: work about 20 percent slower, arrivals floored; high mood faster',T.moodLow.workMul>=.75&&T.moodLow.workMul<=.85&&T.moodLow.arrivalMul>=.3&&T.moodHigh.arrivalMul>T.moodLow.arrivalMul,[T.moodLow,T.moodHigh]);
chk('E4b','mood recovers by itself',T.moodAfter>-10,T.moodAfter);
chk('E5','yield: granary buffer softens a bad harvest, never above 1',T.yield.bare===.6&&T.yield.fed>.6&&T.yield.fed<=1,T.yield);
chk('E5b','drought cause logged and shown in the ledger',!!T.weatherSaid.dry&&/dry spell/i.test(T.cause)&&/Harvest at/.test(T.ledger),{said:T.weatherSaid,ledger:T.ledger.slice(-160)});
const bad=warns.filter(w=>/conserved/.test(w));chk('E6','no coin-conservation warnings in console',!bad.length,bad.slice(0,2));
const real=errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e));chk('E7','no page errors',!real.length,real.slice(0,3));
const s=R.summary();console.log(s);await b.close();process.exit(s.fail?1:0)})();
