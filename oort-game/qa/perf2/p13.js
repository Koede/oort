const {boot}=require('./hk');
(async()=>{const {b,p}=await boot({width:640,height:400},'../game-i.html');
const cnt=()=>p.evaluate(()=>({t:__R.info.memory.textures,g:__R.info.memory.geometries,pr:__R.info.programs.length,ag:__oort.agents.length,heap:+(performance.memory.usedJSHeapSize/1048576).toFixed(0),calls:__R.info.render.calls}));
console.log('start',JSON.stringify(await cnt()));
await p.evaluate(()=>{for(let i=0;i<60;i++)__oort.EV('hmArrive')();for(let i=0;i<12;i++)__oort.EV('inst0')(5+i%9,['hall','tower','dome'][i%3])});await p.waitForTimeout(2500);console.log('grown',JSON.stringify(await cnt()));
// visit each agent in turn
const n=await p.evaluate(()=>__oort.agents.length);
for(let k=0;k<n;k+=6){await p.evaluate(k=>{const a=__oort.agents[k];__oort.PL.x=a.x+2;__oort.PL.z=a.z+2;__oort.PL.y=__oort.hAt(a.x,a.z)},k);await p.waitForTimeout(700)}
console.log('toured',JSON.stringify(await cnt()));
await p.evaluate(()=>{__oort.PL.x=0;__oort.PL.z=-150;__oort.PL.y=__oort.hAt(0,-150)});await p.waitForTimeout(6000);console.log('far',JSON.stringify(await cnt()));await b.close()})()
