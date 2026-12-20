// balcony.js - The Hanging Streets, batch 1 (balcony sockets) and batch 7 (five floors, houses and shops, towers).
// Design: "The Hanging Streets: Oort's vertical city". A finished building gets balconies on facades that face a footpath or a neighbour
// (never the front-door face), one per Overwalk level it can carry:
//  - a two-storey hall: level 1 off the upstairs room (a door), and a loft deck on a gable end at the level of its eaves;
//  - a one-storey house or shop (Forest, 3 Dec: houses AND shops get balconies): a loft deck on a gable end at level 1;
//  - a round tower (3 to 7 storeys): a balcony off each storey above the ground floor, level 1 up to level 5;
// Floors 3 to 5 hang on tall buildings: towers today, and houses and shops as they grow taller storeys (Forest, 3 Dec: "houses grow taller
// first", separate work). This module reads the storey count from L.storeys or L.wt, so a taller house carries more levels on its own.
// It grows like everything else in Oort: a state-based desire (wealth tier, lane crowding, a neighbour across the lane) against a seeded
// per-lot threshold; each level above the first also needs the level below to be dense nearby and more people in town. No day numbers.
// Builders raise it in the support-rule order: corbels, then the joists and a lattice deck, then the rail.
// Pure module: no THREE, no game globals. `const BALC` in the game closure, module.exports under node. Contract: BALC.record() and
// modules/balcony.ADOPT.md. Every number is a tuning guess in BALC.CFG.
const BALC=(function(){
'use strict';
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,FH=3.5;
const CFG={
 level:[0,3.4,6.8,10.2,13.6,17],   // gallery level heights above the ground-floor datum (L.y + .4); level 1 is the first Overwalk level
 maxLevel:5,                        // Forest, 3 Dec: a third, fourth and fifth floor, growing into a sprawling network
 datum:.4, sill:.1,   // deck top = L.y + datum + level h + sill (L.y + 3.9 for level 1: the upper storey's threshold, one small step down)
 depth:1.35, wMin:2.4, wMax:3.8, margin:.8, doorClear:.75,
 roundSpan:1.55,                    // a round tower's deck reaches this far each side of its door (the wall curves away behind the ends)
 cost:180, stageCost:[60,70,50],        // dr, paid at the start of each stage (corbels, deck, rail): about 180 in all
 stageDays:[.16,.2,.16],                // game days of WORK HOURS per stage
 maxSites:2,                            // balconies being built at once in the whole town
 minPop:18,                             // the first quiet hour stays quiet: no balconies until the town has this many people (state, not a day)
 levelPop:[0,18,34,55,80,110],          // people in town before a deck of each level may start (state, not a day)
 quotaPer:4,                          // catch-up floor: a level keeps at least one deck per this many finished eligible houses, whatever each house's seeded threshold says (state, not a day)
 denseR:24, denseN:3,                   // level L >= 2 needs denseN finished decks of level L-1 within denseR m (and the game's own dense() test)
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
// A tower or the great tower is round: L.shape=[1,r+.95], wall radius r, door on local +z, storeys the same height.
// A hall's roof pitches toward +z and -z; the +x and -x ends are gables (the wall goes on up to the ridge).
function dims(L){const s=L.shape;if(L.fp&&!L.fp.round)return{hw:L.fp.hw,hd:L.fp.hd};if(s&&s[0]===0)return{hw:s[1]-.95,hd:s[2]-.95};
 if(s&&s[0]===1&&(L.kind==='tower'||L.kind==='great'))return{round:true,r:s[1]-.95};return null}
function floors(L){if(L.storeys)return L.storeys|0;if(L.realFloor)return 2;if((L.kind==='hall'||L.kind==='tower'||L.kind==='great'||L.kind==='dome')&&L.wt)return Math.round((L.wt-.4)/FH);return 0}
// a round turret sits on the local (+x,+z) corner when blueprint() added .5 to rad
function turret(L,D){return L.kind==='hall'&&!D.round&&L.rad!=null&&L.rad-(Math.max(D.hw,D.hd)+.8)>.25}
// some towers carry a stone ring gallery under their top storey: no balcony of ours at that height
// (the game frees L.ps when a lot is finished, so the glue reads it while the tower is still going up; unknown means "assume a ring")
function ringAt(L){if(L._ringLv!==undefined)return L._ringLv;const f=floors(L);if(!Array.isArray(L.ps))return f-1;let lv=0;const yb=(L.y||0)+.4+(f-1)*FH-.05;
 for(const p of L.ps)if(p&&p.ph===3&&Math.abs(p.y-yb)<.03&&Math.abs(p.sy-.2)<.01){lv=f-1;break}L._ringLv=lv;return lv}
// how a lot carries a deck of level lv: 'door' (off a storey above the ground floor), 'loft' (a gable end at the eaves), or null
function host(L,lv){const D=dims(L),f=floors(L);if(!D||!f||lv<1||lv>CFG.maxLevel)return null;
 if(D.round){if(lv<=f-1&&lv!==ringAt(L))return'door';return null}
 if(lv<=f-1)return'door';if(lv===f&&L.kind==='hall')return'loft';return null}
function levels(L){const out=[];for(let lv=1;lv<=CFG.maxLevel;lv++)if(host(L,lv))out.push(lv);return out}
function eligible(L,lv){if(!L||!L.done||L.own||L.noBalcony||L.noEnter)return false;return!!host(L,lv||1)}
// faces: 0 +z (front door: never), 1 -z (back), 2 +x, 3 -x (the gables). Round towers: faces 10+k at angle k*PI/4 round from +z (k 2..6).
const FACES=[{n:[0,1],t:[-1,0]},{n:[0,-1],t:[1,0]},{n:[1,0],t:[0,1]},{n:[-1,0],t:[0,-1]}];
const ROUNDF=[12,13,14,15,16];
function faceDef(face){if(face>=10){const a=(face-10)*PI/4,n=[Math.sin(a),Math.cos(a)];return{n,t:[-n[1],n[0]]}}return FACES[face]}
function facesFor(L,lv){const h=host(L,lv);if(!h)return[];const D=dims(L);if(D.round)return ROUNDF;return h==='loft'?[2,3]:[1,2,3]}
// taller houses (modules/tall.js) jetty each storey above the ground floor out by L.jetty per side: a deck on level lv sits on storey lv+1
// (or on the top storey's gable for a loft), so its wall is min(lv, floors-1) jetties out
const jettyOf=(L,lv)=>(+L.jetty||0)*Math.max(0,Math.min(lv||1,floors(L)-1));
function frame(L,face,lv){const D=dims(L),F=faceDef(face),rot=L.rot||0,cr=Math.cos(rot),sr=Math.sin(rot),round=!!D.round,
 dist=(round?D.r:face<2?D.hd:D.hw)+(round?0:jettyOf(L,lv)),half=round?CFG.roundSpan+CFG.margin:face<2?D.hw:D.hd;
 const W=(x,z)=>[L.x+x*cr+z*sr,L.z-x*sr+z*cr],nW=[F.n[0]*cr+F.n[1]*sr,-F.n[0]*sr+F.n[1]*cr],tW=[F.t[0]*cr+F.t[1]*sr,-F.t[0]*sr+F.t[1]*cr];
 // the usable span along the face: margins at both corners, and the turret corner (+x,+z) cut off
 let a=-half+CFG.margin,b=half-CFG.margin;
 if(!round&&turret(L,D)){const cut=1.7;if(face===2){b=Math.min(b,half-cut-.2)}if(face===3){a=Math.max(a,-half+cut+.2)}if(face===0){a=Math.max(a,-half+cut+.2)}}
 // P(u,v,y): u along the face, v out from the wall face, y above L.y -> world [x,y,z]
 const P=(u,v,y)=>{const lx=F.n[0]*(dist+v)+F.t[0]*u,lz=F.n[1]*(dist+v)+F.t[1]*u,w=W(lx,lz);return[w[0],(L.y||0)+y,w[1]]};
 // wall(u): how far the wall face is behind the flat deck line at u (0 on a flat wall; a round wall curves away)
 const wall=u=>round?-(D.r-Math.sqrt(Math.max(0,D.r*D.r-u*u))):0;
 return{face,dist,half,span:[a,b],n:nW,t:tW,ry:Math.atan2(nW[0],nW[1]),P,round,wall}}
// the deck along a face: as wide as fits (seeded), the door at u=0 always on the deck
function fit(L,face,key,lv){lv=lv||1;const f=frame(L,face,lv),[a,b]=f.span,dc=CFG.doorClear;if(a>-dc||b<dc)return null;
 const room=b-a;if(room<CFG.wMin-(f.round?.2:0))return null;const wMin=Math.min(CFG.wMin,room),w=Math.min(CFG.wMax,room,wMin+(CFG.wMax-wMin)*(.35+.65*h01(key+'|w')));
 let u=clamp(0,a+w/2,b-w/2);if(u-w/2>-dc||u+w/2<dc)return null;return{face,w:+w.toFixed(2),u:+u.toFixed(2),d:CFG.depth,level:lv,host:host(L,lv)||'door'}}
function deckY(L,level){return+((L.y||0)+CFG.datum+CFG.level[level||1]+CFG.sill).toFixed(3)}
// ---------- the record (contract) ----------
// {id, house, level, h, y, x, z, nx, nz, tx, tz, w, d, u, face, host, state, prog, paid, gate, pub, bornT, shift, look}
//  x,z: world point on the outer wall face at the deck's middle (the socket); the balcony door is at (x,z) - (tx,tz)*u.
//  nx,nz facade outward unit normal; tx,tz unit tangent along the facade; y deck top (world); h level height above the datum.
//  host: 'door' (off a storey above the ground floor) | 'loft' (a gable end at the eaves).
const idOf=(key,face,lv)=>'b'+hash(key+'|'+face+(lv>1?'|L'+lv:'')).toString(36);
function record(L,fitd,o){o=o||{};const lvl=o.level||fitd.level||1,f=frame(L,fitd.face,lvl),y=deckY(L,lvl),S=f.P(fitd.u,0,0),key=lotKey(L);
 return{id:o.id||idOf(key,fitd.face,lvl),house:key,level:lvl,h:CFG.level[lvl],y:+y.toFixed(3),x:+S[0].toFixed(3),z:+S[2].toFixed(3),
  nx:+f.n[0].toFixed(5),nz:+f.n[1].toFixed(5),tx:+f.t[0].toFixed(5),tz:+f.t[1].toFixed(5),w:fitd.w,d:fitd.d,u:fitd.u,face:fitd.face,host:fitd.host||'door',
  state:'corbels',prog:0,paid:0,gate:false,pub:true,bornT:null,shift:+(CFG.shiftMin+(CFG.shiftMax-CFG.shiftMin)*h01(key+'|shift'+(lvl>1?lvl:''))).toFixed(3),look:hash(key+'|look')%3}}
// four deck corners (world x,z), wall side first
function deckPoly(r){const ax=r.x-r.tx*r.w/2,az=r.z-r.tz*r.w/2,bx=r.x+r.tx*r.w/2,bz=r.z+r.tz*r.w/2;return[[ax,az],[bx,bz],[bx+r.nx*r.d,bz+r.nz*r.d],[ax+r.nx*r.d,az+r.nz*r.d]]}
// is (x,z) on the deck? pad shrinks the deck (a .3 m body stays off the rail and the wall)
function onDeck(r,x,z,pad){pad=pad||0;const dx=x-r.x,dz=z-r.z,u=dx*r.tx+dz*r.tz,v=dx*r.nx+dz*r.nz;return Math.abs(u)<=r.w/2-pad&&v>=pad&&v<=r.d-pad}
// the balcony door, seen from the deck: where it is, and where you stand to step through it
function door(r){const x=r.x-r.tx*r.u,z=r.z-r.tz*r.u;return{x,z,y:r.y,nx:r.nx,nz:r.nz,h:Math.atan2(r.nx,r.nz),w:1.05,loft:r.host==='loft'}}
// ---------- desire: seeded chance rising with wealth tier and lane crowding ----------
// ctx: tread(x,z) footpath wear at a point; lots (all lots); tier(L) 0..2; seed
function faceScore(L,face,ctx){const f=frame(L,face);let s=0,n=0;for(const v of[2,3.5,5,6.5])for(const u of[-2,0,2]){const p=f.P(u,v,0);s+=ctx.tread?(+ctx.tread(p[0],p[2])||0):0;n++}
 const crowd=clamp(s/n/CFG.crowdScale,0,1);let neigh=0;const c=f.P(0,0,0);
 for(const Q of(ctx.lots||[])){if(Q===L||!Q.done)continue;const dx=Q.x-c[0],dz=Q.z-c[2],d=Math.hypot(dx,dz);if(d<3||d>13)continue;if((dx*f.n[0]+dz*f.n[1])/d>.64){neigh=1;break}}
 return{crowd,neigh}}
// desire(L, ctx, lv): the best face for a level-lv deck on this lot and whether its seeded threshold is met. ctx.taken(L,face,lv) skips faces in use.
function desire(L,ctx,lv){ctx=ctx||{};lv=lv||1;let best=null;const key=lotKey(L),tier=clamp(ctx.tier?(+ctx.tier(L)||0):1,0,2),sk=lv>1?'|L'+lv:'';
 for(const face of facesFor(L,lv)){if(ctx.taken&&ctx.taken(L,face,lv))continue;const ft=fit(L,face,key+'|'+face,lv);if(!ft)continue;if(ctx.clear&&!ctx.clear(L,ft))continue;const sc=faceScore(L,face,ctx),d=CFG.base+CFG.tierK*tier/2+CFG.crowdK*sc.crowd+CFG.neighK*sc.neigh,
  pick=d+.08*sc.crowd+.04*h01(key+'|pick'+face+sk);if(!best||pick>best.pick)best={face,fit:ft,d,pick,crowd:sc.crowd,neigh:sc.neigh,tier,level:lv}}
 if(!best)return null;best.u=h01(String(ctx.seed||'')+'|'+key+'|balc'+sk);best.want=best.d>=best.u;return best}
// is level lv dense enough near (x,z) for a deck of that level? level 1 always; level L needs denseN finished decks of L-1 within denseR, and ctx.dense if given
function denseNear(list,lv,x,z,ctx){if(lv<=1)return true;let n=0;for(const r of list)if(r.state==='done'&&r.level===lv-1&&Math.hypot(r.x-x,r.z-z)<CFG.denseR)n++;
 if(n<CFG.denseN)return false;return ctx&&ctx.dense?!!ctx.dense(lv,x,z):true}
// ---------- the pieces (support rule: corbels, then deck, then rail) ----------
// Each piece: {st (stage 0..2), c colour, x,y,z (world centre), sx,sy,sz, ry,rx,rz, g (1 glows), sc (scaffold: only while building)}
const COL={timber:0x8a6a47,fresh:0x9c7852,dark:0x5a4030,iron:0x34343a,stone:0xc9bfa8,plank:0x9a7a55,door:0x5a3d24,frame:0x6b4a30};
const SHUT={stone:[0x47607e,0x55707a,0x6a5a7a],whitewash:[0x5f8fb8,0x3f6f8f,0x7a9ab0],timber:[0x8a3b2e,0x6b4a2e,0x4f6a4a]};
function mix(c,k){const r=c>>16&255,g=c>>8&255,b=c&255,f=v=>clamp(Math.round(v*k),0,255);return(f(r)<<16)|(f(g)<<8)|f(b)}
function toward(c,t,k){const a=[c>>16&255,c>>8&255,c&255],b=[t>>16&255,t>>8&255,t&255],o=a.map((v,i)=>Math.round(v+(b[i]-v)*k));return(o[0]<<16)|(o[1]<<8)|o[2]}
// age: 0 new .. 1 weathered. A new add-on is r.shift brighter and warmer than the house; it greys toward the house's own timber as it ages.
function tintOf(c,r,age){const k=1+(r.shift||.08)*(1-clamp(age||0,0,1));return mix(toward(c,0x8a8478,.12*clamp(age||0,0,1)),k)}
// o: {age, scaffold, groundY (scaffold foot)}
function pieces(L,r,o){o=o||{};const f=frame(L,r.face,r.level),Y=r.y-(L.y||0),w=r.w,d=r.d,u0=r.u,out=[],age=o.age||0,dist=L.district||'whitewash',
 T=c=>tintOf(c,r,age),ry=f.ry,hostK=r.host||'door',loft=hostK==='loft',wv=f.wall,
 add=(st,c,u,v,y,su,sy,sv,extra)=>{const p=f.P(u0+u,v,y),q={st,c,x:p[0],y:p[1],z:p[2],sx:su,sy,sz:sv,ry,rx:0,rz:0};if(extra)Object.assign(q,extra);out.push(q);return q};
 const stoneCorbel=dist==='stone',nC=Math.max(2,Math.round(w/1.25)+1);
 // stage 0: carved corbels (three stepped blocks) and an iron bracket under each, plus the door cut into the upper storey (or the gable, for a loft)
 for(let i=0;i<nC;i++){const u=-w/2+.18+(w-.36)*i/(nC-1),cc=T(stoneCorbel?COL.stone:COL.dark),wb=wv(u0+u);
  add(0,cc,u,.42+wb,Y-.3,.2,.2,.84);add(0,cc,u,.28+wb,Y-.52,.19,.24,.56);add(0,cc,u,.16+wb,Y-.78,.18,.28,.32);
  const L1=Math.hypot(.95,1.05);add(0,COL.iron,u,.5+wb,Y-.78,.05,.05,L1,{rx:-Math.atan2(1.05,.95)})}
 const dh=loft?1.8:2.26,fh=dh+.14;
 add(0,T(COL.frame),-u0-.62,.04,Y+fh/2-.05,.12,fh,.12);add(0,T(COL.frame),-u0+.62,.04,Y+fh/2-.05,.12,fh,.12);add(0,T(COL.frame),-u0,.05,Y+fh-.02,1.4,.14,.16);
 add(0,COL.door,-u0,.03,Y+dh/2,1.1,dh,.08);add(0,COL.iron,-u0+.36,.08,Y+dh/2-.02,.05,.18,.05)
 // stage 1: joists on the corbels, a wall plate and an edge beam, then deck planks parallel to the wall with gaps between them (lattice)
 for(let i=0;i<nC;i++){const u=-w/2+.18+(w-.36)*i/(nC-1);add(1,T(COL.timber),u,d/2,Y-.12,.12,.14,d)}
 add(1,T(COL.timber),0,.08,Y-.1,w,.12,.12);add(1,T(COL.timber),0,d-.06,Y-.12,w+.04,.16,.12);
 const pw=.15,gap=.045,nP=Math.floor((d-.02)/(pw+gap));for(let i=0;i<nP;i++){const v=.02+pw/2+i*(pw+gap);add(1,T(i%3===1?COL.fresh:COL.plank),0,v,Y-.025,w-.02,.05,pw)}
 // stage 2: posts, slatted rail (front and both ends), handrail; shutters each side of the door; a lantern by the door (on the rail post for a loft)
 const pc=T(COL.timber),H=1.02;
 const posts=[[-w/2+.05,d-.06],[w/2-.05,d-.06]];for(let k=1;k<Math.round(w/1.3);k++)posts.push([-w/2+w*k/Math.round(w/1.3),d-.06]);posts.push([-w/2+.05,.08],[w/2-.05,.08]);
 for(const[u,v]of posts)add(2,pc,u,v,Y+H/2,.09,H,.09);
 add(2,pc,0,d-.06,Y+H,w+.06,.07,.11);for(const s of[-1,1])add(2,pc,s*(w/2-.05),d/2,Y+H,.11,.07,d);
 add(2,pc,0,d-.06,Y+.12,w,.05,.07);for(const s of[-1,1])add(2,pc,s*(w/2-.05),d/2,Y+.12,.07,.05,d);
 const sl=.035,sg=.13;for(let u=-w/2+.15;u<w/2-.1;u+=sg)add(2,T(COL.plank),u,d-.06,Y+.57,sl,.86,sl);
 for(const s of[-1,1])for(let v=.2;v<d-.12;v+=sg)add(2,T(COL.plank),s*(w/2-.05),v,Y+.57,sl,.86,sl);
 {const sh=SHUT[dist]||SHUT.whitewash,scol=sh[r.look%sh.length],shH=loft?1.35:2.0,shY=loft?.15+shH/2:1.15;
  for(const s of[-1,1]){const wb=wv(u0-u0+s*.9);add(2,scol,-u0+s*.9,.06+wb,Y+shY,.4,shH,.05);for(const y of(loft?[.4,.95,1.4]:[.45,1.15,1.85]))add(2,mix(scol,.8),-u0+s*.9,.09+wb,Y+y,.34,.05,.03)}
  if(loft){add(2,COL.iron,w/2-.05,d-.06,Y+H+.25,.04,.5,.04);add(2,0xffc86a,w/2-.05,d-.06,Y+H+.62,.16,.22,.16,{g:1})}
  else{add(2,COL.iron,-u0,.2,Y+2.84,.04,.04,.36);add(2,COL.iron,-u0,.36,Y+2.74,.03,.2,.03);add(2,0xffc86a,-u0,.36,Y+2.54,.18,.24,.18,{g:1})}}
 // scaffold while building: two poles from the ground to the deck at the outer corners, a ledger and a plank (taken away when done)
 if(o.scaffold){const gy=o.groundY!=null?o.groundY-(L.y||0):0,hh=Y+1.2-gy;for(const s of[-1,1])add(-1,0x7d5f3f,s*(w/2+.15),d+.35,gy+hh/2,.12,hh,.12,{sc:1});
  add(-1,0x7d5f3f,0,d+.35,Y-.95,w+.5,.08,.08,{sc:1});add(-1,0x7d5f3f,0,d+.25,Y-.9,w+.3,.05,.32,{sc:1})}
 return out}
// how many pieces of a stage are set at progress p (0..1): brick by brick, so the support rule shows: nothing of stage n+1 before n is whole
function shown(all,r){const st=STATES.indexOf(r.state);if(st>=3)return all.filter(p=>!p.sc);const out=[];for(const p of all){if(p.sc){out.push(p);continue}if(p.st<st)out.push(p)}
 const cur=all.filter(p=>p.st===st&&!p.sc),k=Math.floor(cur.length*clamp(r.prog||0,0,1));for(let i=0;i<k;i++)out.push(cur[i]);return out}
// ---------- the town-level state ----------
const costOf=()=>CFG.stageCost;
function make(o){o=o||{};const S={list:[],seed:o.seed||'',T:0};
 const keyOf=(k,lv)=>k+'#'+lv;
 // dawn: pick new sites (state-based), max CFG.maxSites building at once. ctx as desire() plus pay(L,amount)->bool, pop, dense(lv,x,z)
 S.dawn=function(lots,ctx){ctx=Object.assign({seed:S.seed},ctx||{});const started=[];const have=new Set(S.list.map(r=>keyOf(r.house,r.level))),faces=new Set(S.list.map(r=>r.house+'|'+r.face+'|'+r.level));
  if(ctx.pop!=null&&ctx.pop<CFG.minPop)return started;let busy=S.list.filter(r=>r.state!=='done').length;if(busy>=CFG.maxSites)return started;const cand=[];
  const popOk=lv=>ctx.pop==null||ctx.pop>=(CFG.levelPop[lv]||1e9);const elig={},had={};for(const r of S.list)had[r.level]=(had[r.level]||0)+1;
  const dctx=Object.assign({},ctx,{taken:(L,face,lv)=>faces.has(lotKey(L)+'|'+face+'|'+lv)});
  for(const L of lots){if(!L||!L.done)continue;const k=lotKey(L);
   for(const lv of levels(L)){if(!popOk(lv)||!eligible(L,lv))continue;elig[lv]=(elig[lv]||0)+1;if(have.has(keyOf(k,lv)))continue;const d=desire(L,dctx,lv);if(!d)continue;
    const c=d.fit&&frame(L,d.face,lv).P(d.fit.u,0,0);if(lv>1&&!denseNear(S.list,lv,c[0],c[2],ctx))continue;cand.push({L,d,lv})}}
  cand.sort((a,b)=>a.lv-b.lv||(b.d.want?1:0)-(a.d.want?1:0)||(b.d.d-b.d.u)-(a.d.d-a.d.u)||(a.L.x-b.L.x));
  for(const c of cand){if(busy>=CFG.maxSites)break;const k=keyOf(lotKey(c.L),c.lv);if(have.has(k))continue;
   if(!c.d.want&&!(CFG.quotaPer>0&&Math.floor((elig[c.lv]||0)/CFG.quotaPer)>(had[c.lv]||0)))continue;
   const r=record(c.L,c.d.fit,{level:c.lv}),cost=costOf(r);if(ctx.pay&&!ctx.pay(c.L,cost[0],0,r))continue;r.paid=cost[0];
   r.why={tier:c.d.tier,crowd:+(c.d.crowd||0).toFixed(2),neigh:c.d.neigh,d:+c.d.d.toFixed(2),u:+c.d.u.toFixed(2),level:c.lv,host:r.host};S.list.push(r);started.push(r);busy++;
   have.add(k);had[c.lv]=(had[c.lv]||0)+1;faces.add(r.house+'|'+r.face+'|'+r.level)}
  return started};
 // work: advance building balconies. days = game days of work time passed. pay(L,amount,stage,r) for the next stage; L by house key via find(key).
 S.work=function(days,find,pay){const ev=[];for(const r of S.list){if(r.state==='done')continue;const st=STATES.indexOf(r.state);r.prog+=days/CFG.stageDays[st];
   if(r.prog>=1){if(st===2){r.state='done';r.prog=1;r.bornT=S.T;ev.push({r,done:true});continue}
    const L=find?find(r.house):null,cost=costOf(r);if(pay&&L&&!pay(L,cost[st+1],st+1,r)){r.prog=1;r.hold=1;continue}r.hold=0;r.paid+=cost[st+1];r.state=STATES[st+1];r.prog=0;ev.push({r,stage:st+1})}}
  return ev};
 S.ground=function(x,z,t){for(const r of S.list)if(r.state==='done'&&onDeck(r,x,z,.05))t(r.y)};
 S.at=function(x,z,y){for(const r of S.list)if(r.state==='done'&&Math.abs(y-r.y)<.35&&onDeck(r,x,z,-.6))return r;return null};
 S.save=()=>({v:2,T:S.T,list:S.list.map(r=>Object.assign({},r))});
 S.load=d=>{S.list=[];if(!d||typeof d!=='object'||!Array.isArray(d.list))return false;S.T=+d.T||0;for(const r of d.list){if(!r||!r.house||STATES.indexOf(r.state)<0)continue;const q=Object.assign({},r);if(!q.level)q.level=1;if(!q.host)q.host='door';S.list.push(q)}return true};
 // the level-1 balcony of a house (the one with the stair door), or with lv, that level's deck
 S.byHouse=(k,lv)=>S.list.find(r=>r.house===k&&(lv?r.level===lv:r.level===1))||(lv?null:S.list.find(r=>r.house===k))||null;
 S.byId=id=>S.list.find(r=>r.id===id)||null;
 // a house grew a storey (modules/tall.js): its decks move out with the new jetty and a loft deck becomes a door onto the new storey
 S.resocket=function(L){const k=lotKey(L),out=[];for(const r of S.list){if(r.house!==k)continue;const h=host(L,r.level);if(h)r.host=h;
   const f=frame(L,r.face,r.level),p=f.P(r.u,0,0);r.x=+p[0].toFixed(3);r.z=+p[2].toFixed(3);r.y=deckY(L,r.level);out.push(r)}return out};
 // a commissioned balcony (the player's house, a business thread): same record, same build order, no desire check
 S.request=function(L,opts){opts=opts||{};const lv=opts.level||1;if(!eligible(L,lv)&&!opts.force)return null;const k=lotKey(L);if(S.byHouse(k,lv))return null;
  const faces=opts.face!=null?[opts.face]:(facesFor(L,lv).length?facesFor(L,lv):[1,2,3]);for(const f of faces){const ft=fit(L,f,k+'|'+f,lv);if(ft){const r=record(L,ft,{level:lv});if(opts.pay&&!opts.pay(L,CFG.stageCost[0],0,r))return null;r.paid=CFG.stageCost[0];r.commissioned=true;S.list.push(r);return r}}return null};
 return S}
return{CFG,STATES,hash,h01,lotKey,dims,floors,jettyOf,ringAt,turret,host,levels,eligible,faceDef,facesFor,frame,fit,deckY,record,deckPoly,onDeck,door,faceScore,desire,denseNear,pieces,shown,tintOf,make,COL,SHUT}})();
if(typeof module!=='undefined')module.exports=BALC;
