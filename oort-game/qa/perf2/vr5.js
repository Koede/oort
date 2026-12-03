const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const [,,HTML,OUT]=process.argv;fs.mkdirSync(OUT,{recursive:true});
const V={spawn:[10.5,null,-3.6,0,0],plaza:[4,null,-44,0,-.02],plazaS:[4,null,-44,3.14,-.05],home:[5.5,null,-12.5,-.8,-.12],hill:[0,null,-34,0,.12],crown:[6,null,-176,3.14,-.22],yard:[-42,null,-18,.25,-.05],fields:[86,null,-18,-.6,-.05],cliff:[-20,null,-90,1.2,.1]};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:600}});const src=fs.readFileSync('../test/three.min.js','utf8');
await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+path.resolve(HTML)+'?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);await p.evaluate(()=>{try{__wornpath.flush()}catch(e){}});
await p.waitForTimeout(75000);for(const [tn,h] of [['noon',.5],['dusk',.76]]){
 await p.evaluate(h=>{OORT.clock.setT(Math.floor(OORT.clock.T)+h);OORT.clock.paused=true},h);
 for(const k in V){const v=V[k];await p.evaluate(v=>{const o=__oort;o.PL.x=v[0];o.PL.y=v[1]===null?o.hAt(v[0],v[2]):v[1];o.PL.z=v[2];o.PL.vy=0;o.setYaw(v[3],v[4])},v);await p.evaluate(()=>{try{__wornpath.flush()}catch(e){}});await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/${k}-${tn}.png`})}}
await b.close()})()
