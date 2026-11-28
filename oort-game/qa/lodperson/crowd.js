// usage: node crowd.js game-b.html|game-n.html  [shot]
const {chromium}=require('playwright'),fs=require('fs');
const FILE=process.argv[2],SHOT=process.argv[3];
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});
const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/'+FILE+'?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2500);
for(const N of [0,50,100,200,400]){
 const r=await p.evaluate(async(N)=>{const o=__oort;const gA=o.EV('hmArrive');while(o.agents.length<Math.max(N,10))gA();
  o.PL.x=4;o.PL.z=-30;o.PL.y=o.hAt(4,-30);o.setYaw(0,-.05);
  o.agents.forEach((a,i)=>{if(i<N){a.x=4+((i*37)%40)-20;a.z=-34-((i*53)%28);a.y=o.hAt(a.x,a.z);a.path=[];a.t=99;a.st='idle';a.mv=0}else{a.x=-100;a.z=-190}});
  await new Promise(r=>setTimeout(r,2500));
  return await new Promise(res=>{const F=window.__FT;F.n=F.ms=F.max=0;setTimeout(()=>{const i=__R.info;res({calls:i.render.calls,tris:i.render.triangles,geom:i.memory.geometries,tex:i.memory.textures,frameJs:F.ms/F.n,frames:F.n,pp:o.PP?{tn:o.PP.tn.slice(),draw:o.PP.draw}:null,R1:o.LB.r})},3000)})},N);
 console.log(`${FILE} ${N} people: calls ${r.calls} tris ${(r.tris/1e3).toFixed(0)}k geoms ${r.geom} tex ${r.tex} frameJs ${r.frameJs.toFixed(1)}ms R1 ${r.R1.toFixed(1)} ${r.pp?'tiers '+r.pp.tn+' puppets '+r.pp.draw:''}`);
 if(SHOT&&N===100)await p.screenshot({path:SHOT})}
console.log('errors',errs.length,errs.slice(0,3));
await b.close();process.exit(0)})()
