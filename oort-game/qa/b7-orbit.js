// Hanging Streets batch 7 visual review: a QA street of tower and hall clones on a flat open patch, decks on every level they carry
// (towers 1..f-1, two-storey halls a door deck on level 1 and a gable loft deck on level 2), links grown level by level through the real
// dense gate, connectors planned by the real uwconn plan (ladders between levels), then a Tidewrack pier tier (roof decks and rope bridges).
// Orbit burst: about 20 s of game time circling the cluster at three distances and heights, a frame every 1.5 s, plus a dusk frame.
// OORT_HTML = build. Frames: qa/shots/b7-<TAG>/NN-*.png
const {boot,begin}=require('./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=(process.env.OUT||__dirname+'/shots')+'/b7-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,1500);
let N=0;const shot=async n=>{await p.keyboard.press('Escape');await p.evaluate(()=>{for(const id of['qp'])if(document.getElementById(id))document.getElementById(id).hidden=true});await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${String(N++).padStart(2,'0')}-${n}.png`})};
const look=(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;const dx=tx-x,dz=tz-z;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
await p.evaluate(d=>{window.__QD=d},+(process.env.QD||70));
// sim to a town with a finished tower of 3+ storeys and a two-storey hall, then let the real frame loop bake their meshes (bake is sliced per frame)
await p.evaluate(()=>{const o=__oort,B=__BAL.BALC;OORT.clock.paused=true;let n=0;const ok=()=>o.lots.some(q=>q.done&&q.kind==='tower'&&B.floors(q)>=4)&&o.lots.some(q=>q.done&&q.kind==='hall'&&B.floors(q)>=2);
 while((OORT.clock.day<(window.__QD||45)||!ok()&&OORT.clock.day<200)&&n<6e6){o.sim(.25);n++}});
for(let i=0;i<40;i++){const ok=await p.evaluate(()=>{const B=__BAL.BALC;return __oort.lots.some(q=>q.done&&q.mesh&&q.kind==='tower'&&B.floors(q)>=4)&&__oort.lots.some(q=>q.done&&q.mesh&&q.kind==='hall'&&B.floors(q)>=2)});if(ok)break;await p.waitForTimeout(1500)}
const setup=await p.evaluate(()=>{const o=__oort,B=__BAL.BALC;OORT.clock.paused=true;let n=0;const ok=()=>o.lots.some(q=>q.done&&q.mesh&&q.kind==='tower'&&B.floors(q)>=4)&&o.lots.some(q=>q.done&&q.mesh&&q.kind==='hall'&&B.floors(q)>=2);while((OORT.clock.day<(window.__QD||45)||!ok()&&OORT.clock.day<200)&&n<6e6){o.sim(.25);n++}
 const Tw=o.lots.filter(q=>q.done&&q.mesh&&(q.kind==='tower')&&B.floors(q)>=3).sort((a,b)=>B.floors(b)-B.floors(a))[0],H=o.lots.find(q=>q.done&&q.mesh&&q.kind==='hall'&&B.floors(q)>=2);
 if(!Tw||!H)return{err:'need a 4+ floor tower and a two-storey hall',day:OORT.clock.day,lots:o.lots.map(q=>[q.kind,q.done,B.floors(q),!!q.mesh,!!q.im,!!q.kitDone,q.mesh&&q.mesh.visible])};const hA=o.hAt;
 let site=null;for(let r=30;r<200&&!site;r+=6)for(let a=0;a<6.28&&!site;a+=.3){const cx=H.x+Math.cos(a)*r,cz=H.z+Math.sin(a)*r;let lo=1e9,hi=-1e9,dry=true;
  for(let x=-24;x<=24;x+=3)for(let z=-14;z<=14;z+=3){const y=hA(cx+x,cz+z);lo=Math.min(lo,y);hi=Math.max(hi,y);if(dry&&!__UWC.free(cx+x,cz+z,.3))dry=false}if(!dry)continue;
  if(hi-lo<.8&&lo>.3&&o.lots.every(q=>Math.hypot(q.x-cx,q.z-cz)>30))site=[cx,cz,hi]}
 if(!site)return{err:'no site'};
 const mk=(S,nm,x,z,rot)=>{const L=Object.assign({},S);L.x=site[0]+x;L.z=site[1]+z;L.y=site[2];L.rot=rot;L.name=nm;L.eid='qa-'+nm;L.builders=[];delete L.upDoor;delete L.balcony;
  L.b={x0:L.x-3,x1:L.x+3,z0:L.z-3,z1:L.z+3,off:false};const pv=new THREE.Group();pv.position.set(L.x,L.y-S.y,L.z);pv.rotation.y=rot-(S.rot||0);const m=S.mesh.clone();m.position.set(-S.x,0,-S.z);pv.add(m);S.mesh.parent.add(pv);L.mesh=pv;
  // the ring check reads world piece heights: move them with the clone
  L._ringLv=S._ringLv;o.lots.push(L);return L};
 // three tower pairs face each other across an east-west lane (face 14 = local -z, so a tower turned by PI faces back), a two-storey hall pair gable to gable
 const r=B.dims(Tw).r,gap=2*r+2*1.35+3.6,TT=[];
 for(let i=0;i<3;i++){TT.push(mk(Tw,'QA Tower N'+i,-14+i*10,-gap/2,Math.PI));TT.push(mk(Tw,'QA Tower S'+i,-14+i*10,gap/2,0))}
 const hw=B.dims(H).hw,hg=2*hw+2*1.35+4;const HA=mk(H,'QA Hall W',17-hg/2,0,0),HB=mk(H,'QA Hall E',17+hg/2,0,Math.PI);
 const made=[];const put=(L,face,lv)=>{const k=B.lotKey(L),ft=B.fit(L,face,k+'|'+face,lv);if(!ft)return;const rec=B.record(L,ft,{level:lv});rec.state='done';rec.prog=1;rec.bornT=OORT.clock.day-3;__BAL.list.push(rec);__BAL.draw(rec,1);made.push(rec.level+':'+rec.host)};
 for(const L of TT)for(const lv of B.levels(L))put(L,14,lv);
 for(const L of[HA,HB])for(const lv of B.levels(L))put(L,2,lv);
 __uw.sync();return{tower:Tw.name,floors:B.floors(Tw),ring:B.levels(TT[0]),hall:H.name,site,made}});
console.log(JSON.stringify(setup));if(setup.err){await b.close();return}
const [cx,cz,g0]=setup.site;
// links, level by level through the real candidates and dense gate
const links=await p.evaluate(()=>{const out=[];for(let i=0;i<6;i++){const r=__UWL.linkNow(20,{});out.push((r||[]).length);for(const k of __UWL.links){k.state='done';k.prog=1;k.bornT=OORT.clock.day-2}__UWL.sync&&__UWL.sync();__UWL.syncGraph&&__UWL.syncGraph();__uw.sync()}
 const by={};for(const k of __UWL.links)by[k.level+':'+k.kind]=(by[k.level+':'+k.kind]||0)+1;return{rounds:out,by}});
console.log('links',JSON.stringify(links));
// connectors: the real plan, finished at once, a few rounds so each level can be reached in turn
const conns=await p.evaluate(()=>{const out=[];for(let i=0;i<10;i++){try{__UWC.dawnPlan({pop:300})}catch(e){out.push('err '+e.message);break}__UWC.finishNow();__uw.sync()}
 const by={};for(const r of __UWC.list)by[r.kind+' '+r.footLevel+'>'+r.level]=(by[r.kind+' '+r.footLevel+'>'+r.level]||0)+1;
 const st=__uw.UPW.stats();return{by,st}});
console.log('connectors',JSON.stringify(conns));
// reachability: can a walker on the Floor reach each level's nodes?
const reach=await p.evaluate(()=>{const UPW=__uw.UPW,S=UPW.st,NC=S.P.length,seen=new Set(),q=[];for(const c of S.portCells){q.push(c)}for(const c of q.splice(0))seen.add(c),q.push(c);
 while(q.length){const s=q.pop();for(let e=s<NC?S.P[s]:S.H[s-NC];e>=0;e=S.EN[e]){const t=S.ET[e];if(S.EC[e*4]>=1e8||seen.has(t))continue;seen.add(t);q.push(t)}}
 const per={};for(let k=0;k<S.N;k++){const l=S.L[k];per[l]=per[l]||[0,0];per[l][0]++;if(seen.has(NC+k))per[l][1]++}return per});
console.log('nodes per level [all, reachable from the Floor]',JSON.stringify(reach));
// orbit burst (day): 13 frames over about 20 s of game time, three rings
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-11)>.3&&q++<80000)o.sim(.25)});
const ring=[[34,4],[24,9],[44,16]];let f=0;
for(let i=0;i<13;i++){const [d,h]=ring[i%3],an=i/13*6.283+.4,x=cx+Math.cos(an)*d,z=cz+Math.sin(an)*d;await p.evaluate(()=>{for(let k=0;k<6;k++)__oort.sim(.25)});
 const gy=await p.evaluate(([x,z])=>__oort.hAt(x,z),[x,z]);await look(x,z,gy+h,cx,cz,g0+8);await shot('orbit-'+i)}
// on the decks: level 1 and level 3 views along the lane
const deckViews=await p.evaluate(()=>__BAL.list.filter(r=>/^qa-QA Tower N1/.test(r.house)&&r.state==='done').map(r=>[r.level,r.x,r.z,r.y,r.nx,r.nz]));
for(const [lv,x,z,y,nx,nz] of deckViews.filter(v=>v[0]===1||v[0]===3)){await look(x+nx*.8,z+nz*.8,y,x+nx*8+6,z+nz*8,y-1.5);await shot('on-deck-L'+lv)}
for(const [h,nm] of[[1.5,'lane-end-floor'],[8,'lane-end-high'],[14,'lane-end-top']]){await look(cx-30,cz,g0+h,cx,cz,g0+7);await shot(nm)}
// pier tier
const pier=await p.evaluate(()=>{if(!window.__TWU||typeof SHANTY==='undefined'&&!window.__DK)return{err:'no pier tier'};const SH=window.__DK&&__DK.SH;if(!SH)return{err:'no SHANTY handle'};
 let added=0;for(let i=0;i<14&&SH.freePlots().length;i++){if(SH.addShack(['S1','S2','S3','S5','S2','S6','S1','S8'][i%8]))added++}for(let i=0;i<4;i++)SH.dawn();
 const o=__TWU.now(12);return{added,shacks:SH.shacks.length,o,decks:__TWU.decks.length,bridges:__TWU.bridges.length,meshes:__TWU.meshes,d0:__TWU.decks[0]}});
console.log('pier',JSON.stringify(pier));
if(!pier.err&&pier.decks){const d0=pier.d0;for(const [an,dd,h] of[[2.6,14,2],[1.6,20,6],[3.6,11,1.5],[.6,16,4]]){const x=d0.x+Math.sin(an)*dd,z=d0.z+Math.cos(an)*dd;await look(x,z,Math.max(-10.4,await p.evaluate(([x,z])=>__oort.hAt(x,z),[x,z]))+h,d0.x,d0.z,d0.y);await shot('pier-'+an)}
 await look(d0.x,d0.z,d0.y,d0.x+8,d0.z+2,d0.y-1);await shot('pier-on-deck')}
// dusk
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-19.4)>.3&&q++<80000)o.sim(.25)});
await look(cx+30,cz+18,g0+8,cx,cz,g0+8);await shot('dusk-cluster');if(!pier.err&&pier.decks){const d0=pier.d0;await look(d0.x+12,d0.z+10,-6,d0.x,d0.z,d0.y);await shot('dusk-pier')}
const perf=await p.evaluate(()=>({calls:window.__R&&__R.info.render.calls,tris:window.__R&&__R.info.render.triangles,balViews:__BAL.views,uwlViews:__UWL.views,uwcViews:__UWC.views,twu:__TWU&&__TWU.meshes,upw:__uw.UPW.stats()}));
console.log('perf',JSON.stringify(perf));
console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::/.test(e)).slice(0,5)));
await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
