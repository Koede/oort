const {chromium}=require('playwright'),fs=require('fs');
const LEVELS=(process.env.LEVELS||'10:40,40:150,80:300,150:600,250:1000').split(',').map(s=>s.split(':').map(Number));
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:640,height:400}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;const rr=r.render.bind(r);window.__RT={n:0,ms:0};r.render=(s,c)=>{const t=performance.now();rr(s,c);__RT.ms+=performance.now()-t;__RT.n++};return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-i.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
for(const [nb,na] of LEVELS){
 await p.evaluate(([nb,na])=>{const o=__oort,kinds=['hall','hall','tower','dome','hall'];let made=o.lots.length;for(let k=0;made<nb&&k<nb*4;k++){if(o.EV('inst0')(5+k%9,kinds[k%kinds.length]))made++}let g=0;while(o.agents.length<na&&g++<na*3)o.EV('hmArrive')();o.PL.x=4;o.PL.z=-44;o.PL.y=o.hAt(4,-44);o.setYaw(0,0)},[nb,na]);
 await p.waitForTimeout(3000);
 const r=await p.evaluate(()=>new Promise(res=>{const F=__FT;F.n=F.ms=F.max=0;__RT.n=__RT.ms=0;setTimeout(()=>{const i=__R.info;res({frames:F.n,frameJs:F.ms/F.n,frameMax:F.max,renderJs:__RT.ms/__RT.n,restJs:(F.ms-__RT.ms)/F.n,calls:i.render.calls,tris:i.render.triangles,ag:__oort.agents.length,lots:__oort.lots.length})},4000)}));
 console.log(`L${nb}:${na} ag${r.ag} lots${r.lots} | frames ${r.frames} | frameJs ${r.frameJs.toFixed(2)}ms (render call ${r.renderJs.toFixed(2)}, rest ${r.restJs.toFixed(2)}) max ${r.frameMax.toFixed(1)} | calls ${r.calls} tris ${(r.tris/1e3).toFixed(0)}k`);
}
console.log('errs',errs.slice(0,3));await b.close();process.exit(0)})()
