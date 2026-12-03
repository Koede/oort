// Orbit burst for redevelopment (apartment block, church, temple, cathedral, notice post and card). OORT_HTML = built player game. Frames to ./shots-redev/*.png
// Run from oort-game/qa: OORT_HTML=... node redev-orbit.js
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const OUT=process.env.OUT||'shots-redev';fs.mkdirSync(OUT,{recursive:true});
const D0=+process.env.D0||40;let KS=['apartment','church','fane','cathedral'];
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.evaluate(clean=>{for(const e of document.body.querySelectorAll('body *')){if(e.tagName==='CANVAS')continue;const cs=getComputedStyle(e);if(clean&&(cs.position==='fixed'||cs.position==='absolute')&&!e.closest('canvas'))e.style.visibility='hidden'}},!n.startsWith('notice'));await p.waitForTimeout(700);await p.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n)};
 const look=(o,dist,ang,hh,ty)=>p.evaluate(([o,dist,ang,hh,ty])=>{const O=__oort;const a=o.rot+ang;const x=o.x+Math.sin(a)*dist,z=o.z+Math.cos(a)*dist;O.PL.x=x;O.PL.z=z;O.PL.y=Math.max(O.hAt(x,z),o.y-1)+(hh||0);O.PL.vy=0;const ex=o.x-x,ez=o.z-z,ey=o.y+(ty||4)-(O.PL.y+1.68);O.setYaw(Math.atan2(-ex,-ez),Math.atan2(ey,Math.hypot(ex,ez)))},[o,dist,ang,hh,ty]);
 const st=()=>p.evaluate(()=>__RD.S.plans.map(P=>({id:P.id,k:P.kind,st:P.st,nm:P.newName})));
 console.log('day',await adv(D0,11));
 for(let i=0;i<+(process.env.EXTRA||0);i++)console.log('extra house',JSON.stringify(await p.evaluate(()=>{const L=__oort.startLot(true,'hall');if(L)__RD.qaFill(L);return L&&L.name})));   // headless towns grow slowly (QA only)
 if(process.env.KINDS)KS=process.env.KINDS.split(',');
 const plan=async k=>{const P=await p.evaluate(k=>{const P=__RD.qaPlan(k);return P?{id:P.id,kind:P.kind,x:P.x,z:P.z,rot:P.rot,houses:P.houses,nm:P.newName}:null},k);console.log('plan',k,JSON.stringify(P),P?'':JSON.stringify(await p.evaluate(()=>__RD.why())));return P};
 const until=async(id,want)=>{for(let i=0;i<10;i++){const s=(await st()).find(q=>q.id===id);if(s&&s.st===want)return true;const d=await p.evaluate(()=>OORT.clock.day);await adv(d+1,11)}return false};
 const DIST={apartment:[20,30],church:[22,34],fane:[24,36],cathedral:[34,55]},TY={apartment:6,church:7,fane:7,cathedral:10};
 for(const k of KS){await adv((await p.evaluate(()=>OORT.clock.day))+1,11);const P=await plan(k);if(!P)continue;
  if(k==='apartment'&&P.houses[0]){const h=P.houses[0];const po={x:h.door.x,z:h.door.z,rot:P.rot,y:await p.evaluate(h=>__oort.hAt(h.x,h.z),h.door)};await look(po,5,0,0,1.6);await shot('notice-post');
   await p.evaluate(id=>__RD.openCard(id),P.id);await shot('notice-card');await p.evaluate(()=>__RD.closeCard())}
  await until(P.id,'building');
  const L=await p.evaluate(()=>{const L=__RD.lots().find(l=>l.rdp&&!l.done);return L?{x:L.x,z:L.z,y:L.y,rot:L.rot,n:L.name,ps:L.ps.length,hgt:L.hgt}:null});console.log('lot',JSON.stringify(L));if(!L)continue;
  if(k==='apartment'||k==='cathedral'){await p.evaluate(()=>__RD.qaLay(.45));await adv(await p.evaluate(()=>OORT.clock.day),12);await look(L,DIST[k][0],.7,0,TY[k]);await shot(k+'-mid')}
  await p.evaluate(()=>__RD.qaFinish());const d=await p.evaluate(()=>OORT.clock.day);await adv(d,12.5);
  for(let w=0;w<60;w++){if(await p.evaluate(n=>{const L=__RD.lots().find(l=>l.name===n);return !!(L&&L.mesh)},L.n))break;await p.waitForTimeout(500)}   // the bake is time-sliced over frames
  const [d1,d2]=DIST[k];let i=0;for(const [dd,a] of [[d1,0],[d1,1.3],[d1,2.6],[d1,-1.3],[d1,3.14],[d2,.6],[d2,-2.2]]){await look(L,dd,a,dd===d2?7:0,TY[k]);await shot(`${k}-${i++}-d${dd}-a${a}`)}
  if(k==='apartment'){await adv(await p.evaluate(()=>OORT.clock.day),19.4);await look(L,DIST[k][1],.6,7,TY[k]);await shot('apartment-dusk');const dd=await p.evaluate(()=>OORT.clock.day);await adv(dd+1,11)}
  if(k==='cathedral'){await adv(await p.evaluate(()=>OORT.clock.day),19.4);await look(L,d1,.4,0,TY[k]);await shot('cathedral-dusk')}}
 console.log('log',JSON.stringify(await p.evaluate(()=>__RD.S.log.slice(-12))));
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,8)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
