// Hanging Streets Batch 2 visual review: orbit burst on the stub test street (?uwstub). Walkers are sent up the stair, across the bridge, up the ladders
// and onto the second tier while the camera circles: Floor ring at 3 distances, then views from the gallery and the second tier, a frame about every
// 1.5 s of game time (~20 s), plus a dusk frame. Output: qa/shots/upperwalk-<TAG>/NN.png
//   OORT_HTML=<build with adopt/upperwalk.py> TAG=v1 node qa/upperwalk-orbit.js
const {boot,begin}=require('./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=__dirname+'/shots/upperwalk-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,1200);
const info=await p.evaluate(()=>{const o=__oort,U=__uw;let q=0;while((OORT.clock.dayF*24<9.6||OORT.clock.dayF*24>11)&&q++<40000)o.sim(.25);
 U.stub();U.sync();const S=U.UPW.st,c=U.so(0,-66);
 // five townsfolk walk up: two to the gallery's far end, one over the bridge, one to the ladder balcony, one to the second tier
 const goals=[U.so(-2.4,-57),U.so(-2.4,-60),U.so(2.4,-67),U.so(2.4,-57),U.so(-2.4,-58)],lv=[1,1,1,1,2],sent=[];
 const pool=o.agents.filter(a=>!a.child&&a.cls==='worker').slice(0,5);
 pool.forEach((a,i)=>{const f=U.so(-2.4+(i%2?1.2:-1.2),-82-i*1.6);a.x=f[0];a.z=f[1];a.y=U.hAt(f[0],f[1]);a.lyr=0;a.air=0;a.st='uwtest';a.uwT=1;
  const k=U.UPW.nearest(goals[i][0],goals[i][1],null,lv[i],3);a.path=U.route(a,S.X[k],S.Z[k],S.Y[k]);sent.push([a.name,a.path.length])});
 window.__uwPool=pool;return{c,sent,site:U.so(0,0)}});
console.log(JSON.stringify(info));const [cx,cz]=info.c;
// keep the test walkers on their errand (the routine would otherwise call them away) by re-sending them when idle
const tick=async n=>p.evaluate(n=>{const o=__oort,U=__uw;for(let i=0;i<n;i++){o.sim(.25);for(const a of window.__uwPool)if(!a.path.length&&a.uwT<4){a.uwT++;const S=U.UPW.st,k=(a.wid*7+a.uwT*3)%S.N;a.path=U.route(a,S.X[k],S.Z[k],S.Y[k])}}},n);
const look=async(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const PL=__uw.PL;PL.x=x;PL.z=z;PL.y=y;PL.vy=0;const dx=tx-x,dz=tz-z;__uw.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
let n=0;const shot=async t=>{await p.waitForTimeout(300);await p.screenshot({path:`${dir}/${String(n++).padStart(2,'0')}-${t}.png`})};
const g0=await p.evaluate(([x,z])=>__uw.hAt(x,z),[cx,cz]);
for(const [r,k0] of [[9,0],[14,2],[20,4]])for(let k=0;k<5;k++){await tick(6);const an=(k0+k)/5*6.28+.4,x=cx+Math.cos(an)*r,z=cz+Math.sin(an)*r;
 await look(x,z,await p.evaluate(([x,z])=>__uw.hAt(x,z),[x,z]),cx,cz,g0+2.6);await shot('floor-r'+r)}
// from the decks: gallery south end looking along it, the bridge, the second tier looking down at the lane
const S=await p.evaluate(()=>{const U=__uw,S=U.UPW.st;const f=(x,z,L)=>{const k=U.UPW.nearest(...U.so(x,z),null,L,3);return[S.X[k],S.Z[k],S.Y[k]]};return{gs:f(-2.4,-71,1),br:f(0,-66,1),e1:f(2.4,-67,1),t2:f(-2.4,-57.5,2)}});
for(const [from,to,t] of [[S.gs,[S.gs[0],S.gs[1]+12,S.gs[2]+.5],'gallery'],[S.e1,[S.gs[0],S.e1[1]+2,S.gs[2]],'bridge'],[S.t2,[cx+3,cz-4,g0+.5],'tier2-down'],[S.gs,[cx+4,cz-18,g0],'stair']]){await tick(6);await look(from[0],from[1]+(t==='gallery'?-.5:0),from[2],to[0],to[1],to[2]);await shot(t)}
await p.evaluate(()=>{const o=__oort;let q=0;while(OORT.clock.dayF*24<18.3&&q++<40000)o.sim(.25)});await look(cx+12,cz-10,await p.evaluate(([x,z])=>__uw.hAt(x,z),[cx+12,cz-10]),cx,cz,g0+3);await shot('dusk');
await look(S.gs[0],S.gs[1]-.5,S.gs[2],S.gs[0],S.gs[1]+12,S.gs[2]+.5);await shot('dusk-gallery');
console.log('frames',n,'errors',errs.filter(e=>!/ERR_FAILED|fonts|net::/.test(e)).slice(0,3));await b.close()})();
