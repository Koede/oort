// Carry module test: boots a build, runs DAYS game days with __oort.sim, records building pace and which loads people carry.
// OORT_HTML=<build> DAYS=20 SEED=3 node carry-test.js  -> prints JSON. Compare a build without carry.py against one with it.
const {boot,begin,HTML}=require('./lib');const DAYS=+(process.env.DAYS||20);
(async()=>{const {b,p,errs}=await boot();if(process.env.SEED){await p.goto('file://'+HTML+'?seed='+process.env.SEED);await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000})}await begin(p,1500);
 const r=await p.evaluate(days=>{const o=__oort,rows=[],kinds={},trip={};const t0=Date.now();
  for(let d=0;d<days;d++){for(let h=0;h<24;h++){for(let i=0;i<80;i++)o.sim(.25);
    for(const a of o.agents)if(a.carry&&a.carry.visible){const k=(a.ldk||'box')+(a.ldsub?':'+a.ldsub:'');kinds[k]=(kinds[k]||0)+1;const j=a.job||'builder';(trip[j]||(trip[j]={}))[a.ldn||a.n||0]=1}}
   const S=o.ST;rows.push({day:d+1,built:o.lots.filter(l=>l.done).length,act:o.lots.filter(l=>l.active&&!l.done).length,placed:o.lots.reduce((s,l)=>s+(l.placed||0),0),pop:o.agents.length,ashlar:S.ashlar|0,rough:S.rough|0,beam:S.beam|0,bread:S.bread|0,wheat:S.wheat|0,flour:S.flour|0})}
  for(const j in trip)trip[j]=Object.keys(trip[j]).map(Number).sort((a,b)=>a-b);
  return{rows,kinds,trip,ms:Date.now()-t0,carry:!!window.__carry}},DAYS);
 r.errs=errs.slice(0,5);console.log(JSON.stringify(r));await b.close()})();
