const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:800,height:500}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.route('http://oort.test/**',r=>{const f=path.join(process.cwd(),new URL(r.request().url()).pathname);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html; charset=utf-8':'application/json'});else r.fulfill({status:404,body:''})});
await p.goto('http://oort.test/kingdom-of-oort.html?new&seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
await p.evaluate(()=>{const q=__oort.QH;q.q=3;q.wall=1;const o=__oort;o.PL.x=-18.3;o.PL.z=-8;o.PL.y=-3.3;o.PL.vy=0});
// drive the player around the helix by steering toward successive points (keys W, yaw set per step)
let out=[];
for(let i=0;i<260;i++){
 const r=await p.evaluate((i)=>{const o=__oort,q=o.QH,P=o.PL;const th0=Math.atan2(P.z-q.sz,P.x-q.sx);const th=th0+.35,tx=q.sx+Math.cos(th)*1.65,tz=q.sz+Math.sin(th)*1.65;
  // yaw so forward (-sin yaw,-cos yaw) points at target
  const dx=tx-P.x,dz=tz-P.z;o.setYaw(Math.atan2(-dx,-dz),0);return [P.x,P.y,P.z]},i);
 await p.keyboard.down('KeyW');await p.waitForTimeout(110);
 if(i%20===0)out.push(r.map(v=>+v.toFixed(1)).join(' '));
}
await p.keyboard.up('KeyW');console.log(out.join('\n'));console.log(await p.evaluate(()=>{const P=__oort.PL;return [P.x,P.y,P.z].join(' ')}));
await b.close()})()
