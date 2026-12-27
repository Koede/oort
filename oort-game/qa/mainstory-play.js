// Plays chapter 1 of the main story in the built game with no browser (see nodesim.js), as a player would: asked by Selvari, sent off at the
// wrong hour, woken at first light, both answers, a skipped tour, a save in the middle, the old saves.
//   node qa/mainstory-play.js path/to/kingdom-of-oort.html [-v] [--part=1]
const fs=require('fs'),path=require('path');const {bootNode,Ev}=require('./nodesim');
const HTML=path.resolve(process.argv[2]||path.join(__dirname,'../kingdom-of-oort.html')),V=process.argv.includes('-v');let fail=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
async function start(o){const g=bootNode(HTML,Object.assign({seed:20261126},o));g.ev('__oort.start()');await frames(g,20);
 const r=g.ev('OORT.save.resuming&&OORT.save.resuming.meta');for(let i=0;r&&i<500&&g.ev('OORT.clock.day')<r.day;i++){await new Promise(f=>setTimeout(f,20));g.frame()}await frames(g,5);
 g.ev("window.__e=__oort.agents.find(a=>a.cls==='guide')");return g}
async function frames(g,n,ms){for(let i=0;i<n;i++){g.frame(ms||50);await g.flush()}}
const said=g=>{const e=g.doc.getElementById('say'),t=e.hidden?'':e.textContent;if(V&&t&&t!==g.last)console.log('     | '+t);g.last=t;return t};
const free=(g,tour)=>g.ev(`Object.assign(__opening.OP.S,{stage:'free',tour:'${tour}'});if('${tour}'==='done')__e.mode='follow'`);
const beside=(g,x,z)=>g.ev(`(()=>{const P=__oort.PL;P.x=${x};P.z=${z};__e.x=P.x+2;__e.z=P.z+1;__e.path=[]})()`);
const quiet=g=>{g.doc.getElementById('say').hidden=true};
const pick=async(g,n)=>{g.w.dispatchEvent(new Ev('keydown',{code:'Digit'+n,key:String(n)}));await frames(g,2);return said(g)};
const until=(g,f)=>g.ev(`(()=>{let n=0;do{__oort.sim(.12);n++}while(!(OORT.clock.T%1>=${f}&&OORT.clock.T%1<${f}+.01)&&n<60000)})()`);
const at=(g,x)=>g.ev('__MS.atPillar()')||'';const st=g=>JSON.parse(g.ev('JSON.stringify({m:__MS.M.save(),qa:[...__opening.QA],j:(window.__JOURNAL.entries||[]).filter(e=>e.k==="chapter").map(e=>e.t)})'));
async function invite(g){beside(g,12,-10);quiet(g);for(let i=0;i<400&&!/first reading of the day/.test(said(g));i++)await frames(g,1);return said(g)}
async function dawnScene(g,answer){beside(g,7,-54);quiet(g);const c=at(g);await frames(g,3);const T=[c,said(g)];T.push(await pick(g,1));T.push(await pick(g,1));T.push(await pick(g,answer));T.push(await pick(g,1));return T}
async function resume(g,text){const store={localStorage:g.w.localStorage,sessionStorage:g.w.sessionStorage};g.w.__env=text;
 await g.ev(`(async()=>{await OORT.save.write('import',JSON.parse(__env));OORT.save.resumeNext('import')})()`);return start(store)}
const PART=/--part=(\d)/.exec(process.argv.join(' ')),part=n=>!PART||+PART[1]===n;   // --part=1 to 4 runs one part, so they can run side by side
(async()=>{
 for(const answer of[1,2])if(part(answer)){const g=await start();ok(!g.errs.length&&g.ev('!!window.__MS'),'boots with the story');
  beside(g,12,-10);quiet(g);await frames(g,400);ok(!/first reading/.test(said(g))&&!g.ev('__MS.offered()'),'nothing is offered during the tour');
  free(g,'done');ok(/Meet me at the Gauge Pillar/.test(await invite(g)),'after the tour Selvari brings it up herself');
  if(answer===2){ok(/speaks every morning/.test(await pick(g,2)),'"Another day" is taken kindly');quiet(g);await frames(g,400);ok(!/first reading of the day/.test(said(g)),'and she does not nag');
   g.ev('OORT_HALL.menu()');ok(/The first reading of the day/.test(said(g)),'her menu keeps the offer');await pick(g,1);await new Promise(f=>setTimeout(f,80));await frames(g,2);ok(/Meet me at the Gauge Pillar/.test(said(g)),'and it opens from there')}
  ok(/bed makes the night short/.test(await pick(g,1)),'"I will be there" starts the chapter');let s=st(g);ok(s.m.on==='mq01'&&s.qa.includes('mq01'),'it is in the journal line');until(g,.77);
  ok(/dark and tells you nothing/.test(at(g)),'the pillar is silent in the evening');
  g.ev('__MS.sleep()');const wake=g.ev('OORT.clock.T%1');ok(wake>=.2&&wake<.3,`going to bed at nightfall wakes you at first light (${wake.toFixed(3)})`);
  const T=await dawnScene(g,answer);s=st(g);
  ok(/notch/.test(T[1])&&/bell/.test(T[2])&&/misread it once/.test(T[3]),'first light: the pillar, the bell, the confession');
  ok(answer===1?/notch I wanted/.test(T[4]):/Kind of you/.test(T[4]),'her answer fits the choice');
  ok(/promise the water is willing to break/.test(T[5])&&/First Light complete/.test(T[5]),'the ending and the reward line');
  ok(s.m.done.join()==='mq01'&&!s.m.on&&!s.qa.includes('mq01')&&s.m.flags['mq01.asked']===(answer===1?1:0),'chapter done, the choice kept');
  ok(s.j.length===1&&/The water said (Still|Steady|Swift|Torrent)\./.test(s.j[0]),'one diary page: '+s.j[0]);
  const flow=g.ev("document.getElementById('omen').textContent");ok(flow.includes(/said (\w+)/.exec(s.j[0])[1]),'the reading is the day\'s real flow');
  quiet(g);until(g,.21);beside(g,12,-10);await frames(g,400);ok(!g.ev('__MS.offered()')&&!/first reading of the day/.test(said(g)),'it does not come round again');
  const h=await resume(g,g.ev('JSON.stringify(OORT.save.snapshot())'));s=st(h);ok(s.m.done.join()==='mq01'&&s.j.length===1&&!h.errs.length,'done stays done after a reload');
  ok(!g.errs.length,'no errors'+(g.errs[0]?': '+g.errs[0]:''))}
 // skipped tour, saved in the middle, late to the pillar, Selvari far away
 if(part(3)){let g=await start();free(g,'skipped');g.ev('__e.mode="opw"');ok(/left my tour early/.test(await invite(g)),'someone who skipped the tour is asked too');await pick(g,1);
  g=await resume(g,g.ev('JSON.stringify(OORT.save.snapshot())'));let s=st(g);ok(s.m.on==='mq01'&&s.qa.filter(x=>x==='mq01').length===1,'a running chapter survives a reload, once');
  until(g,.4);ok(/been and gone/.test(at(g)),'too late in the morning says come back tomorrow');
  until(g,.21);beside(g,7,-54);g.ev('__e.x=30;__e.z=-40');quiet(g);ok(/on her way/.test(at(g)),'she comes down if she is elsewhere');for(let i=0;i<400&&!/notch/.test(said(g));i++)await frames(g,1);ok(/notch/.test(said(g)),'and the scene starts when she arrives');
  ok(!g.errs.length,'no errors'+(g.errs[0]?': '+g.errs[0]:''));
  const env=JSON.parse(g.ev('JSON.stringify(OORT.save.snapshot())'));delete env.sections.mainstory;delete env.sections.quests.data.QS.mq01;env.sections.quests.data.QA=[];const h=await resume(g,JSON.stringify(env));s=st(h);ok(!s.m.on&&!s.m.done.length&&!s.qa.includes('mq01')&&!h.errs.length,'a save from before the story starts it fresh')}
 if(part(3)){const g=await start();free(g,'skipped');g.ev('__e.mode="opw"');await invite(g);await pick(g,3);await frames(g,5);ok(g.ev('__opening.OP.S.tour')==='on'&&!g.ev('__MS.offered()'),'"Show me the city first" picks the tour up again');
  free(g,'done');ok(/Meet me at the Gauge Pillar/.test(await invite(g))&&!g.errs.length,'and she asks again once the tour is over')}
 if(part(4)){const g=await start(),dir=path.join(__dirname,'saves');for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort()){const h=await resume(g,fs.readFileSync(path.join(dir,f),'utf8'));free(h,'done');ok(/Meet me at the Gauge Pillar/.test(await invite(h))&&!h.errs.length,`old save ${f} (${h.ev('__oort.agents.length')} people) gets chapter 1`)}}
 console.log(fail?fail+' failed':'all passed');process.exit(fail?1:0)})().catch(e=>{console.log('FAIL',e);process.exit(1)});
