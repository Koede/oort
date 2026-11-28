// ---------- polish.js: rework of the rough-looking spots (oort-game/QA-UGLY.md) ----------
// Runtime restyle of what base.html builds. It changes looks only: no sim state, no colliders, no saves.
// Inlined in the game closure next to pack.js; ugInit() runs after pkInit(), ugTick(dt) each frame.
// Every section is independent and wrapped, so one failing section never takes the others down.
// Procedural and original: safe for the shareable build. The quarry section only acts when the private pack is loaded.
const UG={t:0,on:{},u:{uT:{value:0}},wheat:null,heaps:[],qr:0};
const ugH=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const ugN=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=ugH(i,j),b=ugH(i+1,j),c=ugH(i,j+1),d=ugH(i+1,j+1),su=u*u*(3-2*u),sv=v*v*(3-2*v);return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv};
const ugF=(x,y)=>ugN(x,y)*.5+ugN(x*2.03+5.1,y*2.03+1.7)*.25+ugN(x*4.1+9.3,y*4.1+3.3)*.125;
// tiny geometry builder: non-indexed triangles with per-vertex colour (flat shaded faces)
function ugGeo(){const P=[],C=[];return{P,C,tri(a,b,c,col){P.push(...a,...b,...c);for(let k=0;k<3;k++)C.push(col.r,col.g,col.b)},
 quad(a,b,c,d,col,col2){this.tri(a,b,c,col);this.tri(a,c,d,col2||col)},
 build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}}}

// ---- 1. distant mesas: the 7-sided grey prisms on the horizon become eroded, banded mesas crowned by far diviner towers ----
function ugMesas(){
 const old=scene.children.filter(m=>m.isMesh&&m.geometry.type==='CylinderGeometry'&&m.geometry.parameters.radialSegments===7&&m.material.color&&m.material.color.getHex()===0x5d5a7c);
 if(!old.length)return 0;
 const mat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
 // keep the far cities hazy but let their form read: fog at 70 percent strength on these only
 mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>','#ifdef USE_FOG\n float fogFactor=1.0-exp(-fogDensity*fogDensity*fogDepth*fogDepth);\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor*.7);\n#endif')};
 const SL=new THREE.Color(0x6c6680),RU=new THREE.Color(0xA4552E),TC=new THREE.Color(0xB5653E),TOP=new THREE.Color(0x56673f),LW=new THREE.Color(0xd9d0bc),VG=new THREE.Color(0x3f8a7c),c=new THREE.Color(),c2=new THREE.Color();
 old.forEach((m,mi)=>{
  const p=m.geometry.parameters,r=p.radiusBottom,H=p.height,yb=-H/2,seed=mi*13.7+1,NA=30,NJ=16,gb=ugGeo();
  // radius at (angle, height): noisy outline, three stepped tiers, an undercut skirt at the sea line
  const tierT=t=>{const s=t*3,f=Math.floor(s),fr=s-f;return(f+Math.min(1,fr/.18))/3},
   rad=(a,t)=>{const ca=Math.cos(a),sa=Math.sin(a),n=ugF(ca*1.7+seed,sa*1.7+t*2.2)*1.1+ugN(ca*5+seed,sa*5+t*6)*.25;return r*(.62+.5*n)*(1-.3*tierT(t))*(t<.08?.9+t*1.25:1)};
  const V=[];for(let j=0;j<=NJ;j++){const t=j/NJ,row=[];for(let i=0;i<NA;i++){const a=i/NA*2*PI,rr=rad(a,t);row.push([Math.cos(a)*rr,yb+t*H+(j===NJ?ugN(i*.7,seed)*3:0),Math.sin(a)*rr])}V.push(row)}
  for(let j=0;j<NJ;j++)for(let i=0;i<NA;i++){const a=V[j][i],b=V[j][(i+1)%NA],cc=V[j+1][(i+1)%NA],d=V[j+1][i],y=(a[1]+d[1])/2,
    band=Math.sin(y*.09+ugN(i*.4,j*.3+seed)*2.5)*.5+.5,warm=ugN(i*.25+seed,y*.02)>.55;
   c.copy(SL).lerp(warm?RU:TC,band*(warm?.55:.3)).multiplyScalar(.55+.45*(j/NJ));c2.copy(c).multiplyScalar(.92);gb.quad(a,b,cc,d,c,c2)}
  // the mesa top: a shallow dome of scrub, then a few towers (the far diviner cities the halos already light)
  const ty=yb+H,top=V[NJ];let cx=0,cz=0;top.forEach(v=>{cx+=v[0];cz+=v[2]});cx/=NA;cz/=NA;
  for(let i=0;i<NA;i++){const a=top[i],b=top[(i+1)%NA];c.copy(TOP).multiplyScalar(.85+ugH(i,seed)*.3);gb.tri([cx,ty+4,cz],b,a,c)}
  const nt=2+(ugH(seed,7)*3|0);for(let k=0;k<nt;k++){const ang=ugH(k,seed)*2*PI,d=r*.25*ugH(seed,k),tx=cx+Math.cos(ang)*d,tz=cz+Math.sin(ang)*d,tr=2.5+ugH(k+3,seed)*3,th=10+ugH(k+5,seed)*18,S=8;
   for(let i=0;i<S;i++){const a0=i/S*2*PI,a1=(i+1)/S*2*PI,p0=[tx+Math.cos(a0)*tr,ty,tz+Math.sin(a0)*tr],p1=[tx+Math.cos(a1)*tr,ty,tz+Math.sin(a1)*tr],q0=[p0[0],ty+th,p0[2]],q1=[p1[0],ty+th,p1[2]];
    c.copy(LW).multiplyScalar(.8+.2*Math.cos(a0));gb.quad(p0,p1,q1,q0,c);c2.copy(VG).multiplyScalar(.85+.15*Math.cos(a0));gb.tri(q0,q1,[tx,ty+th+tr*2.6,tz],c2)}}
  const mm=new THREE.Mesh(gb.build(),mat);mm.position.copy(m.position);mm.rotation.y=seed;scene.add(mm);m.visible=false});
 return old.length}

// ---- 2. terrain: the painted 2 m rock cells (staircase grey patches) become a smooth slope-driven rock layer with strata ----
function ugTerrain(){
 const ter=scene.children.find(m=>m.isMesh&&m.material&&m.material.map===terT);if(!ter)return 0;
 const mt=ter.material,prev=mt.onBeforeCompile;
 mt.onBeforeCompile=sh=>{prev(sh);
  sh.vertexShader='varying vec3 vUgW;\nvarying vec3 vUgN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vUgW=(modelMatrix*vec4(transformed,1.)).xyz;vUgN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader='varying vec3 vUgW;\nvarying vec3 vUgN;\n'+sh.fragmentShader.replace(' diffuseColor.rgb*=.62',`
  {vec3 mc=diffuseColor.rgb;
   float rk=smoothstep(.012,.06,mc.b-mc.g)*step(.3,mc.r);
   mc=mix(mc,vec3(.37,.45,.27)*(.92+.16*texture2D(dMap,vUgW.xz*.05).r),rk);
   float nz=texture2D(dMap,vUgW.xz*.031).r,nz2=texture2D(dMap,vUgW.xz*.007).r;
   float sl=1.-clamp(vUgN.y,0.,1.);
   float rock=smoothstep(.34,.56,sl+(nz-.5)*.22+(nz2-.5)*.15+(texture2D(dMap,vUgW.xz*.17+vec2(0.,vUgW.y*.2)).r-.5)*.42);   // fine noise breaks up the triangle-shaped edges of the coarse ground mesh
   // beds of uneven thickness that dip and pinch across the hill, each bed its own stone, with dark seams and vertical joints
   float yw=vUgW.y+(nz2-.5)*7.+texture2D(dMap,vUgW.xz*.013+.37).r*3.+(texture2D(dMap,vUgW.xz*.06).r-.5)*.5;
   float bt=yw*.4,bi=floor(bt),bf=fract(bt),bh=fract(sin(bi*12.9898)*43758.5453),bh2=fract(sin(bi*78.233)*12345.678);
   vec3 rc=bh<.5?vec3(.52,.5,.52):bh<.75?vec3(.58,.53,.47):bh<.9?vec3(.56,.48,.42):vec3(.62,.6,.55);
   rc*=.92+.16*bh2;
   float seam=smoothstep(.0,.05,bf)*smoothstep(1.,.93,bf);rc*=.8+.2*seam;
   rc*=.8+.4*texture2D(dMap,vec2((vUgW.x+vUgW.z)*.9,vUgW.y*.12)*.35).r;                  // vertical joints and streaks
   rc*=.82+.36*texture2D(dMap,vec2(vUgW.x+vUgW.z,vUgW.y*2.6)*.21).r;
   float lip=smoothstep(.18,.3,sl)*(1.-rock);
   mc=mix(mc,mc*vec3(.86,.84,.8),lip);
   diffuseColor.rgb=mix(mc,rc,rock);}
  diffuseColor.rgb*=.62`)};
 mt.needsUpdate=true;return 1}

// ---- 3. wheat: the eight green and gold slabs per field become rows of swaying wheat tufts that ripen and are reaped ----
function ugWheat(){
 if(!plots||!plots.length)return 0;
 if(UG.wheat){scene.remove(UG.wheat.im);UG.wheat.im.geometry.dispose();UG.wheat.im.dispose();UG.wheat=null}UG.wheatN=plots.length;   // rebuilt when the grain module sows new fields
 // one tuft: seven blades and heads on crossed planes, normals up so both faces light evenly
 const P=[],C=[],N=[],add=(x,z,a,h,w)=>{const dx=Math.cos(a)*w,dz=Math.sin(a)*w,lean=(ugH(x*9,z*7)-.5)*.18,tx=x+lean,tz=z+lean*.6,hw=w*1.9;
  const v=[[x-dx,0,z-dz],[x+dx,0,z+dz],[tx+dx*.5,h*.78,tz+dz*.5],[tx-dx*.5,h*.78,tz-dz*.5]],k=[[tx-hw*Math.cos(a)*.5,h*.72,tz-hw*Math.sin(a)*.5],[tx+hw*Math.cos(a)*.5,h*.72,tz+hw*Math.sin(a)*.5],[tx,h,tz]];
  for(const i of[0,1,2,0,2,3,0,2,1,0,3,2]){P.push(...v[i]);const t=v[i][1]/h;C.push(.62+.42*t,.6+.42*t,.58+.4*t);N.push(0,1,0)}
  for(const q of[k[0],k[1],k[2],k[0],k[2],k[1]]){P.push(...q);C.push(1.12,1.08,1);N.push(0,1,0)}};
 for(let b=0;b<11;b++){const a=ugH(b,3)*PI,x=(ugH(b,1)-.5)*.34,z=(ugH(b,2)-.5)*.3;add(x,z,a,.85+ugH(b,4)*.3,.035)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 const mat=new THREE.MeshLambertMaterial({vertexColors:true});
 mat.onBeforeCompile=sh=>{sh.uniforms.uT=UG.u.uT;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec3 ip=instanceMatrix[3].xyz;float h=max(0.,position.y);float w=sin(uT*1.6+ip.x*.33+ip.z*.21)*.6+sin(uT*2.7+ip.x*.9)*.25+sin(uT*.7+ip.z*.15)*.4;
   transformed.x+=w*.13*h*h;transformed.z+=w*.05*h*h;}`)};
 const ROWS=9,PER=34,n=plots.length*ROWS*PER,im=new THREE.InstancedMesh(g,mat,n);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 im.setColorAt(0,new THREE.Color());const W={im,n,per:ROWS*PER,last:plots.map(()=>-1),jit:new Float32Array(n*4)};
 let k=0;for(const p of plots){for(const r of p.g.children)r.visible=false;
  for(let rw=0;rw<ROWS;rw++)for(let i=0;i<PER;i++,k++){W.jit[k*4]=p.x-5+(i+.5)*10/PER+(ugH(k,1)-.5)*.3;W.jit[k*4+1]=p.z-4.4+rw*1.1+(ugH(k,2)-.5)*.22;W.jit[k*4+2]=ugH(k,3)*6.28;W.jit[k*4+3]=.85+ugH(k,4)*.3}}
 im.frustumCulled=false;scene.add(im);UG.wheat=W;ugWheatSet(true);return n}
const _ugM=new THREE.Matrix4(),_ugQ=new THREE.Quaternion(),_ugS=new THREE.Vector3(),_ugP=new THREE.Vector3(),_ugE=new THREE.Euler(),_ugC=new THREE.Color(),_ugC2=new THREE.Color();
function ugWheatSet(all){const W=UG.wheat;if(!W)return;let dirty=0;
 plots.forEach((p,pi)=>{const gq=Math.round(p.grow*40)/40;if(!all&&gq===W.last[pi])return;W.last[pi]=gq;dirty=1;
  const base=pi*W.per,stub=gq<.04;
  for(let q=0;q<W.per;q++){const k=base+q,j=W.jit,s=j[k*4+3],h=stub?.12:(.22+.98*gq)*s;
   _ugP.set(j[k*4],.16+(p.g.position.y||0)-.1,j[k*4+1]);_ugQ.setFromEuler(_ugE.set(0,j[k*4+2],0));_ugS.set(s*(stub?.8:1),h,s);_ugM.compose(_ugP,_ugQ,_ugS);W.im.setMatrixAt(k,_ugM);
   const v=ugH(k,9)*.14-.07;_ugC.setRGB(.38+v,.58+v,.24).lerp(_ugC2.setRGB(.93+v,.76+v,.38+v*.5),Math.min(1,gq*gq*1.15));if(stub)_ugC.setRGB(.72+v,.62+v,.4);W.im.setColorAt(k,_ugC)}});
 if(dirty){W.im.instanceMatrix.needsUpdate=true;W.im.instanceColor.needsUpdate=true}}

// ---- 4. material heaps: single scaled boxes at the mason's yard and sawpit become stacked ashlar, rubble, log piles and beam cribs ----
function ugHeaps(){
 const spots=[[MY.x-4.5,MY.z+2.4,'rough',2.6,2.4],[MY.x+4.5,MY.z+2.4,'ashlar',2.8,2.4],[SP.x-4.2,SP.z+2.2,'logs',2.6,2],[SP.x+4.2,SP.z+2.2,'beams',2.8,2]];
 let n=0;for(const[hx,hz,kind,w,d]of spots){const m=scene.children.find(o=>o.isMesh&&o.geometry===GB&&Math.abs(o.position.x-hx)<1e-3&&Math.abs(o.position.z-hz)<1e-3);if(!m)continue;
  const y0=m.position.y-m.scale.y/2,L=[];let geo,cols;
  if(kind==='ashlar'){geo=new THREE.BoxGeometry(.5,.25,.25);cols=[0xe9e1d0,0xe2d9c6,0xdcd2bd,0xefe8da];
   // four pallet stacks, bonded courses, each course slightly stepped in near the top
   for(let c=0;c<9;c++)for(const[px,pz]of[[-.68,-.58],[.68,-.58],[-.68,.58],[.68,.58]]){const inset=c>6?.12:0,rot=c&1;for(let a=0;a<2;a++)for(let b=0;b<4;b++){const lx=rot?(b-1.5)*.26:(a-.5)*.52,lz=rot?(a-.5)*.52:(b-1.5)*.26;
     if(Math.abs(lx)>.55-inset||Math.abs(lz)>.55-inset)continue;L.push([px+lx,.04+c*.255+.125,pz+lz,rot?PI/2:0,0,1,1,1])}}
   L.sort((a,b)=>a[1]-b[1])}
  else if(kind==='rough'){geo=new THREE.DodecahedronGeometry(.3,0);cols=[0x8c86a0,0x807a95,0x9690aa,0x8a8292];
   for(let i=0;i<150;i++){const t=i/150,rr=Math.sqrt(ugH(i,1))*(1-t*.75),a=ugH(i,2)*2*PI;L.push([Math.cos(a)*rr*w*.48,.2+t*1.9*(1-rr*.5),Math.sin(a)*rr*d*.48,ugH(i,3)*6,ugH(i,4)*6,.9+ugH(i,5)*.8,.7+ugH(i,6)*.6,.9+ugH(i,7)*.7])}
   L.sort((a,b)=>a[1]-b[1])}
  else if(kind==='logs'){geo=new THREE.CylinderGeometry(1,1,1,9);geo.rotateZ(PI/2);cols=[0x6b4a2e,0x7a5634,0x5e4128];
   for(let row=0;row<6;row++){const cnt=7-row;for(let i=0;i<cnt;i++){const r=.17+ugH(row,i)*.05;L.push([(i-(cnt-1)/2)*.4,.2+row*.34,(ugH(i,row+9)-.5)*.2,0,(ugH(i,row)-.5)*.08,2.3+ugH(row+4,i)*.4,r,r])}}}
  else{geo=new THREE.BoxGeometry(1,1,1);cols=[0x8a6a47,0x96754f,0x7d5f3f];
   for(let c=0;c<10;c++){const rot=c&1;for(let i=0;i<6;i++){const o=(i-2.5)*.4;L.push([rot?o:0,.11+c*.22,rot?0:o,0,0,rot?.2:2.6,.2,rot?2.6:.2])}}}
  const im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:0xffffff}),L.length);
  L.forEach((q,i)=>{_ugP.set(hx+q[0],y0+q[1],hz+q[2]);_ugQ.setFromEuler(_ugE.set(q[4]||0,q[3],0));_ugS.set(q[5],q[6],q[7]);if(kind==='logs')_ugS.set(q[5],q[6],q[7]);_ugM.compose(_ugP,_ugQ,_ugS);im.setMatrixAt(i,_ugM);
   _ugC.setHex(cols[(i*7+(i>>2))%cols.length]).multiplyScalar(.93+ugH(i,11)*.12);im.setColorAt(i,_ugC)});
  im.instanceColor.needsUpdate=true;m.visible=false;scene.add(im);UG.heaps.push({m,im,N:L.length,last:-1});n++}
 // log ends: pale rings on the cut faces read the pile as timber at a glance
 return n}
function ugHeapTick(){for(const h of UG.heaps){const f=clamp(h.m.scale.y/2.4,0,1),c=Math.round(f*h.N);if(c!==h.last){h.last=c;h.im.count=c}}}

// ---- 5. the Quiet House: flat bright-white walls and a staircase gable become warm limewash with true gables and timber trim ----
function ugQuiet(){
 if(typeof QH==='undefined'||!QH||!QH.built)return 0;
 const X0=QH.X0,X1=QH.X1,Z0=QH.Z0,Z1=QH.Z1,WALLC=new THREE.Color(LIME[2]),WH=2.9;let n=0;
 for(let i=0;i<H.count;i++){H.getMatrixAt(i,_ugM);_ugM.decompose(_ugP,_ugQ,_ugS);if(_ugP.x<X0-.3||_ugP.x>X1+.3||_ugP.z<Z0-.3||_ugP.z>Z1+.3||_ugP.y<-1)continue;
  H.getColorAt(i,_ugC);if(Math.abs(_ugC.r-WALLC.r)>.04||Math.abs(_ugC.g-WALLC.g)>.04||Math.abs(_ugC.b-WALLC.b)>.04)continue;
  if(_ugP.y>WH&&_ugS.y<=.31){_ugS.set(0,0,0);_ugM.compose(_ugP,_ugQ,_ugS);H.setMatrixAt(i,_ugM);n++;continue}
  _ugC.setHex(0xcdbd9c).multiplyScalar(.95+ugH(i,1)*.08);H.setColorAt(i,_ugC);n++}
 H.instanceMatrix.needsUpdate=true;if(H.instanceColor)H.instanceColor.needsUpdate=true;
 // two gable ends: limewash triangle, timber tie beam, king post and a pair of struts, barge boards along the rake
 const A=.62,RY=2.75+3.75*Math.tan(A)-.16,hw=Math.min(3.3,(RY-WH)/Math.tan(A)),cx=QH.x;
 const sh=new THREE.Shape();sh.moveTo(-hw,0);sh.lineTo(hw,0);sh.lineTo(0,RY-WH);sh.lineTo(-hw,0);
 const gg=new THREE.ExtrudeGeometry(sh,{depth:.4,bevelEnabled:false}),gm=lam(0xcdbd9c),tm=lam(0x5a4430);
 for(const z of[Z0,Z1-.4]){const m=new THREE.Mesh(gg,gm);m.position.set(cx,WH,z);scene.add(m);const o=z<QH.z?-.03:.43;
  part(GB,0x5a4430,scene,cx,WH+.08,z+o,hw*2,.16,.08);part(GB,0x5a4430,scene,cx,WH+(RY-WH)/2,z+o,.14,RY-WH-.1,.08);
  for(const s of[-1,1]){const st=part(GB,0x5a4430,scene,cx+s*hw*.3,WH+(RY-WH)*.32,z+o,.11,(RY-WH)*.62,.07);st.rotation.z=s*.75;
   const bb=part(GB,0x4a3a2e,scene,cx+s*hw/2,WH+(RY-WH)/2+.12,z+o,Math.hypot(hw,RY-WH)+.3,.2,.09);bb.rotation.z=-s*Math.atan2(RY-WH,hw)}
  // a small round vent under the apex, the one bit of brass on a plain house
  const v=part(GC,BRASS,scene,cx,WH+(RY-WH)*.62,z+o,.16,.05,.16);v.rotation.x=PI/2}
 ugQuietSkin(X0,X1,Z0,Z1,WH);
 return n}
// limewash skin: a painted plaster texture (mottled wash, stone showing through, grime at the foot) on thin panels over the outer walls
function ugPlaster(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
 g.fillStyle='#d6c9ad';g.fillRect(0,0,512,256);
 for(let i=0;i<2600;i++){const v=ugH(i,1),x=ugH(i,2)*512,y=ugH(i,3)*256,r=2+ugH(i,4)*14;g.fillStyle=`rgba(${v<.5?'120,104,80':'245,238,222'},${.03+ugH(i,5)*.05})`;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 // where the wash has flaked: rounded rubble stones with dark joints
 for(let p=0;p<7;p++){const cx=ugH(p,7)*512,cy=40+ugH(p,8)*170,R=18+ugH(p,9)*30;for(let k=0;k<9;k++){const x=cx+(ugH(p*9+k,1)-.5)*R*1.6,y=cy+(ugH(p*9+k,2)-.5)*R,w=10+ugH(k,p)*14,h=7+ugH(p,k)*8;
   g.fillStyle='rgba(70,60,48,.55)';g.beginPath();g.ellipse(x,y,w/2+2,h/2+2,0,0,7);g.fill();g.fillStyle=`rgb(${150+ugH(k,p+3)*30|0},${138+ugH(k,p+4)*26|0},${118+ugH(k,p+5)*20|0})`;g.beginPath();g.ellipse(x,y,w/2,h/2,0,0,7);g.fill()}}
 for(let i=0;i<60;i++){const x=ugH(i,11)*512,w=2+ugH(i,12)*6,h=20+ugH(i,13)*90;const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(90,80,62,.10)');gr.addColorStop(1,'rgba(90,80,62,0)');g.fillStyle=gr;g.fillRect(x,0,w,h)}
 const gr=g.createLinearGradient(0,160,0,256);gr.addColorStop(0,'rgba(80,70,52,0)');gr.addColorStop(1,'rgba(80,70,52,.45)');g.fillStyle=gr;g.fillRect(0,160,512,96);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
function ugQuietSkin(X0,X1,Z0,Z1,WH){const tex=ugPlaster(),mat=new THREE.MeshLambertMaterial({map:tex,color:0xe2d8c4}),o=.012,dz0=QH.DZ-.7,dz1=QH.DZ+.7;
 const panel=(x,z,ry,w,y0,y1,u0)=>{const g=new THREE.PlaneGeometry(w,y1-y0),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(u0+uv.getX(i)*w)/4,(y0+uv.getY(i)*(y1-y0))/2.9);
  const m=new THREE.Mesh(g,mat);m.position.set(x,(y0+y1)/2,z);m.rotation.y=ry;scene.add(m)};
 panel((X0+X1)/2,Z0-o,PI,X1-X0,0.45,WH,0);panel((X0+X1)/2,Z1+o,0,X1-X0,0.45,WH,1.3);panel(X0-o,(Z0+Z1)/2,-PI/2,Z1-Z0,0.45,WH,2.1);
 panel(X1+o,(Z0+dz0-.16)/2,PI/2,dz0-.16-Z0,0.45,WH,.4);panel(X1+o,(dz1+.16+Z1)/2,PI/2,Z1-dz1-.16,0.45,WH,2.9);panel(X1+o,QH.DZ,PI/2,dz1-dz0+.32,2.42,WH,1.7)}

// ---- 6. quarry boulders (private pack): the 8x1 palette texture is dark violet without sRGB decode; warm them to quarry stone ----
// the boulders' 8x1 palette ramp runs from near black to cream; keep the ramp, lift the dark end to weathered limestone and slate
let _ugRamp=null;function ugRockRamp(){if(_ugRamp)return _ugRamp;const R=[[86,80,92],[102,96,106],[118,111,116],[134,126,128],[152,143,140],[171,161,152],[192,181,165],[214,203,182]],d=new Uint8Array(32);
 R.forEach((c,i)=>{d[i*4]=c[0];d[i*4+1]=c[1];d[i*4+2]=c[2];d[i*4+3]=255});_ugRamp=new THREE.DataTexture(d,8,1,THREE.RGBAFormat);_ugRamp.magFilter=_ugRamp.minFilter=THREE.NearestFilter;_ugRamp.needsUpdate=true;return _ugRamp}
function ugQuarry(){if(typeof QR==='undefined'||!QR||!QR.b)return 0;let n=0;
 for(const st of QR.b)for(const o of st)o.traverse(m=>{if(!m.isMesh||m.userData.ug)return;m.userData.ug=1;const M=m.material.clone();if(M.map){M.map=ugRockRamp();M.color.setRGB(1,1,1)}else M.color.multiplyScalar(1.6);M.flatShading=true;M.needsUpdate=true;m.material=M;n++});
 return n}

// ---- 0. highlights: sun 1.15 plus sky 0.84 drives pale limewash past 1.0, so whites clip to flat cyan-white shapes.
// A soft shoulder above 0.74 (hue kept, scaled on the brightest channel) leaves everything darker untouched.
function ugTone(){const S=THREE.ShaderChunk,a='vec3 CustomToneMapping( vec3 color ) { return color; }';if(!S.tonemapping_pars_fragment.includes(a))return 0;
 S.tonemapping_pars_fragment=S.tonemapping_pars_fragment.replace(a,'vec3 CustomToneMapping( vec3 color ){color*=toneMappingExposure;float m=max(max(color.r,color.g),color.b);const float k=.74;if(m<=k)return color;float n=k+(1.-k)*(1.-exp(-(m-k)/(1.-k)));return mix(color*(n/m),vec3(n),clamp((m-1.)*.3,0.,.3));}');
 R.toneMapping=THREE.CustomToneMapping;R.toneMappingExposure=1;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});return 1}
// ---- 7. the sea cliff: a wall of 5 m flat-colour cubes becomes one sculpted face, with overhangs, fissures, strata and a wet sea line ----
// Palettes: 'strata' (slate with rust and terracotta bands, default), 'lime' (pale limestone), 'basalt' (dark columns). Forest picks.
const UG_CLIFF={pal:'strata'};
function ugCliffCol(y,n,x,c){const P=UG_CLIFF.pal,yw=y+(ugN(x*.02,1.7)-.5)*5+(ugN(x*.09,y*.1)-.5)*1.2,band=Math.pow(Math.sin(yw*(.42+.18*ugN(x*.01,3))+n*2.2)*.5+.5,1.6),warm=ugN(x*.03,yw*.2+7)>.55;
 if(P==='lime'){c.setRGB(.86,.82,.72).multiplyScalar(.82+.22*n)}
 else if(P==='basalt'){c.setRGB(.2,.2,.24).multiplyScalar(.8+.5*n+.25*(ugH(Math.floor(x/1.2),3)))}
 else{c.setRGB(.49,.47,.53).lerp(_ugC2.setRGB(warm?.62:.66,warm?.36:.42,warm?.22:.28),band*(warm?.55:.28)).multiplyScalar(.74+.36*n)}
 const sea=-12;if(y<sea+1.6){const w=Math.min(1,(sea+1.6-y)/1.6);c.lerp(_ugC2.setRGB(.16,.2,.2),w*.75)}
 if(y>-1.2)c.multiplyScalar(1.06);return c}
// the lavender SLATE pieces that sit on the cliff (balcony struts, the drowned Murmur arcade) read as glowing lilac
// planks against the new face: recolour them to the face's wet slate and stained limestone
function ugCliffTrim(caves){
 const strut=new THREE.Color(0x5e5660),wet=new THREE.Color(0x45424d),lint=new THREE.Color(0x8f877a);let k=0;
 if(H.instanceColor){for(let i=0;i<H.count;i++){H.getMatrixAt(i,_ugM);_ugM.decompose(_ugP,_ugQ,_ugS);
  if(Math.abs(_ugS.y-6.4)<.02&&Math.abs(_ugS.x-.9)<.02&&Math.abs(_ugP.z-1.7)<.05&&_ugP.y<0){H.setColorAt(i,strut);k++}}H.instanceColor.needsUpdate=true}
 if(typeof B!=='undefined'&&B.instanceColor){for(let i=0;i<B.count;i++){B.getMatrixAt(i,_ugM);_ugM.decompose(_ugP,_ugQ,_ugS);
  if(!caves.some(c=>_ugP.x>c.x0-.1&&_ugP.x<c.x1+.1&&_ugP.y>c.y-.5&&_ugP.y<c.y+11))continue;
  if(Math.abs(_ugP.z+2)<.05&&Math.abs(_ugS.z-1.6)<.02){B.setColorAt(i,wet);k++}else if(Math.abs(_ugP.z+1.12)<.05&&Math.abs(_ugS.z-.3)<.02){B.setColorAt(i,lint);k++}}B.instanceColor.needsUpdate=true}
 UG.on.cliffTrim=k}
function ugCliff(){
 const UG_CAVES=typeof CAVES!=='undefined'?CAVES:[];
 let n=0;for(let i=0;i<H.count;i++){H.getMatrixAt(i,_ugM);_ugM.decompose(_ugP,_ugQ,_ugS);if(_ugP.y>.5||_ugP.z>-.3||_ugP.z<-3.3||Math.abs(_ugP.x)>171)continue;
  const cube=Math.abs(_ugS.x-5.02)<.01&&Math.abs(_ugS.y-5.02)<.01,chunk=Math.abs(_ugP.z+.4)<.02&&_ugP.y<-5&&Math.abs(_ugS.z-2)<.02;
  if(!cube&&!chunk)continue;_ugS.set(0,0,0);_ugM.compose(_ugP,_ugQ,_ugS);H.setMatrixAt(i,_ugM);n++}
 if(!n)return 0;H.instanceMatrix.needsUpdate=true;ugCliffTrim(UG_CAVES);
 // the face: x every 0.9 m, y every 0.8 m from the lip (0) to below the sea; z pushes out (+) into overhangs and back (-) into fissures
 const X0=-170,X1=170,DX=.9,Y0=.15,Y1=-24,DY=.8,NX=Math.round((X1-X0)/DX),NY=Math.round((Y0-Y1)/DY),c=new THREE.Color(),gb=ugGeo();
 const zAt=(x,y)=>{const t=Math.min(1,Math.max(0,-y/6)),n=ugF(x*.045,y*.09),f=ugN(x*.35,1.3),fis=f>.82?-(f-.82)*9:0,led=(1-((-y/3.3)%1))*.35;
  const but=(ugN(x*.07,2.1)-.45)*3.2+(ugN(x*.19,y*.05+4)-.5)*1.4;
  const z=-.55-.25*ugN(x*.2,y*.3)+t*((n-.42)*3.4+led+fis*(.4+.6*t)+but);const zz=z>-1?z:-1-.6*(1-Math.exp(z+1));
  // the old cave mouths (the Murmur's arcade, front at z -1.2): recess a framed opening so the arcade reads as a carved entrance
  for(const c of UG_CAVES)if(x>c.x0-1.4&&x<c.x1+1.4&&y<c.y+11.2&&y>c.y-2)return -3.1;
  return zz};   // eases to -1.6 at most: caves and stair shafts sit behind
 const V=[];for(let j=0;j<=NY;j++){const y=Y0-j*DY,row=[];for(let i=0;i<=NX;i++){const x=X0+i*DX+(j&1?DX*.5:0)*(i<NX?1:0);row.push([x,y+(ugH(i,j)-.5)*.25*(j>0&&j<NY),zAt(x,y)])}V.push(row)}
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=V[j][i],b=V[j][i+1],cc=V[j+1][i+1],d=V[j+1][i],y=(a[1]+d[1])/2,nn=ugF(a[0]*.08,y*.2);
  // winding faces +z (toward the sea)
  ugCliffCol(y,nn,a[0],c);gb.tri(a,d,cc,c);ugCliffCol(y,nn*.94+.03,a[0],c);gb.tri(a,cc,b,c)}
 const m=new THREE.Mesh(gb.build(),new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));m.name='ugCliff';scene.add(m);UG.cliff=m;return n}
function ugInit(){window.__ug={UG,get QR(){return typeof QR!=='undefined'?QR:null},H,inst:(k,at)=>inst0(0,k,at),get lots(){return lots}};
 for(const[k,f]of[['tone',ugTone],['mesas',ugMesas],['terrain',ugTerrain],['wheat',ugWheat],['heaps',ugHeaps],['cliff',ugCliff],['mist',ugMist]]){try{UG.on[k]=f()}catch(e){console.warn('[polish] '+k,e)}}}
// 8. the Temple's cella: walls facing away from the sun got only the cool sky fill, so the hall read cold blue-grey.
// Once the roof is on, one warm lamp-light glows inside (one PointLight per temple; the lamps and candle stands already sit there)
function ugTempleLight(){if(typeof lots==='undefined')return;
 for(const L of lots){if(L.kind!=='temple'||L._ugL||L.placed<L.ps.length)continue;
  const l=new THREE.PointLight(0xffc48a,1.1,15,2);l.position.set(L.x,L.y+5,L.z);scene.add(l);L._ugL=l;UG.on.templeLight=(UG.on.templeLight||0)+1}}
// 9. the sea mist plane sat at y -11, exactly the height of the Quay pad deck and the cove landing, so it washed over them navy:
// drop it to -11.7, still above the sea at -12
function ugMist(){const m=scene.children.find(o=>o.isMesh&&o.material&&o.material.isShaderMaterial&&o.geometry.parameters&&o.geometry.parameters.width===3200&&Math.abs(o.position.y+11)<.01);
 if(!m)return 0;m.position.y=-11.7;return 1}
function ugTick(dt){UG.u.uT.value+=dt;
 try{ugWheatSet(false);ugHeapTick()}catch(e){}
 if((UG.t-=dt)<0){UG.t=1;
  if(!UG.on.quiet)try{UG.on.quiet=ugQuiet()}catch(e){console.warn('[polish] quiet',e);UG.on.quiet=-1}
  if(!UG.on.quarry)try{UG.on.quarry=ugQuarry()}catch(e){UG.on.quarry=-1}
  try{ugTempleLight()}catch(e){}
  try{if(UG.wheatN!=null&&typeof plots!=='undefined'&&plots.length!==UG.wheatN)UG.on.wheat=ugWheat()}catch(e){console.warn('[polish] wheat',e)}}}
