const {chromium}=require('playwright'),fs=require('fs');
async function open(b,file){const p=await b.newPage({viewport:{width:1100,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.goto('file://'+process.cwd()+'/'+file+'?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);p.errs=errs;return p}
const body=(N,DAYS)=>`(()=>{const o=__oort;const gA=o.EV('hmArrive');while(o.agents.length<${N})gA();const steps=[];const gated=[];let st0=0;const t00=performance.now();
 for(let day=0;day<${DAYS};day++){const T0=Math.floor(o.T);let st=0;while(Math.floor(o.T)===T0&&st++<4000){const t=performance.now();o.sim(.25);steps.push(performance.now()-t);if(o.PQ&&o.PQ.spent>=o.PQ.cap)gated.push(steps.length)}}
 const n=steps.length;const s=[...steps].sort((a,b)=>a-b);
 return{n,avg:+(steps.reduce((x,y)=>x+y,0)/n).toFixed(3),p99:+s[Math.floor(n*.99)].toFixed(1),max:+s[n-1].toFixed(1),over8:s.filter(x=>x>8).length,over16:s.filter(x=>x>16).length,over50:s.filter(x=>x>50).length,gatedSteps:gated.length,gateFirst:gated[0],gateLast:gated[gated.length-1],ag:o.agents.length,
  ashlar:Math.round(o.ST.ashlar),rough:o.ST.rough,bread:Math.round(o.ST.bread),beam:Math.round(o.ST.beam),lots:o.lots.length,done:o.lots.filter(l=>l.done).length,as:(window.__AS||{}).n,pq:o.PQ?{calls:o.PQ.calls,exp:o.PQ.exp,deferred:o.PQ.deferred,peak:o.PQ.peak}:null}})()`;
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [N,D] of [[150,6],[600,6]]){
 for(const f of ['game-b.html','game-p.html']){const p=await open(b,f);const r=await p.evaluate(body(N,D));console.log(f,'N='+N,'days='+D,JSON.stringify(r),'errs',p.errs.length);await p.close()}}
await b.close();process.exit(0)})()
