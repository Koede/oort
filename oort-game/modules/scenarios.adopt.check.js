// node scen.adopt.check.js <built html>  : boots each scenario headless, checks plan applied, no page errors, hooks, save/resume
const path=require('path');process.env.OORT_HTML=path.resolve(process.argv[2]||'kingdom-of-oort.html');
process.env.THREE=process.env.THREE||'/mnt/project-files/oort-game/test/three.min.js';
const {boot,begin}=require(process.env.QA_LIB||'./qa/lib');
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{for(const id of ['greenledge','harbour','ruins','millford']){
 const {b,p,errs}=await boot({});const HTML='file://'+process.env.OORT_HTML;
 await p.goto(HTML+'?new&seed=4242&scenario='+id);await p.waitForFunction(()=>!!window.__oort&&window.__scenario,null,{timeout:60000});await begin(p,800);
 const r=await p.evaluate(()=>{const W=__scenario.SCW,o=__oort;const jobs={};for(const a of o.agents)if(a.job)jobs[a.job]=(jobs[a.job]|0)+1;
  return{id:W.plan.id,m:W.plan.month,pop:o.agents.length,jobs,ST:{...o.ST||{}},lots:o.lots?o.lots.length:-1,y0:window.__OORT_Y0,chest:o.EC&&o.EC.chest.v,PL:[o.PL.x,o.PL.y,o.PL.z],tourStops:__opening.OP&&0}});
 console.log(id,JSON.stringify(r));
 const s=await p.evaluate(()=>{for(let i=0;i<20000;i++)__oort.sim(.12);return{d:OORT.clock.day,pop:__oort.agents.length,hk:__scenario.SCW.hk.fired,fl:__scenario.SCW.flags,env:OORT.save.snapshot()}});
 console.log('  after 20k:',JSON.stringify({d:s.d,pop:s.pop,hk:s.hk,fl:s.fl}));
 const e1=errs.filter(e=>!IGN.test(e));ok(!e1.length,id+' no page errors'+(e1.length?': '+e1.slice(0,4).join(' | '):''));
 ok(s.env.sections.scenario&&s.env.sections.scenario.data.plan.id===id,id+' scenario section saved');
 errs.length=0;await p.evaluate(async e=>{await OORT.save.write('x',e);OORT.save.resumeNext('x')},s.env);await p.reload();await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,800);
 const q=await p.evaluate(()=>({id:__scenario.SCW.plan.id,y0:window.__OORT_Y0,fl:__scenario.SCW.flags}));
 const e2=errs.filter(e=>!IGN.test(e)&&!/Loading it anyway/.test(e));ok(q.id===id&&!e2.length,id+' resume keeps scenario, y0 '+q.y0+(e2.length?': '+e2.slice(0,3).join('|'):''));
 await b.close()}
 console.log(fail?fail+' failed':'all pass');process.exit(fail?1:0)})();
