// Performance check. node perf.js  -> results/perf.json
// Hard budgets (Simulation Core Spec 10.8): draw calls < 400, triangles < 2.5M, geometry memory < 400 MB.
// Frame time: SwiftShader is a CPU rasteriser, so absolute fps here is NOT the laptop number. Use it as a regression baseline
// (results/perf-baseline.json, fail if median frame time gets >25% worse) and read draw calls and triangles as the real signal.
const fs=require('fs'),path=require('path');const {boot,begin,Rec,save}=require('./lib');
const BUD={calls:400,tris:2.5e6,geoms:2500,textures:120,heapMB:600};
const V={spawn:null,plaza:[4,0,-44,0,0],home:[5.5,0,-12.5,-.8,-.12],hill:[0,null,-34,0,.12],crown:[6,null,-176,3.14,-.22],yard:[-42,null,-18,.25,-.05],fields:[86,null,-18,-.6,-.05],quarry:[-110,null,-146,1.5,.1],site:[-12,0,-40,.9,0]};
const DAYS=+(process.env.GROW_DAYS||0); // set GROW_DAYS=20 to repeat the views after fast-forwarding (late-game load)
async function measure(p,name,v,secs=4){
  if(v)await p.evaluate(v=>{const o=__oort;o.PL.x=v[0];o.PL.y=v[1]===null?o.hAt(v[0],v[2]):v[1];o.PL.z=v[2];o.PL.vy=0;o.setYaw(v[3],v[4])},v);
  await p.waitForTimeout(1200);
  return p.evaluate(secs=>new Promise(res=>{const d=[];let l=performance.now(),end=l+secs*1000,info;function f(t){d.push(t-l);l=t;info={...__R.info.render};if(t<end)requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);const m=__R.info.memory;res({n:d.length,med:d[d.length>>1],p95:d[Math.floor(d.length*.95)],p99:d[Math.floor(d.length*.99)],max:d[d.length-1],calls:info.calls,tris:info.triangles,geoms:m.geometries,textures:m.textures,heapMB:performance.memory?performance.memory.usedJSHeapSize/1048576:0})}}requestAnimationFrame(f)}),secs)}
(async()=>{const R=new Rec(),{b,p,errs}=await boot();await begin(p,2000);const out={when:new Date().toISOString(),views:{},late:{}};
const base=fs.existsSync(path.join(__dirname,'results/perf-baseline.json'))?JSON.parse(fs.readFileSync(path.join(__dirname,'results/perf-baseline.json'))):null;
for(const k in V){const m=await measure(p,k,V[k]);out.views[k]=m;
 R.check('PF-'+k,'P0',`${k}: draw calls under ${BUD.calls}`,m.calls<BUD.calls,`calls ${m.calls}, tris ${(m.tris/1e6).toFixed(2)}M, median ${m.med.toFixed(0)} ms, p99 ${m.p99.toFixed(0)} ms, geoms ${m.geoms}, tex ${m.textures}`);
 R.check('PF-'+k+'-tri','P1',`${k}: triangles under 2.5M`,m.tris<BUD.tris,(m.tris/1e6).toFixed(2)+'M');
 if(base&&base.views[k]){const r=m.med/base.views[k].med;R.check('PF-'+k+'-reg','P1',`${k}: median frame time within 25% of baseline`,r<1.25,`x${r.toFixed(2)}`)}}
const m0=out.views.plaza;R.check('PF-mem','P1','Geometries, textures and JS heap inside budget',m0.geoms<BUD.geoms&&m0.textures<BUD.textures&&m0.heapMB<BUD.heapMB,`geoms ${m0.geoms}, tex ${m0.textures}, heap ${m0.heapMB.toFixed(0)} MB`);
if(DAYS){const t0=await p.evaluate(d=>{const o=__oort,t=performance.now(),b=o.H.count;for(let i=0;i<d*2000;i++)o.sim(.25);return{ms:performance.now()-t,H:o.H.count,built:o.lots.filter(l=>l.done).length,ag:o.agents.length}},DAYS);out.late.grow=t0;
 for(const k of['plaza','site','hill']){const m=await measure(p,k,V[k]);out.late[k]=m;R.check('PF-late-'+k,'P0',`after ${DAYS} days, ${k}: draw calls under ${BUD.calls}`,m.calls<BUD.calls,`calls ${m.calls}, tris ${(m.tris/1e6).toFixed(2)}M, geoms ${m.geoms} (was ${out.views[k].geoms}), heap ${m.heapMB.toFixed(0)} MB (was ${out.views[k].heapMB.toFixed(0)})`)}
 const g=out.late.plaza.geoms-out.views.plaza.geoms;R.check('PF-leak','P1',`geometry count grows by under 600 over ${DAYS} days (dispose check)`,g<600,'+'+g)}
R.check('PF-err','P0','No page errors during perf run',errs.filter(e=>!/ERR_FAILED/.test(e)).length===0,errs.slice(0,2).join(' | '));
out.summary=R.summary();out.rows=R.rows;save('perf.json',out);if(process.env.WRITE_BASELINE)save('perf-baseline.json',out);console.log(JSON.stringify(out.summary));await b.close();process.exit(0)})()
