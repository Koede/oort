// ---------- pierhomes.js: Tidewrack grows out onto the pier (27 Nov 2026) ----------
// Forest: "the piers should be built first, then once there is pier space, the buildings are built." Decision card: homes AND shops.
// * Plots exist only beside FINISHED pier pieces from pierworks.js: both sides of each main stretch past the pad, the tip of each finger
//   jetty, and both ends of the T-head. No pier, no plot. The shore boardwalk (18 plots in shantytown.js) still fills first.
// * Pier first: once the shore plots are full, people waiting for a cove bed (wire-overflow.js OV.want - OV.room) add to the pier's
//   demand, so the pier crew raises more pier, and new shacks (homes or shops, same seeded type roll as the shore) take the new space.
//   Every finished shack adds demand back too (pierworks counts shacks), so the two grow together.
// * Each pier shack stands over the water beside the deck, its door facing the deck (deck height -11). PH.doorPoint(k) gives the door
//   spot on the deck and PH.pathTo(a,k) a waypoint list from the Quay pad along the pier to it, for overflow homes and shop visits.
// * Never on the pier: the Red Lantern. Plots never overlap any pier piece (built or still planned), the moorings, the pad, boats or
//   each other, and pierworks treats standing pier shacks as obstacles, so no later deck is laid through one.
// Wraps only (SHANTY.freePlots, addShack, save, load; PW.S.ctx.demand and boats). shantytown.js, pierworks.js, tidewrack2.js and src/
// are not edited; pierhomes.ADOPT.md lists the src/ edits for the core thread. Procedural, seeded, no day numbers.
// Node: require('./pierhomes.js') loads shantytown.js and pierworks.js itself (see pierhomes.test.js).
const PH=(function(){
const SH=typeof SHANTY!=='undefined'?SHANTY:require('./shantytown.js').SHANTY;
const PWX=typeof PW!=='undefined'?PW:require('./pierworks.js');
const cfg={on:true,
  maxPlots:16,            // pier shacks at most (performance guard; the shore holds 18)
  gap:.3,                 // water gap between the deck edge and the shack wall
  halfDepth:1.3,          // shack centre sits this far past the gap (shack depth runs across the pier)
  fpX:1.6,fpZ:1.9,        // conservative footprint half-sizes for the fit checks (largest shack types)
  slotEvery:4,            // spacing of side plots along a main stretch
  minZ:24,                // no plots beside the pier inside the pad strip
  bedDemand:1.5,          // pier demand per person waiting for a cove bed once the shore is full
  noPier:['S10']};        // types never built on the pier
const S={stat:{placed:0,refused:0}};

const ready=()=>cfg.on&&PWX&&PWX.S&&PWX.cfg&&Array.isArray(PWX.S.built);
const shoreFree=()=>baseFree.call(SH);
function pierShacks(){return SH.shacks.filter(k=>k.pier)}
// a pier shack is turned so its width runs along the pier and its depth (door side) faces the deck
function rectOf(k){return{x0:k.x-k.d/2,x1:k.x+k.d/2,z0:k.z-k.w/2,z1:k.z+k.w/2,n:'shack'}}
function shackRects(){return pierShacks().map(rectOf)}
function slot(p,sg,x,z,tag){return{id:'P'+p.id+'.'+tag,x,z,side:sg,row:0,pier:1,y:PWX.cfg.deckY,yaw:-sg*Math.PI/2,piece:p.id}}
// every plot the finished pier offers (taken or not)
function candidates(){const out=[],c=PWX.cfg,off=cfg.gap+cfg.halfDepth;
  for(const p of PWX.S.built){if(p.st!==2)continue;
    if(p.k==='M'){const xo=c.mainW/2+off;
      for(let z=Math.max(p.z0+cfg.fpZ,cfg.minZ);z<=p.z1-cfg.fpZ+.01;z+=cfg.slotEvery)for(const sg of[-1,1])out.push(slot(p,sg,sg*xo,z,(sg>0?'E':'W')+Math.round(z*10)))}
    else if(p.k==='F'){const tx=p.sg>0?p.x1:p.x0;out.push(slot(p,p.sg,tx+p.sg*off,p.zc,'tip'))}
    else if(p.k==='T'){const xo=c.tipW/2+off,zc=(p.z0+p.z1)/2;for(const sg of[-1,1])out.push(slot(p,sg,sg*xo,zc,sg>0?'E':'W'))}}
  return out.sort((a,b)=>a.z-b.z||a.x-b.x)}                       // nearest the Quay first
function dyn(){const C=PWX.S.ctx;const base=C&&C.boats?C.boats():[];return C&&C.__ph?base:base.concat(shackRects())}
function fits(s){const fp={x0:s.x-cfg.fpX,x1:s.x+cfg.fpX,z0:s.z-cfg.fpZ,z1:s.z+cfg.fpZ,k:'S'};
  if(PWX.valid(fp,PWX.cfg,dyn()))return false;                    // water box, pad, moorings, boats, other pier shacks
  for(const q of PWX.S.plan)if(q.st!==3&&PWX.rectsHit(fp,q,0))return false;   // never on a deck, built or still planned
  return true}
function pierFree(){if(!ready())return[];hook();if(pierShacks().length>=cfg.maxPlots)return[];
  return candidates().filter(s=>!SH.plots[s.id]&&fits(s))}
function place(k){if(!k||!k.pier||!k.g)return;k.g.position.set(k.x,k.y,k.z);k.g.rotation.y=k.yaw}
function refresh(k){if(k.g){k.g.visible=k.stage>0;k.g.scale.y=Math.max(.35,Math.min(1,k.stage/Math.max(1,k.doneDawns)))}}

// ---- wraps on SHANTY ----
const baseFree=SH.freePlots,baseAdd=SH.addShack,baseSave=SH.save,baseLoad=SH.load;let mode=null;
SH.freePlots=function(){hook();const s=baseFree.call(SH);if(mode==='shore')return s;return s.concat(pierFree())};
SH.addShack=function(type,plot){
  if(plot||!cfg.on)return baseAdd.call(SH,type,plot);
  let k=null;mode='shore';
  try{if(shoreFree().length)k=baseAdd.call(SH,type)}finally{mode=null}   // the shore boardwalk fills first, with its own scoring
  if(k)return k;
  if(cfg.noPier.indexOf(type)>=0){S.stat.refused++;return null}
  const p=pierFree()[0];if(!p)return null;
  k=baseAdd.call(SH,type,p);if(k){k.pier=1;k.y=p.y;k.yaw=p.yaw;k.piece=p.piece;place(k);S.stat.placed++}
  return k};
SH.save=function(){const d=baseSave.call(SH);
  d.pier=pierShacks().map(k=>({id:k.id,t:k.t,stage:k.stage,col:k.col,can:k.can,x:k.x,z:k.z,y:k.y,yaw:k.yaw,side:k.side,piece:k.piece}));return d};
SH.load=function(d){baseLoad.call(SH,d);if(!d||!d.pier)return;
  for(const s of d.pier){if(SH.plots[s.id])continue;
    const k=baseAdd.call(SH,s.t,{id:s.id,x:s.x,z:s.z,side:s.side,row:0});
    if(k){k.pier=1;k.y=s.y;k.yaw=s.yaw;k.piece=s.piece;k.stage=s.stage;k.col=s.col;k.can=s.can;refresh(k);place(k)}}};

// ---- wraps on the pier context: shacks are obstacles, and waiting for a cove bed raises pier demand ----
function bedGap(){const O=typeof window!=='undefined'&&window.__OV&&window.__OV.OV;if(!O)return S.gap||0;
  const rising=typeof O.rising==='function'?O.rising():0;return Math.max(0,(O.want||0)-(O.room||0)-rising)}
function extraDemand(){return shoreFree().length?0:bedGap()*cfg.bedDemand}
function hook(){const C=PWX.S.ctx;if(!C||C.__ph)return;C.__ph=1;
  const fb=C.boats;C.boats=()=>(fb?fb():[]).concat(shackRects());
  const fd=C.demand;C.demand=()=>{const d=Object.assign({},fd?fd():{});const x=extraDemand();if(x>0)d.shacks=(d.shacks||0)+x/.7;return d}}
// pierworks demand is pop/8 + shacks*0.7 + boats*1.2 + quay 3; the bed gap rides in as extra "shacks" so pierworks itself is untouched

// ---- getting there: door spot on the deck and a walk from the Quay pad along the pier ----
function doorPoint(k){const s=Math.sin(k.yaw||0),c=Math.cos(k.yaw||0),o=k.d/2+cfg.gap+.15;   // a step onto the deck
  return{x:k.x+s*o,z:k.z+c*o}}
function pathTo(a,k){const d=doorPoint(k),pts=[];
  if(a.z<22.4)pts.push([0,22.6]);                                  // onto the pier root from the pad
  else if(Math.abs(a.x)>1.3)pts.push([a.x>0?Math.min(a.x,1):Math.max(a.x,-1),a.z]);
  const P=PWX.S.plan.find(p=>p.id===k.piece);
  if(P&&P.k==='F'){pts.push([0,P.zc]);pts.push([d.x,d.z])}          // along the main pier, then out along the finger
  else{pts.push([0,d.z]);pts.push([d.x,d.z])}
  return pts}
function frame(){for(const k of SH.shacks)if(k.pier&&k.g&&(k.g.position.y!==k.y||k.g.rotation.y!==k.yaw))place(k)}
function install(){hook();if(typeof OORT!=='undefined'&&OORT.on)OORT.on('frame','pierhomes',frame);return API}
const API={cfg,S,candidates,pierFree,fits,doorPoint,pathTo,place,install,bedGap,extraDemand,shackRects,
  setGap:n=>{S.gap=n|0}};                                          // tests: stand in for wire-overflow's bed gap
return API})();
if(typeof module!=='undefined')module.exports=PH;
// game wiring: after shantytown.js, wire-shanty.js, wire-overflow.js and pierworks.py (its ctx must exist)
if(typeof OORT!=='undefined'&&typeof scene!=='undefined'){PH.install();window.__PH=PH}
