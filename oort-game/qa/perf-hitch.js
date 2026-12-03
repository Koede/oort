// Frame budget and hitch recorder (issue #30). Walks, runs, turns the view and stands in the plaza, and records every frame.
// Usage (from this folder):
//   node perf-hitch.js                      SwiftShader (CPU). Good for draw calls and triangles only; frame times are NOT real.
//   GPU=1 node perf-hitch.js                real GPU browser (headed Chromium, GPU flags on). Use this for the numbers.
//   HEADED=1 GPU=1 ... also shows the window.
// Env: OORT_HTML (default ../kingdom-of-oort.html), THREE (default ../test/three.min.js), SECS (scale per phase, default 1),
//      OUT (default results/perf-hitch.json), VIEW (default 1100x650; use 1920x1080 on a laptop panel).
// Output: per phase median, p95, p99, worst frame, frames over 33 ms and over 50 ms (hitches), draw calls, triangles,
//         geometries and textures. Exit code 1 when a hard budget fails (400 calls, 2.5M triangles) or a phase has a 200 ms+ frame.
// Keys assumed (defaults in the game, remappable in Settings): W walk, Shift run. If the key map changes, edit PHASES.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));
const THREE=path.resolve(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
const GPU=!!process.env.GPU, SECS=+(process.env.SECS||1), OUT=path.resolve(process.env.OUT||path.join(__dirname,'results/perf-hitch.json'));
const [VW,VH]=(process.env.VIEW||'1100x650').split('x').map(Number);
const PLAZA=[4,0,-44];
const PHASES=[
 {name:'walk', keys:['KeyW'], secs:8},
 {name:'run',  keys:['KeyW','ShiftLeft'], secs:6},
 {name:'turn', look:[0,.9,1.8,2.7,3.6,4.5,5.4,6.3], secs:6},
 {name:'plaza-stand', teleport:PLAZA, secs:6},
 {name:'plaza-walk', teleport:PLAZA, keys:['KeyS'], secs:6},
];
const BUD={calls:400,tris:2.5e6};
(async()=>{
 const args=GPU?['--ignore-gpu-blocklist','--enable-gpu-rasterization']:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
 const b=await chromium.launch({headless:!process.env.HEADED,args});
 const p=await b.newPage({viewport:{width:VW,height:VH}});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
 await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync(THREE,'utf8')+HOOK,contentType:'text/javascript'}));
 await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.goto('file://'+HTML);
 await p.waitForFunction(()=>!!window.__oort,null,{timeout:120000});
 await p.evaluate(()=>__oort.start());await p.waitForTimeout(3000);
 const rows=[];
 for(const ph of PHASES){
  if(ph.teleport)await p.evaluate(v=>{const o=__oort;o.PL.x=v[0];o.PL.y=o.hAt(v[0],v[2]);o.PL.z=v[2];o.PL.vy=0},ph.teleport);
  const secs=ph.secs*SECS;
  // the page-side promise also resolves on a watchdog, so a stalled frame loop cannot hang the run
  const rec=p.evaluate(secs=>new Promise(res=>{const gaps=[];let last=performance.now(),fin=false;const end=last+secs*1000;
    const done=()=>{if(fin)return;fin=true;const i=__R.info.render,m=__R.info.memory;res({gaps,calls:i.calls,tris:i.triangles,geoms:m.geometries,tex:m.textures})};
    const f=t=>{if(fin)return;gaps.push(t-last);last=t;if(t<end)requestAnimationFrame(f);else done()};requestAnimationFrame(f);setTimeout(done,secs*1000+3000)}),secs*1000);
  let look=null;
  if(ph.look){look=(async()=>{for(const yaw of ph.look){await p.evaluate(y=>__oort.setYaw(y,-.1),yaw);await p.waitForTimeout(secs*1000/ph.look.length)}})()}
  for(const k of ph.keys||[])await p.keyboard.down(k);
  const r=await rec;
  for(const k of (ph.keys||[]).slice().reverse())await p.keyboard.up(k);
  if(look)await look;
  const g=r.gaps.slice(2).sort((a,b)=>a-b),q=x=>g[Math.min(g.length-1,Math.floor(g.length*x))]||0;
  rows.push({phase:ph.name,frames:g.length,median:+q(.5).toFixed(1),p95:+q(.95).toFixed(1),p99:+q(.99).toFixed(1),worst:+(g[g.length-1]||0).toFixed(1),over33:g.filter(x=>x>33).length,over50:g.filter(x=>x>50).length,calls:r.calls,trisM:+(r.tris/1e6).toFixed(2),geoms:r.geoms,tex:r.tex});
  console.log(JSON.stringify(rows[rows.length-1]));
 }
 const fail=rows.filter(r=>r.calls>=BUD.calls||r.trisM*1e6>=BUD.tris||r.worst>=200).map(r=>r.phase);
 const out={when:new Date().toISOString(),gpu:!!GPU,view:[VW,VH],budget:BUD,rows,failedPhases:fail,pageErrors:errs.slice(0,5)};
 fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(out,null,1));
 console.log('wrote',OUT,'| failed phases:',fail.length?fail.join(', '):'none','| page errors:',errs.length);
 await b.close();process.exit(fail.length?1:0);
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
