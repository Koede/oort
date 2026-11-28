const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:560}});
p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,500)));
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('three.min.js','utf8')+HOOK,contentType:'text/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/game-g.html?seed=20261126');
await p.waitForFunction(()=>!!window.__oort,null,{timeout:120000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2500);
const E=(c)=>p.evaluate(c=>JSON.stringify(__oort.EV(c)),c);
console.log('start',await E('OORT_PG.report()'));
console.log('accept',await E('[0,200,299,300,350,400,450,600].map(n=>+OORT_PG.accept(n,300,450).toFixed(2))'));
console.log('det',await E('(()=>{let a=0,b=0;for(let i=0;i<1000;i++){a+=OORT_PG.hash("pop",350,i)<OORT_PG.accept(350,300,450)?1:0}for(let i=0;i<1000;i++){b+=OORT_PG.hash("pop",350,i)<OORT_PG.accept(350,300,450)?1:0}return[a,b]})()'));
await p.evaluate(()=>{__oort.EV('PG.fake=1;PG.fakeP=1.8')});await p.waitForTimeout(25000);
console.log('hot',await E('({d:PG.d,far:PP.far,pr:R.getPixelRatio()})'));
await p.evaluate(()=>{__oort.EV('PG.hot=21;PG.d=PG.minD')});await p.waitForTimeout(1200);
console.log('capK',await E('PG.capK'));
await p.evaluate(()=>{__oort.EV('PG.fakeP=.4;PG.d=.5')});await p.waitForTimeout(12000);
console.log('cool',await E('({d:PG.d,far:PP.far})'));
await p.evaluate(()=>{__oort.EV('PG.fake=0;PG.capK=1')});
await p.evaluate(()=>{__oort.EV('H.count=Math.floor(H.cap*.75)')});await p.waitForTimeout(1500);
console.log('grow',await E('({cap:H.cap,grown:PG.grown,len:H.instanceMatrix.array.length,col:H.instanceColor.array.length})'));
console.log('final',await E('OORT_PG.report()'));
await p.evaluate(()=>{__oort.EV('PERF.on=true;perfShow()')});await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>(document.body.innerText.match(/[^\n]*detail[^\n]*/)||['none'])[0]));
await b.close();process.exit(0)})()
