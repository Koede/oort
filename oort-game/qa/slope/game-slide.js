// node qa/slope/game-slide.js [built.html]   (after sh qa/headless.sh; default /tmp/oort-headless/kingdom-of-oort.html)
// Walks the real player up slopes of 0.4, 0.9 and 1.4 grade (straight at the fall line) and across the steepest one, then stands on it.
process.env.OORT_HTML=process.argv[2]||'/tmp/oort-headless/kingdom-of-oort.html';process.env.THREE=process.env.THREE||require('path').join(__dirname,'../../test/three.min.js');
const {boot,begin}=require('../lib');
(async()=>{const {b,p,errs}=await boot();await begin(p,800);
 const r=await p.evaluate(()=>{const O=__oort,out=[],grad=(x,z)=>{const gx=(O.hAt(x+1,z)-O.hAt(x-1,z))/2,gz=(O.hAt(x,z+1)-O.hAt(x,z-1))/2;return[gx,gz,Math.hypot(gx,gz)]};
  const run=(x,z,yaw,n)=>{O.setYaw(yaw,0);O.PL.x=x;O.PL.z=z;O.PL.y=O.hAt(x,z);O.PL.vy=0;O.keys.KeyW=true;const y0=O.PL.y,x0=x,z0=z;for(let i=0;i<n;i++)O.player(1/60);O.keys.KeyW=false;return{dh:+(O.PL.y-y0).toFixed(2),dist:+Math.hypot(O.PL.x-x0,O.PL.z-z0).toFixed(2)}};
  let last;for(const T of[0.4,0.9,1.4]){let best=null;for(let x=-150;x<150;x+=1)for(let z=-215;z<-95;z+=1){const g=grad(x,z),d=Math.abs(g[2]-T);if(!best||d<best.d)best={d,x,z,g}}
   const m=best.g[2],yaw=Math.atan2(-best.g[0]/m,-best.g[1]/m);out.push(Object.assign({grade:+m.toFixed(2),kind:'straight up'},run(best.x,best.z,yaw,120)));
   out.push(Object.assign({grade:+m.toFixed(2),kind:'across'},run(best.x,best.z,yaw+Math.PI/2,120)));last=best}
  O.keys.KeyW=false;O.PL.x=last.x;O.PL.z=last.z;O.PL.y=O.hAt(last.x,last.z);O.PL.vy=0;const y1=O.PL.y;for(let i=0;i<120;i++)O.player(1/60);out.push({kind:'standing on grade '+last.g[2].toFixed(2),dh:+(O.PL.y-y1).toFixed(2)});return out});
 for(const x of r)console.log(JSON.stringify(x));console.log('page errors:',errs.length?errs:'none');await b.close()})();
