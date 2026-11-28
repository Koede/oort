const {chromium}=require('playwright'),fs=require('fs');
const NB=+process.env.NB||150,NA=+process.env.NA||600;
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-i.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
await p.evaluate(([nb,na])=>{const o=__oort,kinds=['hall','hall','tower','dome','hall'];let made=0;for(let k=0;made<nb&&k<nb*4;k++){if(o.EV('inst0')(5+k%9,kinds[k%kinds.length]))made++}let g=0;while(o.agents.length<na&&g++<na*3)o.EV('hmArrive')()},[NB,NA]);
await p.waitForTimeout(2000);
const c=await p.context().newCDPSession(p);
async function prof(label,fn){await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:200});await c.send('Profiler.start');await fn();const {profile}=await c.send('Profiler.stop');
 const self={};const byId={};for(const n of profile.nodes)byId[n.id]=n;const dt=profile.timeDeltas;let tot=0;
 for(let i=0;i<profile.samples.length;i++){const n=byId[profile.samples[i]],cf=n.callFrame,k=(cf.functionName||'(anon)')+' '+(cf.url?cf.url.split('/').pop():'')+':'+cf.lineNumber+':'+cf.columnNumber;self[k]=(self[k]||0)+dt[i]/1000;tot+=dt[i]/1000}
 const top=Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,22);console.log('== '+label+' total '+tot.toFixed(0)+'ms');for(const [k,v] of top)console.log((v).toFixed(0).padStart(7)+'ms '+(100*v/tot).toFixed(1).padStart(5)+'% '+k.slice(0,110));
 fs.writeFileSync('prof-'+label+'.json',JSON.stringify(profile))}
await prof('frames',()=>p.waitForTimeout(6000));
await prof('sim',()=>p.evaluate(()=>{const o=__oort,T0=Math.floor(o.T);let s=0;while(Math.floor(o.T)===T0&&s++<4000)o.sim(.25)}));
await b.close();process.exit(0)})()
