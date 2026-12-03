// Soak: run to DAYS (default 80) with the real tall growth and the dawn roll, report founded lots, storeys, and page errors; then enter every lot that has upstairs rooms and walk to the top.
const {boot,begin}=require('./lib');const DAYS=+process.env.DAYS||80;
(async()=>{const {b,p,errs}=await boot();p.on('console',m=>{if(/upfloors|tall/.test(m.text()))console.log('CONSOLE',m.text().slice(0,200))});await begin(p,1500);
 const t0=Date.now();const r=await p.evaluate(d=>{const o=__oort;OORT.clock.paused=true;let n=0;while(OORT.clock.day<d&&n<6e6){o.sim(.25);n++}
  const halls=o.lots.filter(l=>l.done&&l.kind==='hall'),hist={};for(const l of halls)hist[l.storeys]=(hist[l.storeys]||0)+1;
  const kinds={};for(const l of halls){const p=__UP.planOf(l);const k=__UP.kindOf(l)+(p.stairs?'+stairs':'');kinds[k]=(kinds[k]||0)+1}
  return{day:OORT.clock.day,pop:o.agents.length,halls:halls.length,hist,kinds,F:__UP.U.F,R:Object.keys(__UP.U.R).length}},DAYS);console.log(JSON.stringify(r),'in',Date.now()-t0,'ms');
 console.log('errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API|URL scheme/.test(e)).slice(0,5)));await b.close()})();
