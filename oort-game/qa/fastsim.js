// Headless fast-forward runner with checkpoints. Runs the game sim as fast as the machine allows, no rendering per day, and prints a status line every N game days.
//   OORT_HTML=/path/to/debug.html node qa/fastsim.js [--days 300] [--every 10] [--seed 1001] [--json out.json] [--stop-on-error] [--chunk 4000]
// The page must be the DEBUG build (built with OORT_DEBUG=1: window.__FF exists). A player build is refused, so nothing here depends on or leaks into it.
// Status line: day, pop, built lots, Crown Chest, town coin, shacks, docks (boardwalk extensions), page errors, mean sim step ms since the last line, wall days/s.
// Exit code 1 when the run hit page errors with --stop-on-error, or did not reach the day target.
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const A=process.argv.slice(2),arg=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:(A[i+1]&&!A[i+1].startsWith('--')?A[i+1]:true)};
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../debug.html'));
const THREE=path.resolve(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
const DAYS=+arg('days',300),EVERY=+arg('every',10),SEED=arg('seed',null),JSON_OUT=arg('json',null),STOP=!!arg('stop-on-error',false),CHUNK=+arg('chunk',4000);
const HOOK=';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:800,height:500}});const errs=[];
  p.on('pageerror',e=>errs.push(e.message+' @ '+((e.stack||'').split('\n')[1]||'').trim()));
  p.on('console',m=>{if(m.type()==='error'&&!IGN.test(m.text()))errs.push('console.error: '+m.text().slice(0,300))});
  await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync(THREE,'utf8')+HOOK,contentType:'text/javascript'}));
  await p.route('**/fonts.googleapis.com/**',r=>r.abort());
  const t00=Date.now();
  // ff=0: this runner drives the sim itself and must not start the page's own fast-forward
  await p.goto('file://'+HTML+'?ff=0'+(SEED!==null?'&seed='+SEED:''));
  await p.waitForFunction(()=>!!window.__oort,null,{timeout:120000});
  if(!await p.evaluate(()=>!!window.__FF)){console.error('This is not the debug build (no window.__FF). Build with OORT_DEBUG=1.');await b.close();process.exit(2)}
  await p.evaluate(()=>{window.__FF.hudOn=false;__oort.start()});await p.waitForTimeout(800);
  const t0=Date.now();let rows=[],nextCp=EVERY,stalled=false,s;
  const bootMs=t0-t00;
  const day0=await p.evaluate(()=>OORT.clock.day);nextCp=Math.ceil((day0+1)/EVERY)*EVERY;
  console.log(`[fastsim] ${path.basename(HTML)} seed ${SEED===null?'default':SEED} target day ${DAYS} every ${EVERY} d, boot ${bootMs} ms, start day ${day0}`);
  let lastDay=day0,lastWall=Date.now(),lastStatusDay=day0;
  while(true){
    // run to the next checkpoint day (or the target), in wall-clock slices so the page never blocks for long
    const goal=Math.min(nextCp,DAYS);
    const r=await p.evaluate(([g,ms])=>{const F=__FF,C=OORT.clock;F.runDays(Math.max(0,g-C.day),ms);return C.day},[goal,CHUNK]);
    if(r>=goal){
      s=await p.evaluate(()=>{const s=__FF.status();s.cpMs=__FF.cpMs;s.cpSteps=__FF.cpSteps;__FF.resetStats();return s});
      const now=Date.now(),dps=(s.day-lastStatusDay)/((now-lastWall)/1000);lastWall=now;lastStatusDay=s.day;
      s.errors=errs.length;s.daysPerSec=+dps.toFixed(2);
      console.log(`day ${s.day} pop ${s.pop} built ${s.built} chest ${s.chestDr}dr town ${s.townCoin}dr shacks ${s.shacks} docks ${s.docks} err ${s.errors} step ${s.stepMs}ms ${s.daysPerSec} d/s wall ${((now-t0)/1000).toFixed(0)}s`);
      rows.push(s);
      if(STOP&&errs.length){console.log('stopping on error: '+errs[0]);break}
      if(r>=DAYS)break;nextCp+=EVERY;
    }else if(r===lastDay&&Date.now()-lastWall>600000){stalled=true;console.log('stalled: day did not advance for 10 minutes');break}
    lastDay=r;
  }
  const last=rows[rows.length-1];
  console.log(`[fastsim] done: day ${last?last.day:'?'} of ${DAYS} in ${((Date.now()-t0)/1000).toFixed(0)} s, ${errs.length} page errors`+(errs.length?'\n  first: '+errs.slice(0,3).join('\n  '):''));
  if(JSON_OUT)fs.writeFileSync(JSON_OUT===true?path.join(__dirname,'results','fastsim-'+new Date().toISOString().slice(0,10)+'.json'):JSON_OUT,JSON.stringify({html:path.basename(HTML),seed:SEED,days:DAYS,rows,errors:errs.slice(0,20),stalled},null,1));
  await b.close();
  process.exit(errs.length&&STOP||stalled||!last||last.day<DAYS?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
