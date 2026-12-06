// Visual review of the tiered boardwalks (boardwalk adopt group). OORT_HTML = built game. Frames to $OUT/bw-<TAG>/NN-name.png
// Sims to a town with a tall tower, clones it into a ROWS x COLS block on a patch of ground with decks on every level the tower carries (faces 12, 14 and 16),
// grows real links level by level, runs the real merge, then an orbit burst (about 20 s of game time, three rings, 13 frames), a top-down and a west side view,
// a feature close-up, the undercroft at three ages (day 3, 12 and 40 after the links), a forced pavilion and pagoda, a dusk set, and the coast (stacks and points).
// Env: TAG, OUT, QD (sim to this day), ROWS, COLS, FLAT (ground flatness in m), CORE (QA only: spans a house needs to be core; default is the rule, 3).
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=(process.env.OUT||__dirname+'/shots')+'/bw-'+TAG;fs.mkdirSync(dir,{recursive:true});
const ROWS=+process.env.ROWS||3,COLS=+process.env.COLS||4;
(async()=>{const {b,p,errs,warns}=await boot({viewport:{width:1100,height:650}});await begin(p,1500);
let N=0;const shot=async n=>{await p.evaluate(()=>{for(const id of['qp'])if(document.getElementById(id))document.getElementById(id).hidden=true});await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${String(N++).padStart(2,'0')}-${n}.png`})};
const look=(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;const dx=tx-x,dz=tz-z;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
await p.evaluate(d=>{window.__QD=d},+(process.env.QD||70));
await p.evaluate(()=>{const o=__oort,B=__BAL.BALC;OORT.clock.paused=true;let n=0;const ok=()=>o.lots.some(q=>q.done&&q.kind==='tower'&&B.floors(q)>=4)&&o.lots.some(q=>q.done&&q.kind!=='tower'&&B.floors(q)>=2);while((OORT.clock.day<(window.__QD||45)||!ok()&&OORT.clock.day<200)&&n<6e6){o.sim(.25);n++}});
for(let i=0;i<40;i++){const ok=await p.evaluate(()=>{const B=__BAL.BALC;return __oort.lots.some(q=>q.done&&q.mesh&&q.kind==='tower'&&B.floors(q)>=4)});if(ok)break;await p.waitForTimeout(1500)}
const setup=await p.evaluate(([ROWS,COLS,FLAT,ORGANIC,KIND])=>{const o=__oort,B=__BAL.BALC;OORT.clock.paused=true;
 const tall=o.lots.filter(q=>q.done&&q.mesh&&!/^QA/.test(q.name||'')&&(KIND?q.kind!=='tower'&&B.floors(q)>=2:B.floors(q)>=3)&&B.dims(q)).sort((a,b)=>B.floors(b)-B.floors(a));const Tw=tall[0];if(!Tw)return{err:'need a 3+ floor building',day:OORT.clock.day};const hA=o.hAt;
 const mid=o.lots.filter(q=>q.done&&q.mesh&&!/^QA/.test(q.name||'')&&B.floors(q)===2&&B.dims(q)&&q.kind!=='tower');const byKind=new Map();for(const q of tall.concat(mid))if(!byKind.has(q.kind))byKind.set(q.kind,q);const SRC=[...byKind.values()];for(const q of tall)if(SRC.length<5&&!SRC.includes(q))SRC.push(q);
 let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;const dm=q=>{const D=B.dims(q);return D.r||Math.max(D.hw||3,D.hd||3)};
 const ORG=!!ORGANIC;const r=ORG?Math.max(...SRC.map(dm)):dm(Tw),pitch=2*r+2*1.35+4,W=COLS*pitch/2+4,Hh=ROWS*pitch/2+4;
 let site=null;for(const FL of[FLAT,20,30,45])for(let rr=20;rr<300&&!site;rr+=5)for(let a=0;a<6.28&&!site;a+=.3){const cx=Tw.x+Math.cos(a)*rr,cz=Tw.z+Math.sin(a)*rr;if(Math.abs(cx)>130||cz>-30||cz<-185)continue;let lo=1e9,hi=-1e9,dry=true;
  for(let x=-W;x<=W;x+=6)for(let z=-Hh;z<=Hh;z+=6){const y=hA(cx+x,cz+z);lo=Math.min(lo,y);hi=Math.max(hi,y);if(dry&&!__UWC.free(cx+x,cz+z,.3))dry=false}if(!dry)continue;
  if(hi-lo<FL&&lo>.3&&o.lots.every(q=>Math.hypot(q.x-cx,q.z-cz)>Math.max(W,Hh)*.45))site=[cx,cz,hi]}
 if(!site)return{err:'no site'};
 const mk=(S,nm,x,z,rot)=>{const L=Object.assign({},S);L.x=site[0]+x;L.z=site[1]+z;L.y=ORG?hA(L.x,L.z):site[2];L.rot=rot;L.name=nm;L.eid='qa-'+nm;L.builders=[];delete L.upDoor;delete L.balcony;
  L.b={x0:L.x-3,x1:L.x+3,z0:L.z-3,z1:L.z+3,off:false};const pv=new THREE.Group();pv.position.set(L.x,L.y-S.y,L.z);pv.rotation.y=rot-(S.rot||0);const m=S.mesh.clone();m.position.set(-S.x,0,-S.z);pv.add(m);S.mesh.parent.add(pv);L.mesh=pv;L._ringLv=S._ringLv;o.lots.push(L);return L};
 // organic: mixed building kinds from the real town, jittered off any grid, turned every which way, sat on their own ground; one cell left open
 const TT=[],skip=Math.floor(rnd()*ROWS*COLS);for(let i=0;i<ROWS;i++)for(let j=0;j<COLS;j++){if(ORG&&i*COLS+j===skip)continue;const S=ORG?SRC[Math.floor(rnd()*SRC.length)]:Tw;
  TT.push(mk(S,'QA T'+i+'_'+j,(j-(COLS-1)/2)*pitch+(ORG?(rnd()-.5)*pitch*.12+(i%2)*pitch*.12:0),(i-(ROWS-1)/2)*pitch+(ORG?(rnd()-.5)*pitch*.12:0),ORG?Math.floor(rnd()*4)*Math.PI/2:((i%2)?Math.PI:0)))}
 const made=[];const put=(L,face,lv)=>{const k=B.lotKey(L),ft=B.fit(L,face,k+'|'+face,lv);if(!ft)return;const rec=B.record(L,ft,{level:lv});rec.state='done';rec.prog=1;rec.bornT=OORT.clock.day-3;__BAL.list.push(rec);__BAL.draw(rec,1);made.push(rec.level+':'+rec.host)};
 for(const L of TT)for(const lv of B.levels(L))for(const f of B.facesFor(L,lv))put(L,f,lv);
 __uw.sync();return{kinds:SRC.map(q=>q.kind+':'+B.floors(q)),tower:Tw.name,floors:B.floors(Tw),levels:B.levels(TT[0]),site,pitch,made:made.length}},[ROWS,COLS,+process.env.FLAT||5,process.env.ORGANIC||'',process.env.KIND||'']);
console.log(JSON.stringify(setup));if(setup.err){await b.close();return}
const [cx,cz,g0]=setup.site;
await p.evaluate(c=>{__HSG.tune();if(c)__BWK.BWK.CFG.coreSpans=c},+process.env.CORE||0);
const links=await p.evaluate(()=>{const out=[];const born=OORT.clock.day-40;for(let i=0;i<10;i++){const r=__UWL.linkNow(20,{});out.push((r||[]).length);for(const k of __UWL.links){k.state='done';k.prog=1;k.bornT=born}__UWL.syncGraph&&__UWL.syncGraph();__UWL.sync()}
 const by={};for(const k of __UWL.links)by[k.level+':'+k.kind]=(by[k.level+':'+k.kind]||0)+1;return{rounds:out,by}});console.log('links',JSON.stringify(links));if(process.env.DUMP){const d=await p.evaluate(()=>JSON.stringify({b:__BAL.list.map(b=>({id:b.id,level:b.level,house:b.house,x:b.x,z:b.z,y:b.y})),k:__UWL.links.map(k=>({id:k.id,a:k.a,b:k.b,level:k.level,len:k.len,bornT:k.bornT})),T:OORT.clock.day}));fs.writeFileSync(process.env.DUMP,d);await b.close();return}
await p.evaluate(()=>{__uw.sync()});
const conns=await p.evaluate(()=>{const out=[];for(let i=0;i<10;i++){try{__UWC.dawnPlan({pop:300})}catch(e){out.push('err '+e.message);break}__UWC.finishNow();__uw.sync()}return{n:__UWC.list.length,out}});console.log('connectors',JSON.stringify(conns));
console.log('dbg',JSON.stringify(await p.evaluate(()=>__BWK.dbg())));
await look(cx+34,cz-6,g0+9,cx,cz-6,g0+4);await shot('pre-merge');
const mg=await p.evaluate(()=>{try{__BWK.mergeDawn()}catch(e){return{err:e.message+(e.stack||'').slice(0,300)}}return{pf:__BWK.platforms.map(x=>[x.id,x.g.houses.size,x.g.core.size,x.feat.length,x.pav.size,x.decks.length]),stats:__BWK.stats,pmax:[...__BWK.BW.pmax.values()].reduce((m,v)=>Math.max(m,v),0)}});console.log('merge',JSON.stringify(mg));
await p.evaluate(()=>{const o=__oort;for(let k=0;k<8;k++)o.sim(.25)});
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-11)>.3&&q++<80000)o.sim(.25)});
const ring=[[40,6],[28,10],[56,20]];
for(let i=0;i<13;i++){const [d,h]=ring[i%3],an=i/13*6.283+.4,x=cx+Math.cos(an)*d,z=cz+Math.sin(an)*d;await p.evaluate(()=>{for(let k=0;k<6;k++)__oort.sim(.25)});
 const gy=await p.evaluate(([x,z])=>__oort.hAt(x,z),[x,z]);await look(x,z,gy+h,cx,cz,g0+6);await shot('orbit-'+i)}
await look(cx,cz,g0+40,cx,cz-.1,g0);await shot('top-down');
await look(cx-44,cz,g0+4,cx,cz,g0+4);await shot('side-west-tiers');
// a feature from outside, two angles
const F=await p.evaluate(()=>{const f=(__BWK.platforms.find(q=>q.feat.length)||{feat:[]}).feat[0];return f||null});
if(F){await look(F.x+13,F.z+13,F.y+8,F.x,F.z,F.y);await shot('feature-close-'+F.k);await look(F.x-13,F.z+13,F.y+4,F.x,F.z,F.y+.5);await shot('feature-side-'+F.k)}
// upper-tier buildings: the first apartment block from both sides, and two perched cabins
{const up=await p.evaluate(()=>{const W=__BWK,o=__oort,out={apt:[],perch:[]};const lm=new Map(o.lots.map(L=>[__BAL.BALC.lotKey(L),L]));
 for(const pf of W.platforms){const g=pf.g;for(const u of W.BWK.uppers(g,{pmax:W.BW.pmax,pcore:W.BW.pcore},W.seedS())){
  if(u.kind==='apt'){const k=g.links.find(q=>q.id===u.link);if(k)out.apt.push({ax:k.ea[0],az:k.ea[2],bx:k.eb[0],bz:k.eb[2],y:g.y,st:u.st})}
  else{const L=lm.get(u.house);if(L&&L.kind!=='tower')out.perch.push({x:L.x,z:L.z,y:(L.y||0)+.4+__BAL.BALC.floors(L)*3.5})}}}return out});
 console.log('uppers',JSON.stringify({apt:up.apt.length,perch:up.perch.length}));
 for(const a of up.apt.slice(0,1)){const mx=(a.ax+a.bx)/2,mz=(a.az+a.bz)/2,dx=a.bx-a.ax,dz=a.bz-a.az,L=Math.hypot(dx,dz)||1,px=dz/L,pz=-dx/L;
  for(const sd of[1,-1]){await look(mx+px*sd*26,mz+pz*sd*26,a.y+9,mx,mz,a.y+5);await shot('apt-side'+(sd>0?'A':'B'))}
  await look(mx+dx/L*5,mz+dz/L*5,a.y+.2,mx,mz,a.y+1.5);await shot('apt-arcade')}
 for(const [i,q] of up.perch.slice(0,2).entries()){await look(q.x+14,q.z+10,q.y+3,q.x,q.z,q.y+1);await shot('perch-'+i)}}
// the undercroft at three ages, from the open side of a span
const ug=await p.evaluate(([cx,cz])=>{const ks=__UWL.links.filter(k=>k.level===1&&k.len>7).map(k=>({k,d:Math.hypot((k.ea[0]+k.eb[0])/2-cx,(k.ea[2]+k.eb[2])/2-cz)})).sort((a,b)=>a.d-b.d);const k=ks[0]&&ks[0].k;if(!k)return null;const dx=k.eb[0]-k.ea[0],dz=k.eb[2]-k.ea[2],L=Math.hypot(dx,dz);return{x:(k.ea[0]+k.eb[0])/2,z:(k.ea[2]+k.eb[2])/2,px:dz/L,pz:-dx/L,ax:k.ea[0],az:k.ea[2]}},[cx,cz]);
if(ug){const gy=await p.evaluate(([x,z])=>__oort.hAt(x,z),[ug.x,ug.z]);
 for(const age of[3,12,40]){await p.evaluate(a=>{for(const k of __UWL.links)k.bornT=OORT.clock.day-a;__BWK.mergeDawn()},age);await look(ug.x+ug.px*9,ug.z+ug.pz*9,gy+1.7,ug.ax,ug.az,gy+1.6);await shot('undercroft-age'+age)}}
// pavilions and pagodas: a real block rarely rings a house on all eight sides, so QA forces one of each (the ring test itself is covered by the node tests)
await p.evaluate(()=>{for(const lv of[1,2]){const pf=__BWK.platforms.find(q=>q.g.level===lv);if(!pf||pf.pav.size)continue;const hk=[...pf.g.houses][Math.min(2,pf.g.houses.size-1)];pf.pav.set(hk,lv>=2?'pagoda':'pavilion');__BWK.redress(pf)}});
const pvs=await p.evaluate(()=>{const out=[];for(const pf of __BWK.platforms)for(const [hk,kind] of pf.pav){const L=__oort.lots.find(l=>__BAL.BALC.lotKey(l)===hk);if(L)out.push({x:L.x,z:L.z,y:pf.g.y,kind})}return out});
for(const pv of pvs.slice(0,3)){await look(pv.x+22,pv.z+22,pv.y+9,pv.x,pv.z,pv.y+3);await shot('house-'+pv.kind);await look(pv.x-40,pv.z+30,pv.y+14,pv.x,pv.z,pv.y+4);await shot('house-far-'+pv.kind)}
if(!pvs.length)console.log('no pavilion to shoot');
// dusk
await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-19.4)>.3&&q++<80000)o.sim(.25)});
await look(cx+36,cz+14,g0+9,cx,cz,g0+4);await shot('dusk-cluster');
if(ug){const gy=await p.evaluate(([x,z])=>__oort.hAt(x,z),[ug.x,ug.z]);await look(ug.x+ug.px*9,ug.z+ug.pz*9,gy+1.7,ug.ax,ug.az,gy+1.6);await shot('dusk-undercroft')}
// coast
const co=await p.evaluate(()=>{const c=__BWK.BW.rocks;return c?{s:c.plan.stacks.slice(0,3).map(q=>({x:q.x,z:q.z})),p:c.plan.points.map(q=>q.pts[4])}:null});console.log('coast',JSON.stringify(co));
if(co){await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-11)>.3&&q++<80000)o.sim(.25)});
 const s=co.s[0];await look(s.x*.6,s.z+40,6,s.x,s.z,-6);await shot('coast-stack');await look(-40,70,10,-60,10,-8);await shot('coast-wide-west');await look(40,70,10,60,10,-8);await shot('coast-wide-east')}
const perf=await p.evaluate(()=>({calls:window.__R&&__R.info.render.calls,tris:window.__R&&__R.info.render.triangles,stats:__BWK.stats,views:__BWK.views}));console.log('perf',JSON.stringify(perf));
console.log('warnings',JSON.stringify(warns.filter(w=>/boardwalk|hsgrow/.test(w)).slice(0,8)));
console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,6)));
await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
