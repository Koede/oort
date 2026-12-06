// usage: OORT_HTML=... node skyshots.js outdir "label:day:hour:tp:yaw:pitch" ...
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const HTML=path.resolve(process.env.OORT_HTML),THREE=path.resolve(process.env.THREE||'/home/claude/oort/oort-game/test/three.min.js');
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(`(function(){let a=20261126;Math.random=function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();`);
 const src=fs.readFileSync(THREE,'utf8');
 await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));
 await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.goto('file://'+HTML);
 await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
 await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
 await p.keyboard.press('Escape');
 for(const spec of process.argv.slice(3)){
  const [label,day,hour,tp,yaw,pitch,seas]=spec.split(':');if(seas!=null)await p.evaluate(v=>{window.OORT_SKY={season:+v}},seas);
  const r=await p.evaluate(([day,hour,tp,yaw,pitch])=>{
   OORT.clock.paused=true;const o=__oort;o.tp(+tp);let n=0;const f=(+hour)/24;
   while(!(OORT.clock.day>+day||(OORT.clock.day==+day&&OORT.clock.dayF>=f))&&n<3e6){o.sim(.25);n++}
   o.setYaw(+yaw,+pitch);
   const q=document.getElementById('qp');if(q)q.hidden=true;
   return [OORT.clock.day,(OORT.clock.dayF*24).toFixed(2),n]},[day,hour,tp,yaw,pitch]);
  await p.waitForTimeout(900);
  await p.screenshot({path:path.join(out,label+'.png')});
  console.log(label,r.join(' '));
 }
 await b.close();
})();
