const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:700,height:500}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(/npc builder/.test(m.text()))console.log('W',m.text().slice(0,300))});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());
console.log(await p.evaluate(()=>{const o=__oort,a=o.agents.filter(a=>a.cls==='warden')[1];o.PL.x=a.x+1;o.PL.z=a.z+1;o.PL.y=a.y;return a.name+' '+OortNPC.ready}));await p.waitForTimeout(6000);
console.log(await p.evaluate(()=>{const o=__oort;return JSON.stringify(o.agents.filter(a=>a.hi).map(a=>[a.name,a.cls,!!a.npcGenome,a.hi.stats&&a.hi.stats.calls,a.npcGenome&&a.npcGenome.skin]).slice(0,8))}));
await b.close()})()
