const {chromium}=require('playwright');const path=require('path'),fs=require('fs');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>{if(/pack|rror|arn/.test(m.text()))console.log('C',m.text().slice(0,300))});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.route('http://oort.test/**',r=>{const f=path.join(process.cwd(),new URL(r.request().url()).pathname);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.json')?'application/json':'application/octet-stream'});else r.fulfill({status:404,body:''})});
await p.setViewportSize({width:700,height:650});await p.goto('http://oort.test/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(5000);await p.evaluate(()=>{__oort.start();__oort.agents[2].cls="warden";__oort.agents[5].cls="warden"});await p.waitForTimeout(12000);
const st=()=>p.evaluate(()=>{const K=__oort.PKL,o=__oort;return JSON.stringify({on:K.on.size,anim:K.anim.length,chest:!!K.chest,el:[o.el.x|0,o.el.z|0],pl:[o.PL.x|0,o.PL.z|0],figs:[...K.on].map(a=>a.cls+':'+(a.pk&&a.pk.cur&&a.pk.cur.getClip().name)).join(' ')})});
console.log(await st());
const shots=JSON.parse(process.argv[2]||'[]');
for(const [n,x,z,y,yaw,pi] of shots){await p.evaluate(([x,z,y,yaw,pi])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z)+(y||0);o.PL.vy=0;o.setYaw(yaw,pi)},[x,z,y,yaw,pi]);await p.waitForTimeout(4000);await p.screenshot({path:'pk2_'+n+'.png'});console.log(n,await st())}
await b.close()})()
