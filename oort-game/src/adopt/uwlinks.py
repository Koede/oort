# adopt group: uwlinks (modules/uwlinks.js). The Hanging Streets, batch 3: link score, plank bridges and gallery runs between balconies,
# built by two borrowed builders carrying beams from the sawpit; household gates; decay and repair; crowd spacing on decks, stairs, ladders.
# Needs batch 1 (balcony.py, window.__BAL / BALC) and batch 2 (upperwalk.py, UPW); named to sort after both. With either missing it does nothing.
# Wires: module plus glue before OORT.init (after the balcony group's block); OORT.on('dawn') scores pairs and opens a site, OORT.on('tick')
# samples crossing trips, runs gates, use and decay; the worker tick dispatch sends borrowed builders to uwlTick; moveA gets crowd spacing on
# upper layers (speed factor and a side step) and one-at-a-time ladders. Save section 'uwlinks' (order 69).
# Names added to the game closure: UWL (module), uwlTick, uwlTake, uwlGap, uwlLad (var). Globals: window.__UWL (QA and later batches).
import os
_uwl_js=os.environ.get('UWL_JS','/mnt/project-files/oort-game/modules/uwlinks.js')
if 'const UPW=(function(){' not in s or 'const BALC=(function(){' not in s:
    print('uwlinks: skipped (needs the balcony and upperwalk groups in the build)')
else:
    rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: uwlinks (uwlinks.js): the Hanging Streets, batch 3 ----------
"""+open(_uwl_js,encoding='utf8').read()+"""
var uwlTick=null,uwlGap=null,uwlLad=null,uwlTake=null;
(function(){
const B=window.__BAL;if(!B||typeof UPW==='undefined'){uwlTick=(a)=>{a.uwl=null};uwlTake=a=>{a.uwlCall=null;return false};uwlGap=()=>1;uwlLad=()=>1;return}
const C=UWL.CFG,S=UWL.make({seed:String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:'')}),VIEW=new Map(),GLOW=new THREE.MeshBasicMaterial({color:0xffc86a}),MEMO=new Map();
const balcs=()=>B.list,balById=id=>{for(const r of B.list)if(r.id===id)return r;return null};
const lotBy=k=>{for(const L of lots)if(BALC.lotKey(L)===k)return L;return null};
const treadAt=(x,z)=>tread[CJ(z)*GW+CI(x)];
const tierOf=r=>{const L=r&&lotBy(r.house);return L?B.tierOf(L):1};
const nameOf=r=>{const L=r&&lotBy(r.house);return L?L.name:'a house'};
const deckId=k=>'lk:'+k.id;
const say_=m=>{try{if(!fast&&typeof log==='function')log(m)}catch(e){}};
// clearance: the span keeps head room over the Floor, never passes through another building or another balcony on its level
function clear(g,A,B2){const own=new Set([A.house,B2.house]);for(const[x,z,y]of UWL.strip(g,.4)){if(hAt(x,z)>y-C.head)return false;
  for(const Q of lots){if(!Q.b||own.has(BALC.lotKey(Q)))continue;const b=Q.b;if(x>b.x0-.1&&x<b.x1+.1&&z>b.z0-.1&&z<b.z1+.1)return false}
  for(const r of B.list){if(r===A||r===B2||r.level!==A.level||Math.abs(r.y-y)>1.5)continue;if(BALC.onDeck(r,x,z,-.2))return false}}return true}
// each level above the first grows only where the level below it is dense (any number of levels, up to C.maxLevel)
function dense(A){const lv=A.level-1;if(lv<1)return true;let n=0,m=0;for(const k of S.links)if(k.level===lv&&k.state!=='site'&&Math.hypot(k.ea[0]-A.x,k.ea[2]-A.z)<C.tierR)n++;
 for(const L of lots)if(L.done&&Math.hypot(L.x-A.x,L.z-A.z)<C.tierR)m++;return n>=C.tierLinks&&m>C.tierBld}
// money through econ pay() only (the balcony group's payFor: the household who works there, else the Hearth when it holds plenty)
const payLink=(A,B2,cost)=>{const LA=lotBy(A.house),LB=lotBy(B2.house);return!!((LA&&B.payFor(LA,cost))||(LB&&B.payFor(LB,cost)))};
// ---------- rail openings on the balconies (batch 1 draws them; this wraps its piece list) ----------
function openings(bid){const out=[];for(const k of S.links){if(k.state==='site'&&k.prog<.34)continue;if(k.a===bid)out.push(k.openA);if(k.b===bid)out.push(k.openB)}return out}
{const _bp=BALC.pieces;BALC.pieces=function(L,r,o){const all=_bp(L,r,o);const op=openings(r.id);return op.length?UWL.cut(all,r,op):all}}
const redrawBal=id=>{const r=balById(id);if(r&&r.state==='done')try{B.draw(r,1)}catch(e){}};
// ---------- the path grid: done links are decks; roped-off links and gated ends at night are closed ----------
const gateShut=()=>dayF>.83||dayF<.23;
function gatesOf(k){const A=balById(k.a),B2=balById(k.b);return{A:!!(A&&UWL.gateOf(S.seed,A.house,tierOf(A))),B:!!(B2&&UWL.gateOf(S.seed,B2.house,tierOf(B2)))}}
function syncGraph(){for(const k of S.links){const id=deckId(k),walk=k.state==='done'||k.state==='closed';
  if(!walk){if(UPW.decks.has(id))UPW.remove(id);continue}
  if(!UPW.decks.has(id))UPW.deck({id,level:k.level,pts:k.walk,hw:k.hw,kind:k.kind==='gallery'?'gallery':'plank',owner:null});
  const shut=k.state==='closed'||((k.gateA||k.gateB)&&gateShut());const d=UPW.decks.get(id);if(d&&d.closed!==shut)UPW.close(id,shut)}
 for(const id of Array.from(UPW.decks.keys()))if(id.startsWith('lk:')&&!S.get(id.slice(3)))UPW.remove(id)}
// ---------- drawing ----------
const age=k=>k.bornT==null?0:Math.max(0,(T-k.bornT)/C.weatherDays)+(k.state==='closed'?.4:0);
function drop(id){const v=VIEW.get(id);if(!v)return;for(const m of v.m){scene.remove(m);if(m.geometry!==GB)m.geometry.dispose()}VIEW.delete(id)}
function draw(k,force){const a=Math.round(age(k)*10)/10,shut=gateShut(),o={age:a,scaffold:k.state==='site'||k.state==='repair',groundY:(x,z)=>hAt(x,z),gateAShut:shut,gateBShut:shut};
 const all=UWL.pieces(k,o),vis=UWL.shown(all,k),v=VIEW.get(k.id),sig=vis.length+'|'+a+'|'+k.state+'|'+((k.gateA||k.gateB)?shut:0);if(v&&!force&&v.sig===sig)return;
 drop(k.id);const SC=sculpt(),m=[];for(const p of vis){if(p.g){const g=new THREE.Mesh(GB,GLOW);g.position.set(p.x,p.y,p.z);g.scale.set(p.sx,p.sy,p.sz);g.rotation.set(p.rx,p.ry,p.rz,'YXZ');scene.add(g);m.push(g);continue}
  SC.add(GB,p.c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz)}
 m.push(SC.mesh(scene));VIEW.set(k.id,{sig,m})}
function sync(){for(const k of S.links)draw(k);for(const id of[...VIEW.keys()])if(!S.get(id))drop(id)}
// ---------- builders: two borrowed at a time, beams from the sawpit, up the scaffold, set, down, again ----------
const crewOf=k=>agents.filter(a=>a.uwl===k.id);
const callsOf=k=>agents.filter(a=>a.uwlCall===k.id&&!a.uwl);
// a builder is called (a.uwlCall) and joins the link at the next clean moment: between pieces, hands empty, on the Floor (uwlTake, from the worker tick)
function canCall(a){return a.cls==='worker'&&!a.job&&!a.uwl&&!a.uwlCall&&!a.hurt&&a.y>-2}
function borrow(k){const need=C.crew-crewOf(k).length-callsOf(k).length;if(need<=0)return;const c=[];
 for(const a of agents){if(!canCall(a))continue;const L=a.lot,idle=!L||L.done;if(!idle&&L.builders&&L.builders.filter(b=>!b.uwl&&!b.uwlCall&&b!==a).length<1)continue;
  const ft=foot(k,0);c.push({a,p:(idle?0:1000)+Math.hypot(a.x-ft[0],a.z-ft[1])})}
 c.sort((p,q)=>p.p-q.p||((p.a.wid|0)-(q.a.wid|0)));for(const q of c.slice(0,need))q.a.uwlCall=k.id}
uwlTake=function(a){const k=S.get(a.uwlCall);if(!k||(k.state!=='site'&&k.state!=='repair')||!work){a.uwlCall=null;return false}
 if(a.air||a.lyr||a.n||(a.bag&&a.bag.length)||(a.carry&&a.carry.visible)||a.y<-2||a.path.length||(a.st!=='back'&&a.st!=='idle'&&a.st!=='rest'))return false;
 a.uwlCall=null;a.uwl=k.id;a.uwlSt='fetch';a.uwlI=crewOf(k).length-1;a.sit=0;a.swing=0;return true};
function release(a){const k=S.get(a.uwl);if(a.uwlN>0){ST.beam+=a.uwlN;if(k)k.fly=Math.max(0,(k.fly||0)-a.uwlN);a.uwlN=0}if(a.carry)a.carry.visible=false;a.w=1;
 if(a.air&&k){const f=foot(k,a.uwlI|0);a.path=[[f[0],f[1],f[2]+(a.y-f[2]>.4?C.head+.6:0)],[f[0],f[1],f[2]],[f[0]+.01,f[1]]]}
 a.uwl=null;a.uwlSt=null;a.swing=0;a.st=a.lot&&!a.lot.done?'back':'idle'}
// where a builder stands on the Floor by the scaffold, and where they work up on the span
function foot(k,i){const fo=k.kind==='gallery'?(k.flip?-1:1):(i%2?-1:1),c=UWL.along(k,.5),a=k.ea,b=k.eb,l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,px=-(b[2]-a[2])/l,pz=(b[0]-a[0])/l,
  x=c[0]+px*fo*(k.hw+.35)+(b[0]-a[0])/l*(i%2?.25:-.25),z=c[2]+pz*fo*(k.hw+.35)+(b[2]-a[2])/l*(i%2?.25:-.25);return[x,z,hAt(x,z)]}
function workPt(k,i){const u=i%2?.66:.34,c=UWL.along(k,u),low=(k.prog||0)<.34;return[c[0],c[2],low?UWL.along(k,.5)[1]-.88:c[1]]}
uwlTick=function(a,dt){const k=S.get(a.uwl);if(!k||(k.state!=='site'&&k.state!=='repair')||!work||a.y<-2){release(a);return}
 if(a.path.length)return;const i=a.uwlI|0;
 if(a.uwlSt==='fetch'){if(a.air){const f=foot(k,i);a.path=[[f[0],f[1],f[2]],[f[0]+.01,f[1]]];return}a.path=route(a,SP.x+3+(i%2)*1.6,SP.z+4);a.uwlSt='take';return}
 if(a.uwlSt==='take'){const left=k.beams-k.got-(k.fly||0);if(left<=0){a.uwlSt='idle';return}const n=Math.min(CY.cap('beam'),ST.beam|0,left);
  if(n<=0){a.sit=1;a.t=(a.t||0)+dt;k.hold='timber';if(a.t>8){a.t=0}return}a.sit=0;k.hold=0;ST.beam-=n;a.uwlN=n;k.fly=(k.fly||0)+n;carry(a,TIMBER,'beam',n);a.w=2;
  const f=foot(k,i);a.path=route(a,f[0],f[1]);a.uwlSt='up';return}
 if(a.uwlSt==='up'){const f=foot(k,i),w=workPt(k,i);a.path=[[f[0],f[1],f[2]],[f[0],f[1],w[2]],[w[0],w[1],w[2]]];a.uwlSt='set';return}
 if(a.uwlSt==='set'){const w=workPt(k,i);a.face=Math.atan2(UWL.along(k,.5)[0]-a.x,UWL.along(k,.5)[2]-a.z)+Math.PI/2*(i%2?1:-1);a.t=C.setT;a.uwlSt='setting';a.swing=1;return}
 if(a.uwlSt==='setting'){a.t-=dt*(hungry?.6:1)*(OORT.weather&&OORT.weather.workMult||1);if(a.t>0)return;a.swing=0;const n=a.uwlN|0;a.uwlN=0;k.fly=Math.max(0,(k.fly||0)-n);if(a.carry)a.carry.visible=false;a.w=1;
  const fin=S.set(k,n);draw(k);if(k.prog>=.34)redrawBal(k.a),redrawBal(k.b);
  if(fin)finish(k);const f=foot(k,i);a.path=[[f[0],f[1],a.y],[f[0],f[1],f[2]],[f[0]+.01,f[1]]];a.uwlSt='fetch';return}
 // idle on site (all beams on their way): wait at the foot
 if(a.uwlSt==='idle'){a.sit=1;if(k.beams-k.got-(k.fly||0)>0){a.sit=0;a.uwlSt='fetch'}}};
function finish(k){const A=balById(k.a),B2=balById(k.b),g=gatesOf(k);k.gateA=g.A;k.gateB=g.B;
 for(const r of[A,B2])if(r){r.linked=1;r.pub=true;if((r===A&&g.A)||(r===B2&&g.B))r.gate=true}
 syncGraph();draw(k,1);redrawBal(k.a);redrawBal(k.b);
 const what=k.kind==='gallery'?'gallery run':'plank bridge',rep=k.repaired?'is mended and open again':'is finished. It is open to everyone';
 say_(`Day ${day}: the ${what} between <b>${nameOf(A)}</b> and <b>${nameOf(B2)}</b> ${rep}${(g.A||g.B)&&!k.repaired?', with a household gate that shuts at night':''}.`);
 for(const c of S.chains())if(c.length>=3&&c.includes(k.a)){const nm=nameOf(balById(c[0]));if(!S.gal)S.gal={};if(!S.gal[c[0]]){S.gal[c[0]]=1;say_(`Day ${day}: three balconies by <b>${nm}</b> now run together as one gallery.`)}}
 k.repaired=0}
// ---------- trips: walkers on the Floor seen under one balcony and then the other ----------
let grid=null,gsig='';
function bgrid(){const L=balcs();let sig='';for(const r of L)if(r.state==='done')sig+=r.id+',';if(sig===gsig&&grid)return grid;gsig=sig;grid=new Map();
 for(const r of L){if(r.state!=='done')continue;const x=r.x+r.nx*r.d*.6,z=r.z+r.nz*r.d*.6,key=Math.floor(x/4)*65536+Math.floor(z/4);if(!grid.has(key))grid.set(key,[]);grid.get(key).push({r,x,z})}return grid}
function sample(){const G=bgrid();if(!G.size)return;for(const a of agents){if(a.lyr||a.air||!a.mv||a.y<-2||a.cls==='worker')continue;const i0=Math.floor(a.x/4),j0=Math.floor(a.z/4);
  for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const c=G.get(i*65536+j);if(!c)continue;for(const q of c)if(Math.hypot(q.x-a.x,q.z-a.z)<C.tripR)S.seen(a.wid||a.name,q.r.id,T,MEMO)}}
 if(MEMO.size>800)for(const[w,m]of MEMO)if(T-m.t>C.tripWin)MEMO.delete(w)}
// someone walking on a link keeps it in use
function useScan(){for(const a of agents){if(!a.lyr)continue;for(const k of S.links){if(k.state!=='done'||k.level!==a.lyr)continue;const w=k.walk,s=w[0],e=w[w.length-1],vx=e[0]-s[0],vz=e[1]-s[1],ll=vx*vx+vz*vz||1,
   u=Math.max(0,Math.min(1,((a.x-s[0])*vx+(a.z-s[1])*vz)/ll));if(Math.hypot(s[0]+vx*u-a.x,s[1]+vz*u-a.z)<k.hw+.3)S.used(k.id)}}}
// reachable from the Floor through a connector (only then can a link be "unwalked"): flood the upper graph from every portal cell
function reachSet(){UPW.sync();const st=UPW.st,NC=UPW.st.P.length,seen=new Uint8Array(st.N),q=[];
 for(const c of st.portCells)for(let e=st.P[c];e>=0;e=st.EN[e]){const n=st.ET[e]-NC;if(n>=0&&!seen[n]){seen[n]=1;q.push(n)}}
 while(q.length){const n=q.pop();for(let e=st.H[n];e>=0;e=st.EN[e]){const m=st.ET[e]-NC;if(m>=0&&!seen[m]){seen[m]=1;q.push(m)}}}
 return k=>{const p=k.walk[Math.floor(k.walk.length/2)],n=UPW.nearest(p[0],p[1],p[2],k.level,1.6);return n>=0&&!!seen[n]}}
// ---------- crowd spacing (moveA calls these for people on the Overwalk) ----------
let others=[],othersT=-1;
const upNow=()=>{if(othersT!==T){othersT=T;others=[];for(const q of agents)if(q.lyr||q.climb)others.push(q)}return others};
uwlGap=function(a,w,dx,dz,dt){const st=w.length>5&&w[5]===1,O=upNow();if(O.length<2){a.uwlK=1;return 1}
 const r=UWL.spacing(a,dx,dz,O,{stair:st});let k=r.k;
 if(k<.12){a.uwlW=(a.uwlW||0)+(dt||0);if(a.uwlW>C.waitMax){k=.5;r.side=1}}else a.uwlW=0;
 // step aside to the right: move the waypoint itself (it stays on the planks), so the arrival snap keeps the offset
 if(r.side&&!w.uwS){const hw=st?.2:C.sideStep,nx=w[0]+dz*hw,nz=w[1]-dx*hw;if(UPW.on(nx,nz,w[2])&&(st||UPW.on(nx+dz*.25,nz-dx*.25,w[2]))){w[0]=nx;w[1]=nz;w.uwS=1}}
 a.uwlK=k;return k};
uwlLad=function(a,dir,dt){const q=UWL.ladderWait(a,dir,upNow());if(!q){a.uwlW=0;return 1}a.uwlW=(a.uwlW||0)+(dt||0);return a.uwlW>4?1:0};
// ---------- hooks ----------
OORT.on('dawn','uwlinks',()=>{try{S.T=T;const alive=id=>{const r=balById(id);return!!(r&&r.state==='done')};if(S.prune(alive)){syncGraph();sync()}
  const st=S.dawn(balcs(),{tread:treadAt,tier:tierOf,clear,dense,pay:payLink});
  for(const k of st){const A=balById(k.a),B2=balById(k.b);if(k.state==='repair'){k.repaired=1;say_(`Day ${day}: builders are mending the roped-off ${k.kind==='gallery'?'gallery':'bridge'} by <b>${nameOf(A)}</b>.`)}
   else say_(`Day ${day}: so many people cross the lane by <b>${nameOf(A)}</b> and <b>${nameOf(B2)}</b> that builders start a ${k.kind==='gallery'?'gallery run along the houses':'plank bridge between the balconies'}.`);draw(k,1)}
  const reach=reachSet(),cl=S.decay(reach);for(const k of cl){syncGraph();draw(k,1);say_(`Day ${day}: nobody has walked the ${k.kind==='gallery'?'gallery':'bridge'} by <b>${nameOf(balById(k.a))}</b> for a long season. A rope goes across it.`)}
  sync()}catch(e){console.warn('uwlinks dawn',e)}},{order:69});
let acc=0,acc2=0,lastShut=null;
OORT.on('tick','uwlinks',dt=>{try{S.T=T;acc+=dt;acc2+=dt;
  if(acc2>1.5){acc2=0;sample();useScan()}
  if(acc>2){acc=0;const sh=gateShut();if(sh!==lastShut){lastShut=sh;for(const k of S.links)if(k.gateA||k.gateB)draw(k)}syncGraph();
   if(work)for(const k of S.links)if(k.state==='site'||k.state==='repair')borrow(k);sync()}}catch(e){console.warn('uwlinks tick',e)}},{order:69});
if(OORT.save&&OORT.save.register)OORT.save.register('uwlinks',{version:1,order:69,save:()=>S.save(),
 load:d=>{for(const k of[...VIEW.keys()])drop(k);for(const a of agents){a.uwlCall=null;if(a.uwl){a.uwl=null;a.uwlSt=null;a.uwlN=0}}S.load(d);for(const k of S.links)k.fly=0;syncGraph();sync();for(const r of B.list)if(openings(r.id).length)redrawBal(r.id)},
 migrate:{0:()=>({v:1,links:[]})}});
// a link closed in the path grid (rope, or a household gate at night) still carries anyone already on it: offer its surface to ground()
// through the balcony group's ground hook (the path grid drops closed decks from its own surfaces)
{const _bg=B.ground;B.ground=function(x,z,t){_bg(x,z,t);for(const k of S.links){if(k.state!=='closed'&&!((k.gateA||k.gateB)&&gateShut()))continue;const w=k.walk;
  for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i],vx=b[0]-a[0],vz=b[1]-a[1],ll=vx*vx+vz*vz||1,u=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/ll));
   if(Math.hypot(a[0]+vx*u-x,a[1]+vz*u-z)<=k.hw)t(a[2]+(b[2]-a[2])*u)}}}}
const onLink=(x,z,y)=>{for(const k of S.links){if(k.state==='site'||k.state==='repair')continue;const w=k.walk;for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i],vx=b[0]-a[0],vz=b[1]-a[1],ll=vx*vx+vz*vz||1,u=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/ll));
   if(Math.hypot(a[0]+vx*u-x,a[1]+vz*u-z)<=k.hw&&Math.abs(a[2]+(b[2]-a[2])*u-y)<.35)return true}}return false};
// the player standing on a balcony may walk out onto a link (the balcony group's deck check would hold them at the rail)
{const _bk=B.block;B.block=function(x,z){if(typeof PL!=='undefined'&&onLink(x,z,PL.y))return false;return _bk(x,z)}}
// ---------- QA ----------
// linkNow(n): open and finish up to n links among the finished balconies now (best score first, threshold and builders skipped)
const linkNow=(n,o)=>{o=o||{};const c=S.candidates(balcs(),{tread:treadAt,tier:tierOf,clear:o.noClear?null:clear,dense,trips:p=>S.trips.get(p)||0,deg:S.deg});const out=[];
 for(const p of c.slice(0,n||1)){const k=S.record(p.A,p.B,p.g,p.pid);S.links.push(k);S.load(S.save());const kk=S.get(k.id);if(o.site){kk.prog=o.prog||0;draw(kk,1)}else{S.set(kk,kk.beams);finish(kk)}out.push(kk)}return out};
window.__UWL={S,UWL,onLink,draw,sync,syncGraph,linkNow,clear,dense,openings,crewOf,borrow,release,foot,workPt,reachSet,gateShut,payLink,get links(){return S.links},get views(){return VIEW.size},get others(){return upNow()}};
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
    rep("if(!pqGate(a))(a.job?jTick:bTick)(a,wd)","if(!pqGate(a))((a.uwl||a.uwlCall&&uwlTake&&uwlTake(a))&&uwlTick?uwlTick:a.job?jTick:bTick)(a,wd)")
    # crowd spacing: ladders one at a time, decks and stairs keep a gap and step aside (only people on an upper layer; Floor walking is untouched)
    rep("{const s=(w[3]?a.sp*w[3]:1.7)*dt*(hungry?.7:1);","{const s=(w[3]?a.sp*w[3]:1.7)*dt*(hungry?.7:1)*(UW_N&&w.length>5&&uwlLad?uwlLad(a,dy>0?1:-1,dt):1);")
    rep("const s=Math.min(a.sp,2)*(w[3]||1)*dt*(w.length>5&&l>.01?l/Math.hypot(l,dy):1);","const s=Math.min(a.sp,2)*(w[3]||1)*dt*(w.length>5&&l>.01?l/Math.hypot(l,dy):1)*(UW_N&&w.length>4&&l>.05&&uwlGap?uwlGap(a,w,dx/l,dz/l,dt):(a.uwlK=1));")
    rep("else{a.x+=dx/l*s;a.z+=dz/l*s;a.face=Math.atan2(dx,dz)}a.mv=1;a.ph+=dt*a.sp*3.2;return}","else{a.x+=dx/l*s;a.z+=dz/l*s;a.face=Math.atan2(dx,dz)}a.mv=a.uwlK<.08?0:1;if(a.mv)a.ph+=dt*a.sp*3.2*Math.max(.35,a.uwlK||1);return}")
    # a borrowed builder says what they are doing (the hover line and talk read roleOf)
    rep("const roleOf=a=>{if(a.job)return JT[a.job]","const roleOf=a=>{if(a.uwl&&window.__UWL){const k=__UWL.S.get(a.uwl);if(k)return(a.uwlN?'carrying beams up to ':'fetching beams for ')+(k.kind==='gallery'?'a gallery run along the houses':'a plank bridge between two balconies')}if(a.job)return JT[a.job]")
