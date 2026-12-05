# adopt group: tidewrack (modules/cliffside.js). Tidewrack skirts the sea cliff and climbs it. See modules/cliffside.ADOPT.md.
# Forest 5 Dec 2026: the shantytown was too linear and stuck to the inlet; have it skirt around the ocean along the cliffside, vertically too.
# Replaces the two straight 18-plot boardwalks at z 13 with a seeded layout (cliffside.js): lanes that wander along the cliff foot and a
# stair-street a side that climbs the face (decks y -10.4, -7.4, -4.4). Decks are drawn as shacks need them. Residents, patrons, the warden,
# gulls and the overflow beds follow the new deck graph (CL.route). Runs after piers.py and dock.py (alphabetical), so its reps match their text.
# Everything new lives in the module factory and one IIFE; one global for QA: window.__CLF. No new top-level names.
import os
_cj=os.environ.get('CLIFFSIDE_JS','/mnt/project-files/oort-game/modules/cliffside.js')

# ---- shantytown.js: scoring, the open-plot rule, the lantern plot, the old straight boardwalks ----
rep("function twScore(p){let s=0;","function twScore(p){if(window.__CLF&&p.cl)return __CLF.score(p);let s=0;")
rep("SHANTY.freePlots=function(){return TW_PLOTS.filter(p=>!SHANTY.plots[p.id])}","SHANTY.freePlots=function(){if(window.__CLF)__CLF.ensure();return TW_PLOTS.filter(p=>!SHANTY.plots[p.id]&&(!window.__CLF||__CLF.open(p)))}")
rep("TW_PLOTS.find(q=>q.id==='W9'&&!SHANTY.plots[q.id])||null","TW_PLOTS.find(q=>(q.lan||q.id==='W9')&&!SHANTY.plots[q.id])||null")
rep("twBoardwalk();SHANTY.inited=1;","if(!window.__CLF)twBoardwalk();SHANTY.inited=1;")
# patrons walk the deck graph to the lantern and back (they walked z 13 in a straight line)
rep("for(const f of SHANTY.figs.slice()){const u=f.userData,tx=lan.x+lan.w/2+.9,sp=1.3*dt;","for(const f of SHANTY.figs.slice()){if(window.__CLF){if(__CLF.patron(f,lan,dt)){twG.remove(f);SHANTY.figs.splice(SHANTY.figs.indexOf(f),1)}continue}const u=f.userData,tx=lan.x+lan.w/2+.9,sp=1.3*dt;")
# ---- wire-shanty.js: the walking surface ----
rep("function twGround(x,z,t){if(!SHANTY.inited)return;","function twGround(x,z,t){if(!SHANTY.inited)return;if(window.__CLF){__CLF.ground(x,z,t);return}")
# ---- tidewrack2.js: people follow the decks ----
rep("function route(P,x,z,stair){const a=P.a,pts=[];","function route(P,x,z,stair){if(window.__CLF&&__CLF.walk(P,x,z,stair))return;const a=P.a,pts=[];")
rep("G.position.set(k.x,TW_Y,k.z);G.rotation.y=south?PI:0;","G.position.set(k.x,k.y!=null?k.y:TW_Y,k.z);G.rotation.y=south?PI:0;")
rep("a.x=P.home.x;a.z=P.home.z;a.y=twY(a.x)}","a.x=P.home.x;a.z=P.home.z;a.y=P.k&&P.k.y!=null?P.k.y:twY(a.x)}")
rep("function lanternLine(){if(TW2.ll||!SHANTY.inited)return;","function lanternLine(){if(TW2.ll||!SHANTY.inited||window.__CLF)return;")
rep("home:{x:px,y:TW_Y+1.2,z:12.2}","home:window.__CLF?__CLF.perch(r):{x:px,y:TW_Y+1.2,z:12.2}")
rep("const nx=a.x<0?24:-24;a.path=[[nx,13.1]]","const nx=a.x<0?24:-24;a.path=window.__CLF?__CLF.patrol(a,nx):[[nx,13.1]]")
# ---- overflow beds and walks home ----
rep(":{x:k.x,z:13,id:k.id}):null",":k.cliff&&window.__CLF?Object.assign(__CLF.doorPoint(k),{id:k.id,cliff:1}):{x:k.x,z:13,id:k.id}):null")
rep("return a.shk.pier?{k:-2,x:a.shk.x,z:a.shk.z}:","return a.shk.pier||a.shk.cliff?{k:-2,x:a.shk.x,z:a.shk.z}:")
rep("__PH.pathTo(a,SHANTY.shacks.find(q=>q.id===a.shk.id)):c.route(a,d.x,d.z);R.go=2;","__PH.pathTo(a,SHANTY.shacks.find(q=>q.id===a.shk.id)):(a.shanty&&a.shk&&a.shk.cliff&&window.__CLF&&a.z>=3&&a.z<=24&&__CLF.pathTo(a,SHANTY.shacks.find(q=>q.id===a.shk.id)))||c.route(a,d.x,d.z);R.go=2;")

# ---- the module and its glue, inlined just before OORT.init (after dock.py and piers.py) ----
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: tidewrack (cliffside.js) ----------
(function(){
"""+open(_cj,encoding='utf8').read()+"""
const CL=CLmake({SHANTY:()=>SHANTY,TW_PLOTS:()=>TW_PLOTS,G:()=>typeof twG!=='undefined'?twG:null,merge:q=>twMerge(q),mat:()=>{twT();return twMat},shade:(c,f)=>twShade(c,f),
  rng:n=>twR(n),seed:()=>SHANTY.seed|0,quay:()=>typeof FI!=='undefined'&&!!FI.quay});
window.__CLF=CL;CL.gAt=(x,z,y)=>ground(x,z,y);CL.fi=()=>typeof FI!=='undefined'?FI:null;
const P=k=>CL.S.byId[k.id];
// every shack on a cliff plot sits at its plot's height and faces its lane; its decks are drawn when it is started
const SA=SHANTY.addShack;
SHANTY.addShack=function(type,plot){CL.ensure();const k=SA.call(this,type,plot);if(k){const p=P(k);if(p){k.cliff=1;k.y=p.y;k.yaw=p.yaw;k.tier=p.tier;CL.reveal(p);CL.place(k)}}return k};
const SI=SHANTY.init;
SHANTY.init=function(){CL.ensure();const r=SI.apply(this,arguments);CL.showBase();CL.drawAll();for(const k of SHANTY.shacks)CL.place(k);return r};
OORT.on('frame','cliffside',()=>{for(const k of SHANTY.shacks)if(k.cliff&&k.g&&(k.g.position.y!==k.y||k.g.rotation.y!==(k.yaw||0)))CL.place(k)});
// the old straight stubs are gone; the dock module must not grow more of them
if(window.__DK&&__DK.DK)__DK.DK.cfg.on=false;
CL.ensure();
CL.walk=(Pn,x,z,stair)=>{const a=Pn.a;if(stair||!a||CL.S.ready!==1)return false;
  const s=CL.snap(a.x,a.z),t=CL.snap(x,z);if(!s||!t||s.off>2.6||t.off>3||a.z<2.5||a.z>18||z<2||z>18)return false;
  const r=CL.route(a.x,a.z,x,z);if(!r)return false;a.path=r.map(q=>[q[0],q[1],q[2]]);a.path.push([x,z,t.y]);return true};
CL.patron=(f,lan,dt)=>{const u=f.userData,p=P(lan);if(!p)return true;
  if(!u.pts){u.pts=CL.route(-9,13.1,p.fx,p.fz)||[[-9,13.1,TW_Y]];u.i=0;u.dir=1;u.wait=3+twR('shanty.patrons.wait')()*4;f.position.set(u.pts[0][0],u.pts[0][2]+.05,u.pts[0][1])}
  const sp=1.3*dt;
  if(u.dir===1){if(u.i>=u.pts.length-1){u.wait-=dt;f.visible=u.wait>1;if(u.wait<=0){u.dir=-1;f.visible=true}return false}
    const q=u.pts[u.i+1],dx=q[0]-f.position.x,dz=q[1]-f.position.z,l=Math.hypot(dx,dz);if(l<=sp){f.position.set(q[0],q[2]+.05,q[1]);u.i++}else{f.position.x+=dx/l*sp;f.position.z+=dz/l*sp;f.position.y+=(q[2]+.05-f.position.y)*Math.min(1,sp/l)}return false}
  if(u.i<=0)return true;
  const q=u.pts[u.i-1],dx=q[0]-f.position.x,dz=q[1]-f.position.z,l=Math.hypot(dx,dz);if(l<=sp){f.position.set(q[0],q[2]+.05,q[1]);u.i--}else{f.position.x+=dx/l*sp;f.position.z+=dz/l*sp;f.position.y+=(q[2]+.05-f.position.y)*Math.min(1,sp/l)}return false};
CL.patrol=(a,nx)=>{const t=CL.snap(nx,11),r=t&&CL.route(a.x,a.z,t.x,t.z);return r?r.map(q=>[q[0],q[1],q[2]]):[[nx,13.1]]};
CL.perch=r=>{const sd=r()<.5?-1:1,x=sd*(sd<0?11+r()*5:13.5+r()*7);return{x:Math.round(x*10)/10,y:CL.cfg.Y+1.2,z:12.3}};
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
