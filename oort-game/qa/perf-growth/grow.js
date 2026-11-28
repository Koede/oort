const {chromium}=require('playwright'),fs=require('fs');
const DAYS=+process.env.DAYS||40,SEED=process.env.SEED||'20261126';
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-i.html?seed='+SEED);
await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2500);
const rows=[];
for(let d=0;d<DAYS;d++){
 const r=await p.evaluate(()=>{const o=__oort,T0=o.T,AS=o.AS;AS.n=0;AS.ms=0;AS.max=0;let steps=0,tot=0,mx=0,over=0;const t00=performance.now();
  while(Math.floor(o.T)===Math.floor(T0)&&steps<4000){const t=performance.now();o.sim(.25);const m=performance.now()-t;tot+=m;if(m>mx)mx=m;if(m>16)over++;steps++}
  const R=window.__R;return{day:Math.floor(o.T)+1,steps,simMs:tot,avg:tot/steps,max:mx,over,ag:o.agents.length,lots:o.lots.length,done:o.lots.filter(l=>l.done).length,H:o.H.count,G:o.G.count,Hc:o.H.cap,Gc:o.G.cap,as_n:AS.n,as_ms:AS.ms,as_max:AS.max,hc:o.HC?o.HC.count+'/'+o.HC.cap:null,bn:o.BN?o.BN.count+'/'+o.BN.cap:null,scene:o.scene.children.length}});
 // render sample
 await p.waitForTimeout(400);
 const rr=await p.evaluate(()=>new Promise(res=>{const d=[];let l=performance.now(),e=l+1500;function f(t){d.push(t-l);l=t;if(t<e)requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);const i=__R.info,m=i.memory;res({med:d[d.length>>1],calls:i.render.calls,tris:i.render.triangles,geoms:m.geometries,tex:m.textures,heap:performance.memory?performance.memory.usedJSHeapSize/1048576:0})}}requestAnimationFrame(f)}));
 Object.assign(r,rr);rows.push(r);
 console.log(`d${r.day} ag${r.ag} lots${r.lots}/${r.done} H${r.H}/${r.Hc} G${r.G}/${r.Gc} hc${r.hc} bn${r.bn} | sim avg ${r.avg.toFixed(2)} max ${r.max.toFixed(1)} over16:${r.over} | astar ${r.as_n}x ${r.as_ms.toFixed(0)}ms max ${r.as_max.toFixed(1)} | calls ${r.calls} tris ${(r.tris/1e3).toFixed(0)}k geoms ${r.geoms} tex ${r.tex} heap ${r.heap.toFixed(0)}MB`);
}
fs.writeFileSync('grow-'+SEED+'.json',JSON.stringify({rows,errs},null,1));console.log('errs',errs.slice(0,3));await b.close();process.exit(0)})()
