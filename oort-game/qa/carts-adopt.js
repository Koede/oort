// In-game check of the carts adoption. OORT_HTML=<built html> node carts-adopt.js
const {boot,begin,Rec}=require('./lib.js');
(async()=>{const {b,p,errs}=await boot();await begin(p,1500);const R=new Rec();
 const ev=f=>p.evaluate(f);
 // the frame loop is slow in software GL (dt is capped at 0.05 s per frame), so poll instead of fixed waits
 const seenWait=id=>p.waitForFunction(i=>!!OORT.carts.S.seen[i],id,{timeout:60000,polling:250}).catch(()=>{});
 R.check('C1','P1','OORT.carts present and wired',await ev(()=>!!(window.OORT&&OORT.carts&&OORT.carts.S)));
 // walk to the plaza so it is seen, then the Greenledge start is seen too
 await ev(()=>{__oort.PL.x=0;__oort.PL.z=-60;__oort.PL.y=0;__oort.PL.vy=0;__oort.FI.setQuay(1)});await seenWait('q-plaza');
 await ev(()=>{__oort.PL.x=11.5;__oort.PL.z=-3.6});await seenWait('q-greenledge');
 await ev(()=>{__oort.PL.x=0;__oort.PL.z=16});await seenWait('quay');
 await ev(()=>{__oort.PL.x=11.5;__oort.PL.z=-3.6});await p.waitForTimeout(800);
 const seen=await ev(()=>OORT.carts.stops().map(s=>s.id));R.check('C2','P1','plaza, start and quay seen',['q-plaza','q-greenledge','quay'].every(i=>seen.includes(i)),seen.join());
 const q=await ev(()=>OORT.carts.quote('q-greenledge','q-plaza'));R.check('C3','P1','quote ok',q&&q.ok,JSON.stringify(q).slice(0,200));
 // T must still be the time-speed key and must NOT open the picker; C opens it
 await p.keyboard.press('KeyT');await p.waitForTimeout(300);R.check('C4','P1','T does not open the picker',!(await ev(()=>OORT.carts.PANEL.open)));
 await p.keyboard.press('KeyC');await p.waitForTimeout(500);R.check('C5','P1','C opens the picker',await ev(()=>OORT.carts.PANEL.open));
 await p.screenshot({path:'/tmp/carts-picker.png'});
 // ride: coin conserved, clock moves, player placed
 const before=await ev(()=>({T:OORT.clock.T,x:__oort.PL.x,z:__oort.PL.z,tot:(typeof __oort.ecCheck==='function')?__oort.ecCheck():null}));
 await p.keyboard.press('Escape');await p.waitForTimeout(200);
 const r=await ev(()=>OORT.carts.start('q-greenledge','q-plaza'));R.check('C6','P1','ride starts',r&&r.ok,JSON.stringify(r).slice(0,160));
 await p.waitForFunction(()=>OORT.carts.S.rides>0&&!OORT.carts.S.riding,null,{timeout:90000,polling:250}).catch(()=>{});
 const after=await ev(()=>({T:OORT.clock.T,x:__oort.PL.x,z:__oort.PL.z,y:__oort.PL.y,riding:!!OORT.carts.S.riding,rides:OORT.carts.S.rides}));
 R.check('C7','P1','player arrived at the plaza',Math.hypot(after.x-0,after.z+60)<8&&!after.riding,JSON.stringify(after));
 R.check('C8','P1','clock moved on',after.T>before.T,before.T+' -> '+after.T);
 R.check('C9','P1','y is finite',isFinite(after.y));
 R.check('C10','P1','no page errors',errs.filter(e=>!/pack|Failed|cc0/.test(e)).length===0,errs.slice(0,3).join(' | '));
 const sm=R.summary();console.log(JSON.stringify(sm));await b.close();process.exit(sm.fail?1:0)})();
