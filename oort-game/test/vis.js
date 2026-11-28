const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:600,height:400}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.route('http://oort.test/**',r=>{const f=path.join(process.cwd(),new URL(r.request().url()).pathname);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html; charset=utf-8':'application/json'});else r.fulfill({status:404,body:''})});
await p.goto('http://oort.test/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
console.log(await p.evaluate(()=>{const o=__oort;const seen={};let maxIn=0,visits=0;const seers0=o.agents.filter(a=>a.cls==='seer').length;
 // force seers to exist for the test
 for(let i=0;i<2;i++)o.agents.push; 
 for(let k=0;k<4800*2;k++){o.sim(.1);const s=o.agents.filter(a=>a.cls==='seer');for(const a of s){seen[a.st]=(seen[a.st]||0)+1}maxIn=Math.max(maxIn,o.QH.inside);}
 return JSON.stringify({seers0,seers:o.agents.filter(a=>a.cls==='seer').length,seen,maxIn,T:o.T,log:document.getElementById('log')&&document.getElementById('log').innerText.slice(-600)})}));
await b.close()})()
