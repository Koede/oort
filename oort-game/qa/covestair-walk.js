process.env.OORT_HTML='/tmp/oort-build/src/kingdom-of-oort.html';process.env.THREE='/tmp/oort-build/src/three.min.js';
const {boot,begin}=require('/mnt/project-files/oort-game/qa/lib.js');
(async()=>{const {b,p,errs}=await boot();await begin(p,2000);
 // start on the promenade, walk with W only, steering by yaw
 await p.evaluate(()=>{const o=__oort;o.PL.x=0;o.PL.z=-6;o.PL.y=0;o.PL.vy=0});
 const way=[[0,0.5],[-1.8,2.4],[-11.6,2.4],[-12.6,6.1],[-2.6,6.1],[-0.9,8.6],[-0.9,17.6],[0,19.5],
   [-0.9,17],[-0.9,8.6],[-2.6,6.1],[-12.6,6.1],[-12.6,2.4],[-2,2.4],[0,0.5],[0,-6]];
 let log=[];
 for(const [tx,tz] of way){let n=0;
  for(;n<400;n++){const r=await p.evaluate(([tx,tz])=>{const o=__oort,P=o.PL;const dx=tx-P.x,dz=tz-P.z;o.setYaw(Math.atan2(-dx,-dz),0);return [P.x,P.y,P.z,Math.hypot(dx,dz)]},[tx,tz]);
   if(r[3]<.5){log.push([tx,tz,'ok y='+r[1].toFixed(1)]);break}
   await p.keyboard.down('KeyW');await p.waitForTimeout(60);}
  if(n>=400){log.push([tx,tz,'STUCK']);break}}
 await p.keyboard.up('KeyW');console.log(log.map(l=>l.join(' ')).join('\n'));console.log(errs.filter(e=>!/pack|Failed to load/.test(e)).slice(0,5));await b.close()})();
