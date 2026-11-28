const {chromium}=require('playwright');const path=require('path');
const [,,file,days='100',seed='20261126']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:560}});
p.on('console',m=>{const t=m.text();if(m.type()=='error'&&!/fonts|pack\/index|ERR_FAILED/.test(t)||/OORT save|resume failed/.test(t))console.log('C',t.slice(0,300))});p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
const dir=path.dirname(path.resolve(file));
await p.route('**/three.min.js',r=>r.fulfill({path:dir+'/three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.g*/**',r=>r.abort());
const url='file://'+path.resolve(file);
const SUM=()=>{const o=__oort,M=__mods,r=x=>Math.round(x*100)/100,OR=M.OR;return {day:OORT.clock.day,pop:o.agents.length,built:o.lots.filter(l=>l.done).length,
 ST:['wheat','flour','bread','ashlar','rough','beam','mined'].map(k=>r(o.ST[k]||0)).join(' '),
 gn:M.GN.all.map(b=>b.kind+':'+b.st+(b.on?'on':b.go?'go':'-')+'@'+Math.round(b.x)+','+Math.round(b.z)).join(' '),plots:o.plots.length,
 farmerPlots:o.agents.filter(a=>a.job==='farmer'&&a.plot).map(a=>o.plots.indexOf(a.plot)).join(','),
 ore:OR&&{R:OR.R,veins:OR.veins.map(v=>v.m+r(v.left)).join(','),bl:OR.bl.state+'@'+Math.round(OR.bl.x)+','+Math.round(OR.bl.z),bars:r(OR.bars),bay:r(OR.bay.iron),char:r(OR.char),tills:o.EC&&o.EC.till.bloom?'ok':'missing'},
 subs:o.agents.filter(a=>a.miner||a.smelter||a.stoker||a.collier).length,
 fd:M.FD&&JSON.stringify({n:M.FD.n,seen:M.FD.seen,wait:M.FD.wait,h:M.FD.hist.length}),fi:Math.round(M.FI.S),
 rng:['foundational','ore','grain'].map(k=>OORT.rng(k).getState()).join(','),coin:Math.round(o.ecSum())}};
await p.goto(url+'?new&seed='+seed);await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(800);
await p.evaluate(d=>{const o=__oort;while(OORT.clock.day<d||OORT.clock.dayF<.5)o.sim(.25)},+days);
const A=await p.evaluate(SUM);
const meta=await p.evaluate(async()=>{const env=__oort.save.snapshot();const sec=Object.fromEntries(Object.entries(env.sections).map(([k,v])=>[k,JSON.stringify(v).length]));const m=await __oort.save.now('manual');return {sec,ok:!!m}});
console.log('saved sections',JSON.stringify(meta.sec));
await p.evaluate(()=>{const o=__oort;const d=OORT.clock.day+4;while(OORT.clock.day<d||OORT.clock.dayF<.5)o.sim(.25)});
const A2=await p.evaluate(SUM);
await p.goto(url+'?resume=manual');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
const ok=await p.evaluate(()=>new Promise(res=>{let n=0;const f=()=>{if(!OORT.clock.paused&&OORT.clock.day>1)return res(true);if(n++>400)return res(false);setTimeout(f,50)};f()}));
const B=await p.evaluate(SUM);
await p.evaluate(()=>__oort.start());await p.waitForTimeout(300);
await p.evaluate(()=>{const o=__oort;const d=OORT.clock.day+4;while(OORT.clock.day<d||OORT.clock.dayF<.5)o.sim(.25)});
const B2=await p.evaluate(SUM);
const cmp=(x,y)=>{for(const k in x){const a=JSON.stringify(x[k]),b=JSON.stringify(y[k]);console.log(a===b?'  same':'  DIFF',k,a===b?'':'\n     A '+a.slice(0,300)+'\n     B '+b.slice(0,300))}};
console.log('restored',ok);console.log('== at save vs after restore');cmp(A,B);console.log('== four days on: original vs resumed');cmp(A2,B2);
await b.close()})()
