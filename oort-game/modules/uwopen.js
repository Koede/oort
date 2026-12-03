// ---------- uwopen.js: air and light for the Hanging Streets (Batch 5, 3 Dec 2026) ----------
// Design: "The Hanging Streets: Oort's vertical city" (claude.ai artifact 4s6wjqp8idUB1isdcjTZwU), section "Air and light":
//   open bays (every third bay of a gallery has no deck over the lane, a span over a lane leaves 40 percent of it open),
//   airwells (a void every 12 m of continuous gallery), cover cap (45 percent of any 50 m cell, no plot loses more than 35 percent of its
//   sun hours at four reference noon angles), breeze score (openness and the sea wind) with three small effects, view corridors stay sacred.
// Pure module: no THREE, no DOM, no Math.random, no globals but UWO (node: module.exports). Every number is a tuning guess (TG).
// Coordinates are the game's: x east, z south (the noon sun stands over +z; sun.position.set(ch*300, .., 140)), y up.
const UWO=(function(){
'use strict';
const CFG={
 cell:50,          // metres: the cover cap cell
 capCover:.45,     // at most this share of the LANE cells (footpath wear above laneTread) in a cell lies under a deck
 laneTread:6,      // footpath wear that makes a lane cell (the game's own tier 1 path threshold)
 minLane:8,        // a cell with fewer lane samples than this has nothing to smother: no cap
 sample:1,         // metres between cover samples
 bay:2.4,          // one bay = one balcony width
 openShare:1/3,    // open bays: at least this share of a gallery (balcony bays included) has no deck over the lane
 openPad:.2,       // metres of full deck kept at each end of an open window (the posts and the rail turn there)
 openMin:.5,       // an open window shorter than this is not worth cutting
 airEvery:12,      // an airwell for every 12 m of continuous gallery
 airLen:2,         // metres long (full width but a 0.5 m catwalk)
 airWalk:.25,      // half width of the catwalk that stays through an airwell
 airMinLink:1.6,   // a link shorter than this cannot hold an airwell
 spanOpen:.4,      // a span across a lane leaves at least this share of the lane (along its axis, +-spanWin) under open sky
 spanWin:3,
 sunDrop:.35,      // no inhabited plot loses more than this share of its lit samples
 sunReach:16,      // metres: plots this near a span are checked
 sunElev:[24,36,50,64],  // four reference noon sun elevations in degrees (winter, shoulder, equinox, summer), azimuth due south
 breezeMin:.55,    // a span is refused when the lane breeze round it would fall below this and the span itself makes it fall
 breezeR:[3,6],    // ring radii for openness
 wind:[0,-1],      // sea wind blows along this unit vector (the castle design's wind)
 windReach:[4,8,12],
 hintBreeze:.35,   // a lane this dead (with a deck over it) earns a Steward hint
 hintGap:30,       // game days between hints
 corrPad:1.2       // metres: no span within this of a view corridor line (a corridor has its own half width)
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hash=s=>{s=String(s);let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0};
// ---------- footprints ----------
// k: {id, kind 'plank'|'gallery', len, hw, ea:[x,y,z], eb:[x,y,z], side:[nx,nz], flip?}
// frame: horizontal unit direction (sx,sz), lateral (px,pz), fo = +1 when +lateral is away from the facade
function frame(k){const a=k.ea,b=k.eb,l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,sx=(b[0]-a[0])/l,sz=(b[2]-a[2])/l,px=-sz,pz=sx;
 let fo=1;if(k.side)fo=(px*k.side[0]+pz*k.side[1])<0?-1:1;else if(k.flip)fo=-1;return{a,l,sx,sz,px,pz,fo}}
// the pieces' own segment count in uwlinks.js: segs=max(2,ceil(l/1.2))
const segsOf=l=>Math.max(2,Math.ceil(l/1.2));
// open window of a gallery link: how many segments (centred) have no deck on the lane side. Needed: open >= share of (link + one balcony bay).
function openCount(len){if(len<CFG.openMin)return 0;const segs=segsOf(len),ls=len/segs,need=Math.min(len-2*CFG.openPad,(len+CFG.bay)*CFG.openShare+.1);
 if(need<CFG.openMin*.9)return 0;return Math.min(segs,Math.max(1,Math.ceil(need/ls-1e-6)))}
function airCount(len){if(len<CFG.airMinLink)return 0;const segs=segsOf(len),ls=len/segs;return Math.min(segs,Math.max(1,Math.ceil(CFG.airLen/ls-1e-6)))}
// per segment class of a link: 0 full deck, 1 open bay (outer half cut), 2 airwell (outer half cut, catwalk only)
function classes(k,air){const segs=segsOf(k.len),cl=new Array(segs).fill(0);if(k.kind!=='gallery')return cl;
 const no=openCount(k.len);if(no){const s0=Math.floor((segs-no)/2);for(let i=s0;i<s0+no;i++)cl[i]=1}
 if(air){const na=airCount(k.len);if(na){const s0=Math.floor((segs-na)/2);for(let i=s0;i<s0+na;i++)cl[i]=2}}
 return cl}
// cover rectangles of a link (a capsule: segment + half width) at its deck height. Only the parts that really stand over the lane.
function rects(k,air){const f=frame(k),segs=segsOf(k.len),cl=classes(k,air),out=[],y=(k.ea[1]+k.eb[1])/2,hw=k.hw||.5;
 const pt=(u,v)=>[f.a[0]+(k.eb[0]-f.a[0])*u+f.px*v,f.a[2]+(k.eb[2]-f.a[2])*u+f.pz*v];
 for(let i=0;i<segs;i++){const u0=i/segs,u1=(i+1)/segs;let v=0,h=hw;
  if(cl[i]===1){v=-f.fo*hw/2;h=hw/2}else if(cl[i]===2){v=0;h=CFG.airWalk}
  const p=pt(u0,v),q=pt(u1,v);out.push({ax:p[0],az:p[1],bx:q[0],bz:q[1],hw:h,y,id:k.id})}
 return out}
// a balcony deck as a rectangle: the game's own record (x,z socket, tx,tz, nx,nz, w, d, y)
function balcRect(r){const cx=r.x+r.nx*r.d/2,cz=r.z+r.nz*r.d/2;return{ax:cx-r.tx*r.w/2,az:cz-r.tz*r.w/2,bx:cx+r.tx*r.w/2,bz:cz+r.tz*r.w/2,hw:r.d/2,y:r.y,id:r.id}}
// ---------- spatial index ----------
function distSeg(x,z,s){const vx=s.bx-s.ax,vz=s.bz-s.az,ll=vx*vx+vz*vz,u=ll>1e-9?clamp(((x-s.ax)*vx+(z-s.az)*vz)/ll,0,1):0,dx=s.ax+vx*u-x,dz=s.az+vz*u-z;return Math.sqrt(dx*dx+dz*dz)}
const BIN=4,bk=(i,j)=>i*65536+j;
function index(list){const m=new Map();for(const s of list){const i0=Math.floor((Math.min(s.ax,s.bx)-s.hw)/BIN),i1=Math.floor((Math.max(s.ax,s.bx)+s.hw)/BIN),
  j0=Math.floor((Math.min(s.az,s.bz)-s.hw)/BIN),j1=Math.floor((Math.max(s.az,s.bz)+s.hw)/BIN);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){let c=m.get(bk(i,j));if(!c)m.set(bk(i,j),c=[]);c.push(s)}}return m}
function under(m,x,z,extra){const c=m&&m.get(bk(Math.floor(x/BIN),Math.floor(z/BIN)));if(c)for(const s of c)if(distSeg(x,z,s)<=s.hw)return true;
 if(extra)for(const s of extra)if(distSeg(x,z,s)<=s.hw)return true;return false}
function around(m,x,z,r,fn){const i0=Math.floor((x-r)/BIN),i1=Math.floor((x+r)/BIN),j0=Math.floor((z-r)/BIN),j1=Math.floor((z+r)/BIN),seen=new Set();
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=m.get(bk(i,j));if(c)for(const s of c)if(!seen.has(s)){seen.add(s);fn(s)}}}
// ---------- cover ----------
// lane cells of the 50 m cell holding (x,z), and how many lie under a deck. extra = candidate rectangles.
function coverCell(m,lane,x,z,extra){const cs=CFG.cell,x0=Math.floor(x/cs)*cs,z0=Math.floor(z/cs)*cs;let n=0,c=0;
 for(let a=CFG.sample/2;a<cs;a+=CFG.sample)for(let b=CFG.sample/2;b<cs;b+=CFG.sample){const px=x0+a,pz=z0+b;if(!lane(px,pz))continue;n++;if(under(m,px,pz,extra))c++}
 return{n,c,frac:n?c/n:0,x0,z0}}
// share of the points ON THE LANE axis (+-win; the lane runs perpendicular to a bridge) that stay under open sky
function spanOpen(m,k,extra){const f=frame(k),mx=(k.ea[0]+k.eb[0])/2,mz=(k.ea[2]+k.eb[2])/2,w=CFG.spanWin;let n=0,o=0;
 for(let t=-w;t<=w+1e-6;t+=.5){const px=mx+f.px*t,pz=mz+f.pz*t;n++;if(!under(m,px,pz,extra))o++}return o/n}
// ---------- sun ----------
// lit samples of a plot: points 1.2 m outside its walls, 1 m above the ground, against the four noon angles
function sunSamples(b,gy){const pad=1.2,out=[],xs=[b.x0-pad,b.x1+pad],zs=[b.z0-pad,b.z1+pad];
 for(let i=0;i<4;i++){const u=(i+.5)/4;for(const z of zs)out.push([b.x0+(b.x1-b.x0)*u,gy+1,z]);for(const x of xs)out.push([x,gy+1,b.z0+(b.z1-b.z0)*u])}
 return out}
function sunLit(m,b,gy,extra){const pts=sunSamples(b,gy);let lit=0,tot=0;
 for(const e of CFG.sunElev){const te=Math.tan(e*Math.PI/180);
  for(const p of pts){tot++;let shaded=false;
   const test=s=>{if(shaded||s.y<=p[1])return;const t=(s.y-p[1])/te,qx=p[0],qz=p[2]+t;// the sun is due south: toward +z
    if(distSeg(qx,qz,s)<=s.hw)shaded=true};
   around(m,p[0],p[2]+12,14,test);if(!shaded&&extra)for(const s of extra)test(s);
   if(!shaded)lit++}}
 return tot?lit/tot:1}
// ---------- breeze ----------
// 0..1 at a point: openness round it (rings) and the line of the wind through it (what the sea air meets up and down the lane)
function breeze(m,x,z,extra){let n=1,o=under(m,x,z,extra)?0:1;
 for(const r of CFG.breezeR)for(let q=0;q<8;q++){const a=q*Math.PI/4;n++;if(!under(m,x+Math.cos(a)*r,z+Math.sin(a)*r,extra))o++}
 const open=o/n,w=CFG.wind;let wn=0,wo=0;
 for(const d of CFG.windReach)for(const sg of[-1,1]){wn++;if(!under(m,x+w[0]*d*sg,z+w[1]*d*sg,extra))wo++}
 return clamp(.55*open+.45*(wn?wo/wn:1),0,1)}
// ---------- the gate ----------
// ctx: {rects:[], idx:Map, lane(x,z), lots:[{b:{x0,x1,z0,z1},y}], corr:[[x1,z1,x2,z2,half]], breeze:true}
function judge(ctx,g,o){o=o||{};const k=g,rs=rects(k,false),why=[];const mx=(k.ea[0]+k.eb[0])/2,mz=(k.ea[2]+k.eb[2])/2,m=ctx.idx;
 // 1 view corridors: no span crosses one (the single open rope bridge exception is left to the corridor data; none are known yet)
 if(ctx.corr)for(const c of ctx.corr){const half=(c[4]||6)+CFG.corrPad;
  for(const s of rs){if(distSeg(c[0],c[1],{ax:s.ax,az:s.az,bx:s.bx,bz:s.bz,hw:0})<half||distSeg(c[2],c[3],{ax:s.ax,az:s.az,bx:s.bx,bz:s.bz,hw:0})<half)why.push('corridor');
   const cs={ax:c[0],az:c[1],bx:c[2],bz:c[3],hw:half};if(distSeg(s.ax,s.az,cs)<=half||distSeg(s.bx,s.bz,cs)<=half)why.push('corridor')}}
 if(why.length)return{ok:false,why:['corridor']};
 // 2 cover cap on the 50 m cell
 if(ctx.lane){const base=coverCell(m,ctx.lane,mx,mz),withC=coverCell(m,ctx.lane,mx,mz,rs);
  if(base.n>=CFG.minLane&&withC.frac>CFG.capCover&&withC.c>base.c)why.push('cover');o.cover=[+base.frac.toFixed(3),+withC.frac.toFixed(3),base.n]}
 // 3 a span across a lane keeps 40 percent of the lane open
 if(k.kind==='plank'){const so=spanOpen(m,k,rs);o.spanOpen=+so.toFixed(3);if(so<CFG.spanOpen)why.push('spanopen')}
 // 4 sun: no inhabited plot loses more than 35 percent of its lit samples
 if(ctx.lots){let worst=0;for(const L of ctx.lots){const b=L.b;if(!b)continue;const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
   if(Math.hypot(cx-mx,cz-mz)>CFG.sunReach+Math.max(b.x1-b.x0,b.z1-b.z0)/2)continue;
   const l0=sunLit(m,b,L.y||0),l1=sunLit(m,b,L.y||0,rs);if(l0<=0)continue;const loss=(l0-l1)/l0;if(loss>worst)worst=loss}
  o.sunLoss=+worst.toFixed(3);if(worst>CFG.sunDrop)why.push('sun')}
 // 5 breeze: the lane round the span stays breezy unless the span leaves it alone
 if(ctx.breeze!==false){const f=frame(k),g=k.kind==='gallery',ox=g?f.px*f.fo*(k.hw||.6):0,oz=g?f.pz*f.fo*(k.hw||.6):0;let b0=0,b1=0,n=0;
  // the lane runs along the span's lateral axis under a bridge, along the gallery's own axis in front of a facade
  for(let t=-3;t<=3.01;t+=1.5){const x=mx+ox+(g?f.sx:f.px)*t,z=mz+oz+(g?f.sz:f.pz)*t;b0+=breeze(m,x,z);b1+=breeze(m,x,z,rs);n++}b0/=n;b1/=n;
  o.breeze=[+b0.toFixed(3),+b1.toFixed(3)];if(b1<CFG.breezeMin&&b1<b0-.002)why.push('breeze')}
 return{ok:!why.length,why,info:o}}
// ---------- airwells: one per 12 m of continuous gallery ----------
// links: array of finished gallery link records {id,a,b,len,ea,eb}, bal: widths by balcony id. Returns ids that should hold an airwell now (stable: never removes one).
function airPlan(links,balW,have){const adj=new Map();for(const k of links){if(k.kind!=='gallery')continue;for(const e of[k.a,k.b]){if(!adj.has(e))adj.set(e,[]);adj.get(e).push(k)}}
 const seen=new Set(),add=[];
 for(const k0 of links){if(k0.kind!=='gallery'||seen.has(k0.id))continue;const comp=[],stack=[k0],nodes=new Set();seen.add(k0.id);
  while(stack.length){const k=stack.pop();comp.push(k);for(const e of[k.a,k.b]){nodes.add(e);for(const q of adj.get(e)||[])if(!seen.has(q.id)){seen.add(q.id);stack.push(q)}}}
  let L=0;for(const k of comp)L+=k.len;for(const e of nodes)L+=balW(e);
  let need=Math.floor(L/CFG.airEvery),got=comp.filter(k=>have.has(k.id)).length;
  // candidates: the longest links first, farthest from an existing airwell, seeded tie-break
  const cand=comp.filter(k=>!have.has(k.id)&&k.len>=CFG.airMinLink);
  while(got<need&&cand.length){const mids=comp.filter(k=>have.has(k.id)||add.includes(k.id)).map(k=>[(k.ea[0]+k.eb[0])/2,(k.ea[2]+k.eb[2])/2]);
   let best=-1,bs=-1;cand.forEach((k,i)=>{const m=[(k.ea[0]+k.eb[0])/2,(k.ea[2]+k.eb[2])/2];let d=mids.length?1e9:50;for(const q of mids)d=Math.min(d,Math.hypot(q[0]-m[0],q[1]-m[1]));
    const sc=d+k.len*.5+(hash(k.id)%100)/1000;if(sc>bs){bs=sc;best=i}});
   const k=cand.splice(best,1)[0];add.push(k.id);got++}}
 return add}
// ---------- effects of the breeze (small, honest: values for the systems that exist or will) ----------
function effects(b){b=clamp(b==null?1:b,0,1);return{smoke:+(.6+.4*b).toFixed(3),dry:+(.85+.3*b).toFixed(3),summerMood:b>=.75?+((b-.75)*.16).toFixed(3):0}}
return{CFG,frame,segsOf,openCount,airCount,classes,rects,balcRect,distSeg,index,under,around,coverCell,spanOpen,sunLit,breeze,judge,airPlan,effects,hash};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=UWO;
