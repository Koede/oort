const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:560}});
p.on('console',m=>{const t=m.text();if(m.type()=='error'||m.type()=='warning'||t.includes('OORT'))console.log('C',m.type(),t.slice(0,300))});p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'test/three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
const url='file://'+process.cwd()+'/kingdom-of-oort.html';
const SUM=()=>{const o=__oort;const r=x=>Math.round(x*1000)/1000;return {day:o.save&&OORT.clock.day,T:r(o.T),built:o.lots.filter(l=>l.done).length,ST:Object.fromEntries(Object.entries(o.ST).map(([k,v])=>[k,r(v)])),pop:o.agents.length,
 jobs:o.agents.map(a=>a.cls[0]+(a.job||'')[0]).join(''),names:o.agents.map(a=>a.name).join(',').length,
 lots:o.lots.map(l=>l.name+' '+(l.done?'done':l.placed+'/'+l.ps.length)),lv:[1,2,3].map(l=>o.lvA.filter(v=>v==l).length),tread:Math.round(o.tread.reduce((s,v)=>s+v,0)),
 H:o.H.count,coin:o.EC?Math.round(o.EC.total||0):null,sm:o.SM&&o.SM.arrived,bz:o.BZ&&o.BZ.open,stalls:o.BZ&&o.BZ.stalls.length}};
const days=+(process.env.DAYS||3);if(process.env.FREEZE)await p.clock.install();
await p.goto(url+'?new&seed=20261126');await (process.env.FREEZE?p.clock.runFor(3500):p.waitForTimeout(3500));
await p.evaluate(()=>__oort.start());await (process.env.FREEZE?p.clock.runFor(500):p.waitForTimeout(500));if(process.env.BZ)await p.evaluate(()=>__oort.bzForce());
await p.evaluate(d=>{const o=__oort;while(OORT.clock.day<d||OORT.clock.dayF<.5)o.sim(.25)},days);
const A=await p.evaluate(SUM);
const meta=await p.evaluate(async()=>{let t0=performance.now();const env=__oort.save.snapshot();const snap=performance.now()-t0;const sec=Object.fromEntries(Object.entries(env.sections).map(([k,v])=>[k,JSON.stringify(v).length]));console.log('OORT snapshot ms',Math.round(snap),JSON.stringify(sec));t0=performance.now();const m=await __oort.save.now('manual');return {...m,ms:Math.round(performance.now()-t0)}});
console.log('save meta',JSON.stringify(meta));
await p.evaluate(()=>{const o=__oort;const d=OORT.clock.day+1;while(OORT.clock.day<d||OORT.clock.dayF<.5)o.sim(.25)});
const A2=await p.evaluate(SUM);
await p.goto(url+'?resume=manual');await (process.env.FREEZE?p.clock.runFor(3500):p.waitForTimeout(3500));
const ok=await p.evaluate(d0=>new Promise(res=>{let n=0;const ch=new MessageChannel();ch.port1.onmessage=()=>f();const f=()=>{if(!OORT.clock.paused&&OORT.clock.day>=d0)return res(true);if(n++>2e6)return res(false);ch.port2.postMessage(0)};f()}),A.day);
console.log('restored',ok,await p.evaluate(()=>JSON.stringify(OORT.save.resuming&&OORT.save.resuming.meta)));
const B=await p.evaluate(SUM);
await p.evaluate(()=>__oort.start());await (process.env.FREEZE?p.clock.runFor(300):p.waitForTimeout(300));
await p.evaluate(()=>{const o=__oort;const d=OORT.clock.day+1;while(OORT.clock.day<d||OORT.clock.dayF<.5)o.sim(.25)});
const B2=await p.evaluate(SUM);
const cmp=(x,y)=>{for(const k in x){const a=JSON.stringify(x[k]),b=JSON.stringify(y[k]);console.log(a===b?'  same':'  DIFF',k,a===b?'':'\n     before '+a.slice(0,400)+'\n     after  '+b.slice(0,400))}};
console.log('== at save vs after restore');cmp(A,B);
console.log('== one day on: original vs resumed');cmp(A2,B2);
await p.screenshot({path:'/tmp/claude-0/-home-claude/8094d63b-d087-5128-bafd-f12aca9e85a7/scratchpad/e4-resumed.png'});
await b.close()})()
