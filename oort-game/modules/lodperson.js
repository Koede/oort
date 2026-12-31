// lodperson.js (27 Nov 2026, puppet rebuilt 30 Dec 2026 for issue #78): cheap people at mid and far range, and no per-frame cost
// for people who are not drawn as full figures.
// What this does, per frame, for every townsperson (tier by distance from the camera, same R1 and R2 as lodTick):
//   tier 0 full   : d <= R1 and the skinned figure is on (or hero: Selvari, the Queen). The group is in the scene, pose() and
//                   hiPose() run. Somebody whose skinned figure is still waiting to be built stays a puppet, so the old
//                   figure of cylinders is never shown.
//   tier 1 puppet : up to PP.far metres (70) and not tier 0. One merged low-poly body (PP.tri triangles), drawn by two InstancedMesh
//                   (tunic and legs, or long robe), so every puppet in the city is 2 draw calls and 0 own geometries.
//                   Its joints are bent in the vertex shader by the SAME angles as the skinned figure (charpose.js), so somebody
//                   who climbs, sits, hammers or carries a hod up close still does so 60 m away. Clothes, skin, hair, hat and
//                   height come from the same description as the skinned figure (hiGenome), so nobody changes looks on the way in.
//                   Loads are drawn by carry.js on top; hand tools are part of the puppet and shown only while working.
//   tier 2 cylinder: PP.far to R2: the old instanced cylinder (400 cap).
//   tier 3 none   : beyond R2, or hidden indoors (a.qin===1, set by quiet.js).
// Tiers 1 to 3 SLEEP: the person's group is taken out of the scene (no matrix walk) and pose()/hiPose() are skipped (a.lz=1).
// The sim is untouched (a.x, a.z, a.ph, a.mv keep running). On wake the group goes back and pose() runs once.
// Puppets behind the camera are not written (cheap view-cone test), also for cylinders. Poses further away are solved every second
// or third frame (PP.step metres per extra frame).
// Without the character pack (window.OortNPC missing) colours are sampled from the person's own low-LOD mesh, as before.
// Not shown on a puppet (known): jewellery, spectacles, bags, patterns on cloth.
// Knobs: PP.on (0 restores the old behaviour exactly, live), PP.far, PP.cap, PP.cull, PP.samp (new people looked up per frame), PP.dim.
// Debug: PP.tn = people per tier last frame, PP.draw = puppets written, PP.tri = triangles of one puppet.
// ADOPT: see modules/lodperson.ADOPT.md (two string replacements; module goes before `function lodTick(){`, after charpose.js).
const PP={on:1,far:70,cap:600,cull:1,samp:8,step:24,dim:.6,tn:[0,0,0,0],draw:0,tri:0,t:0,f:0,q:0,M:null,ns:0};
// the puppet at rest: a grown body in metres, arms hanging. Joint heights are CPOSE.BODY, which the pose solver uses as well.
// aV = role (which colour), chain (which joints move it: 0 trunk, 1 head, 2 right arm, 3 left arm, 4 right leg, 5 left leg, 6 skirt),
// bend (trunk: 0 hips to 1 chest; arms and legs: 0 above the elbow or knee, 1 below, 2 the foot)
const PPR={top:0,thigh:1,skin:2,hair:3,sleeve:4,boot:5,apron:6,hat:7,shin:8,hem:9,skirt:10,belt:11,eye:12,wood:13,iron:14,brim:15,long:16,shaft:17};
function ppGeo(robe){const B=CPOSE.BODY,P=[],N=[],V=[],I=[];let n=0;
 const put=(pos,ix,role,chain,bend)=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const na=g.attributes.normal;
  for(let i=0;i<na.count;i++){P.push(pos[i*3],pos[i*3+1],pos[i*3+2]);N.push(na.getX(i),na.getY(i),na.getZ(i));V.push(role,chain,typeof bend==='function'?bend(pos[i*3+1]):bend)}for(const i of ix)I.push(i+n);n+=na.count;g.dispose()};
 // a tube through rings [y, rx, rz, x, z] from top to bottom; a0..a1 is an open front panel, zf flattens the front, cap closes the ends
 const tube=(role,chain,bend,seg,rings,o)=>{o=o||{};const pos=[],ix=[],a0=o.a0==null?0:o.a0,open=o.a1!=null,span=open?o.a1-a0:2*Math.PI,m=open?seg+1:seg;
  for(const r of rings)for(let k=0;k<m;k++){const t=a0+span*k/seg;pos.push((r[3]||0)+Math.sin(t)*r[1],r[0],Math.min(o.zf==null?9:o.zf,(r[4]||0)+Math.cos(t)*r[2]))}
  for(let j=0;j+1<rings.length;j++)for(let k=0;k<seg;k++){const a=j*m+k,b=j*m+(k+1)%m,c=a+m,d=b+m;ix.push(a,c,b,b,c,d)}
  if(o.cap)for(const e of[0,rings.length-1]){const r=rings[e],c=pos.length/3;pos.push(r[3]||0,r[0],r[4]||0);for(let k=0;k<seg;k++)e?ix.push(c,e*m+(k+1)%m,e*m+k):ix.push(c,k,(k+1)%m)}
  put(pos,ix,role,chain,bend)};
 const blob=(role,chain,bend,x,y,z,rx,ry,rz,w,h,f)=>{const pos=[],ix=[];for(let j=0;j<=h;j++){const v=Math.PI*j/h;for(let k=0;k<w;k++){const u=2*Math.PI*k/w;let q=[x+Math.sin(v)*Math.sin(u)*rx,y+Math.cos(v)*ry,z+Math.sin(v)*Math.cos(u)*rz];if(f)q=f(q);pos.push(q[0],q[1],q[2])}}
  for(let j=0;j<h;j++)for(let k=0;k<w;k++){const a=j*w+k,b=j*w+(k+1)%w,c=a+w,d=b+w;if(j)ix.push(a,c,b);if(j<h-1)ix.push(b,c,d)}put(pos,ix,role,chain,bend)};
 const box=(role,chain,bend,x,y,z,w,h,d)=>{const g=new THREE.BoxGeometry(w,h,d).toNonIndexed(),p=g.attributes.position,pos=[],ix=[];for(let i=0;i<p.count;i++){pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);ix.push(i)}g.dispose();put(pos,ix,role,chain,bend)};
 const waist=B.hip+.09,trunk=y=>Math.max(0,Math.min(1,(y-B.hip)/.3)),R=PPR;
 tube(R.top,0,trunk,8,[[B.sh+.065,.05,.045],[B.sh+.035,.105,.062],[B.sh-.03,.138,.085],[B.sh-.17,.13,.098],[waist+.03,.112,.09],[waist-.04,.124,.095]]);
 tube(R.skin,0,1,5,[[B.sh+.15,.04,.042],[B.sh+.05,.05,.046]]);
 tube(R.belt,0,.15,7,[[waist+.025,.121,.098],[waist-.025,.129,.104]]);
 // head: chin narrower than the brow; the hair is a shell with a fringe above the eyes
 const hy=B.sh+.232;blob(R.skin,1,1,0,hy,.008,.086,.112,.094,7,5,q=>{const k=Math.max(0,hy-.01-q[1])/.1;return[q[0]*(1-k*.34),q[1],q[2]+(q[2]<0?k*.03:0)]});
 for(const s of[-1,1]){const x=s*.036,z=.094,w=.012,h=.019,y=hy-.006;put([x-w,y-h,z,x+w,y-h,z,x+w,y+h,z-.001,x-w,y+h,z-.001],[0,1,2,0,2,3],R.eye,1,1)}
 blob(R.hair,1,1,0,hy+.026,-.012,.106,.112,.114,8,5,q=>{const f=q[2]>.02;return f&&q[1]<hy+.034?[q[0]*1.02,hy+.034,q[2]*.98]:q[1]<hy+.02&&q[2]>-.03?[q[0]*.95,q[1],q[2]-.035]:q});
 tube(R.long,1,1,6,[[hy+.03,.105,.085,0,-.03],[hy-.11,.11,.075,0,-.04],[hy-.25,.1,.05,0,-.068],[hy-.36,.05,.02,0,-.08]],{zf:-.012});
 tube(R.hat,1,1,8,[[hy+.165,.06,.06,0,-.012],[hy+.145,.1,.105,0,-.012],[hy+.055,.114,.122,0,-.012]],{cap:1});
 tube(R.brim,1,1,8,[[hy+.08,.1,.1,0,-.01],[hy+.062,.225,.225,0,-.01],[hy+.066,.1,.1,0,-.01]]);
 for(const s of[-1,1]){const c=s<0?2:3,x=s*B.sx,el=B.sh-B.a1,wr=el-B.a2+.06;
  tube(R.top,c,y=>y<el+.02?.5:0,5,[[B.sh+.036,.03,.034,x-s*.02],[B.sh+.008,.052,.052,x+s*.004],[B.sh-.1,.05,.05,x+s*.006],[el+.01,.045,.045,x]]);
  tube(R.sleeve,c,y=>y>el-.02?.5:1,5,[[el+.012,.042,.042,x],[el-.08,.039,.039,x],[wr,.03,.031,x]]);
  blob(R.skin,c,1,x,wr-.035,.004,.025,.052,.036,4,3);
  const l=s<0?4:5,lx=s*.078,kn=B.hip-B.l1,an=kn-B.l2;
  if(!robe){tube(R.thigh,l,y=>y>kn+.05?0:.5,5,[[B.hip+.03,.082,.09,lx],[B.hip-.12,.08,.084,lx],[kn,.064,.068,lx]]);
   tube(R.shin,l,y=>y>kn-.05?.5:1,5,[[kn,.064,.068,lx],[kn-.13,.062,.066,lx,-.004],[an+.1,.056,.06,lx]])}
  tube(R.shaft,l,1,5,[[an+.17,.0605,.064,lx],[an+.03,.056,.062,lx,.002]]);tube(R.boot,l,y=>y>an?1:1.6,5,[[an+.035,.054,.06,lx],[an+.02,.05,.056,lx,.002],[.03,.05,.07,lx,.012]]);
  blob(R.boot,l,2,lx,.044,.052,.049,.046,.115,5,4,q=>[q[0],Math.max(.004,q[1]),q[2]])}
 // cloth below the belt folds with the legs (chain 6): bend is how far below the knee it hangs
 const kn=B.hip-B.l1,fold=y=>Math.max(0,Math.min(1,(kn+.1-y)/.2));
 if(robe){tube(R.skirt,6,fold,8,[[waist,.126,.102],[B.hip-.06,.158,.128],[kn+.12,.176,.146],[kn-.05,.196,.165],[kn-.2,.212,.182],[.14,.232,.205]]);tube(R.hem,6,1,8,[[.142,.234,.207],[.075,.241,.214]])}
 else{tube(R.skirt,6,0,8,[[waist,.126,.102],[B.hip-.04,.166,.13],[B.hip-.16,.186,.148]]);tube(R.hem,6,0,8,[[B.hip-.158,.188,.15],[B.hip-.2,.193,.153]])}
 const ap={a0:-1.05,a1:1.05};tube(R.apron,0,trunk,4,[[B.sh-.05,.1,.108],[B.sh-.17,.128,.112],[waist+.03,.12,.106]],ap);tube(R.apron,6,fold,4,[[waist+.03,.127,.112],[B.hip-.06,.18,.146],[B.hip-.3,.2,.168]],ap);
 // the hand tool, in the left hand
 {const x=B.sx,y=B.sh-B.a1-B.a2+.035;box(R.wood,3,1,x,y,.14,.026,.026,.6);box(R.iron,3,1,x,y,.43,.06,.17,.06)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aV',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);PP.tri=I.length/3;return g}
// instance data: 5 vec4 of joints and 3 vec4 of colours, each colour packed into one float (r*65536+g*256+b, -1 is "not worn"), so everything
// fits the 16 attributes every WebGL device has
const PPG=()=>{const B=CPOSE.BODY,f=v=>v.toFixed(4);return`
attribute vec3 aV;attribute vec4 pA;attribute vec4 pB;attribute vec4 pC;attribute vec4 pD;attribute vec4 pE;attribute vec4 cA;attribute vec4 cB;attribute vec4 cC;varying vec3 vPC;vec3 ppV;float ppB;
vec3 ppX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 ppY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
vec3 ppZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
vec3 ppH(float h){return h<0.?vec3(-1.):vec3(floor(h/65536.),mod(floor(h/256.),256.),mod(h,256.))/255.;}
void ppLeg(inout vec3 p,inout vec3 n,float t,float k,float b,float w){vec3 K=vec3(0.,-${f(B.l1)},0.),A=vec3(0.,-${f(B.l1+B.l2)},0.);
 float f=clamp(-(t+k),-.75,.55)*max(0.,b-1.),q=k*min(b,1.);p=A+ppX(p-A,f);p=K+ppX(p-K,q);p=ppX(p,t*w);n=ppX(n,f+q+t*w);}
void ppPose(inout vec3 p,inout vec3 n){float ch=aV.y,b=ppB,up=1.;vec3 H=vec3(0.,${f(B.hip)},0.);
 if(ch<.5)up=b;
 else if(ch<1.5){vec3 J=vec3(0.,${f(B.sh+.12)},0.);p=J+ppX((p-J)*pE.w,pE.x);n=ppX(n,pE.x);}
 else if(ch<3.5){float s=ch<2.5?-1.:1.,sw=s<0.?pA.x:pA.y,o=s*(${f(Math.PI/2-1.3)}+(s<0.?pA.z:pA.w)),el=(s<0.?pB.x:pB.y)*b,yw=-s*(s<0.?pB.z:pB.w);vec3 J=vec3(s*${f(B.sx)},${f(B.sh)},0.),E=ppZ(vec3(0.,-${f(B.a1)},0.),o);
  p=J+ppY(ppX(E+ppX(ppZ(p-J,o)-E,el),sw),yw);n=ppY(ppX(ppZ(n,o),el+sw),yw);}
 else if(ch<5.5){float s=ch<4.5?-1.:1.;vec3 J=vec3(s*.078,H.y,0.);p-=J;ppLeg(p,n,s<0.?pC.x:pC.y,s<0.?pC.z:pC.w,b,1.);p+=J;up=0.;}
 else{float w=smoothstep(-.16,.16,p.x),h=clamp((H.y+.08-p.y)/.16,0.,1.);vec3 q=p-H,m=n,q2=q,m2=n;if(q.z>0.){q.z*=1.-.2*clamp(-pC.x,0.,1.5);q2.z*=1.-.2*clamp(-pC.y,0.,1.5);}ppLeg(q,m,pC.x,pC.z*.85,b,h);ppLeg(q2,m2,pC.y,pC.w*.85,b,h);p=H+mix(q,q2,w);n=mix(m,m2,w);up=0.;}
 vec3 W=vec3(0.,H.y+.05,0.);if(up>0.){p=W+ppX(ppY(ppZ(p-W,pD.z*up),pD.y*up),pD.x*up);n=ppX(ppY(ppZ(n,pD.z*up),pD.y*up),pD.x*up);}
 p=ppY(p,pD.w);n=ppY(n,pD.w);p.y+=pE.y;}
void ppCol(){float r=aV.x,k=mod(cC.w,8.),tr=step(15.5,mod(cC.w,32.));vec3 c;ppB=aV.z;
 if(r<3.5)c=ppH(r<.5?cA.x:r<1.5?cA.y:r<2.5?cA.z:cA.w);else if(r<7.5)c=ppH(r<4.5?cB.x:r<5.5?cB.y:r<6.5?cB.z:cB.w);else if(r<10.5)c=ppH(r<8.5?cC.x:r<9.5?cC.y:cC.z);
 else if(r<11.5)c=vec3(.24,.16,.1);else if(r<12.5)c=vec3(.1,.08,.12);else if(r<14.5)c=pE.z<.5?vec3(-1.):r<13.5?vec3(.55,.38,.22):vec3(.55,.55,.6);
 else if(r<15.5)c=k>1.5&&k<2.5?ppH(cB.w):vec3(-1.);else if(r<16.5)c=mod(cC.w,16.)>7.5?ppH(cA.w):vec3(-1.);else c=tr>.5?ppH(cC.x):ppH(cB.y);
 if(tr>.5&&(r==1.||r==8.||r==17.)){float x=ppV.x<0.?-.078:.078;ppV.x=x+(ppV.x-x)*1.3;ppV.z*=1.25;}
 if(cC.w>31.5&&r==6.&&ppV.y<${f(B.hip-.25)}){float u=1.-clamp(-min(pC.x,pC.y),0.,1.);ppV.y-=.2*u;ppB=mix(ppB,1.,u);}   // a baker's long apron, short over a lap
 if(r>6.5&&r<7.5&&k>2.5&&ppV.y>${f(B.sh+.232+.13)})ppV.y+=.09;
 if(c.x<0.)ppV=vec3(0.,${f(B.hip+.1)},0.);vPC=max(c,0.);}`};
function ppMat(){const m=new THREE.MeshLambertMaterial();m.color.setRGB(PP.dim*1.04,PP.dim,PP.dim*.94);
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>'+PPG()).replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(normal);ppV=position;ppCol();ppPose(ppV,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=ppV;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPC;').replace('#include <color_fragment>','diffuseColor.rgb*=vPC;')};
 return m}
const PPJ=20,PPC=12;
function ppMesh(robe){const g=ppGeo(robe),c=PP.cap,m=new THREE.InstancedMesh(g,PP.mat||(PP.mat=ppMat()),c),mk=(n,names)=>{const b=new THREE.InstancedInterleavedBuffer(new Float32Array(c*n),n,1);b.setUsage(THREE.DynamicDrawUsage);names.forEach((k,i)=>g.setAttribute(k,new THREE.InterleavedBufferAttribute(b,4,i*4)));return b};
 const J=mk(PPJ,['pA','pB','pC','pD','pE']),K=mk(PPC,['cA','cB','cC']);
 m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;m.name='puppets';scene.add(m);return{m,J,K,own:new Array(c).fill(null),n:0,cd:0}}
// ---- colour sampling from the person's own low-LOD meshes (only when there is no character pack) ----
function ppMode(mesh,y0,y1,skip,ref,tol){const pa=mesh.geometry.attributes.position,ca=mesh.geometry.attributes.color,H=new Map;let best=null,bc=0;
 for(let i=0;i<pa.count;i+=3){const y=pa.getY(i);if(y<y0||y>=y1)continue;const r=ca.getX(i),g=ca.getY(i),b=ca.getZ(i);
  if(skip&&Math.abs(r-skip[0])+Math.abs(g-skip[1])+Math.abs(b-skip[2])<.12)continue;
  if(ref){let ok=0;for(const q of ref)if(Math.abs(r-q[0])+Math.abs(g-q[1])+Math.abs(b-q[2])<tol){ok=1;break}if(!ok)continue}
  const k=(r*15.99|0)<<8|(g*15.99|0)<<4|(b*15.99|0);let e=H.get(k);if(!e){e={r:0,g:0,b:0,n:0};H.set(k,e)}e.r+=r;e.g+=g;e.b+=b;e.n++;if(e.n>bc){bc=e.n;best=e}}
 return best?[best.r/best.n,best.g/best.n,best.b/best.n]:null}
const ppRGB=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
function ppSample(a){let body=null,bn=0;for(const c of a.g.children)if(c.isMesh&&c.geometry&&c.geometry.attributes.color){const n=c.geometry.attributes.position.count;if(n>bn){bn=n;body=c}}
 if(!body)return null;
 const sk=typeof SKIN!=='undefined'?SKIN.map(ppRGB):null,hr=typeof HAIR!=='undefined'?HAIR.map(ppRGB):null;
 const skin=ppMode(body,1.42,9,null,sk,.1)||[.8,.62,.45],hair=ppMode(body,1.42,9,null,hr,.1)||[.16,.11,.08],tor=ppMode(body,.95,1.4,skin)||[.6,.55,.5];
 let leg;if(a.ll){let lm=null;a.ll.traverse(o=>{if(!lm&&o.isMesh&&o.geometry.attributes.color)lm=o});leg=lm&&ppMode(lm,-9,9,null)||[.3,.27,.25]}
 else leg=ppMode(body,.05,.9,skin)||tor;
 return{tor,leg,skin,hair,robe:!a.ll}}
const ppPack=(r,g,b)=>(Math.round(Math.max(0,Math.min(1,r))*255)*65536)+(Math.round(Math.max(0,Math.min(1,g))*255)*256)+Math.round(Math.max(0,Math.min(1,b))*255);
// what a person looks like from afar (once per person, cached on a.pp): c = 12 packed colours in cA,cB,cC order, k = size of the grown body
function ppLook(a){const G=typeof hiGenome==='function'&&window.OortNPC&&OortNPC.ready?hiGenome(a):null;
 if(!G){const s=ppSample(a);if(!s)return null;const p=v=>ppPack(v[0]/PP.dim,v[1]/PP.dim,v[2]/PP.dim),t=p(s.tor),l=p(s.leg);
  return a.pp={robe:s.robe,k:a.g.scale.x,hs:a.kid?1.25:1,st:a.old?.12:0,c:[t,l,p(s.skin),p(s.hair),t,ppPack(.24,.17,.11),-1,-1,l,s.robe?l:t,s.robe?l:t,0]}}
 const dark=v=>ppPack((v>>16)/255*.66,(v>>8&255)/255*.66,(v&255)/255*.66);   // the hair texture is darker than its tint
 const b=G.garb.body,pc=G.garb.pieces,h=v=>v==null?-1:typeof v==='number'?v&0xffffff:Array.isArray(v)?ppPack(v[0],v[1],v[2]):-1,gw=pc.filter(q=>q.t==='gown'),o=gw[gw.length-1],ap=pc.find(q=>q.t==='apron'),bt=pc.find(q=>q.t==='boots'),sl=pc.find(q=>q.t==='sleeves'),hood=G.hair.hood&&pc.find(q=>q.t==='hood');
 const robe=!!o&&!(o.hem&&o.hem[0]==='hip'),hat=G.garb.props.find(q=>/hat|cap|toque|helm/.test(q.t)),kind=hat?/straw/.test(hat.t)?2:/toque/.test(hat.t)?3:1:0,long=!/H01|H02/.test(G.hair.id)&&!(G.base==='C'&&/H05|H07|H08|H11|H12/.test(G.hair.id));
 const t=h(b.torso),sk=o?h(o.c[0]):t;
 // the skinned bases have different proportions: these are their shoulder heights at scale 1
 const k=G.body.scale*(G.base==='A'?1.21:G.base==='B'?1.185:1.385)*(a.kid?.83:1)/CPOSE.BODY.sh;
 return a.pp={G,robe,k,hs:a.kid?1.5:G.base==='C'?.97:1.06,st:G.body.stoop||0,c:[t,h(b.uleg),h(b.hand),hood?h(hood.c[0]):dark(h(G.hair.c)),h(b.larm),bt?h(bt.c[0]):h(b.foot),ap?h(ap.c[0]):-1,hat?h(hat.c):-1,h(b.lleg),o&&o.c[1]!=null?h(o.c[1]):sk,sk,kind+(long||hood?8:0)+(pc.some(q=>q.t==='trousers')?16:0)+(ap&&ap.hem&&ap.hem[0]==='kn'?32:0)]}}
// the look is taken again when the character pack has finished loading, or when somebody's description changed
const ppOk=a=>{const P=a.pp;return!!P&&(P.G?P.G===a.npcGenome:!(window.OortNPC&&OortNPC.ready))};
// somebody close enough for the skinned figure: hiPose builds it (one a frame) and switches it on; until then the puppet stays
const ppWake=a=>{hiPose(a,.016);return!!(a.hi&&a.hi.on)};
const PPT={pick:1,axe:1,reap:1,tamp:1,mallet:1},_ppq={},_ppD=new Map;let _ppP=null;
const ppBody=k=>{const i=Math.round(k*50);let D=_ppD.get(i);if(!D){D={};for(const n in CPOSE.BODY)D[n]=CPOSE.BODY[n]*i/50;_ppD.set(i,D)}return D};
// joints of one puppet into its row. Far people are solved every second or third frame; the row is kept on the person because the slot can change
function ppPoseRow(a,P,A,o,d){let r=a.ppj;const f=PP.f+(a.ppn||(a.ppn=++PP.q));if(!r||f%(1+Math.min(2,d/PP.step|0))===0||a.ppf!==PP.f-1){if(!r)r=a.ppj=new Float32Array(PPJ);const q=CPOSE.state(a,_ppq),p=CPOSE.solve(q,ppBody(P.k),_ppP||(_ppP=CPOSE.blank()));
  r[0]=p.aR;r[1]=p.aL;r[2]=p.oR;r[3]=p.oL;r[4]=p.eR;r[5]=p.eL;r[6]=p.yR;r[7]=p.yL;r[8]=p.tR;r[9]=p.tL;r[10]=p.kR;r[11]=p.kL;r[12]=p.sx+P.st;r[13]=p.sy;r[14]=p.sz;r[15]=p.hy;r[16]=p.hx-P.st*.6;r[17]=p.drop/P.k;r[18]=q.k==='work'&&PPT[q.work]?1:0;r[19]=P.hs}
 a.ppf=PP.f;A.set(r,o)}
// ---- the per-frame pass. Returns the number of cylinder instances written (caller sets LOD.m.count). ----
const _ppf=new THREE.Vector3;
function lpAgents(cx,cz,R1,R2){
 const now=performance.now(),dt=Math.min(.1,(now-PP.t)/1000);PP.t=now;
 if(!PP.M)PP.M=[ppMesh(false),ppMesh(true)];
 const[MT,MR]=PP.M;MT.n=MR.n=0;PP.f++;PP.ns=0;PP.tn[0]=PP.tn[1]=PP.tn[2]=PP.tn[3]=0;
 const e=cam.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10],cy=cam.position.y;
 const th=Math.tan((cam.fov||72)*Math.PI/360),tw=th*(cam.aspect||1.6),cosL=Math.cos(Math.min(1.5,Math.atan(Math.hypot(th,tw))+.16));
 const hr=(typeof hiR==='number'?hiR:28)*1.15+.5;let n=0,pd=0;
 for(const a of agents){const g=a.g,dx=a.x-cx,dz=a.z-cz,d=Math.hypot(dx,dz);
  if(!PP.on){if(a.lz){a.lz=0;scene.add(g)}const far=d>R1;if(g.visible===far)g.visible=!far;if(!far||d>R2||n>=400)continue;
   LOD.o.position.set(a.x,a.y,a.z);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++;continue}
  let tier;const hero=a.cls==='guide'||a.cls==='queen';
  if(a.qin===1)tier=3;else if(hero)tier=0;else if(d<=R1&&(a.hi&&a.hi.on||d<=hr&&ppWake(a)))tier=0;else if(d<=PP.far||d<=R1)tier=1;else if(d<=R2)tier=2;else tier=3;
  PP.tn[tier]++;
  if(tier===0){if(a.lz){a.lz=0;scene.add(g);g.visible=true;pose(a,.016)}else if(!g.visible)g.visible=true;continue}
  if(!a.lz){a.lz=1;scene.remove(g)}
  if(tier===3)continue;
  if(PP.cull&&d>8){const ex=dx,ey=a.y+1-cy,ez=a.z-cam.position.z,l=Math.hypot(ex,ey,ez)||1;if((ex*fx+ey*fy+ez*fz)/l<cosL)continue}
  if(tier===1){const P=ppOk(a)?a.pp:PP.ns<PP.samp?(PP.ns++,ppLook(a)):a.pp;
   const M=P?(P.robe?MR:MT):null;if(!M||M.n>=PP.cap)tier=2;else{
    if(a.face!==undefined){let q=a.face-g.rotation.y;q=Math.atan2(Math.sin(q),Math.cos(q));g.rotation.y+=q*Math.min(1,dt*9)}
    const i=M.n++,sc=P.k,c=Math.cos(g.rotation.y)*sc,s=Math.sin(g.rotation.y)*sc,A=M.m.instanceMatrix.array,o=i*16;
    A[o]=c;A[o+1]=0;A[o+2]=-s;A[o+3]=0;A[o+4]=0;A[o+5]=sc;A[o+6]=0;A[o+7]=0;A[o+8]=s;A[o+9]=0;A[o+10]=c;A[o+11]=0;A[o+12]=a.x;A[o+13]=a.y;A[o+14]=a.z;A[o+15]=1;
    g.position.set(a.x,a.y,a.z);   // the sleeping group is out of the scene, but carry.js hangs loads on it
    ppPoseRow(a,P,M.J.array,i*PPJ,d);if(M.own[i]!==P){M.own[i]=P;M.K.array.set(P.c,i*PPC);M.cd=1}
    pd++;continue}}
  if(n<400){LOD.o.position.set(a.x,a.y,a.z);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++}}
 for(const M of PP.M){M.m.count=M.n;if(!M.n)continue;const U=(b,n)=>{b.updateRange.count=n;b.needsUpdate=true};U(M.m.instanceMatrix,M.n*16);U(M.J,M.n*PPJ);if(M.cd){M.cd=0;M.K.needsUpdate=true}}PP.draw=pd;return n}

