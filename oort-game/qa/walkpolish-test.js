// walkpolish: travel stops land clear, on the ground, near their target, and the crown stop is on the shelf rim looking down
const {boot,begin,Rec}=require('./lib');(async()=>{const {b,p,errs}=await boot();await begin(p,800);const R=new Rec();
const res=await p.evaluate(()=>{const o=__oort,T=[[11.5,-3.6],[8,-52],[-9,-8],[-19.6,-9.5],[4,-146],[-44,-23],[104,-52]];return T.map((t,i)=>{o.tp(i);return{i,x:o.PL.x,y:o.PL.y,z:o.PL.z,d:Math.hypot(o.PL.x-t[0],o.PL.z-t[1]),h:o.hAt(o.PL.x,o.PL.z)}})});
for(const r of res){R.check('TP'+r.i,'P1','stop '+r.i+' lands within 12 m of its target',r.d<12&&isFinite(r.y),`d=${r.d.toFixed(1)} y=${r.y.toFixed(1)}`)}
R.check('TP4y','P1','crown stop is high on the shelf rim',res[4].y>30&&res[4].z>-165&&res[4].z<-138,`y=${res[4].y.toFixed(1)} z=${res[4].z.toFixed(1)}`);
R.check('ERR','P1','no page errors from travel',errs.filter(e=>!/pack\/index|ERR_FAILED/.test(e)).length===0,errs.slice(0,2).join('|'));
console.log(JSON.stringify(R.summary()));await b.close();process.exit(R.summary().fail?1:0)})()
