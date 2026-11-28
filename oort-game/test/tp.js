const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1000,height:620}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
const st=()=>p.evaluate(()=>{const o=__oort,c=[0,0,0,0];for(let i=0;i<o.lvA.length;i++)c[o.lvA[i]]++;return 'day '+(Math.floor(o.T)+1)+' tiers '+c.join('/')+' pavers '+o.agents.filter(a=>a.job==='paver').map(a=>a.st).join(',')+' log: '+document.getElementById('log').innerText.split('\n').filter(l=>/pave/i.test(l)).join(' ')});
console.log(await st());for(let k=0;k<6;k++){await p.evaluate(()=>{for(let i=0;i<1900;i++)__oort.sim(.25)});console.log(await st())}
await p.evaluate(()=>{const o=__oort;o.PL.x=-10;o.PL.z=-30;o.PL.y=o.hAt(-10,-30)+40;o.setYaw(0,-1.2)});await p.waitForTimeout(3000);await p.screenshot({path:'w_paths.png'});
await b.close()})()
