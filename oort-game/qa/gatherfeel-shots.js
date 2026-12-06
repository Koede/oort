// gatherfeel QA (thread "Make mining and logging rewarding"). Run from oort-game with OORT_HTML set to a fresh build.
const {boot,begin}=require('./lib');
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const hour=()=>p.evaluate(()=>(__oort.T%1)*24);
 let g=0;while((await hour())<12&&g++<4000)await p.evaluate(()=>{for(let i=0;i<20;i++)__oort.sim(.25)});
 const nodes=await p.evaluate(()=>{const N=__CRAFT.nodes(),f=k=>{const n=N.find(n=>n.kind===k);return n?{x:n.x,z:n.z}:null};return{trunk:f('trunk'),ore:f('brass_ore')}});
 const at=async(n,r,a,pt)=>{await p.evaluate(([x,z,r,a])=>{const o=__oort;o.PL.x=x+Math.cos(a)*r;o.PL.z=z+Math.sin(a)*r;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.PL.vy=0},[n.x,n.z,r,a]);
  await p.waitForTimeout(1200);await p.evaluate(([x,z,pt])=>{const o=__oort;o.setYaw(Math.atan2(-(x-o.PL.x),-(z-o.PL.z)),pt)},[n.x,n.z,pt]);await p.waitForTimeout(350)};
 const shot=n=>p.screenshot({path:`qa/shots/gf2-${n}.png`});
 const look=pt=>p.evaluate(pt=>{const o=__oort;o.setYaw(o.cam.rotation.y,pt)},pt);
 const T=nodes.trunk;await p.evaluate(()=>{__gfs.lie=12});await at(T,1.4,2.4,0);
 const say=[];let t0=Date.now();
 const strike=async i=>{const w=t0+i*1100-Date.now();if(w>0)await p.waitForTimeout(w);await p.keyboard.press('KeyE');say.push(await p.evaluate(()=>document.getElementById('say').textContent))};
 for(let i=0;i<3;i++)await strike(i);
 await look(-.3);await p.waitForTimeout(120);await shot('notch-3of5');await look(0);
 t0=Date.now()-3*1100+400;await p.waitForTimeout(300);
 await strike(3);await strike(4);
 await p.waitForFunction(()=>Object.values(__gfsP).some(P=>P&&P.tree&&P.tree.rotation.z>.35),null,{timeout:5000,polling:30}).catch(()=>{});await shot('fall-a');await p.waitForFunction(()=>Object.values(__gfsP).some(P=>P&&P.tree&&P.tree.rotation.z>1.45&&P.tree.visible),null,{timeout:5000,polling:30}).catch(()=>{});await p.evaluate(([x,z])=>{const o=__oort,dx=o.PL.x-x,dz=o.PL.z-z,L=Math.hypot(dx,dz)||1,sx=-dz/L,sz=dx/L;o.PL.x=x+sx*4.5+dx/L*1.5;o.PL.z=z+sz*4.5+dz/L*1.5;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.PL.vy=0;const tx=x-dx/L*1.8,tz=z-dz/L*1.8;o.setYaw(Math.atan2(-(tx-o.PL.x),-(tz-o.PL.z)),-.3)},[T.x,T.z]);await p.waitForTimeout(250);await shot('fall-b');
 
 console.log(say.join(' | '));
 if(nodes.ore){const a=await p.evaluate(n=>{const o=__oort,h=o.hAt(n.x,n.z);let best=0,bd=1e9;for(let k=0;k<16;k++){const a=k*Math.PI/8,d=Math.abs(o.hAt(n.x+Math.cos(a)*2.6,n.z+Math.sin(a)*2.6)-h);if(d<bd){bd=d;best=a}}return best},nodes.ore);await at(nodes.ore,2.6,a,-.3);await shot('ore')}
 console.log('errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json/.test(e)).slice(0,3)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
