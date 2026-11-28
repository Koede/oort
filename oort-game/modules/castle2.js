// ---------- castle2: the castle's second pass (items from castle.ADOPT.md "Not done" that need no bake or src change) ----------
// Original procedural geometry and logic only, no Three.js, no day numbers, no Math.random. Adoption: castle2.ADOPT.md.
// Inlined in the game closure AFTER castle.js (it declares CASTLE2; under node it is module.exports and requires ./castle.js).
//   CASTLE2.refine(plan,id,out,env)   post-process one site's piece stream: proper hoarding (replaces the stub), stair turrets,
//                                     gate pieces tagged for animation, bell piece tagged. Returns the same out object.
//   CASTLE2.gates / mkAnim / pose     gate animation: portcullis lifts, leaves swing about their hinges, by day or when the player nears
//   CASTLE2.mkBell                    the Seers' Gate bell: strikes on the hour, three slow strokes with an omen (OORT events)
//   CASTLE2.lod*                      LOD1/LOD2 merged proxy mesh data and the hide policy for detail pieces beyond 200 m
//   CASTLE2.staffWanted / TABLE       guards, steward, cook, grooms: posts, schedule tables, figure choice (private vs shareable)
//   CASTLE2.navSpec / tunnel / interiorsTable   data for the bake and nav threads (horse layer, wall barrier, gate links, cell stair, rooms)
//   CASTLE2.install(OORT,ctx)         hooks: lot.blueprint (claims castle lots, calls CASTLE.buildSite then refine), frame, hour, omen, dawn, save
const CASTLE2=(function(){
const K=(typeof CASTLE!=='undefined')?CASTLE:require('./castle.js');
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,hyp=Math.hypot,atan2=Math.atan2,max=Math.max,min=Math.min,abs=Math.abs,flr=Math.floor,ceil=Math.ceil,round=Math.round;
const VERSION=1;
const PAL={ash:[0xd8d2c2,0xcec7b5,0xe0dacb,0xc9c2b1],slate:[0x56677a,0x4e5e70,0x607286],tim:0x6b4a2e,tim2:0x7d5f3f,brass:0xc9a24a,dark:0x1d1b24,flag:0x9a9484};
const qy=(v,ch)=>flr(v/ch+1e-6)*ch;
const rr=(r,a,b)=>a+(b-a)*r();
const shade=(c,f)=>{const r=min(255,round((c>>16&255)*f)),g=min(255,round((c>>8&255)*f)),b=min(255,round((c&255)*f));return r<<16|g<<8|b};
const W=(c,lx,lz,a)=>[c[0]+lx*cos(a)+lz*sin(a),c[1]-lx*sin(a)+lz*cos(a)];   // local to world, same frame as castle.js toW
const L2=(c,x,z,a)=>{const dx=x-c[0],dz=z-c[1];return[dx*cos(a)-dz*sin(a),dx*sin(a)+dz*cos(a)]};
const STUB=p=>p.ph===3&&p.c===PAL.tim&&p.sx===.15&&p.sy===.8&&p.sz===.15;   // the old hoarding stub in castle.js runB
const r1=v=>round(v*10)/10;

// ============================================================ 1. gates: rig, tagging, pose, state machine ============================================================
// Rig of a gate, in the frame castle.js gateB uses: front (outside) is local +z, leaves hang at local z = dep/2-.3, hinges at x = +-pw/2.
function gateRig(g,id){const small=g.k!=='main',pw=g.pw||3,dep=small?3.6:6.4;return{id,k:g.k,x:g.x,z:g.z,a:g.a,pw,dep,small,GH:small?6.2:11,hw:g.hw||pw}}
function gates(plan){const o=[];for(const s of K.sitesOf(plan))if(s.k==='gatehouse'||s.k==='gate'){const g=s.gate||plan.gates[s.g];if(g)o.push(gateRig(g,s.id))}return o}
// tag the animated pieces of one gate site stream (after buildSite): fills gid, y0, lift (portcullis), hinge data (leaf), and marks the bell piece
function tagGate(ps,rig){let n=0;const c=[rig.x,rig.z];
 for(const p of ps){
  if(p.anim==='portcullis'){p.gid=rig.id;p.y0=p.y;p.lift=p.sy*.92;n++}
  else if(p.anim==='leaf'){const l=L2(c,p.x,p.z,rig.a),s=l[0]<0?-1:1;p.gid=rig.id;p.s=s;p.lx=l[0];p.lz=l[1];p.hlx=s*rig.pw/2;p.hlz=l[1];p.a0=p.ry;p.y0=p.y;n++}
  else if(rig.k==='seers'&&p.ph===5&&p.c===PAL.brass&&p.sx===.8&&p.sy===1.2&&p.sz===.8){p.anim='bell';p.gid=rig.id;p.a0=p.ry;n++}}
 return n}
// pose of a tagged piece at open fraction o (0 closed, 1 open): {x,y,z,ry,rx}. The portcullis slides up into the gate vault; leaves swing outward to about 86 degrees.
function pose(p,o,rig){o=max(0,min(1,o));
 if(p.anim==='portcullis')return{x:p.x,y:p.y0+o*p.lift,z:p.z,ry:p.ry,rx:p.rx||0};
 if(p.anim==='leaf'){const d=p.s*o*1.5,off=p.lx-p.hlx,w=W([rig.x,rig.z],p.hlx+off*cos(d),p.hlz-off*sin(d),rig.a);return{x:w[0],y:p.y0,z:w[1],ry:p.a0+d,rx:p.rx||0}}
 return{x:p.x,y:p.y,z:p.z,ry:p.ry,rx:p.rx||0}}
// the free end of a leaf at open fraction o: world point (tests and nav use it)
const leafTip=(p,rig,o)=>{const d=p.s*max(0,min(1,o))*1.5;return W([rig.x,rig.z],p.hlx-p.s*rig.pw/2*cos(d),p.hlz+p.s*rig.pw/2*sin(d),rig.a)};
// gate state: open by day (06:00 to 19:00), closed at night, the keeper opens for the player within reach, an alarm shuts it, nobody is shut in
const REACH={main:14,seers:9,path:9,gate:9,sally:5,postern:4};
function mkAnim(plan){const rigs=gates(plan),st={},by={},reg={};for(const r of rigs){st[r.id]=0;by[r.id]=r}
 const target=(r,w)=>{const pl=w.player,d=pl?hyp(pl.x-r.x,pl.z-r.z):1e9,reach=REACH[r.k]||9,hour=w.hour==null?12:w.hour,daytime=hour>=6&&hour<19,hold=w.occupied?w.occupied(r):d<3.2;
  if(hold)return 1;if(w.alarm)return 0;if(r.k==='sally'||r.k==='postern')return d<reach?1:0;return daytime||d<reach?1:0};
 return{rigs,state:st,rig:id=>by[id],
  reg(ps){for(const p of ps)if(p.gid&&(p.anim==='portcullis'||p.anim==='leaf'||p.anim==='bell'))(reg[p.gid]||(reg[p.gid]=[])).push(p)},
  // dt in real seconds; w={hour,player:{x,z},alarm,occupied(rig),built(id)}; setPose(piece,pose,rig) writes it to the renderer. Returns the ids that moved.
  step(dt,w,setPose){const moved=[];for(const r of rigs){if(w.built&&!w.built(r.id))continue;const t=target(r,w),v=st[r.id],rate=(r.k==='main'?.22:.32)*dt,n=t>v?min(t,v+rate):max(t,v-rate*1.3);
    if(n!==v){st[r.id]=n;moved.push(r.id);if(setPose)for(const p of reg[r.id]||[])if(p.anim!=='bell')setPose(p,pose(p,n,r),r)}}return moved},
  open:id=>st[id]||0,isOpen:id=>(st[id]||0)>=.6}}   // nav: a gate link is passable while at least 60 percent open

// ============================================================ 2. the Seers' Gate bell ============================================================
// Strikes on the hour from 06:00 to 21:00 (full count at 06, 12 and 18, a single stroke otherwise), and three slow strokes with an omen.
// dt is real seconds; the swing is a damped pendulum; stroke times are fixed, so there is no randomness at all.
function mkBell(){const B={q:[],cd:0,swing:0,vel:0,last:-1,strokes:0};
 B.ring=(n,kind)=>{if(B.q.length>24)return 0;const gap=kind==='omen'?2.4:1.1,fresh=!B.q.length;for(let i=0;i<n;i++)B.q.push({i,n,kind,gap});if(fresh)B.cd=0;return n};
 B.hourRing=h=>{h=h|0;if(h<6||h>21||h===B.last)return 0;B.last=h;return B.ring((h===6||h===12||h===18)?(h%12||12):1,'hour')};
 B.omenRing=()=>B.ring(3,'omen');
 B.step=dt=>{let stroke=null;if(B.q.length){B.cd-=dt;if(B.cd<=0){stroke=B.q.shift();B.cd=stroke.gap;B.vel=2.4;B.strokes++}}
  B.swing+=B.vel*dt;B.vel+=(-14*B.swing-.9*B.vel)*dt;return{stroke,swing:B.swing}};
 return B}
const bellPos=(plan,env)=>{const g=plan.gates.find(x=>x.k==='seers');return g?{x:g.x,z:g.z,y:env.h(g.x,g.z)+6.2+2.2}:null};
const bellPose=(p,swing)=>({x:p.x,y:p.y,z:p.z,ry:p.a0,rx:swing*.5});   // rocks about the gate's long axis

// ============================================================ 3. extra pieces: hoarding, stair turrets ============================================================
function pieceMaker(arr,st,ord0){let ord=ord0;return{A:(ph,x,y,z,sx,sy,sz,c,ry=0,rx=0,rz=0,g=0,h=0)=>{const p={ph,x,y,z,sx,sy,sz,c,ry,rx,rz,g,h,st,ord};arr.push(p);return p},next:s=>{ord++;st=s}}}
// Timber hoarding along a run (pts = the run polyline, from out.fx core). Bays of about 4 m, each: two corbel brackets, a deck of four planks, a boarded front
// with one slot, a rail, posts at the bay ends and a lean-to roof falling outward. Seeded tone per bay so no stretch repeats.
function hoarding(plan,env,pts,H,id,ord0){const out=[],P=K.path(pts,false),th=plan.thick,nC=ceil(H/.5),M=pieceMaker(out,'R5',ord0),A=M.A,R=K.mk(K.h32(id+'/hoard',plan.seed)),h=env.h;
 const topY=s=>{const cell=flr(s),a=P.at(cell),b=P.at(cell+1);return qy(min(h(a[0],a[1]),h(b[0],b[1]))-.3,.5)+nC*.5};
 const n=max(1,round((P.L-3)/4)),bl=(P.L-3)/n;M.next('R5.d');
 for(let k=0;k<n;k++){const s0=1.5+k*bl,sm=s0+bl/2,q=P.at(sm),ry=atan2(-q[3],q[2]),y=topY(sm),tone=.92+R()*.16,col=shade(PAL.tim,tone),col2=shade(PAL.tim2,tone);
  const at=(o,s)=>{const qq=P.at(s==null?sm:s);return[qq[0]+qq[3]*o,qq[1]-qq[2]*o]};   // point o metres outward of the wall centre line, at arc length s
  for(const sd of[-1,1]){const p=at(th/2+.55,sm+sd*bl*.35);A(3,p[0],y-.5,p[1],.12,.12,1.2,col,ry)}     // corbel: a beam running out from the wall face under the deck
  for(let b=0;b<4;b++){const p=at(th/2+.34+b*.28);A(3,p[0],y-.1,p[1],bl-.06,.09,.26,b&1?col:col2,ry)}   // deck planks
  const fo=th/2+1.18,nb=round(bl/.5),slot=flr(R()*nb);
  for(let b=0;b<nb;b++){const s=s0+(b+.5)*bl/nb,p=at(fo,s);if(b===slot){A(5,p[0],y+.75,p[1],.1,.5,.1,PAL.dark,ry,0,0,1);continue}A(3,p[0],y+.85,p[1],bl/nb-.04,1.5,.08,b&1?col:col2,ry)}
  const rl=at(fo);A(3,rl[0],y+1.62,rl[1],bl,.1,.12,col,ry);
  for(const e of[0,1]){const sE=s0+e*bl,pf=at(fo-.05,sE);A(3,pf[0],y+.9,pf[1],.14,1.9,.14,col,ry);if(e===0||k===n-1){const pb=at(th/2+.1,sE);A(3,pb[0],y+1.2,pb[1],.14,2.4,.14,col,ry)}}
  for(let b=0;b<3;b++){const pq=at(th/2+.3+b*.52);A(4,pq[0],y+2.55-b*.07,pq[1],bl+.2,.07,.62,PAL.slate[(k+b)%3],ry,-.12)}}   // lean-to roof (local +z is inward, so rx negative falls outward)
 return out}
// Stair turret on the inner side of a tower: round, radius 1.35 m, 0.5 m courses, a doorway at the foot facing the tower, loops, cone roof one storey above the tower roof.
function turretPieces(plan,env,t,i,ord0){const out=[],M=pieceMaker(out,'TU0',ord0),A=M.A,R=K.mk(K.h32('turret'+i,plan.seed)),h=env.h;
 let cx=t.x,cz=t.z;const nx=sin(t.a),nz=cos(t.a);if(t.k==='round'){cx+=nx*t.r*.3;cz+=nz*t.r*.3}else if(t.k==='square'){cx+=nx*t.w*.15;cz+=nz*t.w*.15}
 const rt=1.35,R0=t.k==='square'?t.w/2:t.r,d=R0+rt-.45,px=cx-nx*d,pz=cz-nz*d,base=qy(h(px,pz)-.3,.5),nC=ceil((t.h+2.2)/.5),top=base+nC*.5,door=t.a;
 for(let a=0;a<8;a++)A(0,px+sin(a*PI/4)*rt,base-.15,pz+cos(a*PI/4)*rt,1.2,.4,.7,PAL.flag,a*PI/4);
 for(let c=0;c<nC;c++){M.next('TU'+(1+flr(c/8)));const half=(c&1)?.5:0,col=PAL.ash[(c+i)%4];
  for(let j=0;j<8;j++){const an=(j+half)/8*TAU;if(c<5&&abs((((an-door)%TAU)+TAU+PI)%TAU-PI)<.4)continue;   // the doorway
   A(2,px+sin(an)*rt,base+(c+.5)*.5,pz+cos(an)*rt,1.02,.47,.5,shade(col,.96+R()*.08),an)}}
 M.next('TU9');const dp=[px+sin(door)*(rt+.02),pz+cos(door)*(rt+.02)];A(5,dp[0],base+1.2,dp[1],1.0,2.2,.1,PAL.tim,door,0,0,1);
 for(let c=6,k=0;c<nC-3;c+=7,k++){const an=door+PI+k*.9;A(5,px+sin(an)*(rt+.02),base+c*.5+.25,pz+cos(an)*(rt+.02),.18,.7,.1,PAL.dark,an,0,0,1)}
 const rows=6,rh=2.4,sl=hyp(rh,rt+.25),pitch=atan2(rh,rt+.25);M.next('TU.r');
 for(let j=0;j<rows;j++){const f=(j+.5)/rows,r2=(rt+.25)*(1-f)+.08,n=max(5,round(TAU*r2/.7)),y=top+f*rh;for(let k=0;k<n;k++){const an=(k+(j&1)*.5)/n*TAU;A(4,px+sin(an)*r2,y,pz+cos(an)*r2,.78,.14,sl/rows*1.3,PAL.slate[(k+j)%3],an,pitch)}}
 A(4,px,top+rh+.15,pz,.2,.5,.2,PAL.brass);
 return{out,link:{x:px,z:pz,door:dp,top,base,r:rt}}}

// ============================================================ 4. refine: post-process a site stream ============================================================
// Order is kept: the original body (ph 0..4), the new ph 2..4 pieces, the original finish pieces (ph 5, 6), the new finish pieces. nf (foundation count) is unchanged.
function refine(plan,id,out,env){const s=K.siteById(plan,id);if(!s||out.refined)return out;
 const ps=out.ps;let fi=0;while(fi<ps.length&&ps[fi].ph<5)fi++;let body=ps.slice(0,fi);const fin=ps.slice(fi);let ord=0;for(const p of ps)if(p.ord>ord)ord=p.ord;ord+=1;
 let add=[],stub=0;out.fx=out.fx||[];
 if(s.k==='run'&&(plan.hoard||plan.tp==='martial')){const keep=[];for(const p of body){if(STUB(p))stub++;else keep.push(p)}body=keep;   // martial courts get a hoarding on every class (castle.js only draws the stub on non-Crown ones)
  const core=out.fx.find(f=>f.k==='core');if(core)add=hoarding(plan,env,core.pts,plan.wallH,id,ord)}
 if(s.k==='tower'){const t=plan.towers[s.t];if(t&&t.stair){const T=turretPieces(plan,env,t,s.t,ord);add=add.concat(T.out);out.fx.push({k:'stair',tower:s.t,x:T.link.x,z:T.link.z,door:T.link.door,top:T.link.top,base:T.link.base})}}
 if(s.k==='gatehouse'||s.k==='gate'){const g=s.gate||plan.gates[s.g];if(g){const rig=gateRig(g,id);out.rig=rig;tagGate(fin,rig);out.fx.push({k:'gateRig',id,x:rig.x,z:rig.z,a:rig.a,pw:rig.pw})}}
 out.ps=body.concat(add.filter(p=>p.ph<5),fin,add.filter(p=>p.ph>=5));out.count=out.ps.filter(p=>!p.sc&&!p.strike).length;out.refined=1;out.stubGone=stub;return out}
const build=(plan,id,env)=>refine(plan,id,K.buildSite(plan,id,env),env);

// ============================================================ 5. LOD1 / LOD2 silhouette ============================================================
// Primitive lists, then one merged flat-shaded triangle soup per level (positions, normals, colours as typed arrays) that the core hangs on ONE mesh.
// Done sites only: a site that is still rising keeps its bricks. Proxy beyond 200 m (enter 205, leave 195), LOD2 beyond 700 m (enter 720, leave 680).
const LOD={d1:200,d2:700,hy:5,cache:new WeakMap()};
function mkMesh(){const pos=[],nor=[],col=[];
 const tri=(a,b,c,k)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=hyp(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const r=(k>>16&255)/255,g=(k>>8&255)/255,bb=(k&255)/255;for(const p of[a,b,c]){pos.push(p[0],p[1],p[2]);nor.push(nx,ny,nz);col.push(r,g,bb)}};
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k)},rotY=(x,z,ry)=>[x*cos(ry)+z*sin(ry),-x*sin(ry)+z*cos(ry)];
 return{tri,quad,
  box(cx,cy,cz,sx,sy,sz,ry,k){const h=[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>rotY(q[0]*sx/2,q[1]*sz/2,ry)),y0=cy-sy/2,y1=cy+sy/2,P=(i,y)=>[cx+h[i][0],y,cz+h[i][1]];
   quad(P(0,y1),P(3,y1),P(2,y1),P(1,y1),k);for(let i=0;i<4;i++){const j=(i+1)%4;quad(P(i,y0),P(i,y1),P(j,y1),P(j,y0),k)}},
  cyl(cx,y0,cz,r,hh,n,k){for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,A=[cx+sin(a)*r,y0,cz+cos(a)*r],B=[cx+sin(b)*r,y0,cz+cos(b)*r];quad(A,[A[0],y0+hh,A[2]],[B[0],y0+hh,B[2]],B,k);tri([cx,y0+hh,cz],[A[0],y0+hh,A[2]],[B[0],y0+hh,B[2]],k)}},
  cone(cx,y0,cz,r,hh,n,k,rot=0){for(let i=0;i<n;i++){const a=rot+i/n*TAU,b=rot+(i+1)/n*TAU;tri([cx+sin(a)*r,y0,cz+cos(a)*r],[cx,y0+hh,cz],[cx+sin(b)*r,y0,cz+cos(b)*r],k)}},
  gable(cx,y0,cz,w,d,hh,ry,k){const P=(lx,y,lz)=>{const q=rotY(lx,lz,ry);return[cx+q[0],y,cz+q[1]]},a=P(-w/2,y0,-d/2),b=P(w/2,y0,-d/2),c=P(w/2,y0,d/2),dd=P(-w/2,y0,d/2),r0=P(-w/2,y0+hh,0),r1=P(w/2,y0+hh,0);
   quad(a,r0,r1,b,k);quad(dd,c,r1,r0,k);tri(a,dd,r0,k);tri(b,r1,c,k)},
  tris:()=>pos.length/9,out:()=>({positions:new Float32Array(pos),normals:new Float32Array(nor),colors:new Float32Array(col),tris:pos.length/9})}}
// primitives of one site: lvl 1 silhouette (about 50 to 700 triangles a site), lvl 2 coarser (16 m wall steps, 6-sided towers, no turrets or merlon strip)
function lodSite(plan,id,env,lvl,M){const s=K.siteById(plan,id);if(!s)return 0;const h=env.h,t0=M.tris(),sl=i=>PAL.slate[i%3];
 if(s.k==='run'){const q=plan.runs[s.r],P=K.path(plan.poly,true),H=plan.wallH,th=plan.thick,step=lvl>1?16:8;
  for(let ss=q[0];ss<q[1]-.1;ss+=step){const e=min(ss+step,q[1]),A=P.at(ss),B=P.at(e),mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,l=hyp(B[0]-A[0],B[1]-A[1]),y=min(h(A[0],A[1]),h(B[0],B[1]))-.3,ry=atan2(-(B[1]-A[1]),B[0]-A[0]);
   M.box(mx,y+H/2,mz,l+.2,H,th,ry,PAL.ash[0]);if(lvl===1)M.box(mx,y+H+.35,mz,l+.2,.7,th*.5,ry,PAL.ash[1])}}
 else if(s.k==='tower'){const t=plan.towers[s.t],y=h(t.x,t.z)-.3,n=lvl>1?6:10;
  if(t.k==='square'){M.box(t.x,y+t.h/2,t.z,t.w,t.h,t.w,t.a,PAL.ash[1]);if(t.roof!=='flat')M.cone(t.x,y+t.h,t.z,t.w*.75,t.w*.6,4,sl(s.t),t.a+PI/4);else M.box(t.x,y+t.h+.4,t.z,t.w+.6,.8,t.w+.6,t.a,PAL.ash[2])}
  else{M.cyl(t.x,y,t.z,t.r,t.h,n,PAL.ash[1]);if(t.roof==='flat')M.cyl(t.x,y+t.h,t.z,t.r+.35,.8,n,PAL.ash[2]);else M.cone(t.x,y+t.h,t.z,t.r+.4,t.r*(t.roof==='dome'?.9:1.8),n,sl(s.t))}
  if(t.stair&&lvl===1){const R0=t.k==='square'?t.w/2:t.r,px=t.x-sin(t.a)*(R0+.9),pz=t.z-cos(t.a)*(R0+.9);M.cyl(px,y,pz,1.35,t.h+2.2,6,PAL.ash[0]);M.cone(px,y+t.h+2.2,pz,1.6,2.4,6,PAL.slate[1])}}
 else if(s.k==='gatehouse'||s.k==='gate'){const g=s.gate||plan.gates[s.g],r=gateRig(g,id),y=h(g.x,g.z)-.3,bw=r.pw/2+(r.small?1.6:2.2);M.box(g.x,y+r.GH/2,g.z,bw*2,r.GH,r.dep,g.a,PAL.ash[0]);
  if(!r.small)for(const sd of[-1,1]){const w=W([g.x,g.z],sd*(bw+1.6),r.dep/2-1.4,g.a);M.cyl(w[0],y,w[1],3.2,14.5,8,PAL.ash[1]);M.cone(w[0],y+14.5,w[1],3.6,4.5,8,PAL.slate[0])}}
 else if(s.k==='box'||s.k==='cis'){const b=s.b,y=h(b.x,b.z)-.3;M.box(b.x,y+b.H/2,b.z,b.w,b.H,b.d,b.a,PAL.ash[2]);if(s.k==='box'&&(b.rf==='h'||b.rf==='g'||!b.rf))M.gable(b.x,y+b.H,b.z,b.w+.8,b.d+.8,max(1.5,min(b.w,b.d)*.32),b.a,sl(s.id.length))}
 else if(lvl===1&&(s.k==='arc'||s.k==='dome'||s.k==='terr'||s.k==='frame'||s.k==='mast'||s.k==='rails')){const b=s.b;if(!b)return 0;const y=h(b.x,b.z)-.3;if(s.k==='mast')M.box(b.x,y+9,b.z,.4,18,.4,0,PAL.tim);else if(s.k==='dome')M.cone(b.x,y,b.z,b.w/2,b.H*.6,10,PAL.ash[2]);else M.box(b.x,y+b.H/2,b.z,b.w,b.H,b.d,b.a,PAL.ash[2])}
 else if(s.k==='stable'&&lvl===1&&plan.stable){const st=plan.stable,y=h(st.x,st.z)-.3;M.box(st.x,y+2.2,st.z,22,4.4,7,st.a,PAL.ash[3]);M.gable(st.x,y+4.4,st.z,23,8,2.8,st.a,PAL.slate[2])}
 return M.tris()-t0}
// merged mesh of the done sites. Cached per (plan, done set, level); at most 6 entries kept.
function lodMesh(plan,doneIds,env,lvl){lvl=lvl>=2?2:1;const key=lvl+'|'+doneIds.slice().sort().join(',');let c=LOD.cache.get(plan);if(!c){c={};LOD.cache.set(plan,c)}if(c[key])return c[key];
 const M=mkMesh();for(const id of doneIds){const s=K.siteById(plan,id);if(!s)continue;if(lvl===2&&!(s.k==='run'||s.k==='tower'||s.k==='gatehouse'||s.id==='hall'||/^pal\./.test(s.id)))continue;lodSite(plan,id,env,lvl,M)}
 const o=M.out(),ks=Object.keys(c);if(ks.length>=6)delete c[ks[0]];c[key]=o;return o}
// level with hysteresis; the caller keeps prev. dist = metres from the camera to the nearest castle wall.
function lodState(dist,prev){const L=LOD;let l=prev||0;
 if(l===0&&dist>L.d1+L.hy)l=1;else if(l>=1&&dist<L.d1-L.hy)l=0;
 if(l>=1){if(l===1&&dist>L.d2+L.hy*4)l=2;else if(l===2&&dist<L.d2-L.hy*4)l=1}
 return l}
// Does a piece show at this level? Beyond 200 m the detail (trim, roof tiles, merlons, loops, scaffold, strike) hides. Wall bodies hide only where the proxy stands in for a DONE site;
// a site still rising keeps its walls (but no detail) until LOD2. Foundations always stay.
const pieceVisible=(p,lod,siteDone)=>lod===0||p.ph===0||(!siteDone&&lod===1&&p.ph===2&&!p.sc);

// ============================================================ 6. staffing ============================================================
// Posts from the plan and the finished sites. Pure: it says who should stand where; the spawner makes them and the routines tables run them.
// Figures: private pack on: the gate's female guard is the pack's guard model (Hoplite Chan; the Captain's agent is reused when she exists), others use the pack hero
// models; shareable: every staffer is an original procedural figure (fig:'orig').
const NAMES={f:['Idris','Veda','Maro','Hesper','Linnet','Oda','Sabe','Tamsin'],m:['Corin','Hale','Dunmore','Pell','Orrin','Bram','Tove','Rusk']};
const nameOf=(sex,r)=>NAMES[sex][flr(r()*NAMES[sex].length)]+' of the Gate';
function staffWanted(plan,CS,opt){opt=opt||{};const priv=!!opt.priv,done=id=>!!(CS&&CS.sites&&CS.sites[id]===2),R=K.mk(K.h32('staff',plan.seed)),out=[];
 for(const r of gates(plan)){if(!done(r.id))continue;const n=r.k==='main'?2:(r.k==='postern'||r.k==='sally')?0:1;
  for(let k=0;k<n;k++){const sd=k?1:-1,p=W([r.x,r.z],sd*(r.pw/2+.9),r.dep/2+1.2,r.a),shift=(K.h32(r.id+k,plan.seed)&1)?'B':'A',sex=(r.k==='main'&&k===0)?'f':((K.h32(r.id+'s'+k,plan.seed)%3)?'m':'f');
   const key='guard:'+r.id+':'+k,sp={key,role:'guard',site:r.id,x:p[0],z:p[1],face:r.a,shift,sex,loc:'G',cls:'warden'};
   if(r.k==='main'&&k===0){sp.female=1;sp.fig=priv?'pk:char.guard.female':'orig';if(priv){sp.reuse='captain';sp.named='Hoplite Chan'}}else sp.fig=priv?(sex==='f'?'pk:char.hero.female':'pk:char.hero.male'):'orig';
   sp.name=sp.named||nameOf(sex,R);out.push(sp)}}
 const hall=plan.bl.find(b=>b.id==='hall'),kit=plan.bl.find(b=>b.id==='kit'),st=plan.stable,sx=(a,b)=>(K.h32(a,plan.seed)%b)?'m':'f';
 if(hall&&done('hall'))out.push({key:'steward:0',role:'steward',site:'hall',x:hall.x,z:hall.z,face:hall.a||0,shift:'A',sex:sx('stew',2),loc:'C',cls:'common',fig:'orig',name:'the Castle Steward'});
 if(kit&&done('kit'))for(let k=0;k<(plan.tp==='martial'?2:1);k++)out.push({key:'cook:'+k,role:'cook',site:'kit',x:kit.x,z:kit.z,face:kit.a||0,shift:'A',sex:sx('cook'+k,2),loc:'Y',cls:'common',fig:'orig',name:null});
 if(st&&done('stable'))for(let k=0;k<min(3,ceil((st.n||6)/5));k++)out.push({key:'groom:'+k,role:'groom',site:'stable',x:st.x,z:st.z,face:st.a||0,shift:'A',sex:sx('groom'+k,3),loc:'S',cls:'common',fig:'orig',name:null});
 return out}
// missing posts, at most `per`; allowed(role) is false when the Crown payroll has no room (from the castle.posts event)
function staffMissing(wanted,have,allowed,per){const o=[];for(const w of wanted){if(have.has(w.key)||(allowed&&!allowed(w.role)))continue;o.push(w);if(o.length>=(per||2))break}return o}
// routines tables (row syntax of routines.js). Locations: H home, T temple, N tavern, plus G gate post, C hall, Y kitchens, S stable yard. Template B of the guard is the night shift.
const EVE='18 r T Prayer;19 m H Supper;20 s N Social;21 p H Walk home;22 e H Rest;23 z H';
const TABLE={
 cguard:{A:'0-5 z H;6 w H Wake, armour;7 p G Walk to the gate;8-11 k G Stand the gate;12 m N Mess;13-16 k G Stand the gate;17 p H Walk home;'+EVE,
         B:'0-5 k G Night watch;6 p H Walk home;7-13 z H;14 w H Wake;15 m N Meal;16 s N Social;17 p G Walk to the gate;18-23 k G Night watch'},
 cstew:{A:'0-5 z H;6 w H Wake, breakfast;7 p C Walk to the hall;8-11 k C Household accounts;12 m N Lunch;13-16 k C Audience and ledgers;17 p H Walk home;'+EVE},
 ccook:{A:'0-3 z H;4 w H Wake;5 p Y Walk to the kitchens;6-10 k Y Bake and boil;11 k Y Lay the tables;12 m Y Serve and eat;13-17 k Y Prepare supper;18 p H Walk home;19 m H Supper;20 s N Social;21 e H Rest;22-23 z H'},
 cgroom:{A:'0-4 z H;5 w H Wake;6 p S Walk to the stable yard;7-9 k S Muck out and feed;10-11 k S Exercise the horses;12 m S Lunch;13-16 k S Groom and tack;17 k S Evening feed;18 r T Prayer;19 m H Supper;20 s N Social;21 p H Walk home;22 e H Rest;23 z H'}};
const CLASS_OF={guard:'cguard',steward:'cstew',cook:'ccook',groom:'cgroom'};
// add the four classes to routines.js: RT.SCHED[c]={A,B?,D}. D (rest day or festival) is the table every class shares. Safe to call twice.
function register(RT){if(!RT||!RT.SCHED||RT.SCHED.cguard)return RT;for(const c in TABLE){RT.TABLES[c]=Object.assign({},TABLE[c],{D:RT.TABLES.mc.D});RT.SCHED[c]={};for(const t in RT.TABLES[c])RT.SCHED[c][t]=RT.parse(RT.TABLES[c][t])}
 if(RT.TPLW)for(const c in TABLE)RT.TPLW[c]=c==='cguard'?[.6,.4,0]:[1,0,0];return RT}
// where a slot sends a staffer (the post spot). Returns null for H, T, N so routines.js handles those as for everyone.
const where=(post,slot)=>{const l=slot&&slot.loc;return post&&(l==='G'||l==='C'||l==='Y'||l==='S')?{x:post.x,z:post.z,face:post.face,stand:l==='G'}:null};
const sayStaff=(a,slot)=>{const r=a.cstaff;if(!r)return'';const lab=slot&&slot.label;return(r==='guard'?'gate guard':r==='steward'?'castle steward':r==='cook'?'castle cook':'castle groom')+(lab?': '+lab.toLowerCase():'')};

// ============================================================ 7. data for the bake and nav threads ============================================================
// Everything here is data; the core only wires it. See castle2.ADOPT.md "Patch spec for the core thread".
const grade=(pts,h)=>{let g=0,L=0;for(let i=1;i<pts.length;i++){const d=hyp(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(d<.1)continue;L+=d;g=max(g,abs(h(pts[i][0],pts[i][1])-h(pts[i-1][0],pts[i-1][1]))/d)}return{max:g,L}};
function navSpec(plan,env){const h=env.h,rigs=gates(plan),links=[],wall={pts:plan.poly,closed:true,th:plan.thick,h:plan.wallH,openings:[]};
 for(const r of rigs){const c=[r.x,r.z],o=W(c,0,r.dep/2+2.6,r.a),i=W(c,0,-r.dep/2-2.6,r.a),ward=/^gate\.in/.test(r.id);
  links.push({id:r.id,kind:ward?'wardgate':'gate',gate:r.k,a:[r1(o[0]),r1(o[1])],b:[r1(i[0]),r1(i[1])],w:r.pw,ride:(r.k==='main'||r.k==='path'||r.k==='seers')?1:0,open:'castle2.gate.'+r.id,site:r.id});
  if(!ward)wall.openings.push({id:r.id,x:r.x,z:r.z,w:r.pw+.6,d:r.dep+.4,a:r.a})}
 const wards=plan.inner.map((p,i)=>({id:'ward'+i,pts:p,closed:true,h:7,th:plan.thick})),
  towers=plan.towers.map((t,i)=>({id:'twr.'+i,x:t.x,z:t.z,r:t.k==='square'?t.w*.71:(t.r||4),stair:t.stair?1:0}));
 // horse and carriage road: out of the main gate to the first ramp point (or 40 m straight out), in to the palace court. Stable road: yard to its gate, in to the court.
 const mg=plan.gates[0],r0=rigs[0],o0=W([mg.x,mg.z],0,r0.dep/2+2.6,mg.a),i0=W([mg.x,mg.z],0,-r0.dep/2-2.6,mg.a),ramp=(env.ramp||[]).map(p=>[p[0],p[1]]),tail=ramp.length?ramp:[W([mg.x,mg.z],0,r0.dep/2+40,mg.a)];
 const road=(id,pts,w,mg2)=>{const P=pts.map(p=>[r1(p[0]),r1(p[1])]),g=grade(P,h);return{id,pts:P,w,layer:'horse',maxGrade:mg2,grade:round(g.max*1000)/1000,len:round(g.L),bake:g.max>mg2?'cut':'ok'}};
 const roads=[road('carriage',[...tail.slice().reverse(),o0,i0,plan.pc],3.2,.12)];
 if(plan.stable){const st=plan.stable,sg=rigs.find(r=>r.k===st.gate)||rigs[0];roads.push(road('stable',[[st.x,st.z],W([sg.x,sg.z],0,sg.dep/2+2.6,sg.a),W([sg.x,sg.z],0,-sg.dep/2-2.6,sg.a),plan.pc],2.6,.14))}
 const stairs=plan.towers.map((t,i)=>{if(!t.stair)return null;const R0=t.k==='square'?t.w/2:t.r;return{id:'stair.'+i,tower:i,x:r1(t.x-sin(t.a)*(R0+.9)),z:r1(t.z-cos(t.a)*(R0+.9)),top:r1(h(t.x,t.z)+plan.wallH)}}).filter(Boolean);
 return{v:VERSION,wall,wards,towers,links,roads,stairs,seers:plan.seers||null,pc:plan.pc}}
// Cell block and postern tunnel stair. The cell block is the 'cellar' optional part (a sunk box, floor about 3.5 m under the yard); the postern is the small gate on the quiet side.
// A straight run of stone treads from the cell floor level up to the postern threshold: riser 0.2 m, tread at least 0.3 m (flagged steep if the run is short).
function tunnel(plan,env){const cell=plan.bl.find(b=>b.id==='cellar')||plan.bl.find(b=>b.id==='bar'),pg=plan.gates.find(g=>g.k==='postern');if(!cell||!pg)return null;const h=env.h;
 const fl=h(cell.x,cell.z)-3.5,top=h(pg.x,pg.z),rise=max(.4,top-fl),d=hyp(pg.x-cell.x,pg.z-cell.z),ang=atan2(pg.x-cell.x,pg.z-cell.z),n=ceil(rise/.2),rs=rise/n,run=max(d-3,n*.3),td=run/n,steps=[];
 for(let i=0;i<n;i++){const f=(i+.5)/n;steps.push({x:round((cell.x+sin(ang)*(1.5+run*f))*100)/100,z:round((cell.z+cos(ang)*(1.5+run*f))*100)/100,y:round((fl+(i+1)*rs)*1000)/1000,w:1.3,d:round(td*100)/100,ry:round(ang*1000)/1000})}
 return{cell:[cell.x,cell.z],postern:[pg.x,pg.z],floor:round(fl*100)/100,top:round(top*100)/100,n,riser:round(rs*1000)/1000,tread:round(td*100)/100,steep:rs/td>.7?1:0,short:d-3<n*.3?1:0,steps,
  link:{id:'tunnel',a:[cell.x,cell.z,r1(fl)],b:[pg.x,pg.z,r1(top)],w:1.3,kind:'stair',nobake:1}}}
// pieces for the tunnel: treads (ph 2) and a pair of jamb posts every 8 steps so the tunnel reads from the postern door. Added to the cellar stream by the blueprint hook.
function tunnelPieces(plan,env,ord0){const T=tunnel(plan,env);if(!T)return[];const out=[],M=pieceMaker(out,'T.x',ord0),A=M.A;M.next('T.x');
 for(const s of T.steps)A(2,s.x,s.y-.1,s.z,s.w,.2,s.d+.02,PAL.flag,s.ry);
 for(let i=0;i<T.steps.length;i+=8){const s=T.steps[i];for(const sd of[-1,1])A(2,s.x+cos(s.ry)*sd*.85,s.y+1.0,s.z-sin(s.ry)*sd*.85,.35,2.0,.9,PAL.ash[3],s.ry)}
 return out}
// the site whose stream carries the tunnel pieces: the cell block, or (castle.js never rolls it, see ADOPT) the barracks
const tunnelSite=plan=>plan.bl.some(b=>b.id==='cellar')?'cellar':'bar';
// rooms for the interiors module: one row per habitable building with its kind, floor box and door (read from the generated finish pieces).
const ROOM_KIND={hall:'hall',kit:'kitchen',bar:'barracks',qrt:'quarters',chp:'chapel',pet:'hall','pal.n':'hall','pal.s':'hall','pal.w':'hall','pal.e':'hall','pal.t':'hall',cellar:'cells',granary:'store'};
function interiorsTable(plan,env){const rows=[];for(const s of K.sitesOf(plan)){if(!s.b||!ROOM_KIND[s.id])continue;const b=s.b,o=K.buildSite(plan,s.id,env);let door=null;for(const p of o.ps)if(p.ph===5&&abs(p.sx-1.3)<.01&&abs(p.sy-2.4)<.01){door={x:r1(p.x),z:r1(p.z),ry:p.ry};break}
  rows.push({id:s.id,kind:ROOM_KIND[s.id],x:b.x,z:b.z,w:b.w,d:b.d,a:b.a,fl:b.fl||1,H:b.H,y:o.base,door,sunk:s.k==='cell'?1:0})}return rows}

// ============================================================ 8. state, install ============================================================
const S={bell:null,anim:null,last:null,names:{},stat:{rings:0,spawn:0}};
const saveState=()=>({v:VERSION,bellLast:S.bell?S.bell.last:-1});
const loadState=v=>{if(S.bell&&v)S.bell.last=v.bellLast==null?-1:v.bellLast};
function install(OORT,ctx){ctx=ctx||{};const cs=()=>K.state,envOf=()=>Object.assign({seed:ctx.seed?ctx.seed():20261126,h:ctx.hAt},ctx.env||{});
 const priv=()=>ctx.isPrivate?!!ctx.isPrivate():(typeof PK!=='undefined'&&!!PK.ok),built=id=>{const c=cs();return !!(c&&c.sites&&c.sites[id]>=2)},hourNow=()=>ctx.hour?ctx.hour():(OORT.clock&&OORT.clock.hour!=null?OORT.clock.hour:12);
 S.bell=mkBell();
 // the lot blueprint: claim castle lots, build, refine, fill L as castle.js does. Install this BEFORE CASTLE.install so OORT.first reaches it first.
 OORT.handle('lot.blueprint','castle2',(L,kind)=>{const c=cs();if(kind!=='castle'||!c||!c.plan)return;const plan=c.plan,env=envOf(),b=build(plan,L.castle,env),s=K.siteById(plan,L.castle),pc=plan.pc,dx=pc[0]-s.x,dz=pc[1]-s.z,dl=hyp(dx,dz)||1;
  if(L.castle===tunnelSite(plan)){let mo=0;for(const p of b.ps)mo=max(mo,p.ord||0);const ex=tunnelPieces(plan,env,mo+1);if(ex.length){let i=0;while(i<b.ps.length&&b.ps[i].ph<5)i++;b.ps=b.ps.slice(0,i).concat(ex,b.ps.slice(i));b.count+=ex.length}}
  Object.assign(L,{kind:'castle',x:s.x,z:s.z,rot:0,y:b.base,lo:b.base-.5,shape:[1,1],ps:b.ps,nf:b.nf,n:0,placed:0,rad:6,nsc:b.nsc,crew:s.k==='tower'||s.k==='gatehouse'?6:4,hgt:b.hgt,name:b.name,fx:b.fx,ghost:K.ghostOf(plan,s,env),builders:[],
   sx:s.x+dx/dl*7,sz:s.z+dz/dl*7});L.b={x0:L.sx-2,x1:L.sx+2,z0:L.sz-2,z1:L.sz+2,off:true};if(ctx.blk)ctx.blk.push(L.b);if(ctx.mark)ctx.mark(L.sx,L.sz,2.6,2);
  const A=anim();if(A)A.reg(L.ps);return true});
 const anim=()=>S.anim||(cs()&&cs().plan?(S.anim=mkAnim(cs().plan)):null);
 // gates and bell, every frame (dt in real seconds)
 OORT.on('frame','castle2',dt=>{const A=anim();if(!A)return;
  const moved=A.step(dt,{hour:hourNow(),player:ctx.player?ctx.player():null,alarm:ctx.alarm?ctx.alarm():0,built,occupied:ctx.occupied},(p,po)=>{if(ctx.setPiece)ctx.setPiece(p,po);else{p.x=po.x;p.y=po.y;p.z=po.z;p.ry=po.ry;if(ctx.dirty)ctx.dirty(p)}});
  if(moved.length&&OORT.emit)for(const id of moved)OORT.emit('castle.gate',{id,open:A.open(id)});
  if(built('gate.seers')){const r=S.bell.step(dt);if(r.stroke){S.stat.rings++;const bp=bellPos(cs().plan,envOf());if(OORT.emit)OORT.emit('castle.bell',{n:r.stroke.n,i:r.stroke.i,kind:r.stroke.kind,x:bp&&bp.x,y:bp&&bp.y,z:bp&&bp.z});if(ctx.ding&&bp)ctx.ding(bp.x,bp.y,bp.z,r.stroke)}}},{order:90});
 OORT.on('hour','castle2.bell',()=>{if(built('gate.seers'))S.bell.hourRing(hourNow())});
 OORT.sub('omen.named',()=>{if(built('gate.seers'))S.bell.omenRing()});
 OORT.sub('castle.posts',r=>{S.last=r});
 // staffing at dawn: reuse the Captain for the gate's female post in the private build, otherwise spawn; at most 2 a dawn, only while the roster has room
 OORT.on('dawn','castle2.staff',()=>{const c=cs();if(!c||!c.plan||!ctx.spawn)return;const wanted=staffWanted(c.plan,c,{priv:priv()}),ag=ctx.agents?ctx.agents():[],have=new Set(ag.filter(a=>a.cstaff).map(a=>a.cstaffKey));
  for(const w of wanted)if(w.reuse==='captain'){const cap=ag.find(a=>a.captain&&!a.cstaff);if(cap){cap.cstaff='guard';cap.cstaffKey=w.key;cap.cpost=w;cap.rtc=CLASS_OF.guard;have.add(w.key)}}
  for(const w of staffMissing(wanted,have,r=>!S.last||S.last.posts.length===0||S.last.posts.includes(r==='steward'?'servant':r),2)){if(w.reuse==='captain'&&priv()&&!(ag.some(a=>a.captain)))continue;const a=ctx.spawn(w);if(a){a.cstaff=w.role;a.cstaffKey=w.key;a.cpost=w;a.rtc=CLASS_OF[w.role];S.stat.spawn++;if(ctx.log)ctx.log(`Day ${ctx.day?ctx.day():'?'}: ${w.name||w.role} takes up the ${w.role} post at the castle.`)}}},{order:85});
 return CASTLE2}
const CASTLE2={VERSION,gates,gateRig,tagGate,pose,leafTip,mkAnim,mkBell,bellPos,bellPose,hoarding,turretPieces,refine,build,lodMesh,lodSite,lodState,pieceVisible,mkMesh,LOD,staffWanted,staffMissing,TABLE,CLASS_OF,register,where,sayStaff,navSpec,tunnel,tunnelPieces,tunnelSite,interiorsTable,grade,saveState,loadState,install,state:S,STUB};
return CASTLE2})();
if(typeof module!=='undefined')module.exports=CASTLE2;
