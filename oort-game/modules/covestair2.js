// covestair2.js: timber trestle rebuild of the Cove Stair, its docks and approach walls, plus the Diviners' Gate Watergate Stair (Forest, 27 Nov: "redo the docks, the stairs and the wall leading to each"; style chosen: all timber trestle).
// Replaces covestair.js (same names csH, csGround, csInit, CS, so cliffhoist.js and tests keep working; walking footprint of the Cove Stair is unchanged).
// Everything is boxes in the static pool B (box()). Names cv*, gs*. No Math.random.
const CS={R:11/36,run:.75,w:2.4};
const CS_Y1=-12*CS.R,CS_Y2=-24*CS.R,CS_Y3=-36*CS.R;
// Watergate Stair at the Diviners' Gate: court x 68..80 (z -.6..4.4, y 0), one long flight east along the cliff, 36 steps to a landing and jetty at y -11
const CVQ={pad:null,edge:null};
const WGS={x0:80,z0:2,z1:4.4,n:36,court:[68,80,-.6,4.4],land:[107,112,1.2,6.2],jet:[108,111,6.2,13]};
function csH(x,z){
 if(x>=-4&&x<=4&&z>=-1.4&&z<1.2)return 0;                           // apron where the old wall gap now opens
 if(x>=-2&&x<=2&&z>=-1.4&&z<3.8)return 0;                           // top landing
 if(z>=1.2&&z<=3.6&&x<-2&&x>=-11){const i=Math.floor((-2-x)/CS.run);return -CS.R*(i+1)}
 if(x>=-14&&x<-11&&z>=1.2&&z<=7.4)return CS_Y1;
 if(z>=4.9&&z<=7.3&&x>=-11&&x<-2.4){const i=Math.floor((x+11)/CS.run);return CS_Y1-CS.R*(i+1)}
 if(x>=-2.4&&x<=.6&&z>=4.8&&z<=8.2)return CS_Y2;
 if(x>=-2.1&&x<=.3&&z>8.2&&z<=17.2){const i=Math.floor((z-8.2)/CS.run);return CS_Y2-CS.R*(i+1)}
 if(x>=-3.5&&x<=3.5&&z>17.2&&z<=21)return CS_Y3;
 return null}
function gsH(x,z){
 const C=WGS.court,L=WGS.land,J=WGS.jet;
 if(x>=C[0]&&x<=C[1]&&z>=C[2]&&z<=C[3])return 0;
 if(z>=WGS.z0&&z<=WGS.z1&&x>WGS.x0&&x<WGS.x0+WGS.n*CS.run){const i=Math.floor((x-WGS.x0)/CS.run);return -CS.R*(i+1)}
 if(x>=L[0]&&x<=L[1]&&z>=L[2]&&z<=L[3])return -11;
 if(x>=J[0]&&x<=J[1]&&z>J[2]&&z<=J[3])return -11;
 return null}
function csGround(x,z,y,t){
 if(x>=-15&&x<=4&&z>=-1.5&&z<=22){const h=csH(x,z);if(h!==null)t(h)}
 if(x>=67&&x<=113&&z>=-1&&z<=13.2){const h=gsH(x,z);if(h!==null)t(h)}}
// the Promenade parapet is the middle 3.9 m block at x 0 (y .5, z -.5; blocks sit at -4, 0, 4): hide them so the stair head is open
function cvOpenParapet(){let n=0;const m=new THREE.Matrix4,P=new THREE.Vector3,Q=new THREE.Quaternion,S=new THREE.Vector3;
 for(let i=0;i<H.count;i++){H.getMatrixAt(i,m);m.decompose(P,Q,S);if(Math.abs(P.y-.5)<.02&&Math.abs(P.z+.5)<.02&&Math.abs(S.x-3.9)<.02&&Math.abs(S.y-1)<.02&&Math.abs(S.z-.5)<.02&&Math.abs(P.x)<.02){S.set(0,0,0);m.compose(P,Q,S);H.setMatrixAt(i,m);n++}}
 if(n)H.instanceMatrix.needsUpdate=true;return n}
function csInit(){
 let sink=null;const bx=(...a)=>sink?sink.push(a):box(...a);
 const WOOD=0x8a6a47,DARK=0x5b4430,PLANK=0x9d7f58,GREY=0x6d6254,ROPE=0xb59c6e,IRON=0x4a4a52;
 const n3=(a,b)=>Math.hypot(a,b);
 // generic sloped beam from (u0,y0) to (u1,y1) at cross position c, axis 'x' or 'z'; thick t (across), h (height)
 const beam=(ax,u0,y0,u1,y1,c,t,h,col)=>{const L=n3(u1-u0,y1-y0),th=Math.atan2(y1-y0,u1-u0),um=(u0+u1)/2,ym=(y0+y1)/2;
  if(ax==='x')bx(um,ym,c,L,h,t,col,0,0,th,.04);else bx(c,ym,um,t,h,L,col,0,-th,0,.04)};
 // vertical post
 const post=(x,z,yt,yb,s,col)=>bx(x,(yt+yb)/2,z,s,yt-yb,s,col||WOOD,0,0,0,.05);
 // brace across the cross-plane between posts at cross positions c0,c1 (axis ax = flight axis) at u, from height ya to yb
 const xbrace=(ax,u,c0,c1,ya,yb)=>{if(ax==='x'){beam('z',c0,ya,c1,yb,u,.14,.2,DARK);beam('z',c0,yb,c1,ya,u,.14,.2,DARK)}else{beam('x',c0,ya,c1,yb,u,.14,.2,DARK);beam('x',c0,yb,c1,ya,u,.14,.2,DARK)}};
 const lamp=(x,y,z)=>{post(x,z,y+1.5,y,.14,DARK);put(G,x,y+1.65,z,.26,.36,.26,AMBER,0,0,0,0);halo(HN,x,y+1.65,z,AMBER);bx(x,y+1.88,z,.4,.07,.4,DARK)};
 // a flight. ax 'x'|'z'; s=+1/-1 direction of travel (u grows with s); u0 = top edge; c0 = cross centre; y0 = top surface; n steps; w width; ties = back to z=-1.6 on the lower z side (cliff)
 const flight=(ax,s,u0,c0,y0,n,w,ties)=>{
  const ub=u0+s*CS.run*n,yb=y0-CS.R*n,pos=(u,c,y,su,sy,sc,col,j)=>ax==='x'?bx(u,y,c,su,sy,sc,col,0,0,0,j):bx(c,y,u,sc,sy,su,col,0,0,0,j);
  for(let i=0;i<n;i++){const y=y0-CS.R*(i+1),u=u0+s*CS.run*(i+.5),ur=u0+s*CS.run*i;
   pos(u,c0,y-.06,CS.run+.02,.12,w,PLANK,.05);pos(ur,c0,y+CS.R/2-.06,.07,CS.R,w-.02,DARK,.03)}
  const e=w/2-.14;for(const c of[c0-e,c0,c0+e])beam(ax,u0,y0-.42,ub,yb-.42,c,.2,.38,WOOD);
  // bents every 3 steps
  for(let k=0;k<=n;k+=3){const u=u0+s*CS.run*k,y=y0-CS.R*k,ya=y-.62,c1=c0-w/2-.05,c2=c0+w/2+.05;
   bx(...(ax==='x'?[u,ya,c0,.3,.3,w+.55]:[c0,ya,u,w+.55,.3,.3]),DARK,0,0,0,.04);
   for(const c of[c1+.08,c2-.08]){ax==='x'?post(u,c,ya,-22,.3):post(c,u,ya,-22,.3)}
   if(ya>-9.4){xbrace(ax,u,c1+.08,c2-.08,ya-.15,Math.max(-11.6,ya-3.2));if(ya>-5)xbrace(ax,u,c1+.08,c2-.08,ya-3.4,Math.max(-11.6,ya-6.5))}
   if(ties&&k%6===0){const c=ties.c,L=ties.to;ax==='x'?bx((c+L)/2,ya-.05,c0-w/2+.1,0,0,0,DARK):0;
    // anchor beam from the inner post back into the rock
    const zc=(L+(c0-w/2))/2;bx(u,ya-.2,zc,.2,.2,Math.abs((c0-w/2)-L),DARK,0,0,0,.04);bx(u,ya-.2,L+.12,.5,.5,.1,IRON,0,0,0,0)}}
  // cheek walls: plank panel on both outer edges, posts every 2 steps, top rail
  for(const side of[-1,1]){const c=c0+side*(w/2-.04);
   // wall panel bottom at tread-.06, top at tread+.9
   if(ax==='x'){beam('x',u0,y0+.42,ub,yb+.42,c,.07,.86,PLANK);beam('x',u0,y0+.9,ub,yb+.9,c,.12,.1,DARK);beam('x',u0,y0+.04,ub,yb+.04,c,.1,.08,DARK)}
   else{beam('z',u0,y0+.42,ub,yb+.42,c,.07,.86,PLANK);beam('z',u0,y0+.9,ub,yb+.9,c,.12,.1,DARK);beam('z',u0,y0+.04,ub,yb+.04,c,.1,.08,DARK)}
   for(let k=0;k<=n;k+=2){const u=u0+s*CS.run*k,y=y0-CS.R*k;ax==='x'?post(u,c,y+1,y-.2,.14,DARK):post(c,u,y+1,y-.2,.14,DARK)}}
  return{ub,yb}};
 // a deck (landing): x0,x1,z0,z1, top y; piles at corners and mid-edges; beams under; sets plank seams
 const deck=(x0,x1,z0,z1,y,piles=true)=>{const cx=(x0+x1)/2,cz=(z0+z1)/2,W=x1-x0,D=z1-z0;
  bx(cx,y-.09,cz,W,.18,D,PLANK,0,0,0,.05);
  for(let u=x0+.9;u<x1-.3;u+=.9)bx(u,y+.005,cz,.03,.02,D,DARK,0,0,0,0);
  const nb=Math.max(2,Math.round(W/1.4)+1);for(let k=0;k<nb;k++)bx(x0+W*k/(nb-1),y-.4,cz,.2,.34,D+.3,WOOD,0,0,0,.04);
  bx(cx,y-.55,z0+.08,W+.3,.22,.2,DARK,0,0,0,0);bx(cx,y-.55,z1-.08,W+.3,.22,.2,DARK,0,0,0,0);
  if(piles){const sp=(a,b)=>{const k=Math.max(1,Math.ceil((b-a)/3.6)),r=[];for(let i=0;i<=k;i++)r.push(a+(b-a)*i/k);return r},xs=sp(x0+.2,x1-.2),zs=sp(z0+.2,z1-.2);
   for(const x of xs)for(const z of zs)post(x,z,y-.5,-22,.3);
   for(const z of[z0+.2,z1-.2])xbrace('z',z,xs[0],xs[xs.length-1],y-.7,Math.max(-11.6,y-3.4));
   for(const x of[x0+.2,x1-.2])xbrace('x',x,zs[0],zs[zs.length-1],y-.7,Math.max(-11.6,y-3.4))}};
 // fence along an edge from (xa,za) to (xb,zb) at top y: posts every ~1.6 m, kick board, two rails
 const fence=(xa,za,xb,zb,y)=>{const L=n3(xb-xa,zb-za),k=Math.max(1,Math.round(L/1.6)),yaw=Math.atan2(-(zb-za),xb-xa);
  for(let i=0;i<=k;i++)post(xa+(xb-xa)*i/k,za+(zb-za)*i/k,y+1.05,y-.2,.13,DARK);
  for(const h of[.2,.55,1.0])bx((xa+xb)/2,y+h,(za+zb)/2,L,h===1.0?.1:.07,h===1.0?.12:.06,h===1.0?DARK:PLANK,yaw,0,0,.03)};
 // a solid plank wall (approach wall): from a to b, height h above y, with posts and a cap
 const wall=(xa,za,xb,zb,y,h)=>{const L=n3(xb-xa,zb-za),k=Math.max(1,Math.round(L/1.5)),yaw=Math.atan2(-(zb-za),xb-xa);
  bx((xa+xb)/2,y+h/2-.1,(za+zb)/2,L,h+.2,.12,PLANK,yaw,0,0,.04);bx((xa+xb)/2,y+h+.04,(za+zb)/2,L+.1,.1,.26,DARK,yaw,0,0,.03);
  for(let i=0;i<=k;i++)post(xa+(xb-xa)*i/k,za+(zb-za)*i/k,y+h+.12,y-.3,.2,DARK)};
 const bollard=(x,y,z)=>{bx(x,y+.28,z,.26,.56,.26,DARK,0,0,0,.03);bx(x,y+.6,z,.36,.1,.36,IRON,0,0,0,0)};
 const ladder=(x,z,y,side)=>{for(const d of[-.22,.22])bx(x+d*(side?0:1),(y-12.3)/2-.1,z+d*(side?1:0),.06,y-11.7,.06,DARK,0,0,0,.02);for(let yy=y-.4;yy>-13;yy-=.45)bx(x,yy,z,side?.5:.06,.05,side?.06:.5,PLANK,0,0,0,.02)};
 const coil=(x,y,z)=>{bx(x,y+.06,z,.5,.12,.5,ROPE,.4,0,0,.05);bx(x,y+.16,z,.34,.1,.34,ROPE,.9,0,0,.05)};
 const fender=(x,z,y,vert,len)=>bx(x,y-.6,z,vert?.18:len,.3,vert?len:.18,DARK,0,0,0,.03);

 // ===== Cove Stair =====
 // apron and top landing: the old parapet gap is opened in covestair2.py; wing walls close it either side
 deck(-4,4,-1.4,1.2,0,false);deck(-2,2,1.2,3.8,0,false);
 for(const x of[-3.6,-2.2,2.2,3.6])post(x,-1.2,-.2,-9,.3);post(-3.6,3.6,-.2,-9,.3);post(3.6,3.6,-.2,-9,.3);post(-2,3.6,-.2,-9,.3);post(2,3.6,-.2,-9,.3);
 bx(0,-.55,3.7,4.3,.22,.2,DARK,0,0,0,0);
 wall(-4.05,-1.3,-4.05,1.2,0,.95);wall(4.05,-1.3,4.05,1.2,0,.95);          // wing walls flank the gap
 fence(-4.05,1.2,-2,1.2,0);fence(2,1.2,4.05,1.2,0);fence(2,1.2,2,3.8,0);fence(-2,3.8,2,3.8,0);fence(-2,1.2,-2,1.2,0);
 // lantern gate posts at the stair head
 for(const x of[-2.3,2.3]){post(x,-1.2,3.3,-.2,.28,WOOD);lamp(x,3.3,-1.2)}bx(0,3.35,-1.2,5,.2,.32,DARK,0,0,0,.03);
 // flights: A west (x -2 to -11), B east (-11 to -2.4), C south (z 8.2 to 17.2)
 flight('x',-1,-2,2.4,0,12,CS.w,{c:0,to:-1.6});
 flight('x',1,-11,6.1,CS_Y1,12,CS.w,null);
 flight('z',1,8.2,-.9,CS_Y2,12,CS.w,null);
 // landings 1 and 2, cove landing (the dock)
 deck(-14,-11,1.2,7.4,CS_Y1);deck(-2.4,.6,4.8,8.2,CS_Y2);deck(-3.5,3.5,17.2,21,CS_Y3);
 fence(-14,1.2,-14,7.4,CS_Y1);fence(-14,7.4,-11,7.4,CS_Y1);fence(-14,1.2,-11,1.2,CS_Y1);
 fence(.6,4.8,.6,8.2,CS_Y2);fence(-2.4,4.8,.6,4.8,CS_Y2);
 CVQ.edge=[];sink=CVQ.edge;
 // dock details on the cove landing: rails on the long sides, bollards, fenders, ladders, lamps, rope
 fence(-3.5,17.2,-3.5,21,CS_Y3);fence(3.5,17.2,3.5,21,CS_Y3);fence(-3.5,21,-2.4,21,CS_Y3);fence(2.4,21,3.5,21,CS_Y3);
 fence(-3.5,17.2,-2.1,17.2,CS_Y3);fence(.3,17.2,3.5,17.2,CS_Y3);
 for(const[x,z]of[[-3,20.4],[3,20.4],[-3,18],[3,18]])bollard(x,CS_Y3,z);
 fender(-3.62,19.1,CS_Y3,1,3.2);fender(3.62,19.1,CS_Y3,1,3.2);fender(0,21.1,CS_Y3,0,3);
 ladder(-3.62,18.2,CS_Y3,0);ladder(3.62,18.2,CS_Y3,0);
 sink=null;
 lamp(-3.4,CS_Y3,20.8);lamp(3.4,CS_Y3,20.8);coil(1.8,CS_Y3,20);CVQ.edge2=1;
 // flight C is also tied back by a side brace every 6 steps to the landing; extra lamp posts on flights
 for(const[u,y]of[[11.2,CS_Y2-CS.R*4],[14.2,CS_Y2-CS.R*8]])lamp(.34,y,u);
 // ===== Fishers' Quay pad and pier (replaces fishing.js's flat slab; same footprint, top y -11, pad x -7..7 z 12..22, pier x -1.5..1.5 z 22..34) =====
 CVQ.pad=[];sink=CVQ.pad;
 const PY=-11.04;
 deck(-7,7,12,22,PY);deck(-1.5,1.5,22,34,PY);
 fence(-7,22,-1.5,22,PY);fence(1.5,22,7,22,PY);                       // south edge, open at the pier root
 fence(-1.5,22,-1.5,33.6,PY);fence(1.5,22,1.5,33.6,PY);               // pier rails
 for(const[x,z]of[[-6.6,12.6],[6.6,12.6],[-6.6,21.4],[6.6,21.4],[-1.1,33.4],[1.1,33.4],[-3.5,21.5],[3.5,21.5],[0,12.4]])bollard(x,PY,z);
 for(const z of[14,17,20]){fender(-7.12,z,PY,1,2);fender(7.12,z,PY,1,2)}
 for(const x of[-5,-2.5,2.5,5])fender(x,22.12,PY,0,2);
 ladder(-5.5,22.2,PY,1);ladder(5.5,22.2,PY,1);
 coil(-5,PY,20.5);coil(5.2,PY,14);
 // fish tables and crates on the pad
 bx(-5,PY+.45,14.2,2.2,.1,1,PLANK,0,0,0,.04);for(const x of[-5.9,-4.1])for(const z of[13.8,14.6])bx(x,PY+.22,z,.12,.44,.12,DARK,0,0,0,0);
 for(const[x,z,r]of[[5.4,16,.3],[5.9,16.4,.8],[5.6,17.3,.1],[-5.6,18.5,.5],[-4.8,19.2,1.2]]){bx(x,PY+.25,z,.7,.5,.7,PLANK,r,0,0,.05);bx(x,PY+.52,z,.74,.05,.74,DARK,r,0,0,0)}
 for(const[x,z]of[[-6.2,15.5],[-6.2,16.3]]){bx(x,PY+.45,z,.62,.9,.62,WOOD,0,0,0,.05);for(const h of[.2,.7])bx(x,PY+h,z,.68,.06,.68,IRON,0,0,0,0)}
 for(const[x,z]of[[-6.6,21.6],[6.6,21.6],[-6.6,12.4],[6.6,12.4],[-1.1,28],[1.1,28]]){post(x,z,PY+1.5,PY,.14,DARK);bx(x,PY+1.65,z,.26,.36,.26,AMBER,0,0,0,0);bx(x,PY+1.88,z,.4,.07,.4,DARK,0,0,0,.03)}
 sink=null;
 // ===== Watergate Stair (Diviners' Gate) =====
 const C=WGS.court,Lp=WGS.land,J=WGS.jet,cz=(WGS.z0+WGS.z1)/2;
 deck(C[0],C[1],C[2],C[3],0,false);
 for(const x of[68.2,72,76,79.8])post(x,4.2,-.2,-9,.3);
 bx(74,-.55,4.2,12,.22,.2,DARK,0,0,0,0);
 // approach walls either side of the Gate, running to the parapet ends and along the court rim
 wall(C[0],C[2]+.1,C[0],C[3],0,.95);fence(C[0],C[3],C[1]-.1,C[3],0);
 flight('x',1,WGS.x0,cz,0,WGS.n,WGS.z1-WGS.z0,{c:0,to:-1.6});
 deck(Lp[0],Lp[1],Lp[2],Lp[3],-11);deck(J[0],J[1],J[2],J[3],-11);
 fence(Lp[0],Lp[3],J[0],Lp[3],-11);fence(J[1],Lp[3],Lp[1],Lp[3],-11);fence(Lp[1],Lp[2],Lp[1],Lp[3],-11);fence(J[0],J[2],J[0],J[3],-11);fence(J[1],J[2],J[1],J[3],-11);
 for(const[x,z]of[[108.3,12.4],[110.7,12.4],[108.3,8],[110.7,8]])bollard(x,-11,z);
 fender(107.9,10,-11,1,5);fender(111.1,10,-11,1,5);ladder(109.5,13.1,-11,1);
 lamp(Lp[0]+.3,-11,Lp[3]-.3);lamp(Lp[1]-.3,-11,Lp[3]-.3);lamp(109.5,-11,12.8);coil(109.5,-11,10);
 for(const x of[WGS.x0+9,WGS.x0+18])lamp(x,-CS.R*((x-WGS.x0)/CS.run),WGS.z1-.1);
 if(typeof OORT!=='undefined'&&OORT.on)OORT.on('frame','qd',()=>qdInstall());
 console.log('[cove stair 2] timber trestle built: Cove Stair, docks, Watergate Stair');
}
// merge a list of box tuples (x,y,z,sx,sy,sz,col,ry,rx,rz) into one vertex-coloured mesh
function qdMesh(list,ox,oz){const P=[],N=[],Cc=[],m=new THREE.Matrix4,e=new THREE.Euler,q=new THREE.Quaternion,c=new THREE.Color;
 for(const [x,y,z,sx,sy,sz,col,ry=0,rx=0,rz=0,j=.05] of list){const g=new THREE.BoxGeometry(sx,sy,sz).toNonIndexed();e.set(rx,ry,rz,'YXZ');q.setFromEuler(e);m.compose(new THREE.Vector3(x-ox,y,z-oz),q,new THREE.Vector3(1,1,1));g.applyMatrix4(m);
  c.set(col);const k=1+((x*12.9898+y*78.233+z*37.719)%1+1)%1*j*2-j;const p=g.attributes.position.array,nn=g.attributes.normal.array;
  for(let i=0;i<p.length;i++){P.push(p[i]);N.push(nn[i])}for(let i=0;i<p.length/3;i++)Cc.push(c.r*k,c.g*k,c.b*k)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));
 const mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));return mesh}
// swap fishing.js's flat pad, pier slab and six posts for the trestle (once FI exists); the Quay toggles it, the landing edge shows while there is no Quay
function qdInstall(){if(typeof FI==='undefined'||!FI.inited||!FI.pad||FI.pad.userData.qd||!CVQ.pad)return;
 const pad=new THREE.Group(),edge=new THREE.Group();pad.userData.qd=1;pad.position.set(0,0,17);
 const pm=qdMesh(CVQ.pad,0,17);pad.add(pm);const em=qdMesh(CVQ.edge,0,0);edge.add(em);
 for(const o of[FI.pad,FI.pier,FI.posts])if(o.parent)o.parent.remove(o);
 FI.pad=pad;FI.pier=new THREE.Group();FI.posts=new THREE.Group();scene.add(pad);scene.add(FI.pier);scene.add(FI.posts);scene.add(edge);
 const sync=()=>{pad.visible=!!FI.quay;edge.visible=!FI.quay};sync();const o=FI.setQuay;FI.setQuay=function(on){o(on);sync()};
 window.__qd={pad,edge,sync}}
