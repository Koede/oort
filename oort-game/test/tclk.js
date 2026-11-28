const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:900,height:560}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());
const t0=await p.evaluate(()=>__oort.T);await p.waitForTimeout(6000);const t1=await p.evaluate(()=>__oort.T);console.log('real 6s -> game sec',((t1-t0)*480).toFixed(2));
await p.keyboard.press('KeyT');await p.keyboard.press('KeyT');const t2=await p.evaluate(()=>__oort.T);await p.waitForTimeout(4000);const t3=await p.evaluate(()=>__oort.T);console.log('fast 4s -> game sec',((t3-t2)*480).toFixed(1));
await p.keyboard.press('F3');await p.waitForTimeout(800);await p.screenshot({path:'v_f3.png'});await b.close()})()
