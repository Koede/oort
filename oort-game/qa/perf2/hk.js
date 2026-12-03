const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;const pr=r.render;r.render=function(s,c){if(s&&s.isScene&&c&&c.isPerspectiveCamera&&(!window.__S||s.children.length>=window.__S.children.length)){window.__S=s;window.__C=c}return pr.call(this,s,c)};return r};THREE.WebGLRenderer.prototype=O.prototype})();';
async function boot(vp={width:800,height:500},file){const HTML=path.resolve(file||process.env.OORT_HTML||'../kingdom-of-oort.html');
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:vp});const src=fs.readFileSync('../test/three.min.js','utf8')+HOOK;
await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+HTML);await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);return {b,p}}
async function med(p,label,secs=4){await p.waitForTimeout(600);const r=await p.evaluate(s=>new Promise(res=>{const d=[];let l=performance.now(),end=l+s*1000;function f(t){d.push(t-l);l=t;if(t<end)requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);res({n:d.length,med:+d[d.length>>1].toFixed(0)})}}requestAnimationFrame(f)}),secs);console.log(label.padEnd(34),JSON.stringify(r));return r}
module.exports={boot,med};
