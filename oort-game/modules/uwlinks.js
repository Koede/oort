// uwlinks.js - The Hanging Streets, batch 3: links and galleries between balconies (design: "The Hanging Streets: Oort's vertical city",
// sections "How it grows" 2, 3, 5, 6 and "Choices for Forest": public once linked, household gate option, two levels with the second only
// after the first is dense). For every pair of finished balconies on one level within 6 m the town scores the link: trips that would use
// it (footpath wear under and beside the span, plus walkers seen crossing between the two houses) minus the cost of the span. A pair above
// its seeded threshold becomes a building site: a plank bridge across the lane, or a gallery run along one frontage. Two builders carry
// beams from the sawpit, climb a scaffold and set them, frame first, then planks, then rails (support rule). A chain of three or more
// balconies joined by gallery runs reads as one gallery. A link that is reachable but unwalked for a long season is roped off and weathers,
// then is repaired when its score comes back. No day numbers, no Math.random: every choice is a state score against a seeded threshold.
// Also: crowd spacing for people on decks, stairs and ladders (keep a gap, step aside for oncoming people, one at a time on a ladder).
// Pure module: no THREE, no game globals. `const UWL` in the game closure, module.exports under node. Every number is a tuning guess (CFG).
const UWL=(function(){
'use strict';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const CFG={
 maxGap:6, minGap:.1,          // metres between the two deck edges (design: "every pair of balconies within 6 m")
 maxDy:.9, maxSlope:.2,        // a plank may climb at most .9 m between two houses, and no steeper than 1 in 5
 galDy:.45,                    // a gallery run joins decks within .45 m of each other, so a chain reads as one walk
 frontTol:.7,                  // two balconies are on one frontage when their facade lines are this close and parallel
 head:2.4,                     // head room over the Floor under the whole span
 hwPlank:.5, hwGal:.6,         // half width of the walking surface
 // score = crowdK*crowd + tripK*trips + netK*(joins a network) + tierK*wealth - spanK*len/maxGap - dyK*|dy|, against base + spread*h01(seed, pair)
 crowdK:.5, tripK:.45, netK:.12, tierK:.1, spanK:.22, dyK:.2, galK:.06,
 quotaPerDeck:.5,             // catch-up floor: a level keeps at least this many links per finished deck (rounded down) even where nobody has worn a path under the decks yet (state, not a day)
 crowdScale:55, tripScale:6,
 base:.28, spread:.42,
 tripR:2.8, tripWin:.02,       // a walker seen within 2.8 m under one balcony and then the other within .02 game days (24 s) counts one trip
 tripDecay:.5,                 // trips halve every dawn, so the score follows the town as it is now
 maxSites:1, crew:2,           // one link site at a time, two builders on it: a big network slows house building (the visible trade-off)
 beam0:4, beamPerM:1.4,        // beams a span needs
 dr0:30, drPerM:12,            // dr paid when the site opens (econ pay(), like the balconies)
 setT:2.2,                     // seconds of work to set one load of beams once up on the scaffold
 maxLevel:5, tierLinks:3, tierBld:4, tierR:40, // levels 1..maxLevel; level L>=2 only where level L-1 is dense: 3 links on L-1 and more than 4 finished lots within 40 m
                               // (batch 7: the design's 60 buildings counted every house; a lot here is a whole hall or tower, so 60 never happened)
 gateP:[.05,.15,.4],           // chance a household puts a gate on its own balcony, by wealth tier 0..2 (seeded per house)
 idleDays:24, repairFrac:.3,   // reachable but unwalked this long: roped off; repair needs this share of the beams
 weatherDays:40,
 // crowd spacing on decks and stairs
 look:1.25, body:.5, gapDeck:.8, gapStair:1.0, ladderGap:1.7, waitMax:2.5, sideStep:.32
};
const STATES=['site','done','closed','repair'];
function hash(s){s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const h01=s=>hash(s)/4294967296;
const pairId=(a,b)=>String(a)<String(b)?String(a)+'~'+String(b):String(b)+'~'+String(a);
// ---------- balcony geometry (batch 1 record: x,z socket on the wall at the deck middle; tx,tz tangent; nx,nz out; w,d; y deck top) ----------
const P=(r,u,v)=>[r.x+r.tx*u+r.nx*v,r.z+r.tz*u+r.nz*v];
const dot=(ax,az,bx,bz)=>ax*bx+az*bz;
// classify a pair of finished balconies: a plank bridge (decks face each other across a lane, or meet at a corner), a gallery run (side by side
// on one frontage), or nothing. Returns the geometry: walk points (centre line to centre line, for the path grid), the two edge points the
// art spans between, openings to cut in each balcony's rail, length, height step.
function classify(A,B){if(!A||!B||A.level!==B.level)return null;
 const dn=dot(A.nx,A.nz,B.nx,B.nz),dx=B.x-A.x,dz=B.z-A.z;
 // gallery: parallel facades on (nearly) one line, side by side
 if(dn>.8){const off=dot(dx,dz,A.nx,A.nz),along=dot(dx,dz,A.tx,A.tz);if(Math.abs(off)>CFG.frontTol)return null;
  const s=along>0?1:-1,gap=Math.abs(along)-A.w/2-B.w/2;if(gap<CFG.minGap||gap>CFG.maxGap)return null;
  const sb=dot(-dx,-dz,B.tx,B.tz)>0?1:-1,vA=A.d/2,vB=B.d/2;
  const ia=P(A,s*A.w/2,vA),ib=P(B,sb*B.w/2,vB),ea=P(A,s*(A.w/2-.03),vA),eb=P(B,sb*(B.w/2-.03),vB);
  const dy=B.y-A.y;if(Math.abs(dy)>CFG.galDy)return null;
  const len=Math.hypot(eb[0]-ea[0],eb[1]-ea[1]);
  return{kind:'gallery',len,dy,hw:CFG.hwGal,ea:[ea[0],A.y,ea[1]],eb:[eb[0],B.y,eb[1]],
   walk:[[ia[0],ia[1],A.y],[ib[0],ib[1],B.y]],
   // openings: the end rail of each deck, from .15 m off the wall to the front
   openA:{at:P(A,s*(A.w/2-.05),(A.d+.15)/2),e:[A.nx,A.nz],q:(A.d-.15)/2,t:.2},
   openB:{at:P(B,sb*(B.w/2-.05),(B.d+.15)/2),e:[B.nx,B.nz],q:(B.d-.15)/2,t:.2},
   side:[A.nx,A.nz]}}
 // bridge: each deck lies in front of the other
 const fa=dot(dx,dz,A.nx,A.nz),fb=dot(-dx,-dz,B.nx,B.nz);if(fa<.5||fb<.5)return null;
 const hw=CFG.hwPlank,cu=(R,ox,oz)=>clamp(dot(ox-R.x,oz-R.z,R.tx,R.tz),-R.w/2+hw+.12,R.w/2-hw-.12);
 if(A.w<2*hw+.3||B.w<2*hw+.3)return null;
 // the span points at the other deck's middle, then each end is settled on its own front edge
 const ca=P(A,0,A.d),cb=P(B,0,B.d),ua=cu(A,cb[0],cb[1]),ub=cu(B,ca[0],ca[1]);
 const ea=P(A,ua,A.d),eb=P(B,ub,B.d),len=Math.hypot(eb[0]-ea[0],eb[1]-ea[1]);if(len<CFG.minGap||len>CFG.maxGap)return null;
 const sx=(eb[0]-ea[0])/len,sz=(eb[1]-ea[1])/len;
 // the span must leave each deck through its front, not graze along it
 if(dot(sx,sz,A.nx,A.nz)<.55||dot(-sx,-sz,B.nx,B.nz)<.55)return null;
 const dy=B.y-A.y;if(Math.abs(dy)>CFG.maxDy||Math.abs(dy)/Math.max(len,.5)>CFG.maxSlope)return null;
 const ia=P(A,ua,A.d/2),ib=P(B,ub,B.d/2);
 // a little sag in the middle (design: "a bridge may bend or sag a little"), more on a long span
 const sag=Math.min(.09,.015*len),m=[(ea[0]+eb[0])/2,(A.y+B.y)/2-sag,(ea[1]+eb[1])/2];
 return{kind:'plank',len,dy,hw,sag,ea:[ea[0],A.y,ea[1]],eb:[eb[0],B.y,eb[1]],
  walk:[[ia[0],ia[1],A.y],[ea[0],ea[1],A.y],[m[0],m[2],m[1]],[eb[0],eb[1],B.y],[ib[0],ib[1],B.y]],
  openA:{at:P(A,ua,A.d-.06),e:[A.tx,A.tz],q:hw+.06,t:.2},openB:{at:P(B,ub,B.d-.06),e:[B.tx,B.tz],q:hw+.06,t:.2},side:[-sz,sx]}}
// footprint test points of a span (for clearance): along the art segment, both edges and the middle
function strip(g,step){const out=[],[ax,ay,az]=g.ea,[bx,by,bz]=g.eb,l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(l/(step||.4))),sx=(bx-ax)/(l||1),sz=(bz-az)/(l||1);
 for(let i=0;i<=n;i++){const u=i/n,x=ax+(bx-ax)*u,z=az+(bz-az)*u,y=ay+(by-ay)*u;for(const k of[-1,0,1])out.push([x-sz*g.hw*k,z+sx*g.hw*k,y])}return out}
// segments cross (2D, ignoring shared ends)
function cross2(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const d1=o(a,b,c),d2=o(a,b,d),d3=o(c,d,a),d4=o(c,d,b);return d1*d2<-1e-6&&d3*d4<-1e-6}
// ---------- score ----------
// ctx: tread(x,z) footpath wear; trips(pid) recent crossings; deg(balconyId) links already on it; tier(balcony) 0..2
function score(A,B,g,ctx){ctx=ctx||{};let s=0,n=0;const[ax,,az]=g.ea,[bx,,bz]=g.eb,l=Math.hypot(bx-ax,bz-az)||1,px=-(bz-az)/l,pz=(bx-ax)/l;
 for(let i=0;i<=4;i++){const u=i/4,x=ax+(bx-ax)*u,z=az+(bz-az)*u;for(const k of[-1.5,0,1.5]){s+=ctx.tread?(+ctx.tread(x+px*k,z+pz*k)||0):0;n++}}
 const crowd=clamp(s/n/CFG.crowdScale,0,1),pid=pairId(A.id,B.id),trips=clamp((ctx.trips?(+ctx.trips(pid)||0):0)/CFG.tripScale,0,1);
 const net=ctx.deg&&((ctx.deg(A.id)|0)+(ctx.deg(B.id)|0))>0?1:0,tier=ctx.tier?(clamp(+ctx.tier(A)||0,0,2)+clamp(+ctx.tier(B)||0,0,2))/4:.5;
 const v=CFG.crowdK*crowd+CFG.tripK*trips+CFG.netK*net+CFG.tierK*tier+(g.kind==='gallery'?CFG.galK:0)-CFG.spanK*g.len/CFG.maxGap-CFG.dyK*Math.abs(g.dy);
 return{v:+v.toFixed(4),crowd:+crowd.toFixed(3),trips:+trips.toFixed(3),net,tier}}
const threshold=(seed,pid)=>CFG.base+CFG.spread*h01(String(seed||'')+'|link|'+pid);
const beamsFor=g=>Math.round(CFG.beam0+CFG.beamPerM*g.len*(g.kind==='gallery'?1.15:1));
const costFor=g=>Math.round(CFG.dr0+CFG.drPerM*g.len);
// a household's gate on its own balcony: seeded per house, likelier in richer houses
const gateOf=(seed,house,tier)=>h01(String(seed||'')+'|gate|'+house)<CFG.gateP[clamp(tier|0,0,2)];
// ---------- the art (support rule: frame, then planks, then rails; scaffold while building) ----------
// piece: {st 0..2 (3 = rope while closed), c colour, x,y,z centre, sx,sy,sz, ry,rx,rz, g glow, sc scaffold}
const COL={timber:0x8a6a47,fresh:0x9c7852,dark:0x5a4030,iron:0x34343a,plank:0x9a7a55,rope:0xb09a6a,gate:0x6b4a30};
function mixc(c,k){const f=v=>clamp(Math.round(v*k),0,255);return(f(c>>16&255)<<16)|(f(c>>8&255)<<8)|f(c&255)}
function toward(c,t,k){const a=[c>>16&255,c>>8&255,c&255],b=[t>>16&255,t>>8&255,t&255],o=a.map((v,i)=>Math.round(v+(b[i]-v)*k));return(o[0]<<16)|(o[1]<<8)|o[2]}
// new timber is 6-10 % fresher and greys toward the town's tone as it ages; a roped-off link greys further
const tint=(c,k,age)=>mixc(toward(c,0x8a8478,.14*clamp(age,0,1.5)),1+k*(1-clamp(age,0,1)));
// a box from p to q (world), long axis local z
function beam(st,c,p,q,w,h,extra){const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],hl=Math.hypot(dx,dz),l=Math.hypot(hl,dy);
 const o={st,c,x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,z:(p[2]+q[2])/2,sx:w,sy:h,sz:l,ry:Math.atan2(dx,dz),rx:-Math.atan2(dy,hl),rz:0};if(extra)Object.assign(o,extra);return o}
const box=(st,c,x,y,z,sx,sy,sz,ry,extra)=>{const o={st,c,x,y,z,sx,sy,sz,ry:ry||0,rx:0,rz:0};if(extra)Object.assign(o,extra);return o};
// the span's centre line as a function of u 0..1 (a parabola through the sag for a plank bridge)
function along(k,u){const a=k.ea,b=k.eb,s=k.sag||0;return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-4*s*u*(1-u),a[2]+(b[2]-a[2])*u]}
// k: link record (with geometry); o: {age, groundY(x,z), gates:[gateA open?..], seed}
function pieces(k,o){o=o||{};const out=[],age=o.age||0,sh=k.shift||.08,T=c=>tint(c,sh,age),hw=k.hw,G=o.groundY||(()=>0);
 const a=k.ea,b=k.eb,l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,sx=(b[0]-a[0])/l,sz=(b[2]-a[2])/l,px=-sz,pz=sx,ry=Math.atan2(sx,sz);
 const at=(u,v,dy)=>{const c=along(k,u);return[c[0]+px*v,c[1]+(dy||0),c[2]+pz*v]};
 const gal=k.kind==='gallery',segs=Math.max(2,Math.ceil(l/1.2));
 // stage 0, frame. Plank bridge: two deep stringers following the sag, iron straps over each deck's edge beam, cross ties.
 // Gallery: a wall plate on brackets along the facade side, an outer edge beam, joists, and timber posts down to the Floor with knee braces.
 if(!gal){for(const sd of[-1,1]){for(let i=0;i<segs;i++){const p=at(i/segs,sd*(hw-.06),-.16),q=at((i+1)/segs,sd*(hw-.06),-.16);out.push(beam(0,T(COL.dark),p,q,.12,.22))}
   for(const u of[0,1]){const p=at(u,sd*(hw-.06),-.05);out.push(box(0,COL.iron,p[0]-sx*(u?-.1:.1),p[1],p[2]-sz*(u?-.1:.1),.06,.12,.42,ry))}}
  for(let i=1;i<segs;i++){const p=at(i/segs,-hw+.02,-.08),q=at(i/segs,hw-.02,-.08);out.push(beam(0,T(COL.timber),p,q,.08,.08))}
  // long spans get a pair of raking struts under the middle, footed on stone pads beside the lane
  if(l>4.2)for(const sd of[-1,1]){const m=at(.5,sd*(hw-.06),-.27),f=at(.5,sd*(hw+.9),-.27),g=G(f[0],f[2]),ft=[f[0],g,f[2]];if(m[1]-g<5){out.push(beam(0,T(COL.dark),ft,m,.14,.14));out.push(box(0,0xb8ae98,ft[0],g+.06,ft[2],.34,.14,.34,ry))}}}
 else{const fo=k.flip?-1:1;// fo: the outward side (away from the facade) in the span's own frame
  for(const v of[-hw+.06,hw-.06])for(let i=0;i<segs;i++){const p=at(i/segs,v,-.12),q=at((i+1)/segs,v,-.12);out.push(beam(0,T(COL.timber),p,q,.12,.16))}
  for(let i=0;i<=segs;i++){const p=at(i/segs,-hw+.06,-.14),q=at(i/segs,hw-.06,-.14);out.push(beam(0,T(COL.timber),p,q,.1,.12))}
  // iron wall brackets on the facade side, timber posts down to the Floor on the outer side with a knee brace each
  for(let i=1;i<segs;i++){const w=at(i/segs,-fo*(hw-.06),-.2);out.push(beam(0,COL.iron,[w[0]-fo*px*.02,w[1]-.55,w[2]-fo*pz*.02],[w[0]+fo*px*.5,w[1],w[2]+fo*pz*.5],.05,.05))}
  const np=Math.max(1,Math.round(l/2.4));for(let i=0;i<=np;i++){const u=i/np;if((i===0||i===np)&&l<1.4)continue;const p=at(u,fo*(hw-.08),-.2),g=G(p[0],p[2]);if(p[1]-g>.4&&p[1]-g<8){
   out.push(beam(0,T(COL.dark),[p[0],g,p[2]],p,.16,.16));out.push(box(0,0xb8ae98,p[0],g+.06,p[2],.32,.14,.32,ry));
   const kb=at(u,fo*(hw-.08)-fo*.7,-.2);out.push(beam(0,T(COL.dark),[p[0],p[1]-.7,p[2]],kb,.09,.09))}}}
 // stage 1, planks: across the span on a bridge (4.5 cm gaps); along the run on a gallery, like the balcony decks (lattice, air passes)
 if(!gal){const pw=.17,gp=.045,n=Math.max(2,Math.floor(l/(pw+gp)));for(let i=0;i<n;i++){const u=(i+.5)/n,p=at(u,-hw,-.025),q=at(u,hw,-.025);out.push(beam(1,T(i%4===2?COL.fresh:COL.plank),p,q,pw,.05,{rx:0}))}}
 else{const pw=.15,gp=.045,n=Math.floor((2*hw-.02)/(pw+gp));for(let j=0;j<n;j++){const v=-hw+.01+pw/2+j*(pw+gp);for(let i=0;i<segs;i++){const p=at(i/segs,v,-.025),q=at((i+1)/segs,v,-.025);out.push(beam(1,T(j%3===1?COL.fresh:COL.plank),p,q,pw,.05))}}}
 // stage 2, rails: posts, handrail and mid rail each side; slats on a gallery's outer side; a lantern on a long span
 const H=1.0;for(const sd of[-1,1]){const np=Math.max(1,Math.round(l/1.3));for(let i=0;i<=np;i++){const p=at(i/np,sd*(hw-.04),H/2);out.push(box(2,T(COL.timber),p[0],p[1],p[2],.08,H,.08,ry))}
  for(let i=0;i<segs;i++){const p=at(i/segs,sd*(hw-.04),H),q=at((i+1)/segs,sd*(hw-.04),H);out.push(beam(2,T(COL.timber),p,q,.09,.06));
   const p2=at(i/segs,sd*(hw-.04),.5),q2=at((i+1)/segs,sd*(hw-.04),.5);out.push(beam(2,gal?T(COL.timber):COL.rope,p2,q2,gal?.05:.035,gal?.05:.035))}
  if(gal&&sd===(k.flip?-1:1)){const n=Math.floor(l/.13);for(let i=1;i<n;i++){const p=at(i/n,sd*(hw-.04),.55);out.push(box(2,T(COL.plank),p[0],p[1],p[2],.035,.8,.035,ry))}}}
 if(l>3){const p=at(.5,(k.flip?-1:1)*(hw-.04),H+.06);out.push(box(2,COL.iron,p[0],p[1]+.12,p[2],.035,.3,.035,ry));out.push(box(2,0xffc86a,p[0],p[1]+.08,p[2],.14,.18,.14,ry,{g:1}))}
 // household gates: a wicket leaf at the end of the span by a gated balcony, swung open by day, shut across the span at night
 for(const[u,gk]of[[0,'gateA'],[1,'gateB']]){const gs=k[gk];if(!gs)continue;const sh2=o[gk+'Shut'];const e=at(u,0,0),dir=u?-1:1;
  if(sh2){out.push(box(2,COL.gate,e[0]+sx*dir*.12,e[1]+.5,e[2]+sz*dir*.12,2*hw-.1,.9,.05,ry));out.push(box(2,COL.iron,e[0]+sx*dir*.12,e[1]+.8,e[2]+sz*dir*.12,2*hw-.14,.04,.07,ry))}
  else{const hx=e[0]+px*(hw-.06)+sx*dir*.12,hz=e[2]+pz*(hw-.06)+sz*dir*.12;out.push(box(2,COL.gate,hx+sx*dir*(hw-.05),e[1]+.5,hz+sz*dir*(hw-.05),.05,.9,2*hw-.1,ry))}}
 // roped off: a rope across each end and a small hanging board
 if(k.state==='closed')for(const u of[.03,.97]){const p=at(u,-hw+.05,.75),q=at(u,hw-.05,.75);out.push(beam(3,COL.rope,p,q,.04,.04));const c=at(u,0,.55);out.push(box(3,0x6b5a40,c[0],c[1],c[2],.5,.22,.03,ry))}
 // scaffold while building or repairing: two poles each side of the middle, a ledger and a working plank under the span
 if(o.scaffold){const m=at(.5,0,0);for(const sd of[-1,1]){const p=at(.5,sd*(hw+.35),0),g=G(p[0],p[2]);out.push(box(-1,0x7d5f3f,p[0],(g+m[1]+1.2)/2,p[2],.12,m[1]+1.2-g,.12,0,{sc:1}))}
  const p=at(.5,-hw-.35,-.95),q=at(.5,hw+.35,-.95);out.push(beam(-1,0x7d5f3f,p,q,.08,.08,{sc:1}));
  const r1=at(.2,0,-.9),r2=at(.8,0,-.9);out.push(beam(-1,0x7d5f3f,r1,r2,.32,.05,{sc:1}))}
 return out}
// how much shows at progress p: piece by piece in stage order, the scaffold until done
function shown(all,k){const done=k.state==='done'||k.state==='closed';const out=[];const main=all.filter(p=>!p.sc&&p.st!==3);
 if(done){for(const p of all)if(!p.sc)out.push(p);return out}
 const n=Math.floor(main.length*clamp(k.prog||0,0,1));for(let i=0;i<n;i++)out.push(main[i]);for(const p of all)if(p.sc||p.st===3)out.push(p);return out}
// stage of a site from its progress (frame, planks, rails), for the ledger and the rail opening
function stageOf(all,k){const main=all.filter(p=>!p.sc&&p.st!==3),n=Math.floor(main.length*clamp(k.prog||0,0,1));return n>=main.length?3:main[n].st}
// ---------- cut a balcony's rail where a link meets it ----------
// rail pieces (stage 2, rail height) that cross an opening {at:[x,z], e:[ex,ez] along the opening, q half width, t half thickness} are split or dropped
function cut(list,r,ops){if(!ops||!ops.length)return list;const out=[];const Y=r.y;
 for(const p of list){if(p.st!==2||p.g||p.y<Y-.05||p.y>Y+1.25){out.push(p);continue}
  // the piece as a segment along its long horizontal axis
  const lx=p.sx>=p.sz,dx=lx?Math.cos(p.ry):Math.sin(p.ry),dz=lx?-Math.sin(p.ry):Math.cos(p.ry),h=(lx?p.sx:p.sz)/2;
  let keep=[[-h,h]];
  for(const o of ops){const ex=o.e[0],ez=o.e[1],nx=-ez,nz=ex,cx=p.x-o.at[0],cz=p.z-o.at[1];
   // slab clip: |(c + d t)·e| < q and |(c + d t)·n| < t
   let t0=-1e9,t1=1e9;const slab=(c0,d0,w)=>{if(Math.abs(d0)<1e-6){if(Math.abs(c0)>=w){t0=1;t1=0}return}let a=(-w-c0)/d0,b=(w-c0)/d0;if(a>b){const s=a;a=b;b=s}t0=Math.max(t0,a);t1=Math.min(t1,b)};
   slab(cx*ex+cz*ez,dx*ex+dz*ez,o.q);slab(cx*nx+cz*nz,dx*nx+dz*nz,o.t+(lx?p.sz:p.sx)/2);
   if(t1<=t0)continue;const nk=[];for(const[s0,s1]of keep){if(t1<=s0||t0>=s1){nk.push([s0,s1]);continue}if(t0>s0)nk.push([s0,t0]);if(t1<s1)nk.push([t1,s1])}keep=nk}
  for(const[s0,s1]of keep){const L=s1-s0;if(L<.05)continue;if(Math.abs(L-2*h)<1e-6){out.push(p);continue}const m=(s0+s1)/2,q=Object.assign({},p,{x:p.x+dx*m,z:p.z+dz*m});if(lx)q.sx=L;else q.sz=L;out.push(q)}}
 return out}
// ---------- crowd spacing on decks, stairs and ladders ----------
// a: {x,z,y,wid}, dir (dx,dz) unit, others: [{x,z,y,face,mv,wid,climb}], o: {stair, hw}. Returns {k speed factor 0..1, side +1/0, who}
function spacing(a,dx,dz,others,o){o=o||{};let k=1,side=0,who=null;const gap=o.stair?CFG.gapStair:CFG.gapDeck;
 for(const q of others){if(q===a||Math.abs((q.y||0)-(a.y||0))>(o.stair?1.4:.8))continue;const rx=q.x-a.x,rz=q.z-a.z,ah=rx*dx+rz*dz,lat=-rx*dz+rz*dx;
  if(ah<=0||ah>CFG.look||Math.abs(lat)>CFG.body)continue;
  const qd=q.mv?Math.sin(q.face||0)*dx+Math.cos(q.face||0)*dz:0;
  if(qd>.3){const f=clamp((ah-gap)/(CFG.look-gap),0,1);if(f<k){k=f;who=q}}          // same way: follow, keep a gap
  else{side=1;const f=clamp((ah-.45)/(CFG.look-.45),.25,1)*.6;if(f<k){k=f;who=q}}}   // oncoming or standing: slow and step aside to the right
 return{k,side,who}}
// one at a time on a ladder: wait if someone is on the same ladder between me and where I am going, or coming the other way
function ladderWait(a,dir,others){for(const q of others){if(q===a)continue;if(Math.hypot(q.x-a.x,q.z-a.z)>.6)continue;const dy=(q.y||0)-(a.y||0);
  if(Math.abs(dy)>CFG.ladderGap+1.2)continue;if(q.climb&&q.climb!==dir){if((q.wid|0)<(a.wid|0)||!(a.climb))return q;continue}
  if(dy*dir>0&&Math.abs(dy)<CFG.ladderGap)return q}return null}
// ---------- the town-level state ----------
function make(o){o=o||{};const S={links:[],seed:o.seed||'',T:0,trips:new Map(),gates:{}};
 const byId=new Map();const idx=()=>{byId.clear();for(const k of S.links)byId.set(k.id,k)};
 S.get=id=>byId.get(id)||null;
 S.deg=bid=>{let n=0;for(const k of S.links)if(k.a===bid||k.b===bid)n++;return n};
 S.of=bid=>S.links.filter(k=>k.a===bid||k.b===bid);
 // candidates: every pair of finished balconies on one level that classifies, passes clear(g,A,B), and (level 2 and up) the density gate on the level below
 S.candidates=function(balcs,ctx){ctx=ctx||{};const out=[];const done=balcs.filter(r=>r&&r.state==='done');
  for(let i=0;i<done.length;i++)for(let j=i+1;j<done.length;j++){const A=done[i],B=done[j];if(A.level!==B.level||!(A.level>=1&&A.level<=CFG.maxLevel))continue;if(Math.hypot(A.x-B.x,A.z-B.z)>CFG.maxGap+4.5)continue;
   const pid=pairId(A.id,B.id);if(byId.has('k'+hash(pid).toString(36)))continue;
   // one link per side of a deck: a balcony takes at most one bridge per face and one gallery run per end
   const g=classify(A,B);if(!g)continue;if(ctx.clear&&!ctx.clear(g,A,B))continue;
   let bad=false;for(const k of S.links){if(k.level!==A.level)continue;if(cross2([g.ea[0],g.ea[2]],[g.eb[0],g.eb[2]],[k.ea[0],k.ea[2]],[k.eb[0],k.eb[2]])){bad=true;break}
    for(const[e,R]of[[g.openA,A],[g.openB,B]])if((k.a===R.id&&Math.hypot(k.openA.at[0]-e.at[0],k.openA.at[1]-e.at[1])<e.q+k.openA.q)||(k.b===R.id&&Math.hypot(k.openB.at[0]-e.at[0],k.openB.at[1]-e.at[1])<e.q+k.openB.q)){bad=true;break}if(bad)break}
   if(bad)continue;
   if(A.level>=2&&ctx.dense&&!ctx.dense(A,B))continue;
   const sc=score(A,B,g,ctx),th=threshold(S.seed,pid);out.push({A,B,g,pid,sc,th,want:sc.v>=th})}
  out.sort((p,q)=>(q.sc.v-q.th)-(p.sc.v-p.th)||(p.pid<q.pid?-1:1));return out};
 S.record=function(A,B,g,pid,o){o=o||{};const id='k'+hash(pid).toString(36);
  const k=Object.assign({id,pid,a:A.id,b:B.id,level:A.level,kind:g.kind,len:+g.len.toFixed(3),dy:+g.dy.toFixed(3),hw:g.hw,sag:g.sag||0,side:g.side,
   ea:g.ea.map(v=>+v.toFixed(3)),eb:g.eb.map(v=>+v.toFixed(3)),walk:g.walk.map(p=>p.map(v=>+v.toFixed(3))),openA:g.openA,openB:g.openB,
   state:'site',prog:0,beams:beamsFor(g),got:0,cost:costFor(g),paid:0,bornT:null,useT:null,shift:+(.06+.04*h01(pid+'|shift')).toFixed(3)},o);
  // a gallery's posts and slats stand on the side away from the facade
  if(k.kind==='gallery'){const sx=k.eb[0]-k.ea[0],sz=k.eb[2]-k.ea[2],l=Math.hypot(sx,sz)||1,px=-sz/l,pz=sx/l;k.flip=(px*g.side[0]+pz*g.side[1])<0}
  return k};
 // dawn: decay trips, open at most CFG.maxSites sites. ctx: as candidates plus pay(A,B,cost)->bool, pop
 S.dawn=function(balcs,ctx){ctx=ctx||{};for(const[k,v]of S.trips){const n=v*CFG.tripDecay;if(n<.05)S.trips.delete(k);else S.trips.set(k,n)}
  const started=[];let busy=S.links.filter(k=>k.state==='site'||k.state==='repair').length;
  // repairs first: a roped-off link whose score is back above its threshold
  for(const k of S.links){if(busy>=CFG.maxSites)break;if(k.state!=='closed')continue;const A=balcs.find(r=>r.id===k.a),B=balcs.find(r=>r.id===k.b);if(!A||!B)continue;
   const g=classify(A,B);if(!g)continue;const sc=score(A,B,g,Object.assign({},ctx,{trips:pid=>S.trips.get(pid)||0,deg:S.deg}));if(sc.v<threshold(S.seed,k.pid))continue;
   k.state='repair';k.prog=0;k.got=0;k.beams=Math.max(2,Math.round(beamsFor(g)*CFG.repairFrac));started.push(k);busy++}
  if(busy>=CFG.maxSites)return started;
  const c=S.candidates(balcs,Object.assign({},ctx,{trips:pid=>S.trips.get(pid)||0,deg:S.deg}));
  const decks={},linked={};for(const r of balcs)if(r&&r.state==='done')decks[r.level]=(decks[r.level]||0)+1;for(const k of S.links)if(k.state!=='closed')linked[k.level]=(linked[k.level]||0)+1;
  for(const p of c){if(busy>=CFG.maxSites)break;const lv=p.A.level;
   if(!p.want&&!(CFG.quotaPerDeck>0&&Math.floor((decks[lv]||0)*CFG.quotaPerDeck)>(linked[lv]||0)))continue;const k=S.record(p.A,p.B,p.g,p.pid);if(ctx.pay&&!ctx.pay(p.A,p.B,k.cost))continue;
   k.paid=k.cost;k.why={v:p.sc.v,th:+p.th.toFixed(3),crowd:p.sc.crowd,trips:p.sc.trips,net:p.sc.net};S.links.push(k);byId.set(k.id,k);linked[lv]=(linked[lv]||0)+1;started.push(k);busy++}
  return started};
 // a load of n beams set on the span; returns true when the link is finished
 S.set=function(k,n){if(!k||(k.state!=='site'&&k.state!=='repair'))return false;k.got=Math.min(k.beams,k.got+n);k.prog=k.got/k.beams;
  if(k.got>=k.beams){k.state='done';k.prog=1;if(k.bornT==null)k.bornT=S.T;k.useT=S.T;return true}return false};
 // a walker on the Floor near balcony bid at time T: one trip for the pair when the same walker was under the other balcony a moment ago
 S.seen=function(wid,bid,T,memo){const m=memo.get(wid);if(m&&m.b!==bid&&T-m.t<=CFG.tripWin){const pid=pairId(m.b,bid);S.trips.set(pid,(S.trips.get(pid)||0)+1)}memo.set(wid,{b:bid,t:T})};
 // decay: a done link that is reachable and was not walked for CFG.idleDays is roped off (state 'closed'); nothing is deleted
 S.decay=function(reach){const out=[];for(const k of S.links){if(k.state!=='done')continue;if(!reach(k)){k.useT=S.T;continue}if(k.useT!=null&&S.T-k.useT>CFG.idleDays){k.state='closed';out.push(k)}}return out};
 S.used=function(id){const k=byId.get(id);if(k)k.useT=S.T};
 // a balcony that is gone takes its links with it
 S.prune=function(alive){const n=S.links.length;S.links=S.links.filter(k=>alive(k.a)&&alive(k.b));if(S.links.length!==n)idx();return n-S.links.length};
 // gallery chains: balconies joined by gallery runs; a chain of 3+ is one gallery (named, for the log)
 S.chains=function(){const adj=new Map(),add=(x,y)=>{if(!adj.has(x))adj.set(x,[]);adj.get(x).push(y)};for(const k of S.links)if(k.kind==='gallery'&&k.state!=='site'){add(k.a,k.b);add(k.b,k.a)}
  const seen=new Set(),out=[];for(const s of adj.keys()){if(seen.has(s))continue;const q=[s],c=[];seen.add(s);while(q.length){const x=q.pop();c.push(x);for(const y of adj.get(x)||[])if(!seen.has(y)){seen.add(y);q.push(y)}}out.push(c.sort())}return out};
 S.save=()=>({v:1,T:S.T,links:S.links.map(k=>Object.assign({},k)),trips:Array.from(S.trips.entries()),gates:Object.assign({},S.gates)});
 S.load=d=>{S.links=[];S.trips=new Map();S.gates={};if(!d||typeof d!=='object'||!Array.isArray(d.links)){idx();return false}S.T=+d.T||0;
  for(const k of d.links){if(!k||!k.id||STATES.indexOf(k.state)<0||!Array.isArray(k.walk))continue;S.links.push(Object.assign({},k))}
  if(Array.isArray(d.trips))for(const[a,b]of d.trips)if(typeof a==='string'&&isFinite(b))S.trips.set(a,+b);if(d.gates&&typeof d.gates==='object')Object.assign(S.gates,d.gates);idx();return true};
 idx();return S}
return{CFG,STATES,hash,h01,pairId,P,classify,strip,cross2,score,threshold,beamsFor,costFor,gateOf,pieces,shown,stageOf,cut,along,spacing,ladderWait,make,COL,tint}})();
if(typeof module!=='undefined')module.exports=UWL;
