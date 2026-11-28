// Real-build check for crafting.js. Usage: OORT_HTML=/path/to/built.html node modules/crafting.browser-test.js  (needs qa/lib.js and playwright)
const {boot,begin}=require('../qa/lib');
(async()=>{const {b,p,errs,warns}=await boot();await begin(p,2500);
 const r=await p.evaluate(()=>{const C=window.__CRAFT,o=__oort,out={};out.has=!!C;if(!C)return out;C.genNodes();out.nodes=C.nodes().length;out.acts=o.acts.filter(a=>/Gather|workbench|Market/i.test(typeof a.lab==='function'?a.lab():a.lab||'')).length;
  const E=o.EC;out.EC=!!E;const sum0=o.ecSum();
  // gather, craft, sell
  const nd=C.nodes().find(n=>n.kind==='trunk');C.ENV.month=6;out.gather=C.gather(nd.i);
  C.add('trunk',1);const st=C.start('CR-015',1,true);out.start=st.ok?'ok':st.why;
  C.S.jobs.forEach(j=>j.t1=0);const col=C.collect(C.S.jobs[0]&&C.S.jobs[0].id);out.collect=col&&col.ok;out.planks=C.count(C.S.inv,'TM-001');
  const sl=C.sell('TM-001',2);out.sell=sl.ok?sl.text:sl.why;
  out.conserved=Math.abs(o.ecSum()-(E.total+E.minted-E.sunk))<=2;
  const P=C.open('market');out.ui=!!P&&P.innerHTML.length>200;C.close();return out});
 console.log(JSON.stringify(r));
 // run some game days and make sure dawn hooks fire and coin stays conserved
 const d=await p.evaluate(()=>{const o=__oort,C=window.__CRAFT;for(let i=0;i<6000;i++)o.sim(.25);return{day:C.S.lastDay,board:C.S.board.length,mk:Object.keys(C.S.mk).length,cons:Math.abs(o.ecSum()-(o.EC.total+o.EC.minted-o.EC.sunk))<=2,save:JSON.stringify(C.save()).length}});
 console.log(JSON.stringify(d));console.log('errors',errs.filter(e=>!/ERR_FAILED|fonts\.g/.test(e)).slice(0,5),'warns',warns.slice(0,3));await b.close()})();
