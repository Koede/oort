const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
const s=()=>p.evaluate(()=>({x:+__oort.PL.x.toFixed(1),z:+__oort.PL.z.toFixed(1),spd:document.getElementById('spd').textContent,T:+__oort.T.toFixed(4),route:!!__oort.QL.route}));
console.log('start',await s());
await p.keyboard.press('KeyP');const a=await s();await p.waitForTimeout(1500);const b2=await s();console.log('paused',a.spd,'T moved',b2.T-a.T);
await p.keyboard.press('KeyP');await p.keyboard.press('Equal');await p.keyboard.press('Equal');console.log('after ++',(await s()).spd);
await p.evaluate(()=>{__oort.setYaw(2.6,-.12)});await p.waitForTimeout(300);await p.evaluate(()=>__oort.qlClick(550,420));console.log('clicked',await s(),await p.evaluate(()=>__oort.QL.route&&__oort.QL.route.slice(-1)[0].map(v=>+v.toFixed(1))));
for(let i=0;i<5;i++){await p.waitForTimeout(1500);console.log(await s())}
await p.keyboard.press('Equal');await p.evaluate(()=>{const a=__oort.agents.find(a=>a.job==='baker');__oort.PL.x=a.x+1;__oort.PL.z=a.z;__oort.setYaw(Math.atan2(1,0),0)});await p.waitForTimeout(800);console.log('ctx',await p.evaluate(()=>document.getElementById('ctx').textContent+' hidden '+document.getElementById('ctx').hidden+' '+document.getElementById('tag').textContent));await p.keyboard.press('KeyE');await p.waitForTimeout(300);await p.evaluate(()=>__oort.qlDrop('talk'));console.log('after talk',(await s()).spd);
await b.close()})()
