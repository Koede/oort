// End-to-end displacement arc for an apartment block (QA): notice, card, amends, clearing, anger, talk, rumours,
// refusals, building, move-in, forgiveness. OORT_HTML = player build. Frames to $OUT (default shots-arc).
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const OUT=process.env.OUT||'shots-arc';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const day=()=>p.evaluate(()=>OORT.clock.day);
 const shot=async n=>{await p.waitForTimeout(700);await p.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n)};
 const mood=()=>p.evaluate(()=>Object.entries(__RD.S.mem).map(([k,m])=>`${m.n}: anger ${m.a.toFixed(2)}${m.f?' forgiven':''}${m.mv?' moved-in':''}${m.rf?' refused':''}`).join(' | '));
 const say=async t=>console.log(`[day ${await day()}] ${t}`);
 await adv(+process.env.D0||40,11);
 // headless towns grow slowly: raise a few extra houses so a block has something to replace (QA only)
 await say('halls '+JSON.stringify(await p.evaluate(()=>__RD.lots().filter(l=>l.kind==='hall').map(l=>l.name+':'+(__RD.qaWhyNot(l)||'clearable')))));
 for(let i=0;i<+(process.env.EXTRA||4);i++){const L=await p.evaluate(()=>{const L=__oort.startLot(true,'hall');if(L)__RD.qaFill(L);return L&&{n:L.name,x:Math.round(L.x),z:Math.round(L.z)}});await say('extra house '+JSON.stringify(L))}
 await adv(await day()+1,11);
 const P=await p.evaluate(()=>{const P=__RD.qaPlan('apartment');return P?{id:P.id,nm:P.newName,houses:P.houses.map(h=>h.name),door:P.houses[0]&&P.houses[0].door,ppl:P.ppl}:null});
 if(!P){console.log('no apartment plan',await p.evaluate(()=>__RD.why()));await b.close();return}
 await say('plan '+JSON.stringify(P));await say('mood '+await mood());
 // stand at the notice post and read it
 await p.evaluate(d=>{const O=__oort;O.PL.x=d.x+2;O.PL.z=d.z+2;O.PL.y=O.hAt(O.PL.x,O.PL.z);O.setYaw(Math.atan2(2,2),0)},P.door);
 await p.evaluate(id=>__RD.openCard(id),P.id);await shot('arc-1-card');
 const purse0=await p.evaluate(()=>__oort.EC.player.v);
 await p.keyboard.press('1');await p.waitForTimeout(300);await shot('arc-2-after-amends');
 await say('purse '+purse0+' -> '+await p.evaluate(()=>__oort.EC.player.v)+' td; mood '+await mood());
 await p.evaluate(()=>__RD.closeCard());
 for(let i=0;i<6;i++){const st=await p.evaluate(id=>__RD.S.plans.find(q=>q.id===id).st,P.id);if(st==='building')break;await adv(await day()+1,11)}
 await say('after clearing: '+await mood());
 await say('homes now '+JSON.stringify(await p.evaluate(()=>Object.keys(__RD.S.mem).map(k=>{const a=__RD.agents().find(a=>(a.pn&&a.pn.id||a.name)===k);return a?(a.name+'@'+JSON.stringify(__RD.homeOf(a))):k}))));
 await say('rumours '+JSON.stringify(await p.evaluate(()=>__RD.RDI.rumourLines().slice(0,4))));
 await say('talk '+JSON.stringify(await p.evaluate(()=>Object.keys(__RD.S.mem).slice(0,3).map(k=>{for(let s=0;s<20;s++){const l=__RD.RDI.talk(k,s);if(l)return l}return null}))));
 await say('refusals '+JSON.stringify(await p.evaluate(()=>{const L=__RD.lots().find(l=>l.rdp&&!l.done);return Object.keys(__RD.S.mem).map(k=>__RD.RDI.refuse(k,L,5))})));
 await say('ledger '+JSON.stringify(await p.evaluate(()=>__RD.RDI.ledger())));
 // talk to the first displaced person face to face
 const met=await p.evaluate(()=>{const k=Object.keys(__RD.S.mem)[0];const a=__RD.agents().find(a=>(a.pn&&a.pn.id||a.name)===k);if(!a||!a.m)return null;const O=__oort,x=a.m.position.x,z=a.m.position.z;O.PL.x=x+1.6;O.PL.z=z+1.6;O.PL.y=O.hAt(O.PL.x,O.PL.z);O.setYaw(Math.atan2(1.6,1.6),-.1);try{O.talk(a)}catch(e){return 'talk failed '+e.message}return a.name});
 await say('met '+met);await shot('arc-3-talk');
 await p.keyboard.press('Escape');
 await p.evaluate(()=>__RD.qaFinish());await adv(await day()+1,11);
 await say('built: '+await mood());await say('beds '+await p.evaluate(()=>__RD.aptBeds()));
 for(const add of[10,20,32]){await adv((await day())+(add===10?10:add===20?10:12),11);await say('later: '+await mood())}
 console.log('log',JSON.stringify(await p.evaluate(()=>__RD.S.log.slice(-14))));
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,8)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
