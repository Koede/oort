# adopt group: hsgrow (modules/hsgrow.js). Hanging Streets growth ported from the top-down sim (Forest, 5 Dec 2026). See modules/hsgrow.ADOPT.md.
# Needs the balcony, tall, upperwalk and uwlinks groups in the build (uwlife and uwpier are untouched). With any missing it prints a line and changes nothing.
# Named zhsgrow.py to sort after uwopen.py and uwpier.py. Wires, all lazily at the first dawn so group order does not matter:
#  1. retunes TALL.CFG, BALC.CFG and UWL.CFG to the sim's numbers and swaps TALL.desire for HSG.desire (storeys follow neighbour density within 20 m);
#  2. wraps wTick so a resident in a free evening slot visits or strolls the decks of linked neighbours (sim exMaybe), then goes back to the routine;
#  3. a dawn hook (order 73) merges dense second-floor walkways into one planked platform: fill cells drawn, walk decks added to UPW, rails of the members dropped.
# Names added to the game closure: HSG (module). Global: window.__HSG. No save section: platforms are recomputed from finished balconies and links.
import os
_hs_js=os.environ.get('HSG_JS','/mnt/project-files/oort-game/modules/hsgrow.js')
_hs_anchor="OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});"
if "adopt group: uwlinks glue" not in s and "window.__UWL=" not in s:
    print('hsgrow: skipped (needs the balcony, tall, upperwalk and uwlinks groups in the build)')
else:
    rep(_hs_anchor,"""
// ---------- adopt group: hsgrow (hsgrow.js): Hanging Streets growth from the sim ----------
"""+open(_hs_js,encoding='utf8').read()+r"""
(function(){
const HS={tuned:false,pf:new Map(),wrapped:false,stats:{visits:0,strolls:0,merged:0,started:0},adjSig:'',adj:new Map()};
const say_=m=>{try{if(!fast&&typeof log==='function')log(m)}catch(e){}};
const seedS=()=>String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:'');
const C=HSG.CFG;
// ---- 1. retune the three modules to the sim's rules ----
function tune(){if(HS.tuned)return true;const TL=window.__TALL,B=window.__BAL,U=window.__UWL;if(!TL||!B||!U||!U.UWL)return false;HS.tuned=true;
 Object.assign(TL.TALL.CFG,{neighbourR:C.neighbourR,minPop:C.minPop,popNeed:Object.assign({},C.popNeed),standDays:C.standDays,cooldownDays:C.cooldownDays.slice(),perDawn:C.perDawn,maxGrowing:C.maxGrowing,maxRising:C.maxRising});
 const T0=TL.TALL;T0.desire=(L,ctx)=>HSG.desire(L,ctx,T0);T0.waitAfter=(L,seed,t)=>HSG.waitAfter(L,String(seed),t);
 Object.assign(B.BALC.CFG,{levelPop:C.levelPop.slice(),denseR:C.denseR,denseN:C.denseN});
 Object.assign(U.UWL.CFG,{maxGap:C.linkGap,tierR:C.denseR,tierLinks:C.denseN,tierBld:2,maxSites:2});
 // a merged balcony or link loses its own rail: the platform draws one round its edge
 {const _bp=B.BALC.pieces;B.BALC.pieces=function(L,r,o){const out=_bp(L,r,o);return r.merged?out.filter(p=>p.st!==2):out}}
 {const _up=U.UWL.pieces;U.UWL.pieces=function(k,o){const out=_up(k,o);return k.merged?out.filter(p=>p.st!==2):out}}
 return true}
// ---- 2. strolls and visits ----
const dfk=()=>dayF*24;
function adjacency(){const U=window.__UWL;if(!U)return HS.adj;let sig=U.links.length+'|';for(const k of U.links)if(k.state==='done')sig+=k.id+',';if(sig===HS.adjSig)return HS.adj;HS.adjSig=sig;
 const m=new Map(),add=(a,b,lv)=>{if(!m.has(a))m.set(a,[]);m.get(a).push({id:b,level:lv})};for(const k of U.links)if(k.state==='done'&&!(k.gateA||k.gateB)){add(k.a,k.b,k.level);add(k.b,k.a,k.level)}HS.adj=m;return m}
const deckPt=r=>[r.x+r.nx*r.d/2,r.z+r.nz*r.d/2,r.y];
const balById=id=>{const B=window.__BAL;if(!B)return null;for(const r of B.list)if(r.id===id)return r;return null};
function strollStart(a){if(typeof RT==='undefined'||!RT.covers(a))return false;const R=RT.stOf(a);if(!R||!R.slot||R.hid||R.go||a.path.length||a.rt||a.climb)return false;
 const act=R.slot.act,W=RT.refreshW(),h=dfk();if(!(act==='social'||act==='browse'||(act==='rest'&&R.L==='H')))return false;if(h<C.hourFrom||h>C.hourTo)return false;
 if(R.why&&R.why!=='schedule')return false;const key=R.key;if(a.hswK===key)return false;a.hswK=key;
 const adj=adjacency();if(!adj.size)return false;const B=window.__BAL;let r0=null,bd=22;for(const r of B.list){if(r.state!=='done'||!adj.has(r.id))continue;const d=Math.hypot(r.x-a.x,r.z-a.z);if(d<bd){bd=d;r0=r}}
 if(!r0)return false;const plan=HSG.strollPlan(r0.id,adj,k=>HSG.h01(seedS()+'|stroll|'+a.rtid+'|'+key+'|'+k));if(!plan)return false;
 const pts=plan.ids.map(balById).filter(Boolean).map(deckPt);if(!pts.length)return false;
 if(plan.kind==='stroll'){for(let i=pts.length-2;i>=0;i--)pts.push(pts[i])}
 const first=pts[0],p=route(a,first[0],first[1],first[2]);if(!p||!p.length||!p.some(q=>q.length>4))return false;   // only a route that really climbs counts
 a.path=p;a.hsw={kind:plan.kind,pts,i:0,st:'go',t:0,home:[a.x,a.z],key};HS.stats.started++;return true}
function strollEnd(a){const H=a.hsw;a.hsw=null;const R=typeof RT!=='undefined'?RT.stOf(a):null;if(R){R.go=1;R.t=0}a.sit=0}
function strollTick(a,dt){const H=a.hsw;
 if(a.path.length){moveA(a,dt);H.t+=dt;if(H.t>240){a.path=[];strollEnd(a)}return}
 if(H.st==='go'){const q=H.pts[H.i];const r=H.kind==='visit'?null:null;H.t=0;
  if(H.kind==='visit'){H.st='stay';H.stay=C.stayMin+HSG.h01(seedS()+'|stay|'+a.rtid+'|'+H.key)*(C.stayMax-C.stayMin);a.face=a.face;return}
  H.i++;if(H.i<H.pts.length){const n=H.pts[H.i],p=route(a,n[0],n[1],n[2]);if(p&&p.length){a.path=p;return}}
  H.st='back';const p=route(a,H.home[0],H.home[1]);if(p&&p.length)a.path=p;else strollEnd(a);return}
 if(H.st==='stay'){H.stay-=dt;if(H.stay<=0){H.st='back';const p=route(a,H.home[0],H.home[1]);if(p&&p.length)a.path=p;else strollEnd(a)}return}
 if(H.st==='back'){HS.stats[H.kind==='visit'?'visits':'strolls']++;strollEnd(a)}}
function wrap(){if(HS.wrapped||typeof wTick!=='function'||typeof moveA!=='function')return;HS.wrapped=true;const _w=wTick;
 wTick=function(a,dt){if(a.hsw){try{strollTick(a,dt)}catch(e){console.warn('hsgrow stroll',e);a.hsw=null}return}
  if(HS.tuned&&dayF*24>=C.hourFrom&&dayF*24<=C.hourTo){try{if(strollStart(a))return strollTick(a,dt)}catch(e){console.warn('hsgrow start',e)}}
  return _w(a,dt)}}
// ---- 3. second-floor platforms ----
const VIEW=new Map();
const lotBlocked=(x,z)=>{for(const Q of lots){const b=Q.b;if(!b||b.off)continue;if(x>b.x0-.25&&x<b.x1+.25&&z>b.z0-.25&&z<b.z1+.25)return true}return false};
function dropView(id){const v=VIEW.get(id);if(!v)return;for(const m of v){scene.remove(m);if(m.geometry!==GB)m.geometry.dispose()}VIEW.delete(id)}
function drawPf(pf,R){dropView(pf.id);const age=Math.max(0,(T-pf.bornT)/40),tint=c=>{const f=Math.max(.8,1.06-age*.2),r=Math.min(255,((c>>16)&255)*f)|0,g=Math.min(255,((c>>8)&255)*f)|0,b=Math.min(255,(c&255)*f)|0;return(r<<16)|(g<<8)|b};
 const P=HSG.pieces(pf.g,R,{groundY:(x,z)=>hAt(x,z),tint}),SC=sculpt();for(const p of P)SC.add(GB,p.c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz);VIEW.set(pf.id,[SC.mesh(scene)])}
function mergeDawn(){const B=window.__BAL,U=window.__UWL;if(!B||!U||typeof UPW==='undefined')return;
 const balcs=B.list.filter(r=>r.state==='done'),links=U.links.filter(k=>k.state==='done'),gs=HSG.groups(balcs,links,T),seen=new Set();
 for(const g of gs){seen.add(g.id);const sig=g.ids.join(',')+'|'+g.links.join(',');let pf=HS.pf.get(g.id);if(pf&&pf.sig===sig)continue;
  const R=HSG.raster(g,{onDeck:(b,x,z)=>B.BALC.onDeck(b,x,z,0),blocked:lotBlocked});if(!R)continue;
  const fresh=!pf;if(pf){for(const id of pf.decks)UPW.remove(id);dropView(g.id)}
  pf={id:g.id,sig,g,R,bornT:pf?pf.bornT:T,decks:[],ids:g.ids.slice(),links:g.links.slice()};HS.pf.set(g.id,pf);
  HSG.paths(g,R).forEach((pts,i)=>{const id=g.id+':'+i;UPW.deck({id,level:g.level,pts,hw:.3,kind:'deck',owner:null});pf.decks.push(id)});
  for(const r of g.bs){if(!r.merged){r.merged=g.id;try{B.draw(r,1)}catch(e){}}}
  for(const k of g.ks){if(!k.merged){k.merged=g.id;try{U.draw(k,true)}catch(e){}}}
  drawPf(pf,R);UPW.st.dirty=1;
  if(fresh){HS.stats.merged++;say_('Day '+day+': the second-floor walkways in one quarter ('+g.ids.length+' decks) have been floored over into a single platform.');try{OORT.emit('hanging.merged',{id:g.id,decks:g.ids.length,level:g.level})}catch(e){}}}
 for(const [id,pf] of Array.from(HS.pf)){if(seen.has(id))continue;for(const d of pf.decks)UPW.remove(d);dropView(id);HS.pf.delete(id);
  for(const r of B.list)if(r.merged===id){r.merged=null;try{B.draw(r,1)}catch(e){}}for(const k of U.links)if(k.merged===id){k.merged=null;try{U.draw(k,true)}catch(e){}}}}
OORT.on('dawn','hsgrow',()=>{try{if(!tune())return;wrap();mergeDawn()}catch(e){console.warn('hsgrow dawn',e)}},{order:73});
// a loaded game starts the day with decks already finished: merge on the first frame after resume too
OORT.sub('save.resumed',()=>{try{if(tune()){wrap();mergeDawn()}}catch(e){}});
window.__HSG={HSG,HS,route:(a,x,z,y)=>route(a,x,z,y),tune,mergeDawn,strollStart,strollTick,adjacency,get platforms(){return Array.from(HS.pf.values())},get stats(){return HS.stats}};
})();
"""+_hs_anchor)
