// Save/load: a founded storey and the rolled-storey record come back after a reload (the section 'upfloors'), and the lot still enters on the founded floor.
const {boot,begin}=require('./lib');
(async()=>{let {b,p,errs}=await boot();await begin(p,1500);
 const A=await p.evaluate(async()=>{const o=__oort;OORT.clock.paused=true;let n=0;while(OORT.clock.day<20&&n<3e6){o.sim(.25);n++}
  __TALL.finishNow(1,3);__TALL.flushBake();const L=o.lots.filter(l=>l.done&&l.kind==='hall'&&l.storeys>=3)[0];delete L.biz;L.name='Orr House';const pl=__UP.force(L,2,'grocer',1);
  const e=OORT.save.snapshot();await OORT.save.write('import',e);OORT.save.resumeNext('import');
  return{key:__UP.UPF.keyOf(L),F:JSON.stringify(__UP.U.F),R:JSON.stringify(__UP.U.R),open:pl.open,sect:Object.keys(e.sections).includes('upfloors')}});
 console.log('A',JSON.stringify(A));
 await p.reload();await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,2500);await p.evaluate(()=>{OORT.clock.paused=true});
 const B=await p.evaluate(key=>{const L=__oort.lots.find(l=>__UP.UPF.keyOf(l)===key);const pl=L&&__UP.planOf(L);return{F:JSON.stringify(__UP.U.F),R:JSON.stringify(__UP.U.R),open:pl&&pl.open,low:pl&&pl.low,role:pl&&pl.floors[pl.low].role,kind:pl&&pl.floors[pl.low].kind}},A.key);
 console.log('B',JSON.stringify(B));
 const ok1=A.sect&&B.F===A.F&&B.R===A.R&&JSON.stringify(B.open)===JSON.stringify(A.open)&&B.role==='shop'&&B.kind==='grocer';
 console.log(ok1?'PASS':'FAIL','founded storey and rolled record survive a save and reload');
 console.log('errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API|URL scheme/.test(e)).slice(0,5)));
 await b.close();process.exit(ok1?0:1)})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
