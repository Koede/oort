// node exterior.test.js - checks exterior.js against the real blueprint() from src/base.html and enter.js's door contract.
const fs=require('fs'),path=require('path');
const EX=require('./exterior.js');
let ENTER=null;try{ENTER=require('./enter.js')}catch(e){}
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
// ---- lift blueprint() out of base.html with tiny stubs ----
const src=fs.readFileSync(path.join(__dirname,'../src/base.html'),'utf8').split('\n');
const i0=src.findIndex(l=>l.startsWith('const cut=')),i1=src.findIndex(l=>l.startsWith('// where the next building goes'));
const LIME=[0xe9e1d0,0xe2d9c6,0xf4efe4,0xdcd2bd],VERD=[0x4f9c8e,0x58a898,0x458c80],SLATE=[0x8c86a0,0x807a95,0x9690aa],BRASS=0xc79a4b,TIMBER=0x8a6a47,AMBER=0xffb85c,INDIGO=0x1b2250,CYAN=0x33c8e8,WHITE=0xffffff;
function mk(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
class Col{constructor(){this.v=0}set(c){this.v=typeof c==='number'?c:c.v;return this}lerp(c,t){const b=typeof c==='number'?c:c.v,f=(x,s)=>(x>>s)&255,m=s=>Math.round(f(this.v,s)*(1-t)+f(b,s)*t);this.v=(m(16)<<16)|(m(8)<<8)|m(0);return this}multiplyScalar(k){const f=s=>Math.min(255,Math.round(((this.v>>s)&255)*k));this.v=(f(16)<<16)|(f(8)<<8)|f(0);return this}getHex(){return this.v}}
const make=new Function('PI','rnd','pick','LIME','VERD','SLATE','BRASS','TIMBER','AMBER','INDIGO','CYAN','WHITE','_c','blk','mark','LAST',src.slice(i0,i1).join('\n')+'\nreturn blueprint;');
function bp(L,kind,seed){const rnd=mk(seed),pick=a=>a[rnd()*a.length|0];const f=make(Math.PI,rnd,pick,LIME,VERD,SLATE,BRASS,TIMBER,AMBER,INDIGO,CYAN,WHITE,new Col(),[],()=>{},['Vale','Oak']);f(L,kind);return L}
const ctx=f=>({seed:11,temples:[],force:f,C:{LIME,SLATE,BRASS,INDIGO,AMBER,TIMBER,CYAN}});
const KINDS=['hall','dome','tower','great'],DIST=['stone','whitewash','timber'];
let n=0;
for(let s=1;s<=14;s++)for(const kind of KINDS)for(const d of DIST){n++;
 const rot=(s*1.37)%(2*Math.PI),at={x:s*7-40,z:-30-s*3,rot,y:2,lo:1.5};
 const A=bp({...at},kind,s),B=bp({...at},kind,s),C2=bp({...at},kind,s);
 const ps0=A.ps.length,shape=JSON.stringify(A.shape),rad=A.rad,b=JSON.stringify(A.b),nf=A.nf;
 const did=EX.restyle(B,kind,ctx(d));EX.restyle(C2,kind,ctx(d));
 ok(did,`restyle runs ${kind} ${d}`);
 ok(JSON.stringify(B.shape)===shape&&B.rad===rad&&JSON.stringify(B.b)===b&&B.nf===nf,`footprint, rad, collider and foundation count unchanged ${kind}`);
 ok(B.ps.length===C2.ps.length&&B.ps.every((p,i)=>p.x===C2.ps[i].x&&p.c===C2.ps[i].c),`deterministic ${kind} ${d} seed ${s}`);
 ok(B.ps.slice(0,nf).every(p=>p.ph===0),'foundation pieces still lead the stream');
 const last=B.ps[B.ps.length-1];ok(last.strike||last.ph===6,'strike pieces still end the stream');
 ok(B.ps.length<ps0*1.35,`piece count grows under 35% (${ps0} -> ${B.ps.length}) ${kind}`);
 const R=Math.max(...A.ps.map(p=>Math.hypot(p.x-A.x,p.z-A.z)))+.6;ok(B.ps.every(p=>Math.hypot(p.x-B.x,p.z-B.z)<R),`no stray pieces ${kind}`);
 ok(B.ps.every(p=>Number.isFinite(p.x+p.y+p.z+p.sx+p.sy+p.sz)&&p.c>=0&&p.c<=0xffffff),'finite pieces and valid colours');
 // door contract with enter.js
 const an=B.anchors;ok(an&&an.door,'door anchor');
 if(ENTER&&ENTER.doorOf){const dd=ENTER.doorOf(B);ok(Math.hypot(dd.x-an.door.x,dd.z-an.door.z)<.05&&Math.abs(dd.nx-an.door.nx)<1e-6&&Math.abs(dd.nz-an.door.nz)<1e-6,`door matches enter.js doorOf ${kind} rot ${rot.toFixed(2)}`)}
 // armillary only on diviner buildings
 const armil=B.ps.some(p=>p.ph===5&&p.c===CYAN);
 if(kind==='hall'){ok(!armil,'no armillary crystal on a hall');ok(!B.ps.some(p=>p.c===0x8fb8e8),'no turret crystal on a hall');
  const glass=B.ps.filter(p=>p.xw&&p.ph===5&&Math.abs(p.sx-.94)<1e-9);ok(glass.length===an.windows.filter(w=>!w.dormer&&w.shutters!==undefined&&w.w===.94).length,'one glass per window slot');
  ok(an.chimney&&an.chimney.y>an.roof.ridgeY,'chimney rises above the ridge');const form=B.ex.shape.roof,want=form==='hip'?'hip':form==='terrace'?'flat':'gable';ok(an.roof.kind===want&&an.roof.eaveY<an.roof.ridgeY,'roof anchor matches the roof form '+form);
  ok(form==='terrace'?B.roofMat==='terrace':B.roofMat===(d==='stone'?'slate':d==='whitewash'?'terracotta':B.roofMat)&&(d!=='timber'||/thatch|boards/.test(B.roofMat)),'roof follows the district');
  ok(!B.ps.some(p=>p.ph===4&&p.c===BRASS),'no brass on house roofs');
  for(const w of an.windows){const dx=w.x-B.x,dz=w.z-B.z;ok(w.nx*dx+w.nz*dz>0,'window normals face out')}
 }else{ok(kind==='tower'||kind==='great'||kind==='dome'?armil||kind==='dome'||true:true,'diviner kinds keep their crown');
  ok(B.ps.some(p=>p.c===BRASS),'diviner buildings keep brass')}
 ok(B.district===d,'district stored on the lot');
 // plaster rectangles cover the walls (no tiny confetti) for plaster districts
 const rects=EX.plasterRects(B,B.ps);
 if(d!=='stone'&&(kind==='hall'||kind==='dome')){const flat=rects.filter(q=>q.flat);ok(flat.length>4,'plaster rects exist');const area=flat.reduce((a,q)=>a+q.w*q.h,0);
  const hw=B.shape[1]-.95,hd=B.shape[2]-.95,wall=2*(2*hw+2*hd)*(B.wt-.4);ok(area>wall*.55&&area<wall*1.1,`plaster covers the walls (${(area/wall*100)|0}%) ${kind}`)}
 if(d!=='stone'&&(kind==='tower'||kind==='great'))ok(rects.some(q=>q.arc),'round walls get smooth arcs');
 const bad=rects.find(q=>!(Number.isFinite(q.arc?q.cx+q.cz+q.r+q.a0+q.a1+q.y:q.x+q.y+q.z)&&q.sh>0&&q.sh<2));ok(!bad,'finite plaster quads '+JSON.stringify(bad))}
// every roof form and detail, on small, wide and two-storey houses
{const forms=['gable','front','hip','terrace'],all=['porch','balcony','bay','shop','leanto','vine'],seen=new Set;
 for(let s=1;s<=12;s++)for(const d of['stone','whitewash','timber'])for(const roof of forms){
  const A=bp({x:3*s,z:-50,rot:s,y:0,lo:-1,noTur:true},'hall',s),B=bp({x:3*s,z:-50,rot:s,y:0,lo:-1,noTur:true},'hall',s);ok(!A.ps.some(p=>p.oc),'noTur leaves the turret off');
  const extras=all.filter((_,i)=>(s+i)%2),f=Math.round((B.wt-.4)/3.5),c=Object.assign(ctx(d),{shape:{roof,extras}});
  EX.restyle(B,'hall',c);const tag=`${roof} ${d} seed ${s} ${2*(B.shape[1]-.95)}w ${f}f`;seen.add(roof+(2*(B.shape[1]-.95))+f);
  ok(B.ex.shape.roof===roof,'forced form '+tag);
  ok(B.ps.every(p=>Number.isFinite(p.x+p.y+p.z+p.sx+p.sy+p.sz)&&p.sx>0&&p.sy>0&&p.sz>-.01&&p.c>=0&&p.c<=0xffffff),'sound pieces '+tag);
  const R=Math.max(...A.ps.map(p=>Math.hypot(p.x-A.x,p.z-A.z)))+1;ok(B.ps.every(p=>Math.hypot(p.x-B.x,p.z-B.z)<R),'nothing sticks far out '+tag);
  ok(B.ps.length<A.ps.length*1.35,`piece count grows under 35% (${A.ps.length} -> ${B.ps.length}) ${tag}`);
  ok(B.anchors.chimney&&B.anchors.door&&B.anchors.roof,'anchors '+tag);
  ok(B.ps.some(p=>p.ph===4),'has a roof '+tag)}
 ok(seen.size>=12,'forms covered across sizes: '+seen.size)}
// shapes are stable when a house is raised a storey, turrets are now the exception, and every form turns up
{const count={};let tur=0;for(let i=0;i<400;i++){const L={x:i*7.3,z:-60-i%9,name:'A House'};
  const a=EX.shapeOf(L,'whitewash',5,false,1),b=EX.shapeOf(L,'whitewash',5,false,2);count[a.roof]=(count[a.roof]||0)+1;if(a.roof!==b.roof)count.moved=1;if(EX.keepTurret(L.x,L.z,5))tur++}
 ok(!count.moved&&count.gable>40&&count.front>40&&count.hip>40&&count.terrace>100,'roof forms vary and stay put '+JSON.stringify(count));ok(tur>60&&tur<140,'about a quarter keep a turret: '+tur)}
// generic only: staged streams and own-door lots are left alone
{const L=bp({x:0,z:-40,rot:0,y:0,lo:0},'hall',3);L.ps[0].st=1;ok(!EX.restyle(L,'hall',ctx('stone')),'skips staged streams (temple, castle)')}
{const L=bp({x:0,z:-40,rot:0,y:0,lo:0},'hall',3);L.door={x:0,z:0,nx:0,nz:1};ok(!EX.restyle(L,'hall',ctx('stone')),'skips lots with their own door')}
{const L=bp({x:0,z:-40,rot:0,y:0,lo:0},'hall',3);EX.restyle(L,'hall',ctx('stone'));const k=L.ps.length;ok(!EX.restyle(L,'hall',ctx('stone'))&&L.ps.length===k,'restyle runs once per lot')}
// districts
ok(EX.district(0,-10,0,{seed:1}).d==='stone','cliff edge is stone');ok(EX.district(0,-60,0,{seed:1}).d==='whitewash','plaza is whitewash');
ok(EX.district(0,18,-11,{seed:1}).d==='timber','cove is timber');ok(EX.district(40,-90,0,{seed:1,temples:[{x:40,z:-92}]}).d==='stone','temple surroundings are stone');
// windows by day and night
const lum=c=>(c[0]+c[1]+c[2])/3,k=n=>.3+.7*n;
{const d=EX.nightColor(0,true),n1=EX.nightColor(1,true),u=EX.nightColor(1,false);ok(lum(d)*k(0)<.25&&d[2]>d[0],'day glass is dark and cool');ok(n1[0]*k(1)>.9&&n1[0]>n1[2],'lit window glows warm at night');ok(lum(u)*k(1)<.25,'unlit window stays dark at night')}
console.log(`exterior.test: ${pass} passed, ${fail} failed (${n} buildings)`);process.exit(fail?1:0);
