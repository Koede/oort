// Hanging Streets batch 3 visual review: a QA street of four hall clones (two-storey, the only balcony-eligible buildings today) on a flat open patch:
// A and B face each other across a 4 m lane (plank bridge), A, C, D stand side by side on one frontage (gallery runs, a chain of three).
// 1. build the street, balconies done; 2. one bridge as a real site: borrowed builders carry beams from the sawpit and set them; 3. finish all,
// one household gate; 4. a placeholder stair (batch 4 builds the real ones) so walkers can go up; walkers cross both ways (crowd spacing);
// 5. orbit from the Floor at 3 distances, views from the bridge and the gallery, dusk (lanterns, gates shut). Frames: qa/shots/uwl-<TAG>/NN-*.png
const {boot,begin}=require('./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=(process.env.OUT||__dirname+'/shots')+'/uwl-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,1500);
const adv=(h)=>p.evaluate(h=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-h)>.3&&q++<60000)o.sim(.25)},h);
const setup=await p.evaluate(()=>{const o=__oort;OORT.clock.paused=true;let n=0;while(OORT.clock.day<(window.__QD||60)&&n<2e6){o.sim(.25);n++}
 const H=o.lots.find(q=>q.done&&__BAL.BALC.floors(q)>=2&&q.mesh&&__BAL.BALC.dims(q));if(!H)return{err:'no hall',lots:o.lots.map(q=>[q.kind,q.done,__BAL.BALC.floors(q),!!q.mesh])};const hA=__uw.hAt;
 // a flat open patch: 30 x 30 m, under .5 m of relief, no lot within 24 m, dry
 let site=null;for(let r=30;r<160&&!site;r+=6)for(let a=0;a<6.28&&!site;a+=.35){const cx=H.x+Math.cos(a)*r,cz=H.z+Math.sin(a)*r;let lo=1e9,hi=-1e9;
  for(let x=-15;x<=15;x+=3)for(let z=-15;z<=15;z+=3){const y=hA(cx+x,cz+z);lo=Math.min(lo,y);hi=Math.max(hi,y)}
  if(hi-lo<.5&&lo>.3&&o.lots.every(q=>Math.hypot(q.x-cx,q.z-cz)>24))site=[cx,cz,hi]}
 if(!site)return{err:'no site'};const rot=H.rot,cr=Math.cos(rot),sr=Math.sin(rot),W=(x,z)=>[site[0]+x*cr+z*sr,site[1]-x*sr+z*cr];
 const mk=(nm,lx,lz,dr)=>{const L=Object.assign({},H);const p=W(lx,lz);L.x=p[0];L.z=p[1];L.y=site[2];L.rot=rot+dr;L.name=nm;L.eid='qa-'+nm;L.builders=[];delete L.upDoor;delete L.balcony;
  L.b={x0:L.x-3,x1:L.x+3,z0:L.z-3,z1:L.z+3,off:false};const pv=new THREE.Group();pv.position.set(L.x,L.y-H.y,L.z);pv.rotation.y=dr;const m=H.mesh.clone();m.position.set(-H.x,0,-H.z);pv.add(m);H.mesh.parent.add(pv);L.mesh=pv;o.lots.push(L);return L};
 // A at the origin; B across the lane behind A (its back faces A's back); C and D on A's frontage
 const A=mk('Test Hall A',0,0,0),Bh=mk('Test Hall B',0,-(6+2*1.35+4),Math.PI),Ch=mk('Test Hall C',8.4,0,0),D=mk('Test Hall D',16.8,0,0);
 const out=[];for(const L of[A,Bh,Ch,D]){const k=__BAL.BALC.lotKey(L),ft=__BAL.BALC.fit(L,1,k+'|1');if(!ft){out.push(null);continue}const r=__BAL.BALC.record(L,ft);r.state='done';r.prog=1;r.bornT=OORT.clock.day-2;__BAL.list.push(r);__BAL.draw(r,1);out.push(r.id)}
 const c=__UWL.S.candidates(__BAL.list,{tread:()=>40,clear:__UWL.clear});
 return{hall:H.name,site,bal:out,cand:c.map(q=>[q.A.house,q.B.house,q.g.kind,+q.g.len.toFixed(2)])}});
console.log(JSON.stringify(setup));if(setup.err){await b.close();return}
// 2. the bridge as a real site, built by borrowed builders in work hours
await adv(9);
const site=await p.evaluate(()=>{const S=__UWL.S,c=S.candidates(__BAL.list,{tread:()=>40,clear:__UWL.clear}).find(q=>q.g.kind==='plank');const k=S.record(c.A,c.B,c.g,c.pid);S.links.push(k);S.load(S.save());const kk=S.get(k.id);__UWL.draw(kk,1);__oort.ST?0:0;return{id:kk.id,beams:kk.beams,len:kk.len}});
console.log('site',JSON.stringify(site));
const st=await p.evaluate(id=>{const o=__oort,k=__UWL.S.get(id);let q=0,log=[];const t0=OORT.clock.T||0;
 while(k.prog<.45&&q++<120000){o.sim(.25);if(q%4000===0)log.push([+(OORT.clock.dayF*24).toFixed(1),+k.prog.toFixed(2),__UWL.crewOf(k).map(a=>a.uwlSt).join('/')])}
 return{prog:k.prog,steps:q,log:log.slice(-12),crew:__UWL.crewOf(k).map(a=>[a.name,a.uwlSt,+a.x.toFixed(1),+a.z.toFixed(1),+a.y.toFixed(1)])}},site.id);
console.log('build',JSON.stringify(st));
const ctr=await p.evaluate(id=>{const k=__UWL.S.get(id);const c=__UWL.UWL.along(k,.5);return c},site.id);
const look=async(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const PL=__uw.PL;for(let it=0;it<40;it++){const Q=__oort.lots.find(q=>q.b&&x>q.b.x0-1.2&&x<q.b.x1+1.2&&z>q.b.z0-1.2&&z<q.b.z1+1.2&&y<q.y+1.5);if(!Q)break;const dx=x-tx,dz=z-tz,l=Math.hypot(dx,dz)||1;x+=dx/l*.8;z+=dz/l*.8;y=Math.max(y,__uw.hAt(x,z))}PL.x=x;PL.z=z;PL.y=y;PL.vy=0;const dx=tx-x,dz=tz-z;__uw.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
const hA=(x,z)=>p.evaluate(([x,z])=>__uw.hAt(x,z),[x,z]);
let n=0;const shot=async t=>{await p.evaluate(()=>{for(const id of['qp','say'])if(document.getElementById(id))document.getElementById(id).hidden=true});await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${String(n++).padStart(2,'0')}-${t}.png`})};
// builders at work: two angles, follow the crew
for(const a of[.6,2.4]){await p.evaluate(()=>{for(let i=0;i<24;i++)__oort.sim(.25)});const x=ctr[0]+Math.cos(a)*9,z=ctr[2]+Math.sin(a)*9;await look(x,z,await hA(x,z),ctr[0],ctr[2],ctr[1]-.5);await shot('site-'+a)}
// 3. finish everything; the gallery chain; one household gate
const fin=await p.evaluate(id=>{const S=__UWL.S,k=S.get(id);for(const a of __UWL.crewOf(k))__UWL.release(a);S.set(k,k.beams);__UWL.linkNow(4,{});for(const q of S.links)if(q.state!=='done'){S.set(q,q.beams)}
 S.links[0].gateA=true;__UWL.syncGraph();__UWL.sync();for(const r of __BAL.list)__BAL.draw(r,1);
 return{links:S.links.map(q=>[q.kind,q.state,+q.len.toFixed(2),q.a,q.b]),chains:S.chains(),N:__uw.UPW.stats()}},site.id);
console.log('finished',JSON.stringify(fin));
// 4. a placeholder stair up to A's deck (batch 4 will grow real ones), then walkers cross the bridge and walk the gallery both ways
const cross=await p.evaluate(()=>{const U=__uw,UPW=U.UPW,S=__UWL.S,L=__BAL.list,A=L.find(r=>r.house==='qa-Test Hall A'),Bb=L.find(r=>r.house==='qa-Test Hall B'),D=L.find(r=>r.house==='qa-Test Hall D');
 const e=[A.x+A.tx*(A.w/2+.2)+A.nx*.7,A.z+A.tz*(A.w/2+.2)+A.nz*.7];// beside A's deck end? use a stair running along the facade from the far side
 const s0=[A.x-A.tx*(A.w/2+4.5)+A.nx*.67,A.z-A.tz*(A.w/2+4.5)+A.nz*.67],s1=[A.x-A.tx*(A.w/2)+A.nx*.67,A.z-A.tz*(A.w/2)+A.nz*.67];
 UPW.connector({id:'qa:stairA',kind:'stair',level:1,pts:[[s0[0],s0[1],U.hAt(s0[0],s0[1])],[s1[0],s1[1],A.y]]});
 const s2=[Bb.x-Bb.tx*(Bb.w/2+4.5)+Bb.nx*.67,Bb.z-Bb.tz*(Bb.w/2+4.5)+Bb.nz*.67],s3=[Bb.x-Bb.tx*(Bb.w/2)+Bb.nx*.67,Bb.z-Bb.tz*(Bb.w/2)+Bb.nz*.67];
 UPW.connector({id:'qa:stairB',kind:'stair',level:1,pts:[[s2[0],s2[1],U.hAt(s2[0],s2[1])],[s3[0],s3[1],Bb.y]]});U.sync();
 const pool=U.agents.filter(a=>!a.child&&!a.uwl&&a.cls!=='seer'&&a.cls!=='guide').slice(0,10);const sent=[];
 pool.forEach((a,i)=>{const fromA=i%2===0,st=fromA?s0:s2,g=fromA?Bb:A;a.x=st[0]+(i%3)*.5-.5;a.z=st[1]+((i>>1)%2)*.4;a.y=U.hAt(a.x,a.z);a.lyr=0;a.air=0;a.st='uwlqa';a.job0=a.job;a.uwlQA=1;
  a.path=U.route(a,g.x+g.nx*g.d/2,g.z+g.nz*g.d/2,g.y);sent.push(a.path.length)});
 window.__qaPool=pool;return{sent,N:UPW.stats()}});
console.log('cross',JSON.stringify(cross));
// crowd metric: closest pair of people on the Overwalk over 40 s of game time
const minGap=async(secs)=>p.evaluate(secs=>{let m=1e9,on=0,close=0,pairs=0,arrived=0;for(let i=0;i<secs*8;i++){__oort.sim(.125);const up=__oort.agents.filter(a=>a.lyr&&a.mv);on=Math.max(on,up.length);for(let x=0;x<up.length;x++)for(let y=x+1;y<up.length;y++){if(Math.abs(up[x].y-up[y].y)>.6)continue;const d=Math.hypot(up[x].x-up[y].x,up[x].z-up[y].z);pairs++;if(d<.45)close++;if(d<m)m=d}}arrived=window.__qaPool.filter(a=>!a.path.length).length;return{minMoving:+m.toFixed(2),closeSamples:close,pairSamples:pairs,maxUp:on,arrived}},secs);
const g1=await minGap(30);console.log('crowd 30 s, spacing on',JSON.stringify(g1));
const resend=()=>p.evaluate(off=>{__UWL.UWL.CFG.look=off?0:1.25;const U=__uw,L=__BAL.list,A=L.find(r=>r.house==='qa-Test Hall A'),Bb=L.find(r=>r.house==='qa-Test Hall B');
 const st=U.UPW.conns;const a0=st.get('qa:stairA').pts[0],b0=st.get('qa:stairB').pts[0];window.__qaPool.forEach((a,i)=>{const fromA=i%2===0,s=fromA?a0:b0,g=fromA?Bb:A;a.x=s[0]+(i%3)*.5-.5;a.z=s[1]+((i>>1)%2)*.4;a.y=U.hAt(a.x,a.z);a.lyr=0;a.air=0;a.path=U.route(a,g.x+g.nx*g.d/2,g.z+g.nz*g.d/2,g.y)})},0);
const resendOff=()=>p.evaluate(()=>{__UWL.UWL.CFG.look=0;const U=__uw,L=__BAL.list,A=L.find(r=>r.house==='qa-Test Hall A'),Bb=L.find(r=>r.house==='qa-Test Hall B');
 const st=U.UPW.conns;const a0=st.get('qa:stairA').pts[0],b0=st.get('qa:stairB').pts[0];window.__qaPool.forEach((a,i)=>{const fromA=i%2===0,s=fromA?a0:b0,g=fromA?Bb:A;a.x=s[0]+(i%3)*.5-.5;a.z=s[1]+((i>>1)%2)*.4;a.y=U.hAt(a.x,a.z);a.lyr=0;a.air=0;a.path=U.route(a,g.x+g.nx*g.d/2,g.z+g.nz*g.d/2,g.y)})});
await resendOff();const g0=await minGap(30);console.log('crowd 30 s, spacing OFF',JSON.stringify(g0));await resend();
await adv(12);await resend();await p.evaluate(()=>{for(let i=0;i<40;i++)__oort.sim(.25)});
const sc=await p.evaluate(()=>{const L=__BAL.list,A=L.find(r=>r.house==='qa-Test Hall A'),C=L.find(r=>r.house==='qa-Test Hall C');return{x:A.x+A.nx*3.35+A.tx*3,z:A.z+A.nz*3.35+A.tz*3,y:A.y}});
// orbit: the street is a lane between hall rows, so the camera circles through the two open ends of the lane (A's tangent axis), 3 distances, 5 angles
const ax=await p.evaluate(()=>{const A=__BAL.list.find(r=>r.house==='qa-Test Hall A');return[A.tx,A.tz]});
for(const [r,end] of [[10,1],[15,-1],[21,1],[13,-1]])for(const da of[-.5,-.25,0,.25,.5]){if(da===0&&r===15)await resend();await p.evaluate(()=>{for(let i=0;i<6;i++)__oort.sim(.25)});
 const base=Math.atan2(ax[1]*end,ax[0]*end)+da,x=sc.x+Math.cos(base)*r,z=sc.z+Math.sin(base)*r;await look(x,z,await hA(x,z),sc.x,sc.z,sc.y-.6);await shot('lane-r'+r+(end>0?'e':'w'))}

const V=await p.evaluate(()=>{const S=__UWL.S,b=S.links.find(k=>k.kind==='plank'),g=S.links.find(k=>k.kind==='gallery');const A=__UWL.UWL.along;return{b0:b.ea,b1:b.eb,g0:g.ea,g1:g.eb,bm:A(b,.5)}});
await look(V.b0[0],V.b0[2],V.b0[1],V.b1[0],V.b1[2],V.b1[1]+.3);await shot('on-bridge');
await look(V.bm[0],V.bm[2],V.bm[1],V.bm[0]+3,V.bm[2]+3,V.bm[1]-3.5);await shot('bridge-down');
await look(V.g0[0],V.g0[2],V.g0[1],V.g1[0],V.g1[2],V.g1[1]+.2);await shot('on-gallery');
{const q=await p.evaluate(()=>{const b=__UWL.S.links.find(k=>k.kind==='plank'),c=__UWL.UWL.along(b,.5),a=b.ea,e=b.eb,l=Math.hypot(e[0]-a[0],e[2]-a[2]),px=-(e[2]-a[2])/l,pz=(e[0]-a[0])/l;return[c[0]+px*7,c[2]+pz*7]});await look(q[0],q[1],await hA(q[0],q[1]),V.bm[0],V.bm[2],V.bm[1]+.2);await shot('lane-under-bridge')}
// player walks from balcony A onto the bridge: holding W from A's deck
const walk=await p.evaluate(()=>{const S=__UWL.S,b=S.links.find(k=>k.kind==='plank');const PL=__uw.PL;const w=b.walk;PL.x=w[0][0];PL.z=w[0][1];PL.y=w[0][2];PL.vy=0;const dx=w[1][0]-w[0][0],dz=w[1][1]-w[0][1];__uw.setYaw(Math.atan2(-dx,-dz),0);OORT.clock.paused=false;return{from:[+PL.x.toFixed(2),+PL.z.toFixed(2)],to:[+w[3][0].toFixed(2),+w[3][1].toFixed(2)]}});
await p.keyboard.down('KeyW');const trace=[];for(let i=0;i<12;i++){await p.waitForTimeout(300);trace.push(await p.evaluate(()=>{const PL=__uw.PL;return[+PL.x.toFixed(2),+PL.z.toFixed(2),+PL.y.toFixed(2),__UWL.onLink(PL.x,PL.z,PL.y)?1:0]}))}await p.keyboard.up('KeyW');console.log('trace',JSON.stringify(trace));await p.waitForTimeout(400);
const pw=await p.evaluate(()=>{const PL=__uw.PL;OORT.clock.paused=true;return{x:+PL.x.toFixed(2),z:+PL.z.toFixed(2),y:+PL.y.toFixed(2),onB:!!__BAL.B.at(PL.x,PL.z,PL.y)}});console.log('player walk',JSON.stringify(walk),'->',JSON.stringify(pw));await shot('player-walked');
await adv(18.6);await look(sc.x+12,sc.z-8,await hA(sc.x+12,sc.z-8),sc.x,sc.z,sc.y);await shot('dusk');
await look(V.g0[0],V.g0[2],V.g0[1],V.g1[0],V.g1[2],V.g1[1]+.2);await shot('dusk-gallery');
await adv(22.5);const gt=await p.evaluate(()=>({shut:__UWL.gateShut(),closed:__UWL.S.links.filter(k=>__uw.UPW.decks.get('lk:'+k.id)&&__uw.UPW.decks.get('lk:'+k.id).closed).length}));console.log('night gates',JSON.stringify(gt));
{const b=await p.evaluate(()=>{const k=__UWL.S.links.find(k=>k.kind==='plank');return k.walk});await look(b[4][0],b[4][1],b[4][2],b[0][0],b[0][1],b[0][2]+.5);await shot('night-gate-shut')}
console.log('frames',n,'errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts|net::|Fetch API/.test(e)).slice(0,5)));await b.close()})();
