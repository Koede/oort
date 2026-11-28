// dockhoist.js: the Cliff Lift at the cove docks (x 11, z 6.2): a counterweighted timber lift from the Promenade jetty (y 0) down to the foot landing (y -11).
// Replaces the old Cliff Hoist drawn by cliffhoist.js (that file now only keeps the daily stair walkers). Names: DH, dh*. Needs scene, THREE, PL, acts (all optional in Node: the logic runs without them).
// Car on four guide posts, rope over two sheaves to a stone counterweight that runs the opposite way, fold-down gates at both ends, eased start and stop with a settle,
// call points on both landings, a lever inside, a liftman by day (06 to 19 h), and a quay haul cycle while the Fishers' Quay stands.
// Walk surfaces: dhGround(x,z,y,t) is chained into ground(). Closed gates are a null strip, so nobody can step off a moving car or into the open shaft.
const DH={X:11,Z:6.2,TOP:0,BOT:-11,CW0:-8.6,y:0,floor:0,st:'idle',t:0,idle:0,want:null,dest:0,from:0,to:0,v:0,gp:[1,0],load:0,loadFrom:0,hauled:0,rides:0,calls:0,
 keeper:0,bounce:0,hook:{onHaul:null,onRide:null},inited:0,root:null,said:0};
const DH_A=1.0,DH_VM=2.4,DH_V0=.25;                       // acceleration m/s2, top speed, creep speed at the ends
function dhHour(){return typeof fiHour==='function'?fiHour():12}
function dhReal(){return typeof CH!=='undefined'&&!!CH.real}                         // hoistcarry.js: real people bring the loads, so no decorative haul cycle
function dhQuay(){return typeof FI!=='undefined'&&!!FI.quay}
function dhAboard(){return typeof PL!=='undefined'&&PL.x>=9.7&&PL.x<=12.3&&PL.z>=4.95&&PL.z<=7.45&&Math.abs(PL.y-DH.y)<.9}
// ---- walk surface ----
function dhH(x,z){
 if(x>=9.45&&x<=12.55&&z>=-1.4&&z<5)return DH.TOP;                                // jetty
 if(x>=9.8&&x<=12.2&&z>=5&&z<=7.4){                                              // the car; a closed gate leaves a null strip
  if(z<5.35&&DH.gp[0]<.7)return null;if(z>7.05&&DH.gp[1]<.7)return null;return DH.y}
 if(x>=9.4&&x<=12.6&&z>7.4&&z<=14)return DH.BOT;                                  // foot landing
 if(x>=7&&x<9.4&&z>=10&&z<=12)return DH.BOT;                                      // catwalk to the Quay pad
 return null}
function dhGround(x,z,y,t){if(x<6.8||x>12.7||z<-1.5||z>14.2)return;const h=dhH(x,z);if(h!==null)t(h)}
// ---- requests and the state machine (pure logic, no drawing) ----
function dhOther(){return DH.floor?0:1}
function dhCall(f){                                                               // f 0 top, 1 bottom; returns a message
 if(DH.st==='idle'&&DH.floor===f){DH.want=null;return'The lift is here.'}
 if(DH.st!=='idle'){DH.want=f;return DH.want===DH.dest?'The lift is already on its way.':'The liftman has your call. It will come after this trip.'}
 DH.want=f;DH.calls++;return'You pull the call rope. A bell rings below the deck and the lift begins to move.'}
function dhRide(){                                                                // from inside: send to the other end
 if(DH.st!=='idle')return'The lift is already moving.';DH.want=dhOther();DH.rides++;if(DH.hook.onRide)try{DH.hook.onRide(DH.floor,DH.want)}catch(e){}
 return DH.want?'You throw the lever. The gates swing shut and the car drops.':'You throw the lever. The gates swing shut and the car climbs.'}
function dhTarget(f){return f?DH.BOT:DH.TOP}
function dhGateGoal(i){return(DH.st==='idle'||DH.st==='opening')&&DH.floor===i?1:0}
function dhTick(dt){dt=Math.min(Math.max(dt,0),.25);DH.t+=dt;
 const aboard=dhAboard();
 if(DH.walk&&DH.st!=='idle')DH.walk=null;
 if(DH.walk&&typeof PL!=='undefined'){const w=DH.walk;w.t+=dt;const u=Math.min(1,w.t/.8),e=u*u*(3-2*u);PL.x=w.x0+(w.x1-w.x0)*e;PL.z=w.z0+(w.z1-w.z0)*e;if(u>=1){DH.walk=null;dhRide()}}
 // gates swing at 1.4 per second
 for(let i=0;i<2;i++){const g=dhGateGoal(i),d=g-DH.gp[i],s=1.4*dt;DH.gp[i]=Math.abs(d)<=s?g:DH.gp[i]+Math.sign(d)*s}
 if(DH.st==='idle'){DH.idle+=dt;
  if(DH.want!==null&&DH.want!==DH.floor){DH.st='closing';DH.t=0;DH.dest=DH.want;DH.want=null;dhRing()}
  else if(DH.want===DH.floor)DH.want=null;
  else if(!aboard&&dhQuay()&&DH.keeper&&!dhReal()&&DH.idle>(DH.floor?12:14)){                  // the quay haul cycle: down empty, up with the catch
   DH.loadFrom=DH.floor;DH.dest=dhOther();DH.load=DH.floor?(typeof FI!=='undefined'&&FI.today&&FI.today.trips?Math.min(4,1+FI.today.trips):2):0;DH.st='closing';DH.t=0;DH.auto=1;dhRing()}}
 else if(DH.st==='closing'){                                                      // shut both gates before the car leaves; nudge a rider off the gate strips
  if(aboard&&typeof PL!=='undefined'){if(PL.z<5.5)PL.z=5.5;if(PL.z>6.9)PL.z=6.9}
  if(DH.gp[0]<.02&&DH.gp[1]<.02&&DH.t>1.1){DH.st='moving';DH.t=0;DH.from=DH.y;DH.to=dhTarget(DH.dest);DH.v=0;dhClank(1)}}
 else if(DH.st==='moving'){
  const dist=Math.abs(DH.to-DH.from),s=Math.abs(DH.y-DH.from),rem=Math.max(0,dist-s),dir=Math.sign(DH.to-DH.from);
  const vt=Math.min(DH_VM,DH_V0+Math.sqrt(1.8*DH_A*rem)),cur=Math.abs(DH.v),nv=cur<vt?Math.min(vt,cur+DH_A*dt):Math.max(vt,cur-1.6*DH_A*dt);   // ramp up at A, brake a little harder, never jump
  const v=Math.max(nv,Math.min(.12,cur+DH_A*dt)),step=v*dt;DH.v=dir*v;
  if(rem<=step||rem<.005){DH.y=DH.to;DH.v=0;DH.floor=DH.dest;DH.st='settle';DH.t=0;dhClank(0);
   if(DH.floor===0&&DH.load&&DH.loadFrom===1){DH.hauled+=DH.load;if(DH.hook.onHaul)try{DH.hook.onHaul(DH.load)}catch(e){}}
   if(DH.floor===0)DH.load=0}
  else DH.y+=dir*step}
 else if(DH.st==='settle'){if(DH.t>.7){DH.st='opening';DH.t=0}}
 else if(DH.st==='opening'){if(DH.gp[DH.floor]>=.999){DH.st='idle';DH.t=0;DH.idle=0;DH.auto=0}}
 if(DH.st==='moving'&&aboard&&typeof PL!=='undefined'){PL.y=DH.y;PL.vy=0}          // a rider goes with the floor, no lag from gravity
 DH.keeper=(h=>h>=6&&h<19)(dhHour())?1:0}
function dhRing(){if(typeof tone==='function'&&typeof AC!=='undefined'&&AC){try{tone(880,1.1,.05);tone(1320,.8,.03,.12)}catch(e){}}}
function dhClank(go){if(typeof tone==='function'&&typeof AC!=='undefined'&&AC){try{tone(go?110:90,.35,.06);tone(go?165:135,.2,.03,.05)}catch(e){}}}
// ---- drawing ----
function dhPlankTex(rx,ry,base,seed){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');let s=seed||1;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 const n=6,w=128/n;for(let i=0;i<n;i++){const k=(R()-.5)*26;g.fillStyle=`rgb(${base[0]+k|0},${base[1]+k|0},${base[2]+k|0})`;g.fillRect(i*w,0,w,128);
  for(let j=0;j<9;j++){g.strokeStyle=`rgba(40,26,12,${.07+R()*.1})`;g.beginPath();const x=i*w+R()*w;g.moveTo(x,0);g.lineTo(x+(R()-.5)*3,128);g.stroke()}
  g.fillStyle='rgba(30,20,10,.75)';g.fillRect(i*w,0,1.5,128);for(let y=12;y<128;y+=58){g.fillStyle='rgba(25,25,28,.7)';g.fillRect(i*w+3,y,2,2);g.fillRect(i*w+w-5,y,2,2)}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t}
function dhInit(){
 if(DH.inited||typeof THREE==='undefined'||typeof scene==='undefined')return;DH.inited=1;
 const L=c=>new THREE.MeshLambertMaterial({color:c}),B=c=>new THREE.MeshBasicMaterial({color:c});
 const M={dk:L(0x5e4630),md:L(0x7d6140),lt:L(0x9a7a52),iron:L(0x30343b),brass:L(0xb08d3c),rope:L(0xc2a870),slate:L(0x434c58),slate2:L(0x555f6c),stone:L(0x8e8b84),stone2:L(0x6f6d68),
  lamp:B(0xffc462),lampOff:L(0x7a5a2a),keep:L(0x4f6a7a),skin:L(0xd9b08c),cap:L(0x6b4f33),apron:L(0xb9a98a)};
 DH.M=M;
 const deck=L(0xffffff);deck.map=dhPlankTex(3,3,[150,118,80],7);const deck2=L(0xffffff);deck2.map=dhPlankTex(3,3,[138,108,74],11);const floorM=L(0xffffff);floorM.map=dhPlankTex(3,1,[160,126,86],3);
 const g=new THREE.Group();scene.add(g);DH.root=g;
 const bx=(m,x,y,z,w,h,d,p)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);(p||g).add(q);return q};
 const cyl=(m,r0,r1,h,seg,x,y,z,p)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,seg),m);q.position.set(x,y,z);(p||g).add(q);return q};
 const Y=new THREE.Vector3(0,0,1),va=new THREE.Vector3(),vb=new THREE.Vector3();
 const bar=(m,a,b,t,p)=>{va.set(...a);vb.set(...b);const d=vb.clone().sub(va),len=d.length(),q=new THREE.Mesh(new THREE.BoxGeometry(t,t,len),m);q.position.copy(va).addScaledVector(d,.5);q.quaternion.setFromUnitVectors(Y,d.normalize());(p||g).add(q);return q};
 const lampAt=(x,y,z,p)=>{bx(M.iron,x,y,z,.05,.34,.05,p);const q=bx(M.lamp,x,y+.3,z,.2,.26,.2,p);bx(M.iron,x,y+.47,z,.28,.05,.28,p);return q};
 DH.lamps=[];
 // ---- jetty: planked deck, edge beams, piles with X braces and knee braces, rails ----
 bx(deck,11,-.14,1.8,3.1,.28,6.4);bx(M.dk,9.4,-.2,1.8,.14,.4,6.4);bx(M.dk,12.6,-.2,1.8,.14,.4,6.4);
 for(const z of[-1.2,.6,2.6,4.5])bx(M.dk,11,-.52,z,3.2,.22,.24);                                 // joists under the deck
 for(const x of[9.65,12.35])for(const z of[.7,3.0]){cyl(M.dk,.17,.2,12.6,7,x,-6.3,z);}            // piles to the sea
 for(const z of[.7,3.0])for(const y0 of[-3,-7]){bar(M.md,[9.65,y0,z],[12.35,y0-2.4,z],.12);bar(M.md,[12.35,y0,z],[9.65,y0-2.4,z],.12)}
 for(const x of[9.65,12.35])for(const [za,zb] of[[.7,3.0]])bar(M.md,[x,-1.4,za],[x,-4.2,zb],.1);
 for(const x of[9.65,12.35])bar(M.md,[x,-.45,3.0],[x,-2.6,3.0],.1);
 for(const x of[9.55,12.45]){bx(M.dk,x,.55,-1.0,.12,1.1,.12);bx(M.dk,x,.55,1.2,.12,1.1,.12);bx(M.dk,x,.55,3.4,.12,1.1,.12);bx(M.md,x,1.05,.1,.1,.1,2.4+.0);bx(M.md,x,.55,.1,.06,.06,2.4);}
 for(const x of[9.55,12.45]){bx(M.md,x,1.05,-.1,.08,.08,4.6)}
 lampAt(9.55,1.1,-1.0);DH.lamps.push(lampAt(12.45,1.1,-1.0));
 // ---- tower: four posts, ties, X braces, headframe, roof ----
 const PX=[9.25,12.75],PZ=[4.75,7.65];
 for(const x of PX)for(const z of PZ){bx(M.dk,x,-2.6,z,.34,18.4,.34);bx(M.iron,x,-11.5,z,.4,.08,.4);bx(M.iron,x,6.4,z,.4,.08,.4)}
 for(const y of[-11.1,-5.6,-.1,5.4]){for(const x of PX)bx(M.md,x,y,6.2,.2,.2,2.9);for(const z of PZ)bx(M.md,11,y,z,3.5,.2,.2)}
 for(const x of PX)for(const [y0,y1] of[[-11,-5.6],[-5.6,-.1],[-.1,5.4]]){bar(M.md,[x,y0,4.75],[x,y1,7.65],.13);bar(M.md,[x,y0,7.65],[x,y1,4.75],.13)}
 for(const z of PZ)bar(M.md,[9.25,-11,z],[12.75,-5.6,z],.12),bar(M.md,[12.75,-11,z],[9.25,-5.6,z],.12);
 bx(M.md,11,6.45,4.75,4.8,.28,.28);bx(M.md,11,6.45,7.65,4.8,.28,.28);bx(M.dk,13.4,6.45,6.2,.3,.3,3.0);                // head beams, outrigger to the counterweight
 bar(M.md,[12.75,5.4,6.2],[13.4,6.3,6.2],.14);bar(M.md,[12.75,5.4,5.5],[13.3,6.3,5.7],.1);
 for(const s of[-1,1]){const q=bx(M.slate,11.5,7.35,6.2+s*.78,5.6,.1,1.65);q.rotation.x=-s*.42;bx(M.slate2,11.5,7.35,6.2+s*.78,5.7,.03,.06).rotation.x=-s*.42}
 bx(M.dk,11.5,7.92,6.2,5.8,.1,.12);
 // ---- sheaves, rope, counterweight ----
 const sheave=x=>{const w=new THREE.Group();w.position.set(x,6.9,6.2);g.add(w);const tor=new THREE.Mesh(new THREE.TorusGeometry(.46,.07,6,18),M.iron);w.add(tor);
  for(let i=0;i<3;i++){const sp=bx(M.iron,0,0,0,.05,.88,.05,w);sp.rotation.z=i*Math.PI/3}cyl(M.brass,.09,.09,.62,8,0,0,0,w).rotation.x=Math.PI/2;
  bx(M.dk,0,-.6,.38,.14,.6,.1);bx(M.dk,0,-.6,-.38,.14,.6,.1);                                             // bearing blocks
  return w};
 DH.sh=[sheave(11),sheave(13.4)];
 for(const z of[-.15,.15])bx(M.rope,12.2,7.37,6.2+z,2.4,.07,.07);
 DH.ropeCar=[-.15,.15].map(z=>{const q=bx(M.rope,11,0,6.2+z,.07,1,.07);return q});
 DH.ropeCw=[-.15,.15].map(z=>{const q=bx(M.rope,13.4,0,6.2+z,.07,1,.07);return q});
 const rl=[5.7,6.7];for(const z of rl)bx(M.dk,13.4,-2.5,z,.12,17.0,.12);                           // counterweight guide rails
 bx(M.md,13.4,-9.95,6.2,.3,.2,1.2);bx(M.md,13.4,-2.5,6.2,.2,.14,1.1);bx(M.md,13.4,-9,6.2,.12,.12,1.0);bar(M.md,[12.75,-6,6.2],[13.35,-9.9,6.2],.1);
 const cw=new THREE.Group();cw.position.set(13.4,DH.CW0,6.2);g.add(cw);DH.cw=cw;
 bx(M.stone,0,0,0,.62,1.5,.86,cw);bx(M.stone2,0,.75,0,.7,.1,.94,cw);bx(M.stone2,0,-.75,0,.7,.1,.94,cw);bx(M.iron,0,.2,0,.66,.07,.9,cw);bx(M.iron,0,-.4,0,.66,.07,.9,cw);bx(M.iron,0,.9,0,.06,.2,.06,cw);
 // ---- the car ----
 const car=new THREE.Group();car.position.set(11,0,6.2);g.add(car);DH.car=car;
 const cb=(m,x,y,z,w,h,d)=>bx(m,x,y,z,w,h,d,car);
 cb(floorM,0,-.08,0,2.4,.16,2.4);cb(M.dk,0,-.2,0,2.5,.1,2.5);for(const s of[-1,1])cb(M.dk,s*1.2,-.12,0,.1,.26,2.4);
 for(const s of[-1,1]){cb(M.md,s*1.17,.5,0,.07,.72,2.2);cb(M.dk,s*1.17,.93,0,.1,.1,2.4);cb(M.iron,s*1.17,.5,-.7,.09,.76,.07);cb(M.iron,s*1.17,.5,.7,.09,.76,.07);
  for(const z of[-1.15,1.15])cb(M.md,s*1.17,1.3,z,.12,2.6,.12);                                       // car corner posts
  cb(M.iron,s*1.28,.0,-.9,.5,.08,.2);cb(M.iron,s*1.28,.0,.9,.5,.08,.2);cb(M.iron,s*1.28,2.2,-.9,.5,.08,.2);cb(M.iron,s*1.28,2.2,.9,.5,.08,.2)}  // guide shoes toward the posts
 for(const s of[-1,1])cb(M.md,0,2.6,s*1.15,2.5,.12,.12),cb(M.md,s*1.17,2.6,0,.12,.12,2.4);
 bar(M.rope,[-1.15,2.6,-1.15],[0,3.25,0],.05,car);bar(M.rope,[1.15,2.6,-1.15],[0,3.25,0],.05,car);bar(M.rope,[-1.15,2.6,1.15],[0,3.25,0],.05,car);bar(M.rope,[1.15,2.6,1.15],[0,3.25,0],.05,car);
 cb(M.iron,0,3.3,0,.3,.12,.34);cb(M.iron,0,3.45,-.15,.06,.28,.06);cb(M.iron,0,3.45,.15,.06,.28,.06);
 cb(M.iron,0,2.3,0,.05,.5,.05);DH.carLamp=cb(M.lamp,0,2.0,0,.22,.28,.22);cb(M.iron,0,2.2,0,.26,.05,.26);cb(M.iron,0,1.84,0,.26,.05,.26);     // hanging lantern
 cb(M.brass,-1.17,1.02,.0,.08,.2,.14);                                                                   // a brass call-bell on the west rail
 // lever frame inside the car, east side
 cb(M.dk,1.0,.5,-.82,.16,1.0,.16);const lev=cb(M.iron,1.0,1.05,-.82,.05,.5,.05);lev.geometry.translate(0,.22,0);DH.carLever=lev;cb(M.brass,1.0,1.33,-.82,.12,.07,.12).visible=true;
 DH.baskets=[[-.5,.12,.5],[.5,.12,.6],[0,.12,-.3],[-.5,.12,-.4]].map(p=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(.34,.27,.5,8),L(0xb07a3a));q.position.set(p[0],p[1]+.15,p[2]);car.add(q);cb(M.rope,p[0],p[1]+.42,p[2],.7,.04,.7).visible=false;return q});
 // fold-down gates: pivot at the car's floor edge, vertical when closed, flat outward when open
 DH.gate=[0,1].map(i=>{const pv=new THREE.Group();pv.position.set(0,.02,i?1.2:-1.2);car.add(pv);const s=i?1:-1;
  const f=(m,x,y,z,w,h,d)=>bx(m,x,y,z,w,h,d,pv);f(M.md,0,.45,s*.03,2.3,.07,.06);f(M.md,0,.8,s*.03,2.3,.07,.06);f(M.md,0,.1,s*.03,2.3,.07,.06);
  for(const x of[-1.1,-.55,0,.55,1.1])f(M.dk,x,.45,s*.03,.07,.9,.07);bar(M.iron,[-1.1,.1,s*.06],[1.1,.8,s*.06],.04,pv);f(M.iron,-1.15,.9,s*.03,.12,.07,.1);f(M.iron,1.15,.9,s*.03,.12,.07,.1);return pv});
 // ---- jetty end: barrier chain when the car is away ----
 DH.bTop=new THREE.Group();g.add(DH.bTop);for(const y of[.45,.9])bx(M.rope,11,y,4.95,3.0,.05,.05,DH.bTop);for(const x of[9.55,12.45])bx(M.dk,x,.55,4.95,.1,1.1,.1,DH.bTop);bx(M.brass,11,.7,4.95,.5,.3,.03,DH.bTop);
 DH.bBot=new THREE.Group();g.add(DH.bBot);for(const y of[-10.55,-10.1])bx(M.rope,11,y,7.55,3.0,.05,.05,DH.bBot);for(const x of[9.55,12.45])bx(M.dk,x,-10.45,7.55,.1,1.1,.1,DH.bBot);
 // ---- foot landing: planked deck over piles, rails, bell post, crates ----
 bx(deck2,11,-11.3,11,3.2,.6,7.2);                                      // top at -11.0
 bx(M.dk,9.4,-11.35,11,.14,.7,7.2);bx(M.dk,12.6,-11.35,11,.14,.7,7.2);bx(deck2,8.2,-11.3,11,2.4,.6,2);bx(M.dk,8.2,-11.35,10,2.4,.7,.12);bx(M.dk,8.2,-11.35,12,2.4,.7,.12);
 bx(deck2,11,-11.3,13.5,3.2,.6,1.2);
 for(const [x,z] of[[9.5,8.6],[12.5,8.6],[9.5,10.7],[12.5,10.7],[9.5,13.7],[12.5,13.7],[7.4,10.2],[7.4,11.8]])cyl(M.dk,.16,.19,2.6,7,x,-12.2,z);
 for(const x of[9.55,12.45])for(const z of[8.0,10.2,12.4])bx(M.dk,x,-10.4,z,.1,1.2,.1);
 for(const x of[9.55,12.45]){bx(M.md,x,-10.0,9.1,.07,.07,2.2);bx(M.md,x,-10.5,9.1,.06,.06,2.2);bx(M.md,x,-10.0,11.3,.07,.07,2.2);bx(M.md,x,-10.5,11.3,.06,.06,2.2)}
 bx(M.md,12.6,-10.0,13.9,.07,.07,.4);
 for(const z of[10.05,11.95]){bx(M.md,8.2,-10.0,z,2.3,.07,.07)}
 DH.lamps.push(lampAt(12.45,-10.3,8.0));lampAt(9.55,-10.3,8.0);DH.lamps.push(lampAt(9.5,-10.3,13.9));
 // bell post and call lever at the landing
 bx(M.dk,12.1,-10.3,8.7,.14,1.4,.14);const bell=bx(M.brass,12.1,-9.75,8.7,.24,.22,.24);bx(M.iron,12.1,-9.62,8.7,.32,.05,.05);DH.bellPost=bell;
 // fish boxes and barrels waiting on the landing
 for(const [x,z,w,h,d,c] of[[12.2,12.0,.7,.45,.9,0xa98458],[12.25,12.9,.7,.4,.6,0x9a7a52],[11.2,13.4,.55,.6,.55,0x6b4f33],[12.2,11.0,.6,.55,.6,0x6b4f33]])bx(L(c),x,-11+h/2,z,w,h,d);
 // piles for the jetty end of the car lane are the tower posts; stone bollards on the landing
 for(const [x,z] of[[9.7,13.4],[12.3,9.6]])cyl(M.iron,.1,.12,.35,8,x,-10.85,z);
 // ---- liftman, his lever stand and stool on the jetty ----
 bx(M.dk,12.45,.5,3.4,.14,1.0,.14);const ll=bx(M.iron,12.45,.95,3.4,.05,.62,.05);ll.geometry.translate(0,.25,0);DH.lever=ll;bx(M.brass,12.45,1.5,3.4,.12,.08,.12);
 bx(M.dk,10.2,.18,3.4,.5,.36,.4);                                                                          // his stool
 const kp=new THREE.Group();kp.position.set(11.9,0,3.4);g.add(kp);DH.kp=kp;
 const kb=cyl(M.keep,.14,.28,.88,8,0,.44,0,kp);cyl(M.apron,.16,.2,.5,8,0,.3,.02,kp);const kh=new THREE.Mesh(new THREE.SphereGeometry(.15,8,6),M.skin);kh.position.set(0,1.0,0);kp.add(kh);
 const kc=new THREE.Mesh(new THREE.ConeGeometry(.2,.16,8),M.cap);kc.position.set(0,1.17,0);kp.add(kc);
 DH.kArm=new THREE.Mesh(new THREE.BoxGeometry(.07,.5,.07),M.keep);DH.kArm.geometry.translate(0,-.22,0);DH.kArm.position.set(.2,.88,0);kp.add(DH.kArm);
 kp.rotation.y=Math.PI/2;
 // ---- call points and the lever inside the car ----
 const me=()=>dhAboard();
 DH.acts=[
  {x:11,z:3.2,y:0,r:2.6,lab:()=>me()?(DH.floor?'Ride the lift up':'Ride the lift down'):DH.floor===0&&DH.st==='idle'?'Ride the lift down':'Call the lift',fn:()=>dhBoard(0)},
  {x:11,z:9.4,y:-11,r:2.6,lab:()=>me()?'Ride the lift up':DH.floor===1&&DH.st==='idle'?'Ride the lift up':'Call the lift',fn:()=>dhBoard(1)},
  {x:11,z:6.2,y:0,r:1.9,lab:()=>DH.st==='idle'?(DH.floor?'Throw the lever: up':'Throw the lever: down'):'The lift is moving',fn:()=>dhRide()},
  {x:11.9,z:3.4,y:0,r:2.2,lab:()=>'Talk to the liftman',fn:()=>dhTalk()}];
 if(typeof acts!=='undefined')for(const a of DH.acts)acts.push(a);
 dhPose()}
function dhBoard(f){                                                                // E on a landing: walk in if the car is here, otherwise call it
 if(DH.st==='idle'&&DH.floor===f&&typeof PL!=='undefined'){
  if(dhAboard())return dhRide();
  DH.walk={t:0,x0:PL.x,z0:PL.z,x1:DH.X,z1:f?6.7:5.7};return'You step through the gate onto the planks.'}
 if(dhAboard())return dhRide();return dhCall(f)}
const DH_LINES=['Eleven metres down in seven seconds if the weights behave. The counterweight is a block of quarry offcut, so thank the masons.','Mind the gate. It folds down for you, so wait until it lies flat.','Catch comes up in the evening, nets and gear go down at dawn. The sea does not wait for the winch.','Pull the rope on the landing and I will hear the bell. Or I will not, if the gulls are loud.'];
function dhTalk(){const n=dhQuay()?'The fishers keep me busy: '+DH.hauled+' baskets up so far.':'Quiet days. Not a fishing boat in the cove yet.';return DH.keeper?(DH_LINES[DH.said++%DH_LINES.length]+' '+n):'The liftman has gone home for the night. The lever is still yours.'}
function dhPose(){if(!DH.root)return;const y=DH.y,sw=DH.st==='settle'?Math.exp(-DH.t*5)*Math.cos(DH.t*17)*.035:0,yy=y+sw;
 DH.car.position.y=yy;DH.car.rotation.z=DH.st==='moving'?Math.sin(DH.t*1.7)*.004:0;
 const ct=yy+3.45,cwy=DH.CW0-(y-DH.TOP);DH.cw.position.y=cwy;
 for(const r of DH.ropeCar){const len=Math.max(.1,6.85-ct);r.scale.y=len;r.position.y=ct+len/2}
 for(const r of DH.ropeCw){const top=cwy+.95,len=Math.max(.1,6.85-top);r.scale.y=len;r.position.y=top+len/2}
 for(const s of DH.sh)s.rotation.z=-y/.46;
 const night=dhHour()<5.5||dhHour()>19;for(const l of DH.lamps.concat([DH.carLamp]))l.material=night?DH.M.lamp:DH.M.lampOff
 for(let i=0;i<2;i++){const p=DH.gp[i],e=p*p*(3-2*p);DH.gate[i].rotation.x=(i?1:-1)*(Math.PI/2-.03)*e}
 DH.bTop.visible=y<-.6||DH.gp[0]<.5;DH.bBot.visible=y>-10.4||DH.gp[1]<.5;
 const nl=Math.max(DH.load,typeof CH!=='undefined'?CH.cargo|0:0);DH.baskets.forEach((b,i)=>b.visible=i<nl);
 DH.carLever.rotation.x=DH.st==='moving'?-.7:DH.st==='closing'?-.35:0;
 const mv=DH.st==='closing'||DH.st==='moving';DH.lever.rotation.x=DH.lever.rotation.x*.9+(mv?-.7:0)*.1;
 const kv=DH.keeper?1:0;DH.kp.visible=!!kv;DH.acts[3].x=kv?11.9:9999;DH.kArm.rotation.x=mv?-1.1+Math.sin(DH.t*3)*.15:0}
function dhFrame(dt){if(!DH.root)return;if(!(typeof CH!=='undefined'&&CH.sim))dhTick(dt);dhPose();const a=DH.acts[2];a.y=DH.y}
if(typeof window!=='undefined')window.__DH=DH;
if(typeof module!=='undefined')module.exports={DH,dhPose,dhH,dhTick,dhCall,dhRide,dhBoard,dhGround,dhAboard,dhTalk};
