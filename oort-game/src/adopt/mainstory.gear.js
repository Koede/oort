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
 g=part('ledge');G.bit(g,GB,0x14121c,3,y+1.7,-62.9,3.2,3.4,.3);for(let i=0;i<5;i++)G.bit(g,GB,IRON,1.7+i*.65,y+1.7,-62.7,.09,3.4,.09);G.bit(g,GU,IRON,4.9,y+.6,-60.6,.16,1.2,.16);G.bit(g,GS,RUST,4.9,y+1.24,-60.6,.14,.14,.14)},
tick(){const below=PL.y<-8;if(!G.root){if(!below)return;G.make()}G.root.visible=below}
}