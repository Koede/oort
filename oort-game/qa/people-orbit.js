// Orbit burst on people (#78): finds somebody really doing each thing in the running town (climbing a ladder, carrying a hod, pushing a cart,
// working, sitting, walking), then circles them close up, and once from far away where they are puppets (lodperson.js). Selvari and the Queen
// get the same treatment, and TIME=dusk takes everything at dusk.
//   OORT_HTML=<built game> node qa/people-orbit.js [climb,hod,push,work,sit,walk,selvari,queen,crowd]
// Env: TAG (output folder shots/people-<tag>), TIME=day|dusk, FAR (metres of the far picture, default 30). Needs a build with the real character pack.
const {boot,begin}=require('./lib');const fs=require('fs'),path=require('path');const TAG=process.env.TAG||'after',FAR=+(process.env.FAR||30),HOUR=process.env.TIME==='dusk'?18.4:9.5;
const dir=path.join(process.env.OUT||path.join(__dirname,'shots'),'people-'+TAG);fs.mkdirSync(dir,{recursive:true});const want=(process.argv[2]||'selvari,queen,climb,hod,push,work,sit,walk,crowd').split(',');
(async()=>{const {b,p,errs}=await boot({viewport:{width:760,height:520}});await begin(p,800);await p.addStyleTag({content:'body>*:not(canvas){display:none!important}'});
 await p.evaluate(h=>{const o=__oort;let g=0;while(o.agents.length<70&&g++<400)o.hmArrive();let q=0;for(let i=0;i<1200;i++)o.sim(.25);while(Math.abs(OORT.clock.dayF*24-h)>.2&&q++<60000)o.sim(.25);
  window.PO={climb:a=>a.climb&&a.y>o.hAt(a.x,a.z)+.5,hod:a=>a.carry&&a.carry.visible&&a.ldk==='brick'&&!a.climb,push:a=>a.carry&&a.ldk==='cart'&&a.carry.visible&&a.mv>.5,work:a=>(a.swing||a.st==='place'&&a.bag&&a.bag[0])&&!a.mv,sit:a=>a.sit&&!a.mv,walk:a=>a.mv>.8&&!(a.carry&&a.carry.visible),selvari:a=>a.cls==='guide',queen:a=>a.cls==='queen',crowd:a=>a.job==='mason'}},HOUR);
 const log=[];
 for(const w of want){const at=await p.evaluate(w=>{const o=__oort,f=PO[w];OORT.clock.paused=false;
  // more builders, so that somebody is on a ladder soon (as in seat-orbit.js)
  if(w==='climb'){let n=0;for(const a of o.agents)if(n<14&&a.cls==='worker'&&(a.job==='mason'||a.job==='quarrier')&&!a.path.length){a.job=undefined;a.st='idle';a.bag=null;n++}}
  for(let i=0;i<(w==='climb'?9000:2400);i++){const L=o.agents.filter(a=>a.g&&a.qin!==1&&a.y>-5&&f(a));if(L.length){const a=L[L.length>>1];window.PA=a;OORT.clock.paused=true;return[a.x,a.y,a.z,a.name,a.job||a.cls,a.st,L.length]}o.sim(.1)}return null},w);
  log.push([w,at]);if(!at)continue;
  const views=w==='climb'?[0,1,2,3,4,5,6].map(k=>[2.7,k*.9]).concat([[FAR,.9]]):w==='crowd'?[[FAR,.4],[FAR,2.5]]:[[3.2,.7],[3.2,2.6],[3.2,4.4],[FAR,.9]];let n=0;
  for(const[r,an]of views){await p.evaluate(([r,an])=>{const o=__oort,a=PA,t=(a.face==null?a.g.rotation.y:a.face)+an,x=a.x+Math.sin(t)*r,z=a.z+Math.cos(t)*r;o.PL.x=x;o.PL.z=z;o.PL.y=r<9?Math.max(o.hAt(x,z),a.y-.4):o.hAt(x,z)+1.5;o.PL.vy=0;const e=o.PL.y+1.68;o.setYaw(Math.atan2(-(a.x-x),-(a.z-z)),Math.atan2(a.y+1-e,r));},[r,an]);
   await p.waitForTimeout(n?500:1500);const box=r>9&&w!=='crowd'?{clip:{x:255,y:170,width:250,height:171}}:{};await p.screenshot({path:`${dir}/${w}-${n++}.png`,...box})}}
 console.log(JSON.stringify(log));const bad=errs.filter(e=>!/net::|ERR_FAILED|Fetch API|fonts/.test(e));console.log('page errors:',bad.length,bad.slice(0,3));await b.close()})();
