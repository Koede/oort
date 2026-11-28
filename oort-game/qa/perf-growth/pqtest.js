const {chromium}=require('playwright'),fs=require('fs');
async function open(b,file){const p=await b.newPage({viewport:{width:1100,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.goto('file://'+process.cwd()+'/'+file+'?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);p.errs=errs;return p}
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await open(b,'game-p.html');
// 1) microbench + parity on grown terrain (wear some paths first by simulating)
const r=await p.evaluate(()=>{const o=__oort;const gA=o.EV('hmArrive');while(o.agents.length<150)gA();for(let d=0;d<2;d++){const T0=Math.floor(o.T);let s=0;while(Math.floor(o.T)===T0&&s++<4000)o.sim(.25)}
 const A0=o.EV('astarOrig'),A1=o.EV('astar'),CI=o.EV('CI'),CJ=o.EV('CJ'),GW=o.EV('GW'),hg=o.EV('hg'),tread=o.EV('tread'),lvA=o.EV('lvA'),GND=o.EV('GND');
 const cost=(p,sx,sz)=>{let c=0,pi=CJ(sz)*GW+CI(sx);for(const w of p){const n=CJ(w[1])*GW+CI(w[0]);if(n===pi)continue;const di=Math.abs(n%GW-pi%GW),dj=Math.abs((n/GW|0)-(pi/GW|0)),L=di+dj===1?2:2.83;const dh=Math.abs(hg[n]-hg[pi]);c+=dh>2.3?280+L:L*(GND[lvA[n]]+GND[lvA[pi]])*.5*(1+Math.max(0,dh/L-.15)*5)*(1-.4*Math.min(1,tread[n]/140));pi=n}return c};
 const rnd=(a,b)=>a+Math.random()*(b-a);const pairs=[];while(pairs.length<400){const A=[rnd(-120,120),rnd(-215,-5)],B=[rnd(-120,120),rnd(-215,-5)];pairs.push([A,B])}
 const run=(f)=>{const ts=[],out=[];for(const [A,B] of pairs){const t=performance.now();out.push(f(A[0],A[1],B[0],B[1]));ts.push(performance.now()-t)}return{out,tot:ts.reduce((s,x)=>s+x,0),max:Math.max(...ts)}};
 run(A0);run(A1);// warm
 const a0=run(A0),a1=run(A1),a0b=run(A0),a1b=run(A1);
 let worse=0,better=0,same=0,sumR=0,mism=0;for(let k=0;k<pairs.length;k++){const [A,B]=pairs[k];const c0=cost(a0.out[k],A[0],A[1]),c1=cost(a1.out[k],A[0],A[1]);const r=c1/c0;sumR+=r;if(Math.abs(r-1)<1e-4)same++;else if(r>1)worse++;else better++;if(JSON.stringify(a0.out[k])!==JSON.stringify(a1.out[k]))mism++}
 return{pairs:pairs.length,orig_ms:[a0.tot,a0b.tot],new_ms:[a1.tot,a1b.tot],origMax:a0.max,newMax:a1.max,costRatioMean:sumR/pairs.length,same,better,worse,pathsDiffer:mism}});
console.log('MICRO',JSON.stringify(r));
// 2) 600-agent day: spikes and cap
const s=await p.evaluate(()=>{const o=__oort;const gA=o.EV('hmArrive');while(o.agents.length<600)gA();const PQ=o.PQ;PQ.calls=0;PQ.exp=0;PQ.deferred=0;PQ.peak=0;const steps=[];let n=0;
 for(let day=0;day<3;day++){const T0=Math.floor(o.T);let st=0;while(Math.floor(o.T)===T0&&st++<4000){const t=performance.now();o.sim(.25);const m=performance.now()-t;steps.push(m);n++}}
 steps.sort((a,b)=>a-b);return{n,avg:steps.reduce((x,y)=>x+y,0)/n,p99:steps[Math.floor(n*.99)],max:steps[n-1],over8:steps.filter(x=>x>8).length,over16:steps.filter(x=>x>16).length,calls:PQ.calls,exp:PQ.exp,deferred:PQ.deferred,peakExp:PQ.peak,ag:o.agents.length}});
console.log('NEW 600 agents x3 days',JSON.stringify(s));console.log('errs',p.errs.slice(0,3));
await b.close();process.exit(0)})()
