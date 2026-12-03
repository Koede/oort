const {boot}=require('./hk');
(async()=>{const {b,p}=await boot({width:640,height:400},'../game-i.html');
const st=()=>p.evaluate(()=>({calls:__pfi.calls,tris:Math.round(__pfi.tris),people:__oort.agents.filter(a=>!a.lz&&a.g.parent).length,lbr:__oort.EV('LB').r,pg:__oort.PG&&{d:__oort.PG.d,p:+__oort.PG.p.toFixed(2)},pc:__oort.EV('pf2People')()}));
await p.waitForTimeout(3000);console.log('day1',JSON.stringify(await st()));
await p.evaluate(()=>{for(let i=0;i<80;i++)__oort.EV('hmArrive')();const o=__oort;o.PL.x=4;o.PL.z=-44;o.PL.y=o.hAt(4,-44);for(const a of o.agents){a.x=4+Math.random()*14-7;a.z=-52+Math.random()*10;a.x0=a.x}});
for(let i=0;i<4;i++){await p.waitForTimeout(5000);console.log('crowd',JSON.stringify(await st()))}
await b.close()})()
