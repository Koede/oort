// balcony.js - The Hanging Streets, batch 1: balcony sockets on two-storey buildings (design: "The Hanging Streets: Oort's vertical city").
// A finished building with a real upper storey gets ONE balcony on a facade that faces a footpath or a neighbour (never the front-door face).
// It grows like everything else in Oort: a state-based desire (wealth tier, lane crowding, a neighbour across the lane) against a seeded
// per-lot threshold, so no day numbers and a different town every seed. Builders raise it in the support-rule order: corbels and iron brackets,
// then the joists and a lattice deck (planks laid with gaps), then the slatted rail, the door from the upstairs room and painted shutters.
// Pure module: no THREE, no game globals. `const BALC` in the game closure, module.exports under node. Contract for later batches: see
// BALC.record() and modules/balcony.ADOPT.md. Every number is a tuning guess in BALC.CFG.
const BALC=(function(){
'use strict';
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,FH=3.5;
const CFG={
 level:[0,3.4,6.8],   // gallery level heights above the ground-floor datum (L.y + .4). Level 1 is the first Overwalk level.
 datum:.4, sill:.1,   // deck top = L.y + datum + level h + sill (L.y + 3.9 for level 1: the upper storey's threshold, one small step down)
 depth:1.35, wMin:2.4, wMax:3.8, margin:.8, doorClear:.75,
 cost:180, stageCost:[60,70,50],        // dr, paid at the start of each stage (corbels, deck, rail): about 180 in all
 stageDays:[.16,.2,.16],                // game days of WORK HOURS per stage
 maxSites:2,                            // balconies being built at once in the whole town
 minPop:18,                             // the first quiet hour stays quiet: no balconies until the town has this many people (state, not a day)
 base:.05, tierK:.2, crowdK:.5, neighK:.15, crowdScale:55,  // desire = base + tierK*tier/2 + crowdK*crowd + neighK*neighbour
 shiftMin:.06, shiftMax:.10, weatherDays:40                // age tint: a new add-on is 6-10 % fresher than its house and weathers in
};
const STATES=['corbels','deck','rail','done'];
// ---------- hashing (seeded, stable) ----------
function hash(s){s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const h01=s=>hash(s)/4294967296;
const lotKey=L=>L.eid||L.id||((L.name||L.kind||'lot')+'|'+Math.round(L.x)+','+Math.round(L.z));
// ---------- the building ----------
// blueprint() (base.html): a hall's footprint is hw x hd half sizes (L.shape=[0,hw+.95,hd+.95]); local (x,z) maps to world
// (L.x + x*cr + z*sr, L.z - x*sr + z*cr); the door is on local +z. Storeys are FH=3.5 tall from .4: L.wt = .4 + floors*FH.
function dims(L){const s=L.shape;if(L.fp&&!L.fp.round)return{hw:L.fp.hw,hd:L.fp.hd};if(s&&s[0]===0)return{hw:s[1]-.95,hd:s[2]-.95};return null}
function floors(L){if(L.storeys)return L.storeys|0;if(L.realFloor)return 2;if((L.kind==='hall')&&L.wt)return Math.round((L.wt-.4)/FH);return 0}
// a round turret sits on the local (+x,+z) corner when blueprint() added .5 to rad
function turret(L,D){return L.kind==='hall'&&L.rad!=null&&L.rad-(Math.max(D.hw,D.hd)+.8)>.25}
function eligible(L){if(!L||!L.done||L.own||L.noBalcony||L.noEnter)return false;const D=dims(L);if(!D)return false;return floors(L)>=2}
// faces: 0 +z (front door: never), 1 -z (back), 2 +x, 3 -x. Each face: local normal n, tangent t (u axis), half length, wall distance.
const FACES=[{n:[0,1],t:[-1,0]},{n:[0,-1],t:[1,0]},{n:[1,0],t:[0,1]},{n:[-1,0],t:[0,-1]}];
function frame(L,face){const D=dims(L),F=FACES[face],rot=L.rot||0,cr=Math.cos(rot),sr=Math.sin(rot),dist=face<2?D.hd:D.hw,half=face<2?D.hw:D.hd;
 const W=(x,z)=>[L.x+x*cr+z*sr,L.z-x*sr+z*cr],nW=[F.n[0]*cr+F.n[1]*sr,-F.n[0]*sr+F.n[1]*cr],tW=[F.t[0]*cr+F.t[1]*sr,-F.t[0]*sr+F.t[1]*cr];
 // the usable span along the face: margins at both corners, and the turret corner (+x,+z) cut off
 let a=-half+CFG.margin,b=half-CFG.margin;
 if(turret(L,D)){const cut=1.7;if(face===2){b=Math.min(b,half-cut-.2)}if(face===3){a=Math.max(a,-half+cut+.2)}if(face===1){} if(face===0){a=Math.max(a,-half+cut+.2)}}
 // P(u,v,y): u along the face, v out from the wall face, y above L.y -> world [x,y,z]
 const P=(u,v,y)=>{const lx=F.n[0]*(dist+v)+F.t[0]*u,lz=F.n[1]*(dist+v)+F.t[1]*u,w=W(lx,lz);return[w[0],(L.y||0)+y,w[1]]};
 return{face,dist,half,span:[a,b],n:nW,t:tW,ry:Math.atan2(nW[0],nW[1]),P}}
// the deck along a face: as wide as fits (seeded), the door at u=0 always on the deck
function fit(L,face,key){const f=frame(L,face),[a,b]=f.span,dc=CFG.doorClear;if(a>-dc||b<dc)return null;
 const room=b-a;if(room<CFG.wMin)return null;const w=Math.min(CFG.wMax,room,CFG.wMin+(CFG.wMax-CFG.wMin)*(.35+.65*h01(key+'|w')));
 let u=clamp(0,a+w/2,b-w/2);if(u-w/2>-dc||u+w/2<dc)return null;return{face,w:+w.toFixed(2),u:+u.toFixed(2),d:CFG.depth}}
function deckY(L,level){return+((L.y||0)+CFG.datum+CFG.level[level||1]+CFG.sill).toFixed(3)}
// ---------- the record (contract) ----------
// {id, house, level, h, y, x, z, nx, nz, tx, tz, w, d, u, face, state, prog, paid, gate, pub, bornT, shift, look}
//  x,z: world point on the outer wall face at the deck's middle (the socket); the balcony door is at (x,z) - (tx,tz)*u.
//  nx,nz facade outward unit normal; tx,tz unit tangent along the facade; y deck top (world); h level height above the datum.
function record(L,fitd,o){o=o||{};const f=frame(L,fitd.face),lvl=o.level||1,y=deckY(L,lvl),S=f.P(fitd.u,0,0),key=lotKey(L);
 return{id:o.id||('b'+hash(key+'|'+fitd.face).toString(36)),house:key,level:lvl,h:CFG.level[lvl],y:+y.toFixed(3),x:+S[0].toFixed(3),z:+S[2].toFixed(3),
  nx:+f.n[0].toFixed(5),nz:+f.n[1].toFixed(5),tx:+f.t[0].toFixed(5),tz:+f.t[1].toFixed(5),w:fitd.w,d:fitd.d,u:fitd.u,face:fitd.face,
  state:'corbels',prog:0,paid:0,gate:false,pub:true,bornT:null,shift:+(CFG.shiftMin+(CFG.shiftMax-CFG.shiftMin)*h01(key+'|shift')).toFixed(3),look:hash(key+'|look')%3}}
// four deck corners (world x,z), wall side first
function deckPoly(r){const ax=r.x-r.tx*r.w/2,az=r.z-r.tz*r.w/2,bx=r.x+r.tx*r.w/2,bz=r.z+r.tz*r.w/2;return[[ax,az],[bx,bz],[bx+r.nx*r.d,bz+r.nz*r.d],[ax+r.nx*r.d,az+r.nz*r.d]]}
// is (x,z) on the deck? pad shrinks the deck (a .3 m body stays off the rail and the wall)
function onDeck(r,x,z,pad){pad=pad||0;const dx=x-r.x,dz=z-r.z,u=dx*r.tx+dz*r.tz,v=dx*r.nx+dz*r.nz;return Math.abs(u)<=r.w/2-pad&&v>=pad&&v<=r.d-pad}
// the balcony door, seen from the deck: where it is, and where you stand to step through it
function door(r){const x=r.x-r.tx*r.u,z=r.z-r.tz*r.u;return{x,z,y:r.y,nx:r.nx,nz:r.nz,h:Math.atan2(r.nx,r.nz),w:1.05}}
// ---------- desire: seeded chance rising with wealth tier and lane crowding ----------
// ctx: tread(x,z) footpath wear at a point; lots (all lots); tier(L) 0..2; seed
function faceScore(L,face,ctx){const f=frame(L,face);let s=0,n=0;for(const v of[2,3.5,5,6.5])for(const u of[-2,0,2]){const p=f.P(u,v,0);s+=ctx.tread?(+ctx.tread(p[0],p[2])||0):0;n++}
 const crowd=clamp(s/n/CFG.crowdScale,0,1);let neigh=0;const c=f.P(0,0,0);
 for(const Q of(ctx.lots||[])){if(Q===L||!Q.done)continue;const dx=Q.x-c[0],dz=Q.z-c[2],d=Math.hypot(dx,dz);if(d<3||d>13)continue;if((dx*f.n[0]+dz*f.n[1])/d>.64){neigh=1;break}}
 return{crowd,neigh}}
function desire(L,ctx){ctx=ctx||{};let best=null;const key=lotKey(L),tier=clamp(ctx.tier?(+ctx.tier(L)||0):1,0,2);
 for(const face of[1,2,3]){const ft=fit(L,face,key+'|'+face);if(!ft)continue;if(ctx.clear&&!ctx.clear(L,ft))continue;const sc=faceScore(L,face,ctx),d=CFG.base+CFG.tierK*tier/2+CFG.crowdK*sc.crowd+CFG.neighK*sc.neigh,
  pick=d+.08*sc.crowd+.04*h01(key+'|pick'+face);if(!best||pick>best.pick)best={face,fit:ft,d,pick,crowd:sc.crowd,neigh:sc.neigh,tier}}
 if(!best)return null;best.u=h01(String(ctx.seed||'')+'|'+key+'|balc');best.want=best.d>=best.u;return best}
// ---------- the pieces (support rule: corbels, then deck, then rail) ----------
// Each piece: {st (stage 0..2), c colour, x,y,z (world centre), sx,sy,sz, ry,rx,rz, g (1 glows), sc (scaffold: only while building)}
const COL={timber:0x8a6a47,fresh:0x9c7852,dark:0x5a4030,iron:0x34343a,stone:0xc9bfa8,plank:0x9a7a55,door:0x5a3d24,frame:0x6b4a30};
const SHUT={stone:[0x47607e,0x55707a,0x6a5a7a],whitewash:[0x5f8fb8,0x3f6f8f,0x7a9ab0],timber:[0x8a3b2e,0x6b4a2e,0x4f6a4a]};
function mix(c,k){const r=c>>16&255,g=c>>8&255,b=c&255,f=v=>clamp(Math.round(v*k),0,255);return(f(r)<<16)|(f(g)<<8)|f(b)}
function toward(c,t,k){const a=[c>>16&255,c>>8&255,c&255],b=[t>>16&255,t>>8&255,t&255],o=a.map((v,i)=>Math.round(v+(b[i]-v)*k));return(o[0]<<16)|(o[1]<<8)|o[2]}
// age: 0 new .. 1 weathered. A new add-on is r.shift brighter and warmer than the house; it greys toward the house's own timber as it ages.
function tintOf(c,r,age){const k=1+(r.shift||.08)*(1-clamp(age||0,0,1));return mix(toward(c,0x8a8478,.12*clamp(age||0,0,1)),k)}
function pieces(L,r,o){o=o||{};const f=frame(L,r.face),Y=r.y-(L.y||0),w=r.w,d=r.d,u0=r.u,out=[],age=o.age||0,dist=L.district||'whitewash',
 T=c=>tintOf(c,r,age),ry=f.ry,
 add=(st,c,u,v,y,su,sy,sv,extra)=>{const p=f.P(u0+u,v,y),q={st,c,x:p[0],y:p[1],z:p[2],sx:su,sy,sz:sv,ry,rx:0,rz:0};if(extra)Object.assign(q,extra);out.push(q);return q};
 const stoneCorbel=dist==='stone',nC=Math.max(2,Math.round(w/1.25)+1);
 // stage 0: carved corbels (three stepped blocks) and an iron bracket under each, plus the door cut into the upper storey
 for(let i=0;i<nC;i++){const u=-w/2+.18+(w-.36)*i/(nC-1),cc=T(stoneCorbel?COL.stone:COL.dark);
  add(0,cc,u,.42,Y-.3,.2,.2,.84);add(0,cc,u,.28,Y-.52,.19,.24,.56);add(0,cc,u,.16,Y-.78,.18,.28,.32);
  const L1=Math.hypot(.95,1.05);add(0,COL.iron,u+.12*(i%2?1:-1)*0,.5,Y-.78,.05,.05,L1,{rx:-Math.atan2(1.05,.95)})}
 add(0,T(COL.frame),-u0-.62,.04,Y+1.15,.12,2.4,.12);add(0,T(COL.frame),-u0+.62,.04,Y+1.15,.12,2.4,.12);add(0,T(COL.frame),-u0,.05,Y+2.38,1.4,.14,.16);
 add(0,COL.door,-u0,.03,Y+1.12,1.1,2.26,.08);add(0,COL.iron,-u0+.36,.08,Y+1.1,.05,.18,.05);
 // stage 1: joists on the corbels, a wall plate and an edge beam, then deck planks parallel to the wall with gaps between them (lattice)
 for(let i=0;i<nC;i++){const u=-w/2+.18+(w-.36)*i/(nC-1);add(1,T(COL.timber),u,d/2,Y-.12,.12,.14,d)}
 add(1,T(COL.timber),0,.08,Y-.1,w,.12,.12);add(1,T(COL.timber),0,d-.06,Y-.12,w+.04,.16,.12);
 const pw=.15,gap=.045,nP=Math.floor((d-.02)/(pw+gap));for(let i=0;i<nP;i++){const v=.02+pw/2+i*(pw+gap);add(1,T(i%3===1?COL.fresh:COL.plank),0,v,Y-.025,w-.02,.05,pw)}
 // stage 2: posts, slatted rail (front and both ends), handrail; painted shutters each side of the door; a lantern by the door
 const pc=T(COL.timber),H=1.02;
 const posts=[[-w/2+.05,d-.06],[w/2-.05,d-.06]];for(let k=1;k<Math.round(w/1.3);k++)posts.push([-w/2+w*k/Math.round(w/1.3),d-.06]);posts.push([-w/2+.05,.08],[w/2-.05,.08]);
 for(const[u,v]of posts)add(2,pc,u,v,Y+H/2,.09,H,.09);
 add(2,pc,0,d-.06,Y+H,w+.06,.07,.11);for(const s of[-1,1])add(2,pc,s*(w/2-.05),d/2,Y+H,.11,.07,d);
 add(2,pc,0,d-.06,Y+.12,w,.05,.07);for(const s of[-1,1])add(2,pc,s*(w/2-.05),d/2,Y+.12,.07,.05,d);
 const sl=.035,sg=.13;for(let u=-w/2+.15;u<w/2-.1;u+=sg)add(2,T(COL.plank),u,d-.06,Y+.57,sl,.86,sl);
 for(const s of[-1,1])for(let v=.2;v<d-.12;v+=sg)add(2,T(COL.plank),s*(w/2-.05),v,Y+.57,sl,.86,sl);
 const sh=SHUT[dist]||SHUT.whitewash,scol=sh[r.look%sh.length];
 for(const s of[-1,1]){add(2,scol,-u0+s*.9,.06,Y+1.15,.4,2.0,.05);for(const y of[.45,1.15,1.85])add(2,mix(scol,.8),-u0+s*.9,.09,Y+y,.34,.05,.03)}
 add(2,COL.iron,-u0,.2,Y+2.84,.04,.04,.36);add(2,COL.iron,-u0,.36,Y+2.74,.03,.2,.03);add(2,0xffc86a,-u0,.36,Y+2.54,.18,.24,.18,{g:1});
 // scaffold while building: two poles from the ground to the deck at the outer corners, a ledger and a plank (taken away when done)
 if(o.scaffold){const gy=o.groundY!=null?o.groundY-(L.y||0):0,hh=Y+1.2-gy;for(const s of[-1,1])add(-1,0x7d5f3f,s*(w/2+.15),d+.35,gy+hh/2,.12,hh,.12,{sc:1});
  add(-1,0x7d5f3f,0,d+.35,Y-.95,w+.5,.08,.08,{sc:1});add(-1,0x7d5f3f,0,d+.25,Y-.9,w+.3,.05,.32,{sc:1})}
 return out}
// how many pieces of a stage are set at progress p (0..1): brick by brick, so the support rule shows: nothing of stage n+1 before n is whole
function shown(all,r){const st=STATES.indexOf(r.state);if(st>=3)return all.filter(p=>!p.sc);const out=[];for(const p of all){if(p.sc){out.push(p);continue}if(p.st<st)out.push(p)}
 const cur=all.filter(p=>p.st===st&&!p.sc),k=Math.floor(cur.length*clamp(r.prog||0,0,1));for(let i=0;i<k;i++)out.push(cur[i]);return out}
// ---------- the town-level state ----------
function make(o){o=o||{};const S={list:[],seed:o.seed||'',T:0};
 // dawn: pick new sites (state-based), max CFG.maxSites building at once. ctx as desire() plus pay(L,amount)->bool
 S.dawn=function(lots,ctx){ctx=Object.assign({seed:S.seed},ctx||{});const started=[];const have=new Set(S.list.map(r=>r.house));
  if(ctx.pop!=null&&ctx.pop<CFG.minPop)return started;let busy=S.list.filter(r=>r.state!=='done').length;if(busy>=CFG.maxSites)return started;const cand=[];
  for(const L of lots){if(!eligible(L))continue;const k=lotKey(L);if(have.has(k))continue;const d=desire(L,ctx);if(d&&d.want)cand.push({L,d})}
  cand.sort((a,b)=>(b.d.d-b.d.u)-(a.d.d-a.d.u)||(a.L.x-b.L.x));
  for(const c of cand){if(busy>=CFG.maxSites)break;if(ctx.pay&&!ctx.pay(c.L,CFG.stageCost[0],0))continue;const r=record(c.L,c.d.fit);r.paid=CFG.stageCost[0];r.why={tier:c.d.tier,crowd:+c.d.crowd.toFixed(2),neigh:c.d.neigh,d:+c.d.d.toFixed(2),u:+c.d.u.toFixed(2)};S.list.push(r);started.push(r);busy++}
  return started};
 // work: advance building balconies. days = game days of work time passed. pay(L,amount,stage) for the next stage; L by house key via find(key).
 S.work=function(days,find,pay){const ev=[];for(const r of S.list){if(r.state==='done')continue;const st=STATES.indexOf(r.state);r.prog+=days/CFG.stageDays[st];
   if(r.prog>=1){if(st===2){r.state='done';r.prog=1;r.bornT=S.T;ev.push({r,done:true});continue}
    const L=find?find(r.house):null;if(pay&&L&&!pay(L,CFG.stageCost[st+1],st+1)){r.prog=1;r.hold=1;continue}r.hold=0;r.paid+=CFG.stageCost[st+1];r.state=STATES[st+1];r.prog=0;ev.push({r,stage:st+1})}}
  return ev};
 S.ground=function(x,z,t){for(const r of S.list)if(r.state==='done'&&onDeck(r,x,z,.05))t(r.y)};
 S.at=function(x,z,y){for(const r of S.list)if(r.state==='done'&&Math.abs(y-r.y)<.35&&onDeck(r,x,z,-.6))return r;return null};
 S.save=()=>({v:1,T:S.T,list:S.list.map(r=>Object.assign({},r))});
 S.load=d=>{S.list=[];if(!d||typeof d!=='object'||!Array.isArray(d.list))return false;S.T=+d.T||0;for(const r of d.list){if(!r||!r.house||STATES.indexOf(r.state)<0)continue;S.list.push(Object.assign({},r))}return true};
 S.byHouse=k=>S.list.find(r=>r.house===k)||null;
 // a commissioned balcony (the player's house, a business thread): same record, same build order, no desire check
 S.request=function(L,opts){opts=opts||{};if(!eligible(L)&&!opts.force)return null;const k=lotKey(L);if(S.byHouse(k))return null;
  const faces=opts.face!=null?[opts.face]:[1,2,3];for(const f of faces){const ft=fit(L,f,k+'|'+f);if(ft){const r=record(L,ft);if(opts.pay&&!opts.pay(L,CFG.stageCost[0],0))return null;r.paid=CFG.stageCost[0];r.commissioned=true;S.list.push(r);return r}}return null};
 return S}
return{CFG,STATES,hash,h01,lotKey,dims,floors,turret,eligible,frame,fit,deckY,record,deckPoly,onDeck,door,faceScore,desire,pieces,shown,tintOf,make,COL,SHUT}})();
if(typeof module!=='undefined')module.exports=BALC;
