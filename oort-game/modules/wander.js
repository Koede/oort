// ---------- wander.js: organic wandering for NPC walks (Forest, 27 Nov 2026) ----------
// Each walker follows its route exactly (same waypoints, same arrival points, same decisions). There is no random motion: no Brownian
// drift. Each person keeps a fixed side-step ("lane") from a seeded hash, so a group walking one route fans out instead of stacking
// on one line, and a walker steps aside (personal space) only when another walker is in its way.
// It works by moving the STEERING POINT, not the route: moveA aims at waypoint + offset, and the offset fades to zero near the
// waypoint, so arrivals, doors, benches and stairs stay exact. The aim is rejected (offset shrinks, then drops to zero) if the
// aim point or the walk toward it touches a blocked cell, so nobody clips into walls, water or cliffs.
// Inlined as a classic script (no imports). Under node it is module.exports (pure part, used by wander.test.js).
// Determinism: every number is hash(worldSeed, personId, k). No Math.random.
const WANDER=(function(){
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// ============================ tuning (defaults look natural, not drunk) ============================
const cfg={
 on:true,
 lane:0.45,       // m, fixed per-person side-step, spreads a group sharing a route (hashed from the person's id, not random) (not random: it is hashed from the person's id)
 fade:2.0,        // m, the offset fades to zero over the last this many metres of the route (stops, doors, benches stay exact)
 pop:0.6,         // m, an intermediate waypoint counts as reached inside this radius (the drift would never let a walker hit it exactly)
 crowdN:3,        // reduce drift when there are at least this many neighbours within crowdR
 crowdR:1.2,      // m
 space:0.55,      // m, personal space: two walkers closer than this are in each other's way
 yieldMax:1.0,    // m, the most a walker steps aside to give room (the offset bound is lane + yieldMax)
 yieldGain:1.2,   // m of step-aside per metre of overlap
 yieldTau:1.2,    // s, a yielder returns to its route after this long
 yieldSlow:0.8,   // a walker that is stepping aside also eases its pace to this share while it yields
 shrinkSteps:[1,.5,0] // when an aim is blocked, try these multiples of the offset in turn
};
// ============================ per-person state ============================
// st = {id, seed, lane, yl, slow}. lane is the fixed side-step, yl the personal-space step-aside, slow the pace while yielding.
function init(seed,id){
 const lane=(hsh(seed|0,id|0,0x51,1)*2-1)*cfg.lane;
 return{id:id|0,seed:seed|0,lane,yl:0,slow:1}}
// how much drift this walker may use right now: 0 on tight ground, less in crowds
// ctx = {tight: bool (stairs, doorway, bridge, steep, cliff edge), near: neighbours within crowdR, far: bool}
function scale(ctx){
 if(!ctx)return 1;
 if(ctx.tight||ctx.far)return 0;
 const n=ctx.near|0;return n>0?1/(1+0.6*Math.min(n,cfg.crowdN*3)):1;
}
// steering point for one waypoint. Returns [x,z]. ctx.rest = metres from this waypoint to the end of the route (0 at the last one),
// ok(x,z) = walkable. The offset is full on open ground and fades over the last cfg.fade metres, so arrivals stay exact.
// If the aim or the walk to it is blocked, the offset shrinks (shrinkSteps) and finally drops to the exact waypoint.
function aim(st,a,w,ctx,ok){
 const tx=w[0],tz=w[1];
 if(!st||!cfg.on)return[tx,tz];
 const sc=scale(ctx);if(sc===0)return[tx,tz];
 const dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);
 if(d<1e-6)return[tx,tz];
 const rest=ctx&&ctx.rest!==undefined?ctx.rest:cfg.fade;
 const f=clamp(rest/cfg.fade,0,1);
 if(f===0)return[tx,tz];
 const ux=dx/d,uz=dz/d,nx=-uz,nz=ux;                      // unit direction to the waypoint, and its right-hand normal
 const lat=(st.lane*sc+st.yl)*f,alo=0;                    // fixed lane plus the personal-space step-aside, faded the same way
 for(const k of cfg.shrinkSteps){
  const px=tx+(nx*lat+ux*alo)*k,pz=tz+(nz*lat+uz*alo)*k;
  if(clear(a.x,a.z,px,pz,ok))return[px,pz];
 }
 return[tx,tz];
}
// personal space. others = [{x,z,prog,sp,id}] for walkers near this one (prog = metres walked along the route, sp = speed).
// The walker yields when it is behind (less prog), or slower at equal progress, or tied and the seeded id order says so.
// Only the yielder moves: it steps sideways, away from the other, by (space-d)*yieldGain, capped at yieldMax, and returns to its route.
// Returns the new yl. dirX/dirZ = the walker's current heading (unit), so 'sideways' is well defined.
function avoid(st,a,dirX,dirZ,others,dt,ok){
 if(!st||!cfg.on)return 0;
 const R=cfg.space,nx=-dirZ,nz=dirX;
 // the step-aside is held while anyone is still within 1.5 x the radius, then it eases back to the route
 const near=others&&others.some(o=>Math.hypot(a.x-o.x,a.z-o.z)<1.5*R);
 if(!near)st.yl*=Math.exp(-dt/cfg.yieldTau);
 if(others)for(const o of others){
  const sx=a.x-o.x,sz=a.z-o.z,d=Math.hypot(sx,sz);
  if(d>=2*R)continue;                                  // start stepping aside before the radius is reached (anticipation)
  const tie=hsh(st.seed,st.id,0,7)<hsh(st.seed,o.id|0,0,7);   // seeded tie-break: one of the two always yields
  const behind=o.prog>a.prog+0.2||(Math.abs(o.prog-a.prog)<=0.2&&(o.sp>a.sp+1e-6||(Math.abs(o.sp-a.sp)<=1e-6&&tie)));
  if(!behind)continue;
  let side=(sx*nx+sz*nz)/(d||1);if(Math.abs(side)<0.1)side=hsh(st.seed,st.id,o.id|0,6)<0.5?-1:1;  // head-on: seeded side
  const push=Math.sign(side)*Math.max(0,2*R-d)*cfg.yieldGain*0.5;
  st.yl=clamp(st.yl+push,-cfg.yieldMax,cfg.yieldMax);
 }
 // pace: a walker that is stepping aside eases off while it yields (caller multiplies its speed by st.slow)
 const pushing=others&&others.some(o=>Math.hypot(a.x-o.x,a.z-o.z)<R&&(o.prog>a.prog+0.2||Math.abs(o.prog-a.prog)<=0.2));
 st.slow+=((pushing?cfg.yieldSlow:1)-st.slow)*Math.min(1,dt*4);
 return st.yl;
}
// has the walker reached waypoint w? The last point needs the exact spot; an intermediate one counts inside cfg.pop.
function reached(a,w,last,s){const d=Math.hypot(w[0]-a.x,w[1]-a.z);return last?d<=s:d<=Math.max(cfg.pop,s)}
// the walk from (x0,z0) to (x1,z1) stays walkable: sampled every 0.4 m
function clear(x0,z0,x1,z1,ok){
 if(!ok)return true;
 const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(l/0.4));
 for(let i=0;i<=n;i++){const t=i/n;if(!ok(x0+(x1-x0)*t,z0+(z1-z0)*t))return false}
 return true;
}
// a cell is 'tight' when it is a doorway, a bridge deck or a narrow gap: blocked on at least three of the four sides at 1 m
function narrow(ok,x,z){
 if(!ok)return false;let b=0;
 if(!ok(x+1,z))b++;if(!ok(x-1,z))b++;if(!ok(x,z+1))b++;if(!ok(x,z-1))b++;
 return b>=3;
}
// string pulling for a grid path: drop the corners a straight, walkable line can skip, so walkers stop zig-zagging on 1 m cells.
// Points with a y value (stairs, climbs) and the first and last points are kept as they are.
function smooth(path,ok){
 if(!path||path.length<3)return path;
 const out=[path[0]];let i=0;
 while(i<path.length-1){
  let j=i+1;
  if(path[i].length>2||path[j].length>2){out.push(path[j]);i=j;continue}
  while(j+1<path.length&&path[j+1].length<=2&&clear(path[i][0],path[i][1],path[j+1][0],path[j+1][1],ok))j++;  // extends only over flat points, so a stair point is never skipped
  out.push(path[j]);i=j;
 }
 return out;
}
const API={cfg,hsh,init,scale,aim,avoid,reached,clear,narrow,smooth};
return API;
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WANDER;
