const {chromium}=require('playwright'),fs=require('fs');
const FILE=process.argv[2],SHOT=process.argv[3];
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;const rr=r.render.bind(r);window.__RT={n:0,ms:0};r.render=(s,c)=>{const t=performance.now();rr(s,c);__RT.ms+=performance.now()-t;__RT.n++};return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/'+FILE+'?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2500);
// 600 people spread 14..180 m from the camera, all around it (mid band 14-70 m = puppets)
for(const N of [600]){
 const RM=+process.env.RMIN||14,RS=+process.env.RSPAN||166;const r=await p.evaluate(async([N,RM,RS])=>{const o=__oort;const gA=o.EV('hmArrive');while(o.agents.length<N)gA();
  o.PL.x=4;o.PL.z=-30;o.PL.y=o.hAt(4,-30);o.setYaw(0,-.05);
  o.agents.forEach((a,i)=>{const an=(i*2.399)%6.283,rad=RM+((i*97)%RS);a.x=4+Math.sin(an)*rad;a.z=-30-Math.cos(an)*rad;a.y=o.hAt(a.x,a.z);a.path=[];a.t=99;a.st='idle';a.mv=0});
  o.LB&&(o.LB.min=32,o.LB.r=32,o.LB.calls=1e9,o.LB.tris=1e12); // fix R1 at 32 for a fair comparison
  await new Promise(r=>setTimeout(r,2500));
  return await new Promise(res=>{const F=window.__FT;F.n=F.ms=F.max=0;__RT.n=__RT.ms=0;setTimeout(()=>{const i=__R.info;res({calls:i.render.calls,tris:i.render.triangles,geom:i.memory.geometries,frameJs:F.ms/F.n,render:__RT.ms/__RT.n,other:(F.ms-__RT.ms)/F.n,pp:o.PP?{tn:o.PP.tn.slice(),draw:o.PP.draw}:null,objs:o.EV('scene.children.length')})},4000)})},[N,RM,RS]);
 console.log(`${FILE} ${N} people: calls ${r.calls} tris ${(r.tris/1e3).toFixed(0)}k geoms ${r.geom} frameJs ${r.frameJs.toFixed(1)} (render ${r.render.toFixed(1)}, other ${r.other.toFixed(1)}) sceneKids ${r.objs} ${r.pp?'tiers '+r.pp.tn+' puppets '+r.pp.draw:''}`)}
if(SHOT){await p.evaluate(()=>{const o=__oort;o.agents.forEach((a,i)=>{if(i<6){a.x=4+(i-3)*1.6;a.z=-47-i*3;a.y=o.hAt(a.x,a.z)}});});await p.waitForTimeout(1500);await p.screenshot({path:SHOT})}
console.log('errors',errs.length,errs.slice(0,3));await b.close();process.exit(0)})()
