# adopt group: bldcol (every building blocks the player and the walkers; Forest, 10 Dec 2026). Runs inside build.py via exec (rep, s available).
# Cause: some buildings were drawn with no collision box in blk: the Millstead windmill (modules/millstead.js) and the Bakery oven (bakeoven.py) added none, and a lot's box
# could be dropped from blk (reload, release) while the lot still stood. The player and every walker only test blk, so both walked through them.
# This module (1) adds the missing boxes once those buildings exist, (2) puts any standing lot's own box back into blk each frame, (3) exposes window.__bldcol for
# qa/bldcol/*.js: foot() lists every building with the solid points its mesh must block, route() is the game's own A* so the test can send a walker through a worn path.
# Names added to the game closure: BCOL, bcFrame, bcBox. Sorts after pathing/walkguard so blk, route and OORT.on exist.
_BC=r"""
// ---------- adopt group: bldcol ----------
const BCOL={made:{},boxes:[],fixed:0};
function bcBox(id,x0,x1,z0,z1){const o={x0,x1,z0,z1,off:false,bc:id};blk.push(o);BCOL.boxes.push(o);return o}
function bcHas(o){return blk.indexOf(o)>=0}
function bcFrame(){bcProps();
 // 1. the Millstead tower: an octagon of three boxes inside the 3.5 m footing (the door at +z stays reachable)
 if(!BCOL.made.mill&&window.__MS&&__MS.inited&&typeof ML!=='undefined'){BCOL.made.mill=[bcBox('mill',ML.x-2.45,ML.x+2.45,ML.z-2.45,ML.z+2.45),bcBox('mill',ML.x-3.3,ML.x+3.3,ML.z-1.4,ML.z+1.4),bcBox('mill',ML.x-1.4,ML.x+1.4,ML.z-3.3,ML.z+3.0)]}
 // 2. the Bakery oven block and its flue
 if(!BCOL.made.bake&&typeof bkO!=='undefined'&&bkO.g&&typeof BK!=='undefined'){BCOL.made.bake=[bcBox('bake',BK.x-1.05,BK.x+1.05,BK.z-.95,BK.z+.95)]}
 // 3. a standing lot whose box fell out of blk gets it back (a released or reloaded lot keeps its mesh)

 for(let k=0;k<lots.length;k++){const L=lots[k];if(!L||!L.b||L.b.off||!(L.placed||L.active||L.done)||L.demo||L.gone)continue;if(!bcHas(L.b)){blk.push(L.b);BCOL.fixed++}}
}
// 5. a walker caught inside a building's box (the box appeared under them, or a slip got past the push-back) is moved out through the nearest free side.
// Exempt: builders in their own lot, anyone whose goal lies in that box (doors, yards, posts), interior and elevated walkers, the 9 m plaza collider.
let bcI=0;
function bcExpel1(a){if(!a||a.rt||a.air||a.lyr||a.y<=-2||a.inside)return;
 const nb=wkgNear(a.x,a.z);
 for(let j=0;j<nb.length;j++){const b=nb[j];if(!wkgLive(b)||b.x1-b.x0>9||b.z1-b.z0>9)continue;
  if(!(a.x>b.x0+.05&&a.x<b.x1-.05&&a.z>b.z0+.05&&a.z<b.z1-.05))continue;
  const g=a.path&&a.path.length?a.path[a.path.length-1]:null;if(g&&g[0]>b.x0-.6&&g[0]<b.x1+.6&&g[1]>b.z0-.6&&g[1]<b.z1+.6)continue;
  if(a.lot&&a.lot.b===b)continue;
  const c=[[b.x0-.4,a.z],[b.x1+.4,a.z],[a.x,b.z0-.4],[a.x,b.z1+.4]].map(p=>[p,Math.hypot(p[0]-a.x,p[1]-a.z)]).sort((u,v)=>u[1]-v[1]);
  for(const [pt] of c){if(!blocked(pt[0],pt[1])){a.x=pt[0];a.z=pt[1];a.wkgW=null;BCOL.expelled=(BCOL.expelled|0)+1;break}}
  break}}
function bcExpel(){if(++bcPT>=8){bcPT=0;bcProps()}const A=agents,n=A.length;for(let q=0;q<48&&q<n;q++){bcI=(bcI+1)%n;bcExpel1(A[bcI])}}
// 6. props are solid too (Forest, 10 Dec 2026: "yes all block movement"): Market Ring stall counters and posts, owned crafting stations and shops, ore veins.
// Boxes are made once per prop (and again when it changes: a vein shrinks, a shop is bought) and dropped when the prop goes. The pass runs every 8 sim steps and each frame.
const BCP=new Map();let bcPT=0;
function bcDel(o){const i=blk.indexOf(o);if(i>=0)blk.splice(i,1);const j=BCOL.boxes.indexOf(o);if(j>=0)BCOL.boxes.splice(j,1);bkxDirty=true}
// a rotated rectangle (centre cx,cz, half sizes hu along local x and hv along local z, yaw ry, same convention as THREE rotation.y) as axis strips lying inside it
function bcRect(id,cx,cz,hu,hv,ry){const c=Math.cos(ry),s=Math.sin(ry),P=(u,v)=>[cx+u*c+v*s,cz-u*s+v*c],V=[P(-hu,-hv),P(hu,-hv),P(hu,hv),P(-hu,hv)],xs=V.map(p=>p[0]),xa=Math.min(...xs),xb=Math.max(...xs),out=[];
 const rng=x=>{let l=1e9,u=-1e9;for(let i=0;i<4;i++){const p=V[i],q=V[(i+1)%4];if(Math.abs(q[0]-p[0])<1e-9)continue;const t=(x-p[0])/(q[0]-p[0]);if(t>=-1e-9&&t<=1+1e-9){const z=p[1]+t*(q[1]-p[1]);l=Math.min(l,z);u=Math.max(u,z)}}return[l,u]};
 for(let x=xa;x<xb-.05;x+=.45){const x1=Math.min(x+.45,xb),a=rng(Math.max(x,xa+1e-6)),b=rng(Math.min(x1,xb-1e-6)),l=Math.max(a[0],b[0]),u=Math.min(a[1],b[1]);if(u-l>.12)out.push(bcBox(id,x,x1,l,u))}
 return out}
function bcProp(key,sig,mk){const e=BCP.get(key);if(e){e.seen=1;if(e.sig===sig)return}
 if(e)for(const o of e.boxes)bcDel(o);BCP.set(key,{sig,boxes:mk(),seen:1});bkxDirty=true}
function bcProps(){for(const e of BCP.values())e.seen=0;
 // Market Ring stalls (bazaar.js bzBuild): counter 2.8 x 1.2 at local (0,.5), four posts at (+-1.4,+-.9); the customer side (local +z) is open
 if(typeof BZ!=='undefined'&&BZ.stalls)for(let i=0;i<BZ.stalls.length;i++){const st=BZ.stalls[i];if(!st||st.x==null)continue;const k='bz'+i;
  bcProp(k,st.x.toFixed(2)+','+st.z.toFixed(2)+','+st.ry.toFixed(2),()=>{const c=Math.cos(st.ry),sn=Math.sin(st.ry),P=(u,v)=>[st.x+u*c+v*sn,st.z-u*sn+v*c],m=P(0,.5),o=bcRect('stall',m[0],m[1],1.45,.65,st.ry);
   for(const u of[-1.4,1.4])for(const v of[-.9,.9]){const q=P(u,v);o.push(bcBox('stall',q[0]-.18,q[0]+.18,q[1]-.18,q[1]+.18))}return o})}
 // crafting stations and shops round the Ring (shops.js SITES ST-01..08 stalls, SH-01..04 shops); solid once bought, the empty marker post is thin and stays walk-through
 if(window.__SHOPS&&typeof BZC!=='undefined'){let own=null;try{own=new Set(__SHOPS.save().shops.map(r=>r.site))}catch(e){}
  if(own)for(const site of __SHOPS.SITES){if(!own.has(site.id))continue;const stl=site.kind==='stall',q=__SHOPS.siteXZ(site),x=q.x,z=q.z,ry=Math.atan2(BZC.x-x,BZC.z-z);
   bcProp('st'+site.id,'1',()=>{if(!stl)return bcRect('shop',x,z,2.4,1.9,ry);const c=Math.cos(ry),sn=Math.sin(ry),o=bcRect('station',x,z,1.25,.5,ry);
    for(const u of[-1.15,1.15]){const px=x+u*c+.4*sn,pz=z-u*sn+.4*c;o.push(bcBox('station',px-.18,px+.18,pz-.18,pz+.18))}return o})}}
 // ore veins (ore.js): the host rock shrinks with each stage, so the box does too; gone with the last ore
 if(typeof OR!=='undefined'&&OR.veins)for(const v of OR.veins){if(!v||v.left<=0)continue;const stg=Math.min(4,Math.floor(5*(1-v.left/v.size))),h=Math.max(.4,1.15*[1,.78,.58,.4,.24][stg]+.2);
  bcProp('or'+v.id,String(stg),()=>[bcBox('vein',v.x-h,v.x+h,v.z-h,v.z+h)])}
 for(const [k,e] of BCP)if(!e.seen){for(const o of e.boxes)bcDel(o);BCP.delete(k)}}
function bcFoot(){const out=[];
 for(const L of lots){if(!L||!L.b||L.b.off||!(L.active||L.done)||L.demo||L.gone)continue;
  // the solid core of a lot: its own box shrunk 35 percent (walls and roof stand over it); the mesh must exist too
  const b=L.b,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,hx=(b.x1-b.x0)*.325,hz=(b.z1-b.z0)*.325;if(!L.mesh)continue;
  out.push({id:'lot:'+(L.kind||'?')+'@'+L.x.toFixed(0)+','+L.z.toFixed(0),kind:L.kind,x:cx,z:cz,hx,hz,y:L.y})}
 if(window.__MS&&__MS.inited&&typeof ML!=='undefined')out.push({id:'mill',kind:'mill',x:ML.x,z:ML.z,hx:1.5,hz:1.5,y:__MS.y0});
 if(typeof bkO!=='undefined'&&bkO.g&&typeof BK!=='undefined')out.push({id:'bakery-oven',kind:'oven',x:BK.x,z:BK.z,hx:.6,hz:.5,y:bkO.g.position.y});
 for(const [k,e] of BCP){if(!e.boxes.length)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const o of e.boxes){x0=Math.min(x0,o.x0);x1=Math.max(x1,o.x1);z0=Math.min(z0,o.z0);z1=Math.max(z1,o.z1)}
  out.push({id:'prop:'+k+':'+e.boxes[0].bc,kind:'prop',x:(x0+x1)/2,z:(z0+z1)/2,hx:Math.min(.2,(x1-x0)*.3),hz:Math.min(.2,(z1-z0)*.3),y:0})}
 return out}
// 4. rerouting: a route that crosses a standing building is planned again with that building's cells blocked, even where a worn or paved path runs through it.
// astar skips a cell when solid[c]&1 (set per lot footprint, cleared again by bridge landings, stairs and redevelopment) or when BCX[c] (this temporary mask) is set.
var BCX=null;const BCM=new Uint8Array(NC),BCL=[];
function bcBoxes(x,z){return wkgNear(x,z)}
// the first live building box a flat route crosses (not the one holding the start or the goal, not the 9 m plaza collider); null when clear
function bcCross(a,p,tx,tz){let px=a.x,pz=a.z;
 for(let i=0;i<p.length;i++){const w=p[i];if(w.length>2||w[2]!=null&&w.length>2)return null;const qx=w[0],qz=w[1],l=Math.hypot(qx-px,qz-pz),n=Math.max(1,Math.ceil(l/1.2));
  for(let k=1;k<=n;k++){const x=px+(qx-px)*k/n,z=pz+(qz-pz)*k/n,nb=bcBoxes(x,z);
   for(let j=0;j<nb.length;j++){const b=nb[j];if(!wkgLive(b)||b.x1-b.x0>9||b.z1-b.z0>9||b.bc==='skip')continue;
    if(x>b.x0+.15&&x<b.x1-.15&&z>b.z0+.15&&z<b.z1-.15){if(wkgIn(b,.7,a.x,a.z)||wkgIn(b,.5,tx,tz))continue;return b}}}
  px=qx;pz=qz}
 return null}
function bcMark(b,tx,tz){const pd=.6;let n=0;const gc=CJ(tz)*GW+CI(tx);
 for(let j=CJ(b.z0-pd);j<=CJ(b.z1+pd);j++)for(let i=CI(b.x0-pd);i<=CI(b.x1+pd);i++){const c=j*GW+i;if(c<0||c>=NC||c===gc||BCM[c])continue;BCM[c]=1;BCL.push(c);n++}
 return n}
const bcRoute0=route;
route=function(a,tx,tz,ty){let p=bcRoute0(a,tx,tz,ty);
 if(!p||!p.length||a.air||a.lyr||a.y<=-2)return p;
 let b=bcCross(a,p,tx,tz);if(!b)return p;
 BCOL.rr=(BCOL.rr|0)+1;let q=p;
 for(let it=0;b&&it<3;it++){bcMark(b,tx,tz);BCX=BCM;try{q=bcRoute0(a,tx,tz,ty)}finally{BCX=null}b=q&&q.length?bcCross(a,q,tx,tz):0}
 for(const c of BCL)BCM[c]=0;BCL.length=0;
 if(b||!q||!q.length){BCOL.rrFail=(BCOL.rrFail|0)+1;return p}
 BCOL.rrOk=(BCOL.rrOk|0)+1;return q}
window.__bldcol={BCOL,foot:bcFoot,route:(a,x,z)=>route(a,x,z),blocked:(x,z)=>blocked(x,z),solid:(x,z)=>solid[CJ(z)*GW+CI(x)]|0,boxes:()=>blk,stamp:(x,z,clr)=>{const c=CJ(z)*GW+CI(x);if(c<0||c>=NC)return;tread[c]=200;lvA[c]=3;paved[c]=1;if(clr)solid[c]&=~1},hAt:(x,z)=>hAt(x,z),near:(x,z)=>wkgNear(x,z),expel:bcExpel};
OORT.on('frame','bldcol',bcFrame,{order:76});
"""
rep("function pwBlk(a){",_BC+"function pwBlk(a){")
# astar (both copies: the base one and the pathq one) also skips cells in the temporary reroute mask
_n=s.count("solid[n]&1&&n!==t)continue")
assert _n==2,_n
s=s.replace("solid[n]&1&&n!==t)continue","(solid[n]&1||BCX&&BCX[n])&&n!==t)continue")
# the expel pass runs in the sim step (the frame hook is skipped by fast-forward and by QA)
rep("PATHW.tick(dt);wnBuild();","bcExpel();PATHW.tick(dt);wnBuild();")
rep("wkgPush(a,wkgX,wkgZ);if(a.air)return;","wkgPush(a,wkgX,wkgZ);bcExpel1(a);if(a.air)return;")
