// Smoke test (P0/P1). node smoke.js  -> prints PASS/FAIL/SKIP lines, writes results/smoke.json
const {boot,begin,Rec,save}=require('./lib');
const BOOT_MAX=+(process.env.BOOT_MAX_MS||30000); // real target is 5000 on a laptop GPU; SwiftShader boots slower, so the CI default is lenient
const DAYS=+(process.env.SMOKE_DAYS||30);
const BAD=/undefined|NaN|\[object|TODO|lorem|placeholder|null/i;
(async()=>{const R=new Rec();const {b,p,errs,warns,bootMs}=await boot();
R.check('SM-01','P0','Boots to a playable state (window.__oort) in time',bootMs<BOOT_MAX,bootMs+' ms, limit '+BOOT_MAX+' (design target 5000 on a laptop GPU)');
await begin(p,2000);
const ignore=/ERR_FAILED|fonts\.g/;
R.check('SM-02','P0','No page errors or console errors during boot and first frames',errs.filter(e=>!ignore.test(e)).length===0,errs.filter(e=>!ignore.test(e)).slice(0,3).join(' | '));
const w=await p.evaluate(()=>{const o=__oort;return{pl:[o.PL.x,o.PL.y,o.PL.z],ag:o.agents.length,persona:o.agents.filter(a=>a.pn).length,named:o.agents.filter(a=>a.pn&&a.own).length,act:o.lots.filter(l=>l.active&&!l.done).length,bricks:o.H.count,hud:document.getElementById('stat').innerText.length,purse:document.getElementById('purse')&&document.getElementById('purse').textContent,ec:!!o.EC}});
R.check('SM-03','P0','Player spawns at a finite position',w.pl.every(Number.isFinite),JSON.stringify(w.pl));
R.check('SM-04','P0','Start state has people (>=6 agents; a new game is a hamlet since V16)',w.ag>=6,`agents ${w.ag}, persona ${w.persona}, own-named ${w.named}`);
R.check('SM-05','P0','At least 1 site active at start',w.act>=1,'active '+w.act+' (rule 8 asks for 3 once the town can staff them: see SM-11)');

// fast simulation: 10 days, check invariants once per game day
const sim=await p.evaluate(DAYS=>{const o=__oort,t0=performance.now(),probs=[],T0=o.T,st=()=>({rough:o.ST.rough,ashlar:o.ST.ashlar,beam:o.ST.beam,bread:o.ST.bread});const placed0=o.lots.reduce((s,l)=>s+(l.placed||0),0);const steps=[];let sites=new Set(),minAct=99,peakAct=0,pop0=o.agents.length,lastDay=-1,cons=0,maxStep=0;
 for(let i=0;i<DAYS*2000;i++){const a=performance.now();o.sim(.25);const e=performance.now()-a;steps.push(e);maxStep=Math.max(maxStep,e);const d=Math.floor(o.T);
  if(d!==lastDay){lastDay=d;if(d>=10){const n=o.lots.filter(l=>l.active&&!l.done).length;minAct=Math.min(minAct,n);peakAct=Math.max(peakAct,n)}for(const A of o.agents)if(![A.x,A.y,A.z].every(Number.isFinite)){probs.push('agent NaN '+A.name);break}
   for(const k in o.ST)if(typeof o.ST[k]==='number'&&(!Number.isFinite(o.ST[k])||o.ST[k]<0))probs.push('stock '+k+'='+o.ST[k]);
   if(o.EC){const s=o.ecSum(),want=o.EC.total+o.EC.minted-o.EC.sunk;if(Math.abs(s-want)>2){cons++;probs.push('coin not conserved day '+d+' '+(s-want))}for(const A of o.agents)if(!Number.isFinite(A.coin))probs.push('coin NaN '+A.name)}}
  for(const l of o.lots)if(l.active&&!l.done&&l.placedPrev!==l.placed){l.placedPrev=l.placed;sites.add(l.name)}}
 return{minAct,peakAct,pop0,pop:o.agents.length,named:o.agents.filter(a=>a.pn&&a.own).length,calls:0,ms:performance.now()-t0,days:o.T-T0,probs:probs.slice(0,6),np:probs.length,placedDelta:o.lots.reduce((s,l)=>s+(l.placed||0),0)-placed0,progressed:sites.size,maxStep,p99:steps.sort((a,b)=>a-b)[Math.floor(steps.length*.99)],spikes:steps.filter(x=>x>20).length,st:st(),built:o.lots.filter(l=>l.done).length}},DAYS);
R.check('SM-10','P0',`${DAYS} game days: no NaN, no negative stock, coin conserved each day`,sim.np===0,sim.np?sim.probs.join(' | '):`${sim.days.toFixed(1)} days in ${Math.round(sim.ms)} ms`);
R.check('SM-11','P0','Bricks are placed and building never stops (at least 1 site active every day after day 10)',sim.placedDelta>0&&sim.minAct>=1,`placed +${sim.placedDelta}, active sites min ${sim.minAct} peak ${sim.peakAct}, houses done ${sim.built}`);
R.check('SM-11b','P1','Rule 8: at least 3 sites active on every day after day 10',sim.minAct>=3,`min ${sim.minAct}, peak ${sim.peakAct} (hamlet rule is builders/2)`);
R.check('SM-11c','P1','Population grows by arrivals (at least +10 people in the run)',sim.pop-sim.pop0>=10,`${sim.pop0} -> ${sim.pop}, named ${sim.named}`);
R.check('SM-12','P1','Sim step cost stays small (p99 under 2 ms, no step over 20 ms: no bake hitch)',sim.p99<2&&sim.spikes===0,`p99 ${sim.p99.toFixed(2)} ms, max ${sim.maxStep.toFixed(1)} ms, steps over 20 ms: ${sim.spikes}`);
const pu=await p.evaluate(()=>document.getElementById('purse').textContent);R.check('SM-06b','P1','Purse line renders (money HUD)',/Purse/.test(pu),pu);
// Selvari and the opening: she stays quiet until the player moves, then speaks (opening module, wire-opening.js)
const tour=await (async()=>{try{const q=()=>p.evaluate(()=>{const O=window.__opening;return{st:O?O.OP.S.stage:null,say:document.getElementById('say').innerText.replace(/\n/g,' / ')}});
 const s0=await q();if(!s0.st)return{ex:'window.__opening missing'};
 for(let i=0;i<12;i++){await p.evaluate(()=>{__oort.PL.x+=0.8});await p.waitForTimeout(300)}
 let s1=await q();for(let i=0;i<10&&!/SELVARI/i.test(s1.say);i++){await p.waitForTimeout(800);s1=await q()}
 return{s0,s1}}catch(x){return{ex:x.message}}})();
R.check('SM-08','P0','Selvari opens the game once the player moves and her first line shows',!tour.ex&&tour.s1.st!==tour.s0.st&&/SELVARI/i.test(tour.s1.say)&&!BAD.test(tour.s1.say),tour.ex||`${tour.s0.st} -> ${tour.s1.st}: ${tour.s1.say.slice(0,80)}`);
R.skip('SM-09','P1','Full tour stops 1 to 3 match the script text','tour is rewritten by the code thread (HANDOFF item 2); manual check until then');
R.check('SM-06','P1','HUD stats render',w.hud>0,'stat text length '+w.hud);
// dialogue: every named person speaks a non-placeholder line
const dl=await p.evaluate(()=>{const o=__oort,out=[],say=()=>document.getElementById('say').innerText.replace(/\n/g,' / ');let n=0,bad=[],empty=0;
 for(const a of o.agents.filter(a=>a.pn&&a.own)){o.PL.x=a.x+1.5;o.PL.z=a.z+1.5;a.tk=1;a.qSkip=1e9;try{o.talk(a)}catch(e){bad.push(a.name+' EX '+e.message);continue}const s=say();n++;if(!s.trim())empty++;out.push([a.name,s])}return{n,empty,out}});
const dbad=dl.out.filter(([n,s])=>/undefined|NaN|\[object|TODO|lorem|placeholder/i.test(s));
R.check('SM-07','P0','Talking to every named person gives non-empty, non-placeholder text',dl.n>=10&&dl.empty===0&&dbad.length===0,`talked ${dl.n}, empty ${dl.empty}, bad ${dbad.length} ${dbad.slice(0,2).map(x=>x[0]+': '+x[1].slice(0,80)).join(' | ')}`);
// walking: hold W for 3 s, stay above ground and finite
await p.evaluate(()=>{const o=__oort;o.PL.x=0;o.PL.z=-6;o.PL.y=o.hAt(0,-6);o.setYaw(0,0)});
const a0=await p.evaluate(()=>[__oort.PL.x,__oort.PL.z]);await p.keyboard.down('KeyW');await p.waitForTimeout(3000);await p.keyboard.up('KeyW');
const a1=await p.evaluate(()=>{const o=__oort;return{p:[o.PL.x,o.PL.y,o.PL.z],gy:o.hAt(o.PL.x,o.PL.z)}});
const moved=Math.hypot(a1.p[0]-a0[0],a1.p[2]-a0[1]);
R.check('SM-13','P0','Holding W moves the player and keeps them on the ground',moved>0.5&&a1.p.every(Number.isFinite)&&a1.p[1]>=a1.gy-2,`moved ${moved.toFixed(1)} m, y ${a1.p[1].toFixed(1)} ground ${a1.gy.toFixed(1)}`);
// teleport shortcuts 1..7 and camera under ground check
const tps=await p.evaluate(()=>{const o=__oort,bad=[];for(let i=0;i<7;i++){try{o.tp(i);if(![o.PL.x,o.PL.y,o.PL.z].every(Number.isFinite))bad.push(i+' NaN');else if(o.PL.y>-2&&o.PL.y<o.hAt(o.PL.x,o.PL.z)-1)bad.push(i+' under ground')}catch(e){bad.push(i+' EX '+e.message)}}return bad});
R.check('SM-14','P1','All 7 teleport points land finite and above ground',tps.length===0,tps.join(' | '));
// house: acts exist and run
const house=await p.evaluate(()=>{const o=__oort,out={acts:Object.keys(o.acts||{}).length,home:!!o.home};return out});
R.check('SM-15','P1','Home module present with interactables',house.home&&house.acts>=1,JSON.stringify(house));
R.skip('SM-16','P1','Use all 13 home items and read the divining pool','manual until the house exposes a scripted API; see test plan M-06');
const tail=await p.evaluate(()=>0);
R.check('SM-17','P0','No page errors after the whole smoke run',errs.filter(e=>!ignore.test(e)).length===0,errs.filter(e=>!ignore.test(e)).slice(0,3).join(' | '));
R.check('SM-18','P1','No "coin not conserved" or NaN warnings logged',warns.filter(x=>/conserved|NaN/.test(x)).length===0,warns.filter(x=>/conserved|NaN/.test(x)).slice(0,2).join(' | '));
save('smoke.json',{build:process.env.OORT_HTML||'default',when:new Date().toISOString(),summary:R.summary(),rows:R.rows});console.log(JSON.stringify(R.summary()));await b.close();process.exit(R.summary().fail?1:0)})()
