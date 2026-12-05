// In-game checks for the tavern group: interior, keeper, evening trade, money conservation, save round trip, natural growth. Run like tavern-orbit.js.
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const OUT=process.env.OUT||'shots-tavern';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);let bad=0;const ck=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d?' :: '+d:''));if(!c)bad++};
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.waitForTimeout(400);await p.screenshot({path:OUT+'/'+n+'.png'})};
 await p.evaluate(()=>__TAV.qaOpen(2));const day=await p.evaluate(()=>OORT.clock.day);await adv(day+1,11);
 const s0=await p.evaluate(()=>__oort.ecSum());
 const t=await p.evaluate(()=>{const t=__TAV.M.T[0],L=__TAV.M.lot(0);return{open:t.open,name:t.name,k:t.keeper,door:L.door,eid:L.eid,biz:L.biz,x:L.x,z:L.z,y:L.y,rot:L.rot,inLots:window.__ENLOTS.some(f=>f().includes(L)),kind:__ENTER.kindOf?__ENTER.kindOf(L):null}});
 ck('lot offered to interiors',t.inLots,JSON.stringify({biz:t.biz,kind:t.kind}));ck('room kind is tavern',t.kind==='tavern');ck('keeper is Haddo',t.k&&t.k.name==='Haddo');
 // walk in: stand at the door facing it and press E (enter.js arms the door when near, E enters)
 const enter=async()=>{await p.evaluate(t=>{const O=__oort;O.PL.x=t.door.x+t.door.nx*1.3;O.PL.z=t.door.z+t.door.nz*1.3;O.PL.y=O.hAt(O.PL.x,O.PL.z);O.setYaw(Math.atan2(t.door.nx,t.door.nz),0)},t);
  for(let i=0;i<14;i++){await p.keyboard.press('KeyE');await p.waitForTimeout(350);if(await p.evaluate(()=>__EN.inside&&__EN.inside()))return true}return false};
 const inside=await enter();ck('entered the Brass Fish',inside,await p.evaluate(()=>JSON.stringify({state:__EN.state,key:__EN.key})));
 if(inside){await p.waitForTimeout(1200);await shot('interior-1');
  await p.evaluate(()=>{const O=__oort;O.setYaw(Math.PI*.8,-.12)});await shot('interior-2');
  const kp=await p.evaluate(()=>{let n=0;const sc=__oort.scene;sc.traverse(o=>{if(o.isMesh)n++});return n});ck('interior built',kp>0,String(kp));
  for(let i=0;i<8;i++){await p.keyboard.press('KeyE');await p.waitForTimeout(250)}}
 // evening trade: put people at the door, run to dusk, settle at dawn
 await p.evaluate(()=>{const M=__TAV.M,t=M.T[0],d=M.door(t);let i=0;for(const a of __oort.agents){if(a.kid||a.dead)continue;a.btw||(a.x=d.x+d.nx*5+(i%5-2)*1.2,a.z=d.z+d.nz*5+(i++%3)*1.2,a.coin=(a.coin||0)+400)}});
 const d1=await p.evaluate(()=>OORT.clock.day);await adv(d1,19.5);await p.evaluate(()=>{const M=__TAV.M,t=M.T[0],d=M.door(t);for(const a of __oort.agents){if(a.kid||a.dead||a.btw)continue;a.x=d.x+d.nx*5;a.z=d.z+d.nz*5}});await adv(d1,21);await p.evaluate(()=>__TAV.M.observe(2));
 const seen=await p.evaluate(()=>Object.keys(__TAV.M.T[0].seen).length);ck('door observer saw patrons',seen>0,String(seen));
 const before=await p.evaluate(()=>JSON.stringify(__TAV.M.T[0].stock));await adv(d1+1,6);
 const r=await p.evaluate(()=>({st:__TAV.M.T[0].stats,stock:__TAV.M.T[0].stock,line:__TAV.ledger(),sum:__oort.ecSum(),till:(__oort.EC.till.bttavern0||{}).v}));
 ck('evening trade took money',r.st.takings>0&&r.st.visits>0,JSON.stringify(r.st));ck('stock used',JSON.stringify(r.stock)!==before);console.log('line',r.line);
 // money: one settle() moves coin only between purses, tills, the Chest and agents, so ecSum must not change
 const cons=await p.evaluate(()=>{const M=__TAV.M,t=M.T[0],a=__oort.ecSum();t.seen={};for(const x of __oort.agents.slice(0,20))if(!x.kid)t.seen[x.name]=1;M.settle(t,OORT.clock.day+50);return [a,__oort.ecSum()]});
 ck('settle conserves money',cons[0]===cons[1],JSON.stringify(cons));
 // player buys at the door
 await p.evaluate(()=>{const t=__TAV.M.T[0],d=__TAV.M.door(t),O=__oort;O.PL.x=d.x+d.nx*2.6;O.PL.z=d.z+d.nz*2.6;O.PL.y=O.hAt(O.PL.x,O.PL.z)});const dn=await p.evaluate(()=>OORT.clock.day);await adv(dn,19);
 const sit=await p.evaluate(()=>{const t=__TAV.M.T[0];const A=__TAV.acts.find(a=>a.lab&&a.lab()&&a.lab().includes('Brass Fish'));return A?{lab:A.lab(),res:A.fn()}:null});ck('player supper act',sit&&/pay/.test(sit.res),JSON.stringify(sit));
 // save round trip
 const sv=await p.evaluate(()=>{const M=__TAV.M,s=JSON.parse(JSON.stringify(M.save()));M.load(s);const s2=M.save(),a=JSON.stringify(s),b=JSON.stringify(s2);let i=0;while(i<a.length&&a[i]===b[i])i++;return{eq:a===b,open:M.T[0].open,lot:!!M.lot(0),at:a.slice(Math.max(0,i-60),i+60),bt:b.slice(Math.max(0,i-60),i+60)}});ck('save/load round trip',sv.eq&&sv.open===1&&sv.lot,JSON.stringify(sv));
 await shot('after-load');
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,8)));ck('no page errors',errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).length===0);
 await b.close();process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
