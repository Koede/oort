// cliffhoist.js: the Cove Stair walkers (CSW) and a compat facade for the lift. Names: CSW, CH, ch*. The lift itself is modules/dockhoist.js (27 Nov 2026, "redo the lift in the docks").
// CH keeps the old API that hoistcarry.js uses (CH.y, CH.goal=, CH.atEnd(end), CH.onPlat(), CH.step(dt), CH.cargo, CH.real, CH.sim) but drives DH (dockhoist.js) at run time.
// chInit/chFrame/chGround stay as shims so cliffhoist.py needs no change. Needs scene, THREE, csH (covestair.js).
const CH={real:false,sim:false,cargo:0,
 get y(){return typeof DH!=='undefined'?DH.y:0},
 get goal(){return typeof DH==='undefined'||DH.st==='idle'?null:DH.to},
 set goal(v){if(v!==null&&v!==undefined&&typeof dhCall==='function')dhCall(v<-5?1:0)},
 step(dt){if(typeof dhTick==='function')dhTick(dt)},
 onPlat(){return typeof dhAboard==='function'&&dhAboard()},
 atEnd(end){return typeof DH!=='undefined'&&DH.st==='idle'&&Math.abs(DH.y-end)<.05}};
function chPose(){}
function chGround(){}
function chInit(){CSW.init()}
// ---- daily walkers on the Cove Stair: fishers go down at dawn and climb at dusk; CSW.extra() adds more (Tidewrack folk) ----
const CSW={extra:()=>0,N:8,path:[[0,-14],[0,1],[-1.8,2.4],[-11.6,2.4],[-12.6,6.1],[-2.6,6.1],[-.9,8.6],[-.9,17.4]],
 init(){let L=0;this.cum=[0];for(let i=1;i<this.path.length;i++){L+=Math.hypot(this.path[i][0]-this.path[i-1][0],this.path[i][1]-this.path[i-1][1]);this.cum.push(L)}this.L=L;
  const mk=(geo,col)=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:col}),this.N);m.count=0;m.frustumCulled=false;scene.add(m);return m};
  const bg=new THREE.CylinderGeometry(.13,.26,.85,7,1);bg.translate(0,.43,0);const hg=new THREE.SphereGeometry(.14,8,6);hg.translate(0,1.0,0);const tg=new THREE.ConeGeometry(.3,.12,8);tg.translate(0,1.16,0);
  this.body=mk(bg,0x5d7a8a);this.head=mk(hg,0xd9b08c);this.hat=mk(tg,0xc9a864);this.m=new THREE.Matrix4();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.v=new THREE.Vector3();this.one=new THREE.Vector3(1,1,1);this.c=new THREE.Color();
  for(let i=0;i<this.N;i++){this.c.setHSL(.55+((i*37)%10)/80,.25,.35+((i*13)%5)/30);this.body.setColorAt(i,this.c)}},
 at(s){const P=this.path,C=this.cum;s=Math.max(0,Math.min(this.L,s));let i=1;while(i<P.length-1&&C[i]<s)i++;const u=(s-C[i-1])/(C[i]-C[i-1]||1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*u,P[i-1][1]+(P[i][1]-P[i-1][1])*u,Math.atan2(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])]},
 tick(dt){if(!this.body)return;const quay=typeof FI!=='undefined'&&FI.quay,h=typeof fiHour==='function'?fiHour():12;
  const n=Math.min(this.N,(quay?4:0)+Math.round(this.extra()||0));let k=0;
  for(let i=0;i<n;i++){const t0=5.2+i*.22,t1=17.3+i*.22,dur=2.1;let s=-1,rest=0;                    // game hours; the descent takes about 2 h
   if(h>=t0&&h<t0+dur)s=(h-t0)/dur*this.L;else if(h>=t0+dur&&h<t1){s=this.L;rest=1}else if(h>=t1&&h<t1+dur)s=(1-(h-t1)/dur)*this.L;
   if(s<0)continue;let x,z,yaw;if(rest){x=-2.2+((i*5)%5)*1.1;z=18.2+((i*3)%3)*.9;yaw=(i*1.7)%6.28;}else{const a=this.at(s);x=a[0];z=a[1];yaw=a[2]+(h>=t1?Math.PI:0)}
   const y=(rest?-11:csH(x,z)??(z<0?0:-11))+(rest?0:Math.abs(Math.sin(s*2.6))*.05);
   this.e.set(0,yaw,0);this.q.setFromEuler(this.e);this.v.set(x,y,z);this.m.compose(this.v,this.q,this.one);this.body.setMatrixAt(k,this.m);this.head.setMatrixAt(k,this.m);this.hat.setMatrixAt(k,this.m);k++}
  for(const m of[this.body,this.head,this.hat]){m.count=k;m.instanceMatrix.needsUpdate=true}this.body.instanceColor&&(this.body.instanceColor.needsUpdate=true)}};
function chFrame(dt){CSW.tick(dt)}

if(typeof module!=='undefined')module.exports=CH;
