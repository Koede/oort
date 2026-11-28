# Bazaar stalls, modeled (adopt group: bazaar). Replaces the boxed stall build in bazaar.js with a real stall:
# a cloth canopy with sag, striped and scalloped front; turned posts; a plank counter with a front panel and
# a hanging brass scale pan; seeded colour per stall. The old boxed build stays as bzBuildOld and runs if the new one throws.
# Pack goods (pkStall) still go on the counter when the private pack is present.
NEW = r'''
var BZPK={};
function bzpkMats(){if(BZPK.post)return BZPK;BZPK.post=new THREE.MeshLambertMaterial({color:0x6b4a2e});BZPK.cream=new THREE.Color(0xf1e6c8);
 BZPK.postG=new THREE.LatheGeometry([new THREE.Vector2(.07,0),new THREE.Vector2(.1,.12),new THREE.Vector2(.05,.3),new THREE.Vector2(.05,2.1),new THREE.Vector2(.09,2.16),new THREE.Vector2(.07,2.22),new THREE.Vector2(0,2.26)],8);
 BZPK.pan=new THREE.CylinderGeometry(.16,.12,.05,10);BZPK.brass=new THREE.MeshLambertMaterial({color:0xc79a4b});return BZPK}
function bzpkCanopy(s,col){const W=3.4,D=2.4,NX=12,NZ=6,pos=[],cl=[],idx=[],c1=new THREE.Color(col),c2=BZPK.cream;
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const u=-W/2+W*i/NX,t=j/NZ,v=-D/2+D*t;
  let y=-.22*Math.sin(Math.PI*t*.5)*Math.cos(Math.PI*.5*(u/(W/2)));if(t>.85)y-=.12*Math.abs(Math.sin(Math.PI*4*i/NX));
  pos.push(u,y,v);const cc=Math.floor(i/2)%2?c1:c2;cl.push(cc.r,cc.g,cc.b)}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));m.position.set(s.x,hAt(s.x,s.z)+2.35,s.z);m.rotation.y=s.ry;scene.add(m);return m}
function bzpkBuild(s){const col=s.col||(BZT.find(t=>t.t===s.T)||{col:0x6a4c8c}).col,y=hAt(s.x,s.z),cs=Math.cos(s.ry),sn=Math.sin(s.ry),P=(u,v)=>[s.x+u*cs+v*sn,s.z-u*sn+v*cs];
 bzpkMats();
 for(const u of[-1.4,1.4])for(const v of[-.9,.9]){const[x,z]=P(u,v),p=new THREE.Mesh(BZPK.postG,BZPK.post);p.position.set(x,y,z);p.scale.setScalar(1);scene.add(p)}
 bzpkCanopy(s,col);
 {const[x,z]=P(0,.5),c=new THREE.Mesh(new THREE.BoxGeometry(2.8,1,1.2),new THREE.MeshLambertMaterial({color:0x8a6a44}));c.position.set(x,y+.5,z);c.rotation.y=s.ry;scene.add(c)}
 for(const k of[.25,.5,.75]){const[x,z]=P(0,1.12),p=new THREE.Mesh(new THREE.BoxGeometry(2.8,.03,.03),new THREE.MeshLambertMaterial({color:0x5b4226}));p.position.set(x,y+k,z);p.rotation.y=s.ry;scene.add(p)}
 {const[x,z]=P(1.2,.3),p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.2,6),BZPK.post);p.position.set(x,y+1.6,z);scene.add(p);
  const[px,pz]=P(1.2,.3),pan=new THREE.Mesh(BZPK.pan,BZPK.brass);pan.position.set(px,y+1.02,pz);scene.add(pan)}
 for(let k=0;k<4;k++){const[x,z]=P(-1+k*.66,.5);put(H,x,y+1.12,z,.34,.24,.34,pick([BRASS,0x4f9c8e,0xe9e1d0,col]),rnd())}
 const[ax,az]=P(0,1.9);s.act={x:ax,z:az,r:2.4,lab:'Browse the '+s.T.toLowerCase()+' stall',fn(){return bzBuy(s)}};acts.push(s.act);if(PK.ok)pkStall(s)}
function bzBuild(s){try{bzpkBuild(s)}catch(e){console.warn('bazaar stall model failed, using boxes',e);bzBuildOld(s)}}
'''
a=s.index("function bzBuild(s){"); b=s.index("function bzBuy(s){")
old=s[a:b].replace("function bzBuild(s){","function bzBuildOld(s){",1)
s=s[:a]+NEW.lstrip('\n')+old+s[b:]
