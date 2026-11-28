const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const G of ['game-i','game-c']){
const p=await b.newPage({viewport:{width:1100,height:650},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/'+G+'.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
await p.evaluate(async()=>{const o=__oort,gA=o.EV('hmArrive');while(o.agents.length<80)gA();o.PL.x=4;o.PL.z=-30;o.PL.y=o.hAt(4,-30);o.setYaw(0,-.05);
 o.agents.forEach((a,i)=>{if(i<70){const row=Math.floor(i/10),col=i%10;a.x=4+(col-4.5)*5;a.z=-30-8-row*9;a.y=o.hAt(a.x,a.z);a.path=[];a.t=99;a.mv=i%3?0:1}else{a.x=-100;a.z=-190}})});
await p.waitForTimeout(2500);await p.screenshot({path:G+'-crowd.png'});console.log(G,errs.slice(0,3));await p.close()}
await b.close();process.exit(0)})()
