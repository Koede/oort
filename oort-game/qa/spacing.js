// 45 m spacing between the four new building sites. node qa/spacing.js [seed ...]  (boots like qa/lib.js, with ?seed=N)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));
const THREE=path.resolve(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
const seeds=process.argv.slice(2).map(Number).filter(Boolean);if(!seeds.length)seeds.push(11,222,3333);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;
 for(const sd of seeds){const p=await b.newPage({viewport:{width:900,height:600}});
  await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync(THREE,'utf8'),contentType:'text/javascript'}));
  await p.route('**/fonts.googleapis.com/**',r=>r.abort());
  await p.goto('file://'+HTML+'?seed='+sd);await p.waitForFunction(()=>!!window.__oort&&!!window.__BT,null,{timeout:90000});
  await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{const B=__BT,m={workshop:B.W,inn:B.I,shrine:B.S,market:B.M},s={};for(const k in m){const q=m[k].site();s[k]=q?{x:q.x,z:q.z}:null}return{s,list:(window.BT_SITES||[]).map(q=>[q.x,q.z])}});
  const ks=Object.keys(r.s),out=[];
  for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const a=r.s[ks[i]],c=r.s[ks[j]];if(!a||!c){out.push(ks[i]+'-'+ks[j]+' missing');bad++;continue}const d=Math.hypot(a.x-c.x,a.z-c.z);if(d<45)bad++;out.push(ks[i]+'-'+ks[j]+' '+d.toFixed(1)+(d>=45?' ok':' TOO CLOSE'))}
  console.log('seed '+sd+' (BT_SITES '+r.list.length+'): '+out.join('; '));await p.close()}
 await b.close();process.exit(bad?1:0)})();
