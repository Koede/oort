const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:600,height:400}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html');await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>{const o=__oort;for(let i=0;i<6000;i++)o.sim(.25);const L=o.lots.find(l=>l.name.includes('Bathhouse')&&!l.done);if(!L)return 'none';const q=L.ps[L.n]||{};
return JSON.stringify({n:L.n,placed:L.placed,len:L.ps.length,wait:L.wait,rs:L.rs,rb:L.rb,nd:L.nd,next:{ph:q.ph,sc:q.sc,y:q.y-L.y,sl:q.sl},b:L.builders.map(a=>({st:a.st,air:a.air,y:(a.y-L.y).toFixed(1),pl:a.path.length,p0:a.path[0],bag:a.bag&&a.bag.length,x:(a.x-L.x).toFixed(1),z:(a.z-L.z).toFixed(1)}))})}));
await b.close()})()
