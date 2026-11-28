const path=require('path');process.env.OORT_HTML=path.resolve(process.argv[2]);
const {boot,begin}=require('/mnt/project-files/oort-game/qa/lib');
(async()=>{const {b,p,errs}=await boot();await begin(p,1500);
const r=await p.evaluate(()=>{const H=window.__HOMES,o=[],HOMES_P=()=>H._ec.purse();if(!H)return['no HOMES'];
HOMES_P().v=100000;const t1=__HOMES._ec.sum();
o.push(['buy bed',H.buy('bed').ok]);o.push(['conserved buy',__HOMES._ec.sum()===t1]);
HOMES_P().v=0;o.push(['broke refused',H.buy('table').ok===false]);
HOMES_P().v=100000;const t2=__HOMES._ec.sum();
const c=H.commission('warehouse',{rank:4});o.push(['commission',c.ok,c.why||'']);o.push(['conserved commission',__HOMES._ec.sum()===t2]);
if(c.ok){const id=c.id||(c.order&&c.order.id);for(let i=0;i<3;i++)H.work(id,{});o.push(['balance',HOUSEADD.balance(id).ok]);o.push(['conserved work',__HOMES._ec.sum()===t2]);
HOMES_P().v=0;const w=H.commission('stable',{rank:4});o.push(['broke commission refused',w.ok===false])}
return o});
console.log(JSON.stringify(r),errs.filter(e=>!/ERR_FAILED|Fetch|URL scheme|fonts|net::/.test(e)));await b.close()})();
