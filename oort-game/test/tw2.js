const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:900,height:600}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
for(const [job,st] of [['quarrier','cut'],['cutter','chop'],['mason','work']]){
 let ok=false;for(let i=0;i<40&&!ok;i++){ok=await p.evaluate(([job,st])=>{const o=__oort,a=o.agents.find(a=>a.job===job&&a.st===st&&!a.mv);if(!a)return false;const ang=a.g.rotation.y+0.9;o.PL.x=a.x+Math.sin(ang)*3;o.PL.z=a.z+Math.cos(ang)*3;o.PL.y=a.y;o.setYaw(Math.atan2(o.PL.x-a.x,o.PL.z-a.z),-.12);window._a=a;return true},[job,st]);if(!ok)await p.waitForTimeout(1000)}
 if(!ok){console.log('no',job);continue}await p.waitForTimeout(2500);await p.screenshot({path:'z_'+job+'.png'});
 console.log(job,await p.evaluate(()=>{const a=window._a;return a.st+' swing '+a.swing+' hi '+!!(a.hi&&a.hi.on)}))}
await b.close()})()
