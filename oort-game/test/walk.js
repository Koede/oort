const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:800,height:500}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.route('http://oort.test/**',r=>{const f=path.join(process.cwd(),new URL(r.request().url()).pathname);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html; charset=utf-8':'application/json'});else r.fulfill({status:404,body:''})});
await p.goto('http://oort.test/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(3000);
const pos=()=>p.evaluate(()=>{const o=__oort.PL;return [o.x,o.y,o.z].map(v=>+v.toFixed(2)).join(' ')});
await p.evaluate(()=>{const q=__oort.QH;q.q=3;q.wall=1;const o=__oort;o.PL.x=-13.6;o.PL.z=-5.5;o.PL.y=0;o.PL.vy=0;o.setYaw(1.5708,0)});
await p.keyboard.down('KeyW');
for(let i=0;i<10;i++){await p.waitForTimeout(700);console.log('stair',await pos())}
await p.keyboard.up('KeyW');
// to the false wall and the spiral
await p.evaluate(()=>{const o=__oort;o.PL.x=-13;o.PL.z=-8;o.PL.y=-3.3;o.PL.vy=0;o.setYaw(1.5708*1,0)});
await p.keyboard.down('KeyW');
for(let i=0;i<30;i++){await p.waitForTimeout(1000);const s=await pos();console.log('spiral',s);}
await p.keyboard.up('KeyW');
await b.close()})()
