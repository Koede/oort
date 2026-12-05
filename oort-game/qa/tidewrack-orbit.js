// Orbit burst for the Tidewrack cliff layout. OORT_HTML = built game. Frames to $OUT (default shots-tidewrack/).
// Fills the shantytown (N shacks, default all plots), then circles three focus points at several distances and heights, a frame every ~1.5 s of game time,
// daytime, then a dusk set. Run from oort-game/qa: OORT_HTML=... N=40 node tidewrack-orbit.js
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const OUT=process.env.OUT||'shots-tidewrack';fs.mkdirSync(OUT,{recursive:true});
const N=+process.env.N||40;
(async()=>{const {b,p,errs}=await boot({viewport:{width:1280,height:720}});await begin(p,1500);
 await p.evaluate(N=>{const S=__shanty;__CLF.fi().quay=1;OORT.clock.paused=true;S.setContext({pop:300,quay:1,trade:1,tithe:.6,wardenLax:1});
  const T=['S1','S2','S3','S1','S2','S6','S5','S1','S9','S3','S8','S2','S4','S7','S11'];for(let i=0;i<N;i++){const k=S.addShack(T[i%T.length]);if(k)k.stage=3}
  const lan=S.addShack('S10',__CLF.S.plots.find(p=>p.lan));if(lan)lan.stage=3;
  for(const k of S.shacks)if(k.g){k.g.visible=true;k.g.scale.y=1}},N);
 console.log(await p.evaluate(()=>({shacks:__shanty.shacks.length,upper:__shanty.shacks.filter(k=>k.tier).length,decks:Object.keys(__CLF.S.shown).length})));
 const set=(t,dt)=>p.evaluate(([t,dt])=>{const o=__oort;OORT.clock.paused=true;let n=0;while(OORT.clock.dayF*24<t&&n<4e5){o.sim(.25);n++}for(let i=0;i<dt*4;i++)o.sim(.25)},[t,dt||0]);
 const cam=(fx,fy,fz,dist,ang,h)=>p.evaluate(([fx,fy,fz,dist,ang,h])=>{const o=__oort;const x=fx+Math.sin(ang)*dist,z=fz+Math.cos(ang)*dist,y=fy+h;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;
   const dx=fx-x,dz=fz-z;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(fy-(y+1.68),Math.hypot(dx,dz)))},[fx,fy,fz,dist,ang,h]);
 const shot=async n=>{await p.evaluate(()=>{for(const e of document.body.querySelectorAll('body *')){if(e.tagName==='CANVAS')continue;const cs=getComputedStyle(e);if(cs.position==='fixed'||cs.position==='absolute')e.style.visibility='hidden'}});await p.waitForTimeout(500);await p.screenshot({path:`${OUT}/${n}.png`})};
 const F=[[-38,-8,8],[0,-8,12],[44,-8,8]];let i=0;
 await set(11.5);
 for(const [fx,fy,fz] of F)for(const [dist,h,ang0] of [[34,0,-.6],[56,4,.5],[20,14,0]]){
   for(const a of [ang0,ang0+.5]){await cam(fx,fy,fz,dist,a,h);await set(0,1.5);await shot(`day-${String(i++).padStart(2,'0')}-x${fx}-d${dist}-h${h}`)}}
 await set(19.3);
 for(const [fx,fy,fz] of F){await cam(fx,fy,fz,34,0,0);await shot(`dusk-x${fx}`);await cam(fx,fy,fz,18,.4,10);await shot(`dusk-x${fx}-close`)}
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,8)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
