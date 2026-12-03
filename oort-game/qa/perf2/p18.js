// real draw calls per view with the new info accounting
const {boot,begin}=require('./lib');
const V={spawn:null,plaza:[4,0,-44,0,0],home:[5.5,0,-12.5,-.8,-.12],hill:[0,null,-34,0,.12],crown:[6,null,-176,3.14,-.22],yard:[-42,null,-18,.25,-.05],fields:[86,null,-18,-.6,-.05]};
(async()=>{const {b,p}=await boot({viewport:{width:640,height:400}});await begin(p,1500);
await p.evaluate(()=>{for(let i=0;i<20*1920;i++)__oort.sim(.25)});
for(const k in V){const v=V[k];if(v)await p.evaluate(v=>{const o=__oort;o.PL.x=v[0];o.PL.y=v[1]===null?o.hAt(v[0],v[2]):v[1];o.PL.z=v[2];o.PL.vy=0;o.setYaw(v[3],v[4])},v);await p.waitForTimeout(1500);
 console.log(k.padEnd(8),JSON.stringify(await p.evaluate(()=>({calls:__pfi.calls,tris:Math.round(__pfi.tris),rinfo:__R.info.render.calls,lb:window.__oort.LB&&__oort.LB.r}))))}
await b.close()})()
