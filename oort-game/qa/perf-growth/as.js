const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-i.html?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2000);
const r=await p.evaluate(()=>{const o=__oort,AS0=o.EV('astar0');const rnd=(a,b)=>a+Math.random()*(b-a);
 const bench=(name,pairs)=>{const ts=[];for(const [a,b] of pairs){const t=performance.now();AS0(a[0],a[1],b[0],b[1]);ts.push(performance.now()-t)}ts.sort((x,y)=>x-y);return{name,n:ts.length,med:+ts[ts.length>>1].toFixed(2),p95:+ts[Math.floor(ts.length*.95)].toFixed(2),max:+ts[ts.length-1].toFixed(2),mean:+(ts.reduce((s,x)=>s+x,0)/ts.length).toFixed(2)}};
 const pt=()=>[rnd(-120,120),rnd(-215,-5)];
 const out=[];
 // short (<=25m), medium(<=80), long (any)
 const mk=(lo,hi,n)=>{const a=[];while(a.length<n){const A=pt(),B=pt(),d=Math.hypot(A[0]-B[0],A[1]-B[1]);if(d>=lo&&d<=hi)a.push([A,B])}return a};
 out.push(bench('short 5-25m',mk(5,25,150)));out.push(bench('mid 25-80m',mk(25,80,150)));out.push(bench('long 80-250m',mk(80,250,150)));
 // unreachable: target inside a solid cell? find a solid cell far away
 const solid=o.EV('solid'),GW=o.EV('GW'),GH=o.EV('GH');let tgt=null;for(let j=3;j<GH-3&&!tgt;j+=7)for(let i=3;i<GW-3;i+=7){if(solid[j*GW+i]&1){tgt=[o.EV('wx')(i),o.EV('wz')(j)];break}}
 const sc=[];for(let k=0;k<20;k++)sc.push([pt(),pt()]);
 out.push(bench('flat grid cell total',[[[0,-44],[10,-44]]]));
 return{out,gw:GW,gh:GH,solidFrac:solid.reduce((s,v)=>s+(v&1?1:0),0)/solid.length}});
console.log(JSON.stringify(r,null,1));
// sim spike attribution at 600 agents
const sp=await p.evaluate(()=>{const o=__oort;const gA=o.EV('hmArrive');while(o.agents.length<600)gA();const spikes=[];let steps=0,d0=Math.floor(o.T);const hist={};
 for(let day=0;day<3;day++){const T0=Math.floor(o.T);let s=0;while(Math.floor(o.T)===T0&&s++<4000){const t=performance.now(),ag0=o.agents.length,as0=o.AS.n,asms=o.AS.ms;o.sim(.25);const m=performance.now()-t;if(m>8)spikes.push({ms:+m.toFixed(1),step:s,astarCalls:o.AS.n-as0,astarMs:+(o.AS.ms-asms).toFixed(1),dag:o.agents.length-ag0})}}
 return spikes});
console.log('spikes >8ms over 3 days @600 agents',JSON.stringify(sp));
await b.close();process.exit(0)})()
