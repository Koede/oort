const {chromium}=require('playwright'),fs=require('fs');
const LEVELS=(process.env.LEVELS||'10:40,40:150,80:300,150:600').split(',').map(s=>s.split(':').map(Number));
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;const rr=r.render.bind(r);window.__RT={n:0,ms:0};r.render=(s,c)=>{const t=performance.now();rr(s,c);__RT.ms+=performance.now()-t;__RT.n++};return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-i.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
const out=[];
for(const [nb,na] of LEVELS){
 const g=await p.evaluate(([nb,na])=>{const o=__oort;const kinds=['hall','hall','tower','dome','hall'];let made=0,t0=performance.now();
  for(let k=0;made<nb&&k<nb*4;k++){const L=o.EV('inst0')(5+k%9,kinds[k%kinds.length]);if(L)made++}
  const tb=performance.now()-t0;t0=performance.now();let guard=0;while(o.agents.length<na&&guard++<na*3)o.EV('hmArrive')();
  return{made,lots:o.lots.length,ag:o.agents.length,buildMs:tb,agentMs:performance.now()-t0}},[nb,na]);
 await p.waitForTimeout(1500);
 // sim: one game-day worth of steps
 const s=await p.evaluate(()=>{const o=__oort,AS=o.AS;AS.n=0;AS.ms=0;AS.max=0;const T0=Math.floor(o.T);let steps=0,tot=0,mx=0,over=0,hist=[];while(Math.floor(o.T)===T0&&steps<4000){const t=performance.now();o.sim(.25);const m=performance.now()-t;tot+=m;hist.push(m);if(m>mx)mx=m;if(m>16)over++;steps++}hist.sort((a,b)=>a-b);
   return{steps,avg:tot/steps,p99:hist[Math.floor(steps*.99)],max:mx,over,as_n:AS.n,as_ms:AS.ms,as_max:AS.max,ag:o.agents.length}});
 // render timing
 const r=await p.evaluate(()=>new Promise(res=>{__RT.n=0;__RT.ms=0;const d=[];let l=performance.now(),e=l+3000;function f(t){d.push(t-l);l=t;if(t<e)requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);const i=__R.info,m=i.memory;res({frames:d.length,med:d[d.length>>1],renderJsMs:__RT.ms/Math.max(1,__RT.n),calls:i.render.calls,tris:i.render.triangles,geoms:m.geometries,tex:m.textures,heap:performance.memory.usedJSHeapSize/1048576,scene:__oort.scene.children.length,H:__oort.H.count,G:__oort.G.count})}}requestAnimationFrame(f)}));
 const row={nb,na,...g,sim:s,render:r};out.push(row);
 console.log(`L${nb}:${na} lots${g.lots} ag${g.ag} | build ${g.buildMs.toFixed(0)}ms | sim avg ${s.avg.toFixed(2)} p99 ${s.p99.toFixed(1)} max ${s.max.toFixed(1)} over16 ${s.over} | astar ${s.as_n}x ${s.as_ms.toFixed(0)}ms (${(s.as_ms/Math.max(1,s.as_n)).toFixed(2)}/call, max ${s.as_max.toFixed(1)}) | render js ${r.renderJsMs.toFixed(1)}ms calls ${r.calls} tris ${(r.tris/1e3).toFixed(0)}k geoms ${r.geoms} scene ${r.scene} heap ${r.heap.toFixed(0)}`);
}
fs.writeFileSync('stress.json',JSON.stringify({out,errs},null,1));console.log('errs',errs.slice(0,4));await b.close();process.exit(0)})()
