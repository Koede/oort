process.env.OORT_HTML='/tmp/oort-build/src/kingdom-of-oort.html';process.env.THREE='/tmp/oort-build/src/three.min.js';
const {boot,begin}=require('/mnt/project-files/oort-game/qa/lib.js');
(async()=>{const {b,p,errs}=await boot();await begin(p,2000);
 await p.evaluate(()=>{document.querySelectorAll('#say,#hud,#log,#stat,#purse').forEach(e=>e.style.display='none');__oort.FI.setQuay(1);__oort.PL.x=11;__oort.PL.z=-8;__oort.PL.y=0;__oort.PL.vy=0});
 const st=()=>p.evaluate(()=>[+__oort.PL.x.toFixed(1),+__oort.PL.y.toFixed(1),+__oort.PL.z.toFixed(1)]);
 // walk south (W with yaw pi)
 await p.evaluate(()=>__oort.setYaw(Math.PI,0));await p.keyboard.down('KeyW');await p.waitForTimeout(7000);await p.keyboard.up('KeyW');console.log('walked to',await st());
 // use the action by pressing E near the jetty
 await p.evaluate(()=>{__oort.PL.x=11;__oort.PL.z=3.2});await p.waitForTimeout(400);await p.keyboard.press('KeyE');await p.waitForTimeout(500);console.log('after E',await st());
 for(let i=0;i<8;i++){await p.waitForTimeout(1500);console.log('ride',await st())}
 await p.screenshot({path:'h_foot.png'});
 // walk off the foot landing to the pad
 await p.evaluate(()=>__oort.setYaw(1.57,0));await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');console.log('toward catwalk',await st());
 await b.close();console.log(errs.filter(e=>!/pack|Failed|cc0/.test(e)))})();
