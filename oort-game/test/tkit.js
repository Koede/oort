const {chromium}=require('playwright');const path=require('path'),fs=require('fs');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:900,height:600}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.route('http://oort.test/**',r=>{const f=path.join(process.cwd(),new URL(r.request().url()).pathname);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.json')?'application/json':'application/octet-stream'});else r.fulfill({status:404,body:''})});
await p.goto('http://oort.test/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(5000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(14000);
await p.evaluate(()=>document.querySelectorAll('#say,#hud,#log').forEach(e=>e.style.display='none'));
const L=JSON.parse(await p.evaluate(()=>JSON.stringify(__oort.lots.map(L=>({k:L.kind,x:L.x|0,z:L.z|0,d:!!L.done,kit:L.kit,pl:L.placed,n:L.ps.length,kd:!!L.kitDone})))));console.log(JSON.stringify(L));
let i=0;for(const l of L.filter(l=>l.kit).slice(0,3)){await p.evaluate(([x,z])=>{const o=__oort;o.PL.x=x+12;o.PL.z=z+12;o.PL.y=o.hAt(x+12,z+12)+1;o.PL.vy=0;o.setYaw(Math.atan2(12,12),-.12)},[l.x,l.z]);await p.waitForTimeout(3500);await p.screenshot({path:'kit_'+(i++)+'.png'})}
await b.close()})()
