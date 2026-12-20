# adopt group: people (issues #12 player collision, #46 builders spread and reassign). Runs inside build.py via exec (rep, s available).
# Only string replacements on base.html text plus two helper groups. No save data, no new state saved, no Math.random, no rnd() calls
# (so every seeded stream stays as it was). Helper names are prefixed plRad, plPush, wkPt, wkPick and PLR_DEF.

_PEOPLE_PLAYER_JS = r"""
// ---- #12 player collision: each townsperson gets a body radius from their own bounding box, and the player is pushed out
// to that radius (full push, else slide along one axis if the full push is blocked). Replaces the fixed .62 m push that let the
// camera sit inside Selvari (about 1 m half-width). Radius is cached once per person, only while the figure is in the scene.
const PLR_DEF=.62;
function plRad(a){if(a.cr!==undefined)return a.cr;if(!a.g||!a.g.parent)return PLR_DEF;
 const b=new THREE.Box3().setFromObject(a.g);if(!isFinite(b.min.x)||!isFinite(b.max.x))return PLR_DEF;
 const hw=Math.max(b.max.x-b.min.x,b.max.z-b.min.z)/2;a.cr=Math.min(1.2,Math.max(PLR_DEF,hw+.25));return a.cr}
// yield: a person within R+1.2 m of the player, on the same level, not seated, not on a ladder or deck, steps sideways out of the player's
// way (perpendicular to the player's heading, toward the side they are already on; else the other side, else straight away), at 2.6 m/s,
// only onto walkable ground (wnOK). One pass over agents per frame, no allocation, no rnd(). The agent's own path then resumes.
function plYield(ox,oz,dt){const hx=PL.x-ox,hz=PL.z-oz,hl=Math.hypot(hx,hz),st=Math.min(2.6*dt,.2);
 for(const a of agents){if(a.sit||a.air||a.climb||a.rt||Math.abs(a.y-PL.y)>=1.5)continue;const dx=a.x-PL.x,dz=a.z-PL.z,d=Math.hypot(dx,dz),Y=plRad(a)+1.2;if(d>=Y)continue;
  let ux,uz;if(hl>1e-4){const fx=hx/hl,fz=hz/hl;if(dx*fx+dz*fz<-.3)continue;const c=fx*dz-fz*dx,sg=c>=0?1:-1;ux=-fz*sg;uz=fx*sg}else{if(d<.001)continue;ux=dx/d;uz=dz/d}
  const nx=a.x+ux*st,nz=a.z+uz*st;
  if(wnOK(nx,nz)){a.x=nx;a.z=nz}else{const mx=a.x-ux*st,mz=a.z-uz*st;if(hl>1e-4&&wnOK(mx,mz)){a.x=mx;a.z=mz}else if(d>.001){const ax=a.x+dx/d*st,az=a.z+dz/d*st;if(wnOK(ax,az)){a.x=ax;a.z=az}}}}}
function plPush(ok,ox,oz){const ex=PL.x,ez=PL.z;for(const a of agents){const R=plRad(a);const dx=PL.x-a.x,dz=PL.z-a.z,d=Math.hypot(dx,dz);
  if(d>=R||Math.abs(a.y-PL.y)>=1.5)continue;
  if(d<.001){if(ok(PL.x+R,PL.z)){PL.x+=R}continue}
  const k=(R-d)/d,px=PL.x+dx*k,pz=PL.z+dz*k;
  if(ok(px,pz)){PL.x=px;PL.z=pz}else if(ok(px,PL.z)){PL.x=px}else if(ok(PL.x,pz)){PL.z=pz}}
 // tight gap (person against a wall or in a door): if no push fitted and the step went deeper into someone, undo the step
 // also undo a step that jumped clean through a person (a sprint at 20 fps moves .65 m, more than a small body radius)
 for(const a of agents){const R=plRad(a);if(Math.abs(a.y-PL.y)>=1.5)continue;const d=Math.hypot(PL.x-a.x,PL.z-a.z),d0=Math.hypot(ox-a.x,oz-a.z);
  const sx=ex-ox,sz=ez-oz,sl=sx*sx+sz*sz,u=sl>1e-9?Math.max(0,Math.min(1,((a.x-ox)*sx+(a.z-oz)*sz)/sl)):0,dseg=Math.hypot(ox+sx*u-a.x,oz+sz*u-a.z);
  const through=d0>=R-.05&&dseg<R*.7&&(PL.x-a.x)*(ox-a.x)+(PL.z-a.z)*(oz-a.z)<0;
  if((d<R-.05&&d<d0)||through){PL.x=ox;PL.z=oz;break}}}
"""

_PEOPLE_BUILDER_JS = r"""
// ---- #46 builders: returning and idle builders stand on a seeded ring round the lot door (PATHW.post from the pathing group:
// per-worker spot, walkable only, no rnd()), so they spread instead of stacking on one tile. The rest spot was already spread by
// pathing.py (PATHW.post on the rest line), so only the door routes change here.
function wkPt(a,x,z,R){return PATHW.post(a,x,z,.6,R,0,wnOK)}
// the open lot with the fewest builders, nearest first (the first lot in the list was the oldest, so everyone piled onto it)
function wkPick(a){let best=null,bs=1e9;for(const L of lots)if(L.active&&!L.done&&L.builders.length<L.crew){const s=L.builders.length*60+Math.hypot(L.sx-a.x,L.sz-a.z);if(s<bs){bs=s;best=L}}return best}
"""

rep("function player(dt){", _PEOPLE_PLAYER_JS + "function player(dt){")
rep("const nx=PL.x+(-sn*mz+cs*mx)*s*dt,nz=PL.z+(-cs*mz-sn*mx)*s*dt;","const plOx=PL.x,plOz=PL.z,nx=PL.x+(-sn*mz+cs*mx)*s*dt,nz=PL.z+(-cs*mz-sn*mx)*s*dt;")
rep("for(const a of agents){const dx=PL.x-a.x,dz=PL.z-a.z,d=Math.hypot(dx,dz);if(d<.62&&d>.001&&Math.abs(a.y-PL.y)<1.5){const k=(.62-d)/d,px=PL.x+dx*k,pz=PL.z+dz*k;if(ok(px,pz)){PL.x=px;PL.z=pz}}}",
    "plYield(plOx,plOz,dt);plPush(ok,plOx,plOz);")

rep("function assign(a){let L=lots.find(l=>l.active&&!l.done&&l.builders.length<l.crew);",
    _PEOPLE_BUILDER_JS + "function assign(a){let L=wkPick(a);")
rep("const home2=(a,L)=>{a.path=(a.air&&a.on?downFrom(a):[]).concat([[L.sx,L.sz+1.2]])};",
    "const home2=(a,L)=>{a.path=(a.air&&a.on?downFrom(a):[]).concat([wkPt(a,L.sx,L.sz+1.2,1.6)])};")
rep("if(!L||L.done){assign(a);L=a.lot;if(!L){a.st='idle';return}a.bag=null;a.path=route(a,L.sx,L.sz+1.2);a.st='back';return}",
    "if(!L||L.done){assign(a);L=a.lot;if(!L){a.st='idle';return}a.bag=null;a.path=route(a,...wkPt(a,L.sx,L.sz+1.2,1.6));a.st='back';return}")
rep("a.path=route(a,L.sx,L.sz+1.2);a.st='fetched'}", "a.path=route(a,...wkPt(a,L.sx,L.sz+1.2,1.6));a.st='fetched'}")
