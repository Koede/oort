// Screenshots of the fishing crew in the real build. OORT_HTML=<build> OUT=<dir> node fishcrew-shots.js
const {boot,begin,HTML}=require('./lib');const OUT=process.env.OUT||'.';
(async()=>{const {b,p,errs}=await boot({viewport:{width:1000,height:640}});await p.goto('file://'+HTML+'?seed=20261126');await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,1200);
 await p.evaluate(()=>document.querySelectorAll('#say,#hud,#log,#ql,#mini,#stat,#purse').forEach(e=>e.style.display='none'));
 await p.evaluate(async()=>{const o=__oort,FC=window.__fc,FI=o.FI;for(let i=0;i<2*1920;i++)o.sim(.25);FC.cfg.named='any';FC.qaSpawn(14);FI.setQuay(1);for(let i=0;i<40;i++)await new Promise(r=>requestAnimationFrame(r));
  const n0=Math.floor(o.T);while(Math.floor(o.T)===n0)o.sim(.25);for(let i=0;i<Math.round(4.5*80);i++)o.sim(.25)});
 const hour=()=>p.evaluate(()=>(__oort.T%1)*24);
 const shots=[['quay-wait',5.35,{x:-1.5,z:15.5,y:-11,look:[-4.5,22]}],['boat-out',7.4,{x:0,z:31.5,y:-11,look:'boat'}],['gut',10.7,{x:0,z:13.5,y:-11,look:[0,18]}],['hoist-foot',11.7,{x:9.2,z:12.4,y:-11,look:[11,7]}],['hoist-rising',12.15,{x:11,z:9.5,y:-11,look:[11,4]}],['hoist-top',13.5,{x:11,z:-8,y:0,look:[11,1]}]];
 for(const [name,h,pos] of shots){
  while((await hour())<h-.001){await p.evaluate(()=>{for(let i=0;i<20;i++)__oort.sim(.25)});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))}
  await p.evaluate(([pos])=>{const o=__oort;o.PL.x=pos.x;o.PL.z=pos.z;o.PL.y=pos.y;o.PL.vy=0;let lx,lz;if(pos.look==='boat'){const b=o.FI.boats[0];lx=b.x;lz=b.z}else{lx=pos.look[0];lz=pos.look[1]}o.setYaw(Math.atan2(-(lx-pos.x),-(lz-pos.z)),-.12)},[pos]);
  await p.waitForTimeout(900);await p.screenshot({path:OUT+'/fishcrew-'+name+'.png'});console.log('shot',name,(await hour()).toFixed(2),JSON.stringify(await p.evaluate(()=>({st:__fc.S.crew.flat().map(a=>a.fc.st[0]).join(''),y:+__ch.y.toFixed(1),cargo:__ch.cargo,figs:__oort.FI.figs.length}))))}
 console.log('errors',errs.filter(e=>!/Fetch API|ERR_FAILED/.test(e)).slice(0,3));await b.close()})();
