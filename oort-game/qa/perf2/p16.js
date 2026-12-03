const {boot}=require('./hk');
(async()=>{const {b,p}=await boot({width:640,height:400},'../game-i.html');
const cnt=()=>p.evaluate(()=>({t:__R.info.memory.textures,g:__R.info.memory.geometries,pf:__oort.PF2&&{...__oort.PF2},hi:__oort.agents.filter(a=>a.hi).length}));
await p.evaluate(()=>{for(let i=0;i<60;i++)__oort.EV('hmArrive')()});await p.waitForTimeout(2500);console.log('grown',JSON.stringify(await cnt()));
const n=await p.evaluate(()=>__oort.agents.length);
for(let k=0;k<n;k+=6){await p.evaluate(k=>{const a=__oort.agents[k];__oort.PL.x=a.x+2;__oort.PL.z=a.z+2;__oort.PL.y=__oort.hAt(a.x,a.z)},k);await p.waitForTimeout(700)}
console.log('toured',JSON.stringify(await cnt()));
await p.evaluate(()=>{__oort.PL.x=0;__oort.PL.z=-150;__oort.PL.y=__oort.hAt(0,-150)});
for(let i=0;i<5;i++){await p.waitForTimeout(10000);console.log('far',i,JSON.stringify(await cnt()),JSON.stringify(await p.evaluate(()=>{const a=__oort.agents.find(a=>a.hi);return a&&{away:a.hiAway,lz:a.lz}})))}
await b.close()})()
