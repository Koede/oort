// Soak test (issue #60): one headless browser per seed, the sim run day by day, with a scripted drought and scripted raids.
//   node soak.js     writes results/soak-<date>.json and prints one line per seed plus a summary
// Env (defaults in brackets):
//   SOAK_SEEDS [20]        number of seeds        SOAK_DAYS [1000]   game days per seed
//   SOAK_JOBS [1]          seeds run at once (4 is safe on a 4-core box, each seed is one Chromium)
//   SOAK_SEED_BASE [1001]  seed i is base+i        SOAK_DROUGHT [200,230]  drought days [from,to)
//   SOAK_RAIDS [400,700]   raid days               OORT_HTML, THREE  as in lib.js
// Scripted events are test-side only; no game file is changed.
//   drought: while the clock day is in [from,to), OORT.weather is pinned dry (rain 0, wet 0, farmWater 0, kind dry)
//            before and after every sim step. The game's own dawn code (economy weatherDay, setbacks harvest stress)
//            then reads the dry weather. Hook: OORT.weather (the public weather state object, see weather.js).
//   raid:    at the first day boundary on or after each raid day where no raid is pending, window.__SETB.S.pending is
//            set to {kind:'raid', left:1}. The game's own threats() logic signs it at the next dawn and strike()
//            resolves it (raid, or repelled when covered). Hook: window.__SETB (setbacks module, exposed by the game).
// Days are read from OORT.clock.day. The seed comes from ?seed= (WORLD_SEED reads it when no save is resumed).
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));
const THREE=path.resolve(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
const E=process.env;
const SEEDS=+(E.SOAK_SEEDS||20),DAYS=+(E.SOAK_DAYS||1000),JOBS=Math.max(1,+(E.SOAK_JOBS||1)),BASE=+(E.SOAK_SEED_BASE||1001);
const [DFROM,DTO]=(E.SOAK_DROUGHT||'200,230').split(',').map(Number);
const RAIDS=(E.SOAK_RAIDS||'400,700').split(',').map(Number);
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;
const ARGS=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const MAX_STEPS=200000;   // per evaluate call: about 22 game days at 9000 steps a day, so a stuck clock cannot hang the run
// same three.js hook as lib.js: serve the local three build and expose the renderer as window.__R
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';

// runs inside the page: installs the per-day runner. Reads only what the game exposes (OORT, __oort, __SETB).
function install(){
  const S={pins:0,raids:{}};window.__soakS=S;
  const fin=x=>typeof x==='number'&&isFinite(x);
  window.__soakDay=function(cfg){
    const o=__oort,C=OORT.clock,W=OORT.weather,P=o.EC,SB=window.__SETB;
    const d0=C.day;
    // scripted raids, checked at the day boundary
    for(const rd of cfg.raids){
      const r=S.raids[rd];
      if(!r&&d0>=rd&&SB&&!SB.S.pending){S.raids[rd]={sched:d0,base:SB.S.stats.raids+SB.S.stats.repelled,resolved:null};SB.S.pending={kind:'raid',left:1,silent:0,signed:0}}
      else if(r&&r.resolved==null&&SB&&SB.S.stats.raids+SB.S.stats.repelled>r.base)r.resolved=d0;
    }
    // drought: pin the weather for every step of a day that starts inside [dFrom,dTo)
    const dry=d0>=cfg.dFrom&&d0<cfg.dTo;
    const pin=()=>{W.rain=0;W.kind='dry';W.name='dry';W.snow=false;W.wet=0;W.farmWater=0;W.gust=0;S.pins++};
    let n=0;
    if(dry)S.dryDays=(S.dryDays||0)+1;   // counted here: the game keeps no per-year dry-dawn counter (economy yr has none)
    while(C.day===d0&&n<cfg.maxSteps){if(dry)pin();o.sim(.12);n++;if(dry)pin()}
    // one read-only sample at the day boundary
    const sn=OORT.save.snapshot().sections;
    const bad=[];let neg=0,coinBad=0;
    for(const k in o.ST){const v=o.ST[k];if(typeof v==='number'){if(!fin(v))bad.push('ST.'+k);else if(v<0)neg++}}
    const purses=[['chest',P.chest],['hearth',P.hearth],['tower',P.tower],['granary',P.granary],['player',P.player]];
    for(const k in P.till)purses.push(['till.'+k,P.till[k]]);
    for(const k in P.shops)purses.push(['shop.'+k,P.shops[k]]);
    for(const [k,Pu] of purses)if(!fin(Pu.v))bad.push('purse.'+k);
    for(const a of o.agents)if(!fin(a.coin))coinBad++;
    if(!fin(P.P.loaf))bad.push('bread price');
    // The Crown Chest may be negative while the overdraft is in effect. It can go below zero during a day and the game
    // re-tests the overdraft at dawn (fiscal evalOd; state in sn.fiscal.data.od). The limit is the game's own, 200 + 2 per
    // person (fiscal cfg odBase, odPerHead). Below that limit the Chest has run past its overdraft: a failure.
    const od=sn.fiscal.data.od;const pv=[];const lim=200+2*o.agents.length;
    if(P.chest.v/10<-lim)pv.push('Crown Chest '+(P.chest.v/10).toFixed(1)+' dr is below the overdraft limit -'+lim+' dr (od '+od+')');
    if(P.player.v<0)pv.push('player purse '+(P.player.v/10).toFixed(1)+' dr');
    const odLag=P.chest.v<0&&od==='ok';
    return{day:d0,endDay:C.day,steps:n,pop:o.agents.length,od,odLag,lim,chestDr:+(P.chest.v/10).toFixed(1),
      nanN:bad.length+coinBad,bad:bad.slice(0,5),coinBad,neg,pvN:pv.length,pv:pv.slice(0,3),
      dry:S.dryDays||0,harvestQ:+sn.setbacks.data.harvest.q.toFixed(3),
      raids:SB.S.stats.raids,repelled:SB.S.stats.repelled,pending:!!SB.S.pending,pins:S.pins};
  };
}

async function runSeed(seed){
  const t0=Date.now();const b=await chromium.launch({args:ARGS});
  try{
    const p=await b.newPage({viewport:{width:1100,height:650}});
    const errs=[];
    p.on('pageerror',e=>errs.push(e.message+' @ '+((e.stack||'').split('\n')[1]||'').trim()));
    p.on('console',m=>{if(m.type()==='error')errs.push('console.error: '+m.text().slice(0,300))});
    const src=fs.readFileSync(THREE,'utf8')+HOOK;
    await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));
    await p.route('**/fonts.googleapis.com/**',r=>r.abort());
    await p.goto('file://'+HTML+'?seed='+seed);
    await p.waitForFunction(()=>!!window.__oort,null,{timeout:120000});
    await p.evaluate(()=>__oort.start());await p.waitForTimeout(1000);
    await p.evaluate(install);
    const samples=[];let stalled=false;
    for(;;){
      const s=await p.evaluate(cfg=>window.__soakDay(cfg),{dFrom:DFROM,dTo:DTO,raids:RAIDS,maxSteps:MAX_STEPS});
      samples.push(s);
      if(s.endDay>=DAYS)break;
      if(s.steps>=MAX_STEPS&&s.endDay===s.day){stalled=true;break}
    }
    const raidRec=await p.evaluate(()=>window.__soakS.raids);
    const ferrs=errs.filter(e=>!IGN.test(e));
    const last=samples[samples.length-1];
    const inWin=samples.filter(s=>s.day>=DFROM&&s.day<DTO);
    const at=d=>samples.find(s=>s.day>=d);
    const a=at(DFROM),z=at(DTO);
    const dryDays=a&&z&&z.day>=DTO?z.dry-a.dry:null;   // drought days the soak pinned dry (counted in the loop)
    const raids=RAIDS.map(rd=>{const r=raidRec[rd];return{day:rd,sched:r?r.sched:null,resolved:r?r.resolved:null}});
    const pops=samples.map(s=>s.pop);
    const trace=samples.filter((s,i)=>i%50===0||s.day===DFROM||s.day===DTO||RAIDS.includes(s.day)||i===samples.length-1).map(s=>({day:s.day,pop:s.pop,od:s.od,chestDr:s.chestDr,harvestQ:s.harvestQ,dry:s.dry,raids:s.raids,repelled:s.repelled,steps:s.steps}));
    const res={seed,finalDay:last?last.endDay:null,daysRun:samples.length,stalled,pop:last?last.pop:null,minPop:Math.min(...pops),
      pageErrors:ferrs.length,errSample:ferrs.slice(0,3),
      nanDays:samples.filter(s=>s.nanN>0).length,nanSample:samples.filter(s=>s.nanN>0).slice(0,2).map(s=>({day:s.day,bad:s.bad,coinBad:s.coinBad})),
      negStockDays:samples.filter(s=>s.neg>0).length,
      purseViolations:samples.reduce((n,s)=>n+s.pvN,0),purseSample:samples.filter(s=>s.pvN>0).slice(0,2).map(s=>({day:s.day,od:s.od,pv:s.pv})),
      minChestDr:Math.min(...samples.map(s=>s.chestDr)),overdraftLimitDr:last?last.lim:null,
      negChestDays:samples.filter(s=>s.chestDr<0).length,odLagDays:samples.filter(s=>s.odLag).length,
      droughtDryDays:dryDays,droughtPins:last?last.pins:0,droughtMinHarvestQ:inWin.length?Math.min(...inWin.map(s=>s.harvestQ)):null,
      raids,wallMs:Date.now()-t0,msPerDay:(Date.now()-t0)/Math.max(1,samples.length)};
    res.checks=checks(res);res.trace=trace;
    return res;
  }finally{await b.close()}
}

// per-seed checks: pass, fail, or skip (the run did not reach the event day)
function checks(r){
  const reached=r.finalDay>=DAYS&&!r.stalled;const c={};
  c.SK01={pass:reached,detail:`final day ${r.finalDay} of ${DAYS}${r.stalled?' (stalled)':''}`};
  c.SK02={pass:r.pageErrors===0,detail:r.pageErrors?r.errSample.join(' | '):'none'};
  c.SK03={pass:r.nanDays===0,detail:r.nanDays?'NaN in money or food on '+r.nanDays+' days; e.g. '+JSON.stringify(r.nanSample[0]):'no NaN in purses, stock, prices or coin'};
  c.SK04={pass:r.purseViolations===0,detail:r.purseViolations?'purse below zero beyond the overdraft: '+JSON.stringify(r.purseSample[0]):`lowest Crown Chest ${r.minChestDr} dr (limit -${r.overdraftLimitDr}); below zero on ${r.negChestDays} day boundaries, ${r.odLagDays} of them still od ok (dawn lag)`};
  c.SK05={pass:r.negStockDays===0,detail:r.negStockDays?'negative stock on '+r.negStockDays+' days':'no negative stock'};
  c.SK06={pass:r.minPop>0,detail:`min population ${r.minPop}, final ${r.pop}`};
  if(DTO<=DAYS&&r.finalDay>=DTO)c.SK07={pass:r.droughtDryDays>=10&&r.droughtPins>0,detail:`dry dawns in [${DFROM},${DTO}): ${r.droughtDryDays}; weather pins ${r.droughtPins}; min harvest q ${r.droughtMinHarvestQ}`};
  else c.SK07={pass:null,detail:`drought [${DFROM},${DTO}) not reached (run stopped at day ${r.finalDay})`};
  const due=RAIDS.filter(d=>d<=r.finalDay);
  if(!due.length)c.SK08={pass:null,detail:`no raid day reached (raids at ${RAIDS.join(', ')})`};
  else{const bad=r.raids.filter(x=>x.day<=r.finalDay&&!(x.resolved!=null&&x.resolved-x.sched<=3));
    c.SK08={pass:bad.length===0,detail:r.raids.map(x=>`day ${x.day}: ${x.resolved!=null?'resolved day '+x.resolved:x.sched!=null?'scheduled day '+x.sched+' not resolved':'not scheduled'}`).join('; ')}}
  return c;
}

(async()=>{
  const seeds=[];for(let i=0;i<SEEDS;i++)seeds.push(BASE+i);
  const out=[],t0=Date.now();let next=0;
  const worker=async()=>{while(next<seeds.length){const seed=seeds[next++];
    let r;try{r=await runSeed(seed)}catch(e){r={seed,error:String(e&&e.message||e).slice(0,300),checks:{SK01:{pass:false,detail:'run threw'}}}}
    out.push(r);
    const ok=r.checks?Object.values(r.checks).every(c=>c.pass!==false):false;
    console.log((ok?'PASS':'FAIL')+' seed '+seed+(r.error?' ERROR '+r.error:` day ${r.finalDay} pop ${r.pop} ${Math.round(r.wallMs/1000)} s (${Math.round(r.msPerDay)} ms per day)`+Object.entries(r.checks).filter(([,c])=>c.pass===false).map(([k,c])=>' '+k+': '+c.detail).join(';')));}};
  await Promise.all(Array.from({length:JOBS},worker));
  out.sort((x,y)=>x.seed-y.seed);
  const ids=['SK01','SK02','SK03','SK04','SK05','SK06','SK07','SK08'];const summary={};
  for(const id of ids){const v=out.map(r=>r.checks&&r.checks[id]).filter(Boolean);summary[id]={pass:v.filter(c=>c.pass===true).length,fail:v.filter(c=>c.pass===false).length,skip:v.filter(c=>c.pass===null).length}}
  const wall=Date.now()-t0;const days=out.reduce((n,r)=>n+(r.daysRun||0),0);
  const doc={date:new Date().toISOString().slice(0,10),config:{seeds:SEEDS,days:DAYS,jobs:JOBS,seedBase:BASE,drought:[DFROM,DTO],raids:RAIDS,html:HTML},
    wallSeconds:Math.round(wall/1000),msPerGameDay:days?Math.round(wall/days*JOBS):null,summary,seeds:out};
  fs.mkdirSync(path.join(__dirname,'results'),{recursive:true});
  const file=path.join(__dirname,'results','soak-'+doc.date+'.json');fs.writeFileSync(file,JSON.stringify(doc,null,1));
  console.log('\nSUMMARY (seeds pass/fail/skip)');for(const id of ids)console.log(id.padEnd(6),JSON.stringify(summary[id]));
  console.log(`wall ${Math.round(wall/1000)} s for ${out.length} seed(s), ${days} game days, jobs ${JOBS}; wrote ${file}`);
  const failed=ids.some(id=>summary[id].fail>0);process.exit(failed?1:0);
})();
