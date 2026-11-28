// ---------- the grain chain: field to loaf (Living World Spec 11A.3a, Layout "Producer adjacency", Layout 16.2b) ----------
// One module, inlined inside the game closure after bazaar.js (see grain.ADOPT.md). It registers itself through OORT.on and wraps a few
// game functions (jTick, bTick, hmFull, hmWorker, ecPayer) the way e4-game.js wraps blueprint and person. Nothing in oort-game/src is edited.
//
// The chain, in game units. 1 sack of grain (ST.wheat) = 2 flour (ST.flour) = 4 loaves (ST.bread), the same ratios the game already used.
//   plot -> farmers -> grain drop (a tarp stack by the first field, then the Granary at the lane head) -> millers carry sacks up the
//   mill lane -> the mill grinds what the WIND allows -> bakers carry flour down the flour road -> oven -> bread.
// Before a windmill the hamlet grinds at the oven on a hand quern (30 loaves a day, any wind). The windmill tower on the cliff stands from
// day one but its sails are only hung when the foundational roll picks it (spec 11A.3a rule 4, layout 16.2b). Wind is seeded weather
// (weeks of Still, Steady, Swift and Gale, a gentle afternoon swell, a safety lock above 0.9), so a calm week stalls the mill and the
// granary and the flour store ride it out. Further mills, ovens, granaries, fields and the masons' banker shed at the quarry are SITED
// by the producer adjacency rule, exp(-d/L) with d the walk along worn paths, and BUILT in stages by detached builders from real stock.
// Nothing is timed by a day number: eligibility comes from city state, and seeded luck (stream 'foundational', pity cap 16, stall guard
// 8 days) decides the moment. Every number is a tuning guess. All geometry is original and procedural (boxes, cylinders, cones).
const GNC={loaf:1,sack:4,                 // loaves per person per day in this game; loaves per sack
 mill:400,quern:30,                       // bread-equivalents a day: spec 800 and 60 are for 2 loaves a person, this game eats 1
 barn:150,granary:3000,                   // grain capacity in sacks: the tarp stack, and 12,000 loaf-equivalents per granary
 days:3,plotFeeds:40,unstaffed:.4,        // days of bread kept as flour; people one plot feeds; mill speed with no miller
 spG:.0005,spF:.0015,millMax:8};          // spoilage a day: grain 0.05 percent, flour 0.15 percent (doubled when GN.moist is above 0.6)
const GNS={                               // build stages: days, dressed stone (ashlar), beams
 mill:[{d:1.6,a:500,b:20},{d:2.6,a:900,b:40},{d:1.6,a:0,b:120},{d:2.2,a:0,b:140}],
 granary:[{d:1.4,a:300,b:10},{d:2.2,a:500,b:140},{d:1.6,a:0,b:120}],
 oven:[{d:1,a:200,b:10},{d:1.6,a:350,b:30},{d:1,a:40,b:30}],
 banker:[{d:1,a:60,b:40},{d:1.4,a:160,b:60}],
 field:[{d:1.5,a:0,b:0}]};
const GNRAD={mill:3.4,granary:4.4,oven:3.6,banker:4.8,field:6.5};
const GN={v:1,init:0,all:[],nid:0,nf:0,fseen:0,wait:{},short:0,hOn:0,sold:0,milled:0,fq:0,wind:.3,dir:0,vd:0,moist:0,why:'',gOn:0,idle:0};
const GNV={};                             // meshes, never saved
const gnR=()=>OORT.rng('grain')();
const gnSeed=()=>(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126)|0;
const gnH=(a,b)=>{let h=(a^Math.imul(b+1,0x9E3779B1))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const gnSm=x=>x*x*(3-2*x);
// ---- wind: seeded weeks, a day jitter, an afternoon swell, blended across week boundaries; a pure function of the seed and T ----
function gnBase(w){const s=gnSeed(),r=gnH(s,w*7+1);let b=r<.2?.1+.04*gnH(s,w*7+2):r<.6?.26+.08*gnH(s,w*7+3):r<.9?.44+.14*gnH(s,w*7+4):.7+.16*gnH(s,w*7+5);return b}
function gnWindAt(t){const s=gnSeed(),w=Math.floor(t/7),f=t/7-w,a=gnBase(w),b=gnBase(w+1),base=a+(b-a)*gnSm(clamp((f-.93)/.07,0,1)),d=Math.floor(t);
 let v=base+(gnH(s,d*3+11)-.5)*.16+.07*Math.sin(((t%1)-.35)*2*PI);if(base>.68&&gnH(s,d*3+12)<.3)v=Math.max(v,.93);return clamp(v,0,1)}
const gnWF=w=>w<.1||w>.9?0:clamp(.3+1.4*w,0,1.6);
const gnDirAt=t=>{const s=gnSeed(),w=Math.floor(t/7);return 2*PI*gnH(s,w*5+77)+.5*Math.sin(t*.9+gnH(s,w)*6)};
// ---- stocks ----
const gnOf=k=>GN.all.filter(b=>b.kind===k);
const gnLive=k=>GN.all.filter(b=>b.kind===k&&b.on);
const gnPop=()=>agents.length;
const gnTarget=()=>Math.max(12,GNC.days*gnPop()*GNC.loaf/2);              // flour units: three days of bread
const gnCap=()=>GNC.barn+gnLive('granary').length*GNC.granary;
const gnFeeds=()=>GNC.quern+gnLive('mill').length*GNC.mill*.76;           // people the bread supply feeds on average wind
function gnStore(n){const c=gnCap(),room=Math.max(0,c-ST.wheat),k=Math.min(n,room);ST.wheat+=k;
 if(n>k){GN.sold+=n-k;if(typeof EC!=='undefined'&&EC&&typeof mint==='function')mint(EC.chest,(n-k)*GNC.sack*BASEP.loaf*.5*DR,'Surplus grain sold off')}}   // the imports valve at 0.5 of base price
function gnDrop(){const g=gnLive('granary');if(!g.length)return GN.stack||{x:ML.x-26,z:ML.z+40};let b=g[0],d=1e9;for(const x of g){const e=Math.hypot(x.x-ML.x,x.z-ML.z);if(e<d){d=e;b=x}}return gnDoor(b,3.6)}
const gnDoor=(b,r)=>({x:b.x+Math.sin(b.rot)*r,z:b.z+Math.cos(b.rot)*r});
// ---- producer adjacency (layout adj.md): exp(-d/L), d the walk to the nearest source, 1.25 times the straight line as the cheap guess ----
const GNADJ={baker:{L:35,src:()=>[...gnOf('mill').map(b=>[b.x,b.z]),...gnOf('granary').map(b=>[b.x,b.z]),...plots.map(p=>[p.x,p.z])]},
 miller:{L:40,src:()=>plots.map(p=>[p.x,p.z])},farmer:{L:30,src:()=>plots.map(p=>[p.x,p.z])},
 mason:{L:40,src:()=>[[QW.x,QW.z]]},quarrier:{L:30,src:()=>[[QW.x,QW.z]]},sawyer:{L:35,src:()=>[[SP.x,SP.z]]},smith:{L:50,src:()=>[[MY.x,MY.z],[QW.x,QW.z]]}};
GN.adj=(trade,x,z)=>{const A=GNADJ[trade];if(!A)return 0;const S=A.src();if(!S.length)return 0;let d=1e9;for(const s of S)d=Math.min(d,Math.hypot(x-s[0],z-s[1])*1.25);return Math.exp(-d/A.L)};
GN.adjBias=trade=>(x,z)=>150*GN.adj(trade,x,z);                            // pass to findSite(rad,bias): its score adds bias*.01, so this is the 1.5 of the layout score
// ---- siting ----
function gnPathLen(s,px,pz){const p=astar(s[0],s[1],px,pz);if(!p||!p.length)return 999;let d=0,x=s[0],z=s[1];for(const q of p){d+=Math.hypot(q[0]-x,q[1]-z);x=q[0];z=q[1]}return d}
function gnSite(kind,srcs,o={}){if(!srcs.length)return null;const rad=GNRAD[kind],L=o.L||35,reach=o.reach||55,cand=[];
 for(let t=0;t<(o.tries||300);t++){const s=srcs[gnR()*srcs.length|0],a=gnR()*PI*2,r=rad+4+gnR()*reach,px=s[0]+Math.cos(a)*r,pz=s[1]+Math.sin(a)*r;
  if(px<-158||px>158||pz<-220||pz>-10)continue;if(o.box&&(px<o.box[0]||px>o.box[1]||pz<o.box[2]||pz>o.box[3]))continue;
  let ok=1,hi=-1e9,lo=1e9;const R=rad+.8;for(let dz=-R;dz<=R&&ok;dz+=1.5)for(let dx=-R;dx<=R;dx+=1.5){if(dx*dx+dz*dz>R*R)continue;const q=CJ(pz+dz)*GW+CI(px+dx);if(solid[q]||tread[q]>=6){ok=0;break}const h=hg[q];if(h>hi)hi=h;if(h<lo)lo=h}
  if(!ok||hi-lo>(o.slope||2.6))continue;
  if(lots.some(l=>Math.hypot(l.x-px,l.z-pz)<(l.rad||KR.hall)+rad+2.5)||GN.all.some(b=>Math.hypot(b.x-px,b.z-pz)<GNRAD[b.kind]+rad+3))continue;
  let bt=0,bx=0,bz=0;for(let k=0;k<16;k++){const aa=k*PI/8,rr=rad+3.5+(k&1)*4,q=CJ(pz+Math.sin(aa)*rr)*GW+CI(px+Math.cos(aa)*rr);if(tread[q]>bt&&!(solid[q]&1)){bt=tread[q];bx=px+Math.cos(aa)*rr;bz=pz+Math.sin(aa)*rr}}
  if(bt<6&&!o.free)continue;
  let near=null,nd=1e9;for(const q of srcs){const e=Math.hypot(px-q[0],pz-q[1]);if(e<nd){nd=e;near=q}}
  if(o.cap&&GN.all.filter(b=>b.kind===kind&&Math.hypot(b.x-near[0],b.z-near[1])<40).length>=6)continue;       // no more than 6 of a trade around one source
  let loc=0;for(let k=0;k<8;k++)loc+=hAt(px+Math.cos(k*PI/4)*14,pz+Math.sin(k*PI/4)*14);const cv=hAt(px,pz)-loc/8,
   nb=Math.min(5,lots.filter(l=>l.done&&Math.hypot(l.x-px,l.z-pz)<18).length)/5,fl=1-Math.max((hi-lo)/(2*rad)-.05,0)*4,aff=o.aff?o.aff(px,pz,cv):0;
  cand.push({x:px,z:pz,rot:bt?Math.atan2(bx-px,bz-pz):gnR()*PI*2,src:near,base:2*aff+nb+1.5*fl+.6*gnR(),adj:Math.exp(-nd*1.25/L)})}
 if(!cand.length)return null;cand.sort((a,b)=>(b.base+1.5*b.adj)-(a.base+1.5*a.adj));let best=null,bs=-1e9;
 for(const c of cand.slice(0,3)){const d=gnPathLen(c.src,c.x,c.z),s=c.base+1.5*Math.exp(-d/L);if(s>bs){bs=s;best=c}}   // the finalists are rescored on the real walk
 return best}
// ---- building views (original procedural geometry; every part is a box, cylinder, cone or sphere) ----
const gnPP=(g,s,geo,col,x,y,z,sx,sy,sz,ry,basic)=>{const m=part(geo,col,g,x,y,z,sx,sy,sz,basic);if(ry)m.rotation.y=ry;m.userData.s=s;return m};
function gnView(B){if(B.base&&(B.kind==='mill'||B.kind==='oven'))return;const g=new THREE.Group,y=hAt(B.x,B.z);g.position.set(B.x,y,B.z);g.rotation.y=B.rot;scene.add(g);const V=GNV[B.id]={g,fill:[]},P=(...a)=>gnPP(g,...a);
 if(B.kind==='mill'){P(0,GC,LIME[3],0,.25,0,3.5,.5,3.5);P(0,GC,SLATE[1],0,.55,0,3.2,.12,3.2);
  P(1,GR,LIME[0],0,4.6,0,2.7,8.8,2.7);P(1,GU,LIME[3],0,1.6,0,5.6,.22,5.6);P(1,GU,LIME[3],0,4.1,0,4.5,.2,4.5);P(1,GB,0x5a3d24,0,1.15,2.3,1.2,2.1,.2);P(1,GB,AMBER,0,5.3,1.55,.5,.8,.12,0,1);P(1,GB,AMBER,0,7,1.25,.5,.8,.12,0,1);
  P(2,GU,TIMBER,0,8.6,0,5.2,.3,5.2);for(let k=0;k<12;k++){const a=k*PI/6;P(2,GB,TIMBER,Math.cos(a)*2.5,9.2,Math.sin(a)*2.5,.1,.8,.1)}
  const cap=new THREE.Group;cap.position.y=9.7;cap.userData.s=2;g.add(cap);part(GK,VERD[0],cap,0,1.2,0,2.6,2.8,2.6);part(GU,INDIGO,cap,0,0,0,2.2,.4,2.2);
  const sails=new THREE.Group;sails.position.set(0,.5,2.4);sails.userData.s=3;cap.add(sails);for(let k=0;k<4;k++){const a=new THREE.Group;a.rotation.z=k*PI/2;sails.add(a);part(GB,TIMBER,a,0,3.2,0,.16,6.4,.12);part(GB,0xf1ead8,a,.62,3.6,0,1.1,4.8,.04)}
  part(GC,BRASS,sails,0,0,-.4,.2,1,.2).rotation.x=PI/2;V.cap=cap;V.sails=sails;
  for(const[dx,dz]of[[-2.2,-2.2],[2.2,-2.2],[-2.2,2.2],[2.2,2.2]]){const p=P(9,GB,TIMBER,dx,2.6,dz,.14,5.2,.14);p.userData.sc=1}}
 else if(B.kind==='granary'){for(const[dx,dz]of[[-2.3,-1.4],[0,-1.4],[2.3,-1.4],[-2.3,1.4],[0,1.4],[2.3,1.4]]){P(0,GU,SLATE[1],dx,.4,dz,.55,.8,.55);P(0,GU,SLATE[0],dx,.86,dz,1,.18,1)}P(0,GB,TIMBER,0,1.05,0,7,.2,4.8);
  P(1,GB,0xa8835a,0,2.35,0,6.4,2.4,4.2);for(let k=-2;k<=2;k++)P(1,GB,0x7d5f3f,k*1.25,2.35,2.12,.08,2.4,.06);P(1,GB,0x5a3d24,0,2.05,2.14,1.7,1.9,.1);for(const x of[-2.2,2.2])P(1,GB,0x2b2a3d,x,3,2.14,.7,.16,.06);
  for(const s of[-1,1]){const r=P(2,GB,0xb85c40,0,4.15,s*1.3,7.2,.16,2.9);r.rotation.x=s*.52}P(2,GB,TIMBER,0,4.9,0,7.4,.16,.16);{const gf=P(2,GK,0xa8835a,0,4.12,0,1,1,1,PI/4);gf.scale.set(4.5,1.12,2.9)}
  P(3,GB,TIMBER,0,.52,3.5,2.2,.14,2.6).rotation.x=.38;P(3,GB,AMBER,2.6,3.4,2.2,.3,.4,.3,0,1);
  for(let k=0;k<14;k++){const m=P(3,GB,k%3?0xd9b25a:0xc9a24c,-2.6+(k%7)*.8,1.35+(k/7|0)*.34,-.1+(k%2)*.3,.6,.3,.42,(k%5)*.3);m.userData.fill=k;V.fill.push(m)}
  for(const[dx,dz]of[[-3.4,-2.3],[3.4,-2.3],[-3.4,2.3],[3.4,2.3]]){const p=P(9,GB,TIMBER,dx,2.6,dz,.14,5.2,.14);p.userData.sc=1}}
 else if(B.kind==='oven'){P(0,GB,LIME[3],0,.08,0,6.4,.16,5.4);P(1,GB,LIME[0],0,1.4,0,4.6,2.7,3.6);for(const[dx,dz]of[[-2.3,-1.8],[2.3,-1.8],[-2.3,1.8],[2.3,1.8]])P(1,GB,TIMBER,dx,1.4,dz,.2,2.8,.2);P(1,GB,0x5a3d24,0,1.05,1.84,.9,2,.1);P(1,GB,AMBER,1.3,1.8,1.85,.6,.6,.08,0,1);
  const rf=P(2,GK,0xc4623f,0,3.9,0,3.7,1.8,3.1,PI/4);rf.scale.set(3.7,1.8,3.1);P(2,GB,LIME[3],1.4,4.4,-.9,.6,2,.6);
  P(3,GS,LIME[1],-3.1,.7,.4,1.3,1.1,1.3);P(3,GB,0xff8a2a,-3.1,.55,1.6,.6,.45,.1,0,1);P(3,GB,TIMBER,3.3,.5,.6,1.8,1,.9);for(let k=0;k<5;k++)P(3,GB,0xc98a4a,3+k*.3,1.08,.6,.22,.14,.4,.3);P(3,GB,0xc4623f,0,2.9,3.3,4.8,.12,1.8);for(const x of[-2.2,2.2])P(3,GB,TIMBER,x,1.45,4.1,.14,2.9,.14)}
 else if(B.kind==='banker'){P(0,GB,LIME[3],0,.05,0,9.6,.1,7.6);for(const[dx,dz]of[[-4,-2.8],[4,-2.8],[-4,2.8],[4,2.8]])P(0,GB,TIMBER,dx,1.5,dz,.22,3,.22);
  // pitched roof on the open shed (was one flat blue-grey slab): two slate-grey timber-boarded slopes, ridge beam, tie beams, middle posts
  for(const sz of[-1,1]){const r=P(1,GB,0x7b7468,0,3.78,sz*1.72,9.6,.14,3.75);r.rotation.x=sz*.38}P(1,GB,TIMBER,0,4.47,0,9.8,.2,.2);
  for(const dx of[-4,0,4])P(1,GB,TIMBER,dx,3.05,0,.16,.16,6.2);for(const dz of[-2.8,2.8])P(0,GB,TIMBER,0,1.5,dz,.22,3,.22);for(const dx of[-4,4])P(1,GB,TIMBER,dx,3.4,0,.14,.9,.14);P(1,GB,LIME[1],-1.6,.8,-.6,2.2,.9,1);P(1,GB,LIME[2],1.6,.8,-.6,2.2,.9,1);P(1,GB,LIME[0],-1.6,1.4,-.6,1.3,.4,.7,.2);
  P(1,GB,SLATE[0],-3.2,.45,2,1.6,.9,1.3);P(1,GB,SLATE[2],-1.8,.35,2.2,1.1,.7,1);P(1,GB,0x2b2a3d,3,.12,2,.7,.08,.14,.3);
  P(0,GB,0x8f877a,7.1,.15,-.4,3.6,.3,3.8);P(1,GB,LIME[1],7.1,1.25,-.4,3.4,2.2,3.6);for(const[dx,dz]of[[-1.7,-1.8],[1.7,-1.8],[-1.7,1.4],[1.7,1.4]])P(1,GB,TIMBER,7.1+dx,1.25,-.4+dz,.18,2.2,.18);
  for(const sz of[-1,1]){const r=P(1,GB,0xb85c40,7.1,2.82,-.4+sz*1.02,3.9,.12,2.25);r.rotation.x=sz*.5}P(1,GB,TIMBER,7.1,3.35,-.4,4,.14,.14);
  {const gb=P(1,GK,LIME[1],7.1,2.8,-.4,1,1,1,PI/4);gb.scale.set(2.4,1.05,2.4)}P(1,GB,0x5a3d24,7.1,1,1.42,.8,1.6,.08);P(1,GB,AMBER,6.1,1.6,1.42,.4,.4,.06,0,1)}
 gnShow(B)}
function gnShow(B){const V=GNV[B.id];if(!V)return;const done=B.st>=GNS[B.kind].length;V.g.traverse(o=>{const s=o.userData&&o.userData.s;if(s==null||o===V.g)return;o.visible=o.userData.sc?!done:s<B.st||(s===B.st&&!!B.half)})}
// base buildings: the windmill tower stands from day one, sails hung only when commissioned
function gnMark(B){const r=GNRAD[B.kind];if(B.kind==='field')return;mark(B.x,B.z,r*.72,1);mark(B.x,B.z,r+3,2)}
function gnFieldMk(x,z){const y=hAt(x,z),g=new THREE.Group,mt=new THREE.MeshLambertMaterial({color:0x6f9a4a});put(H,x,y+.06,z,11,.12,10,0x5a4632,0,0,0,.05);
 for(let k=0;k<8;k++){const r=new THREE.Mesh(GB,mt);r.scale.set(10.4,1.1,.5);r.position.set(0,.55,-4.2+k*1.2);g.add(r)}g.position.set(x,y+.1,z);scene.add(g);plots.push({x,z,g,mt,grow:0,tk:0});mark(x,z,7.5,2)}
// ---- starting and finishing buildings ----
function gnMk(kind,x,z,rot,o){const B=Object.assign({id:++GN.nid,kind,x,z,rot,st:0,pr:0,on:0,go:0,paid:0,crew:0,rad:GNRAD[kind]},o);GN.all.push(B);if(!o||!o.base)gnMark(B);gnView(B);return B}
function gnBegin(kind,site,o){const B=gnMk(kind,site.x,site.z,site.rot,Object.assign({go:1},o));return B}
function gnNews(s){if(!fast){log(`Day ${day}: ${s}`);tone(523,.5,.07);tone(659,.5,.06,.18)}}
function gnFinish(B){B.on=1;B.go=0;gnShow(B);
 if(B.kind==='mill'){gnNews(B.base?'the millwrights hang the sails on the windmill. It grinds when the wind lets it. Grain goes up the lane, flour comes down the road.':'a new windmill turns on the rim. The old one will not have to carry the town alone.');if(!GN.gOn){GN.gOn=1;GN.fq+=2}}
 else if(B.kind==='granary')gnNews('the granary is roofed. Grain keeps there, and a bad harvest is a smaller problem.');
 else if(B.kind==='oven')gnNews('a new bakehouse lights its oven by the fields.');
 else if(B.kind==='banker')gnNews('the masons set up a banker shed at the quarry. Rough blocks are dressed where they are cut.');
 else if(B.kind==='field'){gnFieldMk(B.x,B.z);gnNews('a new field is sown on the meadow.')}
 GN.wait[B.kind==='mill'?'windmill':B.kind]=0}
// builders: a site takes up to two idle-ish builders, who walk there and work it (bTick is wrapped below)
function gnCrew(B){let have=agents.filter(a=>a.gs===B.id).length;if(have>=2)return;
 const pool=agents.filter(a=>a.cls==='worker'&&!a.job&&!a.gs&&a.carry&&!a.carry.visible&&!a.air&&(a.st==='rest'||a.st==='idle'||a.st==='back')).sort((a,b)=>Math.hypot(a.x-B.x,a.z-B.z)-Math.hypot(b.x-B.x,b.z-B.z));
 for(const a of pool){if(have>=2)break;a.gs=B.id;have++}}
function gnProgress(dd){for(const B of GN.all){if(!B.go||B.on)continue;const S=GNS[B.kind],st=S[B.st];if(!st){gnFinish(B);continue}
  if(!B.paid){if(ST.ashlar<st.a||ST.beam<st.b){B.wait=1;continue}ST.ashlar-=st.a;ST.beam-=st.b;B.paid=1;B.wait=0;
   if(typeof EC!=='undefined'&&EC&&typeof pay==='function'){pay(EC.chest,EC.till.yard,st.a*EC.P.brick*DR,'bricks for the '+B.kind,1);pay(EC.chest,EC.till.sawpit,st.b*EC.P.beam*DR,'beams for the '+B.kind,1)}}
  if(!work)continue;const near=agents.filter(a=>a.gs===B.id&&Math.hypot(a.x-B.x,a.z-B.z)<9).length;B.crew=near;
  B.pr+=dd*(near?.45+.55*Math.min(2,near)/2:.15)/st.d*(hungry?.6:1);if(B.pr>=.4&&!B.half){B.half=1;gnShow(B)}if(B.pr>=1){B.pr=0;B.paid=0;B.half=0;B.st++;gnShow(B);if(B.st>=S.length)gnFinish(B)}}}
bTick=(f=>function(a,dt){if(!a.gs)return f(a,dt);const B=GN.all.find(b=>b.id===a.gs);if(!B||B.on||!B.go){a.gs=0;a.bag=null;a.st='back';a.swing=0;return f(a,dt)}if(!work)return f(a,dt);
 if(a.path.length)return;a.sit=0;if(Math.hypot(a.x-B.x,a.z-B.z)>6.5){a.path=route(a,B.x+(gnR()-.5)*4,B.z+Math.sin(B.rot)*0+3.4);a.swing=0;return}
 a.face=Math.atan2(B.x-a.x,B.z-a.z);a.swing=1;a.st='work';if(typeof wsChip==='function'&&gnR()<dt*.4)wsChip(B.x+(gnR()-.5)*3,hAt(B.x,B.z)+1.3,B.z+(gnR()-.5)*3,0xcfc6b0,2,1.2)})(bTick);
// ---- the quern, the mill, spoilage (per tick) ----
function gnTick(dt){if(!GN.init)gnInit();if(!lots.seeded||GN.init<2)return;const dd=dt/DAY,pop=gnPop(),tgt=gnTarget();
 millT=-1e9;GN.wind=gnWindAt(T);const wf=gnWF(GN.wind);gnProgress(dd);
 const ms=gnLive('mill');
 for(const m of ms){const crew=m.mc|0;m.acc=(m.acc||0)+GNC.mill*wf*(crew?1:GNC.unstaffed)*dd/GNC.sack;m.run=0;
  while(m.acc>=1&&ST.wheat>=1&&ST.flour<tgt){ST.wheat--;ST.flour+=2;m.acc--;GN.milled++;m.run=1}if(m.acc>1)m.acc=1}
 if(!ms.length||ST.flour<tgt*.33){GN.qa=(GN.qa||0)+GNC.quern*dd/GNC.sack;while(GN.qa>=1&&ST.wheat>=1&&ST.flour<tgt){ST.wheat--;ST.flour+=2;GN.qa--;GN.milled++}if(GN.qa>1)GN.qa=1}
 GN.sg=(GN.sg||0)+ST.wheat*GNC.spG*(1+(GN.moist>.6?1:0))*dd;GN.sf=(GN.sf||0)+ST.flour*GNC.spF*(1+(GN.moist>.6?1:0))*dd;
 if(GN.sg>=1){const n=Math.floor(GN.sg);ST.wheat=Math.max(0,ST.wheat-n);GN.sg-=n}if(GN.sf>=1){const n=Math.floor(GN.sf);ST.flour=Math.max(0,ST.flour-n);GN.sf-=n}}
// a stalled chain tells you where (spec rule 5)
function gnWhy(){const pop=gnPop(),cap=gnCap(),tgt=gnTarget(),ms=gnLive('mill'),wf=gnWF(GN.wind);
 if(!ms.length&&ST.wheat>=1&&ST.flour<tgt*.25)return'The hand quern is the limit: the windmill sails are not hung yet.';
 if(ST.wheat<Math.max(3,pop*.2)&&ST.flour<tgt*.2)return'The granary is empty: the fields are the shortage.';
 if(ST.wheat>=Math.min(cap*.5,pop*.6)&&ST.flour<tgt*.25)return ms.length&&wf===0?(GN.wind>.9?'The sails are furled in the gale.':'Becalmed: the mill waits for wind.'):ms.length&&!ms.some(m=>m.mc)?'No miller at the mill.':'Grain is waiting: the mill is the shortage.';
 if(ST.flour>=tgt*.6&&ST.bread<pop)return'Flour is waiting: the oven or the carts are the shortage.';return''}
const gnWindWord=w=>w<.1?'Still':w>.9?'Gale':w<.35?'Light':w<.6?'Steady':'Swift';
// ---- per-frame: sails follow the wind, dust at the door, sacks in the granary, the mill board ----
function gnFrame(dt){if(GN.init<2)return;let d=GN.dir-GN.vd;d=Math.atan2(Math.sin(d),Math.cos(d));GN.vd+=d*Math.min(1,dt*.15);GN.dir=gnDirAt(T);
 const w=GN.wind,spin=w<.1||w>.9?0:.3+2.4*w;
 for(const m of gnLive('mill')){m.sp=(m.sp||0)+(spin-(m.sp||0))*Math.min(1,dt*.8);m.ang=(m.ang||0)+m.sp*dt;
  if(m.base){const s=ML.s;s.visible=true;s.rotation.y=GN.vd;s.position.set(ML.x+Math.sin(GN.vd)*2.5,7.9,ML.z+Math.cos(GN.vd)*2.5);s.rotation.z=m.ang;s.scale.setScalar(w>.9?.55:1)}
  else{const V=GNV[m.id];if(V){V.cap.rotation.y=GN.vd-m.rot;V.sails.rotation.z=m.ang;V.sails.scale.setScalar(w>.9?.55:1)}}
  if(m.run&&typeof wsChip==='function'&&nowT-(m.dt||0)>1100){m.dt=nowT;const dr=gnDoor(m,2.6);wsChip(dr.x,hAt(m.x,m.z)+1.3,dr.z,0xf4efe4,3,1.8)}}
 const fill=clamp(ST.wheat/Math.max(1,Math.min(gnCap(),GNC.granary)),0,1);
 for(const g of gnLive('granary')){const V=GNV[g.id];if(V)V.fill.forEach((m,i)=>m.visible=i<Math.ceil(fill*14))}
 if(GN.stack&&GN.stack.m){const k=clamp(ST.wheat/GNC.barn,.08,1);GN.stack.m.scale.y=.4+1.3*k;GN.stack.m.position.y=hAt(GN.stack.x,GN.stack.z)+.2+.65*k;GN.stack.m.parent.visible=!gnLive('granary').length}
 if(GN.board&&(GN.bt=(GN.bt||0)-dt)<=0&&Math.hypot(GN.board.x-PL.x,GN.board.z-PL.z)<50){GN.bt=1;gnBoard()}}
function gnBoard(){const pop=gnPop(),ms=gnLive('mill'),w=GN.wind;GN.why=gnWhy();
 wsDraw(GN.board,[`Wind: ${gnWindWord(w)}, ${ms.length?(gnWF(w)?'sails turning':w>.9?'sails furled':'sails still'):'sails not hung yet'}`,`Grain ${ST.wheat|0} of ${gnCap()} sacks · flour ${ST.flour|0}`,`Bread ${ST.bread|0} for ${pop} people`,GN.why||`${GN.milled} sacks ground so far`])}
// ---- the people: bakers, farmers, millers (and masons at the banker shed) ----
const gnOvenOf=a=>{let O=GN.all.find(b=>b.id===a.ov&&b.on);if(O)return O;const os=gnLive('oven');let b=null,s=1e9;for(const o of os){const n=agents.filter(x=>x.ov===o.id).length*20+Math.hypot(o.x-a.x,o.z-a.z)*.01;if(n<s){s=n;b=o}}a.ov=b&&b.id;return b};
const gnMillOf=a=>{let M=GN.all.find(b=>b.id===a.mill&&b.on);if(M)return M;const ms=gnLive('mill');let b=null,s=1e9;for(const m of ms){if((m.mc|0)<s){s=m.mc|0;b=m}}a.mill=b&&b.id;if(b)b.mc=(b.mc|0)+1;return b};
function gnFlourSrc(O){const ms=gnLive('mill');if(!ms.length)return null;let b=null,s=1e9;for(const m of ms){const d=Math.hypot(m.x-O.x,m.z-O.z);if(d<s){s=d;b=m}}return b}
function gnFarmer(a){const pop=gnPop();
 if(a.st==='go'){if(ST.wheat>=gnCap()){a.t=4;return}a.st='reap';a.t=10/toolM(a)}
 else if(a.st==='reap'){a.plot.grow=0;a.plot.tk=0;a.plot=null;carry(a,0xd9b25a);const D=gnDrop();a.path=route(a,D.x+rnd()*3-1.5,D.z+rnd()*3-1.5);a.st='haul'}
 else{if(a.st==='haul'){gnStore(6);a.carry.visible=false}if(ST.wheat+6>gnCap()){a.t=6;a.st='idle';return}const p=plots.find(p=>p.grow>=1&&!p.tk),q=p||pick(plots);a.path=route(a,q.x+rnd()*8-4,q.z+rnd()*6-3);if(p){p.tk=1;a.plot=p;a.st='go'}else{a.t=6;a.st='idle'}}}
function gnBaker(a){const pop=gnPop(),O=gnOvenOf(a);if(!O){a.t=5;return}const door=gnDoor(O,O.base?0:2.8),dx=O.base?O.x+.5:door.x,dz=O.base?O.z+2.6:door.z;
 if(a.st==='tobake'){a.t=8/toolM(a);a.st='bake';a.face=PI;return}
 if(a.st==='bake'){ST.bread+=a.n*2;a.carry.visible=false;a.n=0;a.st='idle';return}
 if(a.st==='tomill'||a.st==='quern'){const n=Math.min(30,ST.flour|0);if(n<2){a.t=5;return}ST.flour-=n;a.n=n;carry(a,0xf4efe4);a.path=route(a,dx,dz);a.st='tobake';return}
 if(ST.bread>=Math.max(60,pop*5*GNC.loaf)){a.t=5;return}                    // the oven bakes to five days of cover, not without end
 const M=gnFlourSrc(O);if(M){const d=gnDoor(M,2.9);a.path=route(a,d.x,d.z);a.st='tomill'}else{a.path=route(a,dx+1.2,dz+.4);a.st='quern'}}      // no mill yet: the quern is at the oven door
function gnMiller(a){const M=gnMillOf(a);if(!M){a.t=6;return}const door=gnDoor(M,2.9);
 if(a.st==='haulM'){a.carry.visible=false;a.st='grind';a.t=7/toolM(a);a.face=Math.atan2(M.x-a.x,M.z-a.z);return}
 if(a.st==='grind'){a.st='idle';a.t=.5;return}
 if(a.st==='fetch'){carry(a,0xd9b25a);a.path=route(a,door.x,door.z);a.st='haulM';return}
 if(ST.wheat<1){a.t=5;return}const D=gnDrop();a.path=route(a,D.x+rnd()*2-1,D.z+rnd()*2-1);a.st='fetch'}
// masons at the banker shed: the quarrier's haul is only a few steps, the masons dress there and wheel finished stone to the yard in batches
function gnQuarrier(a,B){if(a.st==='go'){a.st='cut';a.t=12/toolM(a);a.face=-1.6}else if(a.st==='cut'){carry(a,SLATE[0]);a.w=3;const d=gnDoor(B,3.4);a.path=route(a,d.x,d.z);a.st='haul'}
 else{if(a.st==='haul'){ST.rough+=8;ST.mined=(ST.mined||0)+8;if(typeof ecMade==='function')ecMade('rough',8);a.carry.visible=false;a.w=1}a.path=route(a,QW.x+rnd()*6-1,QW.z+rnd()*14-7);a.st='go'}}
function gnMason(a,B){if(a.st==='work'){a.bank=(a.bank|0)+48;a.st='at'}
 if(a.st==='wheel'){ST.ashlar+=a.bank;a.bank=0;a.carry.visible=false;a.st='idle';return}
 if(a.bank>=144){carry(a,LIME[0]);a.path=route(a,MY.x-1.6+a.k*3.2,MY.z+2);a.st='wheel';return}
 if(a.st!=='at'){a.path=route(a,B.x-2.4+a.k*3.2,B.z+Math.cos(B.rot)*1.6);a.st='at';return}
 if(ST.rough>=1&&(typeof hmCap!=='function'||!hmCap(true))){ST.rough--;a.t=7/toolM(a);a.st='work';a.face=B.rot+PI}else a.t=2}
jTick=(f=>function(a,dt){const J=a.job,B=(J==='quarrier'&&!a.miner||J==='mason'&&!a.smelter)&&GN.init>1?gnLive('banker')[0]:null;   // ore.js sub-roles (miner, smelter) keep their own jobs
 if(!(J==='farmer'||J==='baker'||J==='miller'||B)||GN.init<2)return f(a,dt);
 if(a.path.length)return;if(!work){a.sit=1;a.swing=0;return}a.sit=0;if(a.t>0){a.t-=dt*(hungry?.6:1);a.swing='cut work chop reap bake grind'.includes(a.st);return}a.swing=0;
 if(typeof hmFull==='function'&&J!=='farmer'&&hmFull(a)){a.t=4;return}
 if(J==='farmer')gnFarmer(a);else if(J==='baker')gnBaker(a);else if(J==='miller')gnMiller(a);else if(J==='quarrier')gnQuarrier(a,B);else gnMason(a,B)})(jTick);
hmWorker=(f=>function(){if(GN.init>1){const ms=gnLive('mill');if(ms.length&&jobN('miller')<ms.length)return'miller'}return f()})(hmWorker);
ecPayer=(f=>function(a){return a.job==='miller'&&EC?EC.till.bakery:f(a)})(ecPayer);
// ---- eligibility, the foundational roll and ordinary starts (once a dawn) ----
function gnFound(c){const d=lots.length-GN.fseen;GN.fseen=lots.length;if(!c.length)return null;GN.nf+=Math.max(0,d);
 for(const x of c)GN.wait[x.k]=(GN.wait[x.k]|0)+1;const forced=c.filter(x=>GN.wait[x.k]>=8);
 if(!forced.length&&d<=0&&GN.nf<16)return null;                       // a roll happens when a site is about to start, so only when something else was started
 const F=OORT.rng('foundational'),p=Math.min(1,.06+.05*GN.nf);if(!forced.length&&GN.nf<16&&F()>p)return null;
 const pool=forced.length?forced:c,w=pool.map(x=>x.need*(GN.wait[x.k]||1));let r=F()*w.reduce((s,v)=>s+v,0),k=0;while(k<pool.length-1&&r>w[k]){r-=w[k];k++}
 GN.nf=0;return pool[k].k}
function gnStartF(k){const base=gnOf('mill').find(m=>m.base);
 if(k==='windmill'){if(base&&!base.on&&!base.go){base.go=1;return true}const s=gnSite('mill',[[122,-95],...plots.map(p=>[p.x,p.z])],{L:40,reach:70,slope:3.2,aff:(x,z,cv)=>.5*clamp(cv/2,0,1)+.5*Math.exp(-Math.hypot(x-122,z+95)/45)});if(s){gnBegin('mill',s);return true}}
 if(k==='granary'){const s=gnSite('granary',[...plots.map(p=>[p.x,p.z]),[ML.x,ML.z]],{L:30,reach:45,slope:2.2});if(s){gnBegin('granary',s);GN.full=0;return true}}
 return false}
// with a shared roll present (src/found.js declares FOUND): grain's candidates join it; forced is grain's own 8-dawn stall guard
OORT.filter('foundational.eligible','grain',list=>list.concat((GN.cand||[]).map(x=>({id:x.k,need:x.need,forced:!!x.forced}))));
OORT.handle('foundational.start','grain',id=>{if(id!=='windmill'&&id!=='granary')return;if(GN.all.filter(b=>b.go&&!b.on).length>=2)return;if(!gnStartF(id))return;delete GN.wait[id];GN.cand=GN.cand.filter(x=>x.k!==id);return true});
function gnDawn(){GN.cand=[];if(GN.init<2||!lots.seeded)return;const pop=gnPop();if(hungry&&!GN.hOn)GN.short++;GN.hOn=hungry?1:0;GN.why=gnWhy();
 for(const m of gnLive('mill'))m.mc=0;const ml=agents.filter(a=>a.job==='miller');for(const a of ml){const m=a.mill&&GN.all.find(b=>b.id===a.mill&&b.on);if(m)m.mc++;else a.mill=0}for(const a of ml)if(!a.mill)gnMillOf(a);for(const a of agents)if(a.job==='baker')gnOvenOf(a)
 for(const B of GN.all)if(B.go&&!B.on)gnCrew(B);
 const mills=gnOf('mill'),base=mills.find(m=>m.base),busy=GN.all.filter(b=>b.go&&!b.on).length,feeds=gnFeeds(),c=[];
 // foundational candidates (layout 16.2b rows: Windmill and second field, Granary)
 if(!mills.some(m=>m.go&&!m.on)&&mills.length<GNC.millMax&&pop>=.9*feeds)c.push({k:'windmill',need:pop/feeds});
 const gr=gnOf('granary');if(!gr.some(g=>g.go&&!g.on)&&(gr.length?(GN.full=(GN.full|0)+(ST.wheat>=gnCap()*.85?1:0))>=3&&pop>=200:pop>=60&&GN.short>=2))c.push({k:'granary',need:1+GN.short*.2});
 // with a shared roll (src/found.js) gnFound is not called, so the 8-dawn stall guard is counted here and passed on as forced
 if(typeof FOUND!=='undefined'){for(const k in GN.wait)if(!c.some(x=>x.k===k))delete GN.wait[k];for(const x of c){GN.wait[x.k]=(GN.wait[x.k]|0)+1;x.forced=GN.wait[x.k]>=8}}
 GN.cand=busy<2?c:[];
 if(typeof FOUND==='undefined'){if(busy<2)gnStartF(gnFound(c));else gnFound([])}   // else src/found.js owns the one shared 16.2b roll (filter and handler above)
 // ordinary buildings: sited by adjacency, started when the state calls for them (no chance roll)
 const live=GN.all.filter(b=>b.go&&!b.on).length;let free=2-live;const start=(k,srcs,o)=>{if(free<=0||GN.all.some(b=>b.kind===k&&b.go&&!b.on))return;const s=gnSite(k,srcs,o);if(s){gnBegin(k,s);free--}};
 const bakers=jobN('baker'),ovens=gnOf('oven');if(bakers>3*ovens.length&&gnLive('mill').length)start('oven',GNADJ.baker.src(),{L:35,reach:50,cap:1});
 if(jobN('mason')>=2&&jobN('quarrier')>=1&&!gnOf('banker').length&&pop>=20)GN.bw=(GN.bw|0)+1,(GN.bw>=8||OORT.rng('grain')()<.3)&&start('banker',[[QW.x,QW.z]],{L:40,reach:32,slope:3,cap:1});
 if(GN.fq>0||(gnLive('mill').length&&pop>.9*plots.length*GNC.plotFeeds)){if(!GN.all.some(b=>b.kind==='field'&&b.go&&!b.on)&&free>0){const s=gnSite('field',plots.map(p=>[p.x,p.z]),{L:30,reach:40,slope:1.4,box:[84,172,-64,-8]});if(s){gnBegin('field',s);free--;if(GN.fq>0)GN.fq--}}}}
// ---- start-up (first tick after the town is seeded) and save ----
function gnInit(){if(!lots.seeded){return}if(GN.init===1)return;GN.init=1;millT=-1e9;BAND.miller=7;STN.miller=2;JT.miller='carrying grain up the lane and grinding';
 if(!GN.all.length){const B=gnMk('mill',ML.x,ML.z,0,{base:1,st:3,rad:3.4}),O=gnMk('oven',BK.x,BK.z,0,{base:1,st:3,on:1,rad:3.6});
  const f=plots[0]||{x:92,z:-30};GN.stack={x:f.x-7+gnR()*2,z:f.z-6+gnR()*2}}
 else if(GN.stack==null)GN.stack={x:92-7,z:-36};
 if(!GN.all.find(b=>b.kind==='mill'&&b.base).on)ML.s.visible=false;
 {const s=GN.stack,g=new THREE.Group;scene.add(g);g.position.set(s.x,0,s.z);const y=hAt(s.x,s.z);for(let k=0;k<6;k++)part(GB,k%2?0xd9b25a:0xc9a24c,g,(k%3-1)*.62,y+.25+(k/3|0)*.34,(k%2)*.4-.2,.56,.3,.4);
  const t=part(GB,0x6f7f78,g,0,y+.85,0,1.9,.8,1.5);s.m=t;g.userData.stack=1}
 GN.board=wsBoard(ML.x+5.5,ML.z+6.5,'The Mill');GN.dir=GN.vd=gnDirAt(T);GN.init=2;GN.gOn=GN.gOn||(GN.all.find(b=>b.kind==='mill'&&b.on)?1:0)}
const gnSave=()=>({v:1,nid:GN.nid,nf:GN.nf,fseen:GN.fseen,wait:GN.wait,short:GN.short,hOn:GN.hOn,sold:GN.sold,milled:GN.milled,fq:GN.fq,gOn:GN.gOn,full:GN.full|0,bw:GN.bw|0,
 stack:GN.stack&&{x:GN.stack.x,z:GN.stack.z},rng:OORT.rng('grain').getState(),all:GN.all.map(b=>Object.assign({},b))});
function gnLoad(d){if(!d)return;for(const B of GN.all)if(GNV[B.id])scene.remove(GNV[B.id].g);Object.assign(GN,{nid:d.nid,nf:d.nf,fseen:d.fseen,wait:d.wait||{},short:d.short,hOn:d.hOn,sold:d.sold,milled:d.milled,fq:d.fq,gOn:d.gOn,full:d.full,bw:d.bw,stack:d.stack,all:[]});
 try{OORT.rng('grain').setState(d.rng)}catch(e){}
 for(const b of d.all){const B=Object.assign({},b);GN.all.push(B);if(!B.base)gnMark(B);gnView(B);if(B.kind==='field'&&B.on)gnFieldMk(B.x,B.z)}
 GN.init=0}
if(typeof OORT.save!=='undefined'&&OORT.save.register)OORT.save.register('grain',{version:1,order:57,save:gnSave,load:gnLoad});
// ---- registration ----
OORT.on('dawn','grain',gnDawn,{order:35});
OORT.on('tick','grain',gnTick,{order:45});
OORT.on('frame','grain',gnFrame,{order:60});
if(typeof window!=='undefined')window.__GN={GN,GNC,GNS,gnWindAt,gnWF,gnSite,gnWhy,gnDawn,gnFound,gnInit};
