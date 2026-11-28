// Headless run of the fishing crew in the real build. OORT_HTML=<build with hoistcarry.js + fishcrew.js> SEED=20261126 node fishcrew-run.js
// Grows the town for DAYS days, raises the Quay, then plays 2 days hour by hour and reports crew states, stand-in figures, hoist lifts and delivered creels.
const {boot,begin,HTML}=require('./lib');const DAYS=+(process.env.GROW||14),SPAWN=+(process.env.SPAWN||14),SAMPLES=+(process.env.SAMPLES||72),SEED=process.env.SEED||'20261126';
(async()=>{const {b,p,errs}=await boot();await p.goto('file://'+HTML+'?seed='+SEED);await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,1500);
 const r=await p.evaluate(async ([days,SPAWN,SAMPLES])=>{const o=__oort,out={log:[]};const FI=o.FI,FC=window.__fc,HC=window.__hc,CH=window.__ch;
  for(let i=0;i<days*1920;i++)o.sim(.25);
  out.pop=o.agents.length;out.civ=o.agents.filter(a=>a.cls==='common'||a.cls==='artisan').length;
  FC.cfg.named='any';FC.qaSpawn(SPAWN);FI.setQuay(1);for(let i=0;i<40;i++)await new Promise(r=>requestAnimationFrame(r));   // let FI.init run
  // run to the next dawn event (T crosses an integer), then to 04:30
  const n0=Math.floor(o.T);while(Math.floor(o.T)===n0)o.sim(.25);for(let i=0;i<Math.round(4.5*80);i++)o.sim(.25);
  out.hourStart=((o.T%1)*24).toFixed(2);
  out.trips=FI.boats.map(b=>b.trip?[+(b.trip.t0%24).toFixed(2),+(b.trip.t3%24).toFixed(2)]:null);
  out.crew=FC.S.crew.map(l=>l.map(a=>a.name));
  const frame=()=>new Promise(r=>requestAnimationFrame(r));
  const snap=()=>({h:+((o.T%1)*24).toFixed(2),st:FC.S.crew.flat().map(a=>a.fc.st[0]+(a.hcT?'*':'')).join(''),figs:FI.figs.length,lifts:HC.stat.lifts,del:HC.stat.delivered,y:+CH.y.toFixed(1),cargo:CH.cargo});
  for(let k=0;k<SAMPLES;k++){for(let i=0;i<20;i++)o.sim(.25);await frame();out.log.push(snap())}
  out.stat=FC.stat;out.hc=HC.stat;out.carry=window.__carry&&window.__carry.stats;
  out.titles=FC.S.crew.flat().map(a=>a.title);out.y=FC.S.crew.flat().map(a=>+a.y.toFixed(1));
  return out},[DAYS,SPAWN,SAMPLES]);
 console.log(JSON.stringify(Object.assign({},r,{log:undefined}))); for(const l of r.log)console.log(JSON.stringify(l));console.log('errs',errs.filter(e=>!/Fetch API|ERR_FAILED/.test(e)).slice(0,6));await b.close()})();
