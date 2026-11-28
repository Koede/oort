// ---------- Comets: seeded streaks that actually cross the night sky (replaces the 5 static billboards) ----------
// One comet at a time. A comet is a bright white-hot head with a Comet Blue streaming tail: a camera-facing ribbon
// whose vertex colours are pre-multiplied by alpha, drawn additively. Two draw calls, no per-frame allocation,
// no textures beyond one small canvas glow (made once). Timing, direction, sweep and arc all come from a seeded
// RNG (the world seed), never the engine's unseeded random source and never a day number. A comet can only start while it is dark.
//
// Model: the comet lives on a shell R units from the viewer, in world sky space (not inside `heaven`, which spins
// slowly, so the path does not drift). Path: azimuth sweeps by `dA` while elevation moves from e0 to e1 with a
// small arc. u runs 0..1 over `crossSec` seconds; the tail is the same path sampled at earlier u values.
//
// Works as a browser global (COM) next to the sky code, and under node (module.exports) for the test.
// See comets.ADOPT.md for the wiring and the knobs.
(function(root){
'use strict';
const COM={VERSION:1};
const PI=Math.PI;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

function rngOf(seed){let a=(seed>>>0)||0x9e3779b9;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}

// Tuning knobs. Speed = crossSec, frequency = gapMin/gapMax. Both are guesses awaiting Forest's taste.
const DEF={
  crossSec:3.2,            // seconds for the head to cross its sweep (zoom)
  firstMin:30, firstMax:90, // real seconds of darkness before the first comet of a night
  gapMin:150, gapMax:300,   // real seconds of darkness between comets
  sweepMin:1.1, sweepMax:1.9, // azimuth swept, radians (63 to 109 degrees)
  aim:0, aimSpread:1.0,     // start within +-aimSpread of aim (world azimuth, radians)
  elMin:.5, elMax:.95,      // start elevation, radians (about 29 to 54 degrees)
  dropMax:.5,               // end elevation may differ from the start by up to this
  elLo:.2, elHi:1.2,        // the path stays between these elevations
  bulge:.07,                // arc height in radians at mid-crossing
  R:1600,                   // shell distance (camera far plane is 2600)
  headSize:40,              // head quad size in shell units (about 1.4 degrees)
  tailU:.42,                // tail length in crossing parameter u (about 0.4 of the sweep)
  tailSegs:24,              // ribbon segments
  tailWidth:12,             // ribbon half-width at the head, shell units
  nightOn:.55,              // darkness above which the timer runs
  nightShow:.2,             // group visible above this
  hot:[1,1,1],              // head core
  blue:[.56,.72,.91]        // Comet Blue #8FB8E8 (tail and halo)
};

// Draw one comet's path from the RNG. Pure: no three.js.
function drawPath(rng,o){
  const dir=rng()<.5?-1:1;
  const sweep=o.sweepMin+(o.sweepMax-o.sweepMin)*rng();
  const e0=o.elMin+(o.elMax-o.elMin)*rng();
  const e1=clamp(e0+(rng()*2-1)*o.dropMax,o.elLo,o.elHi);
  return {
    a0:o.aim+(rng()*2-1)*o.aimSpread,
    dA:dir*sweep,
    e0:clamp(e0,o.elLo,o.elHi),
    e1,
    bulge:(rng()*2-1)*o.bulge
  };
}

// Unit direction of the path at crossing parameter u (0..1). Viewer at the origin, y up.
function dirAt(p,u){
  const a=p.a0+p.dA*u;
  const e=p.e0+(p.e1-p.e0)*u+p.bulge*Math.sin(PI*u);
  const c=Math.cos(e);
  return [c*Math.cos(a),Math.sin(e),c*Math.sin(a)];
}

// Brightness envelope of the whole comet: quick in, fade out over the last 15 per cent.
function envelope(u){return sstep(0,.08,u)*(1-sstep(.85,1,u))}

// Tail sample k of N (0 = head). Returns the path u (may be < 0) and its alpha.
function tailSample(u,k,N,tailU){
  const uk=u-k*tailU/N;
  if(uk<0)return {u:0,a:0};
  return {u:Math.min(uk,1),a:envelope(uk)*Math.pow(1-k/N,1.5)};
}

// Pure state machine. Calls `onStart(p)` and `onEnd()` so the wiring and the test can watch it.
function Scheduler(seed,opt){
  const o=Object.assign({},DEF,opt||{});
  const rng=rngOf(seed);
  const st={rng,o,active:false,u:0,p:null,wait:0,starts:0,ends:0};
  st.wait=o.firstMin+(o.firstMax-o.firstMin)*rng();   // first comet of the night, drawn at construction
  st.gap=function(){return o.gapMin+(o.gapMax-o.gapMin)*rng()};
  st.step=function(dt,night){
    dt=clamp(dt||0,0,.1);
    if(!st.active){
      // the countdown runs only in the dark; in daylight it is frozen, so nothing spawns by day
      if((night||0)>o.nightOn){st.wait-=dt;if(st.wait<=0){st.p=drawPath(rng,o);st.u=0;st.active=true;st.starts++;try{if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit('comet.start',{az:st.p.a0})}catch(e){}}}
      return st.active;
    }
    st.u+=dt/o.crossSec;
    if(st.u>=1){st.active=false;st.ends++;st.wait=st.gap();st.u=1}
    return st.active;
  };
  return st;
}

// ---------- three.js side ----------
function glowCanvas(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(235,245,255,.95)');
  r.addColorStop(.35,'rgba(143,184,232,.45)');r.addColorStop(1,'rgba(143,184,232,0)');
  g.fillStyle=r;g.fillRect(0,0,64,64);return c;
}

// make(THREE, {seed, scene, opts}) -> {group, update(dt, env), state(), dispose()}
// env: {night (0..1), aim (optional world azimuth to aim comets at)}. The group follows env.cam if given.
COM.make=function(THREE,opts){
  const seed=opts&&opts.seed!=null?opts.seed:1;
  const o=Object.assign({},DEF,(opts&&opts.knobs)||{});
  const S=Scheduler(seed,o);
  const N=o.tailSegs;
  const group=new THREE.Group();group.visible=false;group.renderOrder=20;
  if(opts&&opts.scene)opts.scene.add(group);

  // ribbon: 2 verts per sample, N+1 samples
  const nv=(N+1)*2;
  const pos=new Float32Array(nv*3),col=new Float32Array(nv*3);
  const idx=[];for(let k=0;k<N;k++){const a=k*2,b=a+1,c=a+2,d=a+3;idx.push(a,b,c,b,d,c)}
  const rg=new THREE.BufferGeometry();
  rg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  rg.setAttribute('color',new THREE.BufferAttribute(col,3));
  rg.setIndex(idx);
  const rmat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide});
  const ribbon=new THREE.Mesh(rg,rmat);ribbon.frustumCulled=false;group.add(ribbon);

  // head: a glow quad that faces the viewer
  const cv=glowCanvas();
  const hmap=cv&&THREE.CanvasTexture?new THREE.CanvasTexture(cv):null;
  const hg=new THREE.PlaneGeometry(1,1);
  const hmat=new THREE.MeshBasicMaterial({map:hmap,color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide});
  const head=new THREE.Mesh(hg,hmat);head.frustumCulled=false;group.add(head);

  const q=[];for(let k=0;k<=N;k++)q.push([0,0,0]);
  const tang=[0,0,0],side=[0,0,0];
  function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
  function norm(v){const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]}

  function draw(){
    const p=S.p,u=S.u;
    // sample path for each tail point
    const ts=[];for(let k=0;k<=N;k++)ts.push(tailSample(u,k,N,o.tailU));
    for(let k=0;k<=N;k++){const d=dirAt(p,ts[k].u);q[k][0]=d[0]*o.R;q[k][1]=d[1]*o.R;q[k][2]=d[2]*o.R}
    for(let k=0;k<=N;k++){
      const a=q[k],b=q[k<N?k+1:k-1];
      const t=k<N?[a[0]-b[0],a[1]-b[1],a[2]-b[2]]:[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
      const s=norm(cross(norm(t),norm(a)));
      const w=o.tailWidth*Math.pow(1-k/N,.7)+.3;
      const al=ts[k].a;
      const r=o.blue[0]*al,g=o.blue[1]*al,bl=o.blue[2]*al;
      // the head quarter of the ribbon is brighter: white-hot core
      const hot=k<3?1-k/3*.55:0;
      const cr=Math.min(1,r+hot*o.hot[0]*al),cg=Math.min(1,g+hot*o.hot[1]*al),cb=Math.min(1,bl+hot*o.hot[2]*al);
      const i0=k*2*3,i1=i0+3;
      pos[i0]=a[0]+s[0]*w;pos[i0+1]=a[1]+s[1]*w;pos[i0+2]=a[2]+s[2]*w;
      pos[i1]=a[0]-s[0]*w;pos[i1+1]=a[1]-s[1]*w;pos[i1+2]=a[2]-s[2]*w;
      col[i0]=cr;col[i0+1]=cg;col[i0+2]=cb;col[i1]=cr;col[i1+1]=cg;col[i1+2]=cb;
    }
    rg.attributes.position.needsUpdate=true;rg.attributes.color.needsUpdate=true;
    // head
    const hd=q[0];head.position.set(hd[0],hd[1],hd[2]);head.scale.setScalar(o.headSize);head.lookAt(0,0,0);
    const ha=envelope(u);hmat.opacity=ha;hmat.color.setRGB(1,1,1);
  }

  function update(dt,env){
    env=env||{};
    const night=env.night||0;
    const was=S.active;
    S.step(dt,night);
    if(env.cam&&group.position&&group.position.set)group.position.set(env.cam.x||0,env.cam.y||0,env.cam.z||0);
    if(S.active)draw();
    group.visible=S.active&&night>o.nightShow;
    return {active:S.active,started:!was&&S.active,ended:was&&!S.active};
  }

  return {
    group,update,
    state:()=>({active:S.active,u:S.u,p:S.p,wait:S.wait,starts:S.starts,ends:S.ends}),
    dispose(){rg.dispose();rmat.dispose();hg.dispose();hmat.dispose();if(hmap)hmap.dispose();if(group.parent)group.parent.remove(group)}
  };
};

COM.DEF=DEF;COM.Scheduler=Scheduler;COM.drawPath=drawPath;COM.dirAt=dirAt;COM.envelope=envelope;COM.tailSample=tailSample;COM.rngOf=rngOf;
if(typeof module!=='undefined'&&module.exports)module.exports=COM;
else root.COM=COM;
})(typeof globalThis!=='undefined'?globalThis:this);
