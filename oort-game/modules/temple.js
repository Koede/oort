// ---------- Temple of the Rising Water (FT03): the pillared, progressively built foundational landmark ----------
// Design: oort-design/procedural-architecture.md section 9.11, roll rule oort-design/layout/new162b.md.
// One self-contained module, original procedural geometry only. Adoption: temple.ADOPT.md.
// Inlined inside the game closure (like hamlet.js and grow.js) it declares TEMPLE; under node it is module.exports.
//
// What it gives the game:
//   TEMPLE.candidate(s)            foundational-roll entry (or null) for the core's roll (new162b, step 1 and 3)
//   TEMPLE.variant()               prostyle | peripteral | tholos, picked once per world seed (stream 'temple.variant')
//   TEMPLE.blueprint(L, ctx)       fills L.ps with the piece stream (same format as blueprint(L,kind)), sets L.* fields
//   TEMPLE.upgrade(L, lv)          extra pieces for Lv2 (bell cote or oculus ring) and Lv3 (water stair)
//   TEMPLE.waterLine(L, step)      world y of the river-gauge water line on the steps (step 0 Still .. 3 Torrent)
//   TEMPLE.install(OORT, ctx)      registers the hooks (dawn rite, foundational roll, start)
//   TEMPLE.saveState/loadState     small state for the E4 save
// Nothing here reads a day number. Growth is the build itself: pieces carry stage `st` and sort key `ord`, and the
// builders lay them in that order, so the colonnade rises one course at a time all round, then the entablature,
// then the pediment, then the roof.
const TEMPLE=(function(){
const PI=Math.PI,CH=.25;
const VARIANTS={prostyle:{w:50},peripteral:{w:30},tholos:{w:20}};
const STAGES={foundation:0,steps:1,scaffold:2,cella:3,columns:4,sheerlegs:5,entablature:7,pediment:8,roof:9,interior:10,fixtures:11,strike:12};
const st={variant:null,started:false,lotKey:null,rites:0,offerings:0,waited:0};
// small seeded stream for the variant roll, used when OORT.rng is not there (tests) -- mulberry32
const mb=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const G=typeof globalThis!=='undefined'?globalThis:{};
function stream(name){return G.OORT&&G.OORT.rng?G.OORT.rng(name):mb(0x7e11+name.length*977)}
function variant(){if(st.variant)return st.variant;const r=stream('temple.variant')(),tot=100;let a=0;
 for(const k in VARIANTS){a+=VARIANTS[k].w;if(r*tot<a){st.variant=k;break}}return st.variant||'prostyle'}
// siting needs a pad of 22x20 m (26x20 peripteral), see 9.11; the radius is for startLot's KR table
const radius=(v=variant())=>v==='peripteral'?20:v==='tholos'?15:16;   // clear radius incl. scaffold ring and front steps
// ---- foundational roll (new162b): eligibility and weight. The core owns the roll itself. ----
// s = {seersTower:bool, pop:n, readingIncome:n, pathTier:n (path to its district), waited:n (days eligible and not chosen)}
function candidate(s){if(st.started||!s||!s.seersTower||s.pop<120||!(s.readingIncome>0)||(s.pathTier||0)<3)return null;
 const size=.6+.4*Math.min(1,(s.pop-120)/180),wait=1+Math.min(2,(s.waited||0)/12);
 return{id:'temple',kind:'temple',need:size*wait,variant:variant(),radius:radius()}}
// ---- siting affinity for grow.js AFF: Seers' district (East Spur terrace) first, Bazaar Ring edge second ----
function aff(x,z,h,cv,P){P=P||{spur:[70,-20],ring:[0,-66,40]};
 const sp=Math.exp(-Math.hypot(x-P.spur[0],z-P.spur[1])/55),rg=.55*Math.exp(-Math.abs(Math.hypot(x-P.ring[0],z-P.ring[1])-P.ring[2])/25);
 return Math.max(sp,rg)*((h>2?1:.5))}
function cut(a,b,cs){let o=[[a,b]];for(const[c0,c1]of cs){const n=[];for(const[p,q]of o){if(q<=c0||p>=c1)n.push([p,q]);else{if(p<c0)n.push([p,c0]);if(q>c1)n.push([c1,q])}}o=n}return o.filter(q=>q[1]-q[0]>.05)}
// ================= the blueprint =================
function blueprint(L,ctx){ctx=ctx||{};const rnd=ctx.rnd||Math.random,pick=a=>a[rnd()*a.length|0];
 const LIME=ctx.LIME||[0xe9e1d0,0xe2d9c6,0xf4efe4,0xdcd2bd],SLATE=ctx.SLATE||[0x8c86a0,0x807a95,0x9690aa],BRASS=ctx.BRASS||0xc79a4b,TIMBER=ctx.TIMBER||0x8a6a47,
  AMBER=ctx.AMBER||0xffb85c,INDIGO=ctx.INDIGO||0x1b2250,CYAN=ctx.CYAN||0x33c8e8,PALE=0xf4efe4,DARK=0x2b2a3d,roofC=0x6f6a76,
  FOOT=[0x9a9183,0x8f877a,0xa39a8a],PAVE=[0xcfc3a8,0xc4b89c,0xd8cdb3],FLAG=[0xb5a587,0xa99a7d,0xbfb193,0x9e8f73];   // warm footing, paving and flagstones (the lavender SLATE read as a lilac band)
 const V=variant(),cr=Math.cos(L.rot),sr=Math.sin(L.rot),out=[];L.kind='temple';L.tv=V;
 let NB=0;const A=(ph,s,o,x,y,z,sx,sy,sz,c,ry=0,rx=0,rz=0,g=0,h=0)=>{const p={ph,x:L.x+x*cr+z*sr,y:L.y+y,z:L.z-x*sr+z*cr,sx,sy,sz,c,ry:ry+L.rot,rx,rz,g,h,st:s,ord:o};if(NB)p.nobake=1;out.push(p);return p};
 const wc=(cx,cz)=>[L.x+cx*cr+cz*sr,L.z-cx*sr+cz*cr];   // world centre of a column, for the game's bake (outer faces of thin ph2 pieces)
 // seeded details (every roll comes from the game's rnd, so L.bseed restores the same temple on load)
 const capital=pick(['plain','leaf','waterleaf']),fluted=rnd()<.6,nSteps=7+(rnd()*3|0),riser=.2,front8=V!=='tholos'&&rnd()<.4,lamps=rnd()<.8;
 const Hs=nSteps*riser,y0=.4+Hs,HW=7,RC=.55,colN=ctx.colCourse||(V==='prostyle'?.2:V==='peripteral'?.36:.24);               // y0 = top of the stylobate
 // plan per variant (local frame, +z is the front and the steps, door on +z)
 let P;if(V==='prostyle')P={ex:7.5,zF:6,zB:-6.2,sx:9,sFz:7,sBz:-7,cx:7,cF:1.2,cB:-6.2,r:0};
 else if(V==='peripteral')P={ex:7.2,zF:10.2,zB:-10.2,sx:9,sFz:11.2,sBz:-11.2,cx:3.4,cF:7,cB:-7,r:0};
 else P={ex:0,zF:8.4,zB:-8.4,sx:0,sFz:8.4,sBz:-8.4,cx:0,cF:0,cB:0,r:7,rs:8.4,rc:4.2};
 const round=V==='tholos',hp=round?0:P.ex+.6,rise=round?0:hp*Math.tan(.3);
 // ---- helpers ----
 const ord=(h,b=30)=>b+h/.5;                          // courses of .5 m are the clock; columns and walls share it
 const seg=(ax,az,bx,bz,h0,hh,off,th,col,ph,s,o,cs,len=1)=>{const l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l,nx=dz,nz=-dx,alongX=Math.abs(dx)>Math.abs(dz);
  const c=Math.round(h0/hh);const n=Math.max(1,Math.round(l/len)),bl=l/n;
  for(let i=0;i<=n;i++){const t0=(i-(c%2?.5:0))*bl,t1=t0+bl;const a=Math.max(t0,0),b=Math.min(t1,l);if(b-a<.08)continue;
   for(const[p,q]of cut(a,b,cs||[])){const m=(p+q)/2,x=ax+dx*m+nx*off,z=az+dz*m+nz*off;const pc=A(ph,s,o,x,h0+hh/2,z,alongX?q-p-.03:th,hh-.02,alongX?th:q-p-.03,col);pc.in=off<0?1:0}}};
 const ring=(r,y,sy,th,col,ph,s,o,cs,tl=1)=>{const n=Math.round(2*PI*r/tl),bl=2*PI*r/n;for(let k=0;k<n;k++){const an=(k+(Math.round(y/sy)%2?.5:0))/n*2*PI;if(cs&&cs(an))continue;A(ph,s,o,Math.sin(an)*r,y,Math.cos(an)*r,bl*1.02,sy-.02,th,col,an)}};
 // ---- 1. foundation and stylobate (700 target) ----
 if(!round){for(let x=-P.sx-.5;x<P.sx+.5;x+=1.5)for(let z=P.sBz-.5;z<P.sFz+.5;z+=1.2)A(0,'foundation',0,x+.75,.2,z+.6,1.52,.4,1.22,pick(FOOT));
  const nc=Math.max(3,Math.round(Hs/.4)),hc=Hs/nc;for(let k=0;k<nc;k++){const y=.4+k*hc;for(const[x0,z0,x1,z1]of[[-P.sx,P.sFz,P.sx,P.sFz],[P.sx,P.sFz,P.sx,P.sBz],[P.sx,P.sBz,-P.sx,P.sBz],[-P.sx,P.sBz,-P.sx,P.sFz]]){
    seg(x0,z0,x1,z1,y,hc,-.2,.4,pick(LIME),2,'foundation',1+k*.1)}}
  for(let x=-P.sx+.5;x<P.sx;x+=2)for(let z=P.sBz+.5;z<P.sFz;z+=1)A(3,'foundation',2,x,y0-.07,z,2.02,.14,1.02,pick(PAVE))}
 else{for(let x=-P.rs;x<P.rs;x+=1.5)for(let z=-P.rs;z<P.rs;z+=1.2){if(Math.hypot(x+.75,z+.6)>P.rs+.3)continue;A(0,'foundation',0,x+.75,.2,z+.6,1.52,.4,1.22,pick(FOOT))}
  const nc=Math.max(3,Math.round(Hs/.4)),hc=Hs/nc;for(let k=0;k<nc;k++)ring(P.rs-.2,.4+k*hc+hc/2,hc,.4,pick(LIME),2,'foundation',1+k*.1);
  for(let x=-P.rs;x<P.rs;x+=2)for(let z=-P.rs;z<P.rs;z+=1){if(Math.hypot(x+1,z+.5)>P.rs-.4)continue;A(3,'foundation',2,x+1,y0-.07,z+.5,2.02,.14,1.02,pick(PAVE))}}
 if(typeof hAt==='function'){const ed=[];if(!round){for(let x=-P.sx;x<=P.sx;x+=1){if(Math.abs(x)>(2*P.ex+2)/2+.5)ed.push([x,P.sFz,0,1]);ed.push([x,P.sBz,0,-1])}for(let z=P.sFz+.5;z<=P.sFz+nSteps*.55;z+=1)for(const sx of[-1,1])ed.push([sx*((2*P.ex+2)/2+.5),z,sx,0]);for(let z=P.sBz;z<=P.sFz;z+=1)ed.push([-P.sx,z,-1,0],[P.sx,z,1,0])}
  else{const m=Math.round(2*PI*P.rs);for(let k=0;k<m;k++){const an=k/m*2*PI;ed.push([Math.sin(an)*P.rs,Math.cos(an)*P.rs,Math.sin(an),Math.cos(an)])}}
  // a battered rubble terrace: each course steps out 12 cm as it goes down, rough blocks, slightly rolled
  for(const[x,z,nx,nz]of ed){const[wx,wz]=wc(x,z),gap=L.y-hAt(wx,wz);let k=0;for(let yb=0;yb>-gap-.3&&yb>-6;yb-=.5,k++){const o=.12*k+.06;
   A(0,'foundation',0,x+nx*o,yb-.25,z+nz*o,1.04+rnd()*.1,.5,1.04+rnd()*.1,pick(FOOT),rnd()*.1-.05,rnd()*.04-.02)}}}
 L.nf=out.length;
 // ---- 2. front steps, path-facing side only (560 target) ----
 const stepW=round?10:2*P.ex+2,tread=.55;
 if(typeof hAt==='function'){const z0=P.sFz+nSteps*tread,[fx,fz]=wc(0,z0+.5),gap=L.y-hAt(fx,fz);
  for(let j=0;j<Math.min(16,Math.ceil((gap+.35)/riser));j++){const top=.4-j*riser,zc=z0+(j+.5)*tread,[gx,gz]=wc(0,zc),g=Math.min(top-riser,hAt(gx,gz)-L.y-.2),h=top-g;
   for(let x=-stepW/2+.25;x<stepW/2;x+=.5)A(0,'steps',9+j*.01,x,top-h/2,zc,.48,h-.02,tread-.02,pick(LIME))}
  for(const sx of[-1,1])for(let j=0;j<Math.min(16,Math.ceil((gap+.35)/riser));j++){const zc=z0+(j+.5)*tread,[gx,gz]=wc(sx*(stepW/2+.25),zc),g=hAt(gx,gz)-L.y-.2,top=.5-j*riser;if(top-g<.1)continue;A(0,'steps',9,sx*(stepW/2+.25),(top+g)/2,zc,.5,top-g,tread,pick(FOOT))}}
 for(let k=0;k<nSteps;k++){const top=.4+(k+1)*riser,zc=P.sFz+(nSteps-k-.5)*tread;for(let x=-stepW/2+.25;x<stepW/2;x+=.5)for(const dz of[-.14,.14]){const p=A(3,'steps',10+k*.2,x,top-riser/2,zc+dz,.5-.02,riser-.02,tread/2-.02,pick(LIME));if(k===nSteps-1&&0)p.c=PALE}}
 // ---- 3. scaffold ring (round the cella and colonnade at their full height, steps included) ----
 let nsc=0;const FH=3.5,scaf=(pts,lv,o)=>{const yb=.4+lv*FH,S=(...q)=>{const p=A(1,'scaffold',o,...q);p.sc=1;p.sl=2*lv;nsc++;return p};
  if(!lv){L.ring=pts.map(p=>[L.x+p[0]*cr+p[1]*sr,L.z-p[0]*sr+p[1]*cr]);const q=pts[0];L.lad=[[L.x+q[0]*1.16*cr+q[1]*1.16*sr,L.z-q[0]*1.16*sr+q[1]*1.16*cr],L.ring[0]];L.nd=0}L.nd=2*lv+2;
  pts.forEach((p,i)=>{S(p[0],yb+FH/2,p[1],.13,FH,.13,TIMBER);const q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz),an=Math.atan2(-dz,dx),mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
   S(mx,yb+FH-.2,mz,l+.1,.07,.8,0x7d5f3f,an);S(mx,yb+FH/2-.2,mz,l+.1,.07,.8,0x7d5f3f,an);S(mx,yb+FH/2+.9,mz,l+.1,.07,.07,TIMBER,an);if(i%3===0)S(mx,yb+1.6,mz,Math.hypot(l,3),.07,.07,TIMBER,an,0,Math.atan2(3,l))});
  const p=pts[0];S(p[0]*1.06,yb+FH/2,p[1]*1.06,.55,FH+.4,.07,0x7d5f3f,Math.atan2(p[0],p[1]),.22)};
 let pts=[];const off=1.6;
 if(!round){const x1=P.sx+off,z0=P.sBz-off,z1=P.sFz+nSteps*tread+off,nx=Math.round(2*x1/3.2),nz=Math.round((z1-z0)/3.2);
  for(let i=0;i<nx;i++)pts.push([-x1+i*2*x1/nx,z1]);for(let i=0;i<nz;i++)pts.push([x1,z1-i*(z1-z0)/nz]);for(let i=0;i<nx;i++)pts.push([x1-i*2*x1/nx,z0]);for(let i=0;i<nz;i++)pts.push([-x1,z0+i*(z1-z0)/nz]);
  L.ext=[x1,Math.max(z1,-z0)]}
 else{const r=P.rs+off,n=Math.round(2*PI*r/3.2);for(let k=0;k<n;k++){const an=(k+.5)/n*2*PI;pts.push([Math.sin(an)*r,Math.cos(an)*r])}L.ext=[r,r+nSteps*tread/2]}
 const lvTop=3,lvOrd=lv=>Math.max(12,ord(lv*FH-Hs)-1);                      // level 0 before the first course, then ahead of the work
 scaf(pts,0,lvOrd(0));
 // ---- 4. cella (2,100 target): ashlar blocks 1.0 x .5, two skins, quoins, door opening 3 m high ----
 const NCA=Math.round(HW/.5);
 const door=[-1.5,1.5];
 if(!round){const hw=P.cx,gx=[P.cB,P.cF];
  for(let c=0;c<NCA;c++){const h=c*.5,col=pick(LIME),o=ord(h);
   for(const[e,inner]of[[.2,0],[-.2,1]]){NB=inner;const hx=hw+e,zb=gx[0]+e,zf=gx[1]-e,dcs=c<6?[[hx-1.5,hx+1.5]]:[];
    seg(-hx,zf,hx,zf,y0+h,.5,0,.38,col,2,'cella',o,dcs);seg(hx,zf-.4,hx,zb+.4,y0+h,.5,0,.38,col,2,'cella',o);
    seg(-hx,zb+.4,-hx,zf-.4,y0+h,.5,0,.38,col,2,'cella',o);seg(hx,zb,-hx,zb,y0+h,.5,0,.38,col,2,'cella',o)}NB=0;
   for(const sx of[-1,1])for(const z of[gx[0],gx[1]])A(2,'cella',o+.1,sx*(hw+.1),y0+h+.25,z+(c%2?(z>0?-.35:.35):0),c%2?1.3:.9,.5,c%2?.9:1.3,PALE)}}
 else{const rc=P.rc;for(let c=0;c<NCA;c++){const h=c*.5,col=pick(LIME);for(const[r,th]of[[rc,.4],[rc-.4,.38]]){NB=r<rc?1:0;ring(r,y0+h+.25,.5,th,col,2,'cella',ord(h),c<6?(an=>Math.abs(Math.atan2(Math.sin(an),Math.cos(an)))<.31):0)}NB=0}}
 // scaffold levels climb with the work
 for(let lv=1;lv<=lvTop;lv++)scaf(pts,lv,lvOrd(lv));
 // ---- 5. colonnade (1,900 target): wedge blocks in courses, entasis, sheerlegs above 4 m ----
 const cols=[];
 if(V==='prostyle'){for(let j=0;j<6;j++)cols.push([-P.ex+j*2*P.ex/5,P.zF]);for(const sx of[-1,1])for(const z of[4,2])cols.push([sx*P.ex,z])}
 else if(V==='peripteral'){for(let j=0;j<6;j++){const x=-P.ex+j*2*P.ex/5;cols.push([x,P.zF],[x,P.zB])}for(let i=1;i<7;i++){const z=P.zF-i*2*P.zF/7;cols.push([P.ex,z],[-P.ex,z])}}
 else for(let k=0;k<12;k++){const an=k/12*2*PI+PI/12;cols.push([Math.sin(an)*P.r,Math.cos(an)*P.r])}
 const Hc=HW-.8,nBase=.5,nCap=.8,N=Math.round((Hc-nBase-nCap)/colN);let sheer=0;
 for(const[cx,cz]of cols){const o=h=>ord(h)+.2,bY=y0;
  A(3,'columns',o(0),cx,bY+.125,cz,1.5,.25,1.5,PALE);A(3,'columns',o(.25),cx,bY+.375,cz,1.28,.25,1.28,PALE);const oc=wc(cx,cz);
  for(let k=0;k<N;k++){const h=nBase+k*colN,t=k/N,rr=RC*(1+.05*Math.sin(PI*t)-.12*t),th=rr*.62,w=2*rr*Math.sin(PI/8)*1.03,col=(k%2?LIME[1]:LIME[0]);
   for(let m=0;m<8;m++){const an=m/8*2*PI;   // 8 aligned faces, like stacked drums (6 staggered faces read as fish scales up close)
    {const q=A(2,'columns',o(h),cx+Math.sin(an)*(rr-th/2),bY+h+colN/2,cz+Math.cos(an)*(rr-th/2),w,colN-.015,th,col,an);q.oc=oc;q.in=0}}
   if(k%4===0){NB=1;A(2,'columns',o(h),cx,bY+h+colN,cz,rr*.75,Math.max(.3,colN*2-.02),rr*.75,LIME[2]);NB=0}
   if(fluted&&k%2===0)for(let m=0;m<6;m++){const an=m/6*2*PI+PI/6*(k%4?0:0);A(3,'columns',o(h)+.05,cx+Math.sin(an)*rr,bY+h+colN,cz+Math.cos(an)*rr,.05,colN*2-.04,.06,DARK,an)}}
  const hc=nBase+N*colN;                                                                       // capital
  for(let r=0;r<2;r++){const rr=RC*(1.04+.28*(r+1)/2);for(let m=0;m<6;m++){const an=(m+r*.5)/6*2*PI,th2=rr*.5;{const q=A(2,'columns',o(hc+r*.2),cx+Math.sin(an)*(rr-th2/2),bY+hc+r*.2+.1,cz+Math.cos(an)*(rr-th2/2),2*rr*Math.sin(PI/6)*1.04,.19,th2,LIME[1],an);q.oc=oc;q.in=0}}}
  if(capital!=='plain')for(let m=0;m<8;m++){const an=m/8*2*PI;A(2,'columns',o(hc+.4),cx+Math.sin(an)*(RC*1.28),bY+hc+.45,cz+Math.cos(an)*(RC*1.28),.28,.5,.1,capital==='leaf'?PALE:0xbfe3df,an,-.3)}
  A(3,'columns',o(hc+.45),cx,bY+hc+.65,cz,1.62,.2,1.62,PALE);
  if(sheer++%2===0){const sx=cx+(cx>=0?1.4:-1.4),sz2=cz+(cz>=0?1.2:-1.2);                    // sheerlegs: three poles, an apex block, a line (only while raising)
   for(let k=0;k<3;k++){const an=k/3*2*PI;const p=A(1,'sheerlegs',ord(4)+.05,sx+Math.sin(an)*.6,bY+2.9,sz2+Math.cos(an)*.6,.12,5.8,.12,TIMBER,an,.14);p.sc=1;p.sl=4;nsc++}
   const p=A(1,'sheerlegs',ord(4)+.06,sx,bY+5.9,sz2,.3,.3,.3,0x5a3d24);p.sc=1;p.sl=4;nsc++}}
 // strike the sheerlegs once the capitals are on
 let shN=Math.ceil(Math.ceil(cols.length/2)*4/2);for(let k=0;k<shN;k++)A(6,'strike',ord(HW-.4)+.3,0,1,0,.5,.3,.3,TIMBER).strike=1;
  // ---- 6. entablature (900 target with pediment): architrave, frieze, cornice ----
 const eo=ord(HW)+2,eY=y0+HW;
 const loop=P.ex?[[-P.ex,P.zF],[P.ex,P.zF],[P.ex,P.zB],[-P.ex,P.zB],[-P.ex,P.zF]]:null;
 const tholosBand=(r,y,hh,th,col,s,o)=>ring(r,y,hh,th,col,3,s,o);
 if(!round){for(let k=0;k<4;k++){const[a,b]=[loop[k],loop[k+1]];
   if(V==='prostyle'&&k===3){}                                                                  // west flank
   for(const[hh,y,th,col,o,p]of[[.4,eY-.6,.9,LIME[0],eo,3],[.4,eY-.2,.9,LIME[1],eo+.1,3],[.5,eY+.25,.7,PALE,eo+.5,3]])seg(a[0],a[1],b[0],b[1],y-hh/2,hh,0,th,col,p,'entablature',o);
   seg(a[0],a[1],b[0],b[1],eY+.55,.26,0,1.2,BRASS,3,'entablature',eo+1)
   const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/1);for(let i=0;i<n;i++){const t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,al=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]),fz=al?(b[1]>=a[1]?1:-1):0;
    A(3,'entablature',eo+.6,x+(al?0:(b[0]>a[0]?1:-1)*.0),eY+.25,z,al?.22:.1,.5,al?.1:.22,INDIGO).in=0}}}
 else{for(const[hh,y,th,col,o]of[[.4,eY-.6,.9,LIME[0],eo],[.4,eY-.2,.9,LIME[1],eo+.1],[.5,eY+.25,.7,PALE,eo+.5]])tholosBand(P.r,y,hh,th,col,'entablature',o);
  ring(P.r,eY+.55,.26,1.2,BRASS,3,'entablature',eo+1);for(let k=0;k<60;k++){const an=k/60*2*PI;A(3,'entablature',eo+.6,Math.sin(an)*(P.r+.32),eY+.25,Math.cos(an)*(P.r+.32),.1,.5,.22,INDIGO,an)}}
 // ---- 7. pediment (gable end walls and tympanum), raking cornice, relief, acroteria ----
 const ped=(zp,front)=>{const a=.3,y1=eY+.8,rowH=.25,bl=.5,po=eo+3+(front?0:.2);
  for(let j=0,y=y1+rowH/2;y<y1+rise-.05;j++,y+=rowH){const hw=hp*(1-(y-y1)/rise)-.5-.2;if(hw<.25)break;
   for(let x=-hw+bl/2;x<=hw-bl/2+.01;x+=bl)A(3,'pediment',po+j*.05,x+(j%2?.25:0),y,zp-.1,bl-.03,rowH-.02,.5,front?LIME[3]:LIME[0])}
  const sl=(hp+.2)/Math.cos(a),nn=Math.ceil(sl/.6);
  for(let i=0;i<nn;i++)for(const s of[-1,1]){const t=(i+.5)*sl/nn,x=s*(hp+.1-t*Math.cos(a)),y=y1+t*Math.sin(a)+.08;A(3,'pediment',po+1.5+i*.02,x,y,zp+.15,sl/nn*1.04,.36,1.0,PALE,0,0,-s*a);A(3,'pediment',po+1.6+i*.02,x,y+.2,zp+.45,sl/nn*1.04,.1,.3,BRASS,0,0,-s*a)}
  if(front){A(5,'fixtures',po+3,0,y1+rise*.42,zp+.2,.9,.9,.12,CYAN,.78,0,PI/4,1,2);A(5,'fixtures',po+3,0,y1+rise*.42,zp+.22,.36,.36,.12,0xffffff,0,0,PI/4,1,2);for(const s of[-1,1])A(5,'fixtures',po+3,s*1.1,y1+rise*.42,zp+.2,.7,.07,.1,BRASS,.0,0,s*.4)}
  A(5,'fixtures',po+4,0,y1+rise+.5,zp+.2,.35,.9,.35,BRASS,0,0,0);for(const s of[-1,1])A(5,'fixtures',po+4,s*(hp+.15),y1+.5,zp+.2,.3,.8,.3,BRASS)};
 if(!round){ped(P.zF,true);ped(P.zB,false)}
 // ---- 8. roof: slate (gable) or dome with oculus (tholos), 900 target ----
 const ro=ord(HW)+8;let roofTop=eY+.8;
 if(!round){const a=.3,y1=eY+.8,z0=P.zB-.7,z1=P.zF+.7,sl=(hp+.1)/Math.cos(a),m=Math.ceil(sl/.55),cnt=Math.round((z1-z0)/.5);
  for(let j=0;j<m;j++){const s0=(j+.5)*sl/m;for(const s of[-1,1])for(let i=0;i<cnt;i++)A(4,'roof',ro+j*.1,s*(hp+.1-s0*Math.cos(a)),y1+s0*Math.sin(a)+.1,z0+(i+.5)*(z1-z0)/cnt+(j%2?.25:0),(sl/m)*1.18,.12,.52,_shade(roofC,.93+.07*(j%2)),0,0,-s*a)}
  for(let z=z0+1;z<z1;z+=2)A(4,'roof',ro+2,0,y1+hp*Math.tan(a)+.28,z,.26,.22,2.02,BRASS);roofTop=y1+rise+.4;L.hgt=roofTop+(V==='prostyle'?.2:.2)}
 else{const Rh=P.r+.4,Rv=4.2,m=14,yB=eY+.8;
  for(let j=0;j<m;j++){const ph=(j+.5)/m*PI/2*.97,rr=Rh*Math.cos(ph),nrow=Math.max(6,Math.round(2*PI*rr/.6)),len=2*PI*rr/nrow,tilt=Math.atan2(Rh*Math.sin(ph),Rv*Math.cos(ph)),arc=Math.hypot(Rh*Math.sin(ph),Rv*Math.cos(ph))*(PI/2*.97/m)*1.15,col=_shade(roofC,1+ph*.07);
   if(rr<.85)continue;for(let k=0;k<nrow;k++){const an=(k+(j%2)*.5)/nrow*2*PI;A(4,'roof',ro+j*.1,Math.sin(an)*rr,yB+Rv*Math.sin(ph),Math.cos(an)*rr,len*1.05,arc,.16,col,an,-tilt)}}
  for(let k=0;k<12;k++){const an=k/12*2*PI;A(4,'roof',ro+2,Math.sin(an)*.95,yB+Rv*.985,Math.cos(an)*.95,.5,.2,.4,BRASS,an)}                // oculus ring (1.6 m opening)
  roofTop=yB+Rv;L.hgt=roofTop+.4}
 // ---- 9. interior (360 target): flagstones, basin under the oculus, altar, benches ----
 const io=ro+4,inw=round?P.rc-.5:P.cx-.55,ifz=round?P.rc-.5:P.cF-.45,ibz=round?-P.rc+.5:P.cB+.45;
 if(!round)for(let x=-inw;x<inw;x+=1)for(let z=ibz;z<ifz;z+=1)A(3,'interior',io,x+.5,y0+.02,z+.5,.98,.1,.98,pick(FLAG));
 else for(let x=-inw;x<inw;x+=1)for(let z=-inw;z<inw;z+=1)if(Math.hypot(x+.5,z+.5)<inw)A(3,'interior',io,x+.5,y0+.02,z+.5,.98,.1,.98,pick(FLAG));
 const cz0=round?0:(ifz+ibz)/2;                                                                    // basin at the heart (under the oculus when round)
 for(let k=0;k<10;k++){const an=k/10*2*PI;for(let l=0;l<2;l++)A(3,'interior',io+.1+l*.05,Math.sin(an)*1.1,y0+.2+l*.22,cz0+Math.cos(an)*1.1,.74,.2,.3,LIME[1],an)}
 A(5,'interior',io+.3,0,y0+.3,cz0,1.9,.06,1.9,CYAN,0,0,0,1,0);
 const az=round?-3:ibz+1.2;for(let l=0;l<3;l++)A(2,'interior',io+.2+l*.05,0,y0+.3+l*.3,az,1.8-l*.2,.3,.9,PALE);A(5,'interior',io+.4,0,y0+1.05,az,1.4,.08,.7,BRASS);
 let nb=0;for(const sx of[-1,1])for(let z=ibz+1;z<ifz-1.2&&nb<40;z+=1.1)for(let r=0;r<(round?0:Math.max(1,Math.min(4,Math.floor((inw-2.2)/1.3))))&&nb<40;r++){if(Math.abs(z-cz0)<1.4&&r===0)continue;A(2,'interior',io+.5,sx*(inw-.6-r*1.3),y0+.28,z,.5,.45,.9,TIMBER);nb++}
 if(round)for(let k=0;k<20&&nb<40;k++){const an=(k+.5)/20*2*PI;if(Math.abs(an-PI)<.5||an<.5||an>2*PI-.5)continue;A(2,'interior',io+.5,Math.sin(an)*(inw-.5),y0+.28,Math.cos(an)*(inw-.5),1.2,.45,.4,TIMBER,an);nb++}
 L.nbench=nb;
 // ---- 10. fixtures: bronze door, lamps between columns, candle stands, banner poles, offering bowl ----
 const fo=io+4,dz0=round?P.rc:P.cF;
 for(const s of[-1,1]){A(5,'fixtures',fo,s*.75,y0+1.5,dz0+.05,1.4,3,.12,0x5a3d24);A(5,'fixtures',fo,s*.75,y0+1.5,dz0+.14,1.1,.1,.06,BRASS);A(5,'fixtures',fo,s*.75,y0+1.5,dz0+.14,.1,2.6,.06,BRASS)}
 A(5,'fixtures',fo,0,y0+3.1,dz0+.1,3.2,.16,.2,BRASS);A(5,'fixtures',fo,0,y0+3.55,dz0+.1,.5,.5,.1,AMBER,0,0,PI/4,1);
 if(lamps){const row=V==='tholos'?cols:cols.filter(c=>c[1]===P.zF).sort((p,q)=>p[0]-q[0]);for(let i=0;i<row.length-1;i++){const a=row[i],b=row[i+1];if(V!=='tholos'&&0)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
   A(5,'fixtures',fo+.1,mx,y0+4.2,mz,.06,.06,.4,BRASS);A(5,'fixtures',fo+.1,mx,y0+3.95,mz,.26,.34,.26,AMBER,0,0,0,1,1)}}
 for(const sx of[-1,1]){A(5,'fixtures',fo+.2,sx*(stepW/2+.8),3.15,P.sFz+nSteps*tread*.7,.12,5.5,.12,TIMBER);A(5,'fixtures',fo+.2,sx*(stepW/2+.8)+.3,5.6,P.sFz+nSteps*tread*.7,.55,1.8,.04,INDIGO);
  for(let k=0;k<3;k++)A(5,'fixtures',fo+.3,sx*(2.4+k*.5),y0-Hs+.9,P.sFz+nSteps*tread+1.0,.1,.7,.1,BRASS)}
 const bz=P.sFz+nSteps*tread+1.8;A(2,'fixtures',fo+.4,0,.5,bz,1.0,.5,1.0,PALE);A(2,'fixtures',fo+.4,0,.9,bz,1.3,.2,1.3,BRASS);A(5,'fixtures',fo+.4,0,1.05,bz,.7,.08,.7,AMBER,0,0,0,1,0);L.bowl=[L.x+bz*sr,L.z+bz*cr];
 for(const sx of[-1,1])for(let k=0;k<2;k++)A(5,'fixtures',fo+.5,sx*(round?P.r+1.1:P.ex+1.1),y0+.6,(round?-1:-1)*(k?3:-3)+(round?0:(P.zF+P.zB)/2),.2,1.2,.2,BRASS);
 // ---- end: strike the main scaffold last ----
 for(let k=0;k<Math.ceil(nsc/2)-shN;k++)A(6,'strike',fo+5,Math.sin(k*2.4)*(L.ext[0]),1,Math.cos(k*2.4)*(L.ext[0]),.5,.3,.3,TIMBER).strike=1;
 // sort by stage/order, keep foundation first and fin pieces (ph5) after structure of the same ord
 out.forEach((p,i)=>p._i=i);out.sort((p,q)=>p.ord-q.ord||p._i-q._i);out.forEach(p=>delete p._i);
 L.nf=out.filter(p=>p.st==='foundation').length;
 const e=round?P.rs:Math.max(P.sx,Math.abs(P.sFz),Math.abs(P.sBz));
 L.ps=out;L.n=0;L.placed=0;L.nsc=nsc;L.crew=12;L.wt=0;   // no dark core block: the cella is a real hall (the old core, centred on the lot, filled the porch and showed black between the front columns)
 L.shape=round?[1,P.rc+.95]:[0,P.cx+.95,Math.max(Math.abs(P.cF),Math.abs(P.cB))+.95];
 L.rad=radius(V);L.sx=L.x-(round?7:P.sx+2)*cr+(P.sFz+nSteps*tread+3.5)*sr;L.sz=L.z+(round?7:P.sx+2)*sr+(P.sFz+nSteps*tread+3.5)*cr;L.builders=[];
 L.b={x0:L.x-e,x1:L.x+e,z0:L.z-e,z1:L.z+e,off:true};if(ctx.blk)ctx.blk.push(L.b);if(ctx.mark){ctx.mark(L.x,L.z,e+.4,1);ctx.mark(L.sx,L.sz,2.6,2)}
 L.name='Temple of the Rising Water';L.tplan={V,capital,fluted,nSteps,Hs,stepW,y0,hp,rise};st.started=true;return L}
// colour helper (no Three.js in the module): scale a 0xRRGGBB int
function _shade(c,f){const r=Math.min(255,(c>>16&255)*f|0),g=Math.min(255,(c>>8&255)*f|0),b=Math.min(255,(c&255)*f|0);return r<<16|g<<8|b}
// ================= upgrades (9.11: Lv2 bell cote or oculus ring, Lv3 water stair), returned as new pieces =================
// The caller appends them to a fresh L.ps window and re-bakes. Piece format and stage fields match blueprint().
function upgrade(L,lv,ctx){ctx=ctx||{};const p=L.tplan;if(!p)return[];const out=[],cr=Math.cos(L.rot),sr=Math.sin(L.rot),LIME=ctx.LIME||[0xe9e1d0,0xe2d9c6,0xf4efe4,0xdcd2bd],BRASS=ctx.BRASS||0xc79a4b,CYAN=ctx.CYAN||0x33c8e8,SL=ctx.SLATE||[0x8c86a0],AMBER=ctx.AMBER||0xffb85c;
 const A=(ph,o,x,y,z,sx,sy,sz,c,ry=0,rx=0,rz=0,g=0,h=0)=>{const q={ph,x:L.x+x*cr+z*sr,y:L.y+y,z:L.z-x*sr+z*cr,sx,sy,sz,c,ry:ry+L.rot,rx,rz,g,h,st:'lv'+lv,ord:o};out.push(q);return q};
 const top=L.hgt;
 if(lv===2){if(p.V==='tholos'){for(let k=0;k<16;k++){const an=k/16*2*PI;for(let l=0;l<3;l++)A(3,l,Math.sin(an)*1.15,top-.2+l*.22,Math.cos(an)*1.15,.46,.2,.3,LIME[l%3],an)}A(5,4,0,top+1,0,.3,.3,.3,AMBER,.78,.6,0,1,2)}
  else{const y=top-.1;for(let c=0;c<8;c++)for(const[x,z]of[[-1,-.4],[1,-.4],[-1,.4],[1,.4]])A(2,c,x*.9,y+c*.25+.125,z*.9,.3,.23,.3,LIME[c%4]);
   for(const x of[-1.1,1.1])A(2,9,x,y+2.4,0,.3,.5,.9,LIME[2]);A(2,9,0,y+2.9,0,2.6,.2,1.1,LIME[1]);A(5,10,0,y+1.5,0,.4,.5,.3,BRASS);A(5,10,0,y+1.1,0,.2,.35,.2,AMBER,0,0,0,1,1);
   for(let j=0;j<6;j++)for(const s of[-1,1])A(4,11+j*.1,s*(1.3-j*.2),y+3+j*.22,0,1.1,.1,1.4,SL[0],0,0,-s*.6)}}
 else if(lv===3){const wz0=L.tplan.stepW?0:0,z0=(p.V==='tholos'?8.4:p.V==='peripteral'?11.2:7),n=p.nSteps,tread=.55;
  for(let k=0;k<n;k++){const top2=.4+(k+1)*.2,zc=z0+(n-k-.5)*tread;for(const s of[-1,1]){for(let l=0;l<2;l++)A(2,k+l*.1,s*.75,top2+.12+l*.13,zc,.18,.2,tread,LIME[(k+l)%4])}
   A(5,k+.2,0,top2+.02,zc,1.2,.04,tread,CYAN,0,0,0,1,0)}
  const bz=z0+n*tread+.6;for(let k=0;k<10;k++){const an=k/10*2*PI;A(2,n+1,Math.sin(an)*1.3,.3,bz+Math.cos(an)*1.3,.8,.4,.4,LIME[1],an)}A(5,n+2,0,.42,bz,2.4,.05,2.4,CYAN,0,0,0,1,0)}
 return out}
// world y of the gauge water line on the steps: Still at the bottom, Torrent at the top (9.11 river gauge)
function waterLine(L,step){const p=L.tplan;if(!p)return null;return L.y+.4+Math.max(0,Math.min(3,step|0))/3*p.Hs}
// ================= hooks =================
function install(OORT,ctx){ctx=ctx||{};
 OORT.filter('foundational.eligible','temple',(list,s)=>{const c=candidate(s);return c?list.concat([c]):list});
 OORT.handle('foundational.start','temple',(id,at)=>{if(id!=='temple'||!ctx.startLot)return;const L=ctx.startLot(false,'temple',at||null);if(L)st.lotKey=L.bseed!=null?L.bseed:true;return L||undefined});
 OORT.on('dawn','temple',()=>{const L=ctx.lots&&ctx.lots().find(l=>l.kind==='temple');if(!L||!L.done)return;
  st.waited=0;if(ctx.isLoafday&&ctx.isLoafday()){st.rites++;if(OORT.emit)OORT.emit('temple.rite',{L,rites:st.rites})}},{order:70});
 return TEMPLE}
const saveState=()=>JSON.parse(JSON.stringify(st)),loadState=s=>{if(s)Object.assign(st,s)},reset=()=>{Object.assign(st,{variant:null,started:false,lotKey:null,rites:0,offerings:0,waited:0})};
const TEMPLE={VARIANTS,STAGES,variant,radius,candidate,aff,blueprint,upgrade,waterLine,install,saveState,loadState,reset,state:st};
return TEMPLE})();
if(typeof module!=='undefined')module.exports=TEMPLE;
