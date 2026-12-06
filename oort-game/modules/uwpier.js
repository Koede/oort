// uwpier.js - The Hanging Streets, batch 7: the Overwalk over Tidewrack (design: "The Hanging Streets: Oort's vertical city", "Meeting what is
// already there", piers and shantytown: "the connected pier network can grow its own Overwalk: shacks on piers get rope bridges between their roofs.
// Same rules, same link score").
// A finished shack (shore boardwalk or pier, never the Red Lantern) can get a ROOF DECK: four posts up past its lean-to roof, a lattice deck about
// 3.5 m over the boardwalk, a rail and a ladder down to the lane or the pier. Two roof decks close enough get a ROPE BRIDGE: hand ropes, foot
// ropes and planks with a sag. So the shantytown grows a second street over its own roofs, as pressure rises and shacks crowd together.
// State based (shanty pressure, neighbours, people in town) against seeded thresholds: no day numbers, no Math.random. Shanty folk build their own,
// one stage a dawn, like the shacks themselves. Pure module: no THREE, no game globals. `const UWP` in the game closure, module.exports under node.
const UWP=(function(){
'use strict';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const CFG={
 minPop:18,          // first hour quiet: nothing before the town has this many people
 minShacks:4,        // finished shacks in Tidewrack before the first roof deck
 rise:3.5,           // deck top above the shack's own floor (boardwalk -10.4, pier -11): clears the lean-to roof
 pad:.3,             // the deck reaches this far past the shack walls
 deckDawns:3,        // posts, deck, rail and ladder: one stage a dawn
 bridgeDawns:2,      // ropes, then planks
 gapMin:.6, gapMax:7, maxDy:.9, maxDeg:2,
 cover:.5,           // at most this share of the shacks within neighR carry a roof deck: the lanes below keep their sky (batch 5 air rule)
 hwRope:.42,         // half width of a rope bridge's walking surface
 // deck desire = base + presK*pressure + neighK*min(4,neighbours)/4 + shopK, against lo + spread*h01(seed, shack)
 base:.08, presK:.45, neighK:.3, shopK:.06, lo:.3, spread:.55, neighR:6,
 // bridge score = bBase + bPresK*pressure + netK*(either end already bridged) - gapK*gap/gapMax, against bLo + bSpread*h01(seed, pair)
 bBase:.3, bPresK:.35, netK:.15, gapK:.18, bLo:.25, bSpread:.5,
 shift:[.06,.1]
};
function hash(s){s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const h01=s=>hash(s)/4294967296;
const pairId=(a,b)=>a<b?a+'~'+b:b+'~'+a;
// ---------- a shack's frame ----------
// k: a shantytown shack {id,x,z,w,d,t,stage,doneDawns,pier,y,yaw,lantern}. Local +z is its door; yaw turns it (pier shacks).
// laneZ: the boardwalk lane (z 13): a shore shack's ladder goes on the side that faces it.
function frameOf(k,o){o=o||{};const yaw=k.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw),base=k.pier?(k.y!=null?k.y:-11):(o.baseY!=null?o.baseY:-10.4);
 const W=(lx,lz)=>[k.x+lx*c+lz*s,k.z-lx*s+lz*c];
 const sg=k.pier?1:((o.laneZ!=null?o.laneZ:13)-k.z>=0?1:-1);   // which local z side faces the walkway
 return{k,yaw,base,W,sg,hx:k.w/2+CFG.pad,hz:k.d/2+CFG.pad,y:+(base+CFG.rise).toFixed(3)}}
const done=k=>k&&k.stage>=k.doneDawns;
const fits=k=>k&&!k.lantern&&k.t!=='S10'&&k.w>0&&k.d>0;
// ---------- records ----------
// deck: {id, shack, x, z, yaw, hx, hz, y, base, sg, lx (ladder x, local), state 0..3, bornT, shift}
function deckRecord(k,o){const F=frameOf(k,o),side=h01('uwp|lad|'+k.id)<.5?-1:1;
 return{id:'tp'+hash('uwp|'+k.id).toString(36),shack:k.id,x:k.x,z:k.z,yaw:F.yaw,hx:+F.hx.toFixed(3),hz:+F.hz.toFixed(3),y:F.y,base:F.base,sg:F.sg,
  lx:+(side*(F.hx-.4)).toFixed(3),state:0,bornT:null,shift:+(CFG.shift[0]+(CFG.shift[1]-CFG.shift[0])*h01('uwp|sh|'+k.id)).toFixed(3)}}
const Wof=r=>{const c=Math.cos(r.yaw),s=Math.sin(r.yaw);return(lx,lz)=>[r.x+lx*c+lz*s,r.z-lx*s+lz*c]};
const Lof=r=>{const c=Math.cos(r.yaw),s=Math.sin(r.yaw);return(x,z)=>{const dx=x-r.x,dz=z-r.z;return[dx*c-dz*s,dx*s+dz*c]}};
// do two decks overlap (with a .15 m gap kept)? corners of each tested in the other
function overlap(a,b){const cs=r=>{const W=Wof(r);return[W(r.hx,r.hz),W(-r.hx,r.hz),W(r.hx,-r.hz),W(-r.hx,-r.hz),W(0,0)]};
 if(Math.hypot(a.x-b.x,a.z-b.z)>a.hx+a.hz+b.hx+b.hz)return false;for(const p of cs(a))if(onDeck(b,p[0],p[1],-.15))return true;for(const p of cs(b))if(onDeck(a,p[0],p[1],-.15))return true;return false}
// is (x,z) on the deck (pad shrinks it)
function onDeck(r,x,z,pad){pad=pad||0;const l=Lof(r)(x,z);return Math.abs(l[0])<=r.hx-pad&&Math.abs(l[1])<=r.hz-pad}
// the ladder: foot on the lane or the pier beside the door side, top at the deck edge (UPW connector points, foot first)
function ladder(r){const W=Wof(r),f=W(r.lx,r.sg*(r.hz+.32));return{foot:[f[0],f[1],r.base],top:[f[0],f[1],r.y],n:(()=>{const a=W(0,r.sg),o=W(0,0);return[a[0]-o[0],a[1]-o[1]]})()}}
// where the line from the deck's middle toward (x,z) leaves the deck: world point, side (0 +x, 1 -x, 2 +z, 3 -z) and the u along that side
function exitTo(r,x,z){const l=Lof(r)(x,z),ax=Math.abs(l[0])/r.hx,az=Math.abs(l[1])/r.hz,t=1/Math.max(ax,az,1e-6),ex=l[0]*t,ez=l[1]*t;
 const side=ax>=az?(l[0]>0?0:1):(l[1]>0?2:3),u=side<2?ez:ex,w=Wof(r)(ex,ez);return{x:w[0],z:w[1],side,u}}
// ---------- a bridge between two finished decks ----------
function bridgeGeom(A,B){const ea=exitTo(A,B.x,B.z),eb=exitTo(B,A.x,A.z),gap=Math.hypot(eb.x-ea.x,eb.z-ea.z),dy=B.y-A.y;
 if(gap<CFG.gapMin||gap>CFG.gapMax||Math.abs(dy)>CFG.maxDy)return null;
 // a bridge must leave squarely enough through a side, not skim a corner
 const cornerA=Math.abs(ea.u)>(ea.side<2?A.hz:A.hx)-CFG.hwRope-.12,cornerB=Math.abs(eb.u)>(eb.side<2?B.hz:B.hx)-CFG.hwRope-.12;if(cornerA||cornerB)return null;
 const sag=+(.12+.035*gap).toFixed(3),m=[(ea.x+eb.x)/2,(A.y+B.y)/2-sag,(ea.z+eb.z)/2];
 return{gap:+gap.toFixed(3),dy:+dy.toFixed(3),sag,ea:[ea.x,A.y,ea.z],eb:[eb.x,B.y,eb.z],openA:{side:ea.side,u:ea.u},openB:{side:eb.side,u:eb.u},
  walk:[[A.x,A.z,A.y],[ea.x,ea.z,A.y],[m[0],m[2],m[1]],[eb.x,eb.z,B.y],[B.x,B.z,B.y]]}}
function segX(a,b,c,d){const o=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]));return o(a,b,c)!==o(a,b,d)&&o(c,d,a)!==o(c,d,b)}
// clear: the span crosses no other deck, no tall shack, no other bridge
function bridgeClear(g,A,B,decks,bridges,tall){const a=[g.ea[0],g.ea[2]],b=[g.eb[0],g.eb[2]];
 for(let i=1;i<10;i++){const u=i/10,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
  for(const r of decks)if(r!==A&&r!==B&&onDeck(r,x,z,-.2))return false;for(const t of(tall||[]))if(Math.hypot(t.x-x,t.z-z)<t.r)return false}
 for(const q of bridges){if(q.a===A.id||q.a===B.id||q.b===A.id||q.b===B.id)continue;if(segX(a,b,[q.ea[0],q.ea[2]],[q.eb[0],q.eb[2]]))return false}return true}
// ---------- the town-level state ----------
function make(o){o=o||{};const S={decks:[],bridges:[],seed:String(o.seed||''),T:0};
 const byShack=id=>S.decks.find(r=>r.shack===id)||null,byId=id=>S.decks.find(r=>r.id===id)||null;
 S.byShack=byShack;S.byId=byId;
 const deg=id=>S.bridges.filter(q=>q.a===id||q.b===id).length;
 // dawn(shacks, ctx): ctx {pop, pressure 0..1, laneZ, baseY, tall [{x,z,r}] (shacks a span must not cross), T}. Returns events.
 S.dawn=function(shacks,ctx){ctx=ctx||{};S.T=ctx.T==null?S.T:ctx.T;const ev=[];
  // finish stages first (one stage a dawn, like the shacks)
  for(const r of S.decks)if(r.state<CFG.deckDawns){const k=shacks.find(q=>q.id===r.shack);if(!k||!done(k))continue;r.state++;if(r.state>=CFG.deckDawns){r.bornT=S.T;ev.push({deck:r,done:true})}else ev.push({deck:r,stage:r.state})}
  for(const q of S.bridges)if(q.state<CFG.bridgeDawns){q.state++;if(q.state>=CFG.bridgeDawns){q.bornT=S.T;ev.push({bridge:q,done:true})}else ev.push({bridge:q,stage:q.state})}
  // a shack that is gone takes its deck and bridges with it
  const live=new Set(shacks.filter(fits).map(k=>k.id));for(const r of S.decks.slice())if(!live.has(r.shack)){S.decks.splice(S.decks.indexOf(r),1);ev.push({gone:r})}
  S.bridges=S.bridges.filter(q=>byId(q.a)&&byId(q.b));
  if((ctx.pop||0)<CFG.minPop)return ev;const fin=shacks.filter(k=>fits(k)&&done(k));if(fin.length<CFG.minShacks)return ev;const P=clamp(+ctx.pressure||0,0,1);
  // one new roof deck at a time
  if(!S.decks.some(r=>r.state<CFG.deckDawns)){let best=null;
   for(const k of fin){if(byShack(k.id))continue;const cand=deckRecord(k,ctx);if(S.decks.some(r=>overlap(r,cand)))continue;let n=0;for(const q of fin)if(q!==k&&Math.hypot(q.x-k.x,q.z-k.z)<CFG.neighR)n++;
    if(S.decks.filter(r=>Math.hypot(r.x-k.x,r.z-k.z)<CFG.neighR).length+1>CFG.cover*(n+1))continue;
    const d=CFG.base+CFG.presK*P+CFG.neighK*Math.min(4,n)/4+(k.shop?CFG.shopK:0),u=CFG.lo+CFG.spread*h01(S.seed+'|uwp|'+k.id);
    if(d>=u&&(!best||d-u>best.m||(d-u===best.m&&k.id<best.k.id)))best={k,m:d-u,d,u}}
   if(best){const r=deckRecord(best.k,ctx);r.why={d:+best.d.toFixed(2),u:+best.u.toFixed(2),P:+P.toFixed(2)};S.decks.push(r);ev.push({deck:r,started:true})}}
  // one new rope bridge at a time, between two finished roof decks
  if(!S.bridges.some(q=>q.state<CFG.bridgeDawns)){const fd=S.decks.filter(r=>r.state>=CFG.deckDawns);let best=null;
   for(let i=0;i<fd.length;i++)for(let j=i+1;j<fd.length;j++){const A=fd[i],B=fd[j],id=pairId(A.id,B.id);if(S.bridges.some(q=>q.pid===id))continue;if(deg(A.id)>=CFG.maxDeg||deg(B.id)>=CFG.maxDeg)continue;
    if(Math.hypot(A.x-B.x,A.z-B.z)>CFG.gapMax+A.hx+B.hx+2)continue;const g=bridgeGeom(A,B);if(!g||!bridgeClear(g,A,B,S.decks,S.bridges,ctx.tall))continue;
    const sc=CFG.bBase+CFG.bPresK*P+(deg(A.id)||deg(B.id)?CFG.netK:0)-CFG.gapK*g.gap/CFG.gapMax,th=CFG.bLo+CFG.bSpread*h01(S.seed+'|uwpb|'+id);
    if(sc>=th&&(!best||sc-th>best.m||(sc-th===best.m&&id<best.id)))best={A,B,g,m:sc-th,id,sc,th}}
   if(best){const q=Object.assign({id:'tb'+hash('uwpb|'+best.id).toString(36),pid:best.id,a:best.A.id,b:best.B.id,state:0,bornT:null,
     shift:+(CFG.shift[0]+(CFG.shift[1]-CFG.shift[0])*h01('uwpb|sh|'+best.id)).toFixed(3),why:{sc:+best.sc.toFixed(2),th:+best.th.toFixed(2)}},best.g);S.bridges.push(q);ev.push({bridge:q,started:true})}}
  return ev};
 // QA: raise n roof decks now (finished shacks with the most neighbours first) and as many bridges as fit between them
 S.now=function(shacks,ctx,n){ctx=ctx||{};const fin=shacks.filter(k=>fits(k)&&done(k)&&!byShack(k.id)),sc=k=>fin.filter(q=>q!==k&&Math.hypot(q.x-k.x,q.z-k.z)<CFG.neighR).length;
  fin.sort((a,b)=>sc(b)-sc(a)||(a.id<b.id?-1:1));let made=0;for(const k of fin){if(made>=n)break;const r=deckRecord(k,ctx);if(S.decks.some(q=>overlap(q,r)))continue;const nn=shacks.filter(q=>fits(q)&&done(q)&&q!==k&&Math.hypot(q.x-k.x,q.z-k.z)<CFG.neighR).length;if(S.decks.filter(q=>Math.hypot(q.x-k.x,q.z-k.z)<CFG.neighR).length+1>CFG.cover*(nn+1))continue;made++;r.state=CFG.deckDawns;r.bornT=S.T;S.decks.push(r)}
  const fd=S.decks.filter(r=>r.state>=CFG.deckDawns),out=[];for(let i=0;i<fd.length;i++)for(let j=i+1;j<fd.length;j++){const A=fd[i],B=fd[j],id=pairId(A.id,B.id);
   if(S.bridges.some(q=>q.pid===id)||deg(A.id)>=CFG.maxDeg||deg(B.id)>=CFG.maxDeg)continue;const g=bridgeGeom(A,B);if(!g||!bridgeClear(g,A,B,S.decks,S.bridges,ctx.tall))continue;
   const q=Object.assign({id:'tb'+hash('uwpb|'+id).toString(36),pid:id,a:A.id,b:B.id,state:CFG.bridgeDawns,bornT:S.T,shift:.08},g);S.bridges.push(q);out.push(q)}return{decks:fd.length,bridges:out.length}};
 S.ground=function(x,z,t){for(const r of S.decks)if(r.state>=CFG.deckDawns&&onDeck(r,x,z,.02))t(r.y)};
 S.at=function(x,z,y){for(const r of S.decks)if(r.state>=CFG.deckDawns&&Math.abs(y-r.y)<.35&&onDeck(r,x,z,-.5))return r;return null};
 S.save=()=>({v:1,T:S.T,decks:S.decks.map(r=>Object.assign({},r)),bridges:S.bridges.map(q=>Object.assign({},q))});
 S.load=d=>{S.decks=[];S.bridges=[];if(!d||typeof d!=='object')return false;S.T=+d.T||0;
  for(const r of(Array.isArray(d.decks)?d.decks:[]))if(r&&r.id&&r.shack!=null&&isFinite(r.x)&&isFinite(r.y))S.decks.push(Object.assign({},r));
  for(const q of(Array.isArray(d.bridges)?d.bridges:[]))if(q&&q.id&&byId(q.a)&&byId(q.b)&&Array.isArray(q.walk))S.bridges.push(Object.assign({},q));return true};
 return S}
// ---------- the pieces ----------
// {c, x,y,z, sx,sy,sz, ry,rx,rz, g (1 glows)}; boxes, world coordinates.
const COL={post:0x4a3a2c,timber:0x7d6448,plank:0x8f7454,fresh:0x9c7d58,rope:0xb39c68,ropeD:0x8a7550,iron:0x34343a,cloth:[0x9c4d3a,0x3f5f6b,0xb89a52,0x6b7f5a]};
const mixc=(c,k)=>{const f=v=>clamp(Math.round(v*k),0,255);return(f(c>>16&255)<<16)|(f(c>>8&255)<<8)|f(c&255)};
// the rail openings on a deck: one per bridge end on it, plus the ladder
function openings(r,bridges){const out=[{side:r.sg>0?2:3,u:r.lx,q:.42}];for(const q of bridges||[]){if(q.state<1)continue;if(q.a===r.id)out.push({side:q.openA.side,u:q.openA.u,q:CFG.hwRope+.1});if(q.b===r.id)out.push({side:q.openB.side,u:q.openB.u,q:CFG.hwRope+.1})}return out}
function deckPieces(r,o){o=o||{};const out=[],W=Wof(r),ry=r.yaw,Y=r.y,B=r.base,st=r.state,k=1+(r.shift||.08)*(1-clamp(o.age||0,0,1)),T=c=>mixc(c,k);
 const add=(c,lx,y,lz,sx,sy,sz,extra)=>{const w=W(lx,lz),p={c,x:w[0],y,z:w[1],sx,sy,sz,ry,rx:0,rz:0};if(extra)Object.assign(p,extra);out.push(p);return p};
 const hx=r.hx,hz=r.hz;
 // stage 0 (from the first dawn): four corner posts from the shack's floor, two cross braces, head beams
 for(const sx of[-1,1])for(const sz of[-1,1])add(T(COL.post),sx*(hx-.08),(B+Y)/2-.06,sz*(hz-.08),.15,Y-B-.12,.15);
 const bh=Y-B-.4,bl=Math.hypot(2*hx-.16,bh);for(const sz of[-1,1])add(T(COL.timber),0,B+.2+bh/2,sz*(hz-.08),bl,.08,.06,{rz:(sz>0?1:-1)*Math.atan2(bh,2*hx-.16)});
 if(st<1)return out;
 for(const sz of[-1,1])add(T(COL.timber),0,Y-.16,sz*(hz-.08),2*hx+.08,.16,.14);for(const sx of[-1,1])add(T(COL.timber),sx*(hx-.08),Y-.16,0,.14,.16,2*hz);
 // lattice deck: planks across the shorter span with gaps
 const pw=.16,gp=.05;for(let x=-hx+pw/2+.02;x<hx-.02;x+=pw+gp)add(T(((x*7)|0)%3===1?COL.fresh:COL.plank),x,Y-.025,0,pw,.05,2*hz-.04);
 if(st<2)return out;
 // rail: posts, hand rail and slats on all four sides, cut where a bridge or the ladder meets the deck
 const ops=openings(r,o.bridges),H=1;
 const sides=[[0,hx,hz,'x'],[1,-hx,hz,'x'],[2,hz,hx,'z'],[3,-hz,hx,'z']];
 for(const[sd,at,half,ax]of sides){let iv=[[-half,half]];for(const p of ops)if(p.side===sd){const a=p.u-p.q,b=p.u+p.q,n=[];for(const[l,h]of iv){if(b<=l||a>=h){n.push([l,h]);continue}if(a>l)n.push([l,a]);if(b<h)n.push([b,h])}iv=n}
  for(const[l,h]of iv){const len=h-l;if(len<.08)continue;const m=(l+h)/2,P=(u,y,su,sy,sv)=>ax==='x'?add(T(COL.timber),at-Math.sign(at)*.05,y,u,sv,sy,su):add(T(COL.timber),u,y,at-Math.sign(at)*.05,su,sy,sv);
   P(m,Y+H,len,.07,.1);P(m,Y+.5,len,.05,.06);P(l+.04,Y+H/2,.08,H,.08);P(h-.04,Y+H/2,.08,H,.08);for(let u=l+.16;u<h-.1;u+=.18)P(u,Y+H/2-.02,.03,.9,.03)}}
 // the ladder: two rails from the lane (or the pier) to the deck edge, rungs every .3 m
 const L=ladder(r),lz=r.sg*(hz+.32);for(const s of[-.24,.24])add(T(COL.post),r.lx+s,(B+Y+1)/2,lz,.07,Y+1-B,.07);for(let y=B+.3;y<Y+.9;y+=.3)add(T(COL.timber),r.lx,y,lz,.5,.04,.05);
 // a lantern on a pole at the corner away from the ladder, and a strip of cloth on the rail (seeded colour)
 const cx=-Math.sign(r.lx||1)*(hx-.05),cz=-r.sg*(hz-.05);add(COL.iron,cx,Y+1.45,cz,.04,.9,.04);add(0xffc86a,cx,Y+1.78,cz,.16,.2,.16,{g:1});
 add(COL.cloth[hash(r.id)%4],0,Y+H-.35,-r.sg*(hz-.03),Math.min(1.4,hx),.6,.02);
 return out}
function bridgePieces(q,o){o=o||{};const out=[],k=1+(q.shift||.08)*(1-clamp(o.age||0,0,1)),T=c=>mixc(c,k),a=q.ea,b=q.eb,dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,px=-uz,pz=ux,ry=Math.atan2(ux,uz),hw=CFG.hwRope;
 const add=(c,x,y,z,sx,sy,sz,rx,extra)=>{const p={c,x,y,z,sx,sy,sz,ry,rx:rx||0,rz:0};if(extra)Object.assign(p,extra);out.push(p);return p};
 const yAt=u=>a[1]+(b[1]-a[1])*u-4*q.sag*u*(1-u);
 // end posts on both deck edges, then hand ropes and foot ropes in short chords along the sag
 for(const[e,y0]of[[a,a[1]],[b,b[1]]])for(const s of[-1,1])add(T(COL.post),e[0]+px*(hw+.06)*s,y0+.55,e[2]+pz*(hw+.06)*s,.1,1.2,.1);
 const n=Math.max(4,Math.round(len/.6));
 for(let i=0;i<n;i++){const u0=i/n,u1=(i+1)/n,y0=yAt(u0),y1=yAt(u1),cl=Math.hypot(len/n,y1-y0),mx=a[0]+dx*(u0+u1)/2,mz=a[2]+dz*(u0+u1)/2,my=(y0+y1)/2,rx=-Math.atan2(y1-y0,len/n);
  for(const s of[-1,1]){add(COL.rope,mx+px*(hw+.06)*s,my+1.0-.06*Math.sin(Math.PI*(u0+u1)/2),mz+pz*(hw+.06)*s,.04,.04,cl+.02,rx);add(COL.ropeD,mx+px*(hw-.02)*s,my-.06,mz+pz*(hw-.02)*s,.035,.035,cl+.02,rx)}
  // a few vertical ties between hand rope and foot rope
  if(i%2===0)for(const s of[-1,1])add(COL.rope,a[0]+dx*u0+px*(hw+.04)*s,yAt(u0)+.47,a[2]+dz*u0+pz*(hw+.04)*s,.025,1.0,.025)}
 if(q.state>=1){const m=Math.max(3,Math.floor(len/.22));for(let i=0;i<m;i++){const u=(i+.5)/m,y=yAt(u),j=(h01(q.id+'|p'+i)-.5)*.08;add(T(i%4===1?COL.fresh:COL.plank),a[0]+dx*u,y-.02,a[2]+dz*u,(2*hw)*(1+j*.3),.045,len/m*.78,-Math.atan2(yAt(Math.min(1,u+.02))-yAt(Math.max(0,u-.02)),len*.04))}}
 return out}
return{CFG,hash,h01,frameOf,deckRecord,onDeck,overlap,ladder,exitTo,bridgeGeom,bridgeClear,openings,make,deckPieces,bridgePieces,done,fits,COL};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=UWP;
