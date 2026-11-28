const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
await p.evaluate(()=>{for(let i=0;i<1920*3;i++)__oort.sim(.25)});
// take a quest from the first giver who has one
const got=await p.evaluate(()=>{__oort.qForce('q02');__oort.qForce('q03');return 'forced'});
console.log('quest from',got);
await p.keyboard.press('KeyN');await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>(document.getElementById('quest')||{}).textContent+' || '+document.getElementById('needs').textContent));
await p.evaluate(()=>{__oort.setYaw(0,-.2)});await p.waitForTimeout(1500);await p.screenshot({path:'q_trail.png'});
await b.close()})()
