// Orbit burst for taller houses (Hanging Streets batch 7a). OORT_HTML = built game. Frames to ./shots-tall/*.png
const {boot,begin}=require('./lib');const fs=require('fs');fs.mkdirSync('shots-tall',{recursive:true});
const DAYS=+process.env.DAYS||30;
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.keyboard.press('Escape');await p.evaluate(()=>{for(const id of['qp'])if(document.getElementById(id))document.getElementById(id).hidden=true});await p.waitForTimeout(700);await p.screenshot({path:'shots-tall/'+n+'.png'})};
 const t0=Date.now();console.log('day',await adv(DAYS,12),'in',Date.now()-t0,'ms');
 const st=await p.evaluate(()=>{const o=__oort,h=o.lots.filter(l=>l.done&&l.kind==='hall'),hist={};for(const l of h){hist[l.storeys]=(hist[l.storeys]||0)+1}return{pop:o.agents.length,lots:o.lots.length,done:o.lots.filter(l=>l.done).length,halls:h.length,hist,growing:__TALL.growing.length,pend:Object.keys(__TALL.TL.pend).length,grownN:__TALL.TL.n}});
 console.log(JSON.stringify(st));
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::/.test(e)).slice(0,5)));
 if(process.env.STOP){await b.close();return}
 // a house mid-construction: roof off, scaffold up, half of the new pieces laid
 const mid=await p.evaluate(()=>{const L=__oort.lots.filter(l=>l.done&&l.kind==='hall'&&l.ex&&l.mesh&&!l.im).sort((a,b)=>Math.hypot(a.x,a.z+66)-Math.hypot(b.x,b.z+66))[0];if(!L)return null;const ok=__TALL.growLot(L,L.storeys+1,{free:true});if(!ok)return null;__TALL.layPart(L,.6);return {x:L.x,z:L.z,y:L.y,rot:L.rot,s:L.tallF,n:L.name,k:__TALL.TALL.key(L)}});
 console.log('mid',JSON.stringify(mid));const out=await p.evaluate(()=>__TALL.finishNow(6,5).map(l=>({k:__TALL.TALL.key(l),n:l.name,s:l.storeys,x:l.x,z:l.z,y:l.y,rot:l.rot,hgt:l.hgt})));console.log('forced',JSON.stringify(out.map(o=>o.n+':'+o.s)));
 const look=(o,dist,ang,hh)=>p.evaluate(([o,dist,ang,hh])=>{const O=__oort;const a=o.rot+ang;const x=o.x+Math.sin(a)*dist,z=o.z+Math.cos(a)*dist;O.PL.x=x;O.PL.z=z;O.PL.y=O.hAt(x,z)+(hh||0);O.PL.vy=0;const ex=o.x-x,ez=o.z-z,ey=o.y+o.s*1.75-(O.PL.y+1.68);O.setYaw(Math.atan2(-ex,-ez),Math.atan2(ey,Math.hypot(ex,ez)));},[o,dist,ang,hh]);
 if(mid){const mo={...mid,s:mid.s};for(const [d,a] of [[18,0],[18,1.5],[11,-1.0]]){await look(mo,d,a,0);await shot(`mid-d${d}-a${a}`)}}
 for(let i=0;i<Math.min(out.length,3);i++){for(const [d,a] of [[14,0],[14,1.6],[14,-1.6],[14,3.14],[24,.6]]){await look(out[i],d,a,0);await shot(`h${i}-s${out[i].s}-d${d}-a${a}`)}}
 console.log('day',await adv(DAYS,19.3));for(const a of[0,1.6])for(let i=0;i<2;i++){await look(out[i],16,a,0);await shot(`dusk-h${i}-a${a}`)}
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::/.test(e)).slice(0,5)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
