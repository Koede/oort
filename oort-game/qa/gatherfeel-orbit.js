// Orbit burst for the gatherfeel node models: midday orbit around a cypress at 3 distances x 4 sides, a strike run (notch, fall, stump),
// a brass vein and a windfall pile, then one dusk frame. Frames go to qa/shots/gf-*.png.
const {boot,begin}=require('./lib');
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const hour=()=>p.evaluate(()=>(__oort.T%1)*24);
 const toHour=async h=>{let g=0;while((await hour())<h-.001&&g++<4000){await p.evaluate(()=>{for(let i=0;i<20;i++)__oort.sim(.25)})}};
 const at=async(n,r,a,pitch,wait=1200)=>{await p.evaluate(([x,z,r,a])=>{const o=__oort;o.PL.x=x+Math.cos(a)*r;o.PL.z=z+Math.sin(a)*r;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.PL.vy=0},[n.x,n.z,r,a]);
  await p.waitForTimeout(wait);await p.evaluate(([x,z,pt])=>{const o=__oort;o.setYaw(Math.atan2(-(x-o.PL.x),-(z-o.PL.z)),pt)},[n.x,n.z,pitch]);await p.waitForTimeout(350)};
 const shot=async name=>{await p.screenshot({path:`qa/shots/gf-${name}.png`})};
 const nodes=await p.evaluate(()=>{const N=__CRAFT.nodes(),f=k=>{const n=N.find(n=>n.kind===k);return n?{x:n.x,z:n.z,i:n.i}:null};return{trunk:f('trunk'),ore:f('brass_ore'),pile:f('offcuts'),ironwood:f('ironwood')}});
 await toHour(12);console.log('hour',(await hour()).toFixed(2));
 const T=nodes.trunk;
 for(const [r,pt] of [[3,-.05],[6,.02],[10,.02]])for(const a of [0,90,180,270]){await at(T,r,a*Math.PI/180,pt);await shot(`orbit-r${r}-a${a}`)}
 // strike run from 1.2 m, looking level so E picks the node
 await at(T,1.2,0,0);const say=[];
 for(let i=0;i<5;i++){await p.keyboard.press('KeyE');await p.waitForTimeout(100);say.push(await p.evaluate(()=>document.getElementById('say').textContent));
  if(i===2){await p.evaluate(()=>{const o=__oort;o.setYaw(o.cam.rotation.y,-0.25)});await p.waitForTimeout(150);await shot('strike-3of5-notch');await p.evaluate(()=>{const o=__oort;o.setYaw(o.cam.rotation.y,0)})}
  if(i===4){await p.waitForTimeout(350);await shot('yield-falling');await p.waitForTimeout(1600);await p.evaluate(()=>{const o=__oort;o.setYaw(o.cam.rotation.y,-0.6)});await p.waitForTimeout(200);await shot('yield-stump')}
  if(i<4)await p.waitForTimeout(i===2?650:1000)}
 console.log(say.join(' | '));
 if(nodes.ore){await at(nodes.ore,2.6,.7,-.25);await shot('ore-vein')}
 if(nodes.pile){await at(nodes.pile,2.6,.7,-.25);await shot('windfall-pile')}
 if(nodes.ironwood){await at(nodes.ironwood,4,.7,.05);await shot('ironwood')}
 await toHour(19.2);console.log('hour',(await hour()).toFixed(2));
 const T2=nodes.ironwood||T;await at(T2,5,2.2,.05);await shot('dusk');
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json/.test(e)).slice(0,3)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
