// Economy soak (issues #25, #68): one headless page per (seed, preset), the sim run day by day, one economy sample per day.
// Then: node econ-soak-analyze.js results/econ-soak.json  (tables per seed x preset x season, first hour, never-lose)
// Env: SEEDS (comma list), DAYS [300], PRESETS [Gentle,Standard,Hard], JOBS [4], CFG (JSON merged into window.__EBAL.cfg), OUT (json path)
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const E=process.env;
const HTML=path.resolve(E.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));
const THREE=path.resolve(E.THREE||path.join(__dirname,'../test/three.min.js'));
const SEEDS=(E.SEEDS||'1001,1002,1003').split(',').map(Number),DAYS=+(E.DAYS||300),JOBS=+(E.JOBS||4);
const PRESETS=(E.PRESETS||'Gentle,Standard,Hard').split(',');const CFG=E.CFG?JSON.parse(E.CFG):null;
const OUT=E.OUT||path.join(__dirname,'results','econ-soak.json');
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
function install(){

  window.__esDay=function(maxSteps){
    const o=__oort,C=OORT.clock,P=o.EC;const d0=C.day;let n=0;
    const m0=P.minted,s0=P.sunk;
    while(C.day===d0&&n<maxSteps){o.sim(.12);n++}
    const F=OORT.festival||{},L=P.last||{},sb=window.__SETB&&__SETB.S,coins=o.agents.filter(a=>!a.kid).map(a=>(a.coin||0)/10).sort((x,y)=>x-y);
    const med=coins.length?coins[coins.length>>1]:0;let fiscal=null;try{fiscal=OORT.save.snapshot().sections.fiscal.data}catch(e){}
    const rel=P.led.filter(t=>t.startsWith('Day '+d0+':')&&/Relief minted/.test(t)).map(t=>+(t.match(/, (.*)$/)||[0,0])[1].replace(/[^0-9]/g,'')||1).length;const m={minted:Math.round((P.minted-m0)/10),sunk:Math.round((P.sunk-s0)/10),relief:rel,jub:P.led.some(t=>t.startsWith('Day '+d0+':')&&/Jubilee/.test(t))};
    return{day:d0,steps:n,month:F.month,season:F.season,pop:o.agents.length,built:typeof built==='number'?built:null,
      chest:Math.round(P.chest.v/10),hearth:Math.round(P.hearth.v/10),tower:Math.round(P.tower.v/10),player:Math.round(P.player.v/10),
      medCoin:Math.round(med),p10:Math.round(coins[Math.floor(coins.length*.1)]||0),
      pil:L.pil||0,why:L.pilWhy||'',fees:Math.round((L.fees||0)/10),wages:Math.round((L.wages||0)/10),alms:L.alms||0,loaf:P.P.loaf,wi:P.wi,
      fest:window.__ECP&&__ECP.cur&&__ECP.cur.open?(__ECP.cur.festName||'?'):'',mint:m,
      od:fiscal?fiscal.od:null,rescues:fiscal?fiscal.rescues:null,grants:window.__ECOR?__ECOR.S.grants:null,
      famine:sb&&sb.famine?!!sb.famine.on:null,mood:sb?sb.mood:null,sum:Math.round(o.ecSum()/10)};
  };
}
async function run(seed,preset){
  const t0=Date.now();const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{const p=await b.newPage({viewport:{width:640,height:400}});const errs=[];
    p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/conserved/.test(t))errs.push(t.slice(0,200))});
    const src=fs.readFileSync(THREE,'utf8')+HOOK;
    await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
    await p.goto('file://'+HTML+'?seed='+seed);await p.waitForFunction(()=>!!window.__oort,null,{timeout:180000});
    await p.evaluate(()=>__oort.start());await p.waitForTimeout(800);
    const setOk=await p.evaluate(([pr,cfg])=>{let ok=false;if(window.__EBAL){__EBAL.setDiff(pr);ok=__EBAL.diff()===pr}else if(pr==='Gentle')ok=true;if(cfg&&window.__EBAL)Object.assign(__EBAL.cfg,cfg);return ok},[preset,CFG]);if(!setOk)errs.push('QO not reachable');await p.evaluate(install);
    const S=[];for(;;){const s=await p.evaluate(m=>window.__esDay(m),200000);S.push(s);if(s.day+1>=DAYS||s.steps>=200000)break}
    return{seed,preset,ms:Date.now()-t0,errs:errs.filter(e=>!IGN.test(e)).slice(0,5),S};
  }finally{await b.close()}}
(async()=>{const jobs=[];for(const s of SEEDS)for(const pr of PRESETS)jobs.push([s,pr]);const out=[];let i=0;
  await Promise.all(Array.from({length:JOBS},async()=>{while(i<jobs.length){const [s,pr]=jobs[i++];try{const r=await run(s,pr);out.push(r);console.log('done',s,pr,r.S.length,'days',Math.round(r.ms/1000),'s',r.errs.length?'ERR '+r.errs[0]:'')}catch(e){console.log('fail',s,pr,String(e).slice(0,200));out.push({seed:s,preset:pr,error:String(e)})}}}));
  fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify({cfg:CFG,days:DAYS,runs:out}));console.log('wrote',OUT)})();
