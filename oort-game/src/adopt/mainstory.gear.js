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
 // the third landing: two posts and a board where the rope was
 g=part('landing');G.bit(g,GB,0x120f16,-29.45,y+1.8,-17.4,.12,3.6,2.4);for(const z of[-16,-18.8])G.bit(g,GU,WOOD,-28.8,y+.7,z,.18,1.4,.18);G.bit(g,GB,WOOD,-28.7,y+1.9,-16,.08,.5,.9);
 G.rope=G.bit(g,GB,0xb79a62,-28.8,y+1.05,-17.4,.07,.07,2.7);
 // the far bank: the fallen cypress and the scrap of cloth
 g=part('bank');G.bit(g,GC,WOOD,-20.4,y+.5,-54,.45,7.5,.45,PI/2,0,.35);for(let i=0;i<4;i++)G.bit(g,GC,WOOD,-20.2+i*.15,y+1,-56.2+i*1.4,.09,1.5,.09,.5,0,i&1?.8:-.7);G.bit(g,GB,0x4f78c8,-19.5,y+1.35,-54.6,.3,.22,.03,.2,.4,0);
 // the footing of the Tower in the river's bed: courses of great blocks across the back of the Deep Roar, a low gap where the water comes out
 g=part('footing');const w=CAVES[1].y,C=[0x8f8a80,0x9a958a,0x86817a].map(c=>{const m=new THREE.InstancedMesh(GB,G.lam(c),30);m.count=0;m.frustumCulled=false;g.add(m);return m}),M4=new THREE.Matrix4,bl=(x,yy,k)=>{const m=C[k%3];if(m.count<30)m.setMatrixAt(m.count++,M4.makeScale(3.86,1.44,1.6).setPosition(x,yy,-62.6+(k%2)*.12))};let k=0;
 for(let r=0;r<8;r++)for(let i=0;i<8;i++){const x=-113+i*4+(r&1)*2;if(r<2&&x>-106&&x<-94)continue;bl(x,w+.75+r*1.5,k++)}G.bit(g,GB,new THREE.MeshBasicMaterial({color:0xcfeaf2}),-100,w+.9,-61.9,7.6,1.7,.2)},
tick(){const below=PL.y<-8;if(!G.root){if(!below)return;G.make()}G.root.visible=below;if(G.rope)G.rope.visible=!M.flag('mq08.open')},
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
done(id){if(id==='mq10')G.load()},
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
