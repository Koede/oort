const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1000,height:640}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n').slice(1,3).join('|')));p.on('console',m=>{if(/rror|arn/.test(m.text()))console.log('C',m.text().slice(0,200))});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.route('http://oort.test/**',r=>{const f=path.join(process.cwd(),new URL(r.request().url()).pathname);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html; charset=utf-8':'application/json'});else r.fulfill({status:404,body:''})});
await p.goto('http://oort.test/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(5000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(6000);
await p.evaluate(()=>document.querySelectorAll('#say,#hud,#log').forEach(e=>e.style.display='none'));
if(process.argv[4])await p.evaluate(process.argv[4]);for(const [n,x,y,z,yaw,pitch] of JSON.parse(process.argv[2])){await p.evaluate(([x,y,z,yaw,pitch])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;o.setYaw(yaw,pitch)},[x,y,z,yaw,pitch]);await p.waitForTimeout(2500);await p.screenshot({path:'qh_'+n+'.png'})}
if(process.argv[3])console.log(await p.evaluate(process.argv[3]));
await b.close()})()
