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
 const hours=process.argv.slice(3);
 for(const hh of hours){const [label,hour]=hh.split(':');
  await p.evaluate(h=>{OORT.clock.paused=true;const o=__oort;o.tp(1);let n=0;const f=+h/24;while(!(OORT.clock.day>4||(OORT.clock.day==4&&OORT.clock.dayF>=f))&&n<3e6){o.sim(.25);n++}},hour);
  const c=await p.evaluate(()=>[__oort.PL.x,__oort.PL.z]);
  let k=0;
  for(const [r,hgt] of [[18,0],[40,0],[70,0]]) for(let i=0;i<4;i++){
   const ang=(i/4)*6.283+r/30;
   await p.evaluate(([cx,cz,r,ang,hgt])=>{const o=__oort;const x=cx+Math.cos(ang)*r,z=cz+Math.sin(ang)*r;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z)+hgt;o.PL.vy=0;const dx=cx-x,dz=cz-z;o.setYaw(Math.atan2(-dx,-dz),0.08);},[c[0],c[1],r,ang,hgt]);
   await p.waitForTimeout(500);
   await p.screenshot({path:path.join(out,label+'-'+String(k++).padStart(2,'0')+'.png')});
  }
  console.log(label,'done');
 }
 await b.close();
})();
