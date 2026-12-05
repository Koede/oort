// Hanging Streets batch 7 visual review: a QA street of tower and hall clones on a flat open patch, decks on every level they carry
// (towers 1..f-1, two-storey halls a door deck on level 1 and a gable loft deck on level 2), links grown level by level through the real
// dense gate, connectors planned by the real uwconn plan (ladders between levels), then a Tidewrack pier tier (roof decks and rope bridges).
// Orbit burst: about 20 s of game time circling the cluster at three distances and heights, a frame every 1.5 s, plus a dusk frame.
// OORT_HTML = build. Frames: qa/shots/b7-<TAG>/NN-*.png
const {boot,begin}=require('./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=(process.env.OUT||__dirname+'/shots')+'/hs-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,1500);
let N=0;const shot=async n=>{await p.evaluate(()=>{for(const id of['qp'])if(document.getElementById(id))document.getElementById(id).hidden=true});await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${String(N++).padStart(2,'0')}-${n}.png`})};
const look=(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;const dx=tx-x,dz=tz-z;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
await p.evaluate(d=>{window.__QD=d},+(process.env.QD||70));
// sim to a town with a finished tower of 3+ storeys and a two-storey hall, then let the real frame loop bake their meshes (bake is sliced per frame)
await p.evaluate(()=>{const o=__oort,B=__BAL.BALC;OORT.clock.paused=true;let n=0;const ok=()=>o.lots.some(q=>q.done&&q.kind==='tower'&&B.floors(q)>=4)&&o.lots.some(q=>q.done&&q.kind==='hall'&&B.floors(q)>=2);
 while((OORT.clock.day<(window.__QD||45)||!ok()&&OORT.clock.day<200)&&n<6e6){o.sim(.25);n++}});
for(let i=0;i<40;i++){const ok=await p.evaluate(()=>{const B=__BAL.BALC;return __oort.lots.some(q=>q.done&&q.mesh&&q.kind==='tower'&&B.floors(q)>=4)&&__oort.lots.some(q=>q.done&&q.mesh&&q.kind==='hall'&&B.floors(q)>=2)});if(ok)break;await p.waitForTimeout(1500)}
const setup=await p.evaluate(()=>{const o=__oort,B=__BAL.BALC;OORT.clock.paused=true;let n=0;const ok=()=>o.lots.some(q=>q.done&&q.mesh&&q.kind==='tower'&&B.floors(q)>=4)&&o.lots.some(q=>q.done&&q.mesh&&q.kind==='hall'&&B.floors(q)>=2);while((OORT.clock.day<(window.__QD||45)||!ok()&&OORT.clock.day<200)&&n<6e6){o.sim(.25);n++}
 const Tw=o.lots.filter(q=>q.done&&q.mesh&&(q.kind==='tower')&&B.floors(q)>=3).sort((a,b)=>B.floors(b)-B.floors(a))[0],H=o.lots.find(q=>q.done&&q.mesh&&q.kind==='hall'&&B.floors(q)>=2);
 if(!Tw||!H)return{err:'need a 4+ floor tower and a two-storey hall',day:OORT.clock.day,lots:o.lots.map(q=>[q.kind,q.done,B.floors(q),!!q.mesh,!!q.im,!!q.kitDone,q.mesh&&q.mesh.visible])};const hA=o.hAt;
 let site=null;for(let r=20;r<260&&!site;r+=5)for(let a=0;a<6.28&&!site;a+=.3){const cx=H.x+Math.cos(a)*r,cz=H.z+Math.sin(a)*r;let lo=1e9,hi=-1e9,dry=true;
  for(let x=-24;x<=24;x+=3)for(let z=-14;z<=14;z+=3){const y=hA(cx+x,cz+z);lo=Math.min(lo,y);hi=Math.max(hi,y);if(dry&&!__UWC.free(cx+x,cz+z,.3))dry=false}if(!dry)continue;
  if(hi-lo<3&&lo>.3&&o.lots.every(q=>Math.hypot(q.x-cx,q.z-cz)>24))site=[cx,cz,hi]}
 if(!site)return{err:'no site'};
 const mk=(S,nm,x,z,rot)=>{const L=Object.assign({},S);L.x=site[0]+x;L.z=site[1]+z;L.y=site[2];L.rot=rot;L.name=nm;L.eid='qa-'+nm;L.builders=[];delete L.upDoor;delete L.balcony;
  L.b={x0:L.x-3,x1:L.x+3,z0:L.z-3,z1:L.z+3,off:false};const pv=new THREE.Group();pv.position.set(L.x,L.y-S.y,L.z);pv.rotation.y=rot-(S.rot||0);const m=S.mesh.clone();m.position.set(-S.x,0,-S.z);pv.add(m);S.mesh.parent.add(pv);L.mesh=pv;
  // the ring check reads world piece heights: move them with the clone
  L._ringLv=S._ringLv;o.lots.push(L);return L};
 // 2x3 grid of towers: row 0 faces +x, -x and -z (back half), row 1 is turned round so its back faces row 0: every deck has 2+ neighbours
 const r=B.dims(Tw).r,pitch=2*r+2*1.35+4,TT=[];
 for(let i=0;i<3;i++){TT.push(mk(Tw,'QA Tower A'+i,(i-1)*pitch,0,0));TT.push(mk(Tw,'QA Tower B'+i,(i-1)*pitch,-pitch,Math.PI))}
 const HA=null,HB=null;
 const made=[];const put=(L,face,lv)=>{const k=B.lotKey(L),ft=B.fit(L,face,k+'|'+face,lv);if(!ft)return;const rec=B.record(L,ft,{level:lv});rec.state='done';rec.prog=1;rec.bornT=OORT.clock.day-3;__BAL.list.push(rec);__BAL.draw(rec,1);made.push(rec.level+':'+rec.host)};
 for(const L of TT)for(const f of[12,14,16])put(L,f,1);
 __uw.sync();return{tower:Tw.name,floors:B.floors(Tw),ring:B.levels(TT[0]),hall:H.name,site,made}});
console.log(JSON.stringify(setup));if(setup.err){await b.close();return}
const [cx,cz,g0]=setup.site;const zc=cz;
await p.evaluate(()=>{__HSG.tune()});
const links=await p.evaluate(()=>{const out=[];for(let i=0;i<8;i++){const r=__UWL.linkNow(20,{});out.push((r||[]).length);for(const k of __UWL.links){k.state='done';k.prog=1;k.bornT=OORT.clock.day-20}__UWL.syncGraph&&__UWL.syncGraph();__UWL.sync()}
 const by={};for(const k of __UWL.links)by[k.level+':'+k.kind]=(by[k.level+':'+k.kind]||0)+1;return{rounds:out,by}});
console.log('links',JSON.stringify(links));
await p.evaluate(()=>{__uw.sync()});
const conns=await p.evaluate(()=>{const out=[];for(let i=0;i<10;i++){try{__UWC.dawnPlan({pop:300})}catch(e){out.push('err '+e.message);break}__UWC.finishNow();__uw.sync()}const by={};for(const r of __UWC.list)by[r.kind+' '+r.footLevel+'>'+r.level]=(by[r.kind+' '+r.footLevel+'>'+r.level]||0)+1;return{by,out}});console.log('connectors',JSON.stringify(conns));
const pre=await p.evaluate(()=>{window.__preMerge=1;return{bal:__BAL.list.filter(r=>r.state==='done').length}});
await look(cx+34,cz-6,g0+9,cx,cz-6,g0+4);await shot('pre-merge');const mg=await p.evaluate(()=>{__HSG.mergeDawn();return{pf:__HSG.platforms.map(x=>[x.id,x.ids.length,x.decks.length]),stats:__HSG.stats}});console.log('merge',JSON.stringify(mg));
// orbit burst (day): 13 frames over about 20 s of game time, three rings
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-11)>.3&&q++<80000)o.sim(.25)});
const ring=[[34,4],[24,9],[44,16]];let f=0;
for(let i=0;i<13;i++){const [d,h]=ring[i%3],an=i/13*6.283+.4,x=cx+Math.cos(an)*d,z=cz-6+Math.sin(an)*d;await p.evaluate(()=>{for(let k=0;k<6;k++)__oort.sim(.25)});
 const gy=await p.evaluate(([x,z])=>__oort.hAt(x,z),[x,z]);await look(x,z,gy+h,cx,cz-6,g0+6);await shot('orbit-'+i)}
await look(cx-34,cz-6,g0+9,cx,cz-6,g0+4);await shot('merged-low-west');await look(cx,cz-6,g0+22,cx,cz-6,g0+2);await shot('merged-top');await look(cx-8,cz-6,g0+3.9,cx+6,cz-6,g0+3.2);await shot('on-platform');
// strolls: put a civilian beside the cluster in a free evening slot and let the real wTick wrapper send them up and along the decks
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-18.6)>.2&&q++<80000)o.sim(.25)});
const st0=await p.evaluate(([cx,cz])=>{const RT=window.__RT;if(!RT)return{err:'no __RT'};const o=__oort;const B=__BAL.list.filter(r=>r.state==='done'&&/QA Tower A1/.test(r.house));const r=B[0];
 const cand=o.agents.filter(a=>RT.covers(a)&&!a.rt);if(!cand.length)return{err:'no civilian',n:o.agents.length};const a=cand[0];window.__sa=a;
 a.x=r.x+r.nx*4;a.z=r.z+r.nz*4;a.y=o.hAt(a.x,a.z);a.path=[];const R=RT.stOf(a);R.slot={act:'social',label:'Chat',why:'schedule'};R.L='P';R.go=0;R.hid=0;R.why='schedule';R.key=Math.floor(RT.refreshW().T*24-R.off);a.hswK=null;
 let ok=false;for(let i=0;i<60&&!ok;i++){a.hswK=null;R.key=1000+i;ok=__HSG.strollStart(a)}
 const adj=__HSG.adjacency();const tgt=__BAL.list.find(q=>q.state==='done'&&adj.has(q.id)&&q.id!==r.id);let diag=null;if(tgt){const pt=[tgt.x+tgt.nx*tgt.d/2,tgt.z+tgt.nz*tgt.d/2,tgt.y];const pp=__HSG.route(a,pt[0],pt[1],pt[2]);diag={plen:pp&&pp.length,deck:pp&&pp.filter(q=>q.length>4).length}}
 return{ok,diag,adj:adj.size,hour:OORT.clock.dayF*24,covers:RT.covers(a),slot:R.slot&&R.slot.act,hsw:a.hsw&&{kind:a.hsw.kind,n:a.hsw.pts.length},plen:a.path.length,deckWp:a.path.filter(q=>q.length>4).length}},[cx,cz]);
console.log('stroll start',JSON.stringify(st0));
if(st0.ok){const trace=[];for(let i=0;i<14;i++){await p.evaluate(()=>{for(let k=0;k<40;k++)__oort.sim(.25)});trace.push(await p.evaluate(()=>{const a=window.__sa;return[+a.x.toFixed(1),+a.z.toFixed(1),+a.y.toFixed(1),a.hsw?a.hsw.st+':'+a.hsw.i:'done']}));
  if(i%3===1){const a=trace[trace.length-1];await look(a[0]+5,a[1]+6,a[2]+2,a[0],a[1],a[2]+1);await shot('stroller-'+i)}}
 console.log('stroll trace',JSON.stringify(trace));console.log('stats',JSON.stringify(await p.evaluate(()=>__HSG.stats)))}
// dusk
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-19.4)>.3&&q++<80000)o.sim(.25)});
await look(cx+30,cz+12,g0+8,cx,cz-6,g0+4);await shot('dusk-cluster')
const perf=await p.evaluate(()=>({calls:window.__R&&__R.info.render.calls,tris:window.__R&&__R.info.render.triangles,balViews:__BAL.views,uwlViews:__UWL.views,uwcViews:__UWC.views,twu:__TWU&&__TWU.meshes,upw:__uw.UPW.stats()}));
console.log('perf',JSON.stringify(perf));
console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::/.test(e)).slice(0,5)));
await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
