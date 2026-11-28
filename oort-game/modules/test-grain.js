const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});
const errs=new Set();p.on('console',m=>{if(m.type()==='error')errs.add(m.text().slice(0,200))});p.on('pageerror',e=>errs.add('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,2).join('|')));
await p.route('**/three.min.js',r=>r.fulfill({path:'test/three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
const seed=process.argv[3]||'20261126';
await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+seed);
await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(1200);
const N=+process.argv[2]||40;let last='';
for(let d=1;d<=N;d++){
 const r=await p.evaluate(()=>{const o=__oort,g=__GN;for(let i=0;i<4800;i++)o.sim(.1);const G=g.GN;return {day:Math.floor(o.T)+1,pop:o.agents.length,w:o.ST.wheat,f:o.ST.flour,b:o.ST.bread,wind:+G.wind.toFixed(2),milled:G.milled,short:G.short,nf:G.nf,sold:G.sold,why:G.why,all:G.all.map(b=>b.kind[0]+(b.base?'*':'')+b.id+':'+b.st+(b.on?'on':b.go?'go':'-')).join(' '),mi:o.agents.filter(a=>a.job==='miller').length,bk:o.agents.filter(a=>a.job==='baker').length,fm:o.agents.filter(a=>a.job==='farmer').length,plots:o.plots.length,mason:o.agents.filter(a=>a.job==='mason').length,built:o.lots.filter(l=>l.done).length}});
 const k=r.all;if(k!==last||d%6===0){console.log(JSON.stringify(r));last=k}}
const shots=await p.evaluate(()=>__GN.GN.all.filter(b=>!b.base&&b.on).map(b=>({k:b.kind,x:b.x,z:b.z,rot:b.rot})));
for(const [i,sh] of shots.entries()){await p.evaluate(s=>{const o=__oort;o.PL.x=s.x+Math.sin(s.rot)*14;o.PL.z=s.z+Math.cos(s.rot)*14;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.setYaw(s.rot+Math.PI,-.12)},sh);await p.waitForTimeout(900);await p.screenshot({path:'g_'+sh.k+i+'.png'})}
console.log('SHOTS',JSON.stringify(shots));
console.log('ERRS',[...errs]);await p.screenshot({path:'g_end.png'});await b.close()})()
