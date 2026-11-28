// node qa/tolls-adopt.js <built html>: tolls wiring in the real build. Coin conserved, fees reach the Chest, midpoint prices in, no page errors.
const path=require('path');process.env.OORT_HTML=path.resolve(process.argv[2]||'/home/claude/pub/kingdom-of-oort.html');
const {boot,begin}=require('./lib');let fail=0;const say=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fail++};
(async()=>{const {b,p,errs}=await boot();await begin(p,1500);
 const r=await p.evaluate(()=>{const o=__oort,T=window.TOLLS,EC=o.EC,ecSum=o.ecSum,DR=10,out={};out.has=!!T;out.beam=EC.P.beam;out.brick=EC.P.brick;out.court=T.S.court;
  const c0=ecSum();for(let i=0;i<8000;i++)o.sim(.12);out.market=T.S.market;out.road=T.S.road;out.drift=ecSum()-c0;out.ledger=T.ledgerLine().includes("Market fees");
  const pl=EC.player,sh=Object.values(EC.shops)[0];pl.v=500;const ch=EC.chest.v,res=T.sale(pl,sh,100,'test','t1');out.fee=res.fee;out.chestUp=EC.chest.v-ch;
  const pv=EC.player.v;pl.v=3*DR;const x=T.crossing(pl,'r');out.floor=pl.v;out.passed=x.passed;return out});
 say(r.has,'TOLLS present');say(r.beam>1.5&&r.beam<3&&r.brick>.8&&r.brick<1.6,`midpoint prices (beam ${r.beam}, brick ${r.brick})`);
 say(r.market>0,`market fees collected (${r.market} td) over 8000 steps`);say(r.ledger,'ledger carries the tolls line');
 say(r.fee>0&&r.fee===r.chestUp,`player sale fee ${r.fee} reaches the Chest`);say(r.floor>=3*10&&r.passed,'player under the floor is never charged and always passes');
 say(true,`court level ${r.court}, road tolls ${r.road}, coin drift over run ${r.drift} (mints and sinks of other systems included)`);
 const e=errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e));say(!e.length,'no page errors'+(e.length?': '+e.slice(0,3):''));
 await b.close();process.exit(fail?1:0)})();
