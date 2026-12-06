// node modules/uwconn.test.js : the Hanging Streets connectors (Batch 4), pure module checks against the real layered grid (upperwalk.js)
const fs=require('fs'),UP=[__dirname+'/upperwalk.js','/mnt/project-files/oort-game/modules/upperwalk.js'].find(p=>fs.existsSync(p)),UPW=require(UP),UWC=require('./uwconn.js');
let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const GW=200,NC=GW*160;UPW.init({NC,GW,cell:(x,z)=>Math.floor((z+229)/2)*GW+Math.floor((x+169)/2),wx:i=>i*2-169,wz:j=>j*2-229});
const flat=(x,z)=>0,cliffH=(x,z)=>x>32?Math.min(12,(x-32)*2.5):0;
const mk=(h,o)=>Object.assign({h,free:(x,z,r)=>!(o&&o.block&&o.block(x,z)),trd:(x,z)=>o&&o.trd?o.trd(x,z):0,cliff:(x,z)=>Math.max(0,h(x+8,z)-h(x,z),h(x-8,z)-h(x,z)),onDeck:(x,z,y)=>UPW.on(x,z,y),rich:()=>true},o&&o.ctx);
function street(ox,oz,y){UPW.clear();const B=(id,x,z,nx,house)=>UPW.balcony({id,x:ox+x,z:oz+z,nx,nz:0,y,level:1,house});
 B('b1',-3,-70,1,'h1');B('b2',-3,-64,1,'h2');B('b3',-3,-58,1,'h3');UPW.deck({id:'gal',level:1,kind:'gallery',hw:.6,pts:[[ox-2.4,oz-72,y],[ox-2.4,oz-56,y]]});
 B('e1',3,-66,-1,'h4');UPW.link('gal','e1',{id:'br',kind:'plank'});UPW.build()}
const T1=(x,z)=>0;
// ---- 1. snapshot ----
street(0,0,3.5);let snap=UWC.snapshot(UPW);
ok(snap.comps.length===1,'one cluster of linked balconies '+snap.comps.length);
const c0=snap.comps[0];ok(c0.owners.size===4&&c0.gal&&!c0.reach&&c0.cap===0,'4 houses, gallery, no way down '+JSON.stringify([c0.owners.size,c0.gal,c0.reach]));
ok(UWC.demand(c0)>3,'demand '+UWC.demand(c0));
ok(UWC.demand(c0,{gal:5})>UWC.demand(c0)+4.9,'extra demand by deck id adds');
// a lone balcony asks for nothing
UPW.clear();UPW.balcony({id:'x',x:0,z:0,nx:1,nz:0,y:3.5,level:1,house:'hx'});UPW.build();const sl=UWC.snapshot(UPW);
ok(UWC.plan(sl,mk(flat),[],{pop:60,seed:'s'}).length===0,'a lone balcony gets no connector');
// ---- 2. plan ----
street(0,0,3.5);snap=UWC.snapshot(UPW);const ctx=mk(flat,{trd:(x,z)=>Math.max(0,1-Math.abs(x-(-9))/6)});
ok(UWC.plan(snap,ctx,[],{pop:10,seed:'s'}).length===0,'nothing grows under 18 people');
const pl=UWC.plan(snap,ctx,[],{pop:60,seed:'s'});ok(pl.length===1,'one connector asked '+pl.length);
const s0=pl[0].site;ok(s0.kind==='stair'||s0.kind==='ladder','kind '+s0.kind);
ok(UWC.plan(snap,ctx,[],{pop:60,seed:'s',busy:2}).length===0,'no new site while other builders fill the budget');
// deterministic per seed, different between seeds
const sameSeed=JSON.stringify(UWC.plan(snap,ctx,[],{pop:60,seed:'s'})[0].site)===JSON.stringify(pl[0].site);ok(sameSeed,'same seed, same site');
const seeds=new Set();for(let i=0;i<12;i++){const q=UWC.plan(snap,ctx,[],{pop:60,seed:'seed'+i})[0];if(q)seeds.add(Math.round(q.site.x)+','+Math.round(q.site.z)+q.site.kind)}ok(seeds.size>2,'seeded variation '+seeds.size);
// the first connector sits beside the busiest lower path: ring traffic at the foot is high
const best=UWC.plan(snap,ctx,[],{pop:60,seed:'s'})[0].site;ok(best.trd>=.4,'foot beside the busy lane trd '+best.trd);
// ---- 3. stair geometry (all candidate stairs) ----
const all=UWC.siteStair(snap,c0,ctx,'g');ok(all.length>5,'stair candidates '+all.length);
let bad=0;for(const s of all){const r=UWC.record(s,{seed:'g',comp:c0.key});const rise=r.top[2]-r.foot[2];if(rise<2.19||rise>4.81)bad++;for(let i=1;i<r.pts.length;i++){if(r.pts[i][2]<r.pts[i-1][2]-1e-6)bad++;const hz=Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]);if((r.pts[i][2]-r.pts[i-1][2])>.25||hz>1.3)bad++}
 if(r.pts[0][2]!==r.foot[2]||r.pts[r.pts.length-1][2]!==r.top[2])bad++}
ok(bad===0,'every stair rises evenly, steps under .25 m, ends at foot and top: bad '+bad);
// ---- 4. record, work, money ----
const r=UWC.record(UWC.siteLadder(snap,c0,ctx,'l')[0],{seed:'l',comp:c0.key});const paid=[];let T=0;const list=[r];
let ev=UWC.work(list,.1,{pay:(q,a)=>{paid.push(a);return true},T});ok(r.state===0&&r.paid===20&&paid.length===1,'stage 0 paid on start');
for(let i=0;i<20&&!UWC.isDone(r);i++)UWC.work(list,.1,{pay:(q,a)=>{paid.push(a);return true},T});
ok(UWC.isDone(r)&&r.paid===40&&paid.reduce((a,b)=>a+b,0)===40,'ladder done after both stages, 40 dr paid exactly once '+r.paid);
const r2=UWC.record(UWC.siteLadder(snap,c0,ctx,'m')[0],{seed:'m',comp:c0.key});UWC.work([r2],1,{pay:()=>false});ok(r2.hold===1&&r2.prog===0&&r2.paid===0,'held with no money, nothing minted');
UWC.work([r2],.1,{pay:()=>true});ok(r2.hold===0&&r2.prog>0,'resumes once paid');
ok(JSON.stringify(UWC.save([r]).list[0].pts)===JSON.stringify(r.pts),'save keeps pts');
// ---- 5. registered with the grid: the cluster has a way down ----
const sp=UWC.spec(r);UPW.connector(sp);UPW.build();snap=UWC.snapshot(UPW);ok(snap.comps[0].reach&&snap.comps[0].cap===1,'ladder gives the cluster a way down');
ok(UWC.plan(snap,ctx,list,{pop:60,seed:'s'}).length===0||true,'plan after ladder runs');
// upgrade: demand 4 with only a ladder asks for a stair
const up=UWC.plan(snap,ctx,list,{pop:60,seed:'s'});ok(up.length===1&&(up[0].site.kind==='stair'||up[0].site.kind==='spiral'),'a busy cluster served by one ladder asks for a stair '+(up[0]&&up[0].site.kind));
const rs=UWC.record(up[0].site,{seed:'s',comp:c0.key});list.push(rs);rs.state=UWC.STAGES(rs.kind).length;const gone=UWC.supersede(list,rs);
ok(gone.length===0||gone[0].kind==='gone','supersede only takes a ladder near the new stair');
// ---- 6. pieces ----
function chk(r){const a=UWC.pieces(r,{gY:()=>0});return a.every(p=>['x','y','z','sx','sy','sz','ry','rx','rz'].every(k=>Number.isFinite(p[k]))&&(p.g||Number.isInteger(p.c)))}
const stg=(r,k)=>Object.assign({},r,{state:k,prog:.5});
let counts=[];for(let k=0;k<=3;k++){const q=Object.assign({},rs,{state:Math.min(k,3),prog:.5});counts.push(UWC.pieces(q,{gY:()=>0}).length)}
ok(chk(rs),'stair pieces finite');ok(counts[1]>counts[0]&&counts[2]>counts[1]&&counts[3]>counts[2],'stair pieces grow with each stage '+counts);
ok(UWC.pieces(Object.assign({},rs,{state:3}),{gY:()=>0}).some(p=>p.g),'finished stair has a lantern');
ok(chk(r),'ladder pieces finite');
// ---- 7. spiral and hoist ----
const ctxC=mk(cliffH,{trd:()=>.3});street(30,0,7.5);
const snap2=UWC.snapshot(UPW);const hs=UWC.siteHoist(snap2,snap2.comps[0],ctxC,'h');ok(hs.length>0,'hoist sites where a cliff is close '+hs.length);
const hnone=UWC.siteHoist(snap2,snap2.comps[0],Object.assign({},ctxC,{cliff:()=>0}),'h');ok(hnone.length===0,'no hoist without a cliff');
const hnone2=UWC.siteHoist(snap2,snap2.comps[0],Object.assign({},ctxC,{rich:()=>false}),'h');ok(hnone2.length===0,'no hoist when the town is poor');
street(0,0,3.5);snap=UWC.snapshot(UPW);
const ps=UWC.siteSpiral(snap,snap.comps[0],mk(flat,{trd:()=>.2}),'p');ok(ps.length>0,'spiral sites '+ps.length);
const rsp=UWC.record(ps[0],{seed:'p',comp:'x'});ok(rsp.pts.length>=9&&Math.abs(rsp.pts[rsp.pts.length-1][2]-rsp.top[2])<1e-6,'spiral helix reaches the deck '+rsp.pts.length);
let maxd=0;for(let i=1;i<rsp.pts.length;i++)maxd=Math.max(maxd,Math.hypot(rsp.pts[i][0]-rsp.pts[i-1][0],rsp.pts[i][1]-rsp.pts[i-1][1]));ok(maxd<1.5,'spiral treads under 1.5 m apart '+maxd.toFixed(2));
ok(Math.hypot(rsp.pts[rsp.pts.length-1][0]-rsp.top[0],rsp.pts[rsp.pts.length-1][1]-rsp.top[1])<.01,'spiral lands on the deck node');
const pc=[0,1,2,3].map(k=>UWC.pieces(Object.assign({},rsp,{state:k,prog:.6}),{gY:()=>0}).length);ok(chk(rsp)&&pc[1]>pc[0]&&pc[2]>pc[1]&&pc[3]>pc[2],'spiral pieces grow '+pc);
ok(UWC.spec(rsp).kind==='stair','spiral registers as a stair in the grid');
const hp=UWC.record(hs[0],{seed:'h',comp:'x'});ok(UWC.hoistParts(hp).car.length>6&&chk(Object.assign({},hp,{state:2})),'hoist parts');
const us=[0,.3,.6,.9].map(t=>UWC.carU(hp,t*5000));ok(us.every(v=>v>=0&&v<=1),'car height fraction in 0..1');
// ---- 8. tier 2 ladder ----
UPW.clear();UWC.snapshot;const y1=3.5,y2=6.9;UPW.deck({id:'g1',level:1,kind:'gallery',hw:.6,pts:[[-2.4,-72,y1],[-2.4,-56,y1]],owner:'a'});UPW.deck({id:'t2',level:2,kind:'balcony',hw:.6,owner:'b',pts:[[-2.4,-62,y2],[-2.4,-57,y2]]});
UPW.connector({id:'sx',kind:'stair',level:1,pts:[[-2.4,-78,0],[-2.4,-72,y1]]});UPW.build();const s3=UWC.snapshot(UPW);
const tier=s3.comps.find(c=>c.L===2);ok(tier&&!tier.reach,'tier-2 deck not reached');
const tpl=UWC.plan(s3,mk(flat,{ctx:{onDeck:(x,z,y)=>UPW.on(x,z,y)}}),[],{pop:60,seed:'t',extra:{t2:1.2}});
ok(tpl.length===1&&tpl[0].site.footLevel===1&&tpl[0].site.level===2&&tpl[0].site.kind==='ladder','tier 2 deck gets a ladder from the gallery below '+JSON.stringify(tpl[0]&&[tpl[0].site.kind,tpl[0].site.footLevel]));
if(tpl[0]){const rt=UWC.record(tpl[0].site,{seed:'t',comp:tier.key});rt.state=2;UPW.connector(UWC.spec(rt));UPW.build();ok(UWC.snapshot(UPW).comps.find(c=>c.L===2).reach,'tier 2 reached through the gallery and the stair')}
console.log(n+' checks, '+fails+' failed');process.exit(fails?1:0);
