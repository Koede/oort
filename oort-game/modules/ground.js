// ---------- ground.js: living ground cover, so the hills stop reading as flat painted green ----------
// Grass tufts, wildflower drifts and pebbles around the player, placed by a world-space hash (same every visit, different per seed).
// It follows the footpath system instead of fighting it: nothing grows on worn or paved cells, tufts thin out beside a path,
// and a new path clears itself within a few seconds. Nothing grows on rock, risers, buildings, the river bed or the cliff lip.
// Look only: no sim state, no colliders, no saves. Original procedural geometry, safe for the shareable build.
// Inlined in the game closure. Reads: THREE, scene, PL, hAt, hg, tread, lvA, solid, blocked, CI, CJ, GW, plots, RIV, WORLD_SEED, QO, SZ (optional).
// C1 (27 Nov): close-up detail map in the terrain shader, pebbles on paths (GNQ), ragged plaza and promenade rims. +1 draw call, 1 texture sampler (gqMap), up to 900 pebbles x 20 tris.
// Cost: 3 draw calls, up to 150k triangles at the default radius (GV.R=36 m); half that in low-spec.
const GV={town:[],R:36,cell:.62,cap:8000,fcap:700,pcap:260,px:1e9,pz:1e9,t:0,age:0,n:0,u:{uT:{value:0},uW:{value:1}},on:1};
const gcH=(i,j,k)=>{let h=(Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(k+GV.seed,2246822519))>>>0;h=Math.imul(h^h>>>13,1274126177)>>>0;return((h^h>>>16)>>>0)/4294967296};
// smooth value noise on a coarse lattice, for meadow patches and flower drifts
const gcN=(x,z,s,k)=>{const fx=x/s,fz=z/s,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,su=u*u*(3-2*u),sv=v*v*(3-2*v),a=gcH(i,j,k),b=gcH(i+1,j,k),c=gcH(i,j+1,k),d=gcH(i+1,j+1,k);return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv};
function gcTuftGeo(){ // five tapered blades leaning outward; base dark, tip light; normals up so a tuft is lit like the ground it stands on
 const P=[],C=[],N=[],base=[.34,.44,.255],tip=[.43,.55,.30];
 for(let b=0;b<6;b++){const a=b*1.0472+.3+(b%2)*.4,ca=Math.cos(a),sa=Math.sin(a),w=.017+.006*(b%3),h=.7+.3*((b*7)%5)/4,lean=.1+.07*(b%2),ox=ca*.045,oz=sa*.045,px=-sa*w,pz=ca*w,
   A=[ox-px,0,oz-pz],B=[ox+px,0,oz+pz],M1=[ox+ca*lean*.45-px*.6,h*.55,oz+sa*lean*.45-pz*.6],M2=[ox+ca*lean*.45+px*.6,h*.55,oz+sa*lean*.45+pz*.6],T=[ox+ca*lean,h,oz+sa*lean],mid=base.map((v,i)=>v+(tip[i]-v)*.55);
  for(const[v,c]of[[A,base],[B,base],[M2,mid],[A,base],[M2,mid],[M1,mid],[M1,mid],[M2,mid],[T,tip]]){P.push(...v);C.push(...c);N.push(0,1,0)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
function gcFlowerGeo(){ // a thin stem and a six-petal head tilted to the sky; the head takes the instance colour, the stem stays green (vertex colour)
 const P=[],C=[],N=[],st=[.36,.5,.26],wh=[1,1,1],ye=[1,.86,.45];
 const tri=(a,b,c,ca,cb,cc)=>{P.push(...a,...b,...c);C.push(...ca,...cb,...cc);N.push(0,1,0,0,1,0,0,1,0)};
 tri([-.012,0,0],[.012,0,0],[0,.3,0],st,st,st);tri([0,0,-.012],[0,0,.012],[0,.3,0],st,st,st);
 for(let k=0;k<6;k++){const a=k*1.0472,b=a+1.0472,r=.075;tri([0,.31,0],[Math.cos(a)*r,.3+.012*(k%2),Math.sin(a)*r],[Math.cos(b)*r,.3+.012*((k+1)%2),Math.sin(b)*r],ye,wh,wh)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
function gcMesh(geo,cap,sway){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('( gl_FrontFacing ) ? vLightFront : vLightBack','vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack','vIndirectFront'); // blades are lit like the ground on both faces
  sh.uniforms.uT=GV.u.uT;sh.uniforms.uW=GV.u.uW;sh.vertexShader='uniform float uT;uniform float uW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n float gcP=instanceMatrix[3][0]*.21+instanceMatrix[3][2]*.17;float gcK=transformed.y*transformed.y*'+sway+'*uW;transformed.x+=gcK*(sin(uT*1.3+gcP)+.45*sin(uT*2.9+gcP*2.3));transformed.z+=gcK*.6*cos(uT*1.1+gcP*1.4);\n#endif')};
 const im=new THREE.InstancedMesh(geo,m,cap);im.instanceColor=new THREE.BufferAttribute(new Float32Array(cap*3),3);im.count=0;im.frustumCulled=false;im.matrixAutoUpdate=false;scene.add(im);return im}
function gcInit(){
 GV.seed=(typeof WORLD_SEED==='number'?WORLD_SEED:1)|0;if(typeof QO!=='undefined'&&QO.low){GV.R=24;GV.cap=3000;GV.fcap=250;GV.pcap=100}
 GV.G=gcMesh(gcTuftGeo(),GV.cap,'.13');GV.F=gcMesh(gcFlowerGeo(),GV.fcap,'.3');
 const pg=new THREE.IcosahedronGeometry(1,0);GV.P=new THREE.InstancedMesh(pg,new THREE.MeshLambertMaterial({flatShading:true}),GV.pcap);GV.P.instanceColor=new THREE.BufferAttribute(new Float32Array(GV.pcap*3),3);GV.P.count=0;GV.P.frustumCulled=false;scene.add(GV.P);
 // the river bed as segments, so reeds and grass stop at the bank
 GV.riv=typeof RIV!=='undefined'?RIV:[];
 GV.m=new THREE.Matrix4;GV.q=new THREE.Quaternion;GV.e=new THREE.Euler;GV.p=new THREE.Vector3;GV.s=new THREE.Vector3;GV.c=new THREE.Color;
 GV.FL=[0x8FB8E8,0xF4EFE4,0xFFD98A,0xB9A6E0,0xF4EFE4,0x8FB8E8].map(h=>new THREE.Color(h));
 try{gqInit()}catch(e){console.warn('[ground] close-up',e)}
 return true}
function gcRiver(x,z){const R=GV.riv;let d=1e9;for(let k=0;k<R.length-1;k++){const ax=R[k][0],az=R[k][1],bx=R[k+1][0]-ax,bz=R[k+1][1]-az,t=Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz))),dx=x-ax-bx*t,dz=z-az-bz*t;d=Math.min(d,dx*dx+dz*dz)}return Math.sqrt(d)}
// how much can grow at a point: 0 none, 1 full meadow
function gcGrow(x,z){
 if(z>-2.5||z<-228||x<-168||x>168)return 0;
 const i=CI(x),j=CJ(z),c=j*GW+i;if(solid[c]||lvA[c])return 0;
 const tr=tread[c];if(tr>5)return 0;
 const h=hg[c],sl=Math.abs(hg[Math.min(GW*115-1,c+GW)]-h)+Math.abs(hg[Math.min(GW*115-1,c+1)]-h);if(sl>1.5)return 0;
 if(z>-10&&z<-3.5)return 0;                       // the pale promenade strip along the cliff lip
 let g=1-tr/5;
 // thin out beside worn ground so paths get a soft trampled margin
 for(let k=0;k<4;k++){const n=c+[1,-1,GW,-GW][k];if(n>=0&&n<GW*115&&(lvA[n]||tread[n]>5)){g*=.45;break}}
 if(sl>.8)g*=.5;
 return g}
// how close to the built town a point is: 1 at a doorstep, 0 beyond about 26 m of any building or work yard (Forest: dusty town, meadow beyond)
function gcTown(x,z){let t=0;for(const a of GV.town){const d=Math.hypot(a[0]-x,a[1]-z)-a[2];if(d<26){const v=1-Math.max(0,d)/26;if(v>t)t=v}}return t}
function gcTownList(){const A=[[10,-16,7]];for(const n of['MY','BK','SP','ML'])try{const o=eval(n);if(o&&typeof o.x==='number')A.push([o.x,o.z,5])}catch(e){}
 for(const L of lots){if(!L.active&&!L.done)continue;A.push([L.x,L.z,6]);
  // trodden earth: a soft Path Dust apron painted once into the ground texture round every building, under the path dabs to come
  if(!L.gvDust&&typeof pg!=='undefined'){L.gvDust=1;const cx=PX(L.x),cz=PZ(L.z),r=(6+15)*3,g=pg.createRadialGradient(cx,cz,r*.25,cx,cz,r);g.addColorStop(0,'rgba(207,197,174,.62)');g.addColorStop(.55,'rgba(196,188,160,.34)');g.addColorStop(1,'rgba(190,184,150,0)');pg.fillStyle=g;pg.beginPath();pg.arc(cx,cz,r,0,7);pg.fill();texDirty=1}}
 GV.town=A}
function gcBuild(){gcTownList();
 const cx=PL.x,cz=PL.z,R=GV.R,cl=GV.cell,i0=Math.floor((cx-R)/cl),i1=Math.ceil((cx+R)/cl),j0=Math.floor((cz-R)/cl),j1=Math.ceil((cz+R)/cl);
 const G=GV.G,F=GV.F,P=GV.P,m=GV.m,q=GV.q,e=GV.e,p=GV.p,s=GV.s,col=GV.c;let n=0,nf=0,np=0;
 const sn=typeof SZ!=='undefined'&&SZ.u?SZ.u.snow||0:0,mo=typeof SZ!=='undefined'&&SZ.u?SZ.u.month:4,dry=mo>=8&&mo<=10?.5:mo>=11||mo<=1?.3:0;
 const fl=sn>.15?0:mo>=3&&mo<=8?1:.25;
 const fields=typeof plots!=='undefined'?plots:[];
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
  const r0=gcH(i,j,1);const x=(i+gcH(i,j,2))*cl,z=(j+gcH(i,j,3))*cl,dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d>R)continue;
  const meadow=gcN(x,z,17,5)*.7+gcN(x,z,5.5,6)*.3;                  // 0..1: short turf to long meadow
  const tw=gcTown(x,z),g=gcGrow(x,z)*(1-.8*tw);if(g<=0||r0>g*(.45+meadow*.55))continue;
  if(blocked(x,z))continue;
  let inF=0;for(const f of fields)if(Math.abs(f.x-x)<3.2&&Math.abs(f.z-z)<3.2){inF=1;break}if(inF)continue;
  const rv=gcRiver(x,z);if(rv<3.4)continue;
  const y=hAt(x,z),edge=Math.min(1,(R-d)/7),reed=rv<7?1.6:1;       // tufts shrink to nothing at the rim, so nothing pops
  const r1=gcH(i,j,4),r2=gcH(i,j,7);
  // pebbles: a few on thin turf and near slopes
  if(np<GV.pcap&&meadow<.3&&r2<.06){const ps=.07+.16*gcH(i,j,8);e.set(r1*3,r2*40,r1*5);q.setFromEuler(e);m.compose(p.set(x,y+ps*.25,z),q,s.set(ps*(1+r1),ps*.6,ps*(1+r2*4)));P.setMatrixAt(np,m);col.setHex(0x8C86A0).lerp(GV.FL[1],.25+.3*r1);P.setColorAt(np,col);np++}
  if(n<GV.cap){const hgt=(.16+.3*meadow*meadow+.12*r1)*edge*reed*(1-sn*.5)*(1-.6*tw),wd=(1+.9*r2)*edge;e.set(0,r1*6.283,0);q.setFromEuler(e);m.compose(p.set(x,y-.02,z),q,s.set(wd,hgt,wd));G.setMatrixAt(n,m);
   // colour: per-tuft hue drift, long meadow a little yellower, autumn straw, winter frost
   const k=.9+.2*r2;col.setRGB(k*(1+.14*meadow+dry*.9),k*(1+.04*meadow+dry*.25),k*(1-.15*meadow-dry*.2));if(sn>0)col.lerp(GV.FL[1],sn*.75);G.setColorAt(n,col);n++}
  // wildflower drifts: only where a second, slower noise says so, so they gather in patches
  if(fl&&nf<GV.fcap&&r1<.5*fl){const dr=gcN(x,z,11,9);if(dr>.66&&meadow>.35&&tw<.25){const fs=(.8+.9*r2)*edge;e.set((r1-.25)*.5,r2*6.283,(r2-.5)*.5);q.setFromEuler(e);m.compose(p.set(x+.2*(r2-.5),y,z+.2*(r1-.25)),q,s.set(fs,fs*(1+meadow),fs));F.setMatrixAt(nf,m);F.setColorAt(nf,GV.FL[(gcH(Math.floor(x/9),Math.floor(z/9),11)*6)|0]);nf++}}}
 G.count=n;F.count=nf;P.count=np;for(const M of[G,F,P]){M.instanceMatrix.needsUpdate=true;M.instanceColor.needsUpdate=true}
 GV.px=cx;GV.pz=cz;GV.age=0;GV.n=n;GV.nf=nf;GV.np=np;gqPebbles()}
// call each frame. Rebuilds when the player has moved 6 m, or every 8 s so new paths and buildings clear their ground.
function gcTick(dt){if(!GV.G||!GV.on)return;GV.t+=dt;GV.u.uT.value=GV.t;GV.age+=dt;
 // wind follows the river flow a little: a Torrent day is a blustery day
 const w=typeof omen!=='undefined'&&omen?.6+.9*omen.f:1;GV.u.uW.value+=(w-GV.u.uW.value)*Math.min(1,dt);
 const ins=PL.y<-2;GV.G.visible=GV.F.visible=GV.P.visible=!ins;if(GNQ.P)GNQ.P.visible=!ins;if(ins)return;if(!GNQ.plz)try{gqPlaza()}catch(e){GNQ.plz=1;console.warn('[ground] plaza edge',e)}
 
 if(Math.hypot(PL.x-GV.px,PL.z-GV.pz)>6||GV.age>8)gcBuild()}
// ---------- close-up ground detail (C1): detail map in the terrain shader, pebbles on paths, ragged plaza and promenade edges ----------
// 1. gqTerrain: a world-space detail map (grain, pebbles, grass streaks) mixed into the terrain shader within 60 m of the camera, flat ground only. Look only.
// 2. gqPebbles: instanced stones on trodden and gravel path cells and kicked out beside them; rebuilt with the tufts (every 6 m or 8 s).
// 3. gqPlaza: once, the plaza disc and the promenade's north edge get a ragged, feathered rim painted into the ground texture (dust spills out, grass creeps in), coloured from the ground around them.
const GNQ={on:1,R:20,cap:900,u:{},plz:0,n:0};
function gqTex(){ // 256 px tileable: R fine grain, G pebble domes, B grass streaks, A per-pebble tint
 const S=256,R=new Float32Array(S*S),Gc=new Float32Array(S*S),B=new Float32Array(S*S),A=new Float32Array(S*S),k0=GV.seed*7+3;
 const lat=(i,j,p,k)=>gcH((i%p+p)%p,(j%p+p)%p,k0+k);
 const vn=(x,y,p,k)=>{const fx=x/S*p,fy=y/S*p,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,su=u*u*(3-2*u),sv=v*v*(3-2*v),a=lat(i,j,p,k),b=lat(i+1,j,p,k),c=lat(i,j+1,p,k),d=lat(i+1,j+1,p,k);return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=y*S+x;R[o]=Math.min(1,Math.max(0,.3*vn(x,y,32,1)+.25*vn(x,y,16,2)+.2*vn(x,y,8,3)+.25*gcH(x,y,k0+4)));B[o]=.5}
 // pebble domes: 90 elliptical stones, wrapped at the edges; the tallest dome at a pixel owns its tint
 for(let n=0;n<90;n++){const cx=gcH(n,1,k0+5)*S,cy=gcH(n,2,k0+6)*S,rx=2.5+gcH(n,3,k0+7)*4.5,ry=rx*(.6+gcH(n,4,k0+8)*.4),ca=Math.cos(gcH(n,5,k0+9)*3.14),sa=Math.sin(gcH(n,5,k0+9)*3.14),tint=gcH(n,6,k0+10),m=Math.ceil(rx)+1;
  for(let dy=-m;dy<=m;dy++)for(let dx=-m;dx<=m;dx++){const u=(dx*ca+dy*sa)/rx,v=(-dx*sa+dy*ca)/ry,d=1-(u*u+v*v);if(d<=0)continue;const px=((Math.round(cx)+dx)%S+S)%S,py=((Math.round(cy)+dy)%S+S)%S,o=py*S+px;if(d>Gc[o]){Gc[o]=d;A[o]=tint}}}
 // grass streaks: 1100 short strokes at random angles, brighter toward their tips
 for(let n=0;n<1100;n++){const x0=gcH(n,1,k0+11)*S,y0=gcH(n,2,k0+12)*S,a=gcH(n,3,k0+13)*6.283,L=5+gcH(n,4,k0+14)*9,v=.25+.75*gcH(n,5,k0+15);for(let t=0;t<L;t+=.7){const px=((Math.round(x0+Math.cos(a)*t)%S)+S)%S,py=((Math.round(y0+Math.sin(a)*t)%S)+S)%S,o=py*S+px;B[o]=Math.max(B[o],.5+.5*v*(.4+.6*t/L))}}
 const D=new Uint8Array(S*S*4);for(let o=0;o<S*S;o++){D[o*4]=R[o]*255;D[o*4+1]=Math.min(1,Gc[o]*1.4)*255;D[o*4+2]=B[o]*255;D[o*4+3]=A[o]*255}
 const t=new THREE.DataTexture(D,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
function gqTerrain(){
 const ter=scene.children.find(m=>m.isMesh&&m.material&&m.material.map===terT);if(!ter)return 0;
 GNQ.tex=gqTex();const mt=ter.material,prev=mt.onBeforeCompile;
 mt.onBeforeCompile=sh=>{if(prev)prev(sh);sh.uniforms.gqMap={value:GNQ.tex};
  sh.vertexShader='varying vec3 vGqW;\nvarying vec3 vGqN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGqW=(modelMatrix*vec4(transformed,1.)).xyz;vGqN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader='uniform sampler2D gqMap;\nvarying vec3 vGqW;\nvarying vec3 vGqN;\n'+sh.fragmentShader.replace(' diffuseColor.rgb*=.62',`
  {float gqf=(1.-smoothstep(16.,60.,length(vGqW-cameraPosition)))*smoothstep(.8,.93,vGqN.y);
   if(gqf>.01){vec2 w=vGqW.xz;
    vec4 a=texture2D(gqMap,w*.83),b=texture2D(gqMap,w*.19+vec2(.37,.11)),c=texture2D(gqMap,w*2.6+vec2(.5,.2));
    vec3 gm=diffuseColor.rgb;float gr=clamp((gm.g-gm.r)*9.,0.,1.),grain=a.r*.55+c.r*.45;
    gm*=1.+(grain-.5)*mix(.42,.3,gr)*gqf;                                            // fine grain
    gm*=vec3(1.+(b.r-.5)*.1,1.,1.-(b.r-.5)*.1)*mix(1.,1.,gqf);                         // slow warm and cool drift
    float pk=smoothstep(.45,.55,a.g)*smoothstep(.3,.5,b.b+.3*b.r)*(1.-gr*.88);         // stones: patchy, mostly on dust
    float rim=smoothstep(.45,.55,a.g)-smoothstep(.62,.8,a.g);
    vec3 st=mix(vec3(.46,.44,.5),vec3(.7,.62,.5),a.a)*(.8+.3*grain);
    gm=mix(gm,st,pk*.8*gqf);gm*=1.-.28*rim*(1.-gr)*gqf*step(.2,pk);
    float bl=a.b*.6+c.b*.4;gm*=1.+(bl-.5)*.55*gr*gqf;                                   // grass streaks
    gm=mix(gm,gm*vec3(1.08,1.1,.8),smoothstep(.6,.8,bl)*gr*gqf*.5);
    diffuseColor.rgb=gm;}}
   diffuseColor.rgb*=.62`)};
 mt.needsUpdate=true;return 1}
function gqInit(){
 if(typeof QO!=='undefined'&&QO.low){GNQ.R=14;GNQ.cap=360}
 GNQ.pg=new THREE.IcosahedronGeometry(1,0);
 GNQ.P=new THREE.InstancedMesh(GNQ.pg,new THREE.MeshLambertMaterial({flatShading:true}),GNQ.cap);GNQ.P.instanceColor=new THREE.BufferAttribute(new Float32Array(GNQ.cap*3),3);GNQ.P.count=0;GNQ.P.frustumCulled=false;GNQ.P.matrixAutoUpdate=false;scene.add(GNQ.P);
 GNQ.pal=[0x8C86A0,0x9A8F86,0xB3A58E,0x7D7A86,0xA68F72,0xC2B8A0].map(h=>new THREE.Color(h));
 try{GNQ.t=gqTerrain()}catch(e){console.warn('[ground] terrain detail',e)}}
// pebbles: trodden (1) a few, gravel (2) many, cobble (3) almost none; a margin of kicked-out stones beside any worn cell
function gqPebbles(){
 if(!GNQ.P||!GNQ.on)return;const cx=PL.x,cz=PL.z,R=GNQ.R,i0=CI(cx-R),i1=CI(cx+R),j0=CJ(cz-R),j1=CJ(cz+R),P=GNQ.P,m=GV.m,q=GV.q,e=GV.e,p=GV.p,s=GV.s,col=GV.c;let n=0;
 const NC=GW*115;
 for(let j=j0;j<=j1&&n<GNQ.cap;j++)for(let i=i0;i<=i1&&n<GNQ.cap;i++){
  const c=j*GW+i;if(c<0||c>=NC||solid[c])continue;
  const l=lvA[c];let dens=l===1?2:l===2?4.5:l===3?.6:0;
  if(!l&&tread[c]>1.5){for(let k=0;k<4;k++){const nb=c+[1,-1,GW,-GW][k];if(nb>=0&&nb<NC&&lvA[nb]>=1){dens=1.1;break}}}
  if(!dens)continue;
  const wxm=wx(i),wzm=wz(j),cnt=Math.floor(dens)+(gcH(i,j,21)<dens%1?1:0);
  for(let k=0;k<cnt&&n<GNQ.cap;k++){
   const x=wxm+(gcH(i,j,22+k*5)-.5)*2,z=wzm+(gcH(i,j,23+k*5)-.5)*2,d=Math.hypot(x-cx,z-cz);if(d>R||z>-2.5||blocked(x,z))continue;
   if(gcRiver(x,z)<3.2)continue;
   const r1=gcH(i,j,24+k*5),r2=gcH(i,j,25+k*5),big=gcH(i,j,26+k*5)>.93,ps=(.03+.05*r1+(big?.06:0))*Math.min(1,(R-d)/4),y=hAt(x,z);
   e.set(r1*3,r2*6.28,r2*2);q.setFromEuler(e);m.compose(p.set(x,y+ps*.2,z),q,s.set(ps*(1+r2),ps*.55,ps*(1+r1)));P.setMatrixAt(n,m);
   col.copy(GNQ.pal[(r2*6)|0]).multiplyScalar(.85+.3*r1);P.setColorAt(n,col);n++}}
 P.count=n;P.instanceMatrix.needsUpdate=true;P.instanceColor.needsUpdate=true;GNQ.n=n}
// ragged plaza and promenade rims, painted once; colours are sampled from the ground texture round them so it fits whatever the hills look like
function gqPlaza(){
 if(GNQ.plz||typeof pg==='undefined')return;GNQ.plz=1;
 const sample=(x,y)=>{try{const d=pg.getImageData(Math.round(x*2)-1,Math.round(y*2)-1,3,3).data;let r=0,g=0,b=0;for(let o=0;o<36;o+=4){r+=d[o];g+=d[o+1];b+=d[o+2]}return[r/9|0,g/9|0,b/9|0]}catch(e){return[122,148,86]}};
 const dust=[201,191,168],rgb=(c,k)=>`rgba(${c[0]+k|0},${c[1]+k|0},${c[2]+k|0},`;
 const cx=PX(0),cz=PZ(-66),R0=78,NA=48,ring=[];for(let a=0;a<NA;a++){const t=a/NA*6.2832;ring.push(sample(cx+Math.cos(t)*(R0+30),cz+Math.sin(t)*(R0+30)))}
 pg.save();
 // a wide soft halo of dust first, so the rim is not a single line
 const g=pg.createRadialGradient(cx,cz,R0-14,cx,cz,R0+24);g.addColorStop(0,rgb(dust,0)+'0)');g.addColorStop(.38,rgb(dust,-6)+'.34)');g.addColorStop(1,rgb(dust,-12)+'0)');pg.fillStyle=g;pg.beginPath();pg.arc(cx,cz,R0+24,0,7);pg.fill();
 for(let k=0;k<7000;k++){const t=gcH(k,1,31)*6.2832,u=gcH(k,2,32),r=62+u*44,gc=ring[Math.floor(t/6.2832*NA)%NA],a=gcH(k,3,33),sz=.5+gcH(k,4,34)*1.7,v=(gcH(k,5,35)-.5)*16;
  let c,al;
  if(r>=R0){if(a>Math.pow(1-(r-R0)/28,1.6)*.85)continue;c=rgb(dust,v);al=.55+.35*gcH(k,6,36)}        // dust spilling out onto the grass
  else{if(a>Math.pow((r-62)/16,1.3)*.9)continue;c=rgb(gc,v);al=.5+.4*gcH(k,6,36)}                      // grass creeping in
  pg.fillStyle=c+al+')';pg.fillRect(cx+Math.cos(t)*r-sz/2,cz+Math.sin(t)*r-sz/2,sz*(1+gcH(k,7,37)),sz)}
 // the promenade's north edge (z=-9) the same way, along its whole length
 const y0=PZ(-9),row=[];for(let a=0;a<17;a++)row.push(sample(a*60+30,y0-26));
 for(let k=0;k<6000;k++){const x=gcH(k,1,41)*1020,u=gcH(k,2,42),yy=y0-16+u*34,gc=row[Math.floor(x/60)%17],a=gcH(k,3,43),sz=.5+gcH(k,4,44)*1.6,v=(gcH(k,5,45)-.5)*14;let c,al;
  if(yy<y0){if(a>Math.pow(1-(y0-yy)/16,1.6)*.85)continue;c=rgb([189,179,156],v);al=.5+.35*gcH(k,6,46)}
  else{if(a>Math.pow((y0+18-yy)/18,1.3)*.9)continue;c=rgb(gc,v);al=.45+.35*gcH(k,6,46)}
  pg.fillStyle=c+al+')';pg.fillRect(x,yy,sz*(1+gcH(k,7,47)),sz)}
 pg.restore();texDirty=1}
window.__ground={GV,GNQ,rebuild:()=>gcBuild(),grow:gcGrow,H:gcH,N:gcN};
