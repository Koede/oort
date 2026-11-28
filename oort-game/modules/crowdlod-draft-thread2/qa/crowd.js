const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const errs=[];const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});p.on('pageerror',e=>errs.push(e.message));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;const rr=r.render.bind(r);window.__RT={n:0,ms:0};r.render=(s,c)=>{const t=performance.now();rr(s,c);__RT.ms+=performance.now()-t;__RT.n++};return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/'+(process.env.G||'game-i')+'.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
for(const N of [0,25,50,100,200,400]){
 const r=await p.evaluate(async(N)=>{const o=__oort;const gA=o.EV('hmArrive');while(o.agents.length<Math.max(N,10))gA();
  o.PL.x=4;o.PL.z=-30;o.PL.y=o.hAt(4,-30);o.setYaw(0,-.05);
  // put N agents in a 30 m deep, 40 m wide block in front of the camera, frozen in place
  o.agents.forEach((a,i)=>{if(i<N){a.x=4+((i*37)%40)-20;a.z=-34-((i*53)%28);a.y=o.hAt(a.x,a.z);a.path=[];a.t=99;a.g.visible=true}else{a.x=-100;a.z=-190}});
  await new Promise(r=>setTimeout(r,1500));
  return await new Promise(res=>{const F=window.__FT;F.n=F.ms=F.max=0;__RT.n=__RT.ms=0;setTimeout(()=>{const i=__R.info;res({calls:i.render.calls,tris:i.render.triangles,frameJs:F.ms/F.n,renderJs:__RT.ms/__RT.n,rest:(F.ms-__RT.ms)/F.n,frames:F.n})},3000)})},N);
 console.log(`${N} people in view: calls ${r.calls} tris ${(r.tris/1e3).toFixed(0)}k frameJs ${r.frameJs.toFixed(1)}ms (render submit ${r.renderJs.toFixed(1)}, other ${r.rest.toFixed(1)}) frames ${r.frames}`)}
console.log('errs',errs.slice(0,4));await b.close();process.exit(0)})()
