// ---------- finish1.js: leftovers sweep, worker 1 (27 Nov 2026) ----------
// Six small functions, each with its own hook (see finish1.ADOPT.md). Original procedural geometry only, safe for the shareable build.
//  (a) FIN1.cellar   rope hire 2 dr and lamp oil 1 dr per night, charged when the player goes down from the Quiet House cellar
//      FIN1.pool     the divining pool at home (HOUSE_13) adds the day's verse to its text: FIN1.pool.extra(day)
//      FIN1.roll     the Seers' Roll, a painted board on the north wall inside the Quiet House
//  (b) FIN1.rocks    original instanced low-poly rocks for OORT.seasons.addRock (shareable build), FIN1.rescatter re-scatters nature.js cover
//  (c) FIN1.live     a visually hidden aria-live region fed from #log, #omen, #hbw and the #fxt toast, polite and throttled
//  (d) FIN1.look     townTint (ground leans toward Path Dust near buildings, subtle) and bandStandard (toon bands for MeshStandardMaterial)
// Seeded from WORLD_SEED and positions only. No Math.random, no rule reads a day number. Runs headless under node for finish1.test.js.
const FIN1=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:{});
const seed=()=>(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126)|0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=n=>{let x=Math.imul(n|0,0x9e3779b1)^0x7f4a7c15;x=Math.imul(x^(x>>>15),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return(x^(x>>>16))>>>0};
const say=t=>{try{if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// =====================================================================================================================
// (a) cellar sinks
// =====================================================================================================================
// One hire per game night (keyed on the day number the player goes down, only to say "already hired", never to schedule anything).
// Gentle failure: the first FREE_FIRST descents are on the house, and a purse under 3 dr is waved through ("pay me when you can").
const CELLAR={ROPE:2,OIL:1,FREE_FIRST:2,st:{day:-1,n:0,paid:0,waived:0,rope:0,oil:0},installed:0};
const cellarFresh=()=>({day:-1,n:0,paid:0,waived:0,rope:0,oil:0});
// env: {can(n)->bool (does the purse hold n dr), sink(n) (coin leaves the economy)}. Returns {ok,paid,again,waived,text}.
function cellarDescend(day,env){const S=CELLAR.st,tot=CELLAR.ROPE+CELLAR.OIL;
 if(S.day===day)return{ok:1,paid:0,again:1,waived:0,text:'Your rope and lamp are still hired for tonight.'};
 S.day=day;S.n++;
 if(S.n<=CELLAR.FREE_FIRST){S.waived++;return{ok:1,paid:0,again:0,waived:1,text:'Hesper takes a coil of rope from a peg and fills a lamp from the oil crock. "First trips are on the house, dear. After that it is two drips for the rope and one for the oil."'}}
 if(!env||!env.can||!env.can(tot)){S.waived++;return{ok:1,paid:0,again:0,waived:1,text:'Hesper glances at your purse and presses the rope and lamp into your hands anyway. "Pay me when you can. Bring up what the river tells you."'}}
 try{env.sink(CELLAR.ROPE);env.sink(CELLAR.OIL)}catch(e){}
 S.paid+=tot;S.rope+=CELLAR.ROPE;S.oil+=CELLAR.OIL;
 emit('cellar.hired',{rope:CELLAR.ROPE,oil:CELLAR.OIL,day});
 return{ok:1,paid:tot,again:0,waived:0,text:`Hesper hires you a rope (${CELLAR.ROPE} dr) and a lamp of oil (${CELLAR.OIL} dr) for the night.`}}
// Wires the hire into the game: wraps DIV.openPillar (so reading at the Pillar always settles the hire) and the two descent acts
// (cellar steps once the hatch is open, the spiral stair once the shelf wall has swung). env defaults to the game closure globals.
function cellarInstall(env){env=env||{};if(CELLAR.installed)return 0;
 const D=env.DIV||(typeof DIV!=='undefined'?DIV:null);if(!D)return 0;
 const dayNow=env.day||(()=>(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.day!=null?OORT.clock.day:(typeof day!=='undefined'?day:0)));
 const can=env.can||(n=>typeof EC!=='undefined'&&EC&&EC.player&&typeof DR!=='undefined'&&EC.player.v>=n*DR);
 const sink=env.sink||(n=>{if(D.ENV&&D.ENV.sink)D.ENV.sink(n)});
 const E={can,sink},hire=()=>cellarDescend(dayNow(),E);
 const op=D.openPillar;
 if(!CELLAR.pillar&&typeof op==='function'){D.openPillar=function(){const o=hire();if(!o.again)(env.log||say)(o.text);return op.apply(this,arguments)};CELLAR.pillar=1}
 const A=env.acts||(typeof acts!=='undefined'?acts:null),QHh=env.QH||(typeof QH!=='undefined'?QH:null);
 if(!CELLAR.acts&&A&&QHh){let n=0;for(const a of A){const steps=Math.abs(a.x+15.4)<.01&&Math.abs(a.z+5.5)<.01,spiral=Math.abs(a.x+16.4)<.01&&Math.abs(a.z+8)<.01;if(!steps&&!spiral)continue;
   const f=a.fn;a.fn=function(){const r=f.apply(this,arguments),down=steps?QHh.q>=2:!!QHh.wall;if(!down)return r;const o=hire();return o.again?r:r+' '+o.text};n++}
  if(n)CELLAR.acts=1}
 CELLAR.installed=CELLAR.pillar&&CELLAR.acts?1:0;return CELLAR.pillar||CELLAR.acts?1:0}

// ---- home divining pool verse (HOUSE_13) ----
// The pool at home shows the verse of today's Murmur omen. Verse only (no gloss, no forecast, no pip, no favour), so it is flavour that
// can be read as often as you like and cannot replace a reading at the Pillar. Stable for the day. Empty text if the omen is unknown.
const POOL={};
function poolExtra(d,D){D=D||(typeof DIV!=='undefined'?DIV:null);if(!D||!D.caveSt||!D.omenById)return'';
 try{let c=D.caveSt(0);if(c.day!==d&&D.rollDay){D.rollDay(d);c=D.caveSt(0)}const o=D.omenById(c.id);if(!o)return'';
  return `A verse rises through the water: "${o[2]}". ${o[3]}`}catch(e){return''}}
// wrap the old poolExtra: FIN1.pool.compose(oldFn,()=>day) returns a function with the same shape
function poolCompose(old,dayFn){return function(){let a='',b='';try{a=poolExtra(dayFn?dayFn():0)}catch(e){}try{b=old?old.apply(this,arguments):''}catch(e){}return(a&&b)?a+' '+b:(a||b)}}
POOL.extra=poolExtra;POOL.compose=poolCompose;

// ---- the Seers' Roll on the wall of the Quiet House ----
// Names: every seer who works in town (agents with cls 'seer'), then the player's own line once they are a Roll-seer (DIV.ST2.roll).
const ROLL={mesh:null,names:[],key:''};
function rollNames(env){env=env||{};const out=[],ag=env.agents||(typeof agents!=='undefined'?agents:[]),D=env.DIV||(typeof DIV!=='undefined'?DIV:null);
 const seen=new Set();for(const a of ag){if(a&&a.cls==='seer'&&a.name&&!seen.has(a.name)){seen.add(a.name);out.push({name:a.name,note:'Gauge-keeper'})}}
 out.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
 let rk=null;try{rk=D&&D.rank?D.rank():null}catch(e){}
 const on=!!(D&&D.ST2&&D.ST2.roll);
 return{names:out,player:on,rank:rk&&rk.name||'Hearer',points:rk?rk.points:0}}
function rollDraw(cv,info){const g=cv.getContext('2d'),W=cv.width,Hh=cv.height;
 g.fillStyle='#4a3626';g.fillRect(0,0,W,Hh);g.fillStyle='#e8dcc0';g.fillRect(10,10,W-20,Hh-20);
 g.strokeStyle='#8a6a3a';g.lineWidth=3;g.strokeRect(18,18,W-36,Hh-36);
 g.fillStyle='#3b2c1c';g.textAlign='center';g.font='bold 30px Georgia,serif';g.fillText("THE SEERS' ROLL",W/2,62);
 g.font='italic 16px Georgia,serif';g.fillStyle='#6b5a42';g.fillText('Written by Hesper Lowe, who keeps the house',W/2,86);
 g.textAlign='left';g.font='22px Georgia,serif';g.fillStyle='#2e2216';let y=124;
 const rows=info.names.slice(0,7);
 for(const r of rows){g.fillText(r.name,48,y);g.font='italic 15px Georgia,serif';g.fillStyle='#6b5a42';g.fillText(r.note,W-48-g.measureText(r.note).width,y);g.font='22px Georgia,serif';g.fillStyle='#2e2216';y+=30}
 if(info.names.length>7){g.font='italic 16px Georgia,serif';g.fillText(`and ${info.names.length-7} more, in smaller hand`,48,y);y+=28;g.font='22px Georgia,serif'}
 if(!rows.length){g.font='italic 19px Georgia,serif';g.fillStyle='#6b5a42';g.fillText('The ink is dry and no name is on it yet.',48,y);y+=32}
 g.font='bold 22px Georgia,serif';g.fillStyle=info.player?'#7a4a12':'#6f604a';
 g.fillText(info.player?'The Keeper of Oort':'(a line left blank)',48,Math.max(y+8,Hh-84));
 g.font='italic 16px Georgia,serif';
 if(info.player)g.fillText('Roll-seer, entered in your own hand',48,Math.max(y+32,Hh-58));
 else{g.fillText(`You: ${info.rank}, ${info.points} favour.`,48,Math.max(y+30,Hh-72));g.font='italic 14px Georgia,serif';g.fillText('The Roll takes Trusted seers with 20 Vivid readings.',48,Math.max(y+50,Hh-50))}}
// env: {THREE, scene, agents, DIV, QH, document}. Plaque on the inner north face of the house (QH.Z0+0.4), facing into the room.
function rollInstall(env){env=env||{};const T=env.THREE||(typeof THREE!=='undefined'?THREE:null),sc=env.scene||(typeof scene!=='undefined'?scene:null),doc=env.document||(typeof document!=='undefined'?document:null);
 if(!T||!sc||!doc||ROLL.mesh)return 0;
 const Q=env.QH||(typeof QH!=='undefined'?QH:{X0:-17.3,X1:-10.7,Z0:-11.5,x:-14}),zIn=Q.Z0+.4+.02,cx=Q.x!=null?Q.x:-14;
 const cv=doc.createElement('canvas');cv.width=512;cv.height=384;const tex=new T.CanvasTexture(cv);
 const mat=new T.MeshLambertMaterial({map:tex}),mesh=new T.Mesh(new T.PlaneGeometry(1.8,1.35),mat);mesh.position.set(cx,1.62,zIn);mesh.name='SeersRoll';
 const frame=new T.Mesh(new T.BoxGeometry(1.92,1.47,.05),new T.MeshLambertMaterial({color:0x5d4430}));frame.position.set(cx,1.62,zIn-.03);
 sc.add(frame);sc.add(mesh);ROLL.mesh=mesh;ROLL.frame=frame;ROLL.cv=cv;ROLL.tex=tex;
 const refresh=()=>{const info=rollNames(env),key=JSON.stringify(info);if(key===ROLL.key)return;ROLL.key=key;ROLL.names=info.names;try{rollDraw(cv,info);tex.needsUpdate=true}catch(e){}};
 ROLL.refresh=refresh;refresh();return 1}
ROLL.names_=rollNames;ROLL.install=rollInstall;ROLL.draw=rollDraw;

// =====================================================================================================================
// (b) rocks and cover
// =====================================================================================================================
// Original low-poly rocks: three silhouettes (boulder, slab, pair), two detail levels, one InstancedMesh each (6 draw calls for any
// number of rocks, up to ROCKS.cap each). Colours per zone like seasons.js (warm, cold, dark) and a whitening when its snow cap is on.
const ROCKS={cap:512,NEAR:60,FAR:260,list:[],mesh:[],tier:[],ready:0,acc:0,on:0,zone:{warm:0x8f8470,cold:0x7c8796,dark:0x4f4c58},tris:{},drawn:0,adopted:0};
function rkJit(T,geo,amt,sy,sx,sz,floor,salt){
 const p=geo.attributes.position,map=new Map(),v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=Math.round(v.x*1e3)+','+Math.round(v.y*1e3)+','+Math.round(v.z*1e3);
  let j=map.get(k);if(!j){const h=hash(Math.round(v.x*997)*131+Math.round(v.y*991)*17+Math.round(v.z*983)+salt*7919);j=[((h&255)/255-.5)*amt,(((h>>8)&255)/255-.5)*amt,(((h>>16)&255)/255-.5)*amt];map.set(k,j)}
  p.setXYZ(i,(v.x+j[0])*sx,Math.max(floor,(v.y+j[1])*sy),(v.z+j[2])*sz)}
 return geo}
// returns a non-indexed geometry with per-face flat colours (darker low, lighter high, small hashed tint)
function rkFinish(T,geo,salt){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=p.count/3,c=new Float32Array(p.count*3),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
 for(let f=0;f<n;f++){let ym=0;for(let k=0;k<3;k++)ym+=p.getY(f*3+k)/3;
  a.set(p.getX(f*3),p.getY(f*3),p.getZ(f*3));b.set(p.getX(f*3+1),p.getY(f*3+1),p.getZ(f*3+1));d.set(p.getX(f*3+2),p.getY(f*3+2),p.getZ(f*3+2));
  const up=b.sub(a).cross(d.sub(a)).normalize().y,h=hash(f*2654435761+salt),t=.86+(h&255)/255*.22,lo=clamp(.7+.34*ym+.14*Math.max(0,up),.55,1.15);
  for(let k=0;k<3;k++){c[(f*3+k)*3]=lo*t;c[(f*3+k)*3+1]=lo*t;c[(f*3+k)*3+2]=lo*t}}
 g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();return g}
function rkMerge(T,list){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;
 for(const g of list){P.set(g.attributes.position.array,o*3);C.set(g.attributes.color.array,o*3);o+=g.attributes.position.count}
 const m=new T.BufferGeometry;m.setAttribute('position',new T.BufferAttribute(P,3));m.setAttribute('color',new T.BufferAttribute(C,3));m.computeVertexNormals();return m}
function rkShift(g,x,y,z,s){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*s+x,p.getY(i)*s+y,p.getZ(i)*s+z);return g}
// variant 0 boulder, 1 slab, 2 pair; level 1 near (about 80 to 160 triangles), level 0 far (about 20 to 40)
function rkGeo(T,variant,level){const det=level?1:0,A=level?.3:.22,s0=variant*31+level*7;
 const one=(sx,sy,sz,floor,salt)=>rkFinish(T,rkJit(T,new T.IcosahedronGeometry(1,det),A,sy,sx,sz,floor,salt),salt);
 if(variant===0)return one(1,.78,.9,-.25,s0+1);
 if(variant===1)return one(1.3,.42,.95,-.1,s0+2);
 return rkMerge(T,[one(.85,.7,.8,-.22,s0+3),rkShift(one(.5,.45,.5,-.12,s0+4),.95,-.05,.25,1)])}
function rocksBuild(env){const T=env.THREE,sc=env.scene;if(ROCKS.ready)return 1;
 const mat=new T.MeshLambertMaterial({vertexColors:true});
 for(let v=0;v<3;v++)for(let lv=0;lv<2;lv++){const g=rkGeo(T,v,lv),I=new T.InstancedMesh(g,mat,ROCKS.cap);I.count=0;I.frustumCulled=false;
  I.instanceColor=new T.InstancedBufferAttribute(new Float32Array(ROCKS.cap*3),3);I.name='fin1.rock.'+v+'.'+lv;sc.add(I);ROCKS.mesh.push(I);ROCKS.tris['v'+v+'l'+lv]=g.attributes.position.count/3}
 ROCKS.ready=1;return 1}
const RK={M:null,Q:null,Y:null,P:null,S:null,C:null,W:null};
function rocksAdd(T,x,y,z,ry,r,set,q){const h=hash(Math.round(x*10)*31+Math.round(z*10)+seed()),it={x,y,z,ry:ry||0,r:r||1,set:ROCKS.zone[set]?set:'warm',h,cap:false,q:q||null};
 it.v=h%3;it.tint=((h>>>8)%9)/50;ROCKS.list.push(it);return it}
// per tick (0.25 s): bucket by variant and distance, write matrices and colours. snow = OORT.seasons.u.snow (0..1), same cap thresholds as seasons.js
function rocksTick(env){if(!ROCKS.ready)return;const T=env.THREE,c=env.cam.position,snow=env.snow||0;
 if(!RK.M){RK.M=new T.Matrix4;RK.Q=new T.Quaternion;RK.Y=new T.Vector3(0,1,0);RK.P=new T.Vector3;RK.S=new T.Vector3;RK.C=new T.Color;RK.W=new T.Color(0xf2f6fa)}
 const cnt=[0,0,0,0,0,0];let drawn=0;
 for(const it of ROCKS.list){const d=Math.hypot(it.x-c.x,it.z-c.z);if(d>ROCKS.FAR)continue;
  it.cap=it.cap?snow>.1:snow>.3+((it.h%11)-5)*.01;
  const lv=d<ROCKS.NEAR?1:0,bi=it.v*2+(lv?0:1),I=ROCKS.mesh[bi];if(cnt[bi]>=ROCKS.cap)continue;
  RK.Q.setFromAxisAngle(RK.Y,it.ry);RK.S.set(it.r,it.r,it.r*(.9+it.tint));RK.P.set(it.x,it.y,it.z);RK.M.compose(RK.P,RK.Q,RK.S);
  I.setMatrixAt(cnt[bi],RK.M);RK.C.set(ROCKS.zone[it.set]);RK.C.multiplyScalar(.92+it.tint*.9);if(it.cap)RK.C.lerp(RK.W,.6);I.setColorAt(cnt[bi],RK.C);cnt[bi]++;drawn++}
 for(let i=0;i<6;i++){const I=ROCKS.mesh[i];I.count=cnt[i];I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}
 ROCKS.drawn=drawn}
// Take over OORT.seasons.addRock without editing seasons.js: record the rock for our instanced meshes and zero the proxy's own matrix
// (q.m) so the stone proxy draws nothing for it. In the private build (the pack draws rocks, PK.ok) nothing is taken.
function rocksAdopt(env){env=env||{};const O=env.OORT||(typeof OORT!=='undefined'?OORT:null),T=env.THREE||(typeof THREE!=='undefined'?THREE:null);
 if(!O||!O.seasons||!O.seasons.addRock||O.seasons.__fin1||!T)return 0;
 const orig=O.seasons.addRock,pk=()=>{const P=env.PK||(typeof PK!=='undefined'?PK:null);return!!(P&&P.ok)};
 O.seasons.addRock=function(x,y,z,ry,r,set){const q=orig.apply(this,arguments);
  if(pk()||!q)return q;
  const it=rocksAdd(T,x,y,z,ry,r,set,q);ROCKS.adopted++;
  if(q.m&&q.m.makeScale){q.m0=q.m.clone();q.m.makeScale(0,0,0)}
  return q};
 O.seasons.__fin1=1;ROCKS.on=1;return 1}

// ---- cover re-scatter around newly planted trees (nature.js keeps cover in NT.cand, drawn from there every tick) ----
const RESC={seen:0,pruneI:0,added:0,pruned:0,acc:0,KIND:['bush','bush','rock','red','pale','tuft','tuft','tuft','rock','red']};
// same free-ground test as nature.js nFree (re-implemented because nature.js keeps it private). env: {solid,tread,plots,lots,KR,CJ,CI,GW,NC,QO}
function rescFree(x,z,env){if(z>-6||z<-226||Math.abs(x)>166)return 0;
 const e=env||{},CJf=e.CJ||(typeof CJ==='function'?CJ:null),CIf=e.CI||(typeof CI==='function'?CI:null),sol=e.solid!==undefined?e.solid:(typeof solid!=='undefined'?solid:null),tr=e.tread!==undefined?e.tread:(typeof tread!=='undefined'?tread:null);
 const gw=e.GW||(typeof GW!=='undefined'?GW:0),nc=e.NC||(typeof NC!=='undefined'?NC:0);
 if(CJf&&CIf&&sol){const c=CJf(z)*gw+CIf(x);if(c<0||c>=nc||(sol[c]&1))return 0;if(tr&&tr[c]>.5)return 0}
 const pl=e.plots||(typeof plots!=='undefined'?plots:[]);for(const q of pl)if(Math.hypot(q.x-x,q.z-z)<5)return 0;
 const ls=e.lots||(typeof lots!=='undefined'?lots:[]),kr=e.KR||(typeof KR!=='undefined'?KR:{});for(const L of ls)if(Math.hypot(L.x-x,L.z-z)<(kr[L.kind]||5)+1.5)return 0;
 return 1}
// env: {NT (nature.js state), trees, hAt, T (THREE), free(x,z) optional}. Returns {added,pruned}. Call every second or two.
function rescatter(env){const NT=env.NT,trees=env.trees,T=env.T||env.THREE;if(!NT||!NT.ready||!NT.on||!trees)return{added:0,pruned:0};
 const free=env.free||((x,z)=>rescFree(x,z,env)),low=env.low!==undefined?env.low:(typeof QO!=='undefined'&&QO&&QO.low),want=Math.floor((low?380:900)*1.3);
 let added=0,pruned=0;
 if(RESC.seen>trees.length)RESC.seen=0;
 // 1. prune: cover that now lies under a building, plot or worn path (a slice of the list each call)
 const n=NT.cand.length;for(let k=0;k<Math.min(90,n);k++){if(!NT.cand.length)break;const i=(RESC.pruneI+k)%NT.cand.length,q=NT.cand[i];if(!free(q.x,q.z)){NT.cand[i]=NT.cand[NT.cand.length-1];NT.cand.pop();pruned++}}
 RESC.pruneI=(RESC.pruneI+90)%Math.max(1,NT.cand.length);
 // 2. new trees: three tries each, the same radius band as nature.js scatter, seeded by the tree's index and position
 for(let ti=RESC.seen;ti<trees.length;ti++){const t=trees[ti];if(!t||t.cut)continue;
  for(let k=0;k<3&&NT.cand.length<want;k++){const h=hash((ti*3+k)*2654435761+Math.round(t.x*10)*7919+Math.round(t.z*10)+NT.seed),a=((h>>>8)&1023)/1023*6.2832,r=1.6+((h>>>18)%50)/10,x=t.x+Math.sin(a)*r,z=t.z+Math.cos(a)*r;
   if(!free(x,z))continue;const dy=(env.hAt?env.hAt(x,z)-env.hAt(t.x,t.z):0);if(Math.abs(dy)>.6)continue;
   const kind=RESC.KIND[(h>>>3)%RESC.KIND.length],s=.7+((h>>>12)%60)/100;
   NT.cand.push({x,z,y:t.y+dy-.03,kind,s,ry:a*3,tint:new T.Color(.92+((h>>>5)%9)/50,.95,.92+((h>>>9)%9)/50)});added++}}
 RESC.seen=trees.length;RESC.added+=added;RESC.pruned+=pruned;if(NT.stats)NT.stats.cover=NT.cand.length;return{added,pruned}}

// =====================================================================================================================
// (c) screen-reader live region
// =====================================================================================================================
// Core is DOM free (testable): push(src,text,nowMs) queues, next(nowMs) returns the text to announce now or null.
// Politeness is polite. At most one announcement per MIN_GAP ms; same text never twice in a row; slow sources (omen, waiting line)
// repeat no more than every SLOW_GAP ms; the queue keeps 5 lines (low-priority lines are dropped first); a flush joins up to 3 short lines.
const LIVE={MIN_GAP:2500,SLOW_GAP:60000,MAX_Q:5,MAX_LEN:200,JOIN:3,q:[],last:-1e9,lastText:'',src:{},recent:[],el:null,said:0,obs:[]};
const LIVE_LOW={omen:1,wait:1};
const liveClean=h=>String(h==null?'':h).replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim().slice(0,LIVE.MAX_LEN);
function livePush(src,text,now){const t=liveClean(text);if(!t)return 0;
 const s=LIVE.src[src]||(LIVE.src[src]={t:-1e9,text:''});
 if(s.text===t)return 0;                         // an unchanged line is never re-announced (the HUD rewrites its text every tick)
 if(LIVE_LOW[src]&&now-s.t<LIVE.SLOW_GAP){s.text=t;return 0}
 s.t=now;s.text=t;
 if(LIVE.q.some(x=>x.t===t))return 0;
 LIVE.q.push({src,t});
 while(LIVE.q.length>LIVE.MAX_Q){let i=LIVE.q.findIndex(x=>LIVE_LOW[x.src]);if(i<0)i=0;LIVE.q.splice(i,1)}
 return 1}
function liveNext(now){if(!LIVE.q.length||now-LIVE.last<LIVE.MIN_GAP)return null;
 let out=LIVE.q.shift().t;while(LIVE.q.length&&LIVE.JOIN>1&&out.split(' | ').length<LIVE.JOIN&&out.length+LIVE.q[0].t.length<LIVE.MAX_LEN){out+=' | '+LIVE.q.shift().t}
 out=out.split(' | ').join('. ').replace(/\.\s*\./g,'.');
 if(out===LIVE.lastText){return LIVE.q.length?liveNext(now):null}
 LIVE.last=now;LIVE.lastText=out;LIVE.said++;return out}
// DOM side. Observes #log (newest line first; only lines not seen before are new), #omen, #hbw (amber waiting line) and the #fxt toast.
// The #fxt toast keeps its own role="status", so it is marked aria-hidden to avoid double announcements.
function liveInstall(env){env=env||{};const doc=env.document||(typeof document!=='undefined'?document:null);if(!doc||LIVE.el)return 0;
 const MO=env.MutationObserver||(typeof MutationObserver!=='undefined'?MutationObserver:null);if(!MO)return 0;
 const nowF=env.now||(()=>(typeof performance!=='undefined'?performance.now():Date.now()));
 const st=doc.createElement('style');st.textContent='#fin-live{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}';doc.head.appendChild(st);
 const el=doc.createElement('div');el.id='fin-live';el.setAttribute('aria-live','polite');el.setAttribute('aria-atomic','true');el.setAttribute('role','log');el.setAttribute('aria-relevant','additions text');doc.body.appendChild(el);LIVE.el=el;
 const lineSet=()=>LIVE.recent;
 const watch=(id,fn)=>{const n=doc.getElementById(id);if(!n)return;const o=new MO(()=>{try{fn(n)}catch(e){}});o.observe(n,{childList:true,subtree:true,characterData:true});LIVE.obs.push(o);fn(n)};
 watch('log',n=>{const lines=[...n.children].map(c=>liveClean(c.textContent)).filter(Boolean),rec=lineSet(),fresh=lines.filter(l=>!rec.includes(l));
  for(const l of fresh.reverse()){livePush('log',l,nowF());rec.push(l)}while(rec.length>12)rec.shift()});
 watch('omen',n=>livePush('omen',n.textContent,nowF()));
 watch('hbw',n=>{if(!n.hidden)livePush('wait',n.textContent,nowF())});
 const fx=doc.getElementById('fxt');if(fx){fx.setAttribute('aria-hidden','true');fx.removeAttribute('role');
  const o=new MO(()=>{try{if(fx.classList.contains('on')||fx.textContent)livePush('toast',[...fx.childNodes].map(n=>n.textContent).join('. '),nowF())}catch(e){}});o.observe(fx,{childList:true,characterData:true,subtree:true});LIVE.obs.push(o)}
 LIVE.flush=()=>{const s=liveNext(nowF());if(s!=null){el.textContent=s}return s};
 return 1}

// =====================================================================================================================
// (d) look: town tint and Standard banding
// =====================================================================================================================
const LOOK={TOWN_K:.18,X0:-192,Z0:-240,W:64,H:48,CELL:6,mask:null,tex:null,acc:0,installed:0,std:0};
// Pure: a W x H byte mask (0..255) of "how townlike" each cell is. Each building adds a soft disc (its radius plus 18 m, smooth edge);
// discs combine as a probabilistic union so a dense core saturates and the meadow beyond stays 0. Finished buildings count full, building sites 0.6.
function townMask(lots,KRt,W,H,x0,z0,cell,out){const m=out||new Uint8Array(W*H),f=new Float32Array(W*H);KRt=KRt||{};
 for(const L of lots||[]){if(!L||L.x==null)continue;const w=L.done?1:(L.active?.6:0);if(!w)continue;const r0=(KRt[L.kind]||5),r1=r0+18,ci=Math.floor((L.x-r1-x0)/cell),cj=Math.floor((L.z-r1-z0)/cell),ce=Math.ceil((L.x+r1-x0)/cell),cf=Math.ceil((L.z+r1-z0)/cell);
  for(let j=Math.max(0,cj);j<=Math.min(H-1,cf);j++)for(let i=Math.max(0,ci);i<=Math.min(W-1,ce);i++){
   const d=Math.hypot(x0+(i+.5)*cell-L.x,z0+(j+.5)*cell-L.z),u=clamp((d-r0)/(r1-r0),0,1),a=(1-u*u*(3-2*u))*w;if(a>0)f[j*W+i]=1-(1-f[j*W+i])*(1-a)}}
 for(let i=0;i<W*H;i++)m[i]=Math.round(clamp(f[i],0,1)*255);return m}
function townTintInstall(env){env=env||{};const T=env.THREE||(typeof THREE!=='undefined'?THREE:null),sc=env.scene||(typeof scene!=='undefined'?scene:null),tt=env.terT||(typeof terT!=='undefined'?terT:null);
 if(!T||!sc||!tt||LOOK.installed)return 0;
 const ter=sc.children.find(m=>m.isMesh&&m.material&&m.material.map===tt);if(!ter)return 0;
 LOOK.mask=new Uint8Array(LOOK.W*LOOK.H);const rgba=new Uint8Array(LOOK.W*LOOK.H*4);
 LOOK.tex=new T.DataTexture(rgba,LOOK.W,LOOK.H,T.RGBAFormat);LOOK.tex.minFilter=LOOK.tex.magFilter=T.LinearFilter;LOOK.tex.needsUpdate=true;LOOK.rgba=rgba;
 const mt=ter.material,prev=mt.onBeforeCompile,U={fnMask:{value:LOOK.tex},fnK:{value:LOOK.TOWN_K}};LOOK.u=U;
 mt.onBeforeCompile=sh=>{if(prev)prev(sh);sh.uniforms.fnMask=U.fnMask;sh.uniforms.fnK=U.fnK;
  sh.vertexShader='varying vec3 vFnW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFnW=(modelMatrix*vec4(transformed,1.)).xyz;');
  const blk=`{vec2 fnU=(vFnW.xz-vec2(${LOOK.X0.toFixed(1)},${LOOK.Z0.toFixed(1)}))/vec2(${(LOOK.W*LOOK.CELL).toFixed(1)},${(LOOK.H*LOOK.CELL).toFixed(1)});
   float fnA=texture2D(fnMask,fnU).r*fnK*clamp((diffuseColor.g-diffuseColor.r)*9.,0.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.77,.68),fnA);}\n`;
  const key=' diffuseColor.rgb*=.62';
  sh.fragmentShader='uniform sampler2D fnMask;uniform float fnK;\nvarying vec3 vFnW;\n'+(sh.fragmentShader.indexOf(key)>=0?sh.fragmentShader.replace(key,blk+key):sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+blk))};
 mt.needsUpdate=true;LOOK.installed=1;townTintUpdate(env);return 1}
// refresh the mask from the lots (call every few seconds; cheap: 3072 cells)
function townTintUpdate(env){env=env||{};if(!LOOK.installed)return 0;const L=env.lots||(typeof lots!=='undefined'?lots:[]),K=env.KR||(typeof KR!=='undefined'?KR:{});
 townMask(L,K,LOOK.W,LOOK.H,LOOK.X0,LOOK.Z0,LOOK.CELL,LOOK.mask);for(let i=0;i<LOOK.mask.length;i++){const v=LOOK.mask[i];LOOK.rgba[i*4]=v;LOOK.rgba[i*4+3]=255}LOOK.tex.needsUpdate=true;return 1}
// Toon bands for MeshStandardMaterial / MeshPhysicalMaterial, the same three paint bands as look.js gives Lambert (half-Lambert cut at .49
// and .75). Rewrites the physical light chunk ONCE before any program compiles. Specular keeps its GGX shape but rides the banded irradiance.
function bandStandard(T){T=T||(typeof THREE!=='undefined'?THREE:null);if(!T)return false;
 const C=T.ShaderChunk,k='lights_physical_pars_fragment',src=C[k];if(!src||src.indexOf('fnBand')>=0)return false;
 const a='float dotNL = saturate( dot( geometry.normal, directLight.direction ) );',b='vec3 irradiance = dotNL * directLight.color;';
 const i=src.indexOf('void RE_Direct_Physical');if(i<0)return false;const pre=src.slice(0,i);let fn=src.slice(i);
 if(fn.indexOf(a)<0||fn.indexOf(b)<0){if(typeof console!=='undefined')console.warn('FINISH1: physical light chunk not as expected, banding skipped');return false}
 fn=fn.replace(a,'float fnRaw = dot( geometry.normal, directLight.direction );\n\tfloat dotNL = saturate( fnRaw );')
  .replace(b,'float fnH = fnRaw * .5 + .5;\n\tfloat fnBand = .40 * smoothstep( .43, .55, fnH ) + .34 * smoothstep( .69, .81, fnH );\n\tvec3 irradiance = fnBand * directLight.color;');
 C[k]=pre+fn;LOOK.std=1;return true}

// =====================================================================================================================
// wiring in the game (guarded: does nothing headless). Everything waits for 'world.seeded' because game consts may still be in their TDZ.
// =====================================================================================================================
function install(){
 const O=typeof OORT!=='undefined'?OORT:null;if(!O||!O.sub||typeof document==='undefined')return;
 // bandStandard must run before the first program compiles, so right now, at load
 try{bandStandard()}catch(e){console.warn('finish1: bandStandard',e)}
 let done=0;
 O.sub('world.seeded',()=>{if(done)return;done=1;
  const tryI=(n,f)=>{try{f()}catch(e){if(typeof console!=='undefined')console.warn('finish1: '+n+' skipped',e)}};
  tryI('cellar',()=>cellarInstall());
  tryI('roll',()=>{rollInstall();O.on('dawn','finish1-roll',()=>{if(ROLL.refresh)ROLL.refresh()},{order:60});O.sub('rank.up',()=>{if(ROLL.refresh)ROLL.refresh()})});
  tryI('rocks',()=>{rocksAdopt();rocksBuild({THREE,scene})});
  tryI('live',()=>liveInstall());
  tryI('tint',()=>townTintInstall());
  O.save.register('finish1',{version:1,order:48,save:()=>({cellar:CELLAR.st}),load:d=>{CELLAR.st=Object.assign(cellarFresh(),d&&d.cellar||{})}});
  let cTry=0;
  O.on('frame','finish1',dt=>{
   if(!CELLAR.installed&&cTry++<300)tryI('cellar',()=>cellarInstall());   // the Pillar act and the Quiet House acts may appear a little after world.seeded
   if(ROCKS.on&&ROCKS.ready){ROCKS.acc+=dt;if(ROCKS.acc>=.25){ROCKS.acc=0;try{rocksTick({THREE,cam,snow:O.seasons&&O.seasons.u?O.seasons.u.snow:0})}catch(e){ROCKS.on=0;console.warn('finish1: rocks off',e)}}}
   RESC.acc+=dt;if(RESC.acc>=1.5){RESC.acc=0;try{if(window.__nt&&window.__nt.NT.ready)rescatter({NT:window.__nt.NT,trees,hAt,THREE})}catch(e){console.warn('finish1: rescatter',e)}}
   LOOK.acc+=dt;if(LOOK.acc>=4){LOOK.acc=0;try{townTintUpdate()}catch(e){}}
   if(LIVE.flush)try{LIVE.flush()}catch(e){}},{order:90})})}

const API={cellar:{descend:cellarDescend,install:cellarInstall,state:()=>CELLAR.st,reset:()=>{CELLAR.st=cellarFresh();CELLAR.installed=0;CELLAR.pillar=0;CELLAR.acts=0},K:CELLAR},
 pool:POOL,roll:ROLL,
 rocks:{build:rocksBuild,add:rocksAdd,tick:rocksTick,adopt:rocksAdopt,geo:rkGeo,K:ROCKS,list:()=>ROCKS.list},
 rescatter,rescFree,RESC,
 live:{push:livePush,next:liveNext,install:liveInstall,clean:liveClean,K:LIVE},
 look:{townMask,townTint:{install:townTintInstall,update:townTintUpdate},bandStandard,K:LOOK},
 install,hash};
try{install()}catch(e){if(typeof console!=='undefined')console.warn('finish1: not installed',e)}
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=FIN1;
