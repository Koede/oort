const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:900,height:600}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.route('http://oort.test/**',r=>{const f=path.join(process.cwd(),new URL(r.request().url()).pathname);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html; charset=utf-8':'application/json'});else r.fulfill({status:404,body:''})});
await p.goto('http://oort.test/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
const q=()=>p.evaluate(()=>({q:__oort.QH.q,quest:document.getElementById('quest')&&document.getElementById('quest').innerText,say:document.getElementById('say').innerText}));
const H=()=>p.evaluate(()=>__oort.agents.find(a=>a.qh));
await p.evaluate(()=>{const o=__oort,a=o.agents.find(a=>a.qh);o.PL.x=a.x+1.2;o.PL.z=a.z;o.PL.y=0;o.talk(a)});console.log(1,await q());
await p.evaluate(()=>__oort.dlgKey(0));console.log(2,await q());
await p.evaluate(()=>{const o=__oort,a=o.agents.find(a=>a.qh);o.talk(a)});console.log('3 talk',await q());
// step 0 act: take loaf (qAct at bakery), do via acts list
const act=async()=>p.evaluate(()=>{const o=__oort;const a=o.acts.find(x=>x.q==='qh');if(!a)return 'none';const r=a.fn();return a.lab+' -> '+r});
console.log('act',await act());
await p.evaluate(()=>{const o=__oort,a=o.agents.find(a=>a.qh);o.talk(a)});console.log('4',await q());
console.log('act',await act());console.log(await q());
console.log('act',await act());console.log(await q());
await b.close()})()
