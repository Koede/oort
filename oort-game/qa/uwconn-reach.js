// Hanging Streets Batch 4 (connectors): in-game checks on a test street (window.__UWC.demo) with a stair, a ladder, a spiral tower, a hoist and a tier ladder.
//   OORT_HTML=<built page with adopt/upperwalk.py, balcony.py and adopt/uwconn.py> node qa/uwconn-reach.js
const {boot,begin,Rec}=require('./lib');
(async()=>{const R=new Rec();const {b,p,errs}=await boot();await begin(p,1200);
 const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;
 // dormant: no decks, no cluster, no record
 const d0=await p.evaluate(()=>{const U=__UWC,r=U.dawnPlan();return{n:r.length,list:U.list.length,N:__uw.N}});
 R.check('UC1','P0','dormant with no decks: nothing planned, no nodes',d0.n===0&&d0.list===0&&d0.N===0,JSON.stringify(d0));
 const mk=await p.evaluate(()=>{const U=__UWC;U.demo();const o={};for(const k of['stair','tier','ladder','spiral','hoist']){const r=U.make(k);o[k]=r?r.id:null}U.sync();U.register();__uw.sync();return{o,st:__uw.UPW.stats(),reg:U.reg.size}});
 R.check('UC2','P0','all five connectors site, finish and register',Object.values(mk.o).every(Boolean)&&mk.reg===5&&mk.st.connectors===5&&mk.st.over===0,JSON.stringify(mk));
 // no deck cluster is left without a way down
 const cl=await p.evaluate(()=>{const U=__UWC,s=U.UWC.snapshot(__uw.UPW);return s.comps.map(c=>({L:c.L,reach:c.reach,cap:c.cap,n:c.nodes.length}))});
 R.check('UC3','P0','every cluster of the Overwalk has a way down',cl.length>=2&&cl.every(c=>c.reach),JSON.stringify(cl));
 // walkers: reach every upper node from the Floor by each class, using each connector kind at least once
 const reach=await p.evaluate(()=>{const U=__uw,S=U.UPW.st,res=[],kinds=new Set();const home=[__UWC.so[0],__UWC.so[1]-84];
  const sim=(a,max)=>{let n=0;while(a.path.length&&n<max){U.moveA(a,.1);n++}U.PATHW.tick(120);return n};
  for(let k=0;k<S.N;k++)for(const cls of[{},{job:'porter'},{job:'builder'}]){const X=S.X[k],Z=S.Z[k],Y=S.Y[k],L=S.L[k];
   const a=Object.assign({x:home[0],z:home[1],y:U.hAt(home[0],home[1]),path:[],sp:1.4,npcSeed:11+k,wid:900000+k},cls);a.path=U.route(a,X,Z,Y);
   for(const q of a.path)if(q.length>5&&q[5])kinds.add(q[5]);
   if(!a.path.length){res.push({k,cls:JSON.stringify(cls),np:1});continue}
   const n=sim(a,8000);res.push({k,L,cls:JSON.stringify(cls),ok:!a.path.length&&Math.hypot(a.x-X,a.z-Z)<.4&&Math.abs(a.y-Y)<.2,at:[+a.x.toFixed(1),+a.z.toFixed(1),+a.y.toFixed(1)],want:[+X.toFixed(1),+Z.toFixed(1),+Y.toFixed(1)]})}
  return{res,kinds:[...kinds],N:S.N}});
 const walkers=reach.res.filter(r=>r.cls==='{}'),bad=walkers.filter(r=>!r.ok);
 R.check('UC4','P0','a walker reaches every upper node by walking ('+reach.N+' nodes)',walkers.length===reach.N&&!bad.length,bad.slice(0,3).map(r=>JSON.stringify(r)).join(' | '));
 R.check('UC5','P1','routes use stairs, ladders and hoists (kinds '+reach.kinds+')',[1,2].every(k=>reach.kinds.includes(k)));
 const badB=reach.res.filter(r=>r.cls==='{"job":"builder"}'&&!r.ok);R.check('UC6','P0','builders reach every node too',!badB.length,badB.slice(0,2).map(r=>JSON.stringify(r)).join(' | '));
 // spiral: the helix is walked at the stair speed; a walker's height rises evenly with no jump over 0.3 m
 const sp=await p.evaluate(()=>{const U=__uw,Q=__UWC,r=Q.list.find(r=>r.kind==='spiral'),a={x:r.foot[0]-1.5,z:r.foot[1],y:U.hAt(r.foot[0],r.foot[1]),path:[],sp:1.4,npcSeed:3,wid:910000};
  const tk=U.UPW.nearest(r.top[0],r.top[1],r.top[2],1,3),S=U.UPW.st;a.path=U.route(a,S.X[tk],S.Z[tk],S.Y[tk]);let jump=0,py=a.y,n=0,kinds=new Set(a.path.filter(q=>q.length>5).map(q=>q[5]));
  while(a.path.length&&n++<8000){U.moveA(a,.1);jump=Math.max(jump,Math.abs(a.y-py));py=a.y}
  return{ok:!a.path.length&&Math.abs(a.y-S.Y[tk])<.2,jump:+jump.toFixed(2),kinds:[...kinds],steps:n}});
 R.check('UC7','P0','a walker climbs the spiral tower with no jump in height',sp.ok&&sp.jump<.3,JSON.stringify(sp));
 // porter never takes the ladders or hoist that are the only way (hoist 4 allowed .5, ladders 0): the ladder-only cluster is not reached by porters when the only link is a ladder
 const pt=await p.evaluate(()=>{const U=__uw,S=U.UPW.st,home=[__UWC.so[0],__UWC.so[1]-84],out=[];for(let k=0;k<S.N;k++){const a={x:home[0],z:home[1],y:U.hAt(home[0],home[1]),path:[],sp:1.4,npcSeed:5,job:'porter'},p=U.route(a,S.X[k],S.Z[k],S.Y[k]);out.push(p.filter(q=>q.length>5&&q[5]===2).length)}return out.reduce((a,b)=>a+b,0)});
 R.check('UC8','P0','porters never route over a ladder',pt===0,'ladder points '+pt);
 // the player: ground() under every stair and spiral point is the tread height (the player stands on it and climbs it by walking), and E climbs ladders
 const gr0=await p.evaluate(()=>{const U=__uw,Q=__UWC,out={};for(const r of Q.list.filter(r=>r.kind==='stair'||r.kind==='spiral')){let bad=0,n=0;for(const q of r.pts){const g=U.ground(q[0],q[1],q[2]+.4);n++;if(g==null||g<q[2]-.05||g>q[2]+.65)bad++}out[r.kind]={n,bad}}
  const lad=Q.list.find(r=>r.kind==='ladder'&&r.footLevel===0),PL=U.PL;PL.x=lad.foot[0];PL.z=lad.foot[1];PL.y=U.hAt(lad.foot[0],lad.foot[1]);PL.vy=0;const prompts=U.acts.filter(a=>/ladder/.test(a.lab||''));const up=prompts.find(a=>/Climb the ladder to/.test(a.lab)&&Math.hypot(a.x-lad.foot[0],a.z-lad.foot[1])<.3);let n=0;if(up)up.fn();while(U.climbing&&n++<400)U.player(.05);
  out.ladder={prompt:!!up,y:+PL.y.toFixed(2),top:lad.top[2]};return out});
 R.check('UC9','P0','the player can stand on every stair and spiral tread (ground within .65 m above the tread) and E climbs a ladder to the top',gr0.stair.bad===0&&gr0.spiral.bad===0&&gr0.ladder.prompt&&Math.abs(gr0.ladder.y-gr0.ladder.top)<.4,JSON.stringify(gr0));
 // hoist prompts and ride
 const hr=await p.evaluate(()=>{const U=__uw,Q=__UWC,h=Q.list.find(r=>r.kind==='hoist'),PL=U.PL;PL.x=h.foot[0];PL.z=h.foot[1];PL.y=U.hAt(h.foot[0],h.foot[1]);PL.vy=0;
  const acts=U.acts.filter(a=>/basket/.test(a.lab||'')),a0=acts.find(a=>/up/.test(a.lab));let ok=!!a0;if(a0)a0.fn();let n=0;while(U.climbing&&n++<400)U.player(.05);
  return{prompts:acts.length,rode:ok,y:+PL.y.toFixed(2),top:h.top[2],steps:n}});
 R.check('UC10','P0','the hoist offers a ride at both ends and the player arrives at the top',hr.prompts===2&&hr.rode&&Math.abs(hr.y-hr.top)<.4,JSON.stringify(hr));
 // build stages and money: a fresh stair site grows stage by stage, pays through pay() exactly its cost, never mints
 const bd=await p.evaluate(()=>{const U=__UWC;const o=__oort;const r=U.make('stair',{pick:3,state:0});const out={n0:U.UWC.pieces(r,{gY:()=>0}).length};
  let paidBefore=r.paid,guard=0;const e0=window.EC?EC.till.sawpit.v:0;for(let i=0;i<600&&!U.UWC.isDone(r);i++){U.UWC.work(U.list,.02,{pay:(q,a)=>U.payFor(q,a),T:0});if(i%40===0)U.draw(r,1)}
  return{n0:out.n0,done:U.UWC.isDone(r),paid:r.paid,n1:U.UWC.pieces(r,{gY:()=>0}).length,till:window.EC?EC.till.sawpit.v-e0:null,hold:r.hold}});
 R.check('UC11','P0','a stair builds stage by stage; paid exactly 120 dr from a payer through pay()',bd.done&&bd.paid===120&&bd.n1>bd.n0,JSON.stringify(bd));
 // dawn planning on a quiet town grows nothing; with enough people the plan picks a site
 const gr=await p.evaluate(()=>{const U=__UWC;U.list.length=0;for(const id of[...U.reg])__uw.UPW.remove('uwc:'+id);U.reg.clear();U.sync();__uw.sync();const small=U.UWC.plan(U.UWC.snapshot(__uw.UPW),U.ctxOf(),[],{pop:5,seed:'x'}).length;
  const big=U.dawnPlan({pop:40});return{small,big:big.length,kinds:big.map(r=>r.kind),canPay:big.length?U.canPay(big[0],20):null}});
 R.check('UC12','P0','dawn: nothing under 18 people; with a town, an unreached cluster gets one connector',gr.small===0&&gr.big>=1,JSON.stringify(gr));
 // save and load round trip keeps the records and re-registers the finished ones
 const sv=await p.evaluate(async()=>{const U=__UWC;U.finishNow();const n0=U.list.length,k0=U.UWC.save(U.list).list.map(r=>r.id).join(),reg0=U.reg.size;const snap=OORT.save.snapshot();const sec=snap.sections.uwconn;
  return{has:!!sec,n0,reg0,n:sec&&sec.data&&sec.data.list&&sec.data.list.length}});
 R.check('UC13','P0','the save has a uwconn section with every record',sv.has&&sv.n===sv.n0&&sv.reg0===sv.n0,JSON.stringify(sv));
 const real=errs.filter(e=>!IGN.test(e));R.check('UC14','P0','no page errors',!real.length,real.slice(0,3).join(' | '));
 const s=R.summary();console.log(JSON.stringify({total:s.total,pass:s.pass,fail:s.fail}));await b.close();process.exit(s.fail?1:0)})();
