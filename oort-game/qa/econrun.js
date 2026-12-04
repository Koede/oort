// econ sampler: purse, chest, hearth, prices, ledger every N days. Env: OORT_HTML, SEED, DAYS, EVERY, OUT
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const E=process.env,HTML=path.resolve(E.OORT_HTML),THREE='/mnt/project-files/oort-game/test/three.min.js';
const SEED=+(E.SEED||1001),DAYS=+(E.DAYS||100),EVERY=+(E.EVERY||10),OUT=E.OUT||'out.json';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:800,height:500}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync(THREE,'utf8'),contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+HTML+'?ff=0&seed='+SEED);await p.waitForFunction(()=>!!window.__oort,null,{timeout:120000});
await p.evaluate(()=>{__FF.hudOn=false;__oort.start()});await p.waitForTimeout(800);
const rows=[];let next=EVERY;
for(;;){const r=await p.evaluate(([g])=>{__FF.runDays(Math.max(0,g-OORT.clock.day),4000);return OORT.clock.day},[next]);
 if(r>=next){const s=await p.evaluate(()=>{const o=__oort,P=o.EC,d=(x)=>Math.round(x.v/10);let cl=[];try{cl=OORT.cause.all().length}catch(e){}
  return{day:OORT.clock.day,pop:o.agents.length,built:typeof built==='number'?built:null,purse:d(P.player),chest:d(P.chest),hearth:d(P.hearth),tower:d(P.tower),loaf:P.P&&P.P.loaf,brick:P.P&&P.P.brick,plank:P.P&&P.P.plank,causes:cl,famine:window.__SETB&&__SETB.S.famine?!!__SETB.S.famine.on:null,led:P.led.slice(-6)}});
  rows.push(s);console.log(JSON.stringify(Object.assign({},s,{led:undefined})));next+=EVERY;if(r>=DAYS)break}}
fs.writeFileSync(OUT,JSON.stringify({seed:SEED,rows,errs:errs.slice(0,10)},null,1));await b.close()})();
