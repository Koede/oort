// screenshots of the player carrying a hod and laying pieces (visual review for the buildhelp group)
const {boot,begin}=require('./lib.js');
(async()=>{const {b,p}=await boot({viewport:{width:1100,height:650}});await begin(p);const ev=(f,a)=>p.evaluate(f,a);
 await ev(()=>{for(let i=0;i<4000;i++)__oort.sim(.25)});
 const out=process.env.OUT||'/tmp';
 await ev(()=>{const o=__oort;o.PL.x=-45;o.PL.z=-29;o.PL.y=o.hAt?o.hAt(-45,-29):0});await p.waitForTimeout(500);await p.keyboard.press('KeyE');await p.waitForTimeout(400);
 await p.screenshot({path:out+'/bh-carry.png'});
 const s=await ev(()=>{const L=__oort.lots.find(l=>l.active&&!l.done&&l.ps.length);return{x:L.x,z:L.z,y:L.y,rad:L.rad||6}});
 for(let k=0;k<4;k++){const a=k*Math.PI/2;await ev(([s,a])=>{const o=__oort;o.PL.x=s.x+Math.cos(a)*(s.rad+4);o.PL.z=s.z+Math.sin(a)*(s.rad+4);o.PL.y=s.y;o.setYaw(Math.atan2(-Math.cos(a),-Math.sin(a))+Math.PI,0)},[s,a]);await p.waitForTimeout(400);if(k===0)await p.keyboard.press('KeyE');await p.waitForTimeout(500);await p.screenshot({path:out+'/bh-site'+k+'.png'})}
 await b.close()})();
