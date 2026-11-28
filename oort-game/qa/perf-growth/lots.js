const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-i.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
for(const target of [10,25,50,75,100,150,200,300]){
 const g=await p.evaluate((target)=>{const o=__oort,kinds=['hall','hall','tower','dome','hall'];let tries=0,t0=performance.now(),fail=0,days=0;const gA=o.EV('hmArrive');while(o.agents.length<target*4)gA();while(o.lots.length<target&&days<12){let f=0;while(o.lots.length<target&&f<8){tries++;const L=o.EV('inst0')(5+tries%9,kinds[tries%kinds.length]);if(!L){fail++;f++}else f=0}if(o.lots.length<target){days++;const T0=Math.floor(o.T);let s=0;while(Math.floor(o.T)===T0&&s++<4000)o.sim(.25)}}
  return{lots:o.lots.length,tries,fail,ms:performance.now()-t0,H:o.H.count,Hc:o.H.cap,G:o.G.count,Gc:o.G.cap,scene:o.scene.children.length,days,ag:o.agents.length}},target);
 // aerial view over town
 const m=await p.evaluate(()=>{const o=__oort;const res={};for(const [name,v] of Object.entries({aerial:[0,90,-60,0,-.9],street:[4,null,-44,0,0],plazaUp:[4,25,-44,0,-.5]})){o.PL.x=v[0];o.PL.z=v[2];o.PL.y=v[1]===null?o.hAt(v[0],v[2]):v[1];o.PL.vy=0;o.setYaw(v[3],v[4]);res[name]=null}return res});
 const views={};
 for(const [name,v] of Object.entries({aerial:[0,90,-80,0,-.8],street:[4,null,-44,0,0],plazaUp:[4,25,-44,0,-.5]})){
  await p.evaluate(v=>{const o=__oort;o.PL.x=v[0];o.PL.z=v[2];o.PL.y=v[1]===null?o.hAt(v[0],v[2]):v[1];o.PL.vy=0;o.setYaw(v[3],v[4])},v);await p.waitForTimeout(900);
  views[name]=await p.evaluate(()=>{const i=__R.info;return{calls:i.render.calls,tris:i.render.triangles,geoms:i.memory.geometries,tex:i.memory.textures}})}
 console.log(`lots ${g.lots} (ag ${g.ag}, sim days ${g.days}, tries ${g.tries}, fail ${g.fail}, ${g.ms.toFixed(0)}ms) H ${g.H}/${g.Hc} G ${g.G}/${g.Gc} scene ${g.scene} | `+Object.entries(views).map(([k,v])=>`${k}: ${v.calls} calls ${(v.tris/1e3).toFixed(0)}k tris g${v.geoms}`).join(' | '));
 if(g.lots<target)break}
console.log('errs',errs.slice(0,3));await b.close();process.exit(0)})()
