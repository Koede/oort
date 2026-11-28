const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());
await p.waitForTimeout(3000);
const shots=[['yard',-46,-21.5,0,.0],['quarry',-115,-146,1.75,-.15],['sawpit',-112,-50,0,-.05],['bakery',30,-35,0,-.1]];
for(const [n,x,z,yaw,pt] of shots){await p.evaluate(([x,z,yaw,pt])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.setYaw(yaw,pt)},[x,z,yaw,pt]);await p.waitForTimeout(6000);await p.screenshot({path:'w_'+n+'.png'});
 console.log(n,await p.evaluate(()=>(__oort.T%1).toFixed(3)+' '+__oort.agents.filter(a=>a.job&&Math.hypot(a.x-__oort.PL.x,a.z-__oort.PL.z)<25).map(a=>a.job+':'+a.st+(a.hi&&a.hi.on?'*':'')).join(' ')))}
await b.close()})()
