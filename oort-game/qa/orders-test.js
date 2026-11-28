// Integration test for the orders adopt group: node qa/orders-test.js <built html>
const path=require('path');process.env.OORT_HTML=path.resolve(process.argv[2]||'kingdom-of-oort.html');
const {boot,begin}=require('./lib');let fail=0;process.on('unhandledRejection',e=>{console.log(e.message);process.exit(1)});const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const {b,p,errs}=await boot();await begin(p,1500);
 const r=await p.evaluate(async()=>{const O=window.__ORD,out={};out.has=!!O;
  const PL=__oort.PL;const find=()=>{for(let r=20;r<120;r+=4)for(let a=0;a<6.28;a+=.4){const x=Math.cos(a)*r,z=-60+Math.sin(a)*r;if(!O.why(Math.floor((z+230)/2)*170+Math.floor((x+170)/2)))return[x,z]}};
  const s=find();out.start=s;
  const key=(code,sh)=>dispatchEvent(new KeyboardEvent('keydown',{code,shiftKey:!!sh}));
  PL.x=s[0];PL.z=s[1];key('KeyU');out.m1=O.status();
  PL.x=s[0]+16;key('KeyU');out.m2=O.status();
  key('KeyU');out.walls=O.save().walls.length;
  const before=(window.ST||{}).ashlar;
  for(let i=0;i<40;i++)__oort.sim(.12);
  // force dawns with idle builders
  out.built0=O.save().walls.map(w=>w.next);
  key('KeyY');key('Escape');out.cancel=O.status();
  out.sec=OORT.save.snapshot().sections.orders?1:0;return out});
 console.log(JSON.stringify(r));
 ok(r.has,'ORD exposed');ok(/Start marked/.test(r.m1||''),'U marks start');ok(/press again/.test(r.m2||''),'second U previews');ok(r.walls===1,'third U orders a wall');
 ok(r.cancel==='','Escape cancels armed order');ok(r.sec===1,'orders save section present');
 const r2=await p.evaluate(()=>{for(let i=0;i<60000;i++)__oort.sim(.12);const O=window.__ORD,w=O.save().walls[0];return{next:w&&w.next,len:w&&w.cells.length,fx:window.__FX.W.stats()}});
 console.log(JSON.stringify(r2));ok(r2.next>0,'idle builders raise wall cells at dawn');ok(r2.fx.walls>0,'FXW draws built cells');
 const e1=errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e));ok(!e1.length,'no page errors'+(e1.length?': '+e1.slice(0,3).join('|'):''));
 await b.close();process.exit(fail?1:0)})();
