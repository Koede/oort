const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:520},deviceScaleFactor:2});
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8'),contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-n.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2500);
await p.evaluate(()=>{const o=__oort,gA=o.EV('hmArrive');while(o.agents.length<40)gA();o.PL.x=4;o.PL.z=-30;o.PL.y=o.hAt(4,-30);o.setYaw(0,-.05);
 o.agents.forEach((a,i)=>{if(i<8){a.x=4+(i-4)*1.5;a.z=-40-(i%2)*2;a.y=o.hAt(a.x,a.z);a.path=[];a.t=99;a.st='idle';a.mv=0;a.face=3.14}else{a.x=-100;a.z=-190}});o.LB.min=o.LB.r=32;o.LB.calls=1e9;o.LB.tris=1e12;document.getElementById('stat')&&0});
await p.waitForTimeout(4000);await p.screenshot({path:'cmp-full.png',clip:{x:250,y:180,width:420,height:200}});
await p.evaluate(()=>{__oort.EV('PP.on=1;hiR=9;LB.r=LB.min=9')});await p.waitForTimeout(100);
await p.evaluate(()=>{__oort.EV('PP.on=1')});await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>JSON.stringify(__oort.PP.tn)));
await p.screenshot({path:'cmp-puppet.png',clip:{x:250,y:180,width:420,height:200}});await b.close();process.exit(0)})()
