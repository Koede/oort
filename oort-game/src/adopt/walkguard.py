# adopt group: walkguard (villagers never walk through buildings). Runs inside build.py via exec (rep, s available).
# Cause: the grid A* only knows 2 m cells, and many walks bypass it: one-point direct paths (builders carrying to a piece, haulers),
# the "no route found" fallback that appends the raw target, diagonal moves that clip a solid corner, and the last leg to an exact target.
# NPC steps were never tested against the collision boxes (blk) that stop the player, so they cut straight through halls and houses.
# Fix: (1) wkgGuard, before each flat step: if the straight leg to the current waypoint crosses a collision box, put detour waypoints in front
# of it (round the nearest corners, or to the boundary point nearest the goal when the goal is inside that box). (2) wkgPush, after each step:
# if a step still entered a box the walker was outside of (wander lanes, slips), undo it, sliding along the box edge. Boxes holding the walker's
# goal, or the walker itself, are never blocked, so doors, yards, posts and the scrying basin keep working. Names: WKG, wkgGuard, wkgPush, wkgBoxes.
_WG=r"""
// ---------- adopt group: walkguard ----------
const WKG={pad:.7,tol:.02,maxDet:6,stats:{det:0,gaveUp:0,push:0,stuck:0},fails:[]};
const wkgLive=b=>b&&!b.off&&(b.lv==null||b.lv===HLV);
// does the segment (ax,az)-(bx,bz) cross the box grown by p? Liang-Barsky slab test on the open segment.
function wkgHit(b,p,ax,az,bx,bz){const x0=b.x0-p,x1=b.x1+p,z0=b.z0-p,z1=b.z1+p;let t0=0,t1=1;const dx=bx-ax,dz=bz-az;
 if(Math.abs(dx)<1e-9){if(ax<=x0||ax>=x1)return false}else{let u=(x0-ax)/dx,v=(x1-ax)/dx;if(u>v){const q=u;u=v;v=q}if(u>t0)t0=u;if(v<t1)t1=v;if(t0>=t1)return false}
 if(Math.abs(dz)<1e-9){if(az<=z0||az>=z1)return false}else{let u=(z0-az)/dz,v=(z1-az)/dz;if(u>v){const q=u;u=v;v=q}if(u>t0)t0=u;if(v<t1)t1=v;if(t0>=t1)return false}
 return t1-t0>1e-4}
const wkgOut=(b,x,z)=>Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.z0-z,0,z-b.z1));   // metres from a point to the raw box (0 inside)
// the pad to test a leg ending at (bx,bz): full pad, but never wider than the end point's own distance from the box (goals just beside a wall)
const wkgQ=(b,bx,bz)=>{const d=wkgOut(b,bx,bz);return d>0&&d<WKG.pad-.05?Math.max(0,d-.03):WKG.pad-.05};
const wkgIn=(b,p,x,z)=>x>b.x0-p&&x<b.x1+p&&z>b.z0-p&&z<b.z1+p;
// the first live box the leg crosses (nearest to the start), ignoring boxes the walker stands in or is heading into
function wkgFirst(ax,az,bx,bz,gx,gz,skip){let best=null,bd=1e9;const lx=Math.min(ax,bx)-WKG.pad,hx=Math.max(ax,bx)+WKG.pad,lz=Math.min(az,bz)-WKG.pad,hz=Math.max(az,bz)+WKG.pad;
 for(let k=0;k<blk.length;k++){const b=blk[k];if(!wkgLive(b)||b.x1<lx||b.x0>hx||b.z1<lz||b.z0>hz||(skip&&skip.has(b)))continue;
  if(wkgIn(b,WKG.pad+WKG.tol,ax,az))continue;
  if(wkgHit(b,wkgQ(b,bx,bz),ax,az,bx,bz)){const d=Math.hypot((b.x0+b.x1)/2-ax,(b.z0+b.z1)/2-az);if(d<bd){bd=d;best=b}}}
 return best}
// boxes a walker may enter: the one holding its final goal (doors, yards, posts, the basin)
function wkgGoalSet(a){const g=a.path[a.path.length-1],set=new Set();if(!g)return set;for(let k=0;k<blk.length;k++){const b=blk[k];if(wkgLive(b)&&wkgIn(b,.5,g[0],g[1]))set.add(b)}return set}
const wkgFree=(x,z)=>!blocked(x,z);
function wkgDetour(a,b,w){const p=WKG.pad,x0=b.x0-p,x1=b.x1+p,z0=b.z0-p,z1=b.z1+p,ax=a.x,az=a.z,T=[w[0],w[1]],A=[ax,az];
 const C=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],L=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]);let best=null,bl=1e9;
 const q=wkgQ(b,T[0],T[1]),clear=(u,v,last)=>!wkgHit(b,last?q:p-.05,u[0],u[1],v[0],v[1]);
 const inside=wkgIn(b,0,T[0],T[1]);
 if(inside){   // goal inside the box: walk to the boundary point beside the goal, then in. Entering from the far side costs extra, so the near side wins
  const E=[[Math.max(x0,Math.min(x1,T[0])),z0],[Math.max(x0,Math.min(x1,T[0])),z1],[x0,Math.max(z0,Math.min(z1,T[1]))],[x1,Math.max(z0,Math.min(z1,T[1]))]];
  for(const e of E){if(!wkgFree(e[0],e[1]))continue;const tail=4*L(e,T);
   if(clear(A,e)){const l=L(A,e)+tail;if(l<bl){bl=l;best=[e]}}
   for(let i=0;i<4;i++){const c=C[i];if(!wkgFree(c[0],c[1])||!clear(A,c))continue;if(clear(c,e)){const l=L(A,c)+L(c,e)+tail;if(l<bl){bl=l;best=[c,e]}}
    for(const j of[(i+1)%4,(i+3)%4]){const d=C[j];if(wkgFree(d[0],d[1])&&clear(c,d)&&clear(d,e)){const l=L(A,c)+L(c,d)+L(d,e)+tail;if(l<bl){bl=l;best=[c,d,e]}}}}}
 }else{
  for(let i=0;i<4;i++){const c=C[i];if(!wkgFree(c[0],c[1]))continue;
   if(clear(A,c)&&clear(c,T,1)){const l=L(A,c)+L(c,T);if(l<bl){bl=l;best=[c]}}
   for(const j of[(i+1)%4,(i+3)%4]){const d=C[j];if(wkgFree(d[0],d[1])&&clear(A,c)&&clear(c,d)&&clear(d,T,1)){const l=L(A,c)+L(c,d)+L(d,T);if(l<bl){bl=l;best=[c,d]}}}}
 }
 return best}
const wkgFail=(why,a,w,b)=>{if(WKG.fails.length<12)WKG.fails.push({why,job:a.job||'builder',st:a.st,x:+a.x.toFixed(1),z:+a.z.toFixed(1),w:[+w[0].toFixed(1),+w[1].toFixed(1)],goal:a.path.length?a.path[a.path.length-1].map(v=>+v.toFixed(1)):null,np:a.path.length,box:[b.x0,b.x1,b.z0,b.z1].map(v=>+v.toFixed(1))})};
function wkgGuard(a){const w=a.path[0];
 if(!w||w.length>2||a.air||a.lyr||a.rt||a.y<=-2)return;
 if(w===a.wkgW&&a.wkgB===blk.length)return;               // this leg was cleared already, and a clear leg stays clear while walking it
 const g=a.path[a.path.length-1];if(g!==a.wkgG){a.wkgG=g;a.wkgN=0;a.wkgS=wkgGoalSet(a)}
 a.wkgW=w;a.wkgB=blk.length;
 const b=wkgFirst(a.x,a.z,w[0],w[1],a.wkgG,null,null);if(!b)return;
 if((a.wkgN|0)>=WKG.maxDet){WKG.stats.gaveUp++;wkgFail('cap',a,w,b);return}
 const d=wkgDetour(a,b,w);if(!d){WKG.stats.gaveUp++;wkgFail('none',a,w,b);return}
 a.wkgN=(a.wkgN|0)+1;WKG.stats.det++;
 a.path.unshift(...d.map(p=>[p[0],p[1]]));a.wkgW=null}
// after the step: undo a step that moved from outside a box to inside it (slide along the edge when one axis is free)
const WKG_E=[],wkgNear=(x,z)=>{if(bkxDirty||bkxN!==blk.length)bkxBuild();return bkxM.get(bkxKey(Math.floor(x/4),Math.floor(z/4)))||WKG_E};   // the game's own box grid: a handful of boxes per 4 m cell
function wkgPush(a,ox,oz){if(a.air||a.lyr||a.rt||a.y<=-2||(a.x===ox&&a.z===oz))return;
 const nx=a.x,nz=a.z,S=a.wkgS;
 const near=wkgNear(nx,nz);
 for(let k=0;k<near.length;k++){const b=near[k];if(!wkgLive(b)||(S&&S.has(b)))continue;
  if(wkgIn(b,0,nx,nz)&&!wkgIn(b,0,ox,oz)){
   const inAny=(x,z)=>{const nb=wkgNear(x,z);for(let q=0;q<nb.length;q++){const c=nb[q];if(wkgLive(c)&&!(S&&S.has(c))&&wkgIn(c,0,x,z)&&!wkgIn(c,0,ox,oz))return true}return false};
   if(!inAny(nx,oz)){a.x=nx;a.z=oz}else if(!inAny(ox,nz)){a.x=ox;a.z=nz}else{a.x=ox;a.z=oz}
   WKG.stats.push++;a.wkgP=(a.wkgP||0)+1;
   if(a.wkgP>12){WKG.stats.stuck++;a.wkgP=0;const g=a.path[a.path.length-1];a.path=g&&a.path.length>1?[g]:[];a.wkgW=null}
   return}}
 if(a.wkgP)a.wkgP=Math.max(0,a.wkgP-.05)}
window.__wguard={WG:WKG,detour:wkgDetour,free:wkgFree,blocks:()=>blk,live:wkgLive,inBox:(x,z,p)=>blk.find(b=>wkgLive(b)&&wkgIn(b,p||0,x,z))||null};
"""
rep("function moveA(a,dt){a.climb=0;if(a.path.length){","function moveA(a,dt){a.climb=0;const wkgX=a.x,wkgZ=a.z;if(a.path.length)wkgGuard(a);if(a.path.length){")
rep("if(a.air)return;const g=ground(a.x,a.z,a.y,2.2);if(g!==null)a.y=g}","wkgPush(a,wkgX,wkgZ);if(a.air)return;const g=ground(a.x,a.z,a.y,2.2);if(g!==null)a.y=g}")
# the module sits before moveA's first use; function declarations hoist, but the const WKG must exist before the first tick
rep("function pwBlk(a){",_WG+"function pwBlk(a){")
