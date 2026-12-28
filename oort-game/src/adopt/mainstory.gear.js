{
// mainstory.gear.js: what the main story puts into the world, inlined by mainstory.py as the object G. Plain boxes in the caves' own colours,
// shown only while the player is below ground, so the town above pays nothing for them.
root:null,parts:{},
lam:c=>new THREE.MeshLambertMaterial({color:c}),
bit(g,geo,col,x,y,z,sx,sy,sz,rx,ry,rz){const m=new THREE.Mesh(geo,typeof col==='number'?G.lam(col):col);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m},
make(){const R=G.root=new THREE.Group,part=n=>{const g=new THREE.Group;R.add(g);return G.parts[n]=g};R.visible=false;scene.add(R);const y=CAVES[0].y,IRON=0x3b3f4a,RUST=0x6b4a3a,WOOD=0x6a5138;let g;
 // the iron doors of the Archive in the west wall, one of them ajar on lamplight
 g=part('doors');G.bit(g,GB,0x4a4658,-29.7,y+2.6,-46,.5,5.2,5.4);G.bit(g,GB,0x120f16,-29.42,y+2.2,-46,.1,4.4,4.2);for(const s of[-1,1]){const d=new THREE.Group;d.position.set(-29.3,y,-46+s*2.05);d.rotation.y=s>0?.55:0;g.add(d);
   G.bit(d,GB,IRON,0,2.15,-s*1,.14,4.3,1.98);for(const h of[.7,2.1,3.5])G.bit(d,GB,RUST,.09,h,-s*1,.06,.16,1.9);for(let i=0;i<4;i++)G.bit(d,GS,0x8a7a5a,.12,.7+i*.95,-s*.2,.07,.07,.07)}
 G.bit(g,GB,new THREE.MeshBasicMaterial({color:0xffc46a}),-29.36,y+1.5,-45,.05,.4,.3);
 // the first ledge: an iron post at the back wall, and a slope of dark behind it
 g=part('ledge');G.bit(g,GB,0x14121c,3,y+1.7,-62.9,3.2,3.4,.3);for(let i=0;i<5;i++)G.bit(g,GB,IRON,1.7+i*.65,y+1.7,-62.7,.09,3.4,.09);G.bit(g,GU,IRON,4.9,y+.6,-60.6,.16,1.2,.16);G.bit(g,GS,RUST,4.9,y+1.24,-60.6,.14,.14,.14);
 // the third landing: two posts and a board, and the dark behind the rope until the stair is open
 g=part('landing');G.shut=G.bit(g,GB,0x120f16,-30.4,y+1.5,-17.4,.12,3.4,2.6);G.seal=G.bit(g,GB,0x2b2a3d,-79.6,-38.5,-42,1.2,3.4,2.6);for(const z of[-16,-18.8])G.bit(g,GU,WOOD,-28.8,y+.7,z,.18,1.4,.18);G.bit(g,GB,WOOD,-28.7,y+1.9,-16,.08,.5,.9);
 G.rope=G.bit(g,GB,0xb79a62,-28.8,y+1.05,-17.4,.07,.07,2.7);
 // the far bank: the fallen cypress and the scrap of cloth
 g=part('bank');G.bit(g,GC,WOOD,-20.4,y+.5,-54,.45,7.5,.45,PI/2,0,.35);for(let i=0;i<4;i++)G.bit(g,GC,WOOD,-20.2+i*.15,y+1,-56.2+i*1.4,.09,1.5,.09,.5,0,i&1?.8:-.7);G.bit(g,GB,0x4f78c8,-19.5,y+1.35,-54.6,.3,.22,.03,.2,.4,0);
 // the footing of the Tower in the river's bed: courses of great blocks across the back of the Deep Roar, a low gap where the water comes out
 G.dig(part('stair'));
 g=part('footing');const w=CAVES[1].y,C=[0x8f8a80,0x9a958a,0x86817a].map(c=>{const m=new THREE.InstancedMesh(GB,G.lam(c),30);m.count=0;m.frustumCulled=false;g.add(m);return m}),M4=new THREE.Matrix4,bl=(x,yy,k)=>{const m=C[k%3];if(m.count<30)m.setMatrixAt(m.count++,M4.makeScale(3.86,1.44,1.6).setPosition(x,yy,-62.6+(k%2)*.12))};let k=0;
 for(let r=0;r<8;r++)for(let i=0;i<8;i++){const x=-113+i*4+(r&1)*2;if(r<2&&x>-106&&x<-94)continue;bl(x,w+.75+r*1.5,k++)}G.bit(g,GB,new THREE.MeshBasicMaterial({color:0xcfeaf2}),-100,w+.9,-61.9,7.6,1.7,.2)},
tick(){const below=PL.y<-8;if(!G.root){if(!below)return;G.make()}G.root.visible=below;if(G.rope){const o=!!M.flag('mq08.open');G.rope.visible=G.shut.visible=G.seal.visible=!o;G.parts.stair.visible=o}},
// ---------- the stair below the third landing (Forest, 28 Dec 2026: "A stair they walk") ----------
// A passage from the Murmur's west wall down to the east wall of the Deep Roar: a small chamber behind the rope, then three flights with a turn between
// each. RUN is the middle line, [x, z, y] from point to point; every stretch runs along one axis. FLOOR is where a person can stand, from the same numbers.
RUN:[[-29,-17.4,-20],[-36,-17.4,-20],[-50.25,-17.4,-25.6],[-52.75,-17.4,-25.6],[-51.5,-18.65,-25.6],[-51.5,-40.75,-34],[-51.5,-43.25,-34],[-52.75,-42,-34],[-68,-42,-40],[-81,-42,-40]],
LINK:[[0,1],[1,2],[2,3],[4,5],[5,6],[7,8],[8,9]],HALF:1.25,FLOOR:null,
floors(){const R=G.RUN,w=G.HALF-.3,F=[{x0:-35.7,x1:-32.3,z0:-19.5,z1:-15.3,at:()=>-20}];
 for(const[a,b]of G.LINK){const p=R[a],q=R[b],X=p[0]!==q[0],n=X?0:1,l=q[n]-p[n],e=.35;   // each stretch laps a little into the next
  F.push({x0:Math.min(p[0],q[0])-(X?e:w),x1:Math.max(p[0],q[0])+(X?e:w),z0:Math.min(p[1],q[1])-(X?w:e),z1:Math.max(p[1],q[1])+(X?w:e),at:(x,z)=>p[2]+(q[2]-p[2])*clamp(((X?x:z)-p[n])/l,0,1)})}
 // the two turns are level squares, and nobody walks through their outer walls
 F[3].x0=R[3][0]+.3;F[5].z0=R[6][1]+.3;F[1].x1=-29;F[7].x0=-81;return G.FLOOR=F},
floor(x,z,t){if(x>-29||x<-81||z>-15||z<-44||!M.flag('mq08.open'))return;for(const f of G.FLOOR||G.floors())if(x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1)t(f.at(x,z))},
inside:p=>p.y<-15&&p.x<-30&&p.x>-80&&p.z<-15&&p.z>-44,
// a doorway through each cave's end wall. Those walls are single boxes in the town's shared pool, so the box is shortened and the rest set beside it; no
// new box goes into the pool, because every one of those draws from the world's own stream of chance and would change every town
cut(){const m=new THREE.Matrix4,p=new THREE.Vector3,q=new THREE.Quaternion,s=new THREE.Vector3,c=new THREE.Color,h=G.HALF;let n=0;
 for(const[wx,dz,y]of[[-30.95,-17.4,-20],[-79.05,-42,-40]]){
  for(let i=0;i<B.count;i++){B.getMatrixAt(i,m);m.decompose(p,q,s);if(Math.abs(p.x-wx)>.1||s.z<50||Math.abs(p.y-y-4)>.1)continue;
   B.getColorAt(i,c);const z0=p.z-s.z/2,z1=p.z+s.z/2,top=p.y+s.y/2,bit=(a,b,ya,yb)=>{const k=G.bit(scene,GB,c.getHex(),p.x,(ya+yb)/2,(a+b)/2,s.x,yb-ya,b-a);k.name='mainstory.wall'};
   bit(dz+h,z1,p.y-s.y/2,top);bit(dz-h,dz+h,y+3.1,top);bit(dz-h,dz+h,p.y-s.y/2,y-.02);
   s.z=dz-h-z0;p.z=(z0+dz-h)/2;B.setMatrixAt(i,m.compose(p,q,s));B.instanceMatrix.needsUpdate=true;n++;break}
  // loose rock and crystals that chance has set in the doorway
  for(const P of[B,S_,K,HC])if(P&&P.isInstancedMesh)for(let i=0;i<P.count;i++){P.getMatrixAt(i,m);m.decompose(p,q,s);if(Math.abs(p.x-wx)<3.6&&Math.abs(p.z-dz)<h+Math.min(1.6,s.z/2)&&p.y>y-1&&p.y<y+4&&s.x<4&&s.z<6&&s.y<4){P.setMatrixAt(i,m.compose(p,q,s.set(0,0,0)));P.instanceMatrix.needsUpdate=true}}}
 return n},
// the passage itself, in one instanced mesh. No lamp of its own is a real light: the glow is painted into the colours, so it costs the town nothing
dig(g){const R=G.RUN,h=G.HALF,N=620,im=new THREE.InstancedMesh(GB,new THREE.MeshBasicMaterial({color:0xffffff}),N),m=new THREE.Matrix4,q=new THREE.Quaternion,p=new THREE.Vector3,s=new THREE.Vector3,c=new THREE.Color,rock=new THREE.Color(0x4a4758),warm=new THREE.Color(0xd9a05c);
 im.setColorAt(0,c);im.count=0;   // in this order: the colours get as many places as count says when the first is set
 im.frustumCulled=false;im.name='mainstory.stair';g.add(im);const L=[],hash=k=>{const v=Math.sin(k*127.1+3.7)*43758.5453;return v-Math.floor(v)};
 const lamp=(x,y,z,nx,nz)=>{L.push([x,y,z]);G.bit(g,GB,0xb58a3c,x+nx*.2,y-.12,z+nz*.2,.1+Math.abs(nx)*.3,.06,.1+Math.abs(nz)*.3);G.bit(g,GK,new THREE.MeshBasicMaterial({color:0xffc46a}),x,y+.12,z,.17,.24,.17)};
 lamp(-34,-17.9,-19.7,0,-1);for(const x of[-40,-48.6])lamp(x,-17.8-(x+36)*-.393,-16.4,0,1);for(const z of[-24,-31.5,-39])lamp(-52.5,-23.4+(z+18.65)*.38,z,-1,0);for(const x of[-57,-65,-73])lamp(x,x>-68?-31.8+(x+52.75)*.393:-37.8,-41,0,1);
 const put=(x,y,z,a,b,d,k)=>{if(im.count>=N)return;let l=0;for(const o of L)l=Math.max(l,1/(1+.16*((x-o[0])**2+(y-o[1])**2+(z-o[2])**2)));c.copy(rock).multiplyScalar(k*(.86+.28*hash(im.count))).lerp(warm,l*.42*k);im.setColorAt(im.count,c);im.setMatrixAt(im.count++,m.compose(p.set(x,y,z),q,s.set(a,b,d)))};
 for(const[a,b]of G.LINK){const u=R[a],v=R[b],X=u[0]!==v[0],n=X?0:1,len=Math.abs(v[n]-u[n]),dir=Math.sign(v[n]-u[n]),f=X?u[1]:u[0],drop=u[2]-v[2],turn=a===2?1:a===5?2:0,cells=Math.max(1,Math.round(len));
  for(let i=0;i<cells;i++){const w=len/cells,t=u[n]+dir*w*(i+.5),y=u[2]-drop*(i+.5)/cells,room=a===0&&t<-32&&t>-36.2;
   for(const e of[-1,1]){if(turn===1&&e<0||turn===2&&e<0||room)continue;const o=f+e*(h+.4+.12*hash(i*7+e+a*31));put(X?t:o,y+1.4,X?o:t,X?w+.06:.8,4.4+drop/cells,X?.8:w+.06,.8)}
   put(X?t:f,y+3.55+.15*hash(i+a*17),X?f:t,X?w+.06:2*h+.9,.9+drop/cells,X?2*h+.9:w+.06,.5);if(!drop)put(X?t:f,y-.25,X?f:t,X?w+.02:2*h+.2,.5,X?2*h+.2:w+.02,1.05)}
  if(drop){const k=Math.round(drop/.2);for(let i=0;i<k;i++){const w=len/k,t=u[n]+dir*w*(i+.5),y=u[2]-drop*(i+.5)/k;put(X?t:f,y-.3,X?f:t,X?w+.02:2*h+.2,.6,X?2*h+.2:w+.02,i&1?1.25:1.1)}}
  // the wall on the right hand sweats all the way down
  if(!turn&&a)for(let i=0;i<len/1.7;i++){const t=u[n]+dir*(i*1.7+hash(i+a*5)),y=u[2]-drop*Math.min(1,Math.abs(t-u[n])/len),e=X?-1:1;G.bit(g,GB,G.wet||(G.wet=new THREE.MeshBasicMaterial({color:0x7cc4d6,transparent:true,opacity:.26,depthWrite:false})),X?t:f+e*(h-.02),y+1.1+.4*hash(i),X?f+e*(h-.02):t,X?.12+.2*hash(i*3):.03,1.6+hash(i*9),X?.03:.12+.2*hash(i*3))}}
 // the chamber behind the rope is wider than the stair, and the turns need their end walls
 for(const e of[-1,1]){put(-34,-18.6,-17.4+e*2.75,4.6,4.4,.8,.8);for(const x of[-32,-36.1])put(x,-18.6,-17.4+e*1.85,.5,4.4,1.2,.75);put(-34,-20.25,-17.4+e*1.8,4,.5,1.4,1);put(-34,-16.4,-17.4+e*1.9,4.6,.9,1.6,.5)}
 put(-53.15,-24.2,-17.4,.8,4.4,3.4,.8);put(-51.5,-32.6,-43.65,3.4,4.4,.8,.8);
 im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;return im},
// ---------- the crown room, on the Tower's ground floor ----------
// what stands in it, for ENTER (the walls, floor, lamps' light and door are ENTER's): the Queen's chair on a step at the back wall, her four trunks,
// a table for the court's reading, and what the builders have not taken away yet. The pack's own furniture where it is loaded, plain boxes otherwise.
court(rm){const C=INTERIORS2.CAT,x=(rm.x0+rm.x1)/2,z0=rm.z0+ENTER.T,w=(rm.x1-rm.x0)/2-ENTER.T,z1=rm.z1-ENTER.T,items=[],blocks=[];
 const put=(k,px,pz,ry,py)=>{const e=C[k],t=Math.abs(Math.sin(ry||0))>.7,a=t?e.d:e.w,b=t?e.w:e.d;items.push({key:k,id:e.id,x:px,y:rm.y+(py||0),z:pz,ry:(ry||0)+e.f,h:e.h,fb:{w:e.w,d:e.d,h:e.h},role:e.r});if(e.r==='f')blocks.push({x0:px-a/2,x1:px+a/2,z0:pz-b/2,z1:pz+b/2})};
 const make=f=>items.push({key:'court',x,y:rm.y,z:z0,make:()=>{const g=new THREE.Group;f(g);return g}}),wall=(px,pz,a,b)=>blocks.push({x0:px-a/2,x1:px+a/2,z0:pz-b/2,z1:pz+b/2});
 make(g=>{G.bit(g,GB,0xb9b0a0,x,rm.y+.06,z0+.62,2.1,.12,1.24);G.bit(g,GB,0x2f3f78,x,rm.y+.012,(z0+z1)/2+.6,1.5,.024,z1-z0-1.7);G.bit(g,GB,0xd9b25a,x-.7,rm.y+.014,(z0+z1)/2+.6,.06,.024,z1-z0-1.7);G.bit(g,GB,0xd9b25a,x+.7,rm.y+.014,(z0+z1)/2+.6,.06,.024,z1-z0-1.7);
  G.bit(g,GB,0x2f3f78,x,rm.y+1.75,z0+.05,1.5,1.9,.04);G.bit(g,GB,0xd9b25a,x,rm.y+2.72,z0+.06,1.7,.08,.08);G.bit(g,GB,0xe4e8f4,x,rm.y+1.95,z0+.08,.42,.42,.02,0,0,PI/4)});
 wall(x,z0+.62,2.1,1.24);put('throne',x,z0+.62,0,.12);put('lamp_m1',x-1.75,z0+.55);put('lamp_m1',x+1.75,z0+.55);
 for(const s of[-1,1])for(const i of[0,1])put('chest_m',x+s*(w-.32),z0+1.7+i*1.15,PI/2);
 put('table_m',x-w+.42,z1-1.5,PI/2);put('scroll',x-w+.42,z1-1.7,.3,C.table_m.h);put('candle',x-w+.4,z1-1.15,0,C.table_m.h);
 make(g=>{for(let i=0;i<5;i++)for(let k=0;k<3-(i>>1);k++)G.bit(g,GB,[0xe9e1d0,0xdcd2bb,0xd9cfb8][(i+k)%3],x+w-.35-(i&1)*.06,rm.y+.12+k*.23,z1-.95-i*.36,.5,.21,.33);
  for(const s of[-1,1])G.bit(g,GB,0x6a5138,x+w-.75+s*.22,rm.y+1.35,z1-.3,.07,2.75,.07,-.12);for(let i=0;i<7;i++)G.bit(g,GB,0x6a5138,x+w-.75,rm.y+.35+i*.36,z1-.2-i*.043,.44,.05,.06)});
 wall(x+w-.38,z1-1.65,.62,1.85);wall(x+w-.75,z1-.3,.6,.5);
 if(G.charter()==='open')make(g=>{G.bit(g,GB,new THREE.MeshBasicMaterial({color:0x8fdcf0}),x,rm.y+.03,z0+1.45,2*w,.05,.3)});   // the river has come up into its own house
 return{items,blocks,reach:1,dropped:0}},
// ---------- after the Great Reading: what the chosen Charter leaves in the town, set again on every load ----------
charter:()=>['crowned','open','stair'].find(k=>M.has('mq10')&&M.flag('mq10.'+k))||null,
done(id){if(id==='mq10'){if(M.flag('mq10.bill')){M.word('due',String(G.price()));G.pay()}G.load()}},
// the Long Stair is the ending that costs coin (Forest, 28 Dec 2026: "Add the price"): three days of the town's wages, to the nearest ring, fixed the
// first time the Queen names it. It leaves the town for lowland iron and engineers, each dawn, out of what lies idle: the Tower Fund past a week of its
// crew, and a quarter of what the Crown Chest holds past eight days of its payroll (the reserve the Chest keeps elsewhere, causes.py). So it can be slow,
// but it never takes a wage or a loaf. A town that chose before there was a price has no 'mq10.bill' flag and is never charged
price(){const w=+M.word('price');if(w)return w;const l=EC&&EC.last&&EC.last.wages||0,n=Math.max(10,Math.round(Math.max(l,agents.length*60)*3/(100*DR)))*100*DR;M.word('price',String(n));return n},
due:()=>+M.word('due')||0,
pay(){let d=G.due();if(!d||!EC)return;const was=d,crew=7*(7*BAND.builder+2*BAND.porter)*DR+600*EC.P.brick*DR,res=8*ecPayroll()*DR;
 d-=sink(EC.tower,clamp(EC.tower.v-crew,0,d));d-=sink(EC.chest,clamp((EC.chest.v-res)*.25,0,d));d=Math.max(0,Math.round(d));
 M.word('due',d?String(d):'');if(was!==d&&!d)log(`Day ${day}: the last of the weir and the bridge is paid.`)},
load(){const k=G.charter();
 // the river itself: Swift and Torrent come a tenth more often over an open footing, a tenth less over a sealed one
 window.__MSflow=k==='open'?.04:k==='crowned'?-.04:0;
 if(G.top){scene.remove(G.top);G.top=null}if(!k)return;
 try{if(!G.said&&window.__BARK&&__BARK.S&&__BARK.S.items){G.said=1;const like=__BARK.S.items.find(x=>x.g&&TX.after&&/day/.test(String(x.g)))||__BARK.S.items[0];for(const t of TX.after[k])__BARK.S.items.push({t,g:like.g,own:0})}}catch(e){}
 G.crown(k)},
// one new thing at the Tower: a brass sun ring over it, the river standing up in its base, or a weir and a bridge beside it
crown(k){const L=crown();if(!L)return;const g=G.top=new THREE.Group;scene.add(g);const BR=0xb58a3c;G.topL=L;
 if(k==='crowned'){G.ring=new THREE.Group;g.add(G.ring);const t=new THREE.Mesh(new THREE.TorusGeometry(2.1,.16,8,32),G.lam(BR));G.ring.add(t);for(let i=0;i<8;i++){const a=i*PI/4;G.bit(G.ring,GB,BR,Math.cos(a)*2.55,Math.sin(a)*2.55,0,.7,.12,.12,0,0,a)}G.bit(G.ring,GU,BR,0,-3,0,.14,1.8,.14);G.raise()}
 else if(k==='open'){const w=new THREE.MeshBasicMaterial({color:0x8fdcf0,transparent:true,opacity:.42,depthWrite:false});G.bit(g,GC,w,L.x,L.y+1.5,L.z,4.95,3,4.95);G.bit(g,GC,w,L.x,L.y+.12,L.z,6.4,.12,6.4);for(let i=0;i<4;i++){const a=i*PI/2+PI/4;G.bit(g,GB,0x9a958a,L.x+Math.cos(a)*6.9,L.y+.35,L.z+Math.sin(a)*6.9,1.6,.7,1,0,-a+.3,0)}}
 else{const x=L.x+10.5,w=new THREE.MeshLambertMaterial({color:0x4aa6bd,transparent:true,opacity:.85});for(let i=0;i<9;i++){const z=L.z-12+i*3;G.bit(g,GB,w,x,hAt(x,z)+.1,z,2.6,.16,3.3)}
  for(const s of[-1,1])G.bit(g,GB,0x8f8a80,x+s*1.6,hAt(x+s*1.6,L.z-11)+.7,L.z-11,.7,1.6,1);G.bit(g,GB,0x6a5138,x,hAt(x,L.z-11)+.9,L.z-11,2.6,.9,.2);
  const by=Math.max(hAt(x-3,L.z),hAt(x+3,L.z));for(let i=0;i<9;i++){const u=(i-4)/4,h=1.15*(1-u*u);G.bit(g,GB,0x9a958a,x+u*3.4,by+.12+h,L.z,.95,.24,2.4,0,0,-u*.55)}for(const s of[-1,1])for(let i=0;i<5;i++){const u=(i-2)/2.4;G.bit(g,GB,0x6a5138,x+u*3.4,by+.75+1.15*(1-u*u),L.z+s*1.1,.12,1,.12)}}},
// the ring stands on whatever is built so far
raise(){if(!G.ring||!G.topL)return;const L=G.topL;let y=L.y;for(let i=0;i<Math.min(L.done?L.ps.length:L.placed,L.ps.length);i++)y=Math.max(y,L.ps[i].y+L.ps[i].sy/2);G.ring.position.set(L.x,y+4.7,L.z)}
}
