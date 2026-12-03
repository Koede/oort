// visual review burst for the buildhelp group: carry frame, laid pieces, ladder deck view; orbit of a site at 3 radii, daytime and dusk
const {boot,begin}=require('./lib.js');
(async()=>{const {b,p}=await boot({viewport:{width:1100,height:650}});await begin(p);const ev=(f,a)=>p.evaluate(f,a);
 const out=process.env.OUT||'/tmp';const ctxHas=async w=>{try{await p.waitForFunction(w=>document.getElementById('ctx').textContent.includes(w),w,{timeout:15000})}catch(e){}};
 await ev(()=>{for(let i=0;i<4000;i++)__oort.sim(.25)});
 const setT=f=>ev(f=>{const c=OORT.clock;c.setT(Math.floor(c.T)+f)},f);
 await setT(.5);
 await ev(()=>{const o=__oort;o.PL.x=-45;o.PL.z=-29;o.PL.y=o.hAt?o.hAt(-45,-29):0});await ctxHas('Pick up');await p.keyboard.press('KeyE');await p.waitForTimeout(600);
 await p.screenshot({path:out+'/bh-day-carry.png'});
 const s=await ev(()=>{const L=__oort.lots.find(l=>l.active&&!l.done&&l.ps.length);return{x:L.x,z:L.z,y:L.y,rad:L.rad||6,i:__oort.lots.indexOf(L),lad:L.lad&&[L.lad[0][0],L.lad[0][1]]}});
 const look=async(a,r,tag,lay)=>{await ev(([s,a,r])=>{const o=__oort;o.PL.x=s.x+Math.cos(a)*r;o.PL.z=s.z+Math.sin(a)*r;o.PL.y=s.y;o.setYaw(Math.atan2(s.x-o.PL.x,s.z-o.PL.z)+Math.PI,0)},[s,a,r]);await p.waitForTimeout(500);if(lay){await ctxHas('Stack');await p.keyboard.press('KeyE');await p.waitForTimeout(400);await ctxHas('Lay');await p.keyboard.press('KeyE');await p.waitForTimeout(300)}await p.screenshot({path:out+'/bh-'+tag+'.png'})};
 for(const [name,f] of [['day',.5],['dusk',.76]]){await setT(f);let n=0;for(const r of [s.rad+3,s.rad+7,s.rad+12])for(let k=0;k<4;k++){await look(k*Math.PI/2+r,r,name+'-orbit'+(n++),n===1)}}
 // ladder deck view at dusk
 if(s.lad){await ev(([s])=>{const o=__oort;o.PL.x=s.lad[0]+.8;o.PL.z=s.lad[1];o.PL.y=s.y;o.setYaw(Math.atan2(s.x-s.lad[0],s.z-s.lad[1])+Math.PI,0)},[s]);await ctxHas('ladder');await p.keyboard.press('KeyE');await p.waitForFunction(()=>window.BH.level===1&&!window.BH.rise,null,{timeout:20000}).catch(()=>{});await p.screenshot({path:out+'/bh-dusk-deck.png'})}
 await b.close()})();
