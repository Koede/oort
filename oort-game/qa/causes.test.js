// Test for adopt/causes.py. Usage: OORT_HTML=<debug build> node qa/causes.test.js
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const HTML=path.resolve(process.env.OORT_HTML),THREE=path.resolve(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:600}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/conserved/.test(m.text()))errs.push(m.text())});
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync(THREE,'utf8'),contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+HTML+'?ff=0&seed=1001');await p.waitForFunction(()=>!!window.__oort,null,{timeout:120000});
await p.evaluate(()=>{__FF.hudOn=false;__oort.start()});await p.waitForTimeout(800);await p.evaluate(()=>{__FF.runDays(50,90000)});
const r=await p.evaluate(()=>{const K=__ECAUSE,o=__oort,L=__LEDGER;const kinds=new Set(K.S.recent.map(e=>e.kind));
 const town=L.rows('town'),st=L.rows('stores');const a=o.agents.find(a=>a!==o.el&&!a.own&&!a.qh&&!a.kid&&a.job!=='smith'&&a.cls!=='queen'&&a.cls!=='guide');a.cgs=2;
 const g=K.gossip(a);const say=document.getElementById('say').innerText;
 const snap=OORT.save.snapshot().sections.econcause;
 return{day:OORT.clock.day,n:K.S.recent.length,kinds:[...kinds],purse:town.find(x=>x[0]==='Your purse'),lately:town.filter(x=>/Lately|Chest, lately/.test(x[0])).length,
  priceWhy:st.filter(x=>/^Price/.test(x[0])).map(x=>x[2]),g,say,saved:!!snap,tower:o.EC.tower.v,sum:Math.abs(o.ecSum?o.ecSum()-(o.EC.total+o.EC.minted-o.EC.sunk):0)}});
ok(r.day>=50,'ran to day '+r.day);ok(r.n>3,'cause entries kept: '+r.n);ok(r.kinds.includes('price')&&r.kinds.some(k=>k==='works'||k==='chest'),'price and chest causes: '+r.kinds);
ok(r.purse&&/This week|No coin/.test(r.purse[2]),'purse row explains: '+(r.purse&&r.purse[2]));ok(r.lately>=2,'Lately rows: '+r.lately);
ok(r.priceWhy.length>=2&&r.priceWhy.every(t=>/stores/.test(t)),'price rows carry a reason');ok(r.g===1&&/Crown|stores|dearer|cheaper|Chest/.test(r.say||''),'gossip fires: '+r.say);ok(r.saved,'saved section econcause');
ok(errs.length===0,'no page errors '+errs.slice(0,2).join('|'));await b.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0)})();
