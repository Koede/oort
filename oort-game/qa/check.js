// Pre-publish check (Forest, 27 Nov): run after build.py, publish only when it passes.
//   node qa/check.js [path/to/kingdom-of-oort.html]
// 1. compile every inline script with V8 (catches duplicate names like GQ, GU, DR and any syntax error), naming the nearest module
// 2. headless smoke: boot, start, 20k sim steps, no page errors
// 3. saves always migrate: every save in qa/saves/*.json (one per earlier GAME_VERSION) must load and run; the current version's save is added
// 0. randomness and day-trigger lint (qa/lint.js, issue #59): no NEW Math.random choices or day-number comparisons beyond qa/lint-baseline.json
const fs=require('fs'),path=require('path'),vm=require('vm');
process.env.OORT_HTML=path.resolve(process.argv[2]||'/home/claude/pub/kingdom-of-oort.html');
const {boot,begin}=require('./lib');const HTML=fs.readFileSync(process.env.OORT_HTML,'utf8');const SAVES=path.join(__dirname,'saves');
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;let fail=0;const say=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fail++};
// 0
{const L=require('./lint');const bad=L.scan().filter(h=>!new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'lint-baseline.json'),'utf8')).keys).has(h.rule+' '+h.file+' | '+h.text));
 say(!bad.length,'lint: no new Math.random choices or day-number triggers'+(bad.length?': '+bad.slice(0,3).map(h=>`${h.rule} ${h.file}:${h.line}`).join(' | '):''))}
// 1
{const re=/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;let m,n=0,bad=[];while((m=re.exec(HTML))){n++;const code=m[1];if(/type=["']?(application\/json|text\/plain|x-)/.test(m[0]))continue;
  try{new vm.Script(code,{filename:'inline'+n})}catch(e){const ln=+((e.stack||'').match(/inline\d+:(\d+)/)||[])[1]||0,lines=code.split('\n');let mod='?';for(let i=Math.min(ln,lines.length)-1;i>=0;i--){const t=/\/\/\s*(?:-+\s*)?([\w.-]+\.js)\b|^\/\/\s*([\w ]{3,40}) module/.exec(lines[i]);if(t){mod=t[1]||t[2];break}}
   bad.push(`script ${n} line ${ln}: ${e.message} (near ${mod})`)}}
 say(!bad.length,`compile ${n} inline scripts`+(bad.length?': '+bad.join(' | '):''))}
(async()=>{if(fail){process.exit(1)}
 // 2
 const {b,p,errs}=await boot();await begin(p,1500);
 const r=await p.evaluate(()=>{for(let i=0;i<20000;i++)__oort.sim(.12);return{d:OORT.clock.day,pop:__oort.agents.length,v:window.OORT_GAME_VERSION,env:OORT.save.snapshot()}});
 const e1=errs.filter(e=>!IGN.test(e));say(!e1.length,`smoke: day ${r.d}, ${r.pop} people`+(e1.length?': '+e1.slice(0,3).join(' | '):''));
 // 2b. the REAL frame loop must run (Forest 27 Nov: a duplicate `function frame` from the minimap hoisted over the game's loop and froze it; sim() never noticed)
 {const f0=await p.evaluate(()=>window.__R&&__R.info.render.frame),x0=await p.evaluate(()=>__oort.PL.x+','+__oort.PL.z);
  await p.keyboard.down('KeyW');await p.waitForTimeout(4000);await p.keyboard.up('KeyW');
  const f1=await p.evaluate(()=>window.__R&&__R.info.render.frame),x1=await p.evaluate(()=>__oort.PL.x+','+__oort.PL.z);
  say(f1>f0+2,`real frame loop: rendered ${f1-f0} frames in 4 s`);say(x1!==x0,`holding W moves the player (${x0} -> ${x1})`)}
 // 3
 const cur=path.join(SAVES,`save-${r.v}.json`);if(!fs.existsSync(cur)&&process.env.OORT_WRITE_SAVE==='1'){fs.writeFileSync(cur,JSON.stringify(r.env));console.log('saved',path.basename(cur))}
 for(const f of fs.readdirSync(SAVES).filter(f=>f.endsWith('.json')).sort()){const env=JSON.parse(fs.readFileSync(path.join(SAVES,f),'utf8'));errs.length=0;
  try{await p.evaluate(async e=>{await OORT.save.write('import',e);OORT.save.resumeNext('import')},env);
   await p.reload();await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,1000);
   const q=await p.evaluate(()=>{const d0=OORT.clock.day;for(let i=0;i<3000;i++)__oort.sim(.12);return{d0,d:OORT.clock.day,seed:OORT.save.snapshot().sections.world.data.worldSeed}});
   const e2=errs.filter(e=>!IGN.test(e)&&!/Loading it anyway/.test(e));const want=env.sections.world.data.worldSeed;
   say(!e2.length&&q.seed===want&&q.d0>=(env.day||0),`save ${f}: resumed day ${q.d0} (saved ${env.day}), seed ${q.seed===want?'kept':'CHANGED'}`+(e2.length?': '+e2.slice(0,3).join(' | '):''))}
  catch(x){say(false,`save ${f}: ${x.message.slice(0,200)}`)}}
 await b.close();console.log(fail?`${fail} check(s) failed: do not publish`:'all checks passed');process.exit(fail?1:0)})();
