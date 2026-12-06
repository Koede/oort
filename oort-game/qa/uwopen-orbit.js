// Hanging Streets batch 5 visual review and checks: air and light on a QA street of hall clones (the only balcony-eligible buildings today).
// Street: A, C, D, E, F side by side on one frontage (a gallery chain of 5 balconies, 36 m), B across a 4 m lane from A (a plank bridge), and a
// second frontage G, H close behind to test the cover and sun gate. Env: OORT_HTML, THREE, TAG, OUT, QD.
const L=require(process.env.QALIB||'/mnt/project-files/oort-game/qa/lib');const {boot,begin}=L;const fs=require('fs');
const TAG=process.env.TAG||'v1',dir=(process.env.OUT||__dirname+'/shots')+'/uwo-'+TAG;fs.mkdirSync(dir,{recursive:true});
const rows=[];const T=(id,name,pass,detail)=>{rows.push({id,name,pass:!!pass,detail});console.log((pass?'PASS ':'FAIL ')+id+' '+name+(detail?' :: '+detail:''))};
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,1500);
const adv=(h)=>p.evaluate(h=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-h)>.3&&q++<60000)o.sim(.25)},h);
const setup=await p.evaluate(()=>{const o=__oort;OORT.clock.paused=true;let n=0;while(OORT.clock.day<(window.__QD||40)&&n<2e6){o.sim(.25);n++}
 const H=o.lots.find(q=>q.done&&__BAL.BALC.floors(q)>=2&&q.mesh&&__BAL.BALC.dims(q));if(!H)return{err:'no hall'};const hA=__uw.hAt;
 let site=null;for(let r=30;r<200&&!site;r+=6)for(let a=0;a<6.28&&!site;a+=.35){const cx=H.x+Math.cos(a)*r,cz=H.z+Math.sin(a)*r;let lo=1e9,hi=-1e9;
  for(let x=-22;x<=22;x+=3)for(let z=-22;z<=22;z+=3){const y=hA(cx+x,cz+z);lo=Math.min(lo,y);hi=Math.max(hi,y)}
  if(hi-lo<.6&&lo>.3&&o.lots.every(q=>Math.hypot(q.x-cx,q.z-cz)>34))site=[cx,cz,hi]}
 if(!site)return{err:'no site'};const rot=H.rot,cr=Math.cos(rot),sr=Math.sin(rot),W=(x,z)=>[site[0]+x*cr+z*sr,site[1]-x*sr+z*cr];
 const mk=(nm,lx,lz,dr)=>{const L=Object.assign({},H);const p=W(lx,lz);L.x=p[0];L.z=p[1];L.y=site[2];L.rot=rot+dr;L.name=nm;L.eid='qa-'+nm;L.builders=[];delete L.upDoor;delete L.balcony;
  L.b={x0:L.x-3,x1:L.x+3,z0:L.z-3,z1:L.z+3,off:false};const pv=new THREE.Group();pv.position.set(L.x,L.y-H.y,L.z);pv.rotation.y=dr;const m=H.mesh.clone();m.position.set(-H.x,0,-H.z);pv.add(m);H.mesh.parent.add(pv);L.mesh=pv;o.lots.push(L);return L};
 const hs=[mk('A',0,0,0),mk('B',0,-(6+2*1.35+4),Math.PI),mk('C',8.4,0,0),mk('D',16.8,0,0),mk('E',25.2,0,0),mk('F',33.6,0,0)];
 const out=[];for(const L of hs){const k=__BAL.BALC.lotKey(L),ft=__BAL.BALC.fit(L,1,k+'|1');if(!ft){out.push(null);continue}const r=__BAL.BALC.record(L,ft);r.state='done';r.prog=1;r.bornT=OORT.clock.day-2;__BAL.list.push(r);__BAL.draw(r,1);out.push(r.id)}
 return{hall:H.name,site,bal:out}});
console.log(JSON.stringify(setup));if(setup.err){await b.close();process.exit(2)}
T('S1','six balconies stand',setup.bal.filter(Boolean).length===6,JSON.stringify(setup.bal));
// before any link: candidates and the gate
const c0=await p.evaluate(()=>{const S=__UWL.S;const all=S.candidates(__BAL.list,{tread:()=>40,clear:null}),gated=S.candidates(__BAL.list,{tread:()=>40,clear:__UWL.clear});
 return{all:all.map(q=>q.g.kind+':'+q.g.len.toFixed(1)),gated:gated.length,veto:__UWO.veto,last:__UWO.lastVeto}});
console.log('candidates',JSON.stringify(c0));
T('C1','the gate lets the QA street through while it is empty',c0.gated>=4,'ungated '+c0.all.length+' gated '+c0.gated+' veto '+JSON.stringify(c0.veto));
// finish every link, plan airwells
const fin=await p.evaluate(()=>{const S=__UWL.S;__UWL.linkNow(12,{});for(const q of S.links)if(q.state!=='done')S.set(q,q.beams);__UWL.syncGraph();__UWL.sync();for(const r of __BAL.list)__BAL.draw(r,1);
 const add=__UWO.airNow();return{links:S.links.map(q=>[q.kind,q.state,+q.len.toFixed(2),q.id]),air:add,chains:S.chains().length}});
console.log('finished',JSON.stringify(fin));
const gl=fin.links.filter(q=>q[0]==='gallery');const bw=await p.evaluate(()=>__BAL.list.filter(r=>/^qa-[ACDEF]$/.test(r.house)).reduce((s,r)=>s+r.w,0));const tot=gl.reduce((s,q)=>s+q[2],0)+bw;
T('A1','airwells: one per 12 m of continuous gallery',fin.air.length===Math.floor(tot/12)&&fin.air.length>=1,'chain '+tot.toFixed(1)+' m, airwells '+fin.air.length);
// pieces: open bays lose lane-side planks, keep walkway; airwell leaves a catwalk
const pc=await p.evaluate(()=>{const UW=__UWL.UWL,res=[];for(const k of __UWL.S.links.filter(k=>k.kind==='gallery')){const all=UW.pieces(k,{age:0,groundY:()=>0}),f=__UWO.UWO.frame(k),a=k.ea,cl=__UWO.UWO.classes(k,__UWO.air.has(k.id)),segs=cl.length;
  let outer=0,inner=0,slats=0,ropes=0,openOuter=0,airInner=0;for(const p of all){const dx=p.x-a[0],dz=p.z-a[2],u=(dx*f.sx+dz*f.sz)/f.l,v=dx*f.px+dz*f.pz,c=cl[Math.max(0,Math.min(segs-1,Math.floor(u*segs)))];
   if(p.st===1){if(v*f.fo>.05){outer++;if(c===1||(c===2&&Math.abs(v)>.33))openOuter++}else{inner++;if(c===2&&Math.abs(v)>.33)airInner++}}if(p.st===2&&p.sy>.7&&p.sx<.05)slats++;if(p.st===2&&p.sx===.035&&p.sy===.035&&Math.abs(p.sz)>.5&&p.c===__UWL.UWL.COL.rope)ropes++}
  res.push({id:k.id,len:k.len,open:cl.filter(c=>c===1).length,air:cl.filter(c=>c===2).length,segs,outer,inner,slats,ropes,openOuter,airInner,cover:__UWO.UWO.rects(k,__UWO.air.has(k.id)).reduce((s,r)=>s+Math.hypot(r.bx-r.ax,r.bz-r.az)*2*r.hw,0)/(k.len*1.2)})}return res});
console.log('pieces',JSON.stringify(pc));
T('P1','no lane-side plank stays in an open bay or airwell',pc.every(r=>r.openOuter===0),JSON.stringify(pc.map(r=>r.openOuter)));
T('P2','an airwell keeps only a catwalk',pc.every(r=>r.airInner===0),JSON.stringify(pc.map(r=>r.airInner)));
T('P3','every gallery link keeps its walkway planks',pc.every(r=>r.inner>0));
T('P4','open runs get a rope',pc.filter(r=>r.open+r.air>0).every(r=>r.ropes>=1),JSON.stringify(pc.map(r=>r.ropes)));
// open share across the whole chain, counting balcony bays as decked
const bwid=await p.evaluate(()=>__BAL.list.filter(r=>/^qa-[ACDEF]$/.test(r.house)).reduce((s,r)=>s+r.w,0));const tl=pc.reduce((s,r)=>s+r.len,0),openLen=pc.reduce((s,r)=>s+(r.open+r.air)*r.len/r.segs,0);T('P5','at least a third of the gallery has no deck over the lane',openLen/(tl+bwid)>=.33,'open '+(openLen/(tl+bwid)*100).toFixed(0)+' % of '+(tl+bwid).toFixed(1)+' m');
// cover, sun, breeze numbers (the QA site has no footpaths: every cell counts as lane for these checks)
await p.evaluate(()=>{window.__UWO_LANE=()=>true});
const nums=await p.evaluate(()=>{const A=__BAL.list.find(r=>r.house==='qa-A'),cv=__UWO.coverAt(A.x,A.z),lots=__oort.lots.filter(q=>/^qa-/.test(q.eid||'')).map(q=>[q.eid,+__UWO.sunAt(q).toFixed(2)]);const bs=__UWO.scoreBreeze();return{cover:[cv.n,cv.c,+cv.frac.toFixed(3)],lots,breeze:[+bs.mean.toFixed(2),+bs.worst.toFixed(2),bs.n]}});
console.log('numbers',JSON.stringify(nums));
T('N1','cover of the lane cells stays under the cap',nums.cover[2]<=.45,JSON.stringify(nums.cover));
T('N2','breeze under the street stays above the minimum',nums.breeze[0]>=.55,JSON.stringify(nums.breeze));
// the gate: a closed-in lane refuses a new span (cover, breeze, spanopen, sun) when the tuning bites
const gt=await p.evaluate(()=>{const U=__UWO.UWO,C=U.CFG,S=__UWL.S,bs=__BAL.list,A=bs.find(r=>r.house==='qa-A'),B=bs.find(r=>r.house==='qa-B'),g=__UWL.UWL.classify(A,B);if(!g)return{err:'no bridge geometry'};
 const keep={...C},res={};res.free=__UWO.judge(g).why.slice();
 // a span of the same shape 14 m up the lane over bare ground: nothing of it stands yet, so it adds cover and takes breeze
 const g2={...g,ea:[g.ea[0],g.ea[1],g.ea[2]+14],eb:[g.eb[0],g.eb[1],g.eb[2]+14]};
 C.capCover=.001;res.cover=__UWO.judge(g2).why.slice();C.capCover=keep.capCover;
 C.breezeMin=2;res.breeze=__UWO.judge(g2).why.slice();C.breezeMin=keep.breezeMin;
 C.sunDrop=-1;res.sun=__UWO.judge(g).why.slice();C.sunDrop=keep.sunDrop;
 C.spanOpen=1.01;res.spanopen=__UWO.judge(g).why.slice();C.spanOpen=keep.spanOpen;
 window.__UWO_CORR=[[g.ea[0],g.ea[2]-30,g.ea[0],g.ea[2]+30,4]];res.corr=__UWO.judge(g).why.slice();window.__UWO_CORR=null;
 // link module sees the same veto
 C.capCover=.001;const gated=S.candidates(bs,{tread:()=>40,clear:__UWL.clear}).length;C.capCover=keep.capCover;res.gatedCandidates=gated;return res});
console.log('gate',JSON.stringify(gt));
T('G1','a span with free air and light passes the gate',!gt.err&&gt.free.length===0,JSON.stringify(gt.free));
T('G2','each rule can veto (cover, breeze, open lane, sun, corridor)',['cover','breeze','sun','spanopen','corr'].every(k=>gt[k].length>0),JSON.stringify(gt));
T('G3','the link module asks the gate (candidates drop to none under a zero cap)',gt.gatedCandidates===0,'candidates '+gt.gatedCandidates);
// dawn pass: effects exist
await adv(5);await p.evaluate(()=>{for(let i=0;i<6000;i++)__oort.sim(.25)});
const ox=await p.evaluate(()=>({air:OORT.air,save:(()=>{try{return JSON.stringify(OORT.save.snapshot?OORT.save.snapshot().uwopen:null)}catch(e){return 'n/a'}})()}));
console.log('after dawn',JSON.stringify(ox));
T('D1','OORT.air is set at dawn with breeze, smoke, drying and mood',ox.air&&ox.air.breeze>0&&ox.air.smoke>0&&ox.air.dry>0,JSON.stringify(ox.air));
// ---- pictures ----
const hA=(x,z)=>p.evaluate(([x,z])=>__uw.hAt(x,z),[x,z]);
const look=async(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const PL=__uw.PL;for(let it=0;it<40;it++){const Q=__oort.lots.find(q=>q.b&&x>q.b.x0-1.2&&x<q.b.x1+1.2&&z>q.b.z0-1.2&&z<q.b.z1+1.2&&y<q.y+1.5);if(!Q)break;const dx=x-tx,dz=z-tz,l=Math.hypot(dx,dz)||1;x+=dx/l*.8;z+=dz/l*.8;y=Math.max(y,__uw.hAt(x,z))}PL.x=x;PL.z=z;PL.y=y;PL.vy=0;const dx=tx-x,dz=tz-z;__uw.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
let n=0;const shot=async t=>{await p.evaluate(()=>{for(const id of['qp','say'])if(document.getElementById(id))document.getElementById(id).hidden=true});await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${String(n++).padStart(2,'0')}-${t}.png`})};
const ge=await p.evaluate(()=>{const A=__BAL.list.find(r=>r.house==='qa-A'),F=__BAL.list.find(r=>r.house==='qa-F');return{A:[A.x,A.z,A.y],F:[F.x,F.z,F.y],n:[A.nx,A.nz],t:[A.tx,A.tz],mid:[(A.x+F.x)/2+A.nx*.7,(A.z+F.z)/2+A.nz*.7]}});
await p.evaluate(()=>{OORT.clock.paused=true});
await adv(12.5);
// orbit: three radii, three heights, round the middle of the chain, every 45 degrees (day)
const cm=ge.mid;
for(const [r,hh] of [[9,1],[14,5],[20,9]])for(let a=0;a<8;a++){const ang=a*Math.PI/4,x=cm[0]+Math.cos(ang)*r,z=cm[1]+Math.sin(ang)*r,gy=await hA(x,z);await look(x,z,gy+hh,cm[0],cm[1],ge.A[2]-.4);await shot(`orbit-r${r}-a${a}`)}
// down the lane under the gallery: sunlight and sky through the open bays
{const x=cm[0]+ge.n[0]*5.5,z=cm[1]+ge.n[1]*5.5;await look(x,z,await hA(x,z),cm[0],cm[1],ge.A[2]+1.6);await shot('lane-looking-up')}
{const x=ge.A[0]+ge.n[0]*3-ge.t[0]*3,z=ge.A[1]+ge.n[1]*3-ge.t[1]*3;await look(x,z,ge.A[2],ge.F[0],ge.F[1],ge.A[2]);await shot('on-gallery')}
{const x=cm[0]+ge.n[0]*2,z=cm[1]+ge.n[1]*2;await look(x,z,ge.A[2]+9,cm[0],cm[1],ge.A[2]-4);await shot('from-above')}

// before and after: the same chain with the rules off (no open bays, no airwells) and on, from straight above, angled from the lane, and from the deck
{const redraw=()=>p.evaluate(()=>{for(const k of __UWL.S.links)__UWL.draw(k,1)});
 const views=async tag=>{const gy=ge.A[2];
  const ks=await p.evaluate(()=>__UWL.S.links.filter(k=>k.kind==='gallery').slice(0,3).map(k=>{const c=__UWL.UWL.along(k,.5),f=__UWO.UWO.frame(k);return{id:k.id,air:__UWO.air.has(k.id)?1:0,mid:c,n:[f.px*f.fo,f.pz*f.fo]}}));
  let i=0;for(const K of ks){const m=K.mid,tag2=tag+'-k'+i+(K.air?'air':'open');i++;
   await look(m[0]+K.n[0]*.3,m[2]+K.n[1]*.3,m[1]+7,m[0]+K.n[0]*.3,m[2]+K.n[1]*.3-.01,m[1]);await shot(tag2+'-top');
   for(const [d,hh] of [[5,3.2]]){const x=m[0]+K.n[0]*d,z=m[2]+K.n[1]*d;await look(x,z,(await hA(x,z))+hh,m[0],m[2],m[1]);await shot(tag2+'-out')}
   {const x=m[0]+K.n[0]*3,z=m[2]+K.n[1]*3;await look(x,z,await hA(x,z),m[0],m[2],m[1]+1.2);await shot(tag2+'-under')}}
  const x=cm[0]+ge.t[0]*14+ge.n[0]*7,z=cm[1]+ge.t[1]*14+ge.n[1]*7;await look(x,z,(await hA(x,z))+4,cm[0],cm[1],gy);await shot(tag+'-angle')};
 await p.evaluate(()=>{window.__keep={os:__UWO.UWO.CFG.openShare,air:[...__UWO.air]};__UWO.UWO.CFG.openShare=0;__UWO.air.clear()});await redraw();await views('off');
 await p.evaluate(()=>{__UWO.UWO.CFG.openShare=window.__keep.os;for(const i of window.__keep.air)__UWO.air.add(i)});await redraw();await views('on')}
await adv(18.6);await look(cm[0]+ge.n[0]*12,cm[1]+ge.n[1]*12,await hA(cm[0]+ge.n[0]*12,cm[1]+ge.n[1]*12),cm[0],cm[1],ge.A[2]);await shot('dusk-gallery');
await look(cm[0]+ge.n[0]*5.5,cm[1]+ge.n[1]*5.5,await hA(cm[0]+ge.n[0]*5.5,cm[1]+ge.n[1]*5.5),cm[0],cm[1],ge.A[2]+1.6);await shot('dusk-lane-up');
const bad=errs.filter(e=>!/ERR_FAILED|fonts|net::|Fetch API/.test(e));T('E1','no page errors',bad.length===0,JSON.stringify(bad.slice(0,3)));
fs.writeFileSync(dir+'/results.json',JSON.stringify({rows,pc,nums,gt},null,1));console.log('frames',n,'pass',rows.filter(r=>r.pass).length,'of',rows.length);await b.close()})();
