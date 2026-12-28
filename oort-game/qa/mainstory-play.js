// Plays the main story in the built game with no browser (see nodesim.js), as a player would. Parts 1 to 4 are chapter 1: asked by Selvari, sent
// off at the wrong hour, woken at first light, both answers, a skipped tour, a save in the middle, the old saves. Parts 5 and 6 play every story
// that is built, in order, in a town grown to size: 5 takes the first answer everywhere, 6 the last, with a save and reload in the middle of each. Part 7 plays the three endings, part 8 a chapter 2 begun before the crown room was built, part 9 the stair below the third landing.
//   node qa/mainstory-play.js path/to/kingdom-of-oort.html [-v] [--part=1]
const fs=require('fs'),path=require('path');const {bootNode,Ev}=require('./nodesim');
const HTML=path.resolve(process.argv[2]||path.join(__dirname,'../kingdom-of-oort.html')),V=process.argv.includes('-v');let fail=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
async function start(o){const g=bootNode(HTML,Object.assign({seed:20261126},o));g.ev('__oort.start()');await frames(g,20);
 const r=g.ev('OORT.save.resuming&&OORT.save.resuming.meta');for(let i=0;r&&i<500&&g.ev('OORT.clock.paused||OORT.clock.day<'+r.day);i++){await new Promise(f=>setTimeout(f,20));g.frame()}await frames(g,5);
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
const PART=/--part=(\d)/.exec(process.argv.join(' ')),part=n=>!PART||+PART[1]===n;   // --part=1 to 9 runs one part, so they can run side by side
// ---------- every story, driven by its own steps ----------
const J=(g,e)=>JSON.parse(g.ev(`JSON.stringify(${e})`));
const go=(g,x,z,y)=>{g.ev(`(()=>{const P=__oort.PL;P.x=${x};P.z=${z};P.y=${y==null?`__oort.hAt(${x},${z})`:y};P.vy=0;if(__e.mode!=='wait'){__e.x=P.x+1.5;__e.z=P.z+1;__e.y=P.y;__e.path=[]}})()`);quiet(g)};
const grow=(g,n)=>g.ev(`(()=>{let i=0;while(__oort.agents.length<${n}&&i++<900)__oort.hmArrive()})()`);
const settle=async g=>{await new Promise(f=>setTimeout(f,60));await frames(g,2)};
async function dawnNext(g){until(g,.9);until(g,.21);await frames(g,2)}
// talk a scene through to its end; which = 0 the first answer, -1 the last, else that number (nobody asks the Queen to wait). Returns everything that was said
async function hear(g,which){const T=[said(g)];for(let i=0;i<40&&g.ev('!!__oort.exO');i++){const o=J(g,'__oort.exO.o.map(x=>x[0])'),n=o.length;T.push(await pick(g,/^Wait/.test(o[n-1])?1:which<0?n:Math.min(n,which||1)))}return T}
// the crown room: the Queen sends you up from outside, the door says she is in, you walk through it, stand before the chair and speak
const FLOOR="(()=>{const L=__oort.lots.find(l=>l.kind==='great'&&!l.lodge);L.placed=Math.max(L.placed,Math.ceil(L.ps.length*.15));__MS.court()})()";
const walk=async(g,x,z,f)=>{for(let i=0;i<80&&!g.ev(f);i++){g.ev(`(()=>{const P=__oort.PL,dx=${x}-P.x,dz=${z}-P.z,d=Math.hypot(dx,dz)||1;P.x+=dx/d*Math.min(d,.12);P.z+=dz/d*Math.min(d,.12);P.y=__EN.state==='out'?__oort.hAt(P.x,P.z):P.y})()`);await frames(g,1,40)}};
async function court(g,which){const q=J(g,'(a=>[a.x,a.z,a.y])(__MS.who("queen"))');go(g,q[0]+1,q[1]+1,q[2]);g.ev('__oort.talk(__MS.who("queen"))');if(!/Come up to the Tower/.test(said(g)))return 'the Queen out in the town does not send you up: '+said(g);quiet(g);
 const D=J(g,'(()=>{const L=__oort.lots.find(l=>l.kind==="great"&&!l.lodge),d=__ENTER.doorOf(L);return[d.x,d.z,d.nx,d.nz,__MS.PLACE.crown()]})()');go(g,D[4][0]+D[2]*2,D[4][1]+D[3]*2);await frames(g,3);
 if(!/inside/.test(g.ev('__MS.press()')||''))return 'the door says nothing';quiet(g);if(![0,1,2,3,4].every(k=>g.ev(`__MS.stands(${D[4][0]+D[2]*k},${D[4][1]+D[3]*k})`)))return 'nobody can walk up to the Tower door';
 await walk(g,D[0]-D[2]*2,D[1]-D[3]*2,'__EN.state==="in"');if(!g.ev('__EN.state==="in"&&__MS.inCourt()'))return 'the door does not open: '+g.ev('__EN.state');
 const R=J(g,'({t:__EN.lay.items.filter(i=>i.key==="throne").length,k:__EN.sh.keeper,P:__MS.PLACE.crown(),sp:__EN.sh.spawn})');if(R.t!==1||!R.k)return 'no chair, or nobody by it '+JSON.stringify(R);
 if(!g.ev(`__EN.walkable(${R.P[0]},${R.P[1]})&&__EN.walkable(${R.sp.x},${R.sp.z})`))return 'no room to stand before the chair';
 await walk(g,R.P[0],R.P[1],`Math.hypot(__oort.PL.x-(${R.P[0]}),__oort.PL.z-(${R.P[1]}))<.3`);await frames(g,2);if(!g.ev(`Math.hypot(__oort.PL.x-(${R.P[0]}),__oort.PL.z-(${R.P[1]}))<.6&&__oort.PL.y<-100`))return 'you cannot walk up to the chair '+g.ev('JSON.stringify([__oort.PL.x,__oort.PL.z,__oort.PL.y])');
 g.ev('__MS.press()');return g.ev('!!__oort.exO')?'':'the Queen does not speak'}
async function leave(g){const e=J(g,'__EN.sh.exit');await walk(g,(e.x0+e.x1)/2,e.z1+1,'__EN.state==="out"');await frames(g,25);return g.ev('__EN.state==="out"&&__oort.PL.y>-2')?'':'you cannot leave the crown room '+g.ev('__EN.state')}
// the stair below the third landing, walked with the game's own legs: each turn of the passage in order, down and up again. Returns what went wrong
async function stair(g,shut){const R=J(g,'__MS.G.RUN'),to=async(p,t)=>{for(let i=0;i<(t||260);i++){const d=J(g,`(()=>{const P=__oort.PL,dx=${p[0]}-P.x,dz=${p[1]}-P.z,d=Math.hypot(dx,dz);if(d>.25){__oort.setYaw(Math.atan2(-dx,-dz),0);__oort.keys.KeyW=true;__oort.player(.04)}__oort.keys.KeyW=false;return[d,P.x,P.z,P.y]})()`);if(d[0]<=.3)return Math.abs(d[3]-p[2])<.6?'':`at ${p} the floor is ${d[3].toFixed(1)}`;if(d[3]<p[2]-4&&d[3]<-45)return 'you fall out of the world by '+p}
  return `you stop short of ${p}: `+g.ev('JSON.stringify([__oort.PL.x,__oort.PL.z,__oort.PL.y])')};
 go(g,R[0][0]+1.6,R[0][1],R[0][2]);if(shut)return await to(R[1],60);const mid=[R[3][0]+1.25,R[3][1],R[3][2]],turn=[R[5][0],R[7][1],R[7][2]];
 const path=[R[1],mid,turn,R[8],[R[9][0]-3,R[9][1],R[9][2]],J(g,'__MS.PLACE.footing()')];for(const p of path){const w=await to(p);if(w)return 'down: '+w}
 for(const p of [...path].reverse().concat([[R[0][0]+2,R[0][1],R[0][2]]])){const w=await to(p);if(w)return 'up: '+w}return ''}
async function runStory(g,id,which,reload){beside(g,12,-10);quiet(g);const o=J(g,'__MS.offers().map(c=>c.id)');if(!o.includes(id))return{g,why:`${id} is not offered (${o}; ${g.ev('JSON.stringify(__MS.rows().slice(-3))')})`};
 g.ev(`__MS.offer(__MS.offers().find(c=>c.id==='${id}'))`);await frames(g,1);const T=[said(g)];T.push(await pick(g,1));quiet(g);let n=0,re=0;
 for(;n<14&&g.ev('__MS.M.on')===id;n++){const c=J(g,'(()=>{const c=__MS.now(),p=c.p,a=p.k==="talk"&&__MS.who(Array.isArray(p.who)?__MS.pick(p.who):p.who);return{s:__MS.QS[c.id].s,k:__MS.kind(p),room:p.room,at:p.room||p.at,when:p.when,wait:__MS.M.waiting,P:__MS.kind(p)==="act"&&__MS.at(p),a:a&&[a.x,a.z,a.y,a.name]}})()');
  if(reload&&!re&&(c.s>0||c.k==='talk')){re=1;g=await resume(g,g.ev('JSON.stringify(OORT.save.snapshot())'));free(g,'done');const s=g.ev('__MS.QS["'+id+'"].s');if(g.ev('__MS.M.on')!==id||s!==c.s)return{g,why:`${id} lost its place on reload (step ${s}, was ${c.s})`};continue}
  if(c.room&&c.k==='act'){const w=await court(g,which);if(w)return{g,why:w}}
  else if(c.k==='act'){go(g,c.P[0],c.P[1],c.P[2]);
   if(c.wait){g.ev('window.__t=__MS.press()');T.push(g.ev('__t'));if(!g.ev('__t'))return{g,why:id+' says nothing while it waits for tomorrow'};await dawnNext(g);go(g,c.P[0],c.P[1],c.P[2])}
   if(c.when){until(g,.45);T.push(g.ev('__MS.press()')||'');if(g.ev('!!__oort.exO')||!T[T.length-1])return{g,why:`${id} step ${c.s} does not mind the hour`};until(g,{dawn:.21,evening:.7,night:.85}[c.when]);go(g,c.P[0],c.P[1],c.P[2])}
   if(!g.ev(`__MS.stands(${c.P.join()})`))return{g,why:`nobody can stand at ${c.at}`};
   if(n&1&&!g.ev('!!__MS.now().p.alone'))g.ev('__oort.talk(__e)');   // half the time by speaking to Selvari, who stands there too
   else T.push(g.ev('__MS.press()')||'');for(let i=0;i<300&&!g.ev('!!__oort.exO')&&g.ev('__MS.S.await');i++)await frames(g,1)}
  else{go(g,c.a[0]+1,c.a[1]+1,c.a[2]);g.ev(`__oort.talk(__MS.who(${JSON.stringify('')}||(p=>Array.isArray(p)?__MS.pick(p):p)(__MS.now().p.who)))`)}
  if(id==='mq08'&&c.at==='landing'){const w=await stair(g,1);if(!w)return{g,why:'the stair is open before the lamp is lit'};go(g,c.P[0],c.P[1],c.P[2]);g.ev('__MS.press()')}
  await frames(g,1);T.push(...await hear(g,which));quiet(g);if(id==='mq08'&&c.at==='landing'){const w=await stair(g);if(w)return{g,why:w};T.push('the stair is walked')}if(c.room&&c.k==='act'){const w=await leave(g);if(w)return{g,why:w}}if(g.errs.length)return{g,why:g.errs[0]};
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
 g=await resume(g,g.ev('JSON.stringify(OORT.save.snapshot())'));ok(left(g)&&g.ev('__MS.G.charter()')===k&&!J(g,'__MS.offers()').length&&!g.errs.length,'  and stay so after a reload'+(g.errs[0]||''));
 const due=()=>g.ev('__MS.G.due()');if(k!=='stair'){ok(due()===0,'  and it costs the town nothing');continue}
 const bill=g.ev('__MS.G.price()'),B=g.ev('(()=>{const n=Math.round(__MS.G.price()/1000);return n+" ring"})()'),talk=r.T.join(' ');ok(bill>0&&talk.split(B).length>3,`  the price is said before the choice and in it: ${B}s`);
 g.ev("__oort.EC.tower.v=20;__oort.EC.chest.v=300;__MS.M.word('due',String(__MS.G.price()));__MS.G.pay()");ok(due()===bill&&g.ev('__oort.EC.tower.v===20&&__oort.EC.chest.v===300'),'  a town with nothing to spare pays nothing yet');
 g.ev('__oort.EC.tower.v=20000');const sum='__oort.ecSum()-(__oort.EC.total+__oort.EC.minted-__oort.EC.sunk)',c0=g.ev(sum),d0=due();g.ev('__MS.G.pay()');const d1=due();ok(d1<d0&&d1>0&&g.ev('__oort.EC.tower.v')>4000&&Math.abs(g.ev(sum)-c0)<2,`  it pays what lies idle and keeps a week of the Tower's crew (${d0-d1} of ${d0})`);
 ok(/still to pay/.test(JSON.stringify(J(g,'__MS.rows()'))),'  the ledger says what is owed');g=await resume(g,g.ev('JSON.stringify(OORT.save.snapshot())'));ok(due()===d1,'  and a reload keeps the debt');g.ev('__oort.EC.tower.v=900000;__MS.G.pay()');ok(due()===0&&!/still to pay/.test(JSON.stringify(J(g,'__MS.rows()'))),'  until it is paid');
 const old=J(g,'OORT.save.snapshot()'),D=old.sections.mainstory.data;delete D.flags['mq10.bill'];delete D.words.price;delete D.words.due;g=await resume(g,JSON.stringify(old));const t0=g.ev('__oort.EC.tower.v');await dawnNext(g);ok(due()===0&&g.ev('__MS.G.charter()')==='stair'&&!/still to pay/.test(JSON.stringify(J(g,'__MS.rows()'))),'  a town that chose it before there was a price is never charged')}}
async function whole(which){BIG=1;let g=await start();free(g,'done');const built=J(g,'__MS.order');console.log((which<0?'last':'first')+' answers: '+built.join(' '));
 for(const id of built){for(const[k,n]of POP)if(id===k){grow(g,n);await frames(g,3)}
  if(id==='mq02'){await dawnNext(g);ok(!J(g,'__MS.offers().map(c=>c.id)').includes('mq02')&&/ground floor/.test(JSON.stringify(J(g,'__MS.rows()'))),'chapter 2 waits for the crown room: '+J(g,'__MS.rows()').filter(r=>/next/.test(r[0])).join(' | '));g.ev(FLOOR);ok(g.ev('__MS.walled()')===1,'the ground floor is walled')}
  if(id==='mq04')g.ev("__MS.QS.q12={s:3,done:1};__MS.QS.q03={s:2,done:1};__MS.QS.q07={s:3,done:1}");
  if(id==='mq10')g.ev("(()=>{const L=__oort.lots.find(l=>l.kind==='great'&&!l.lodge);L.placed=Math.ceil(L.ps.length*.8)})()");
  if(id!=='mq01')await dawnNext(g);const r=await runStory(g,id,which,true);g=r.g;ok(!r.why,`${id} ${g.ev(`__MS.M.title('${id}')`)}`+(r.why?': '+r.why:''));if(r.why)return;
  const last=r.T[r.T.length-1],page=st(g).j;ok(/complete\./.test(last)&&/Reward: ./.test(last)&&!/[{}]|undefined|\[object/.test(r.T.join(' ')+page.join(' ')),`  ends with its reward and a diary page, no holes in the text: ${page[page.length-1]||page.length}`)}
 console.log('  '+g.ev('JSON.stringify(__MS.M.save())'));console.log('  '+J(g,'__MS.rows()').map(r=>r.join(' | ')).join('\n  '));ok(!g.errs.length,'no errors'+(g.errs[0]?': '+g.errs[0]:''))}
// a save from before the crown room, in the middle of chapter 2: the Queen is spoken to where she stands, and once the room is up the last step moves into it
async function before(){BIG=1;let g=await start();free(g,'done');grow(g,52);await frames(g,3);const env=J(g,'OORT.save.snapshot()');Object.assign(env.sections.mainstory.data,{done:['mq01'],on:'mq02',best:60});g=await resume(g,JSON.stringify(env));free(g,'done');
 ok(g.ev('__MS.M.on')==='mq02'&&g.ev('__MS.kind(__MS.now().p)')==='talk','chapter 2 under way, no room yet');const talkQ=async()=>{const q=J(g,'(a=>[a.x,a.z,a.y])(__MS.who("queen"))');go(g,q[0]+1,q[1]+1,q[2]);g.ev('__oort.talk(__MS.who("queen"))');await frames(g,1);const T=await hear(g,0);quiet(g);return T.join(' ')};
 const T=await talkQ();ok(!/mortar/.test(T)&&/Read the water yourself/.test(T)&&g.ev('__MS.QS.mq02.s')===1,'she is heard where she stands');
 ok(g.ev(`(()=>{const L=__oort.lots.find(l=>l.kind==='great'&&!l.lodge),p=L.placed,k=Math.ceil(L.ps.length*.15),i=L.ps.findIndex(q=>q.ph===2&&!q.sc&&q.y-L.y<3.9&&q.y-L.y>2),j=k+50,sw=()=>{const t=L.ps[i];L.ps[i]=L.ps[j];L.ps[j]=t};sw();L.placed=k;__MS.court();const shut=!L.openFloor&&__MS.walled()<1&&__MS.walled()>.99;sw();L.placed=p;return shut})()`),'one gap in the ground floor keeps the room shut, however much is built above it');
 g.ev(FLOOR);const P=J(g,'__MS.PLACE.murmur()');go(g,P[0],P[1],P[2]);g.ev('__MS.press()');await frames(g,1);await hear(g,0);quiet(g);ok(g.ev('__MS.QS.mq02.s')===2&&g.ev('__MS.kind(__MS.now().p)')==='act','the last step waits in the crown room');
 const w=await court(g,0);ok(!w,'and is played there'+(w?': '+w:''));g.ev('window.__in=JSON.stringify(OORT.save.snapshot())');const E=(await hear(g,0)).join(' ');ok(/Reward/.test(E)&&g.ev('__MS.M.has("mq02")'),'the chapter ends');const l=await leave(g);ok(!l&&!g.errs.length,'and you walk out again'+l+(g.errs[0]||''));
 g=await resume(g,g.ev('__in'));if(V)console.log(g.ev('JSON.stringify([__oort.PL.x,__oort.PL.y,__oort.PL.z,__MS.M.on,__MS.QS.mq02,__MS.walled(),(L=>[L.openFloor,L.placed,L.ps.length,L.floorAt,L.done,!!L.interiorLayout])(__oort.lots.find(l=>l.kind==="great"&&!l.lodge))])'),g.errs[0]);ok(g.ev('__oort.PL.y')>-2&&g.ev('__MS.M.on')==='mq02'&&g.ev('__MS.kind(__MS.now().p)')==='act'&&!g.errs.length,'a save made inside wakes you on the doorstep, room and step kept');
 g.ev("(()=>{const L=__oort.lots.find(l=>l.kind==='great'&&!l.lodge);L.placed=L.ps.length;L.done=true})()");const f=await court(g,0);ok(!f,'the room is the same in a finished Tower'+(f?': '+f:''))}
// chapter 8 begun or finished before there was a stair, a save made halfway down it, and nothing of it to be felt in the town above
async function below(){BIG=1;let g=await start();free(g,'done');grow(g,52);await frames(g,3);const env=J(g,'OORT.save.snapshot()'),base=['mq01','mq02','mq03','mq04','mq05','mq06','mq07'],set=(d,o)=>{const e=JSON.parse(JSON.stringify(env));Object.assign(e.sections.mainstory.data,{best:260,clues:['01','02','03','04','05']},d);Object.assign(e.sections.world.data.PL.v||e.sections.world.data.PL,o||{});return JSON.stringify(e)};
 ok(g.ev('__MS.G.RUN.every(p=>__MS.ground(p[0],p[1],p[2]+.5)==null||p[0]>-29.5||p[0]<-80.5)')&&!!(await stair(g,1)),'the rope is up: no stair yet');
 {go(g,-83,-42,-40);await frames(g,2);const end=g.ev(`(()=>{const P=__oort.PL;for(let i=0;i<120;i++){__oort.setYaw(Math.PI*1.5,0);__oort.keys.KeyW=true;__oort.keys.Space=i%9===0;__oort.player(.04)}__oort.keys.KeyW=__oort.keys.Space=false;return P.x<-80.4&&P.y>-40.1&&!!__MS.G.seal.visible&&!!__MS.G.shut.visible})()`);ok(end,'and from the Deep Roar the wall is whole, and cannot be jumped through')}
 ok(g.ev('(()=>{for(let x=-80;x<=-30;x+=2)for(let z=-46;z<=-14;z+=2){const h=__oort.hAt(x,z);if(__MS.ground(x,z,h+.5)!==h)return false}return true})()'),'the ground of the town above is as it was');
 for(const[n,d,o]of[['chapter 8 half done',{done:base,on:'mq08',flags:{'mq08.open':1}},{}],['chapter 8 over',{done:base.concat('mq08'),flags:{'mq08.open':1,'mq08.court':1}},{}],['left standing in the Deep Roar',{done:base.concat('mq08'),flags:{'mq08.open':1}},{x:-88,y:-40,z:-9}],['saved halfway down the stair',{done:base.concat('mq08'),flags:{'mq08.open':1}},{x:-51.5,y:-29.6,z:-29.7}]]){
  g=await resume(g,set(d,o));free(g,'done');await frames(g,10);const P=J(g,'[__oort.PL.x,__oort.PL.z,__oort.PL.y]');const at=!o.y||Math.hypot(P[0]-o.x,P[1]-o.z)<.5&&Math.abs(P[2]-o.y)<.6;const w=await stair(g);ok(at&&!w&&!g.errs.length,`${n}: the stair can be walked down and up`+(w?': '+w:at?'':': you wake at '+P)+(g.errs[0]||''))}}
(async()=>{
 if(part(9))await below();
 if(part(8))await before();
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
