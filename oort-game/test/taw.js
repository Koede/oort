const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());
await p.evaluate(()=>{for(let i=0;i<1920*15;i++)__oort.sim(.25)});const t=Date.now();
await p.evaluate(()=>__oort.awResumed({savedAt:Date.now()-8*480*1000-5000,day:16}));
for(let i=0;i<60;i++){await p.waitForTimeout(500);const h=await p.evaluate(()=>{const q=document.getElementById('qp');return q&&!q.hidden?q.textContent:''});if(h){console.log('after',((Date.now()-t)/1000).toFixed(1),'s:',h);break}}
await p.screenshot({path:'q_away.png'});await b.close()})()
