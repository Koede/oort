// world adoption group test: OORT_HTML=<build with adopt/world.py> node qa/world-test.js
// 1 fish boats plan after the day rolls (never sail before 05:30), 2 animal wander is seeded (no Math.random in pkBeasts), 3 castle2 installed and spawn hook works.
const {boot,begin,HTML}=require('./lib');let fail=0;const say=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fail++};
(async()=>{const {p,errs}=await boot();await p.goto('file://'+HTML+'?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,1500);
 const r=await p.evaluate(async()=>{const o=__oort,out={};
  
  const a=__wld.rn('animal.dog',0),b=__wld.rn('animal.dog',0),c=__wld.rn('animal.dog',1);const A=[a(),a(),a()],B=[b(),b(),b()],C=[c(),c(),c()];
  out.same=JSON.stringify(A)===JSON.stringify(B);out.diff=JSON.stringify(A)!==JSON.stringify(C);out.range=A.every(x=>x>=0&&x<1);
  out.castle2=typeof __wld.c2==='object'&&typeof __wld.c2.install==='function';
  const ag=__wld.spawn({cls:'common',sex:'f',name:'Test Cook',key:'cook:0',role:'cook'});out.spawn=!!ag&&ag.pkSex==='f'&&ag.name==='Test Cook'&&ag.cls==='common';
  const gw=__wld.spawn({cls:'warden',sex:'m',name:'Gate Man',key:'g'});out.warden=!!gw&&gw.cls==='warden';
  const FI=o.FI;for(let i=0;i<14*1920;i++)o.sim(.25);FI.setQuay(1);for(let i=0;i<40;i++)await new Promise(r=>requestAnimationFrame(r));
  out.all=[];for(let d=0;d<3;d++){const n0=Math.floor(o.T);while(Math.floor(o.T)===n0)o.sim(.25);   // just past midnight
  for(let i=0;i<6;i++)await new Promise(r=>requestAnimationFrame(r));out.all.push(...FI.boats.map(b=>b.trip?+(b.trip.t0%24).toFixed(2):null))}
  out.nb=FI.boats.length;out.nsh=FI.shoals.length;out.quay=FI.quay;out.hour=+((o.T%1)*24).toFixed(2);out.t0=out.all;return out});
 {const H=require('fs').readFileSync(HTML,'utf8'),i=H.indexOf('function pkBeasts'),j=H.indexOf('// Birds:',i);say(i>0&&!/Math\.random/.test(H.slice(i,j)),'pkBeasts has no Math.random')}say(r.same&&r.diff&&r.range,'animal stream: same id+index repeats, other index differs, in [0,1)');
 say(r.castle2,'CASTLE2 present');say(r.spawn&&r.warden,'castle staff spawn hook returns people with name, sex, class');
 const planned=r.t0.filter(x=>x!=null);say(planned.length>0&&planned.every(x=>x>=5.4),`boats plan after midnight (hour ${r.hour}): trips start ${JSON.stringify(r.t0)}, boats ${r.nb}, shoals ${r.nsh}, quay ${r.quay}`);
 const e=errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e));say(!e.length,'no page errors'+(e.length?': '+e.slice(0,3).join(' | '):''));
 process.exit(fail?1:0)})();
