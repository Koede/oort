# adopt group: bakeslice (issue #29). A finished building is fused into one mesh by bake(); with 3k to 5k loose pieces that
# was one long frame (measured 8 to 13 ms of JS in one step). Interactive completions now queue the same fusion and run it in
# slices of 400 pieces, about 2 ms of work per frame, while the instanced bricks stay on screen until the fused mesh is ready.
# Load (complete(L,null,1)) still runs bake() in one go, so saves and resumes are unchanged. The output mesh is the same as
# bake()'s non-all path: same pieces, same colour jitter order, same tail.
# ORDER: the helper goes before `function complete(`; the frame hook goes after the 'seasons' frame hook (both single occurrences).
rep("function complete(L,a,all){L.done=true;",
"""// ---- bakeslice (issue #29): time-sliced bake for interactive completions ----
const BKS={q:[],K:400,ms:2,n:0,maxMs:0};
function* bksGen(L,ps){const S=sculpt(),sh=L.shape;let k=0;
 if(L.ex&&typeof exAdd==='function'){const m0=S.mesh;S.mesh=function(par){try{exAdd(S,L)}catch(e){console.warn('exterior bake',e)}return m0.call(S,par)}}  // wire-exterior's bake() wrapper does this for L.ex lots; bake() itself is bypassed here
 for(const p of ps){if(++k%BKS.K===0)yield 0;if(p.sc||p.strike||p.nobake||p.g)continue;
  _c.set(p.c).multiplyScalar(1+(Math.random()-.5)*(p.ph===2?.22:.12));
  if(p.ph===2&&p.sy<.3){if(p.in)continue;const tx=p.sx<p.sz,w=tx?p.sz:p.sx,t=tx?p.sx:p.sz,o=p.oc||[L.x,L.z];let ry=p.ry+(tx?PI/2:0),nx=Math.sin(ry),nz=Math.cos(ry);if(nx*(p.x-o[0])+nz*(p.z-o[1])<0){nx=-nx;nz=-nz;ry+=PI}S.add(GQ,_c,p.x+nx*t/2,p.y,p.z+nz*t/2,w+.035,p.sy+.035,1,ry,0,0,.78)}
  else S.add(GB,_c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz)}
 yield 0;
 if(L.wt)sh[0]?S.add(GC,0x17151d,L.x,L.y+L.wt/2+.2,L.z,sh[1]-1.4,L.wt,sh[1]-1.4):S.add(GB,0x17151d,L.x,L.y+L.wt/2+.2,L.z,2*sh[1]-2.8,L.wt,2*sh[2]-2.8,L.rot);
 if(lots.indexOf(L)<0)return;  // demolished while queued
 if(L.im){scene.remove(L.im);L.im.dispose();L.im=null}L.mesh=S.mesh(scene);if(L.kitDone&&L.mesh)L.mesh.visible=false}
BKS.tick=function(){if(!BKS.q.length)return;const t0=performance.now();
 while(BKS.q.length&&performance.now()-t0<BKS.ms){const j=BKS.q[0],r=j.g.next();if(r.done){BKS.q.shift();BKS.n++}}
 const d=performance.now()-t0;if(d>BKS.maxMs)BKS.maxMs=d};
BKS.queue=function(L){BKS.q.push({L,g:bksGen(L,L.ps)})};
function complete(L,a,all){L.done=true;""")
rep("bake(L,all);\n if(a){log(`Day ${day}: <b>${L.name}</b> is finished","if(all)bake(L,all);else BKS.queue(L);\n if(a){log(`Day ${day}: <b>${L.name}</b> is finished")
rep("OORT.on('frame','seasons',szFrame);","OORT.on('frame','seasons',szFrame);OORT.on('frame','bakeslice',BKS.tick);")
