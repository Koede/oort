const {boot}=require('./hk');
(async()=>{const {b,p}=await boot({width:640,height:400},process.argv[2]||'../kingdom-of-oort.html');
await p.evaluate(()=>{for(let i=0;i<20*1920;i++)__oort.sim(.25)});
await p.waitForTimeout(60000);
console.log(JSON.stringify(await p.evaluate(()=>{const q=__pf3;return {merged:q.merged,saved:q.saved,unm:q.unm,ms:Math.round(q.ms),groups:q.g.size,states:[...q.g.values()].reduce((a,r)=>(a[r.state]=(a[r.state]||0)+1,a),{})}})));
const V={spawn:null,plaza:[4,0,-44,0,0],home:[5.5,0,-12.5,-.8,-.12],hill:[0,null,-34,0,.12],crown:[6,null,-176,3.14,-.22],yard:[-42,null,-18,.25,-.05],fields:[86,null,-18,-.6,-.05]};
for(const k in V){const v=V[k];if(v)await p.evaluate(v=>{const o=__oort;o.PL.x=v[0];o.PL.y=v[1]===null?o.hAt(v[0],v[2]):v[1];o.PL.z=v[2];o.PL.vy=0;o.setYaw(v[3],v[4])},v);await p.waitForTimeout(2500);
 console.log(k.padEnd(8),JSON.stringify(await p.evaluate(()=>({calls:__pfi.calls,unm:__pf3.unm,merged:__pf3.merged}))))}
await b.close()})()
