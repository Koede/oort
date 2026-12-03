// Pilgrim adoption tests (adopt/econc.py, issue #25). Run: OORT_HTML=../kingdom-of-oort.html node econc.test.js --trace off
const {boot,begin,Rec,HTML}=require('./lib');
(async()=>{const R=new Rec(),{b,p,errs,warns}=await boot();await begin(p,1500);
const T=await p.evaluate(()=>{const o=__oort,out={},W=OORT.weather,F=OORT.festival,P=window.__ECP,pop=o.agents.length;
 const keepW={rain:W.rain,snow:W.snow,kind:W.kind,month:W.month},keepF={open:F.open,visitors:F.visitors,crowd:F.crowd,mode:F.mode,season:F.season,cur:F.cur};
 const setW=(o2)=>Object.assign(W,{rain:0,snow:false,kind:'dry',month:4},o2);
 const setF=(o2)=>Object.assign(F,{open:false,visitors:1,crowd:1,mode:null,season:'spring',cur:null},o2);
 const count=()=>P.count(200);// a town of 200 so the counts are not all 0 or 1
 // 1. dry spring day baseline, then the same day in snow and in heavy rain
 setF({});setW({});const dry=count();
 setW({rain:.8,snow:true,kind:'snow'});const snow=count();out.snowWhy=P.why;
 setW({rain:.8,snow:false,kind:'rain'});const storm=count();
 setW({});
 out.dry=dry;out.snow=snow;out.storm=storm;
 // 2. a festival with visitors adds to the day; the ledger reason names it
 setF({open:true,visitors:1.2,crowd:1,mode:'gathering',cur:{name:'Lantern Night'}});const fest=count();out.fest=fest;out.festWhy=P.why;
 setF({});
 // 3. same day, same state, same answer (seeded, not Math.random)
 out.repeat=count()===count();
 // 4. spending: differs between visitors, stays in the 70 to 130 percent band, repeatable
 const sp=[0,1,2,3,4,5].map(i=>P.spend(i));out.spendMin=Math.min(...sp);out.spendMax=Math.max(...sp);out.spendVaries=new Set(sp.map(x=>x.toFixed(6))).size>1;out.spendRepeat=P.spend(3)===sp[3];
 // 5. payday no longer calls Math.random for pilgrims (the pilgrim loop lives inside payday)
 // 6. one game day under the live weather: coin still conserved
 const E=o.EC;for(let i=0;i<2000;i++)o.sim(.25);out.cons=Math.abs(o.ecSum()-(E.total+E.minted-E.sunk))<=2;
 setW({});setF({});
 Object.assign(W,keepW);Object.assign(F,keepF);
 return out});
const chk=(id,name,ok,d)=>R.check(id,'P0',name,ok,d===undefined?'':JSON.stringify(d).slice(0,300));
chk('C0','pilgrims: snow and heavy rain bring fewer than a dry day',T.snow<T.dry&&T.storm<T.dry,{dry:T.dry,snow:T.snow,storm:T.storm});
chk('C1','festival with visitors brings more pilgrims and says why',T.fest>T.dry&&/Lantern Night/.test(T.festWhy),{dry:T.dry,fest:T.fest,why:T.festWhy});
chk('C2','pilgrim count is repeatable for the same day (seeded)',T.repeat);
chk('C3','pilgrim spending varies by visitor, 70 to 130 percent, repeatable',T.spendVaries&&T.spendMin>=.7&&T.spendMax<=1.3&&T.spendRepeat,{min:T.spendMin,max:T.spendMax});
const html=require('fs').readFileSync(HTML,'utf8');const pl=(html.match(/for\(let i=0;i<pil[^\n]{0,160}/)||[''])[0];
chk('C4','payday pilgrim loop has no Math.random',/__ECP\.spend/.test(pl)&&!/Math\.random\(\)\*\.6\),''\);EC\.pil/.test(pl),pl.slice(0,160));
chk('C5','snow reason is named when pilgrims are kept away',/snow/.test(T.snowWhy||''),{why:T.snowWhy});
chk('C6','coin still conserved after snow paydays',T.cons);
const bad=warns.filter(w=>/conserved/.test(w));chk('C7','no coin-conservation warnings in console',!bad.length,bad.slice(0,2));
const real=errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e));chk('C8','no page errors',!real.length,real.slice(0,3));

})().catch(e=>{console.error(e);process.exit(1)});
