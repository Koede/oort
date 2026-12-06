// Shared helpers for the Kingdom of Oort QA scripts. Run from this folder: node smoke.js | perf.js | econ.js | all.js
// Env: OORT_HTML=path to built game (default ../kingdom-of-oort.html), THREE=path to three r128 (default ../test/three.min.js)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));
const THREE=path.resolve(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
async function boot(opt={}){
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:opt.viewport||{width:1100,height:650}});
  const errs=[],warns=[];
  p.on('pageerror',e=>errs.push(e.message+' @ '+((e.stack||'').split('\n')[1]||'').trim()));
  p.on('console',m=>{const t=m.text();if(m.type()==='error')errs.push('console.error: '+t.slice(0,300));else if(m.type()==='warning'||/conserved|NaN/.test(t))warns.push(t.slice(0,300))});
  // serve three.js locally (the sandbox cannot reach the CDN) and expose the renderer (the game keeps it private) as window.__R for renderer.info
  const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
  const src=fs.readFileSync(THREE,'utf8')+HOOK;
  await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));
  await p.route('**/fonts.googleapis.com/**',r=>r.abort());
  const t0=Date.now();await p.goto('file://'+HTML+(process.env.SEED?'?seed='+process.env.SEED:''));
  await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});
  const bootMs=Date.now()-t0;
  return {b,p,errs,warns,bootMs};
}
// start the game (press the Begin button) and let the first frames render
async function begin(p,wait=1500){await p.evaluate(()=>__oort.start());await p.waitForTimeout(wait)}
// tiny test recorder: each check has id, priority, pass boolean and a detail string
class Rec{constructor(){this.rows=[]}
  check(id,pri,name,pass,detail=''){this.rows.push({id,pri,name,pass:!!pass,detail});console.log((pass?'PASS ':'FAIL ')+id+' ['+pri+'] '+name+(detail?' :: '+detail:''))}
  skip(id,pri,name,why){this.rows.push({id,pri,name,pass:null,detail:why});console.log('SKIP '+id+' ['+pri+'] '+name+' :: '+why)}
  summary(){const f=this.rows.filter(r=>r.pass===false),s=this.rows.filter(r=>r.pass===null);return {total:this.rows.length,pass:this.rows.filter(r=>r.pass).length,fail:f.length,skip:s.length,failed:f.map(r=>r.id)}}}
function save(name,obj){const d=path.join(__dirname,'results');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,name),JSON.stringify(obj,null,1))}
module.exports={boot,begin,Rec,save,HTML,THREE};
