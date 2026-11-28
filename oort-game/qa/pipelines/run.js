const {chromium}=require('playwright');const path=require('path');
const [,,file,days='40',seed='20261126',mode='']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:560}});
const errs=new Map();const add=s=>errs.set(s,(errs.get(s)||0)+1);
p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[seasons\]|\[ore\]|\[OORT/.test(t))add(m.type()+': '+t.slice(0,220))});
p.on('pageerror',e=>add('PAGEERR '+e.message+' | '+(e.stack||'').split('\n').slice(1,3).join(' | ')));
const dir=path.dirname(path.resolve(file));
await p.route('**/three.min.js',r=>r.fulfill({path:dir+'/three.min.js',contentType:'text/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.route('**/fonts.gstatic.com/**',r=>r.abort());
await p.goto('file://'+path.resolve(file)+'?new&seed='+seed);
await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
const N=+days;const rows=[];
for(let d=1;d<=N;d++){
 const r=await p.evaluate(()=>{const o=__oort,M=window.__mods;let mx=0;const t0=performance.now();
  for(let i=0;i<4800;i++){const a=performance.now();o.sim(.1);const e=performance.now()-a;if(e>mx)mx=e}
  const out={day:Math.floor(o.T)+1,ms:Math.round(performance.now()-t0),mx:Math.round(mx),pop:o.agents.length,built:o.lots.filter(l=>l.done).length,lots:o.lots.length,
   wheat:o.ST.wheat|0,flour:o.ST.flour|0,bread:o.ST.bread|0,ash:o.ST.ashlar|0,rough:o.ST.rough|0,beam:o.ST.beam|0,mined:o.ST.mined|0,
   coin:o.ecSum?Math.round(o.ecSum()):null,minted:o.EC?o.EC.minted:null};
  if(M){const G=M.GN,OR=M.OR,F=M.FI;out.gn=G?G.all.map(b=>b.kind[0]+(b.base?'*':'')+':'+b.st+(b.on?'on':b.go?'go':'-')).join(' '):'';
   out.gnwhy=G&&G.why;out.mill=o.agents.filter(a=>a.job==='miller').length;
   if(OR){out.ore={R:OR.R,veins:OR.veins.map(v=>v.m+Math.round(v.left)).join(','),bl:OR.bl.state,blwhy:OR.bl.why,bay:Math.round(OR.bay.iron),bars:OR.bars,char:Math.round(OR.char),miners:o.agents.filter(a=>a.miner).length,brk:o.agents.filter(a=>a.brk).length,scrap:+OR.scrap.toFixed(1)}}
   if(M.FOUND)out.found={n:M.FOUND.n,last:M.FOUND.last,done:Object.keys(M.FOUND.done||{}).join(","),q:M.FI.quay};if(M.FD)out.fd={n:M.FD.n,h:M.FD.hist.map(x=>x.id[0]+x.gap+(x.forced?"!":"")).join(" ")};if(F)out.fi={S:Math.round(F.S),today:F.today.fe,seen:F.levSeen};
   if(M.SZ)out.sz={m:M.SZ.u.month,snow:+M.SZ.u.snow.toFixed(2),packed:M.SZ.packed,ready:M.SZ.ready};}
  return out});
 rows.push(r);if(d%Math.max(1,Math.floor(N/10))===0||d===1)console.log(JSON.stringify(r))}
require('fs').writeFileSync(process.env.OUT||'/dev/null',JSON.stringify(rows));
console.log('ERRS',JSON.stringify([...errs]));await b.close()})().catch(e=>{console.error('RUNFAIL',e);process.exit(1)})
