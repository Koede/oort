// ---------- nature.js: original procedural nature kit (plan item C4) ----------
// Replaces the single stretched cone that every tree used to be, and scatters bushes, boulders, mushrooms and tufts.
//  * Four tree species (cypress, oak, pine, birch), each with a near mesh (about 100 to 230 triangles) and a far mesh (8 to 26),
//    one InstancedMesh per species and LOD level: 12 draw calls for ALL trees (8 with NT.MID:0). Near/far hand over at NT.NEAR metres.
//  * The hand over has no pop: across a band of 2*NT.W metres (default 24) both meshes draw the tree and a screen-door dither (per-instance
//    attribute aFade = [lo,hi), compared with interleaved gradient noise in the fragment shader) trades one for the other. Same draw calls.
//  * Mid tier (NT.MID=1, Forest's choice 2026-11-27): 4 more calls (12 total), a 27 to 76 triangle mesh between 0.6*NT.NEAR and NT.NEAR.
//    Set NT.MID:0 in the const for the 8 call version (crossfade only).
//  * Foliage tints by season (the same months and colours as seasons.js VCOL), snow whitens leaves, felled trees (t.cut) squash to a stump.
//  * Ground cover (bushes, boulders, red and pale mushrooms, grass tufts): 5 instanced meshes, hidden beyond NT.COVER_D metres. Mushrooms
//    fruit only Sunspill to Ashtide (months 5 to 11) and grow in and out with the season.
//  * Everything is original geometry made in code (no model files), so it is safe for the SHAREABLE build. In the private build the pack
//    already does trees (seasons.js plus treelod.js) and cover (pack.js A8); this module detects that and stays off (NT.why tells).
//  * Seeded from WORLD_SEED and the tree positions, never from day numbers. Debug handle: window.__nt.
// Inlined in the game closure. Reads: THREE, scene, cam, TR, trees, hAt, OORT, QO, PK, WORLD_SEED, solid, tread, CI, CJ, GW, NC, plots, lots, KR (all optional except THREE, scene, cam, TR, trees, hAt).
const NT={on:1,ready:0,why:'',NEAR:70,W:12,MID:1,bs:[70],COVER_D:110,cap:0,acc:0,wt:0,sp:[],cov:[],items:[],cand:[],seed:1,month:4,snow:0,tris:0,calls:0,stats:{}};
const NT_W=[0,0,0];
const NT_U={uTint:{value:new THREE.Color(0x2f5a44)},uK:{value:0},uSnow:{value:0}};
function nHash(n){let x=Math.imul(n|0,0x9e3779b1)^0x7f4a7c15;x=Math.imul(x^(x>>>15),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return(x^(x>>>16))>>>0}
// Build one merged, flat-shaded, vertex-coloured geometry. part(geo,color,x,y,z,sx,sy,sz,ry,leaf,jit,shade) appends; leaf=1 marks foliage (season tint applies).
function nBuild(){const P=[],C=[],L=[];return{
  part(geo,col,x,y,z,sx,sy,sz,ry,leaf,jit,shade){const g=geo.index?geo.toNonIndexed():geo.clone(),m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry||0),new THREE.Vector3(sx,sy,sz)),a=g.attributes.position,c=new THREE.Color(col),v=new THREE.Vector3();
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);
      if(jit){const k=nHash(Math.round(v.x*997)*131+Math.round(v.y*991)*17+Math.round(v.z*983)+(jit*7919|0));v.x+=((k&255)/255-.5)*jit;v.y+=(((k>>8)&255)/255-.5)*jit;v.z+=(((k>>16)&255)/255-.5)*jit}
      const lo=shade?Math.max(.55,Math.min(1.12,.72+.55*v.y)):1;
      v.applyMatrix4(m);P.push(v.x,v.y,v.z);C.push(c.r*lo,c.g*lo,c.b*lo);L.push(leaf?1:0)}},
  geo(){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aLeaf',new THREE.Float32BufferAttribute(L,1));g.computeVertexNormals();return g}}}
const nIco=d=>new THREE.IcosahedronGeometry(1,d),nCone=s=>new THREE.ConeGeometry(1,1,s).translate(0,.5,0),nCyl=(a,b,s)=>new THREE.CylinderGeometry(a,b,1,s).translate(0,.5,0);
// species: unit height 1, crown radius about 1. Instance scale is (R,H,R) set per tree in nPlace.
const NT_SP=[
 {id:'cypress',near(b){b.part(nCyl(.045,.07,5),0x5a4331,0,0,0,1,.3,1,0,0,0);
   for(let k=0;k<4;k++){const y=.12+k*.2,r=.95-k*.2;b.part(nCone(7),0x2f5a44,0,y,0,r,.42-k*.03,r,k*.7,1,.07,1)}},
  far(b){b.part(nCyl(.05,.07,3),0x5a4331,0,0,0,1,.25,1,0,0,0);b.part(nCone(5),0x2f5a44,0,.15,0,.9,.85,.9,0,1,0,1)},R:.62,Hm:1,
  mid(b){b.part(nCyl(.05,.07,3),0x5a4331,0,0,0,1,.28,1,0,0,0);b.part(nCone(6),0x2f5a44,0,.12,0,.95,.5,.95,0,1,0,1);b.part(nCone(5),0x2f5a44,0,.5,0,.55,.48,.55,.7,1,0,1)}},
 {id:'oak',near(b){b.part(nCyl(.07,.1,6),0x5e4632,0,0,0,1,.5,1,0,0,0);b.part(nCyl(.03,.05,4),0x5e4632,.12,.38,.04,1,.32,1,0,0,0);
   const B=[[0,.7,0,.5],[.42,.6,.1,.38],[-.4,.62,-.12,.4],[.08,.62,.42,.36],[-.1,.66,-.42,.37],[.1,.95,.05,.36]];for(const[x,y,z,r]of B)b.part(nIco(1),0x3d6b3e,x,y,z,r,r*.85,r,x*9,1,.18,1)},
  far(b){b.part(nCyl(.07,.1,3),0x5e4632,0,0,0,1,.45,1,0,0,0);b.part(nIco(0),0x3d6b3e,0,.68,0,.85,.38,.85,0,1,0,1)},R:1.9,Hm:.82,
  mid(b){b.part(nCyl(.07,.1,4),0x5e4632,0,0,0,1,.48,1,0,0,0);for(const[x,y,z,r]of[[0,.72,0,.55],[.4,.6,.1,.38],[-.38,.62,-.1,.4]])b.part(nIco(0),0x3d6b3e,x,y,z,r,r*.85,r,x*9,1,.08,1)}},
 {id:'pine',near(b){b.part(nCyl(.05,.08,5),0x58412f,0,0,0,1,.35,1,0,0,0);
   for(let k=0;k<5;k++){const y=.14+k*.17,r=1-k*.17;b.part(nCone(8),0x274f3a,0,y,0,r,.34,r,k*.5,1,.06,1)}},
  far(b){b.part(nCyl(.05,.08,3),0x58412f,0,0,0,1,.3,1,0,0,0);b.part(nCone(6),0x274f3a,0,.14,0,.95,.86,.95,0,1,0,1)},R:.78,Hm:1,
  mid(b){b.part(nCyl(.05,.08,3),0x58412f,0,0,0,1,.32,1,0,0,0);for(let k=0;k<3;k++){const y=.13+k*.27,r=1-k*.3;b.part(nCone(6),0x274f3a,0,y,0,r,.42,r,k*.5,1,0,1)}}},
 {id:'birch',near(b){b.part(nCyl(.035,.05,6),0xe9e4d6,0,0,0,1,.8,1,0,0,0);b.part(nCyl(.02,.03,4),0xdcd6c6,.08,.5,0,1,.3,1,0,0,0);
   const B=[[0,.78,0,.36],[.2,.62,.08,.28],[-.2,.66,-.05,.28],[.04,.95,.04,.26]];for(const[x,y,z,r]of B)b.part(nIco(1),0x7fae58,x,y,z,r,r*1.15,r,x*9,1,.14,1)},
  far(b){b.part(nCyl(.04,.05,3),0xe9e4d6,0,0,0,1,.55,1,0,0,0);b.part(nIco(0),0x7fae58,0,.72,0,.5,.5,.5,0,1,0,1)},R:1.3,Hm:.78,
  mid(b){b.part(nCyl(.04,.05,3),0xe9e4d6,0,0,0,1,.7,1,0,0,0);for(const[x,y,z,r]of[[0,.78,0,.38],[.2,.62,.08,.27],[-.2,.66,-.05,.27]])b.part(nIco(0),0x7fae58,x,y,z,r,r*1.15,r,x*9,1,0,1)}}
];
// shared material: vertex colours, instance tint, season tint on foliage only, snow dusting on foliage
function nMat(fade){const m=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
  m.onBeforeCompile=sh=>{sh.uniforms.uTint=NT_U.uTint;sh.uniforms.uK=NT_U.uK;sh.uniforms.uSnow=NT_U.uSnow;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aLeaf;uniform vec3 uTint;uniform float uK;uniform float uSnow;'+(fade?'attribute vec2 aFade;varying vec2 vFade;':''))
      .replace('#include <color_vertex>','#include <color_vertex>\n'+(fade?'vFade=aFade;':'')+'{vec3 b=color.xyz;b=mix(b,mix(b,uTint,uK),aLeaf);b=mix(b,vec3(.95,.97,1.),uSnow*aLeaf*.55);\n#ifdef USE_INSTANCING_COLOR\nb*=instanceColor.xyz;\n#endif\nvColor.xyz=b;}');
    // screen-door dither: draw only the pixels whose noise value falls in this instance's [lo,hi) slice of 0..1 (slices of the tiers tile exactly)
    if(fade)sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFade;')
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float nz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(nz<vFade.x||nz>=vFade.y)discard;}')};
  if(fade)m.customProgramCacheKey=()=>'nt-fade';
  return m}
// ground cover pieces
function nCover(){const mk=f=>{const b=nBuild();f(b);return b.geo()};
  const bush=mk(b=>{for(const[x,y,z,r,c]of[[0,.34,0,.42,0x4f7a3a],[.34,.26,.1,.3,0x5a8642],[-.3,.28,-.1,.32,0x46703a],[.06,.24,.34,.26,0x5a8642]])b.part(nIco(1),c,x,y,z,r,r*.8,r,x*7,1,.16,1);
      for(let k=0;k<5;k++){const a=k*1.7;b.part(nIco(0),0xb02a3a,Math.sin(a)*.38,.28+k*.04,Math.cos(a)*.38,.045,.045,.045,0,0,0)}});
  const rock=mk(b=>{b.part(nIco(1),0x8f8a9a,0,.28,0,.55,.4,.5,.4,0,.28,0);b.part(nIco(0),0x7a7686,.46,.12,.12,.28,.2,.26,0,0,.1,0);b.part(nIco(0),0xa29cab,-.36,.1,-.2,.2,.14,.2,1,0,.1,0)});
  const mush=(cap,stem)=>mk(b=>{b.part(nCyl(.06,.08,6),stem,0,0,0,1,.34,1,0,0,0);b.part(new THREE.SphereGeometry(1,8,5,0,6.2832,0,1.5708),cap,0,.3,0,.22,.16,.22,0,0,0);
      b.part(nCyl(.035,.05,5),stem,.22,0,.1,1,.2,1,0,0,0);b.part(new THREE.SphereGeometry(1,7,4,0,6.2832,0,1.5708),cap,.22,.18,.1,.13,.09,.13,0,0,0)});
  const tuft=mk(b=>{for(let k=0;k<7;k++){const a=k*.9;b.part(new THREE.ConeGeometry(.06,1,3).translate(0,.5,0),k%2?0x6f9a48:0x5d8a3e,Math.sin(a)*.12,0,Math.cos(a)*.12,1,.42+(k%3)*.12,1,a,1,0,1)}});
  return{bush,rock,red:mush(0xb7342f,0xeee6d4),pale:mush(0xc9a46a,0xf0e8d6),tuft}}
function nInst(geo,mat,cap,fade){const I=new THREE.InstancedMesh(geo,mat,cap);if(fade){I.geometry.setAttribute('aFade',new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2))}I.instanceColor=new THREE.BufferAttribute(new Float32Array(cap*3),3);I.count=0;I.frustumCulled=false;scene.add(I);return I}
const NT_M=new THREE.Matrix4(),NT_Q=new THREE.Quaternion(),NT_Y=new THREE.Vector3(0,1,0),NT_P=new THREE.Vector3(),NT_S=new THREE.Vector3();
function nCount(g){return g.attributes.position.count/3}
// LOD tier weights for distance d. bs = ascending hand over distances (tiers = bs.length+1), W = half band width in metres.
// Tier i is fully on away from its boundaries and ramps linearly across [b-W, b+W]; weights always sum to 1 when bands do not overlap.
function nTierW(d,bs,W,out){const n=bs.length+1;
  for(let i=0;i<n;i++){const up=i===0?1:Math.min(1,Math.max(0,(d-(bs[i-1]-W))/(2*W))),dn=i===n-1?1:1-Math.min(1,Math.max(0,(d-(bs[i]-W))/(2*W)));out[i]=up*dn}
  return out}
// boundaries from the knobs: one hand over at NEAR, or two (0.6*NEAR and NEAR) with the mid tier; W is clamped so bands never overlap
function nBounds(){NT.bs=NT.MID?[NT.NEAR*.6,NT.NEAR]:[NT.NEAR];NT.Wc=NT.bs.length>1?Math.min(NT.W,(NT.bs[1]-NT.bs[0])/2):NT.W;return NT.bs}

// season tint, same table as seasons.js VCOL (lerp amount k toward colour) for the month
function nSeason(month,snow){let c=0x2f5a44,k=0;
  if(month===0){c=0xf2f6fa;k=.8}else if(month===1){c=0xdde6ee;k=.4}else if(month<5){c=0x9fd37a;k=.25}else if(month>=8&&month<10){c=0xc0862a;k=.55}else if(month===10){c=0xd8c9a8;k=.4}else if(month===11){c=0x6b5b4d;k=.7}
  NT_U.uTint.value.set(c);NT_U.uK.value=k;NT_U.uSnow.value=Math.min(1,snow)}

function nItem(t){const h=nHash(Math.round(t.x*10)*7919+Math.round(t.z*10)+NT.seed),r=(h%1000)/1000,sp=r<.4?0:r<.65?1:r<.85?2:3,v=.9+((h>>>10)%100)/100*.24;
  // the old three greens become a per-tree brightness so neighbours differ
  return{t,sp,far:false,tint:new THREE.Color(v*(1+((h>>>3)%7-3)*.012),v,v*(1-((h>>>5)%7-3)*.015))}}
function nPlace(it,sp){const t=it.t,S=sp.S,H=t.h*S.Hm,slim=S.id==='cypress'||S.id==='pine',R=Math.max(.7,slim?S.R*(.6+.4*t.s)*(.55+H/14):S.R*(.55+.45*t.s)*(.55+H/13)),f=t.cut?.06:1;
  NT_Q.setFromAxisAngle(NT_Y,t.ry);NT_M.compose(NT_P.set(t.x,t.y,t.z),NT_Q,NT_S.set(R,H*f,R));return NT_M}

// ground cover: free ground near the trees (not on fields, lots, worn paths or the cliff edge)
function nFree(x,z){if(z>-6||z<-226||Math.abs(x)>166)return 0;
  if(typeof CJ==='function'&&typeof solid!=='undefined'&&solid){const c=CJ(z)*GW+CI(x);if(c<0||c>=NC||(solid[c]&1))return 0;if(typeof tread!=='undefined'&&tread&&tread[c]>.5)return 0}
  if(typeof plots!=='undefined')for(const q of plots)if(Math.hypot(q.x-x,q.z-z)<5)return 0;
  if(typeof lots!=='undefined')for(const L of lots)if(Math.hypot(L.x-x,L.z-z)<(typeof KR!=='undefined'&&KR[L.kind]||5)+1.5)return 0;
  return 1}
function nScatter(){const want=typeof QO!=='undefined'&&QO&&QO.low?380:900,KIND=['bush','bush','rock','red','pale','tuft','tuft','tuft','rock','red'];let n=0,k=0;
  while(n<want&&k<want*8){const h=nHash(k*2654435761+NT.seed),t=trees[h%trees.length];k++;if(!t)break;
    const a=((h>>>8)&1023)/1023*6.2832,r=1.6+((h>>>18)%50)/10,x=t.x+Math.sin(a)*r,z=t.z+Math.cos(a)*r;if(!nFree(x,z))continue;const dy=hAt(x,z)-hAt(t.x,t.z);if(Math.abs(dy)>.6)continue;
    const kind=KIND[(h>>>3)%KIND.length],s=.7+((h>>>12)%60)/100;
    NT.cand.push({x,z,y:t.y+dy-.03,kind,s,ry:a*3,tint:new THREE.Color(.92+((h>>>5)%9)/50,.95,.92+((h>>>9)%9)/50)});n++}
  NT.stats.cover=n}

function nInit(){
  if(typeof PK!=='undefined'&&PK&&PK.ok&&TR.visible===false){NT.on=0;NT.why='pack trees active (seasons.js + treelod.js); nature.js stays off';NT.ready=1;return}
  NT.seed=(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126)|0;
  const mat=nMat(1),N=Math.max(8,trees.length+40);NT.cap=N;nBounds();
  for(const S of NT_SP){const bn=nBuild(),bf=nBuild();S.near(bn);S.far(bf);const gn=bn.geo(),gf=bf.geo(),tiers=[{I:nInst(gn,mat,N,1),tris:nCount(gn)}];
    if(NT.MID){const bm=nBuild();S.mid(bm);const gm=bm.geo();tiers.push({I:nInst(gm,mat,N,1),tris:nCount(gm)})}
    tiers.push({I:nInst(gf,mat,N,1),tris:nCount(gf)});
    NT.sp.push({S,tiers,near:tiers[0].I,far:tiers[tiers.length-1].I,tn:tiers[0].tris,tf:tiers[tiers.length-1].tris})}
  TR.visible=false;
  NT.items=trees.map(nItem);
  NT.cover=nCover();const cm=nMat();
  for(const k of['bush','rock','red','pale','tuft'])NT.cov.push({k,I:nInst(NT.cover[k],cm,360),n:0});
  nScatter();NT.ready=1;NT.why='procedural trees and cover active';nTick()}

// per tick (0.25 s): LOD bucket of every tree, season tint, cover visibility
function nTick(){const c=cam.position;let mo=NT.month,sn=NT.snow;
  if(typeof OORT!=='undefined'&&OORT.seasons&&OORT.seasons.u){mo=OORT.seasons.u.month;sn=OORT.seasons.u.snow}
  nSeason(mo,sn);NT.month=mo;NT.snow=sn;
  for(let i=NT.items.length;i<trees.length;i++)NT.items.push(nItem(trees[i]));
  for(const s of NT.sp)for(const T of s.tiers)T.I.count=0;
  let tris=0,nearN=0,blend=0;const nt=NT.bs.length+1,w=NT_W;
  for(const it of NT.items){const t=it.t,d=Math.hypot(t.x-c.x,t.z-c.z),sp=NT.sp[it.sp];nTierW(d,NT.bs,NT.Wc,w);let cum=0,placed=0,m=null;
    for(let i=0;i<nt;i++){const wi=w[i];if(wi<.004){cum+=wi;continue}
      const T=sp.tiers[i],I=T.I;if(I.count>=NT.cap){cum+=wi;continue}
      if(!m)m=nPlace(it,sp);
      // the tier's slice of 0..1 noise: lo = weight of nearer tiers, hi = lo + own weight; a solid tier gets [0,2) so it never discards
      const lo=wi>.996?0:cum,hi=wi>.996||i===nt-1?2:cum+wi;cum+=wi;
      I.setMatrixAt(I.count,m);I.setColorAt(I.count,it.tint);const a=I.geometry.attributes.aFade.array;a[I.count*2]=lo;a[I.count*2+1]=hi;I.count++;placed++;
      tris+=T.tris;if(i===0&&wi>.5)nearN++}
    it.far=w[nt-1]>.5;if(placed>1)blend++}
  for(const s of NT.sp)for(const T of s.tiers){const I=T.I;I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.geometry.attributes.aFade.needsUpdate=true}
  NT.stats.treeTris=tris;NT.stats.near=nearN;NT.stats.blending=blend;
  // mushrooms fruit in months 5 to 10 and fade at the edges of the season
  const fr=mo>=5&&mo<=10?1:mo===11?.45:mo===4?.25:0;let ct=0,cn=0;
  for(const C of NT.cov)C.n=0;
  for(const q of NT.cand){const d=Math.hypot(q.x-c.x,q.z-c.z);if(d>NT.COVER_D)continue;
    let k=q.s;if(q.kind==='red'||q.kind==='pale'){k*=fr;if(k<.05)continue}
    if(q.kind==='tuft'&&sn>.5)continue;
    const C=NT.cov.find(v=>v.k===q.kind);if(C.n>=360)continue;
    NT_Q.setFromAxisAngle(NT_Y,q.ry);NT_M.compose(NT_P.set(q.x,q.y,q.z),NT_Q,NT_S.set(k,k,k));C.I.setMatrixAt(C.n,NT_M);C.I.setColorAt(C.n,q.tint);C.n++}
  for(const C of NT.cov){C.I.count=C.n;C.I.instanceMatrix.needsUpdate=true;C.I.instanceColor.needsUpdate=true;ct+=C.n*nCount(NT.cover[C.k]);cn+=C.n}
  NT.stats.coverTris=ct;NT.stats.coverCount=cn;NT.calls=NT.sp.length*(NT.bs.length+1)+NT.cov.length}
function nFrame(dt){if(!(dt>0))dt=0;if(!NT.on)return;
  if(!NT.ready){if(typeof trees==='undefined'||!trees.length)return;
    // pack index still loading: seasons.js gives it 6 s then settles on procedural, so wait 7 s; pack found: wait (max 22 s) for seasons.js to hide TR (then we stay off)
    NT.wt+=dt;if(typeof PK!=='undefined'&&PK&&!NT.forced){if(PK.ok){if(TR.visible!==false&&NT.wt<22)return}else if(NT.wt<7)return}
    try{nInit()}catch(e){NT.on=0;NT.why='init failed: '+e.message;console.warn('[nature]',e);TR.visible=true}return}
  NT.acc+=dt;if(NT.acc<.25)return;NT.acc=0;
  try{nTick()}catch(e){NT.on=0;NT.why='tick failed: '+e.message;console.warn('[nature]',e)}}
OORT.on('frame','nature',nFrame);
window.__nt={NT,tick:nTick,tierW:nTierW,force(){NT.forced=1}};
