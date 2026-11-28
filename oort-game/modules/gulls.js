// gulls.js: the cove's seagulls (Living World 6A, redone 27 Nov 2026 after Forest's "redo seagulls").
// Global style like fishing.js: names GLS and gu*. The logic (glsStep, glsCount, glsRng) needs no THREE, so it runs in node
// (gulls.test.js). The three.js layer (glsInit, glsApply, GLS.frame) takes THREE and the sky.birds template from the caller.
// Build inlines this file; see gulls.ADOPT.md for the wiring. Every number marked TUNE is a guess to check on screen.

const GLS={seed:1,MAX:12,LOW_MAX:4,GLIDE_T:0.5,WING_M:1.2,inited:0,low:0,units:[],claims:{},quietT:0,dur:0.68,
  ctx:{hour:12,month:5,wx:'clear',wind:0.2},
  // haunts: where gulls circle. The cove (boats at x -3..-9, z 25; shoals x -20..-7, z 26..46) and the pier (x -1.5..1.5, z 22..34)
  haunts:[{x:-8,z:34,r:30},{x:0,z:24,r:18}],
  // drift gulls (every fourth) circle a point that slides after the boats up the river; the wiring sets boatsFn
  boatsFn:null,drift:{r:[45,60]},
  // perches: pier posts by default (guess: six posts, x +-1.2, z 23..34). Replace with GLS.setPerches(list or fn) from the wiring.
  // perches: the six stage 0 posts from fishing.js (x,z), tops at the pad height FI_PAD_Y = -11; the sea is at -12
  perches:[{id:'post1',x:-1.2,z:24,y:-11},{id:'post2',x:1.2,z:24,y:-11},{id:'post3',x:-1.2,z:30,y:-11},{id:'post4',x:1.2,z:30,y:-11},{id:'post5',x:-1.2,z:34,y:-11},{id:'post6',x:1.2,z:34,y:-11}],
  COL:{body:0xd9dedf,beak:0xe0b82c,lift:0x2a2d30,tint:.05},
  SEA_Y:-12,TUNE:{glideMin:.16,glideMax:.22,flapRate:1.5,dwellMin:20,dwellMax:90,tryMin:25,tryMax:75,alt:[12,34],climbM:25,fearMin:8,fearMax:12,takeoffT:3,perchH:1.1,approachSpeed:8}};
// Month index 0 = Stillwane, as in seasons.js (MON list). Winter Ashtide to Rimefall few, peak Greenledge to Highsun (6A.4).
GLS.SEASON=[.45,.45,.6,.8,1,1,1,.9,.8,.7,.6,.45];
// Weather from 6A.5 (mist is x0.4 and low-only in the spec; this module treats it as x0.4 everywhere for now)
GLS.WX={clear:1,haze:.8,mist:.4,overcast:.7,rain:.15,downpour:0,torrent:1};

// ---- pure logic ----
function glsRng(s){let a=(s>>>0)||1;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function glsHash(a,b,c){let h=2166136261>>>0;for(const v of[a,b,c])h=Math.imul(h^((v*1000)|0),16777619)>>>0;return h}
// hour of day (0 to 24) to the share of the full count: dawn leave, midday quiet, dusk come in (6A.3)
function glsHourF(h){if(h<5||h>=19.5)return 0;if(h<7)return .3;if(h<11)return 1;if(h<14)return .4;if(h<17)return 1;return .8}
function glsCount(ctx,low){const c=ctx||GLS.ctx,m=(((c.month|0)%12)+12)%12,cap=low?GLS.LOW_MAX:GLS.MAX;
  const wx=GLS.WX[c.wx]===undefined?1:GLS.WX[c.wx];
  return Math.max(0,Math.min(cap,Math.round(cap*glsHourF(c.hour===undefined?12:c.hour)*GLS.SEASON[m]*wx)))}
function glsCircle(g,phi){return{x:g.cx+Math.cos(phi)*g.R,z:g.cz+Math.sin(phi)*g.R}}
function glsNewGull(i){const r=glsRng(glsHash(GLS.seed,i,7001)),h=GLS.haunts[i%GLS.haunts.length],T=GLS.TUNE;
  return{id:i,rnd:r,cx:h.x,cz:h.z,R:(i%4===3?45+15*r():h.r*(.55+.5*r())),w:(r()<.5?-1:1)*(T.glideMin+(T.glideMax-T.glideMin)*r()),
    phi:r()*6.2832,alt:T.alt[0]+(T.alt[1]-T.alt[0])*r(),rate:.9+.2*r(),tint:(r()-.5)*GLS.COL.tint*2,
    mode:'glide',t:0,T:0,from:[0,0,0],perch:null,dwell:0,fear:0,boost:0,burst:0,flapTT:r()*4,nextTry:4+r()*20,
    off:[0,0,0],x:0,y:0,z:0,yaw:0,pitch:0,bank:0,flapping:0,vis:0,active:0,drift:i%4===3}}
function glsGroundOf(env){return env.ground||(()=>0)}
function glsGlideTarget(g,ground){const c=glsCircle(g,g.phi),y0=Math.max(ground(c.x,c.z),GLS.SEA_Y);return{x:c.x,y:y0+g.alt+Math.sin(g.phi*3)*.8+g.boost,z:c.z}}
function glsPerchList(env){return typeof env.perches==='function'?env.perches():(env.perches||GLS.perches)}
function glsPerchPos(p,ground){return{x:p.x,y:p.y!==undefined?p.y:Math.max(ground(p.x,p.z),GLS.SEA_Y)+(p.h||GLS.TUNE.perchH),z:p.z}}
// start a landing run to a free perch near the circle (one gull per perch, claims keyed by perch id)
function glsTryPerch(g,perches,ground){const r=g.rnd,c=glsCircle(g,g.phi),best=[];
  for(const p of perches){if(GLS.claims[p.id]!==undefined)continue;if(Math.hypot(p.x-c.x,p.z-c.z)<=g.R+40)best.push(p)}
  if(!best.length||r()>.5)return false;
  const p=best[Math.floor(r()*best.length)],q=glsPerchPos(p,ground);
  GLS.claims[p.id]=g.id;g.perch={id:p.id};g.target=q;g.from=[g.x,g.y,g.z];g.t=0;
  // long enough that the descent stays under about 5 m/s and the run under about 8 m/s
  g.T=Math.max(2.5,Math.hypot(q.x-g.x,q.z-g.z)/GLS.TUNE.approachSpeed,Math.abs(q.y-g.y)/3.5);g.mode='approach';return true}
function glsLeave(g){if(g.perch&&GLS.claims[g.perch.id]===g.id)delete GLS.claims[g.perch.id];g.perch=null;
  const cx=g.cx,cz=g.cz;g.phi=Math.atan2(g.z-cz,g.x-cx);g.mode='takeoff';g.t=0;{const c=glsCircle(g,g.phi);g.T=Math.max(GLS.TUNE.takeoffT,Math.hypot(c.x-g.x,c.z-g.z)/8)}g.from=[g.x,g.y,g.z]}
// one step of one gull. env: {ground(x,z), perches (array or fn), quiet (bool)}. Mutates g only.
function glsStep(g,dt,env){const r=g.rnd,T=GLS.TUNE,ground=glsGroundOf(env),perches=glsPerchList(env);
  g.t+=dt;g.boost+=((g.fear>0?T.climbM:0)-g.boost)*Math.min(1,dt*.6);
  if(g.fear>0)g.fear=Math.max(0,g.fear-dt);
  if(g.mode==='glide'){
    const sgn=g.w>0?1:-1;g.phi+=g.w*(g.fear>0?1.8:1)*dt;
    const tg=glsGlideTarget(g,ground),k=Math.exp(-dt*1.2);
    g.off[0]*=k;g.off[1]*=k;g.off[2]*=k;
    g.x=tg.x+g.off[0];g.y=tg.y+g.off[1];g.z=tg.z+g.off[2];
    g.yaw=Math.atan2(-Math.sin(g.phi)*sgn,Math.cos(g.phi)*sgn);g.bank=-sgn*.3;g.pitch=0;
    g.flapTT-=dt;if(g.flapTT<=0){g.burst=1+r()*1.6;g.flapTT=6+r()*10}
    g.burst=Math.max(0,g.burst-dt);g.flapping=(g.burst>0||g.fear>0)?1:0;
    g.nextTry-=dt;if(g.nextTry<=0){g.nextTry=T.tryMin+r()*(T.tryMax-T.tryMin);if(!env.quiet&&g.active)glsTryPerch(g,perches,ground)}
  }else if(g.mode==='approach'){
    const s=Math.min(1,g.t/g.T),e=s*s*(3-2*s),q=g.target,f=g.from;
    g.x=f[0]+(q.x-f[0])*e;g.z=f[2]+(q.z-f[2])*e;g.y=f[1]+(q.y-f[1])*e+Math.sin(Math.PI*e)*5;
    g.yaw=Math.atan2(q.x-f[0],q.z-f[2]);g.pitch=q.y<f[1]?.25:-.25;g.bank=0;g.flapping=1;
    if(s>=1){g.mode='perch';g.x=q.x;g.y=q.y;g.z=q.z;g.dwell=T.dwellMin+(T.dwellMax-T.dwellMin)*r();g.flapping=0;g.pitch=0}
  }else if(g.mode==='perch'){
    const p=g.perch?perches.find(z=>z.id===g.perch.id):null;
    if(p){const q=glsPerchPos(p,ground);g.x=q.x;g.y=q.y;g.z=q.z;g.yaw=p.ry||0}
    g.flapping=0;g.bank=0;g.pitch=0;g.dwell-=dt;
    if(!p||g.fear>0||!g.active||g.dwell<=0)glsLeave(g);
  }else if(g.mode==='takeoff'){
    const s=Math.min(1,g.t/g.T),e=s*s*(3-2*s),tg=glsGlideTarget(g,ground),f=g.from;
    const px=g.x,pz=g.z;
    g.x=f[0]+(tg.x-f[0])*e;g.y=f[1]+(tg.y-f[1])*e;g.z=f[2]+(tg.z-f[2])*e;
    g.yaw=Math.atan2(g.x-px,g.z-pz)||g.yaw;g.pitch=-.25;g.bank=0;g.flapping=1;
    if(s>=1){g.mode='glide';g.off=[0,0,0];g.pitch=0}
  }
}

// ---- three.js layer ----
// Birds in birds.glb share one skin (45 joints, 9 per bird) and their meshes carry no names we can rely on, so a bird is
// the group of skinned meshes whose vertices lean on the same joint block. glsBirdKey gives that block's name.
function glsBirdKey(m){const sk=m.skeleton,ix=m.geometry&&m.geometry.attributes.skinIndex,wt=m.geometry&&m.geometry.attributes.skinWeight;
  if(!sk||!ix||!wt)return'';let lo=1e9;const IA=ix.array,WA=wt.array;for(let k=0;k<IA.length;k++)if(WA[k]>0&&IA[k]<lo)lo=IA[k];
  const b=sk.bones[lo];return b?b.name.replace(/_Bone.*$/,''):''}
function glsBirdGroups(root){const map={};root.traverse(m=>{if(!m.isSkinnedMesh)return;const k=glsBirdKey(m)||'Bird';(map[k]=map[k]||[]).push(m)});
  return map}
function glsBirdKeys(map){return Object.keys(map).sort()}
// a rig clone with its own skeleton, so each gull can flap on its own clock (SkinnedMesh.clone alone shares bones)
function glsCloneRig(src,THREE){const root=src.clone(true),bones={};
  root.traverse(o=>{if(o.isBone)bones[o.name]=o});
  root.traverse(o=>{if(!o.isSkinnedMesh)return;const sk=o.skeleton,list=sk.bones.map(b=>bones[b.name]||b);
    o.skeleton=new THREE.Skeleton(list,sk.boneInverses);o.bind(o.skeleton,o.bindMatrix)});
  return root}
function glsInit(o){if(GLS.inited)return GLS;const THREE=o.THREE;if(!THREE||!o.scene||!o.template)return null;
  GLS.THREE=THREE;GLS.scene=o.scene;GLS.hAt=o.hAt||(()=>0);GLS.low=o.low?1:0;if(o.seed!==undefined)GLS.seed=o.seed;
  const T=o.template,clip=(T.userData&&T.userData.clips||[])[0];if(!clip)return null;GLS.dur=clip.duration||GLS.dur;
  // size and centre of one bird, measured on an identity-transform probe so the template's own scale does not leak in
  const probe=T.clone(true);probe.position.set(0,0,0);probe.scale.set(1,1,1);probe.rotation.set(0,0,0);probe.updateMatrixWorld(true);
  const keys=glsBirdKeys(glsBirdGroups(probe));if(!keys.length)return null;
  const pg=glsBirdGroups(probe)[keys[0]],box=new THREE.Box3();pg.forEach(m=>box.expandByObject(m));
  const sz=box.getSize(new THREE.Vector3()),ct=box.getCenter(new THREE.Vector3());
  GLS.unitScale=GLS.WING_M/(Math.max(sz.x,sz.y,sz.z)||1);GLS.unitCenter=[ct.x,ct.y,ct.z];
  GLS.units=[];
  for(let i=0;i<GLS.MAX;i++){const root=glsCloneRig(T,THREE);root.position.set(0,0,0);root.scale.set(1,1,1);root.rotation.set(0,0,0);
    const groups=glsBirdGroups(root),pick=keys[i%keys.length];
    for(const k of keys)for(const m of groups[k])m.visible=k===pick;
    const g=glsNewGull(i);
    groups[pick].forEach((m,idx)=>{m.castShadow=false;const src=m.material,lit=idx===1;
      m.material=src.clone();m.material.color.setHex(lit?GLS.COL.beak:GLS.COL.body);m.material.color.multiplyScalar(1+g.tint);
      if(m.material.emissive)m.material.emissive.setHex(GLS.COL.lift)});
    root.position.set(-GLS.unitCenter[0],-GLS.unitCenter[1],-GLS.unitCenter[2]);
    const pivot=new THREE.Group();pivot.add(root);pivot.visible=false;pivot.scale.setScalar(GLS.unitScale*.05);
    const mixer=new THREE.AnimationMixer(root),action=mixer.clipAction(clip);action.play();action.timeScale=0;action.time=GLS.GLIDE_T*GLS.dur;
    o.scene.add(pivot);
    GLS.units.push({g,pivot,mixer,action});}
  GLS.inited=1;return GLS}
function glsApply(u,dt){const g=u.g,vis=g.vis;u.pivot.visible=vis>.01;if(!u.pivot.visible)return;
  u.pivot.position.set(g.x,g.y,g.z);u.pivot.rotation.set(g.pitch,g.yaw,g.bank,'YXZ');u.pivot.scale.setScalar(GLS.unitScale*Math.max(.05,vis));
  const a=u.action;
  if(g.flapping){a.timeScale=GLS.TUNE.flapRate*g.rate}else{a.timeScale=0;a.time=(g.mode==='perch'?0:GLS.GLIDE_T)*GLS.dur}
  u.mixer.update(dt)}
GLS.init=glsInit;
GLS.frame=function(dt,extra){if(!GLS.inited)return 0;dt=Math.min(Math.max(dt,0),.1);
  if(GLS.quietT>0)GLS.quietT=Math.max(0,GLS.quietT-dt);
  const want=glsCount(GLS.ctx,GLS.low),env={ground:GLS.hAt,perches:GLS.perches,quiet:GLS.quietT>0};
  // drift gulls follow the lead boat up the river (slow glide of their circle centre); with no boats they keep their haunt
  const boats=GLS.boatsFn?GLS.boatsFn()||[]:[];
  if(boats.length)for(const u of GLS.units){const g=u.g;if(!g.drift)continue;const b=boats[0],k=Math.min(1,dt*.08);g.cx+=(b.x-g.cx)*k;g.cz+=(b.z-g.cz)*k}
  let shown=0;
  for(const u of GLS.units){const g=u.g;g.active=g.id<want?1:0;g.vis=Math.max(0,Math.min(1,g.vis+(g.active?1:-1)*dt*.7));
    glsStep(g,dt,env);glsApply(u,dt);if(g.vis>.01)shown++}
  return shown};
GLS.setContext=function(c){for(const k in c)GLS.ctx[k]=c[k];if(typeof GLS.ctx.wx==='string')GLS.ctx.wx=GLS.ctx.wx.toLowerCase()};
GLS.setPerches=function(list){GLS.perches=list};
GLS.setHaunts=function(list){GLS.haunts=list};
GLS.setBoats=function(fn){GLS.boatsFn=fn};
GLS.setLow=function(on){GLS.low=on?1:0};
// Sky.scare: flocks near (x,z) inside radius climb and fly off for 8 to 12 s (more with strength); perched gulls leave at once
GLS.scare=function(x,z,radius,strength){let n=0;const s=strength||1;
  for(const u of GLS.units){const g=u.g;if(!g.active)continue;if(Math.hypot(g.x-x,g.z-z)>radius)continue;
    g.fear=Math.min(25,(GLS.TUNE.fearMin+(GLS.TUNE.fearMax-GLS.TUNE.fearMin)*g.rnd())*s);n++}return n};
// the gulls go quiet for a few seconds: no new landings
GLS.hush=function(sec){GLS.quietT=Math.max(GLS.quietT,sec||3)};
