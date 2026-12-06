// Visual review of the real coves (boardwalk adopt group): the sea cliff cut back below the lip, a stack at each mouth. OORT_HTML = built game.
// Frames to $OUT/coves-<TAG>/NN-name.png: per cove a wide sea-level view, a close view into the bowl, one from above the sea, one from the promenade lip; then a dusk pair.
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=(process.env.OUT||__dirname+'/shots')+'/coves-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p,errs,warns}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
let N=0;const shot=async n=>{await p.evaluate(()=>{for(const e of document.body.querySelectorAll('body *')){if(e.tagName==='CANVAS')continue;const cs=getComputedStyle(e);if(cs.position==='fixed'||cs.position==='absolute')e.style.visibility='hidden'}});await p.waitForTimeout(500);await p.screenshot({path:`${dir}/${String(N++).padStart(2,'0')}-${n}.png`})};
const look=(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;const dx=tx-x,dz=tz-z;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
await p.evaluate(()=>{OORT.clock.paused=true;const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-11)>.3&&q++<80000)o.sim(.25);for(let i=0;i<30;i++)o.sim(.25)});
await p.waitForTimeout(1500);
const info=await p.evaluate(()=>({carved:__BWK.carved&&{n:__BWK.carved.n,cv:__BWK.carved.cv},stacks:__BWK.BW.rocks&&__BWK.BW.rocks.plan.stacks.slice(0,3).map(s=>[s.x,s.z])}));console.log('coves',JSON.stringify(info));
if(!info.carved||!info.carved.cv){console.log('NOT CARVED');await b.close();return}
for(const [i,c] of info.carved.cv.entries()){
 await look(c.xc,c.hw*2.6+30,-6,c.xc,-2,-14);await shot('cove'+i+'-wide');
 await look(c.xc+c.hw*.9,c.hw*1.1+14,-9,c.xc,-3,-14);await shot('cove'+i+'-bowl');
 await look(c.xc-c.hw*1.4,c.hw*1.6+16,22,c.xc,-2,-12);await shot('cove'+i+'-above');
 await look(c.xc,-12,.2,c.xc,12,-14);await shot('cove'+i+'-from-lip')}
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-19.4)>.3&&q++<80000)o.sim(.25)});
const c=info.carved.cv[1];await look(c.xc,c.hw*2.6+30,-6,c.xc,-2,-14);await shot('dusk-wide');await look(0,70,10,0,5,-10);await shot('dusk-quay-undisturbed');
console.log('warnings',JSON.stringify(warns.filter(w=>/boardwalk|carve/.test(w)).slice(0,5)));
console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,6)));
await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
