// The checks of check.js that need no picture, with no browser at all (plain Node, see nodesim.js). For a machine without Chromium, and for long runs:
// the page boots in about 2 s and a game day of the hamlet takes about 1 to 3 s.
//   node qa/nodecheck.js path/to/kingdom-of-oort.html [--days 3] [--seed 20261126]
// It checks: boot and simulate without errors, real frames run, nobody has a broken position, coin is conserved, the town survives a save and reload,
// and every old save in qa/saves still loads. It says nothing about looks, frame rate, or browser-only behaviour: run check.js for those.
const fs=require('fs'),path=require('path');const {bootNode}=require('./nodesim');
const A=process.argv.slice(2),opt=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:+A[i+1]};
const HTML=path.resolve(A[0]&&!A[0].startsWith('--')?A[0]:process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));
const DAYS=opt('days',3),SEED=opt('seed',20261126);
if(!(DAYS>0&&isFinite(DAYS))){console.log('FAIL --days needs a number above 0');process.exit(1)}
let fail=0;const say=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fail++};
const some=l=>[...new Set(l)].slice(0,3).join(' | ');
async function start(o){const g=bootNode(HTML,o);if(!g.w.__oort)return g;g.ev('__oort.start()');for(let i=0;i<20;i++){g.frame();await g.flush()}
 // a save is unpacked in the background: wait (up to 10 s) until the resumed day shows
 const r=g.ev('OORT.save.resuming&&OORT.save.resuming.meta');for(let i=0;r&&i<500&&g.ev('OORT.clock.day')<r.day;i++){await new Promise(f=>setTimeout(f,20));g.frame()}return g}
// a day takes about 20000 steps. the limit only stops a clock that hangs, so it grows with the days asked for
async function play(g,days,max=Math.max(400000,days*40000)){const end=g.ev('OORT.clock.T')+days;let n=0;while(g.ev('OORT.clock.T')<end&&n<max){g.ev('for(let i=0;i<500;i++)__oort.sim(.12)');n+=500;g.frame(100);await g.flush()}return n<max}
// coin only enters and leaves through the valves the game counts (minted, sunk)
const state=g=>g.ev(`(()=>{const E=__oort.EC,A=__oort.agents,ok=a=>isFinite(a.x)&&isFinite(a.y)&&isFinite(a.z)&&isFinite(a.coin||0);
 return{day:OORT.clock.day,pop:A.length,bad:A.filter(a=>!ok(a)).length,drift:Math.abs(__oort.ecSum()-(E.total+E.minted-E.sunk))/10,seed:OORT.save.snapshot().sections.world.data.worldSeed}})()`);
(async()=>{
 const g=await start({seed:SEED});if(!g.w.__oort){say(false,'boot: '+some(g.errs));process.exit(1)}
 say(!g.errs.length,'boots and starts'+(g.errs.length?': '+some(g.errs):''));
 const moved=await play(g,DAYS),s=state(g);
 say(moved&&!g.errs.length,`plays ${DAYS} days: day ${s.day}, ${s.pop} people`+(g.errs.length?': '+some(g.errs):''));
 say(g.w.__R.info.render.frame>0,`the frame loop runs (${g.w.__R.info.render.frame} frames)`);
 say(!s.bad,`every person has a sound position and purse`+(s.bad?` (${s.bad} do not)`:''));
 say(s.drift<1,`coin is conserved (off by ${s.drift.toFixed(1)} dr)`);
 // today's own save, then every older one: written as an import, resumed by a fresh page that shares the same storage
 const saves=[['this build',g.ev('JSON.stringify(OORT.save.snapshot())')]];const dir=path.join(__dirname,'saves');
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort())saves.push([f,fs.readFileSync(path.join(dir,f),'utf8')]);
 for(const[name,text]of saves){try{const env=JSON.parse(text),store={localStorage:g.w.localStorage,sessionStorage:g.w.sessionStorage};
   g.w.__env=text;await g.ev(`(async()=>{await OORT.save.write('import',JSON.parse(__env));OORT.save.resumeNext('import')})()`);
   const h=await start(store);const d0=h.w.__oort?h.ev('OORT.clock.day'):-1;if(h.w.__oort)await play(h,.25);const q=h.w.__oort?state(h):{};
   const ok=!h.errs.length&&d0>=(env.day||0)&&q.seed===env.sections.world.data.worldSeed&&!q.bad;
   say(ok,`save ${name}: resumed on day ${d0} (saved ${env.day}), seed ${q.seed===env.sections.world.data.worldSeed?'kept':'CHANGED'}`+(h.errs.length?': '+some(h.errs):''))}
  catch(e){say(false,`save ${name}: ${String(e.message).slice(0,200)}`)}}
 console.log(fail?`${fail} check(s) failed`:'all checks passed');process.exit(fail?1:0)})().catch(e=>{say(false,'stopped by an error: '+String(e.message||e)+' '+((/ at .*/.exec(e.stack||'')||[''])[0]).trim());process.exit(1)});
