// Plays the main story in the built game with no browser (see nodesim.js), as a player would. Parts 1 to 4 are chapter 1: asked by Selvari, sent
// off at the wrong hour, woken at first light, both answers, a skipped tour, a save in the middle, the old saves. Parts 5 and 6 play every story
// that is built, in order, in a town grown to size: 5 takes the first answer everywhere, 6 the last, with a save and reload in the middle of each. Part 7 plays the three endings.
//   node qa/mainstory-play.js path/to/kingdom-of-oort.html [-v] [--part=1]
const fs=require('fs'),path=require('path');const {bootNode,Ev}=require('./nodesim');
const HTML=path.resolve(process.argv[2]||path.join(__dirname,'../kingdom-of-oort.html')),V=process.argv.includes('-v');let fail=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
async function start(o){const g=bootNode(HTML,Object.assign({seed:20261126},o));g.ev('__oort.start()');await frames(g,20);
 const r=g.ev('OORT.save.resuming&&OORT.save.resuming.meta');for(let i=0;r&&i<500&&g.ev('OORT.clock.day')<r.day;i++){await new Promise(f=>setTimeout(f,20));g.frame()}await frames(g,5);
 g.ev("window.__e=__oort.agents.find(a=>a.cls==='guide')");return g}
async function frames(g,n,ms){for(let i=0;i<n;i++){g.frame(ms||50);await g.flush()}}
let BIG=0;   // parts 5 and 6 pass the days in larger steps: what is said matters there, not how anyone walks
const said=g=>{const e=g.doc.getElementById('say'),t=e.hidden?'':e.textContent;if(V&&t&&t!==g.last)console.log('     | '+t);g.last=t;return t};
const free=(g,tour)=>g.ev(`Object.assign(__opening.OP.S,{stage:'free',tour:'${tour}'});if('${tour}'==='done')__e.mode='follow'`);
const beside=(g,x,z)=>g.ev(`(()=>{const P=__oort.PL;P.x=${x};P.z=${z};__e.x=P.x+2;__e.z=P.z+1;__e.path=[]})()`);
const quiet=g=>{g.doc.getElementById('say').hidden=true};
const pick=async(g,n)=>{g.w.dispatchEvent(new Ev('keydown',{code:'Digit'+n,key:String(n)}));await frames(g,2);return said(g)};
const until=(g,f)=>g.ev(`(()=>{let n=0;do{__oort.sim(${BIG?1:.12});n++}while(!(OORT.clock.T%1>=${f}&&OORT.clock.T%1<${f}+.01)&&n<60000)})()`);
const at=(g,x)=>g.ev('__MS.atPillar()')||'';const st=g=>JSON.parse(g.ev('JSON.stringify({m:__MS.M.save(),qa:[...__opening.QA],j:(window.__JOURNAL.entries||[]).filter(e=>e.k==="chapter").map(e=>e.t)})'));
async function invite(g){beside(g,12,-10);quiet(g);for(let i=0;i<400&&!/first reading of the day/.test(said(g));i++)await frames(g,1);return said(g)}
async function dawnScene(g,answer){beside(g,7,-54);quiet(g);const c=at(g);await frames(g,3);const T=[c,said(g)];T.push(await pick(g,1));T.push(await pick(g,1));T.push(await pick(g,answer));T.push(await pick(g,1));return T}
async function resume(g,text){const store={localStorage:g.w.localStorage,sessionStorage:g.w.sessionStorage};g.w.__env=text;
 await g.ev(`(async()=>{await OORT.save.write('import',JSON.parse(__env));OORT.save.resumeNext('import')})()`);return start(store)}
const PART=/--part=(\d)/.exec(process.argv.join(' ')),part=n=>!PART||+PART[1]===n;   // --part=1 to 7 runs one part, so they can run side by side
// ---------- every story, driven by its own steps ----------
const J=(g,e)=>JSON.parse(g.ev(`JSON.stringify(${e})`));
const go=(g,x,z,y)=>{g.ev(`(()=>{const P=__oort.PL;P.x=${x};P.z=${z};P.y=${y==null?`__oort.hAt(${x},${z})`:y};P.vy=0;if(__e.mode!=='wait'){__e.x=P.x+1.5;__e.z=P.z+1;__e.y=P.y;__e.path=[]}})()`);quiet(g)};
const grow=(g,n)=>g.ev(`(()=>{let i=0;while(__oort.agents.length<${n}&&i++<900)__oort.hmArrive()})()`);
const settle=async g=>{await new Promise(f=>setTimeout(f,60));await frames(g,2)};
async function dawnNext(g){until(g,.9);until(g,.21);await frames(g,2)}
// talk a scene through to its end; which = 0 the first answer, -1 the last, else that number (nobody asks the Queen to wait). Returns everything that was said
async function hear(g,which){const T=[said(g)];for(let i=0;i<40&&g.ev('!!__oort.exO');i++){const o=J(g,'__oort.exO.o.map(x=>x[0])'),n=o.length;T.push(await pick(g,/^Wait/.test(o[n-1])?1:which<0?n:Math.min(n,which||1)))}return T}
async function runStory(g,id,which,reload){beside(g,12,-10);quiet(g);const o=J(g,'__MS.offers().map(c=>c.id)');if(!o.includes(id))return{g,why:`${id} is not offered (${o}; ${g.ev('JSON.stringify(__MS.rows().slice(-3))')})`};
 g.ev(`__MS.offer(__MS.offers().find(c=>c.id==='${id}'))`);await frames(g,1);const T=[said(g)];T.push(await pick(g,1));quiet(g);let n=0,re=0;
 for(;n<14&&g.ev('__MS.M.on')===id;n++){const c=J(g,'(()=>{const c=__MS.now(),p=c.p,a=p.k==="talk"&&__MS.who(Array.isArray(p.who)?__MS.pick(p.who):p.who);return{s:__MS.QS[c.id].s,k:p.k,at:p.at,when:p.when,wait:__MS.M.waiting,P:p.k==="act"&&__MS.PLACE[p.at](),a:a&&[a.x,a.z,a.y,a.name]}})()');
  if(reload&&!re&&(c.s>0||c.k==='talk')){re=1;g=await resume(g,g.ev('JSON.stringify(OORT.save.snapshot())'));free(g,'done');const s=g.ev('__MS.QS["'+id+'"].s');if(g.ev('__MS.M.on')!==id||s!==c.s)return{g,why:`${id} lost its place on reload (step ${s}, was ${c.s})`};continue}
  if(c.k==='act'){go(g,c.P[0],c.P[1],c.P[2]);
   if(c.wait){g.ev('window.__t=__MS.press()');T.push(g.ev('__t'));if(!g.ev('__t'))return{g,why:id+' says nothing while it waits for tomorrow'};await dawnNext(g);go(g,c.P[0],c.P[1],c.P[2])}
   if(c.when){until(g,.45);T.push(g.ev('__MS.press()')||'');if(g.ev('!!__oort.exO')||!T[T.length-1])return{g,why:`${id} step ${c.s} does not mind the hour`};until(g,{dawn:.21,evening:.7,night:.85}[c.when]);go(g,c.P[0],c.P[1],c.P[2])}
   if(!g.ev(`__MS.stands(${c.P.join()})`))return{g,why:`nobody can stand at ${c.at}`};
   if(n&1&&!g.ev('!!__MS.now().p.alone'))g.ev('__oort.talk(__e)');   // half the time by speaking to Selvari, who stands there too
   else T.push(g.ev('__MS.press()')||'');for(let i=0;i<300&&!g.ev('!!__oort.exO')&&g.ev('__MS.S.await');i++)await frames(g,1)}
  else{go(g,c.a[0]+1,c.a[1]+1,c.a[2]);g.ev(`__oort.talk(__MS.who(${JSON.stringify('')}||(p=>Array.isArray(p)?__MS.pick(p):p)(__MS.now().p.who)))`)}
  await frames(g,1);T.push(...await hear(g,which));quiet(g);if(g.errs.length)return{g,why:g.errs[0]};
  if(g.ev('__MS.M.on')===id&&g.ev(`__MS.QS["${id}"].s`)===c.s)return{g,why:`${id} step ${c.s} (${c.k} ${c.at||c.a&&c.a[3]}) did not end: ${T.slice(-2).join(' / ').slice(0,300)}`}}
 return{g,T,why:g.ev(`__MS.M.has('${id}')`)?'':`${id} did not finish`}}
const POP=[['mq02',52],['mq04',60],['mq05',95],['mq08',255]];
// the three endings, from a town that has heard everything else: what each leaves behind, and that it is still there after a reload
async function endings(){BIG=1;for(const[n,k,bias]of[[1,'crowned',-.04],[2,'open',.04],[3,'stair',0]]){let g=await start();free(g,'done');grow(g,52);await frames(g,3);
 const env=J(g,'OORT.save.snapshot()'),all=J(g,'__MS.order').filter(x=>x!=='mq10');Object.assign(env.sections.mainstory.data,{done:all,best:260,flags:{'mq03.plain':1},candour:2,trust:9,clues:['01','02','03','04','05','06','07','08']});g=await resume(g,JSON.stringify(env));free(g,'done');
 ok(!J(g,'__MS.offers().map(c=>c.id)').length&&/four fifths/.test(JSON.stringify(J(g,'__MS.rows()'))),'the last chapter waits for the Tower');
 g.ev("(()=>{const L=__oort.lots.find(l=>l.kind==='great'&&!l.lodge);L.placed=Math.ceil(L.ps.length*.8)})()");await dawnNext(g);const r=await runStory(g,'mq10',n,true);g=r.g;const s=st(g);
 ok(!r.why&&s.m.flags['mq10.'+k]===1&&g.ev('__MS.G.charter()')===k,`${k}: the Great Reading is held`+(r.why?': '+r.why:''));if(r.why)continue;console.log('     | '+r.T[r.T.length-1]);
 const left=g=>g.ev(`window.__MSflow===${bias}&&!!__MS.G.top&&__MS.G.top.children.length>0`);ok(left(g),'  the river and the Tower are changed');
 g=await resume(g,g.ev('JSON.stringify(OORT.save.snapshot())'));ok(left(g)&&g.ev('__MS.G.charter()')===k&&!J(g,'__MS.offers()').length&&!g.errs.length,'  and stay so after a reload'+(g.errs[0]||''))}}
async function whole(which){BIG=1;let g=await start();free(g,'done');const built=J(g,'__MS.order');console.log((which<0?'last':'first')+' answers: '+built.join(' '));
 for(const id of built){for(const[k,n]of POP)if(id===k){grow(g,n);await frames(g,3)}
  if(id==='mq04')g.ev("__MS.QS.q12={s:3,done:1};__MS.QS.q03={s:2,done:1};__MS.QS.q07={s:3,done:1}");
  if(id==='mq10')g.ev("(()=>{const L=__oort.lots.find(l=>l.kind==='great'&&!l.lodge);L.placed=Math.ceil(L.ps.length*.8)})()");
  if(id!=='mq01')await dawnNext(g);const r=await runStory(g,id,which,true);g=r.g;ok(!r.why,`${id} ${g.ev(`__MS.M.title('${id}')`)}`+(r.why?': '+r.why:''));if(r.why)return;
  const last=r.T[r.T.length-1],page=st(g).j;ok(/complete\./.test(last)&&/Reward: ./.test(last)&&!/[{}]|undefined|\[object/.test(r.T.join(' ')+page.join(' ')),`  ends with its reward and a diary page, no holes in the text: ${page[page.length-1]||page.length}`)}
 console.log('  '+g.ev('JSON.stringify(__MS.M.save())'));console.log('  '+J(g,'__MS.rows()').map(r=>r.join(' | ')).join('\n  '));ok(!g.errs.length,'no errors'+(g.errs[0]?': '+g.errs[0]:''))}
(async()=>{
 if(part(5))await whole(0);if(part(6))await whole(-1);if(part(7))await endings();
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
  ok(s.m.done.join()==='mq01'&&!s.m.on&&!s.qa.includes('mq01')&&(s.m.flags['mq01.asked']||0)===(answer===1?1:0),'chapter done, the choice kept');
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
