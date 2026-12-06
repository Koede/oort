# adopt group: boardwalk (modules/boardwalk.js). Tiered boardwalks, features, pavilions, undercroft and rock coves ported from the top-down sim (Forest, 5-6 Dec 2026: "Let's build it for real").
# Needs the hsgrow group (zhsgrow.py) and so balcony, tall, upperwalk and uwlinks. With any missing it prints a line and changes nothing. Named zj... so it sorts after zhsgrow.py.
# Wires, all lazily at the dawns so group order does not matter:
#  1. switches off hsgrow's own level-1 merge (HSG.CFG.minDecks) and merges boardwalks on EVERY deck level 1..5 itself (BWK.tiers): level k only over the core of level k-1 (taper);
#  2. wraps TALL.desire so core houses may grow past the density target and edge houses stop one storey above their boardwalk;
#  3. dresses each boardwalk: stalls, performers, tarot tents, ring beds, fountains (6+ and 8+ houses), pavilions and pagodas on houses ringed by one boardwalk,
#     and the undercroft (lanterns, door mats from day 6, lean-to rooms from day 18, counted from the link's birth);
#  4. seeded rock headland points and sea stacks off the Tidewrack cliff (BWK.coast). The baked terrain is not touched.
# Names added to the game closure: BWK (module). Global: window.__BWK. No save section: boardwalks, features, pavilions and the undercroft are recomputed from finished balconies and links.
import os
_bw_js=os.environ.get('BOARDWALK_JS','/mnt/project-files/oort-game/modules/boardwalk.js')
_bw_anchor="OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});"
if "adopt group: hsgrow" not in s:
    print('boardwalk: skipped (needs the hsgrow group in the build)')
else:
    rep(_bw_anchor,"""
// ---------- adopt group: boardwalk (boardwalk.js): tiered boardwalks from the sim ----------
"""+open(_bw_js,encoding='utf8').read()+r"""
(function(){
const BW={pf:new Map(),prev:[],pmax:new Map(),pcore:new Map(),wrapped:false,rocks:null,stats:{tiers:0,features:0,pavilions:0,pagodas:0,under:0}};
const say_=m=>{try{if(!fast&&typeof log==='function')log(m)}catch(e){}};
const seedS=()=>String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:'');
const GLOWM=new THREE.MeshBasicMaterial({color:0xffc86a});
const lotsBy=()=>{const m=new Map();for(const L of lots)m.set(window.__BAL.BALC.lotKey(L),L);return m};
const lotBlocked=(x,z)=>{for(const Q of lots){const b=Q.b;if(!b||b.off)continue;if(x>b.x0-.25&&x<b.x1+.25&&z>b.z0-.25&&z<b.z1+.25)return true}return false};
const VIEW=new Map();
function dropView(id){const v=VIEW.get(id);if(!v)return;for(const m of v){scene.remove(m);if(m.geometry!==GB)m.geometry.dispose()}VIEW.delete(id)}
const MH=window.__HSG;
// ---- taper: core houses may grow past the density target, edge houses stop one storey above their boardwalk ----
function wrapTall(){const TL=window.__TALL;if(!TL||!TL.TALL||TL.TALL.desire._bw)return;const T0=TL.TALL,prev=T0.desire,key=window.__BAL.BALC.lotKey;
 T0.desire=function(L,ctx){const k=key(L),pm=BW.pmax.get(k)||0,pc=BW.pcore.get(k)||0;if(!pm)return prev(L,ctx);let c2=ctx;
  if(pc===pm)c2=Object.assign({},ctx,{near:Q=>{const r=(ctx&&ctx.near?ctx.near(Q):[]).slice();while(r.length<2*(pm+1))r.push({d:0,storeys:BWK.CFG.maxStoreys});return r}});
  const t=prev(L,c2);if(!t)return 0;return t>BWK.taper(t-1,t,{pmax:pm,pcore:pc})?0:t};T0.desire._bw=1}
// ---- drawing ----
function addPieces(SC,GL,P,tint){for(const p of P){const c=tint?tint(p.c):p.c;(p.st===3?GL:SC).add(GB,c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz)}}
function mkMeshes(SC,GL){const out=[];const a=SC.mesh(scene);out.push(a);const g=GL.mesh(scene);g.material=GLOWM;out.push(g);return out}
function solidAt(pf,x,z){const R=pf&&pf.R;if(!R)return false;const i=Math.floor((x-R.x0)/R.C),j=Math.floor((z-R.z0)/R.C);return i>=0&&j>=0&&i<R.W&&j<R.H&&R.solid[j*R.W+i]===1}
function drawPlanks(pf){const g=pf.g2,age=Math.max(0,(T-pf.bornT)/40),tint=c=>{const f=Math.max(.8,1.06-age*.2),r=Math.min(255,((c>>16)&255)*f)|0,gg=Math.min(255,((c>>8)&255)*f)|0,b=Math.min(255,(c&255)*f)|0;return(r<<16)|(gg<<8)|b};
 const lower=pf.g.level>1?BW.pf.get(pf.lowerId):null;
 const P=MH.HSG.pieces(g,pf.R,{groundY:(x,z)=>pf.g.level>1?(lower&&solidAt(lower,x,z)?g.y-3.4:g.y-12):hAt(x,z),tint}),SC=sculpt(),GL=sculpt();addPieces(SC,GL,P);
 dropView(pf.id+':p');VIEW.set(pf.id+':p',mkMeshes(SC,GL))}
function drawDress(pf,lm){const g=pf.g,SC=sculpt(),GL=sculpt(),y=g.y,seed=seedS();let nF=0,nP=0,nU=0;
 // features on long spans of a big boardwalk, each on a small square bay with its own walk deck
 for(const f of pf.feat){addPieces(SC,GL,BWK.featurePieces(f,(x,z)=>g.level>1?y-3.4:hAt(x,z)));nF++}
 // pavilions and pagodas
 for(const [hk,kind] of pf.pav){const L=lm.get(hk);if(!L)continue;const D=window.__BAL.BALC.dims(L)||{};const hw=D.hw||D.r||3,hd=D.hd||D.r||3,fl=window.__BAL.BALC.floors(L);
  addPieces(SC,GL,BWK.pavilionPieces({x:L.x,z:L.z,hw,hd,rot:L.rot||0,y,yTop:(L.y||0)+.4+fl*3.5+(L.kind==='tower'?1.0:1.2)},kind));kind==='pagoda'?BW.stats.pagodas++:BW.stats.pavilions++;nP++}
 // upper-tier buildings: lopsided cabins perched on the houses that top this boardwalk, and tall flats bridging the long core spans
 let nU2=0;for(const u of BWK.uppers(g,{pmax:BW.pmax||new Map(),pcore:BW.pcore||new Map()},seed)){
  if(u.kind==='perch'){const L=lm.get(u.house);if(!L||L.kind==='tower'||pf.pav.has(u.house))continue;const D=window.__BAL.BALC.dims(L)||{};if(D.round)continue;const fl=window.__BAL.BALC.floors(L);
   addPieces(SC,GL,BWK.perchPieces({x:L.x,z:L.z,hw:D.hw||3,hd:D.hd||3,rot:L.rot||0,yTop:(L.y||0)+.4+fl*3.5},u));BW.stats.perches=(BW.stats.perches||0)+1;nU2++}
  else{const k=g.links.find(q=>q.id===u.link);if(!k)continue;addPieces(SC,GL,BWK.aptPieces(Object.assign({ax:k.ea[0],az:k.ea[2],bx:k.eb[0],bz:k.eb[2],y},u)));BW.stats.apts=(BW.stats.apts||0)+1;nU2++}}
 // undercroft: the space under the boardwalk, one level down (the ground for level 1)
 const base=g.level>1?y-3.4:null;
 for(const k of g.links){const age=k.bornT!=null?T-k.bornT:0;
  addPieces(SC,GL,BWK.underPieces({a:[k.ea[0],k.ea[2]],b:[k.eb[0],k.eb[2]],y:base,hwA:0,hwB:0,w:Math.max(2.4,2*(k.hw||1.6)),gap:k.len,age,deckY:y,id:k.id,floor:g.level===1},(x,z)=>hAt(x,z)));nU++}
 BW.stats.under=Math.max(BW.stats.under,nU);dropView(pf.id+':d');VIEW.set(pf.id+':d',mkMeshes(SC,GL))}
// the dressing changes with age and members: a signature of everything that shows
function dressSig(g,feat,pav){let s=JSON.stringify(BWK.uppers(g,{pmax:BW.pmax||new Map(),pcore:BW.pcore||new Map()},seedS()))+g.ids.join(',')+'|'+feat.map(f=>f.id+f.k).join(',')+'|'+Array.from(pav).map(e=>e.join(':')).join(',')+'|';
 for(const k of g.links){const u=BWK.under(k.bornT!=null?T-k.bornT:0,k.len+0,k.len);s+=u.lanterns+(u.mats?'m':'')+u.fill+';'}return s}
function mergeDawn(){const B=window.__BAL,U=window.__UWL;if(!B||!U||typeof UPW==='undefined')return;
 const balcs=B.list.filter(r=>r.state==='done'),links=U.links.filter(k=>k.state==='done');
 const t=BWK.tiers(balcs,links,T,BW.prev);BW.prev=t.gs;BW.pmax=t.pmax;BW.pcore=t.pcore;
 const lm=lotsBy(),seen=new Set(),byId=new Map(balcs.map(r=>[r.id,r]));
 for(const g of t.gs){seen.add(g.id);const g2=Object.assign({},g,{ks:g.links});g2.bs=g.bs;
  const msig=g.ids.join(',')+'|'+g.links.map(k=>k.id).join(',');let pf=BW.pf.get(g.id);
  const lower=t.gs.find(q=>q.level===g.level-1);const lid=lower?lower.id:null;
  if(!pf||pf.msig!==msig){const R=MH.HSG.raster(g2,{onDeck:(b,x,z)=>B.BALC.onDeck(b,x,z,0),blocked:lotBlocked});if(!R)continue;
   const fresh=!pf;if(pf){for(const id of pf.decks)UPW.remove(id)}
   pf={id:g.id,msig,g,g2,R,bornT:pf?pf.bornT:T,decks:[],dsig:'',lowerId:lid,feat:[],pav:new Map(),fdecks:[]};BW.pf.set(g.id,pf);
   MH.HSG.paths(g2,R).forEach((pts,i)=>{const id=g.id+':'+i;UPW.deck({id,level:g.level,pts,hw:.3,kind:'deck',owner:null});pf.decks.push(id)});
   for(const r of g.bs){if(r.merged!==g.id){r.merged=g.id;try{B.draw(r,1)}catch(e){}}}
   for(const k of g.links){if(k.merged!==g.id){k.merged=g.id;try{U.draw(k,true)}catch(e){}}}
   drawPlanks(pf);UPW.st.dirty=1;
   if(fresh){BW.stats.tiers++;say_('Day '+day+': '+(g.level===1?'the second-floor walkways':'the level '+(g.level+1)+' walkways')+' in one quarter ('+g.houses.size+' houses) have been floored over into a boardwalk.');try{OORT.emit('boardwalk.merged',{id:g.id,houses:g.houses.size,level:g.level})}catch(e){}}}
  else{pf.g=g;pf.g2=g2;pf.lowerId=lid}
  // features
  const feat=BWK.features(g,seedS());
  // ringed houses
  const pav=new Map();for(const hk of g.houses){const L=lm.get(hk);if(!L)continue;const D=B.BALC.dims(L)||{},r=D.r||Math.max(D.hw||3,D.hd||3);
   const segs=g.links.filter(k=>{const a=byId.get(k.a),b=byId.get(k.b);return!(a&&a.house===hk)&&!(b&&b.house===hk)}).map(k=>({ax:k.ea[0],az:k.ea[2],bx:k.eb[0],bz:k.eb[2]}));
   if(BWK.ringed({x:L.x,z:L.z,r},segs,(x,z)=>g.bs.some(b=>b.house!==hk&&B.BALC.onDeck(b,x,z,0)))){const levs=B.BALC.levels(L),top=levs.length&&Math.max.apply(null,levs)===g.level;pav.set(hk,BWK.pavKind(g.level,top,L.x,L.z,seedS()))}}
  const ds=dressSig(g,feat,pav);
  if(pf.dsig!==ds){pf.dsig=ds;pf.feat=feat;pf.pav=pav;
   for(const id of pf.fdecks)UPW.remove(id);pf.fdecks=[];
   for(const f of feat){const id=g.id+':f'+f.id,c=Math.cos(f.yaw),s2=Math.sin(f.yaw);UPW.deck({id:g.id+':fa'+f.id,level:g.level,pts:[[f.x-s2*1.7,f.z-c*1.7,f.y],[f.x+s2*1.7,f.z+c*1.7,f.y]],hw:.3,kind:'deck',owner:null});UPW.deck({id:g.id+':fb'+f.id,level:g.level,pts:[[f.x-c*1.7,f.z+s2*1.7,f.y],[f.x+c*1.7,f.z-s2*1.7,f.y]],hw:.3,kind:'deck',owner:null});pf.fdecks.push(g.id+':fa'+f.id,g.id+':fb'+f.id)}
   BW.stats.features=Math.max(BW.stats.features,feat.length);UPW.st.dirty=1;
   try{drawDress(pf,lm)}catch(e){console.warn('boardwalk dress',e)}}}
 for(const [id,pf] of Array.from(BW.pf)){if(seen.has(id))continue;for(const d of pf.decks.concat(pf.fdecks))UPW.remove(d);dropView(id+':p');dropView(id+':d');BW.pf.delete(id);
  for(const r of B.list)if(r.merged===id){r.merged=null;try{B.draw(r,1)}catch(e){}}for(const k of U.links)if(k.merged===id){k.merged=null;try{U.draw(k,true)}catch(e){}}}}
// ---- coves and sea stacks ----
function drawCoast(){if(BW.rocks||typeof THREE==='undefined')return;const plan=BWK.coast(seedS());const SEA=-12;
 // strata like the cliff face: warm grey, pinkish beige, brown, from the waterline up; flat shaded, jittered rings
 const COL=[0x6f665a,0x9a8670,0x8b7a68,0xa8927a],mats=COL.map(c=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:1,metalness:0}));
 const grp=new THREE.Group();grp.name='boardwalk-coast';const rng=k=>BWK.h01(seedS()+'|rock|'+k);
 const col=(x,z,r0,r1,h,y0,k,mi)=>{const g=new THREE.CylinderGeometry(r1,r0,h,8,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const j=1+(rng(k+':'+i)-.5)*.3;p.setX(i,p.getX(i)*j);p.setZ(i,p.getZ(i)*j);if(p.getY(i)>0)p.setY(i,p.getY(i)+(rng(k+'y'+i)-.5)*h*.12)}
  g.computeVertexNormals();const me=new THREE.Mesh(g,mats[mi%mats.length]);me.position.set(x,y0+h/2,z);me.rotation.y=rng(k+'r')*6.28;grp.add(me);return me};
 // a sea stack: a tapering column in three strata, wider at the waterline, a little ragged on top
 plan.stacks.forEach((s,i)=>{let y=SEA-1.5;const hs=[s.h*.5,s.h*.32,s.h*.18];let r=s.r*1.15;s.tiers.forEach((t,j)=>{const h=hs[j],r1=r*(j===2?.55:.8);col(s.x+t.dx,s.z+t.dz,r,r1,h+1.5,y,'s'+i+'.'+j,i+j);y+=h;r=r1})});
 // a headland point: overlapping columns from the cliff foot out and round, tallest at the root and stepping down to the tip, so the shore bends into a cove
 plan.points.forEach((p,i)=>p.pts.forEach((q,j)=>{col(q.x,q.z,q.r*1.5,q.r*1.0,q.h+2,SEA-1.8,'p'+i+'.'+j,i+j);if(j<8)col(q.x+.3,q.z-.2,q.r*.9,q.r*.55,q.h*.45+1,SEA-1.8+q.h*.8,'p'+i+'t'+j,i+j+1)}));
 scene.add(grp);BW.rocks={grp,plan}}
// real coves: cut the sculpted sea cliff (polish.js ugCliff) back below the lip; the 6000 m sea plane at y -12 already floods the recess
function carveCoves(){if(BW.carved)return true;const m=scene.children.find(o=>o.name==='ugCliff');if(!m||!m.geometry||!m.geometry.attributes.position)return false;
 const cv=BWK.coves(seedS()),pos=m.geometry.attributes.position,sd=seedS();let n=0;
 for(let i=0;i<pos.count;i++){const d=BWK.recess(pos.getX(i),pos.getY(i),cv,sd);if(d>0){pos.setZ(i,pos.getZ(i)-d);n++}}
 pos.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere();BW.carved={n,cv};return true}
OORT.on('frame','boardwalk-carve',()=>{try{if(!BW.carved)carveCoves();if(!BW.rocks)drawCoast()}catch(e){BW.carved={err:1};console.warn('boardwalk carve',e)}},{order:90});
function frameOnce(){try{drawCoast()}catch(e){console.warn('boardwalk coast',e)}}
OORT.on('dawn','boardwalk-tune',()=>{try{if(MH&&MH.HSG)MH.HSG.CFG.minDecks=1e9;MH.HSG.CFG.maxCells=24000;wrapTall()}catch(e){console.warn('boardwalk tune',e)}},{order:72});
OORT.on('dawn','boardwalk',()=>{try{if(MH&&MH.HSG)MH.HSG.CFG.minDecks=1e9;MH.HSG.CFG.maxCells=24000;wrapTall();mergeDawn();frameOnce()}catch(e){console.warn('boardwalk dawn',e)}},{order:74});
OORT.sub('save.resumed',()=>{try{if(MH&&MH.HSG)MH.HSG.CFG.minDecks=1e9;MH.HSG.CFG.maxCells=24000;wrapTall();mergeDawn();frameOnce()}catch(e){}});
window.__BWK={seedS,carveCoves,get carved(){return BW.carved},redress:pf=>drawDress(pf,lotsBy()),dbg:()=>{const B=window.__BAL,U=window.__UWL,bl=B.list.filter(r=>r.state==='done'),ln=U.links.filter(k=>k.state==='done'),t=BWK.tiers(bl,ln,T,[]);const lv={};for(const k of ln)lv[k.level]=(lv[k.level]||0)+1;return{T,day,bal:bl.length,links:ln.length,lv,groups:t.gs.map(g=>[g.id,g.houses.size,g.links.length]),bornT:ln.slice(0,3).map(k=>k.bornT),len:ln.slice(0,6).map(k=>k.len)}},BWK,BW,mergeDawn,drawCoast,wrapTall,get platforms(){return Array.from(BW.pf.values())},get stats(){return BW.stats},get views(){return VIEW.size}};
})();
"""+_bw_anchor)
