// Save/load: one finished taller house and one with a storey in progress must come back the same height, with the same piece progress.
const {boot,begin}=require('./lib');
(async()=>{let {b,p,errs}=await boot();await begin(p,1500);
 const A=await p.evaluate(async()=>{const o=__oort;OORT.clock.paused=true;
  const done=__TALL.finishNow(1,3)[0];__TALL.flushBake();
  const L=o.lots.filter(l=>l.done&&l.kind==='hall'&&l.ex&&l.mesh&&!l.im&&l!==done).sort((a,b)=>Math.hypot(a.x,a.z+66)-Math.hypot(b.x,b.z+66))[0];let mid=null;
  if(L){const ok=__TALL.growLot(L,L.storeys+1,{free:true});if(ok){__TALL.layPart(L,.5);mid={k:__TALL.TALL.key(L),n:L.n,placed:L.placed,len:L.ps.length,nOld:L.tallNOld,f:L.tallF}}}
  const e=OORT.save.snapshot();await OORT.save.write('import',e);OORT.save.resumeNext('import');
  return {done:{k:__TALL.TALL.key(done),s:done.storeys,wt:done.wt},mid,pend:JSON.stringify(__TALL.TL.pend),sect:Object.keys(e.sections).includes('tall')}});
 console.log('A',JSON.stringify(A));
 await p.reload();await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,2500);await p.evaluate(()=>{OORT.clock.paused=true});
 const B=await p.evaluate(()=>{const o=__oort,T=__TALL;const out={};for(const L of o.lots){if(L.kind!=='hall')continue;out[T.TALL.key(L)]={s:L.storeys,wt:+(L.wt||0).toFixed(2),done:L.done,n:L.n,placed:L.placed,len:L.ps.length,up:!!L.tallUp,mesh:!!L.mesh}}return {lots:out,pend:JSON.stringify(T.TL.pend)}});
 console.log('B',JSON.stringify(B));
 const ok1=B.lots[A.done.k]&&B.lots[A.done.k].s===A.done.s&&Math.abs(B.lots[A.done.k].wt-A.done.wt)<.01&&B.lots[A.done.k].done;
 const m=A.mid&&B.lots[A.mid.k];const ok2=!A.mid||(m&&m.up&&!m.done&&m.n===A.mid.n&&m.len===A.mid.len);
 console.log(ok1?'PASS':'FAIL','finished taller house keeps its height after load');console.log(ok2?'PASS':'FAIL','in-progress storey keeps its progress after load');
 // and the in-progress one can finish
 const C=await p.evaluate(k=>{const T=__TALL;const L=__oort.lots.find(l=>T.TALL.key(l)===k);if(!L)return null;const er=T.finishLot(L);T.flushBake();return {er,done:L.done,s:L.storeys,mesh:!!L.mesh}},A.mid&&A.mid.k);console.log('finish after load',JSON.stringify(C));
 console.log('errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API|URL scheme/.test(e)).slice(0,5)));
 await b.close();process.exit(ok1&&ok2&&C&&C.done?0:1)})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
