// Frames of every kind of upper room (inn guest rooms, shop storage, living quarters, workrooms) in a three-storey business hall. OORT_HTML = built game. Frames to ./shots-up/rooms-*.png
const {boot,begin}=require('./lib');const fs=require('fs');fs.mkdirSync('shots-up',{recursive:true});
const BIZ=(process.env.BIZ||'inn,grocer,granary,workshop').split(','),HOUR=+process.env.HOUR||12;
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});p.on('console',m=>{if(/upfloors/.test(m.text()))console.log('CONSOLE',m.text().slice(0,300))});await begin(p,2500);
 const shot=async n=>{await p.waitForTimeout(1800);await p.screenshot({path:'shots-up/rooms-'+n+'.png'})};
 await p.evaluate(h=>{const o=__oort;OORT.clock.paused=true;let n=0;while(OORT.clock.day<30&&n<3e6){o.sim(.25);n++}while((OORT.clock.dayF<h/24-.004||OORT.clock.dayF>h/24+.004)&&n<4e6){o.sim(.25);n++}
  __TALL.finishNow(6,3);__TALL.flushBake();window.__step=(n,dt)=>{for(let i=0;i<n;i++)__oort.enFrame(dt||.05)};
  const okAt=(X,Z)=>{if(!__EN.walkable(X,Z))return false;for(const r of[__EN.sh.upt,__EN.sh.dnt]){if(r&&X>r.x0-.5&&X<r.x1+.5&&Z>r.z0-.5&&Z<r.z1+.5)return false}return true};window.__near=(x,z)=>{if(okAt(x,z))return[x,z];for(let r=.2;r<3;r+=.2)for(let a=0;a<6.28;a+=.4){const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(okAt(X,Z))return[X,Z]}return[x,z]};
  window.__enterLot=L=>{const z=__ENTER.zone(L,{blk:L.b&&!L.b.enter?L.b:null}),O=__oort,PL=O.PL;PL.x=z.x+z.nx*2.2;PL.z=z.z+z.nz*2.2;PL.y=O.hAt(PL.x,PL.z);PL.vy=0;O.setYaw(Math.atan2(z.nx,z.nz),0);__step(2,.05);for(let i=0;i<80&&__EN.state==='out';i++){PL.x-=z.nx*.2;PL.z-=z.nz*.2;__step(1,.05)}for(let i=0;i<20&&__EN.state!=='in';i++)__step(1,.05)};
  window.__look=(ax,az,dy)=>{const O=__oort,PL=O.PL,ex=ax-PL.x,ez=az-PL.z;O.setYaw(Math.atan2(-ex,-ez),Math.atan2(dy,Math.hypot(ex,ez)))};
  window.__climb=()=>{const u=__UP.cur.m.g.up.trig;__oort.PL.x=(u.x0+u.x1)/2;__oort.PL.z=(u.z0+u.z1)/2;__UP.cur.arm=0;__step(20,.05)};
  window.__leave=()=>{const s=__UP.cur.m.sh;let g=0;while(__UP.cur&&__UP.cur.f>1&&g++<6){const r=__UP.cur.m.g.down.trig;__oort.PL.x=(r.x0+r.x1)/2;__oort.PL.z=(r.z0+r.z1)/2;__UP.cur.arm=0;__step(20,.05)}const e=__EN.sh.exit;__oort.PL.x=(e.x0+e.x1)/2;__oort.PL.z=(e.z0+e.z1)/2;__step(30,.05)}},HOUR);
 for(const biz of BIZ){const name=await p.evaluate(biz=>{const L=__oort.lots.filter(l=>l.done&&l.kind==='hall'&&l.storeys>=3)[0];delete L.job;L.biz=biz==='workshop'?undefined:biz;if(biz==='workshop'){L.name='Hale Workshop';delete L.biz}return L.name},biz);
  await p.evaluate(nm=>__enterLot(__oort.lots.find(l=>l.name===nm)),name);const info=await p.evaluate(()=>({kinds:__UP.cur.p.floors.slice(1).map(f=>f.kind),room:__EN.room.kind}));console.log(biz,JSON.stringify(info));
  await p.evaluate(()=>{const r=__EN.room,q=__near((r.x0+r.x1)/2,(r.z1-3.2));__oort.PL.x=q[0];__oort.PL.z=q[1];__look((r.x0+r.x1)/2,r.z0,-.25)});await shot(biz+'-1-ground');
  for(const f of[2,3]){await p.evaluate(()=>__climb());const k=await p.evaluate(()=>({f:__UP.cur.f,k:__EN.room.kind}));console.log(' floor',JSON.stringify(k));
   await p.evaluate(()=>{const r=__EN.room;__look((r.x0+r.x1)/2,r.z0,-.3)});await shot(`${biz}-${f}-a`);
   await p.evaluate(()=>{const r=__EN.room,q=__near(r.x1-1.6,(r.z0+r.z1)/2);__oort.PL.x=q[0];__oort.PL.z=q[1];__look(r.x0,r.z0,-.3)});await shot(`${biz}-${f}-b`);
   await p.evaluate(()=>{const r=__EN.room,q=__near(r.x0+1.6,(r.z0+r.z1)/2);__oort.PL.x=q[0];__oort.PL.z=q[1];__look(r.x1,r.z0+1,-.3)});await shot(`${biz}-${f}-c`)}
  await p.evaluate(()=>__leave());console.log(' left',JSON.stringify(await p.evaluate(()=>({inside:__EN.inside()}))));
  await p.evaluate(nm=>{const L=__oort.lots.find(l=>l.name===nm),O=__oort,PL=O.PL,a=L.rot+.5,x=L.x+Math.sin(a)*15,z=L.z+Math.cos(a)*15;PL.x=x;PL.z=z;PL.y=O.hAt(x,z);PL.vy=0;const ey=L.y+L.storeys*1.75-(PL.y+1.68);O.setYaw(Math.atan2(-(L.x-x),-(L.z-z)),Math.atan2(ey,15))},name);await shot(biz+'-exterior')}
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API|URL scheme/.test(e)).slice(0,6)));await b.close()})().catch(e=>{console.error('FAIL',e.stack||e.message);process.exit(1)});
