// ---------- pathw.js: walkers.js rules adapted to the live game (Forest, 27 Nov 2026) ----------
// Pure module (node: module.exports for pathw.test.js; game: inlined as const PATHW by src/adopt/pathing.py).
// What it adds on top of the live wander lane and tread footpaths:
//  1. ZERO OVERLAP: step() refuses any move that brings two walkers closer than cfg.R (0.6 m) unless the move increases the gap.
//     The walkers.js reservation (one walker per 1 m cell) cannot bound the gap here, because live positions are continuous and carry
//     a wander lane; a hard separation disc gives the same guarantee. A blocked walker slips sideways, then waits, then reroutes
//     round the blocker (cfg.waitMax), then the lower-priority one backs off (cfg.backAt). settle() separates people who start overlapped.
//  2. LAGRANGIAN ROUTES: short-term traffic grid T (agent-seconds, decays at cfg.decay per s). astar cost = base*(1+kappa*T)+mu*T,
//     plus a turn cost. mu is the multiplier on the traffic budget: after each route dual() moves it by eta*(avgTraffic-budget), clamped.
//  3. SPREAD: post() gives each walker a seeded standing spot on a ring round a workplace; the spot changes with the work block.
// No Math.random: every number is hash(seed, id, key). No day-number triggers.
const PATHW=(function(){
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const cfg={
 R:0.6,         // m: nobody gets closer than this (personal space is 0.55)
 kappa:0.3,     // congestion weight on traffic
 mu0:0.1,budget:1.0,eta:0.02,muMax:2,   // Lagrange multiplier on the traffic budget
 decay:0.1,     // traffic fades per second
 turn:0.7,      // route cost of a 90 degree turn on 2 m cells (0.35 per metre, as walkers.js)
 waitMax:0.5,   // s blocked before a reroute round the blocker
 backAt:2.5,    // s blocked before the lower-priority walker backs off
 jam:6,         // traffic put on the blocker's cell so the reroute goes round
 dropAt:6,     // s blocked: give the goal up (the walker decides again), so nobody waits for ever
 settleV:0.8,   // m/s an overlapped idle walker is nudged apart
};
const S={T:null,mu:cfg.mu0,seed:1,acc:0,GW:0,cell:null,st:{blocks:0,reroutes:0,backoffs:0,drops:0,slips:0,settles:0,minD:1e9}};
function init(o){S.GW=o.GW;S.T=new Float32Array(o.GW*o.GH);S.cell=o.cell;let sd=o.seed;if(typeof sd==='string'){let h=7;for(let i=0;i<sd.length;i++)h=Math.imul(h^sd.charCodeAt(i),16777619);sd=h}S.seed=(sd|0)||1;S.mu=cfg.mu0;PATHW.T=S.T;return S.T}
// ---- traffic ----
function mark(x,z,amt){const c=S.cell(x,z);S.T[c]+=amt}
function tick(dt){S.acc+=dt;if(S.acc<1)return;const k=Math.exp(-cfg.decay*S.acc);S.acc=0;const T=S.T;for(let i=0;i<T.length;i++)if(T[i]>0.002)T[i]*=k;else T[i]=0}
function dual(path){if(!path||!path.length)return;let s=0;for(const p of path)s+=S.T[S.cell(p[0],p[1])];const avg=s/path.length;S.mu=Math.min(cfg.muMax,Math.max(0,S.mu+cfg.eta*(avg-cfg.budget)));PATHW.mu=S.mu}
// ---- separation ----
const d2=(a,b)=>{const x=a.x-b.x,z=a.z-b.z;return x*x+z*z};
function clear(a,x,z,ot){const R2=cfg.R*cfg.R;for(const q of ot){if(q===a)continue;const dx=x-q.x,dz=z-q.z,n=dx*dx+dz*dz;if(n<R2&&n<d2(a,q)-1e-9)return q}return null}
// try the wanted step (nx,nz), then slips; returns [x,z] or null when the walker must wait. Sets a.pwB (s blocked) and a.pwQ (blocker).
function step(a,nx,nz,ot,ok,dt){
 let q=clear(a,nx,nz,ot);
 if(!q){a.pwB=0;a.pwQ=null;a.pwRr=0;a.pwBk=0;return[nx,nz]}
 const sx=nx-a.x,sz=nz-a.z;
 let best=null,bd=0.05;   // slip: among clear sidesteps keep the one that still makes the most progress toward the goal (circles an idle blocker)
 for(const ang of[.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6]){const c=Math.cos(ang),s=Math.sin(ang),dx=sx*c-sz*s,dz=sx*s+sz*c,x=a.x+dx,z=a.z+dz,dot=(dx*sx+dz*sz)/((sx*sx+sz*sz)||1);
  if(dot>bd&&ok(x,z)&&!clear(a,x,z,ot)){bd=dot;best=[x,z]}}
 if(best){S.st.slips++;a.pwB=(a.pwB||0)+dt*.5;a.pwQ=q;return best}
 a.pwB=(a.pwB||0)+dt;a.pwQ=q;S.st.blocks++;return null}
// what a blocked walker should do now: 'drop' (at dropAt), 'reroute' (once, at waitMax), 'back' (lower priority, at backAt) or ''. Mutates nothing but the stats.
function blockedAct(a){const b=a.pwB||0,q=a.pwQ;if(!q)return'';
 if(b>=cfg.dropAt){S.st.drops++;return'drop'}
 if(b>=cfg.backAt&&(a.wid||0)>(q.wid||0)&&!a.pwBk){a.pwBk=1;S.st.backoffs++;return'back'}
 if(b>=cfg.waitMax&&!a.pwRr){a.pwRr=1;S.st.reroutes++;return'reroute'}
 return''}
function resetBlock(a){a.pwB=0;a.pwQ=null;a.pwRr=0;a.pwBk=0;a.pwL=0}
// the point to back off to: away from the blocker, 1.6 m, or null when not walkable
function backPoint(a,ok){const q=a.pwQ;if(!q)return null;let dx=a.x-q.x,dz=a.z-q.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
 for(const ang of[0,.8,-.8,1.6,-1.6]){const c=Math.cos(ang),s=Math.sin(ang),x=a.x+(dx*c-dz*s)*1.6,z=a.z+(dx*s+dz*c)*1.6;if(ok(x,z))return[x,z]}return null}
// jam the blocker's cell so the next route goes round it
function jam(q){if(q)mark(q.x,q.z,cfg.jam)}
// idle or overlapped walkers: the one with the larger id is nudged away from anyone closer than 0.9*R
function settle(a,ot,ok,dt){const lim=cfg.R*.9,L2=lim*lim;for(const q of ot){if(q===a||(a.wid||0)<(q.wid||0)||d2(a,q)>=L2)continue;
  let dx=a.x-q.x,dz=a.z-q.z;const l=Math.hypot(dx,dz);if(l<1e-3){dx=1;dz=0}else{dx/=l;dz/=l}
  const m=cfg.settleV*dt,x=a.x+dx*m,z=a.z+dz*m;if(ok(x,z)){a.x=x;a.z=z;S.st.settles++;return true}}return false}
// ---- spread ----
// a seeded standing spot on a ring (r0..r1 m) round (cx,cz); key = work block, so a worker moves post now and then. ok(x,z): walkable.
function post(a,cx,cz,r0,r1,key,ok){const id=a.wid||a.npcSeed||0;
 for(let t=0;t<8;t++){const an=(hsh(S.seed,id,key,1)+t*.381966)*Math.PI*2,r=r0+hsh(S.seed,id,key,2+t)*(r1-r0),x=cx+Math.cos(an)*r,z=cz+Math.sin(an)*r;if(!ok||ok(x,z))return[x,z]}
 return[cx,cz]}
// ---- test helper: minimum pair distance over a list of walkers ----
function minPair(list){let m=1e9;for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const d=Math.sqrt(d2(list[i],list[j]));if(d<m)m=d}return m}
const PATHW={cfg,S,mu:cfg.mu0,T:null,init,mark,tick,dual,step,clear,blockedAct,resetBlock,backPoint,jam,settle,post,minPair,hsh};
return PATHW})();
if(typeof module!=='undefined'&&module.exports)module.exports=PATHW;
