const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
await p.evaluate(()=>{for(let i=0;i<1920*2;i++)__oort.sim(.25)});await p.waitForTimeout(800);
console.log(await p.evaluate(()=>document.getElementById('stat').textContent+' | '+document.getElementById('omen').textContent));
// buy something so the ledger has a line
await p.evaluate(()=>{const o=__oort;o.EC.player.v+=500;});
await p.keyboard.press('KeyO');await p.waitForTimeout(400);await p.screenshot({path:'q_settings.png'});
await p.click('#qp button[data-v="150"]');await p.click('#qp button[data-v="drips"]');await p.waitForTimeout(300);
console.log('purse',await p.evaluate(()=>document.getElementById('purse').textContent));
await p.keyboard.press('Escape');await p.keyboard.press('KeyL');await p.waitForTimeout(400);await p.screenshot({path:'q_ledger.png'});
console.log(await p.evaluate(()=>document.getElementById('qp').textContent.slice(0,300)));
await b.close()})()
