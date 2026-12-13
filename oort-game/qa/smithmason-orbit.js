// Orbit burst round the mason's yard and the blacksmith's forge (adopt/zorgcore.py, ORG.my and ORG.sm). OORT_HTML = built game.
// Run: OORT_HTML=... node qa/smithmason-orbit.js   (frames to $OUT, default ./shots-smithmason)
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const OUT=process.env.OUT||'shots-smithmason';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.waitForTimeout(400);await p.screenshot({path:OUT+'/'+n+'.png'})};
 const info=await p.evaluate(()=>{const m=__ORG.my,s=__ORG.sm;window.__QA_SMITHY=1;return{org:{px:__ORG.px,pz:__ORG.pz},MY:{x:m.x,z:m.z},SM:{x:s.x-0,z:s.z},dist:Math.hypot(m.x-s.x,m.z-s.z)}});
 console.log(JSON.stringify(info));
 await adv(2,11);
 const look=(c,dist,ang,hh)=>p.evaluate(([c,dist,ang,hh])=>{const O=__oort;const x=c.x+Math.sin(ang)*dist,z=c.z+Math.cos(ang)*dist;O.PL.x=x;O.PL.z=z;O.PL.y=O.hAt(x,z)+(hh||0);O.PL.vy=0;O.PL.yaw=Math.atan2(x-c.x,z-c.z);O.PL.pitch=-.12},[c,dist,ang,hh]);
 for(const [nm,c] of [['mason',info.MY],['smith',info.SM]]){let i=0;
  for(const [d,a,h] of [[14,0,0],[14,1.6,0],[14,3.1,0],[14,4.7,0],[24,.8,4],[24,2.4,4],[24,4,4],[40,5.5,8]]){await look(c,d,a,h);await shot(`${nm}-${i++}-d${d}`)}}
 await adv(await p.evaluate(()=>OORT.clock.day),19.6);await look(info.SM,16,1,0);await shot('smith-dusk');await look(info.MY,16,1,0);await shot('mason-dusk');
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,8)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
