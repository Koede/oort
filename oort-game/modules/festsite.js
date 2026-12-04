// ---------- festsite: WHERE each festival gathers, and how the crowd's feet feed the worn paths ----------
// Forest (3 Dec 2026): "each season brings a gathering that changes how villagers walk and use the roads ... perhaps not always in the town square."
// festivals.js decides WHEN (calendar, readiness). This module decides WHERE, by rules read from the town's layout, never by dice and never by a day number:
//   fit      each festival lists the kinds of place that suit it (a boat blessing wants water, a court wants the castle gate, a fair can go several places)
//   reach    how many adults live close enough to walk there (straight line stands in for the least-cost path the walkers will really take)
//   room     whether the place holds the crowd the festival expects (about half the adults)
//   weather  rain keeps the crowd off open ground; snow off the quay
//   fresh    a place used by the last few gatherings is worn out for a while, so a town with a meadow and a terrace does not hold everything on the square
//   trail    a place already reached by worn footpaths is a little more attractive than a pathless one (people go where the road is)
// Same layout and same history always give the same site: there is no random number in this file (the world seed only shapes the town itself).
// While the festival is open: crowdevents' gather ring, routines' 'Z' (plaza) point, the bunting ring and the dressing centre all move to the site, and the
// villagers' ordinary least-cost routing carries them there, so traffic shifts for the day. Foot wear on that day counts HALF and each ground cell can gain at most
// WEAR_CAP tread from one festival day (a path shows at tread 6), so a festival can start a track or deepen one but never pave a road by itself.
// Exposes OORT.festsite {cur, centre(), history, choose(), venues()}. Pure part is node-testable: require('./festsite.js') gives FST.
const FST=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const C={REACH_D:90,ROOM_PER_M2:.5,ATTEND:.5,FRESH:.55,SAME_FEST:.8,SAME_SEASON:.7,HIST_N:4,TRAIL_BONUS:.12,TRAIL_AT:40,WET_EXPOSED:.4,SNOW_EXPOSED:.6,MAX_PEOPLE:240,WEAR_CAP:3,WEAR_SCALE:.5,PLAZA_R:14};
// kinds of place. words: how the toast names it. exposed: 0 covered or sheltered .. 1 open to the sky. r: crowd radius in metres.
const KINDS={
 plaza:{words:'the plaza',exposed:.4,r:14},quay:{words:"the Fishers' Quay",exposed:.7,r:9},meadow:{words:'the open meadow',exposed:1,r:16},
 hillside:{words:'the cliff terrace',exposed:.8,r:11},tower:{words:'the foot of the Tower',exposed:.4,r:10},castle:{words:'the castle gate',exposed:.5,r:12},
 pool:{words:'the Still Pool',exposed:.3,r:8},cave:{words:'the cave mouth',exposed:.5,r:9},gorge:{words:'the gorge rail',exposed:.6,r:9},post:{words:'the Wardens post',exposed:.5,r:8},
 mill:{words:'the windmill ledge',exposed:.8,r:11},sawpit:{words:'the sawpit',exposed:.6,r:9},wall:{words:'the largest wall',exposed:.7,r:11},archive:{words:'the Archive steps',exposed:.3,r:8}};
// which kinds suit each festival (weight 0..1). Festivals tied to one place list one kind; the gatherings that suit several list several, and those are the ones that travel.
const FIT={
 F01:{plaza:1,pool:.7,tower:.6},F02:{pool:1,hillside:.5},F03:{hillside:1,tower:.8,plaza:.6,quay:.5},F04:{mill:1,meadow:.8,plaza:.6},
 F05:{castle:1,tower:.7},F06:{sawpit:1},F07:{pool:1},F08:{wall:1},F09:{cave:1,gorge:.6},F10:{plaza:1,meadow:.9,quay:.6},
 F11:{plaza:1,quay:.8,meadow:.7,hillside:.5},F12:{post:1,castle:.5},F13:{gorge:1,tower:.6},F14:{gorge:1},F15:{archive:1,tower:.5},
 F16:{plaza:1,hillside:.7,tower:.6},F17:{quay:1},F18:{quay:1,meadow:.35}};
// ---- pure scoring ----
// venue {id,kind,x,z,r?}; env {people:[{x,z}], pop, wet, snow, hist:[{fest,venue}] newest last, trail(x,z)->tread, fest id}
const capOf=v=>Math.PI*(v.r||KINDS[v.kind].r)**2*C.ROOM_PER_M2;
function reachOf(v,people){if(!people||!people.length)return .6;let s=0;for(const p of people)s+=Math.hypot(p.x-v.x,p.z-v.z);return 1/(1+(s/people.length)/C.REACH_D)}
function scoreOf(fest,v,env){const fit=(FIT[fest]||{})[v.kind];if(!fit)return null;const K=KINDS[v.kind],people=env.people||[];
 const reach=.55+.45*reachOf(v,people)*2,                         // reach in 0..1, a middling town centre gives about .5, so the term sits near 1
  need=Math.max(10,(env.pop||people.length||40)*C.ATTEND),room=clamp(capOf(v)/need,.35,1),
  wx=(env.wet?(1-K.exposed*(1-C.WET_EXPOSED)):1)*(env.snow&&v.kind==='quay'?C.SNOW_EXPOSED:1),
  hist=(env.hist||[]).slice(-C.HIST_N);let fr=1;for(let i=0;i<hist.length;i++){if(hist[i].venue===v.id)fr*=C.FRESH}
  if(env.season){for(const h of (env.hist||[])){if(h.venue===v.id&&h.season===env.season&&h.year===env.year)fr*=C.SAME_SEASON}}
  const last=[...(env.hist||[])].reverse().find(h=>h.fest===fest);if(last&&last.venue===v.id)fr*=C.SAME_FEST;
  const tr=1+C.TRAIL_BONUS*clamp(((env.trail?env.trail(v.x,v.z):0)||0)/C.TRAIL_AT,0,1);
 return{score:fit*Math.min(reach,1.3)*room*wx*fr*tr,fit,reach,room,wx,fr,tr}}
// choose: best score, ties broken by venue id (text order), so the same inputs always return the same site. Falls back to the plaza, then to any venue.
function choose(fest,venues,env){let best=null;for(const v of venues){const s=scoreOf(fest,v,env);if(!s)continue;if(!best||s.score>best.s.score+1e-9||(Math.abs(s.score-best.s.score)<=1e-9&&v.id<best.v.id))best={v,s}}
 if(best)return{venue:best.v,why:best.s};const pl=venues.find(v=>v.kind==='plaza')||venues[0];return pl?{venue:pl,why:{score:0,fallback:true}}:null}
// ---- wear gate: crowd tread counts half and a cell gains at most WEAR_CAP per festival day ----
function wearGate(map,cell,amt){const got=map.get(cell)||0;if(got>=C.WEAR_CAP)return 0;const a=Math.min(amt*C.WEAR_SCALE,C.WEAR_CAP-got);map.set(cell,got+a);return a}
const S={cur:null,hist:[],wear:new Map(),wearTotal:0,wearCells:0};
// the site for an opened festival run (key 'F11:2'): chosen once and kept for the day, even if the town changes during it
function siteFor(run,venues,env){const key=run.f+':'+run.year;if(S.cur&&S.cur.key===key)return S.cur;
 const r=choose(run.f,venues,Object.assign({hist:S.hist,season:run.season,year:run.year},env));if(!r)return null;const v=r.venue;
 S.cur={key,fest:run.f,year:run.year,venue:v.id,kind:v.kind,x:v.x,z:v.z,r:v.r||KINDS[v.kind].r,name:KINDS[v.kind].words,score:+(r.why.score||0).toFixed(3),moved:v.kind!=='plaza'};
 S.hist.push({fest:run.f,year:run.year,venue:v.id,kind:v.kind,season:run.season||null});if(S.hist.length>24)S.hist.shift();S.wear.clear();return S.cur}
function endDay(){const o={cells:S.wear.size,total:[...S.wear.values()].reduce((a,b)=>a+b,0)};S.wearCells=o.cells;S.wearTotal=o.total;S.cur=null;S.wear.clear();return o}
function save(){return{v:1,hist:S.hist.slice(),cur:S.cur?Object.assign({},S.cur):null}}
function load(d){S.hist=[];S.cur=null;S.wear.clear();if(!d)return;S.hist=(d.hist||[]).slice(-24);if(d.cur&&d.cur.key)S.cur=Object.assign({},d.cur)}
function reset(){S.hist=[];S.cur=null;S.wear.clear();S.wearTotal=S.wearCells=0}
const API={C,KINDS,FIT,S,capOf,reachOf,scoreOf,choose,wearGate,siteFor,endDay,save,load,reset};
return API})();
if(typeof module!=='undefined')module.exports=FST;

// ---- game wiring (browser only, inlined in the game closure after festivals.js, dressing.js, crowdevents.js, routines.js and paths.js) ----
if(typeof OORT!=='undefined'&&typeof FS!=='undefined'&&typeof lots!=='undefined'&&typeof agents!=='undefined'){
 const Z0=[0,-40],safe=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
 let _vk='',_vv=[];
 // venues: every place the town really has right now. Fixed places come from the world; the meadow and terrace are found by looking at free ground.
 const nearRiver=(x,z,m)=>{if(typeof RIV==='undefined')return false;for(let i=0;i<RIV.length-1;i++){const A=RIV[i],B=RIV[i+1],dx=B[0]-A[0],dz=B[1]-A[1],t=clamp(((x-A[0])*dx+(z-A[1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(A[0]+dx*t-x,A[1]+dz*t-z)<m)return true}return false};
 const open=(x,z,r)=>{if(nearRiver(x,z,r+8))return false;if(z>-6||z<-215||x<-160||x>150)return false;for(const l of lots){if(!(l.done||l.active))continue;if(Math.hypot(l.x-x,l.z-z)<(l.rad||4)+r)return false}
  if(typeof BZC!=='undefined'&&Math.hypot(BZC.x-x,BZC.z-z)<r+34)return false;for(const p of[QW,MY,SP,ML,BK])if(p&&Math.hypot(p.x-x,p.z-z)<r+10)return false;for(const p of plots||[])if(Math.hypot(p.x-x,p.z-z)<r+6)return false;return true};
 const slopeAt=(x,z)=>Math.max(Math.abs(hAt(x+3,z)-hAt(x-3,z)),Math.abs(hAt(x,z+3)-hAt(x,z-3)))/6;
 function sample(kind){let best=null;const pz=Z0;for(let x=-150;x<=140;x+=8)for(let z=-206;z<=-8;z+=8){const d=Math.hypot(x-pz[0],z-pz[1]);if(d<28||d>105)continue;
   const R=KINDS.meadow.r,sl=slopeAt(x,z);if(!open(x,z,kind==='meadow'?R:KINDS.hillside.r))continue;
   let sc;if(kind==='meadow'){if(sl>.07)continue;sc=-d-sl*400}else{if(sl<.09||sl>.34)continue;sc=hAt(x,z)-d*.05-sl*20}
   if(!best||sc>best.sc+1e-9||(Math.abs(sc-best.sc)<=1e-9&&(x<best.x||(x===best.x&&z<best.z))))best={x,z,sc}}
  return best}
 const KINDS=FST.KINDS;
 function venues(){const done=l=>l.done,K=k=>lots.find(l=>l.kind===k&&done(l)),key=lots.filter(done).length+'|'+(typeof FI!=='undefined'&&FI.quay?1:0)+'|'+(typeof BZ!=='undefined'&&BZ.floor?1:0);if(key===_vk&&_vv.length)return _vv;_vk=key;const V=[];
  V.push({id:'plaza',kind:'plaza',x:Z0[0],z:Z0[1]});
  if(typeof FI!=='undefined'&&FI.quay&&FI.pad&&FI.pad.position)V.push({id:'quay',kind:'quay',x:FI.pad.position.x,z:FI.pad.position.z});
  const tw=K('tower')||K('great');if(tw)V.push({id:'tower',kind:'tower',x:tw.x,z:tw.z+(tw.rad||4)+3});
  const ca=K('castle');if(ca){const g=safe(()=>CE.cfg.raidGate,null);V.push({id:'castle',kind:'castle',x:g?g[0]:ca.x,z:g?g[1]:ca.z+(ca.rad||6)+3})}
  const tp=K('temple');V.push({id:'pool',kind:'pool',x:tp?tp.x+Math.sin(tp.rot||0)*((tp.rad||4)+2):-15.4,z:tp?tp.z+Math.cos(tp.rot||0)*((tp.rad||4)+2):-9.3});
  V.push({id:'cave',kind:'cave',x:73,z:-4},{id:'gorge',kind:'gorge',x:120,z:-5});
  if(agents.some(a=>a.cls==='warden'))V.push({id:'post',kind:'post',x:70,z:-12});
  if(typeof MILL!=='undefined'||K('windmill')||typeof ML!=='undefined')V.push({id:'mill',kind:'mill',x:ML.x+3,z:ML.z+3});
  if(typeof SP!=='undefined')V.push({id:'sawpit',kind:'sawpit',x:SP.x,z:SP.z+4});
  const ar=K('library')||K('archive');if(ar)V.push({id:'archive',kind:'archive',x:ar.x,z:ar.z+(ar.rad||4)+2});
  const big=lots.filter(done).sort((a,b)=>(b.rad||0)-(a.rad||0)||(a.id<b.id?-1:1))[0];if(big)V.push({id:'wall',kind:'wall',x:big.x,z:big.z+(big.rad||4)+3});
  const m=sample('meadow');if(m)V.push({id:'meadow',kind:'meadow',x:m.x,z:m.z});const h=sample('hillside');if(h)V.push({id:'hillside',kind:'hillside',x:h.x,z:h.z});
  _vv=V;return V}
 const env=()=>{const ppl=[];for(const a of agents){if(a.kid||a.dead||ppl.length>=FST.C.MAX_PEOPLE)continue;ppl.push({x:a.x,z:a.z})}
  const W=OORT.weather||{};return{people:ppl,pop:ppl.length,wet:(W.rain||0)>.5,snow:W.kind==='snow',trail:(x,z)=>{try{if(typeof tread==='undefined')return 0;let m=0;for(let dx=-8;dx<=8;dx+=4)for(let dz=-8;dz<=8;dz+=4){const c=CJ(z+dz)*GW+CI(x+dx);if(tread[c]>m)m=tread[c]}return m}catch(e){return 0}}}};
 // the site of the festival that is open right now (null when none). The first caller of the day triggers the choice; everyone after gets the same answer.
 const cur=()=>{const U=OORT.festival;if(!U||!U.open||!U.cur)return null;const run={f:U.cur.id,year:U.cur.year,season:U.season};if(FST.S.cur&&FST.S.cur.key===run.f+':'+run.year)return FST.S.cur;
  const s=FST.siteFor(run,venues(),env());if(s){safe(()=>OORT.emit('festival.site',s));if(s.moved&&typeof log==='function')log(`Day ${day}: the ${U.cur.name} gathers at ${s.name}.`)}return s};
 const centre=()=>{const s=cur();return s&&s.moved?{x:s.x,z:s.z}:null};
 OORT.festsite={get cur(){return cur()},centre,venues,choose:FST.choose,get history(){return FST.S.hist},api:FST,get wear(){return{cells:FST.S.wear.size,total:[...FST.S.wear.values()].reduce((a,b)=>a+b,0),last:{cells:FST.S.wearCells,total:FST.S.wearTotal}}}};
 // the words in the opening toast follow the site
 FS.E.where=(id,fallback)=>{const s=cur();return s&&s.moved?s.name:fallback};
 // crowdevents: the gather ring is the site (plaza keeps its own default)
 if(typeof CE!=='undefined'&&CE.cfg){const def=CE.cfg.plaza;Object.defineProperty(CE.cfg,'plaza',{configurable:true,enumerable:true,get(){const c=centre();return c?[c.x,c.z]:def},set(v){}})}
 // routines: 'Z' (the plaza point that festival, market and social rows resolve to) follows the site for the day
 if(window.__RT&&__RT.state&&__RT.state.ctx&&__RT.state.ctx.where){const w=__RT.state.ctx.where;Object.defineProperty(w,'Z',{configurable:true,enumerable:true,get(){const c=centre();return c?[c.x,c.z]:Z0},set(v){}})}
 // the bunting ring and lamps: the festival's own decor draws at the plaza or the quay; elsewhere this draws the same ring at the site
 // small props per site kind, original box geometry: a stage where a speaker or court stands, long tables for shared meals, little canopied stalls for fairs
 const PROPS={castle:'stage',tower:'stage',hillside:'stage',archive:'stage',meadow:'tables',mill:'tables',quay:'tables',pool:'tables',wall:'tables',cave:'stalls',gorge:'stalls',post:'stalls',sawpit:'stalls',plaza:'stalls'};
 function props(s,id,col){const g=new THREE.Group(),kind=PROPS[s.kind]||'tables',ang=Math.atan2(-14-s.z,0-s.x),M=(c,w,h,d,x,y,z,ry)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c}));m.position.set(s.x+x,hAt(s.x+x,s.z+z)+y,s.z+z);m.rotation.y=ry||0;g.add(m);return m};
  const wood=0x8a6a44,cloth=col.getHex(),cream=0xf2ead8;
  if(kind==='stage'){M(wood,7,.5,4,0,.25,0);M(wood,7,2.6,.3,0,1.8,-1.9);M(cloth,6.4,.5,.1,0,2.7,-1.7);M(wood,.3,.9,.3,-3.2,.95,2.2);M(wood,.3,.9,.3,3.2,.95,2.2);M(cloth,1.6,.9,.1,0,.8,2.05)}
  else if(kind==='tables'){for(let i=0;i<4;i++){const x=(i-1.5)*3.4;M(wood,2.8,.12,.9,x,.85,3);M(cream,2.9,.04,1,x,.93,3);M(wood,2.8,.45,.35,x,.45,4.1);M(wood,2.8,.45,.35,x,.45,1.9)}}
  else{for(let i=0;i<4;i++){const x=(i-1.5)*4.2,z=-3+(i%2)*1.2;M(wood,.18,2.2,.18,x-1,1.1,z);M(wood,.18,2.2,.18,x+1,1.1,z);M(wood,2.4,.9,1,x,.5,z-.3);const r=M(i%2?cloth:cream,2.8,.16,1.8,x,2.3,z);r.rotation.x=.18}}
  g.rotation.y=0;return g}
 const _dec=FS.E.decor;let MY_G=null,MY_P=null;
 FS.E.decor=(on,kit,id,at)=>{try{if(MY_G){scene.remove(MY_G);MY_G.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});MY_G=null}if(MY_P){scene.remove(MY_P);MY_P.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});MY_P=null}}catch(e){}
  const s=on?cur():null;if(!on||!s||!s.moved||s.kind==='quay'){_dec&&_dec(on,kit,id,at);if(!on)FST.endDay();else if(s&&s.moved){try{MY_P=props({x:s.x,z:s.z-2,kind:s.kind},id,new THREE.Color(0x4a9ab8));scene.add(MY_P)}catch(e){}}return}
  _dec&&_dec(false,kit,id,at);
  try{const P={x:s.x,z:s.z},R=Math.max(6,s.r*.9),N=Math.max(6,Math.round(R*.6)),H=3.4,KC={F03:0xffc060,F05:0xdfe8f2,F10:0xd0503c,F11:0xffb84c,F16:0x7a68a8,F01:0x4a78c8,F04:0xe8d29a},col=new THREE.Color(KC[id]||0xffc060),col2=new THREE.Color(0xf2ead8),g=new THREE.Group(),pos=[],cl=[],post=[],top=[];
   for(let i=0;i<N;i++){const a=i/N*Math.PI*2,x=P.x+Math.cos(a)*R,z=P.z+Math.sin(a)*R;top.push([x,hAt(x,z)+H,z]);post.push([x,hAt(x,z),z,x,hAt(x,z)+H,z])}
   const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(post.flat(),3));g.add(new THREE.LineSegments(pg,new THREE.LineBasicMaterial({color:0x6a4a2a})));
   for(let i=0;i<N;i++){const A=top[i],B=top[(i+1)%N],len=Math.hypot(B[0]-A[0],B[2]-A[2]),k=Math.max(3,Math.round(len/.9));
    for(let j=0;j<k;j++){const u=(j+.5)/k,x=A[0]+(B[0]-A[0])*u,z=A[2]+(B[2]-A[2])*u,y=A[1]+(B[1]-A[1])*u-Math.sin(Math.PI*u)*.9,c=(j+i)%2?col:col2;pos.push(x-.2,y,z,x+.2,y,z,x,y-.45,z);for(let q=0;q<3;q++)cl.push(c.r,c.g,c.b)}}
   const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));
   g.add(new THREE.Mesh(bg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
   const lp=[];for(const t of top)lp.push(t[0],t[1]+.25,t[2]);const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));g.add(new THREE.Points(lg,new THREE.PointsMaterial({color:0xffd890,size:.6,fog:false})));
   scene.add(g);MY_G=g;MY_P=props(s,id,col);scene.add(MY_P)}catch(e){}};
 // wear: while a festival is open every footstep on the ground counts half, and a cell gains at most WEAR_CAP from the day (a path shows at tread 6)
 if(typeof walk==='function'&&typeof CJ==='function'&&typeof tread!=='undefined'){const _walk=walk;
  walk=function(x,z,amt){const U=OORT.festival;if(!U||!U.open||z>-1.5)return _walk(x,z,amt);const a=FST.wearGate(FST.S.wear,CJ(z)*GW+CI(x),amt);if(a>0)_walk(x,z,a)}}
 // save: the history of sites (so rotation survives a resume) and the day's site
 if(OORT.save&&OORT.save.register)OORT.save.register('festsite',{version:1,order:64,save:()=>FST.save(),load:d=>{FST.load(d)}});
}
