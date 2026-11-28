// ---------- water.js: carved river beds, the Town Hall pond and its garden upgrades ----------
// Replaces the flat river ribbon and the black Swallow disc (src/river.js) with:
//  1. a carved bed: banks, depth, silt, wet sand and stones, cut into the height grid (hV) before the terrain is built,
//     plus a fine 1 m bed mesh that shares the terrain material, so it blends with the ground and needs no new textures;
//  2. one water surface (1 m grid) at a level that always runs downhill and never tops its banks, coloured by the flow step
//     (visual bible section 6), with depth-banded colour, flow-mapped streaks and foam on the shallows and rapids;
//  3. the Town Hall pond just outside the Great Garden's east gate, with upgrades Selvari sells (set by the Town Hall code):
//     rim, lilies, koi, bridge, lanterns, fountain, and 'garden' (on when the Great Garden is built).
// Original procedural geometry only (safe for the shareable build). Cost: about 12 draw calls and 30k triangles with everything on.
// Inlined in the game closure by modules/water.py. Part A (wtCarve, wtPaint) runs while the terrain is built; part B (wtInit, wtTick) later.
// Reads: THREE, scene, hV, pc, terT, solid, CI, CJ, GW, omen, night, PL, WORLD_SEED. Debug handle: window.__wt.
const WT={
 riv:[[84,-222],[88,-185],[90,-150],[86,-118],[78,-92],[66,-66],[50,-46],[34,-32],[22,-24]], // keep in step with RIV in src/river.js
 fords:[[66,-66],[34,-32],[86,-118]],                                                       // keep in step with FORDS
 mode:'bend', // 'bend': both reaches run downhill into the Bend pool and sink there; 'climb': old behaviour, all flow toward the pond
 pond:{x:25,z:-24.5,rx:6.6,rz:5.2,rot:.35,rim:-.40,deep:1.55},
 x0:8,x1:104,z0:-230,z1:-12,res:.5,             // field grid (0.5 m)
 S:[],nx:0,nz:0,MY:null,H0:null,KI:null,DI:null,E:null,PU:null,
 fc:-1,fcT:1.6,up:{},sink:null,t:0,ready:0};
const wtSm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const wtSmin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function wtH0(x,z){const H=WT.H0,fx=Math.min(169.999,Math.max(0,(x+170)/2)),fz=Math.min(114.999,Math.max(0,(z+230)/2)),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=j*171+i;return(H[a]*(1-u)+H[a+1]*u)*(1-v)+(H[a+171]*(1-u)+H[a+172]*u)*v}
// pond shape: a soft, slightly irregular ellipse
function wtPondU(x,z){const P=WT.pond,dx=x-P.x,dz=z-P.z,c=Math.cos(P.rot),s=Math.sin(P.rot),lx=dx*c+dz*s,lz=-dx*s+dz*c,th=Math.atan2(lz/P.rz,lx/P.rx),
 r=1+.09*Math.sin(2*th+.7)+.06*Math.sin(3*th+2.1)+.035*Math.sin(5*th+.4),e=Math.hypot(lx/P.rx,lz/P.rz),R=Math.hypot(Math.cos(th)*P.rx,Math.sin(th)*P.rz)*r;return{u:e/r,dist:e/r*R,R,th}}
const wtPondLvl=fc=>-.47+.075*fc;
// continuous flow 0..3 from the omen (Still, Steady, Swift, Torrent)
const wtFlow=()=>Math.max(0,Math.min(3,(typeof omen!=='undefined'?omen.f:.6)*4-.5));

// ---------------- part A: carve (runs right after hV is filled) ----------------
function wtCarve(){
 WT.H0=Float32Array.from(hV);const P=WT.pond;
 // centreline samples every 0.5 m, stopping inside the pond
 const S=WT.S;let d=0;
 for(let i=0;i<WT.riv.length-1;i++){const[a,b]=[WT.riv[i],WT.riv[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.5);
  for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;if(wtPondU(x,z).u<.75){i=1e9;break}S.push({x,z,d,tx:(b[0]-a[0])/L,tz:(b[1]-a[1])/L});d+=L/n}}
 const N=S.length,Lt=d;
 // smooth the tangents so the banks bend instead of kinking at the polyline corners
 for(let k=0;k<N;k++){let tx=0,tz=0;for(let q=-8;q<=8;q++){const o=S[Math.max(0,Math.min(N-1,k+q))];tx+=o.tx;tz+=o.tz}const l=Math.hypot(tx,tz)||1;S[k].nx=-tz/l;S[k].nz=tx/l;S[k].tx=tx/l;S[k].tz=tz/l}
 for(const s of S){s.c=Math.min(wtH0(s.x,s.z),wtH0(s.x+s.nx*.8,s.z+s.nz*.8),wtH0(s.x-s.nx*.8,s.z-s.nz*.8))}
 // the low point: in 'bend' mode both reaches drain into it
 let m=N-1;if(WT.mode==='bend'){let lo=1e9;for(let k=Math.floor(N*.15);k<N;k++)if(S[k].c<lo){lo=S[k].c;m=k}}
 WT.m=m;const dm=S[m].d;
 for(const s of S){const t0=wtSm(0,7,s.d),G=Math.exp(-Math.pow((s.d-dm)/9,2)),fd=Math.min(...WT.fords.map(f=>Math.hypot(f[0]-s.x,f[1]-s.z))),F=Math.exp(-Math.pow(fd/5,2));
  let w=s.d<dm?1.3+2.3*wtSm(0,60,s.d):3.4-1.5*wtSm(dm,Lt,s.d);w=w+2.2*G*(WT.mode==='bend'?1:0);w*=1+.25*F;w*=.45+.55*t0;
  let D=.85+.25*wtSm(0,60,s.d)+(WT.mode==='bend'?1.4*G:0);D=D*(1-F)+.32*F;D*=.4+.6*t0;s.w=w;s.D=D;s.ford=F}
 // bed reference: running minimum toward the low point, so the water only ever runs downhill
 const pl=P.rim-.07;
 for(let k=0;k<=m;k++){const p=k?S[k-1].ref:1e9;S[k].ref=Math.min(S[k].c,p)}
 for(let k=N-1;k>m;k--){const p=k<N-1?S[k+1].ref:(WT.mode==='bend'?pl:1e9);S[k].ref=Math.min(S[k].c,p)}
 if(WT.mode!=='bend')for(let k=N-1;k>m;k--)S[k].ref=S[k].c;
 for(const s of S){s.bed=s.ref-s.D;const bk=Math.min(wtH0(s.x+s.nx*(s.w+4.5),s.z+s.nz*(s.w+4.5)),wtH0(s.x-s.nx*(s.w+4.5),s.z-s.nz*(s.w+4.5)));
  s.bank=Math.min(bk,wtH0(s.x+s.nx*(s.w+1.5),s.z+s.nz*(s.w+1.5)),wtH0(s.x-s.nx*(s.w+1.5),s.z-s.nz*(s.w+1.5)));s.kb=Math.max(.45,Math.min(1.6,(bk-s.ref)/4))}
 WT.sink=WT.mode==='bend'?S[m]:null;
 // field grid: distance to the nearest sample (by splatting), then the bed height MY everywhere
 const r=WT.res,nx=WT.nx=Math.round((WT.x1-WT.x0)/r)+1,nz=WT.nz=Math.round((WT.z1-WT.z0)/r)+1,NN=nx*nz;
 const DI=WT.DI=new Float32Array(NN).fill(1e9),KI=WT.KI=new Int32Array(NN).fill(-1),MY=WT.MY=new Float32Array(NN),E=WT.E=new Float32Array(NN).fill(1),PU=WT.PU=new Float32Array(NN);
 for(let k=0;k<N;k++){const s=S[k],R=s.w+8,i0=Math.max(0,Math.floor((s.x-R-WT.x0)/r)),i1=Math.min(nx-1,Math.ceil((s.x+R-WT.x0)/r)),j0=Math.max(0,Math.floor((s.z-R-WT.z0)/r)),j1=Math.min(nz-1,Math.ceil((s.z+R-WT.z0)/r));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=WT.x0+i*r,z=WT.z0+j*r,dd=Math.hypot(x-s.x,z-s.z);if(dd<R&&dd<DI[j*nx+i]){DI[j*nx+i]=dd;KI[j*nx+i]=k}}}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const c=j*nx+i,x=WT.x0+i*r,z=WT.z0+j*r,h0=wtH0(x,z);let tg=1e9,e=1;
  const k=KI[c];if(k>=0){const s=S[k],dd=DI[c],u=dd/s.w;tg=u<1?s.ref-s.D*Math.pow(1-u*u,.7):s.ref+s.kb*(dd-s.w);e=wtSm(s.w+4.6,s.w+6,dd)}
  const pu=wtPondU(x,z);PU[c]=pu.u;let tp=1e9;
  if(pu.u<1.9){tp=pu.u<1?P.rim-P.deep*Math.pow(1-pu.u*pu.u,.55):P.rim+.42*(pu.dist-pu.R);e=Math.min(e,wtSm(pu.R+2.6,pu.R+4,pu.dist))}
  const t=Math.min(tg,tp);MY[c]=t<1e8?wtSmin(h0,t,.35)*(1-e)+(h0+.03)*e:h0;E[c]=t<1e8?e:1}
 // carve the 2 m terrain under the bed mesh (only vertices whose triangles stay under the mesh)
 for(let j=0;j<116;j++)for(let i=0;i<171;i++){const x=-170+2*i,z=-230+2*j;if(x<WT.x0+3||x>WT.x1-3||z<WT.z0+3||z>WT.z1-3)continue;
  const gi=Math.round((x-WT.x0)/r),gj=Math.round((z-WT.z0)/r),c=gj*nx+gi;let inside=0;
  const k=KI[c];if(k>=0&&DI[c]<S[k].w+3.1)inside=1;const pu=PU[c];if(pu<1.9){const q=wtPondU(x,z);if(q.dist<q.R+1.3)inside=1}if(!inside)continue;
  let lo=1e9;for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++){const ii=gi+a,jj=gj+b;if(ii<0||jj<0||ii>=nx||jj>=nz)continue;lo=Math.min(lo,MY[jj*nx+ii])}
  const F=k>=0?S[k].ford:0;hV[j*171+i]=Math.min(hV[j*171+i],lo-.2*(1-F))}
 WT.ready=1}
// bilinear field lookups
function wtF(A,x,z){const r=WT.res,fx=Math.max(0,Math.min(WT.nx-1.001,(x-WT.x0)/r)),fz=Math.max(0,Math.min(WT.nz-1.001,(z-WT.z0)/r)),i=fx|0,j=fz|0,u=fx-i,v=fz-j,n=WT.nx,a=j*n+i;return(A[a]*(1-u)+A[a+1]*u)*(1-v)+(A[a+n]*(1-u)+A[a+n+1]*u)*v}
const wtMY=(x,z)=>wtF(WT.MY,x,z);
const wtK=(x,z)=>{const r=WT.res,i=Math.round((x-WT.x0)/r),j=Math.round((z-WT.z0)/r);if(i<0||j<0||i>=WT.nx||j>=WT.nz)return -1;return WT.KI[j*WT.nx+i]};

// water level of every sample for a flow value (downhill, under the banks)
function wtLevels(fc){const S=WT.S,N=S.length,m=WT.m,ff=.42+.18*fc,pl=wtPondLvl(fc);
 for(const s of S){s.wl=Math.max(s.bed+.06,Math.min(s.bed+s.D*ff,s.bank-.12))}
 for(let k=1;k<=m;k++)S[k].wl=Math.min(S[k].wl,S[k-1].wl);
 if(WT.mode==='bend'){S[N-1].wl=Math.min(S[N-1].wl,pl-.02);for(let k=N-2;k>m;k--)S[k].wl=Math.min(S[k].wl,S[k+1].wl)}
 for(const s of S)s.wl=Math.max(s.wl,s.bed+.04);return pl}

// paint silt, wet sand and dry sand into the terrain canvas (6 px per metre), at the Steady level
function wtPaint(){if(!WT.ready)return;const cx=pc.getContext('2d'),S=WT.S,r=WT.res,PXm=6;
 const pl=wtLevels(1.4),X0=Math.floor((WT.x0+170)*PXm),Z0=Math.floor((WT.z0+230)*PXm),W=Math.floor((WT.x1-WT.x0)*PXm),H=Math.floor((WT.z1-WT.z0)*PXm);
 const img=cx.getImageData(X0,Z0,W,H),D=img.data;let sd=1234567;const rn=()=>(sd=Math.imul(sd^sd>>>15,2246822519)+1013904223>>>0)/4294967296;
 const mix=(o,c,a)=>{D[o]=D[o]+(c[0]-D[o])*a;D[o+1]=D[o+1]+(c[1]-D[o+1])*a;D[o+2]=D[o+2]+(c[2]-D[o+2])*a};
 const SILT=[96,89,70],PEB=[132,124,100],PEB2=[78,72,58],WET=[82,74,56],SAND=[172,154,114],DARK=[30,33,28];
 for(let py=0;py<H;py++)for(let px=0;px<W;px++){const x=WT.x0+px/PXm,z=WT.z0+py/PXm,k=wtK(x,z),pu=wtF(WT.PU,x,z);
  let wl=null,fade=1;if(pu<1.35){wl=pl;fade=Math.min(1,(1.35-pu)/.2)}else if(k>=0){const di=Math.hypot(x-S[k].x,z-S[k].z),lim=S[k].w+5;if(di<lim){wl=S[k].wl;fade=Math.min(1,(lim-di)/1.6)}}if(wl===null)continue;
  const my=wtMY(x,z),dep=wl-my,o=(py*W+px)*4,n=rn();
  if(dep>.12){mix(o,SILT,.92*fade);if(n<.07)mix(o,n<.035?PEB:PEB2,.8*fade)}
  else if(dep>-.28){mix(o,WET,.85*fade);if(n<.05)mix(o,PEB,.6*fade)}
  else if(dep>-1.1){const a=(1-(-dep-.28)/.82);mix(o,SAND,Math.max(0,a*a*.8*(.75+.5*n)*fade))}}
 // the sink at the Bend: a dark throat under the water
 if(WT.sink){const s=WT.sink;for(let py=0;py<H;py++)for(let px=0;px<W;px++){const x=WT.x0+px/PXm,z=WT.z0+py/PXm,dd=Math.hypot(x-s.x,z-s.z);if(dd<2.6){const o=(py*W+px)*4;mix(o,DARK,Math.min(1,(2.6-dd)/1.4))}}}
 cx.putImageData(img,X0,Z0)}

// ---------------- part B: meshes (after riverInit) ----------------
const WT_COL=[[0x9fb8d8,.45],[0x2fb5b0,.8],[0x33c8e8,1.15],[0xeafbff,1.9]];
const WT_VS=`attribute float aD;attribute vec2 aF;varying float vD;varying vec2 vF;varying vec2 vW;
#include <fog_pars_vertex>
void main(){vD=aD;vF=aF;vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const WT_FS=`uniform float uT,uFc,uNight,uAmax;uniform vec3 uC,uFoam,uInk;varying float vD;varying vec2 vF;varying vec2 vW;
#include <fog_pars_fragment>
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float lay(vec2 p){return n(p*vec2(.9,.6))*.55+n(p*2.3+3.7)*.3+n(p*5.1+9.2)*.15;}
void main(){
 float sp=.35+.55*uFc,t=uT*.22*sp,p0=fract(t),p1=fract(t+.5),w0=1.-abs(1.-2.*p0);
 vec2 f=vF*1.6;vec2 q=vW+vec2(uT*.05,uT*.035);
 float a=lay(q-f*p0)*w0+lay(q-f*p1+5.3)*(1.-w0);
 float sl=min(1.,length(vF));
 float dp=clamp(vD/1.3,0.,1.);
 float band=floor(clamp(dp*.85+(a-.5)*.45,0.,.999)*3.)/2.;
 vec3 deep=mix(uC*.42,uInk,.35),shal=mix(uC,vec3(1.),.18);
 vec3 col=mix(shal,deep,band);
 float edge=1.-smoothstep(.03,.11+.05*uFc,vD);
 float ridge=smoothstep(.84-.07*uFc-.16*sl,.9-.05*uFc-.12*sl,a);
 float foam=max(edge*step(.42,a),ridge*(.2+.6*clamp(sl*.7+uFc*.2,0.,1.)));
 float glint=smoothstep(.9,.96,n(vW*.7+vec2(uT*.11,-uT*.07)))*(1.-foam)*.35;
 col=mix(col,uFoam,foam*.85)+glint;
 col*=1.-.38*uNight;
 float al=mix(.5,uAmax,smoothstep(.05,.7,vD));al=max(al,foam*.95);al*=smoothstep(0.,.025,vD);
 gl_FragColor=vec4(col,al);
#include <fog_fragment>
}`;
function wtInit(){if(!WT.ready)return;const S=WT.S,P=WT.pond,seed=(typeof WORLD_SEED!=='undefined'?WORLD_SEED:1)>>>0;
 let sd=seed^0x9e3779b9;const rn=()=>(sd=Math.imul(sd^sd>>>15,2246822519)+1013904223>>>0)/4294967296;WT.rn=rn;
 // retire the old ribbon and black disc (river.js still marks the solid cells; riverTick keeps running harmlessly)
 if(typeof RV!=='undefined'&&RV&&RV.m)scene.remove(RV.m);
 for(const c of scene.children.slice())if(c.isMesh&&c.geometry&&c.geometry.type==='CircleGeometry'&&Math.abs(c.position.x-22)<.1&&Math.abs(c.position.z+24)<.1)scene.remove(c);
 const ter=scene.children.find(m=>m.isMesh&&m.material&&m.material.map===terT);
 // the pond is not walkable and nothing is built in it
 for(let j=CJ(P.z-8);j<=CJ(P.z+8);j++)for(let i=CI(P.x-8);i<=CI(P.x+8);i++){const x=-169+2*i,z=-229+2*j;if(wtPondU(x,z).u<.92)solid[j*GW+i]|=1}
 // ---- bed mesh: 1 m grid over the active field, sharing the terrain material ----
 const step=2,nx=WT.nx,nz=WT.nz,act=(i,j)=>WT.E[j*nx+i]<1,vid=new Int32Array(nx*nz).fill(-1),pos=[],uv=[],idx=[];
 const V=(i,j)=>{const c=j*nx+i;if(vid[c]<0){const x=WT.x0+i*WT.res,z=WT.z0+j*WT.res;vid[c]=pos.length/3;pos.push(x,WT.MY[c],z);uv.push((x+170)/340,-z/230)}return vid[c]};
 for(let j=0;j+step<nz;j+=step)for(let i=0;i+step<nx;i+=step){if(!(act(i,j)||act(i+step,j)||act(i,j+step)||act(i+step,j+step)))continue;const a=V(i,j),b=V(i+step,j),c=V(i,j+step),d=V(i+step,j+step);idx.push(a,c,b,b,c,d)}
 const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));bg.setIndex(idx);bg.computeVertexNormals();
 const bed=new THREE.Mesh(bg,ter?ter.material:new THREE.MeshLambertMaterial({color:0x6b6450}));bed.receiveShadow=true;scene.add(bed);WT.bed=bed;
 // ---- water mesh: cells that can be wet at Torrent ----
 wtLevels(3);const plMax=wtPondLvl(3),lvAt=(c)=>{if(WT.PU[c]<1.15)return plMax;const k=WT.KI[c];return k>=0?S[k].wl:-1e9};
 const wv=new Int32Array(nx*nz).fill(-1),wp=[],wk=[],wf=[],wi=[],wmy=[];
 const W=(i,j)=>{const c=j*nx+i;if(wv[c]<0){wv[c]=wp.length/3;const x=WT.x0+i*WT.res,z=WT.z0+j*WT.res,pond=WT.PU[c]<1.15,k=WT.KI[c];wp.push(x,0,z);wk.push(pond?-2:k);wmy.push(WT.MY[c]);
  if(!pond&&k>=0){const s=S[k],s2=S[Math.min(S.length-1,k+4)],s0=S[Math.max(0,k-4)],sl=Math.abs(s0.wl-s2.wl)/Math.max(.5,s2.d-s0.d),sg=(WT.mode==='bend'&&k>WT.m)?-1:1,v=(.35+Math.min(2.2,sl*14))*sg;wf.push(s.tx*v,s.tz*v)}else wf.push(0,0)}return wv[c]};
 const wet=c=>lvAt(c)>WT.MY[c]-.05;
 for(let j=0;j+step<nz;j+=step)for(let i=0;i+step<nx;i+=step){const cs=[j*nx+i,j*nx+i+step,(j+step)*nx+i,(j+step)*nx+i+step];if(!cs.some(wet))continue;const a=W(i,j),b=W(i+step,j),c=W(i,j+step),d=W(i+step,j+step);wi.push(a,c,b,b,c,d)}
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));wg.setAttribute('aD',new THREE.Float32BufferAttribute(new Float32Array(wp.length/3),1));wg.setAttribute('aF',new THREE.Float32BufferAttribute(wf,2));wg.setIndex(wi);
 WT.wk=Int32Array.from(wk);WT.wmy=Float32Array.from(wmy);
 WT.u={uT:{value:0},uFc:{value:1},uNight:{value:0},uAmax:{value:.9},uC:{value:new THREE.Color(0x2fb5b0)},uFoam:{value:new THREE.Color(0xeafbff)},uInk:{value:new THREE.Color(0x1b2250)}};
 const wm=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{}]),vertexShader:WT_VS,fragmentShader:WT_FS,transparent:true,depthWrite:false,fog:true,side:THREE.DoubleSide});Object.assign(wm.uniforms,WT.u);
 const water=new THREE.Mesh(wg,wm);water.renderOrder=2;water.frustumCulled=false;scene.add(water);WT.water=water;WT.wg=wg;
 wtDress();wtPondKit();WT.fc=-1;wtTick(0);try{wtUnderInit()}catch(e){console.warn('[water] under',e)}
 window.__wt=WT}

// shared helpers for dressing
function wtIM(geo,mat,n){const m=new THREE.InstancedMesh(geo,mat,n);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);m.frustumCulled=false;return m}
const _wm=new THREE.Matrix4(),_wq=new THREE.Quaternion(),_we=new THREE.Euler(),_wv=new THREE.Vector3(),_ws=new THREE.Vector3(),_wc=new THREE.Color();
function wtPut(m,x,y,z,sx,sy,sz,ry,col,rx=0,rz=0){if(m.count>=m.instanceMatrix.count)return;_we.set(rx,ry,rz,'YXZ');_wq.setFromEuler(_we);_wm.compose(_wv.set(x,y,z),_wq,_ws.set(sx,sy,sz));m.setMatrixAt(m.count,_wm);if(col!=null)m.setColorAt(m.count,_wc.setHex(col));m.count++}
function wtDone(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}

// river dressing: boulders on the banks, stepping stones at the fords, reeds in the slow reaches
function wtDress(){const S=WT.S,rn=WT.rn;wtLevels(1.4);
 const rg=new THREE.IcosahedronGeometry(1,0);{const p=rg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,y<0?y*.55:y*.8)}rg.computeVertexNormals()}
 const rm=new THREE.MeshLambertMaterial({color:0xffffff});const RK=WT.rocks=wtIM(rg,rm,420);const ST=[0x8d8a8f,0x9c9384,0x7d7a82,0xa8a092,0x8a7f72];
 for(let k=0;k<S.length;k+=5){const s=S[k];if(rn()<.35)continue;const n=1+(rn()*(s.d<60||Math.abs(k-WT.m)<30?3:1.6)|0);
  for(let q=0;q<n;q++){const sg=rn()<.5?-1:1,off=s.w*(.55+rn()*.6),x=s.x+s.nx*off*sg+(rn()-.5),z=s.z+s.nz*off*sg+(rn()-.5),sc=.22+rn()*rn()*.75,y=wtMY(x,z);wtPut(RK,x,y-sc*.2,z,sc*(1+rn()*.5),sc,sc*(1+rn()*.4),rn()*6.3,ST[rn()*5|0])}}
 // stepping stones across each ford
 for(const f of WT.fords){let k=-1,b=1e9;S.forEach((s,i)=>{const d=Math.hypot(s.x-f[0],s.z-f[1]);if(d<b){b=d;k=i}});if(k<0||b>3)continue;const s=S[k];
  for(let u=-s.w*.9;u<=s.w*.9;u+=.85){const x=s.x+s.nx*u+(rn()-.5)*.25,z=s.z+s.nz*u+(rn()-.5)*.25;wtPut(RK,x,s.wl+.02,z,.42,.16,.36,rn()*3,0xa59d8d)}}
 wtDone(RK);
 // reeds: a clump of tapered blades, swaying
 const P=[],add=(a,h,lean)=>{const c=Math.cos(a),s=Math.sin(a),w=.035;const v=[[-c*w,0,-s*w],[c*w,0,s*w],[lean*c*.3,h,lean*s*.3]];for(const q of v)P.push(...q);for(const q of[v[0],v[2],v[1]])P.push(...q)};
 for(let b=0;b<9;b++)add(b*.7+.3,.7+(b%4)*.22,(b%3-1)*.6);
 const reg=new THREE.BufferGeometry();reg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));reg.computeVertexNormals();{const n=reg.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0)}
 const rem=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});rem.onBeforeCompile=sh=>{sh.uniforms.uT=WT.u.uT;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 ip=instanceMatrix[3].xyz;float k=max(0.,position.y);transformed.x+=sin(uT*1.3+ip.x*.7+ip.z*.4)*.08*k;transformed.z+=sin(uT*1.1+ip.z*.6)*.05*k;}')};
 const RE=WT.reeds=wtIM(reg,rem,260);WT.reedBase=0;const RC=[0x6f8a46,0x7c934c,0x5e7a40,0x8a9a52];
 for(let k=0;k<S.length;k+=4){const s=S[k];if(s.d<50||rn()<.55)continue;const sg=rn()<.5?-1:1;
  for(let off=s.w*.4;off<s.w+3;off+=.3){const x=s.x+s.nx*off*sg,z=s.z+s.nz*off*sg,y=wtMY(x,z);if(y>s.wl-.05){const sc=.8+rn()*.6;wtPut(RE,x,y-.05,z,sc,sc*(.8+rn()*.5),sc,rn()*6.3,RC[rn()*4|0]);break}}}
 WT.reedBase=RE.count;wtDone(RE)}

// ---- the pond kit: wild by default, then Selvari's upgrades ----
function wtPondKit(){const P=WT.pond,rn=WT.rn,K=WT.kit={};
 const shore=(th,o=0)=>{const c=Math.cos(P.rot),s=Math.sin(P.rot);let lo=.6,hi=1.6;for(let it=0;it<18;it++){const m=(lo+hi)/2,lx=Math.cos(th)*P.rx*m,lz=Math.sin(th)*P.rz*m,x=P.x+lx*c-lz*s,z=P.z+lx*s+lz*c;if(wtPondU(x,z).u<1)lo=m;else hi=m}
  const m=lo+o/Math.max(P.rx,P.rz),lx=Math.cos(th)*P.rx*m,lz=Math.sin(th)*P.rz*m;return[P.x+lx*c-lz*s,P.z+lx*s+lz*c]};
 WT.shore=shore;
 // the brook mouth: where the river leaves the pond (skip the rim and lanterns there)
 const S=WT.S,E=S[S.length-1],mouth=Math.atan2(-( (E.x-P.x)*Math.sin(P.rot))+(E.z-P.z)*Math.cos(P.rot),((E.x-P.x)*Math.cos(P.rot)+(E.z-P.z)*Math.sin(P.rot))*P.rz/P.rx);WT.mouth=mouth;
 const nearMouth=th=>{let d=Math.abs(((th-mouth)%6.2832+9.4248)%6.2832-3.1416);return d<.45};
 // wild: rocks and reeds round the shore
 const RK=WT.rocks,RE=WT.reeds;
 for(let a=0;a<6.28;a+=.42){if(rn()<.45)continue;const[x,z]=shore(a+rn()*.2,.3+rn()*.6),sc=.25+rn()*.45;wtPut(RK,x,wtMY(x,z)-sc*.2,z,sc*1.3,sc,sc,rn()*6,0x9c9384)}
 for(let a=0;a<6.28;a+=.3){if(rn()<.5||nearMouth(a))continue;const[x,z]=shore(a,-.2+rn()*.5),sc=.7+rn()*.5;wtPut(RE,x,wtMY(x,z)-.05,z,sc,sc,sc,rn()*6,0x6f8a46)}
 wtDone(RK);wtDone(RE);WT.reedBase=RE.count;WT.rockBase=RK.count;
 // dressed stone (rim, stepping stones, lantern and fountain bases)
 const lime=new THREE.MeshLambertMaterial({color:0xd9cfb8}),slate=new THREE.MeshLambertMaterial({color:0x5b5f73}),wood=new THREE.MeshLambertMaterial({color:0x8a6a47}),brass=new THREE.MeshLambertMaterial({color:0xb08d3c});
 const DS=K.ds=wtIM(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),160);
 // lilies: notched pads and a few flowers
 const pad=new THREE.CircleGeometry(.32,9,.35,5.6);pad.rotateX(-Math.PI/2);
 K.pads=wtIM(pad,new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),40);
 const fl=new THREE.ConeGeometry(.12,.14,6,1,true);fl.translate(0,.07,0);K.flowers=wtIM(fl,new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),14);
 // koi: a small body and tail, instanced, swimming loops
 const kp=[];{const bd=new THREE.SphereGeometry(.5,8,5);bd.scale(.42,.16,.13);const tl=new THREE.ConeGeometry(.09,.18,4);tl.rotateZ(Math.PI/2);tl.translate(-.27,0,0);tl.scale(1,1,.35);
  for(const g of[bd,tl]){const q=g.toNonIndexed().attributes.position;for(let i=0;i<q.count;i++)kp.push(q.getX(i),q.getY(i),q.getZ(i))}}
 const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(kp,3));kg.computeVertexNormals();
 K.koi=wtIM(kg,new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x331500}),9);K.koiP=[];for(let i=0;i<9;i++)K.koiP.push({a:rn()*6.3,r:.25+rn()*.5,sp:(.12+rn()*.1)*(rn()<.5?-1:1),ph:rn()*6,c:[0xf08a2c,0xf4efe4,0xe8642a,0xf2c14e,0xf6f1e8][i%5]});
 // bridge: an arched plank deck with rails over the brook mouth
 {const g=new THREE.Group(),n=11,span=5.2,wdt=1.5,hh=.75;for(let i=0;i<n;i++){const t=i/(n-1)-.5,y=hh*(1-4*t*t),y2=hh*(1-4*(t+.1/n)**2),m=new THREE.Mesh(new THREE.BoxGeometry(span/n+.03,.09,wdt),wood);m.position.set(t*span,y,0);m.rotation.z=-Math.atan(-8*hh*t/span);g.add(m)}
  for(const sz of[-1,1]){for(let i=0;i<=6;i++){const t=i/6-.5,y=hh*(1-4*t*t);const p=new THREE.Mesh(new THREE.BoxGeometry(.08,.75,.08),wood);p.position.set(t*span*.92,y+.38,sz*(wdt/2-.05));g.add(p)}
   for(let i=0;i<12;i++){const t0=i/12-.5,t1=(i+1)/12-.5,y0=hh*(1-4*t0*t0)+.74,y1=hh*(1-4*t1*t1)+.74,r=new THREE.Mesh(new THREE.BoxGeometry(span*.92/12+.02,.06,.07),wood);r.position.set((t0+t1)/2*span*.92,(y0+y1)/2,sz*(wdt/2-.05));r.rotation.z=Math.atan2(y1-y0,span*.92/12);g.add(r)}}
  for(const sx of[-1,1])for(const sz of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,1.1,6),brass);p.position.set(sx*span*.46,.35,sz*(wdt/2-.05));g.add(p)}
  K.bridge=wtMerge(g);K.bridgeSpan=span}
 // lanterns: stone post, amber lamp box, slate cap
 {const g=new THREE.Group(),add=(geo,m,x,y,z)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);g.add(q)};add(new THREE.BoxGeometry(.5,.18,.5),lime,0,.09,0);add(new THREE.CylinderGeometry(.11,.14,.9,6),lime,0,.6,0);add(new THREE.BoxGeometry(.38,.08,.38),lime,0,1.08,0);add(new THREE.ConeGeometry(.36,.3,4),slate,0,1.58,0);add(new THREE.SphereGeometry(.06,6,4),brass,0,1.76,0);
  K.lanternGeo=g;K.lampMat=new THREE.MeshBasicMaterial({color:0x6b5a3a});K.lampGeo=new THREE.BoxGeometry(.26,.3,.26)}
 // fountain: a stone pedestal and bowl with a jet that rises with the flow
 {const pts=[];for(const[r,y]of[[0,-1.6],[.5,-1.6],[.42,-.3],[.28,.1],[.22,.35],[.75,.45],[.85,.62],[.8,.66],[.68,.5],[.2,.52],[0,.52]])pts.push(new THREE.Vector2(r,y));
  const fg=new THREE.LatheGeometry(pts,14);K.fountainGeo=fg;K.fountainMat=lime;
  const jp=[];for(const[r,y]of[[.05,.5],[.09,.9],[.06,1.5],[.12,1.85],[.32,1.75],[.55,1.2],[.72,.6],[.78,.5]])jp.push(new THREE.Vector2(r,y));
  K.jetGeo=new THREE.LatheGeometry(jp,12);
  K.jetMat=new THREE.ShaderMaterial({uniforms:{uT:WT.u.uT,uC:WT.u.uC,uFoam:WT.u.uFoam,uNight:WT.u.uNight},transparent:true,depthWrite:false,side:THREE.DoubleSide,
   vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float uT,uNight;uniform vec3 uC,uFoam;varying vec2 vU;void main(){float s=fract(vU.y*6.-uT*1.4+sin(vU.x*25.)*.15);float a=smoothstep(.0,.25,s)*smoothstep(1.,.6,s);vec3 c=mix(uC,uFoam,.55+.45*a)*(1.-.35*uNight);gl_FragColor=vec4(c,.25+.5*a);}'})}
 // garden: flower drifts and a gravel walk from the Great Garden's east gate
 const fg=new THREE.IcosahedronGeometry(.11,0);fg.scale(1,.6,1);K.bloom=wtIM(fg,new THREE.MeshLambertMaterial({color:0xffffff}),90);
 K.gravel=null;
 for(const k of['rim','lilies','koi','bridge','lanterns','fountain','garden'])WT.up[k]=WT.up[k]?1:0;wtBuild()}

// merge a group of meshes into one mesh per material
function wtMerge(g){const by=new Map();g.updateMatrixWorld(true);g.children.forEach(m=>{const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrixWorld);if(!by.has(m.material))by.set(m.material,[]);by.get(m.material).push(geo)});
 const out=new THREE.Group();for(const[mat,gs]of by){const P=[],N=[];for(const q of gs){q.computeVertexNormals();const p=q.attributes.position,n=q.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i))}}
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));out.add(new THREE.Mesh(bg,mat))}return out}

// rebuild the pond kit for the current upgrades (cheap: a few hundred instances)
function wtBuild(){const P=WT.pond,K=WT.kit,U=WT.up,rn0=WT.rn;let sd=0x51ed27;const rn=()=>(sd=Math.imul(sd^sd>>>15,2246822519)+1013904223>>>0)/4294967296;
 const pl=wtPondLvl(Math.max(0,WT.fc)),shore=WT.shore,mouth=WT.mouth,nearMouth=(th,w=.45)=>Math.abs(((th-mouth)%6.2832+9.4248)%6.2832-3.1416)<w;
 const DS=K.ds;DS.count=0;K.pads.count=0;K.flowers.count=0;K.bloom.count=0;WT.reeds.count=WT.reedBase;
 const LIME=[0xd9cfb8,0xcfc4aa,0xe2d9c4,0xc8bca0];
 if(U.rim){for(let a=0;a<6.283;a+=.2){if(nearMouth(a,.32))continue;const[x,z]=shore(a,.35),[x2,z2]=shore(a+.2,.35),ry=Math.atan2(x2-x,z2-z),L=Math.hypot(x2-x,z2-z);wtPut(DS,x,Math.max(wtMY(x,z),pl+.08)+.02,z,.75,.16,L+.06,ry,LIME[rn()*4|0])}
  // stepping stones across the narrow west lobe, from the garden gate side
  for(let i=0;i<6;i++){const t=i/5,th=Math.PI+.1,[x0,z0]=shore(th,-.6),[x1,z1]=shore(th+1.5,-.6),x=x0+(x1-x0)*t*.0+(P.x-x0)*t*.62,z=z0+(P.z-z0)*t*.62+Math.sin(t*5)*.35;if(i===0)continue;wtPut(DS,x,pl+.1,z,.62,.22,.55,rn()*.6,LIME[i%4])}}
 if(U.lilies){for(let i=0;i<32;i++){const a=rn()*6.283,m=.35+rn()*.55,[sx,sz]=shore(a,0),x=P.x+(sx-P.x)*m,z=P.z+(sz-P.z)*m;if(U.fountain&&Math.hypot(x-P.x,z-P.z)<1.4)continue;const sc=.7+rn()*.7;wtPut(K.pads,x,pl+.012,z,sc,1,sc,rn()*6.3,rn()<.5?0x5f8a3c:0x76a04a);if(i%4===0)wtPut(K.flowers,x+.05,pl+.03,z,1,1,1,rn()*6,rn()<.5?0xf2b8c8:0xf4efe4)}
  // more reeds and cattails round the shore
  for(let a=0;a<6.283;a+=.16){if(rn()<.45||nearMouth(a)||(a>2.6&&a<3.7))continue;const[x,z]=shore(a,-.15+rn()*.3),sc=.9+rn()*.6;wtPut(WT.reeds,x,Math.max(wtMY(x,z),pl-.3)-.05,z,sc,sc*1.2,sc,rn()*6,rn()<.3?0x8f7d4a:0x6f8a46)}}
 if(U.garden){for(let i=0;i<88;i++){const a=rn()*6.283;if(nearMouth(a,.6))continue;const[x,z]=shore(a,1.0+rn()*1.6),sc=.6+rn()*.6;wtPut(K.bloom,x,wtMY(x,z)+.04,z,sc*1.2,sc,sc*1.2,rn()*6,[0xe7a3c0,0xf0d36a,0xb7a6e0,0xf4efe4,0x7c9a50,0x6e8c48][rn()*6|0])}
  // gravel walk from the east gate of the Great Garden (16.6, -26.2) to the west shore
  const[sx,sz]=shore(Math.PI+.15,.7);for(let i=0;i<=8;i++){const t=i/8,x=16.9+(sx-16.9)*t,z=-26.2+(sz+26.2)*t;wtPut(DS,x,wtMY(x,z)+.01,z,1.3,.04,.62,Math.atan2(sx-16.9,sz+26.2),0xbdb39c)}}
 for(const m of[DS,K.pads,K.flowers,K.bloom,WT.reeds])wtDone(m);
 K.koi.visible=!!U.koi;
 // bridge over the brook mouth
 if(K.bridge.parent)scene.remove(K.bridge);if(U.bridge){const S=WT.S;let k=S.length-1;for(let i=S.length-1;i>0;i--){if(wtPondU(S[i].x,S[i].z).u>1.35){k=i;break}}const s=S[k];
  K.bridge.position.set(s.x,Math.max(wtMY(s.x+s.nx*2.6,s.z+s.nz*2.6),wtMY(s.x-s.nx*2.6,s.z-s.nz*2.6))-.05,s.z);K.bridge.rotation.y=Math.atan2(-s.nz,s.nx);scene.add(K.bridge);WT.bridgeAt={x:s.x,z:s.z,nx:s.nx,nz:s.nz,y:K.bridge.position.y}}else WT.bridgeAt=null;
 // lanterns
 if(K.lanterns){for(const o of K.lanterns)scene.remove(o)}K.lanterns=[];K.lamps=[];
 if(U.lanterns){for(const a of[.5,1.9,3.3,4.7]){let th=a;if(nearMouth(th,.6))th+=.7;const[x,z]=shore(th,1.05),g=wtMerge(K.lanternGeo.clone());g.position.set(x,wtMY(x,z),z);scene.add(g);const l=new THREE.Mesh(K.lampGeo,K.lampMat);l.position.set(x,wtMY(x,z)+1.27,z);scene.add(l);K.lanterns.push(g,l);K.lamps.push(l)}}
 // fountain
 if(K.fountain){scene.remove(K.fountain);scene.remove(K.jet)}K.fountain=null;
 if(U.fountain){K.fountain=new THREE.Mesh(K.fountainGeo,K.fountainMat);K.fountain.position.set(P.x,pl-.25,P.z);scene.add(K.fountain);K.jet=new THREE.Mesh(K.jetGeo,K.jetMat);K.jet.position.copy(K.fountain.position);K.jet.renderOrder=3;scene.add(K.jet)}}

// the Town Hall code calls this: OORT_WATER.set('lilies', 1)
function wtSet(k,on){if(!['rim','lilies','koi','bridge','lanterns','fountain','garden'].includes(k))return;on=on?1:0;if(WT.up[k]===on)return;WT.up[k]=on;if(WT.kit)wtBuild()}
// defined at load, so the save can set upgrades before the meshes exist (they are applied when the kit is built)
window.OORT_WATER={set:wtSet,get:()=>Object.assign({},WT.up),keys:['rim','lilies','koi','bridge','lanterns','fountain','garden'],floor:(x,z)=>wtFloor(x,z),level:(x,z)=>WT.water?wtLevelAt(x,z):null,pond:WT.pond};
function wtLevelAt(x,z){if(wtPondU(x,z).u<1.1)return wtPondLvl(WT.fc);const k=wtK(x,z);return k>=0?WT.S[k].wl:null}
// walk height on the bridge deck (or null): the build thread can call this from ground() so you can cross it
function wtFloor(x,z){const B=WT.bridgeAt;if(!B)return null;const dx=x-B.x,dz=z-B.z,u=dx*B.nx+dz*B.nz,v=-dx*B.nz+dz*B.nx;if(Math.abs(u)>2.6||Math.abs(v)>.7)return null;const t=u/5.2;return B.y+.75*(1-4*t*t)+.05}

function wtTick(dt){if(!WT.water)return;WT.t+=dt||0;wtUnderTick(dt||0);const u=WT.u;u.uT.value=WT.t;u.uNight.value=typeof night!=='undefined'?night:0;
 // ease toward the omen's flow, update colours and levels when it moves
 const tgt=wtFlow();WT.fcT=tgt;const cur=WT.fc<0?tgt:WT.fc+(tgt-WT.fc)*Math.min(1,(dt||0)*.6);
 if(WT.fc<0||Math.abs(cur-WT.fc)>.01){WT.fc=cur;u.uFc.value=cur;const i=Math.min(2,Math.floor(cur)),f=cur-i,A=WT_COL[i],B=WT_COL[i+1];u.uC.value.setHex(A[0]).lerp(_wc.setHex(B[0]),f);
  const pl=wtLevels(cur),S=WT.S,p=WT.wg.attributes.position.array,d=WT.wg.attributes.aD.array,wk=WT.wk,my=WT.wmy;
  for(let v=0;v<wk.length;v++){const k=wk[v],y=k===-2?pl:k>=0?S[k].wl:-50;p[v*3+1]=y;d[v]=y-my[v]}
  WT.wg.attributes.position.needsUpdate=true;WT.wg.attributes.aD.needsUpdate=true;
  const K=WT.kit;if(K){K.pads.position.y=pl-wtPondLvl(1.4);K.flowers.position.y=K.pads.position.y;if(K.fountain){K.fountain.position.y=pl-.25;K.jet.position.y=pl-.25;K.jet.scale.set(.6,.5+.22*cur,.6)}}}
 const K=WT.kit;if(!K)return;
 if(K.koi.visible){const P=WT.pond,pl=wtPondLvl(WT.fc);K.koi.count=0;for(const f of K.koiP){f.a+=f.sp*(dt||0);const r=f.r+.12*Math.sin(f.a*2.3+f.ph),c=Math.cos(P.rot),s=Math.sin(P.rot),lx=Math.cos(f.a)*P.rx*r*.8,lz=Math.sin(f.a)*P.rz*r*.8,x=P.x+lx*c-lz*s,z=P.z+lx*s+lz*c,
  tx=-Math.sin(f.a)*P.rx*Math.sign(f.sp),tz=Math.cos(f.a)*P.rz*Math.sign(f.sp),ry=Math.atan2(-(tx*s+tz*c),tx*c-tz*s)+Math.sin(WT.t*3+f.ph)*.15;wtPut(K.koi,x,pl-.22-.08*Math.sin(f.ph+WT.t*.4),z,1,1,1,ry,f.c)}wtDone(K.koi)}
 if(K.lamps.length){const n=typeof night!=='undefined'?night:0;K.lampMat.color.setHex(0x6b5a3a).lerp(_wc.setHex(0xffc46a),Math.min(1,n*1.4))}}

// ---- underwater: when the camera dips below the river, the pond or the sea (y -12), tint, close fog and moving light ----
// One fixed overlay div (no draw calls) plus a fog swap around the render call. Sea level from the world spec v1.2.
const WT_SEA=-12;
function wtUnderInit(){if(WT.uw)return;const d=document.createElement('div');d.id='wtUnder';
 d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .25s;mix-blend-mode:normal;'+
  'background:radial-gradient(ellipse at 50% 30%,rgba(90,200,210,.10),rgba(10,40,60,.55) 75%,rgba(6,20,40,.8)),'+
  'repeating-radial-gradient(circle at 30% 20%,rgba(200,255,250,.035) 0 3px,rgba(0,0,0,0) 3px 26px),'+
  'repeating-radial-gradient(circle at 70% 60%,rgba(200,255,250,.03) 0 3px,rgba(0,0,0,0) 3px 23px);background-size:100% 100%,180px 140px,150px 170px;';
 document.body.appendChild(d);const b=document.createElement('div');b.style.cssText='position:absolute;inset:0;overflow:hidden';d.appendChild(b);
 WT.bub=[];for(let i=0;i<14;i++){const e=document.createElement('div');e.style.cssText='position:absolute;border:1.5px solid rgba(220,255,255,.55);border-radius:50%;';b.appendChild(e);WT.bub.push({e,x:Math.random(),y:Math.random(),s:3+Math.random()*7,v:.05+Math.random()*.08})}
 WT.uw={d,on:0,k:0};
 const o=R.render.bind(R);R.render=(sc,c)=>{const F=sc.fog;if(WT.uw.k>0&&F&&c===cam){const c0=F.color.getHex(),d0=F.density,n0=F.near,f0=F.far,bg=sc.background&&sc.background.isColor?sc.background.getHex():null;const k=WT.uw.k;
  F.color.lerp(_wc.setHex(WT.uw.sea?0x0d3a4a:0x1f6d6a),k);if(d0!=null)F.density=d0+(.16-d0)*k;if(n0!=null){F.near=n0*(1-k);F.far=f0+(14-f0)*k}if(bg!=null)sc.background.lerp(_wc.setHex(0x1f6d6a),k);
  o(sc,c);F.color.setHex(c0);if(d0!=null)F.density=d0;if(n0!=null){F.near=n0;F.far=f0}if(bg!=null)sc.background.setHex(bg)}else o(sc,c)}}
function wtUnderTick(dt){if(!WT.uw||typeof cam==='undefined')return;const p=cam.position;let lv=wtLevelAt(p.x,p.z),sea=0;if(p.z>-3&&p.y<WT_SEA){lv=WT_SEA;sea=1}
 const under=lv!=null&&p.y<lv-.03,U=WT.uw;U.sea=sea;U.k+=((under?1:0)-U.k)*Math.min(1,dt*8);if(U.k<.01)U.k=0;U.d.style.opacity=U.k.toFixed(3);
 if(U.k>0){const t=WT.t;U.d.style.backgroundPosition=`0 0,${Math.sin(t*.7)*30}px ${t*12%140}px,${Math.cos(t*.6)*26}px ${-t*9%170}px`;
  for(const b of WT.bub){b.y-=b.v*dt;if(b.y<-.05){b.y=1.05;b.x=Math.random()}b.e.style.left=(b.x*100+Math.sin(t*2+b.s)*1.5)+'%';b.e.style.top=(b.y*100)+'%';b.e.style.width=b.e.style.height=b.s+'px'}}
}
