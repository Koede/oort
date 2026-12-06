// Hanging Streets Batch 4 visual review: orbit burst round the connectors of a test street (window.__UWC.demo): a stair, a ladder, a spiral tower, a hoist and a tier
// ladder, then the build stages, walkers on stairs and the spiral, a hoist ride, and dusk. Frames in qa/shots/uwconn-<TAG>/NN-name.png
//   SEED=20261126 TAG=v1 OORT_HTML=<built page> node qa/uwconn-orbit.js
const {boot,begin}=require('./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=__dirname+'/shots/uwconn-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,1200);
const info=await p.evaluate(()=>{const o=__oort,Q=__UWC;let q=0;while((OORT.clock.dayF*24<9.6||OORT.clock.dayF*24>11)&&q++<40000)o.sim(.25);
 const d=Q.demo(),R={};for(const k of['stair','tier','ladder','spiral','hoist']){const r=Q.make(k);R[k]=r&&{kind:r.kind,id:r.id,foot:r.foot,top:r.top,x:r.x,z:r.z}}Q.sync();Q.register();__uw.sync();
 return{d,R}});
console.log(JSON.stringify(info));const R=info.R,so=info.d.so;
const look=(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{__UWC.view(x,z,y,tx,tz,ty)},[x,z,y,tx,tz,ty]);
const hAt=(x,z)=>p.evaluate(([x,z])=>__uw.hAt(x,z),[x,z]);
let n=0;const shot=async t=>{await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${String(n++).padStart(2,'0')}-${t}.png`})};
const tick=k=>p.evaluate(k=>{for(let i=0;i<k;i++)__oort.sim(.25)},k);
// 1. the street from the Floor, five angles
const cx=so[0]-.5,cz=so[1]-66,g0=await hAt(cx,cz);
for(let k=0;k<5;k++){const an=k/5*6.28+.5,x=cx+Math.cos(an)*13,z=cz+Math.sin(an)*13;await look(x,z,await hAt(x,z),cx,cz,g0+3);await shot('street-'+k)}
// 2. each connector: three distances/angles
for(const key of['stair','ladder','spiral','hoist','tier']){const r=R[key];if(!r)continue;const tx=(r.foot[0]+r.top[0])/2,tz=(r.foot[1]+r.top[1])/2,ty=(r.foot[2]+r.top[2])/2;
 for(const [dist,an] of [[4.5,.3],[7.5,2.1],[10,4.2],[5.5,5.2]]){const x=tx+Math.cos(an)*dist,z=tz+Math.sin(an)*dist;await look(x,z,await hAt(x,z),tx,tz,ty);await shot(key+'-'+dist)}}
// 3. build stages of a new stair, spiral and hoist site (state 0, 1, 2 ...)
const stg=await p.evaluate(()=>{const Q=__UWC,out=[];for(const [k,pick] of[['stair',4],['hoist',3],['spiral',2]]){const r=Q.make(k,{pick,state:0,prog:.5});out.push(r?{id:r.id,kind:r.kind,foot:r.foot,top:r.top,x:r.x,z:r.z,ns:Q.UWC.STAGES(r.kind).length}:null)}return out});
for(const s of stg){if(!s)continue;const tx=(s.foot[0]+s.top[0])/2,tz=(s.foot[1]+s.top[1])/2,ty=(s.foot[2]+s.top[2])/2;
 for(let st=0;st<s.ns;st++){await p.evaluate(([id,st])=>{const Q=__UWC,r=Q.list.find(q=>q.id===id);r.state=st;r.prog=.55;Q.draw(r,1)},[s.id,st]);const x=tx+Math.cos(.9)*(s.kind==='spiral'?9:11),z=tz+Math.sin(.9)*(s.kind==='spiral'?9:11);await look(x,z,await hAt(x,z),tx,tz,ty+.5);await shot('build-'+s.kind+'-stage'+st)}
 await p.evaluate(id=>{const Q=__UWC,r=Q.list.find(q=>q.id===id);r.state=Q.UWC.STAGES(r.kind).length;r.bornT=0;Q.draw(r,1);Q.register()},s.id)}
// 4. walkers: five townsfolk sent to the gallery and the tier; and hoist car going with a rider
await p.evaluate(()=>{const o=__oort,U=__uw,Q=__UWC,so=Q.so,S=U.UPW.st;const pool=o.agents.filter(a=>!a.child&&a.cls==='worker').slice(0,5);
 pool.forEach((a,i)=>{const f=[so[0]-6+i*1.2,so[1]-92-i];a.x=f[0];a.z=f[1];a.y=U.hAt(f[0],f[1]);a.lyr=0;a.air=0;a.st='uwtest';a.uwT=1;const k=(i*5+3)%S.N;a.path=U.route(a,S.X[k],S.Z[k],S.Y[k])});window.__uwPool=pool});
const keep=n=>p.evaluate(n=>{const o=__oort,U=__uw;for(let i=0;i<n;i++){o.sim(.25);for(const a of window.__uwPool)if(!a.path.length&&a.uwT<9){a.uwT++;const S=U.UPW.st,k=(a.wid*7+a.uwT*5)%S.N;a.path=U.route(a,S.X[k],S.Z[k],S.Y[k])}}},n);
for(let k=0;k<6;k++){await keep(6);const an=k*1.0+.3,x=cx+Math.cos(an)*12,z=cz+Math.sin(an)*12;await look(x,z,await hAt(x,z),cx,cz,g0+3);await shot('walkers-'+k)}
// 4b. walker close-ups: put people on the middle of the stair and the spiral, one climbing the ladder, one in the hoist car
await p.evaluate(()=>{const o=__oort,U=__uw,Q=__UWC,A=window.__uwPool;const by=k=>Q.list.find(r=>r.kind===k&&r.footLevel===0);
 const put=(a,r,u,kind)=>{const pts=r.pts,i=Math.max(1,Math.min(pts.length-1,Math.round(pts.length*u))),q=pts[i];a.x=q[0];a.z=q[1];a.y=q[2];a.path=[];a.lyr=1;a.air=0;a.uwT=99;a.climb=kind==='ladder'?1:0;a.mv=1};
 put(A[0],by('stair'),.45);put(A[1],by('stair'),.7);put(A[2],by('spiral'),.4);put(A[3],by('ladder'),.5,'ladder');const h=by('hoist');put(A[4],h,.5);Q.hoistTick()});
for(const [key,u] of[['stair',0],['spiral',0],['ladder',0],['hoist',0]]){const r=R[key];const tx=(r.foot[0]+r.top[0])/2,tz=(r.foot[1]+r.top[1])/2,ty=(r.foot[2]+r.top[2])/2,x=tx+Math.cos(1.2)*5.2,z=tz+Math.sin(1.2)*5.2;await look(x,z,await hAt(x,z),tx,tz,ty);await shot('rider-'+key)}
// 5. from the gallery: down the stair, the spiral landing, the hoist top
const dk=await p.evaluate(()=>{const Q=__UWC;return Q.list.filter(r=>r.kind!=='gone').map(r=>({k:r.kind,top:r.top,foot:r.foot}))});
for(const d of dk.filter(d=>d.k!=='tier'&&d.k!=='ladder')){const ux=d.foot[0]-d.top[0],uz=d.foot[1]-d.top[1],l=Math.hypot(ux,uz)||1;await look(d.top[0]-ux/l*.2,d.top[1]-uz/l*.2,d.top[2],d.foot[0],d.foot[1],d.foot[2]-1);await shot('fromdeck-'+d.k)}
// 6. dusk
await p.evaluate(()=>{const o=__oort;let q=0;while(OORT.clock.dayF*24<18.3&&q++<40000)o.sim(.25)});
for(const key of['stair','spiral','hoist']){const r=R[key];if(!r)continue;const tx=(r.foot[0]+r.top[0])/2,tz=(r.foot[1]+r.top[1])/2,ty=(r.foot[2]+r.top[2])/2,x=tx+Math.cos(1.4)*6.5,z=tz+Math.sin(1.4)*6.5;await look(x,z,await hAt(x,z),tx,tz,ty);await shot('dusk-'+key)}
await look(cx+11,cz-10,await hAt(cx+11,cz-10),cx,cz,g0+3);await shot('dusk-street');
console.log('frames',n,'errors',errs.filter(e=>!/ERR_FAILED|fonts|net::|Fetch API/.test(e)).slice(0,3));await b.close()})();
