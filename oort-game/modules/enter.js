// enter.js - make finished houses, shops and towers enterable (door, interior room, entry flow, collision).
// No day numbers, no globals besides `ENTER` (module.exports under node). Inline it in the game closure after interiors.js.
// Design: the town's buildings are solid masses (rotated bricks, AABB collider L.b), so an interior is NOT cut into the building.
// Walking into the door fades out, builds ONE small furnished room in a pocket far below the town (origin.y), puts the player at its door,
// and walking back out of that door fades out, disposes the room and puts the player on the doorstep. One room exists at a time.
// Pure parts (node-testable): doorOf, collidersFor, zone, kindOf, roomFor, shell, layout, make (state machine, talks to the game through hooks).
// THREE part: ENTER.build(THREE, shell, items, opts) makes the meshes; it shares one box geometry and one material per colour.
// Heading convention: forward = (sin h, cos h), the same as a lot's `rot` (L.rot points from the building to the road, i.e. out of its door).
const ENTER=(function(){
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,T=.4,WH=2.9,DW=1.4;
const LIME=[0xe9e1d0,0xdcd2bb,0xd9cfb8],FLOOR=0x7a5c3c,BEAM=0x4a3a28,TRIM=0x9a948c;
// ---------- the door of a lot (world metres) ----------
// blueprint() (base.html) puts a hall/dome door at local (0, hd-.2) and a tower door at local (0, r), facing local +z, and A() maps
// local (x,z) to world (L.x + x*cr + z*sr, L.z - x*sr + z*cr) with cr=cos(rot), sr=sin(rot). So the outward normal is (sr, cr).
// A lot may carry its own `door:{x,z,nx,nz}` (bazaar and business threads), which wins.
function dims(L){ // half sizes of the footprint and its shape: {round,r} or {hw,hd}
 const s=L.shape;if(L.fp)return L.fp;
 if(s&&s[0]===0)return{round:0,hw:s[1]-.95,hd:s[2]-.95};
 if(s&&s[0]===1)return{round:1,r:s[1]-.95};
 return{round:0,hw:3,hd:3}}
function doorOf(L){
 if(L.door&&L.door.nx!=null){const d=L.door;return{x:d.x,z:d.z,nx:d.nx,nz:d.nz,h:Math.atan2(d.nx,d.nz),w:d.w||DW}}
 const rot=L.rot||0,sr=Math.sin(rot),cr=Math.cos(rot),D=dims(L),dist=D.round?D.r:D.hd-.2;
 return{x:L.x+dist*sr,z:L.z+dist*cr,nx:sr,nz:cr,h:rot,w:DW}}
// ---------- colliders: a rotated footprint as thin axis-aligned strips (blk has no rotated boxes) ----------
// Conservative (strips lie inside the footprint + pad), so the player can always reach the door. Replaces L.b if the glue wants to.
function collidersFor(L,o){o=o||{};const strip=o.strip||.5,pad=o.pad==null?.2:o.pad,D=dims(L),rot=L.rot||0,cr=Math.cos(rot),sr=Math.sin(rot),out=[];
 let lo,hi,xa,xb;
 if(D.round){const r=D.r+pad;xa=L.x-r;xb=L.x+r;const h=x=>{const q=r*r-(x-L.x)*(x-L.x);return q>0?Math.sqrt(q):0};lo=x=>L.z-h(x);hi=x=>L.z+h(x)}
 else{const a=D.hw+pad,b=D.hd+pad,P=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z])=>[L.x+x*cr+z*sr,L.z-x*sr+z*cr]);
  xa=Math.min(...P.map(p=>p[0]));xb=Math.max(...P.map(p=>p[0]));
  const rng=x=>{let l=1e9,u=-1e9;for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4];if(Math.abs(q[0]-p[0])<1e-9){if(Math.abs(x-p[0])<1e-9){l=Math.min(l,p[1],q[1]);u=Math.max(u,p[1],q[1])}continue}
    const t=(x-p[0])/(q[0]-p[0]);if(t>=-1e-9&&t<=1+1e-9){const z=p[1]+t*(q[1]-p[1]);l=Math.min(l,z);u=Math.max(u,z)}}return[l,u]};
  lo=x=>rng(clamp(x,xa+1e-6,xb-1e-6))[0];hi=x=>rng(clamp(x,xa+1e-6,xb-1e-6))[1]}
 for(let x=xa;x<xb-.05;x+=strip){const x1=Math.min(x+strip,xb),l=Math.max(lo(x),lo(x1)),u=Math.min(hi(x),hi(x1));if(u-l>.15)out.push({x0:x,x1,z0:l,z1:u,off:false,enter:1})}
 return out}
// ---------- the doorstep trigger ----------
// P sits just outside the door; if the old AABB L.b still blocks the way (rotated halls), P moves out to where the AABB ends.
function zone(L,o){o=o||{};const d=doorOf(L),b=o.blk||null;let t=.5;
 if(b)for(t=.1;t<6;t+=.1){const x=d.x+d.nx*t,z=d.z+d.nz*t;if(x<b.x0-.01||x>b.x1+.01||z<b.z0-.01||z>b.z1+.01)break}
 const r=o.r||1.0,e=b?.45:0;return{x:d.x+d.nx*(t+e),z:d.z+d.nz*(t+e),r,nx:d.nx,nz:d.nz,h:d.h,door:d,out:t}}
// where the player stands after leaving: past the trigger so it does not fire again at once
const outSpot=(L,o)=>{const z=zone(L,o);return{x:z.x+z.nx*(z.r+.35),z:z.z+z.nz*(z.r+.35),h:Math.atan2(z.nx,z.nz)}};
// ---------- what kind of room ----------
const NAMEKIND=[['bakery','bakery'],['baker','bakery'],['smith','smithy'],['forge','smithy'],['fish','fishmonger'],['grocer','grocer'],['market','grocer'],['tavern','tavern'],['inn','tavern'],['granary','granary'],['stable','stable'],['mason','mason'],['workshop','mason'],['sawyer','mason'],
 ['sanctuary','temple'],['temple','temple'],['dream well','seer'],['bathhouse','house'],['observatory','seer'],['aviary','seer'],['tower','seer'],['scriptorium','office'],['hall','office'],['house','house'],['villa','villa'],['cottage','cottage'],['seer','seer']];
function kindOf(L,I){I=I||(typeof INTERIORS!=='undefined'?INTERIORS:null);const ok=k=>!I||!I.kinds||I.kinds.indexOf(k)>=0;
 for(const f of[L.biz,L.interior,L.trade,L.job]){if(f){const s=String(f).toLowerCase();for(const[w,k]of NAMEKIND)if(s.includes(w)&&ok(k))return k;if(I&&I.kindFor){const k=I.kindFor({type:s});if(k)return k}}}
 const n=String(L.name||'').toLowerCase();for(const[w,k]of NAMEKIND)if(n.includes(w)&&ok(k))return k;
 return L.kind==='dome'?'temple':L.kind==='tower'||L.kind==='great'?'seer':'house'}
const lotKey=L=>L.eid||L.id||((L.name||L.kind||'lot')+'|'+Math.round(L.x)+','+Math.round(L.z));
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
// ---------- the room box in the pocket ----------
// Outer box (walls inside it) is centred on origin; the door is in the SOUTH wall (z1), the same convention as INTERIORS.furnish.
function roomFor(L,o){o=o||{};const org=o.origin||{x:0,y:-120,z:0},I=o.INTERIORS||(typeof INTERIORS!=='undefined'?INTERIORS:null),kind=kindOf(L,I),D=dims(L);
 let W=D.round?D.r*1.8:D.hw*2,Dp=D.round?D.r*1.8:D.hd*2;
 const big={tavern:1.2,granary:1.25,stable:1.2,temple:1.2,villa:1.1,bakery:1.05,smithy:1.05}[kind]||1;
 W=clamp(Math.round(W*big*2)/2,5,10);Dp=clamp(Math.round(Dp*big*2)/2,5,9);
 const x0=org.x-W/2,x1=org.x+W/2,z0=org.z-Dp/2,z1=org.z+Dp/2,y=org.y+.1,c=org.x;
 const seed=I&&I.seedOf?I.seedOf(lotKey(L),L.x,L.z):hash(lotKey(L));
 return{paint:L.paint,kind,x0,x1,z0,z1,y,door:{side:'S',c,w:DW},seed,key:lotKey(L),W,D:Dp,up:!!(L.upDoor&&L.upDoor.nx!=null)}}
// ---------- walls, floor, ceiling, door gap, lights (data only) ----------
function shell(room){const{x0,x1,z0,z1,y,door}=room,c=door.c,dz0=c-DW/2,dz1=c+DW/2,p=[],col=[],box=(a,b,y0,y1,c0,c1,color,role)=>p.push({x0:a,x1:b,y0:y+y0,y1:y+y1,z0:c0,z1:c1,col:color,role:role||'wall'});
 const wc=room.wallCol||LIME[2];
 const UP=room.up?{z0:z0+T+.35,z1:z0+T+1.45}:null;
 if(UP){box(x0,x0+T,-.1,WH,z0,UP.z0,wc);box(x0,x0+T,-.1,WH,UP.z1,z1,wc);box(x0,x0+T,2.25,WH,UP.z0,UP.z1,wc);upStair(box,room,UP)}else box(x0,x0+T,-.1,WH,z0,z1,wc);box(x1-T,x1,-.1,WH,z0,z1,wc);box(x0+T,x1-T,-.1,WH,z0,z0+T,wc);
 box(x0+T,dz0,-.1,WH,z1-T,z1,wc);box(dz1,x1-T,-.1,WH,z1-T,z1,wc);box(dz0,dz1,2.25,WH,z1-T,z1,wc);
 box(dz0-.14,dz0,-.1,2.3,z1-T,z1+.04,TRIM,'trim');box(dz1,dz1+.14,-.1,2.3,z1-T,z1+.04,TRIM,'trim');box(dz0-.14,dz1+.14,2.25,2.42,z1-T,z1+.04,TRIM,'trim');
 box(x0+T,x1-T,-.1,0,z0+T,z1-T,room.floorCol||FLOOR,'floor');box(x0+T,x1-T,WH-.12,WH,z0+T,z1-T,FLOOR,'ceil');
 for(let x=x0+1.4;x<x1-.9;x+=1.8)box(x-.12,x+.12,WH-.3,WH-.1,z0+T,z1-T,BEAM,'beam');
 box(x0+T,x1-T,0,.12,z0+T,z0+T+.03,TRIM,'trim'); // skirting hint on the back wall
 // daylight through the door: a bright panel just outside the gap, so the doorway is not a hole into the void
 box(dz0,dz1,0,2.25,z1+.35,z1+.4,0xfff3d0,'daylight');
 // windows: glowing panes in the back wall and side walls (role 'window': glue may tint by hour)
 const wz=(z0+z1)/2;for(const wx of[x0+W(room)*.28,x1-W(room)*.28])box(wx-.4,wx+.4,1.1,1.9,z0+T-.01,z0+T+.02,0xfff0c8,'window');
 for(const sx of[x0+T,x1-T])box(sx-.03,sx+.03,1.1,1.9,wz-.4,wz+.4,0xfff0c8,'window');
 // colliders: wall rects with the door gap (floor never blocks)
 if(UP)col.push({x0,x1:x0+T,z0,z1:UP.z0},{x0,x1:x0+T,z0:UP.z1,z1});else col.push({x0,x1:x0+T,z0,z1});col.push({x0:x1-T,x1,z0,z1},{x0,x1,z0,z1:z0+T},{x0,x1:dz0,z0:z1-T,z1},{x0:dz1,x1,z0:z1-T,z1});
 const lights=[{x:c,y:y+2.2,z:(z0+z1)/2,color:0xffd9a0,i:.8,d:10}];
 if(/bakery|smithy|tavern/.test(room.kind))lights.push({x:x0+T+.8,y:y+.9,z:wz,color:0xff9a40,i:.9,d:7});
 return{parts:p,colliders:col.map(b=>({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,off:false,enter:1})),lights,
  bounds:{x0:x0+T+.3,x1:x1-T-.3,z0:z0+T+.3,z1:z1-T-.3},gap:{x0:dz0+.2,x1:dz1-.2},floor:y,
  spawn:{x:c,y,z:z1-T-1.0,h:PI},exit:{x0:dz0+.05,x1:dz1-.05,z0:z1-T-.5,z1:z1+1},
  up:UP?{z0:UP.z0,z1:UP.z1,x0,spawn:{x:x0+T+.95,y,z:(UP.z0+UP.z1)/2,h:PI/2},exit:{x0:x0-1.2,x1:x0+T+.12,z0:UP.z0+.1,z1:UP.z1-.1},apron:{x0:x0+T,x1:x0+T+1.5,z0:UP.z0-.25,z1:UP.z1+.25}}:null}}
// the stair up to the balcony door (lots with L.upDoor): six timber treads rising west beyond a doorway in the west wall, a stair well and a lamp at the top
function upStair(box,room,U){const x0=room.x0;for(let i=0;i<6;i++)box(x0-.32*(i+1),x0-.32*i,-.1,.36*(i+1),U.z0,U.z1,i%2?0x6b4a30:0x7a5636,'stair');
 for(const z of[U.z0-.08,U.z1+.08])box(x0-2.1,x0,-.1,WH+.6,z-.06,z+.06,LIME[1],'wall');box(x0-2.1,x0,WH+.6,WH+.7,U.z0-.14,U.z1+.14,BEAM,'beam');
 box(x0-2.2,x0-2.1,1.9,WH+.6,U.z0,U.z1,0xfff3d0,'daylight');box(x0-.14,x0+.02,-.1,2.3,U.z0-.14,U.z0,TRIM,'trim');box(x0-.14,x0+.02,-.1,2.3,U.z1,U.z1+.14,TRIM,'trim');box(x0-.14,x0+.02,2.25,2.42,U.z0-.14,U.z1+.14,TRIM,'trim')}
const W=r=>r.x1-r.x0;
// where the shopkeeper or householder stands: the walkable spot nearest the back wall's middle (a .3 m body clear of furniture), facing the door.
// Business kinds only get a keeper when asked (opts.keeper); a house keeper is the resident. Returns {x,y,z,h} or null.
function keeperSpot(room,sh,lay){const b=sh.bounds,g=sh.gap;let best=null,bd=1e9;
 for(let x=b.x0;x<=b.x1;x+=.2)for(let z=b.z0;z<=b.z1-1.2;z+=.2){if(lay.blocks.some(q=>x>q.x0-.3&&x<q.x1+.3&&z>q.z0-.3&&z<q.z1+.3))continue;
  const d=Math.hypot(x-room.door.c,z-(b.z0+.6))+(Math.abs(x-room.door.c)<.5&&z>b.z1-2?3:0);if(d<bd){bd=d;best={x,y:sh.floor,z,h:0}}}
 return best}
// window and doorway colours by hour (0..24): warm gold at dusk, cool blue at night, pale white by day. Call each hour or when the hour changes.
function tint(group,hour){const h=((hour%24)+24)%24,day=h>=7&&h<17,dusk=(h>=17&&h<20)||(h>=5&&h<7),c=day?0xfff0c8:dusk?0xffb866:0x5a7ab0,d=day?0xfff3d0:dusk?0xff9a50:0x1c2a48;
 group.traverse(n=>{const r=n.userData&&n.userData.role;if(r==='window'&&n.material&&n.material.color)n.material=tint.mat(c);else if(r==='daylight'&&n.material&&n.material.color)n.material=tint.mat(d)})}
const tm={};tint.mat=c=>tm[c]||(tm[c]=new(tint.THREE.MeshBasicMaterial)({color:c}));tint.THREE=null; // glue: ENTER.tint.THREE=THREE once
// ---------- furniture for the room: furnish() from interiors.js, laid on the pocket box ----------
const memo=new Map();
// walkability from the door, on a .2 m grid with a .25 m body, counting only the floor inside the room. furnish() floods with its own body size and
// door apron, and can still leave a whole end of a narrow room cut off by a line of tables and chairs, so enter.js checks again with the real walls.
function reachOf(room,sh,blocks){const g=.2,x0=room.x0+T,x1=room.x1-T,z0=room.z0+T,z1=room.z1-T,nx=Math.ceil((x1-x0)/g),nz=Math.ceil((z1-z0)/g),bl=new Uint8Array(nx*nz),pad=.25;
 for(const b of blocks){for(let i=Math.max(0,((b.x0-pad-x0)/g)|0);i<=Math.min(nx-1,((b.x1+pad-x0)/g)|0);i++)for(let j=Math.max(0,((b.z0-pad-z0)/g)|0);j<=Math.min(nz-1,((b.z1+pad-z0)/g)|0);j++){const x=x0+(i+.5)*g,z=z0+(j+.5)*g;if(x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad)bl[j*nx+i]=1}}
 // the body cannot touch a wall: cells within .25 of the walls are not walkable, except at the door end
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*g,z=z0+(j+.5)*g;if(x<x0+pad||x>x1-pad||z<z0+pad)bl[j*nx+i]=1}
 const si=clamp(Math.floor((sh.spawn.x-x0)/g),0,nx-1),sj=nz-1;let sj2=sj;while(sj2>0&&bl[sj2*nx+si])sj2--;
 let free=0;for(let k=0;k<bl.length;k++)if(!bl[k])free++;if(!free||bl[sj2*nx+si])return 0;
 const seen=new Uint8Array(nx*nz),st=[sj2*nx+si];seen[st[0]]=1;let n=0;
 while(st.length){const c=st.pop();n++;const i=c%nx,j=c/nx|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const A=i+a,B=j+b;if(A<0||B<0||A>=nx||B>=nz)continue;const k=B*nx+A;if(!seen[k]&&!bl[k]){seen[k]=1;st.push(k)}}}
 return n/free}
const DROPFIRST={chair:0,stool:0,sack:1,bucket:1,crate:1,barrel:2,crates:2,cabinet:3,chest:3,cart:3,lumber:3,stone:3,anvil:4,weaprack:4,lampfl:5,table:9,tablelong:9,tablesmall:9};
function layout(room,o){o=o||{};const I=o.INTERIORS||(typeof INTERIORS!=='undefined'?INTERIORS:null);if(!I)return{items:[],blocks:[],reach:1,dropped:0};
 const k=room.kind+'|'+room.seed+'|'+room.W+'|'+room.D+'|'+(o.private?1:0);let r=memo.get(k);
 if(!r){const f=I.furnish({kind:room.kind,x0:room.x0,x1:room.x1,z0:room.z0,z1:room.z1,y:room.y,door:room.door,seed:room.seed},{private:!!o.private,wallT:T}),
   sh=shell(room),C=I.catalogue,items=f.items.slice(),blocks=f.blocks.slice(),owner=b=>items.findIndex(it=>!it.top&&it.key&&C[it.key]&&!C[it.key].low&&it.x>=b.x0-.01&&it.x<=b.x1+.01&&it.z>=b.z0-.01&&it.z<=b.z1+.01);
  let reach=reachOf(room,sh,blocks),dropped=0;
  for(let n=0;reach<.92&&n<8&&blocks.length;n++){ // drop the block whose removal opens the most floor; chairs and stools go before tables
   let best=-1,bg=-1;for(let i=0;i<blocks.length;i++){const q=owner(blocks[i]),key=q>=0?items[q].key:'',v=reachOf(room,sh,blocks.filter((_,j)=>j!==i))-(DROPFIRST[key]||2)*.004;if(v>bg){bg=v;best=i}}
   const b=blocks.splice(best,1)[0],q=owner(b);if(q>=0){const was=items.splice(q,1)[0];if(/^table/.test(was.key))for(let i=items.length-1;i>=0;i--)if(items[i].top&&Math.abs(items[i].x-was.x)<1&&Math.abs(items[i].z-was.z)<1)items.splice(i,1)}
   dropped++;reach=reachOf(room,sh,blocks)}
  r={items,blocks,reach,dropped,furnishReach:f.reach};memo.set(k,r);if(memo.size>16)memo.delete(memo.keys().next().value)}
 return r}
function clearUp(lay,sh){if(!sh.up)return lay;const a=sh.up.apron,hit=(x0,x1,z0,z1)=>x1>a.x0&&x0<a.x1&&z1>a.z0&&z0<a.z1;
 const items=lay.items.filter(it=>{const f=it.fb||it,w=(f.w||.5)/2,d=(f.d||.5)/2,r=Math.max(w,d);return!hit(it.x-r,it.x+r,it.z-r,it.z+r)});
 return Object.assign({},lay,{items,blocks:lay.blocks.filter(b=>!hit(b.x0,b.x1,b.z0,b.z1))})}
// ---------- THREE meshes (built on entry, disposed on exit) ----------
const SH={geo:null,mats:{}};
function build(THREE,sh,items,o){o=o||{};const g=new THREE.Group;g.name='enter.room';
 const geo=SH.geo||(SH.geo=new THREE.BoxGeometry(1,1,1)),mat=(c,role)=>{const k=c+(role==='daylight'||role==='window'?'b':'l');return SH.mats[k]||(SH.mats[k]=(role==='daylight'||role==='window')?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshLambertMaterial({color:c}))};
 const meshes=[];
 for(const q of sh.parts){const m=new THREE.Mesh(geo,mat(q.col,q.role));m.scale.set(q.x1-q.x0,q.y1-q.y0,q.z1-q.z0);m.position.set((q.x0+q.x1)/2,(q.y0+q.y1)/2,(q.z0+q.z1)/2);m.userData.role=q.role;g.add(m);meshes.push(m)}
 const lights=[];if(o.lights!==false)for(const l of sh.lights){const pl=new THREE.PointLight(l.color,l.i,l.d,1.6);pl.position.set(l.x,l.y,l.z);g.add(pl);lights.push(pl)}
 // furniture: the glue's placer if given (CC0 / pack models), else a box of the fallback size
 const place=o.place||((it,grp)=>{const f=it.fb||it,w=f.w||.5,d=f.d||.5,h=f.h||.5,m=new THREE.Mesh(geo,mat(it.key==='rug'?0x2c3a6a:it.top?0xd9b25a:0x8a6a47,'l'));m.scale.set(w,h,d);m.position.set(it.x,it.y+h/2,it.z);m.rotation.y=it.ry||0;grp.add(m)});
 for(const it of items||[])place(it,g);
 return{group:g,lights,dispose(){if(g.parent)g.parent.remove(g);g.traverse(n=>{if(n.isLight&&n.dispose)n.dispose()});g.children.length=0}}}
// ---------- the entry flow ----------
// make(opts) -> session. The game calls session.update(dt,pl,vel,lots,keyE) every frame (cheap: one distance check per finished lot, only while outside).
// hooks (all optional): fade(a 0..1), prompt(text|null), sfx(name), teleport(x,y,z,h), onEnter({lot,room,shell,layout,key}), onExit({lot,key}),
// build(info)->{dispose()} (default: nothing; the glue builds meshes with ENTER.build), colliders(list,add:boolean) (glue pushes/removes them in blk).
function make(o){o=o||{};const org=o.origin||{x:0,y:-120,z:0},fade=o.fade||.35,hk=o.hooks||{},call=(n,...a)=>hk[n]&&hk[n](...a),mode=o.mode||'walk',
 S={state:'out',lot:null,key:null,room:null,sh:null,lay:null,t:0,cool:0,armed:true,armKey:null,pendingExit:0,view:null,prompt:null};
 const can=L=>L&&(L.done||L.openFloor)&&!L.noEnter&&!L.own&&(!o.skip||!o.skip(L));
 const setPrompt=t=>{if(t!==S.prompt){S.prompt=t;call('prompt',t)}};
 const begin=(L)=>{S.state='fadeout';S.t=0;S.target=L;setPrompt(null);call('sfx','door')};
 function doEnter(L){const room=roomFor(L,{origin:org,INTERIORS:o.INTERIORS}),sh=shell(room),lay=L.interiorLayout?L.interiorLayout(room,sh):clearUp(layout(room,{private:o.private,INTERIORS:o.INTERIORS}),sh); // a lot may furnish its own room (modules/civics.js)
  sh.keeper=keeperSpot(room,sh,lay);S.lot=L;S.key=room.key;S.room=room;S.sh=sh;S.lay=lay;S.out=outSpot(L,{blk:L.b&&L.b.enter?null:L.b});
  const cols=sh.colliders.concat(lay.blocks.map(b=>({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,off:false,enter:1})));S.cols=cols;
  S.view=call('build',{lot:L,room,shell:sh,layout:lay,key:room.key})||null;call('colliders',cols,true);
  const sp=S.via==='up'&&sh.up?sh.up.spawn:sh.spawn;S.via=null;call('teleport',sp.x,sp.y,sp.z,sp.h);call('onEnter',{lot:L,room,shell:sh,layout:lay,key:room.key})}
 function doExit(){const L=S.lot;call('colliders',S.cols,false);if(S.view&&S.view.dispose)S.view.dispose();S.view=null;
  const U=S.exitUp&&L&&L.upDoor;S.exitUp=false;const sp=U?{x:U.x+U.nx*1.15,y:U.y,z:U.z+U.nz*1.15,h:Math.atan2(U.nx,U.nz)}:S.out;call('teleport',sp.x,U?sp.y:null,sp.z,sp.h);call('onExit',{lot:L,key:S.key});S.armKey=S.key;S.armed=false;S.lot=S.room=S.sh=S.lay=S.cols=null;S.key=null;S.cool=.8}
 S.update=function(dt,pl,vel,lots,keyE){
  if(S.cool>0)S.cool-=dt;
  if(S.state==='fadeout'||S.state==='fadein'){S.t+=dt;const a=clamp(S.t/fade,0,1);
   if(S.state==='fadeout'){call('fade',a);if(a>=1){if(S.lot)doExit();else doEnter(S.target);S.state='fadein';S.t=0}}
   else{call('fade',1-a);if(a>=1){S.state=S.lot?'in':'out';call('fade',0)}}
   return S}
  if(S.state==='in'){const u=S.sh.up&&S.sh.up.exit;if(u&&S.cool<=0&&pl.x>u.x0&&pl.x<u.x1&&pl.z>u.z0&&pl.z<u.z1){if(mode==='walk'||keyE){setPrompt(null);S.target=null;S.exitUp=true;begin(S.lot)}else setPrompt('Press E to go up to the balcony');return S}
   const e=S.sh.exit,at=pl.x>e.x0&&pl.x<e.x1&&pl.z>e.z0&&pl.z<e.z1;
   if(at&&S.cool<=0){if(mode==='walk'||keyE){setPrompt(null);S.target=null;begin(S.lot)}else setPrompt('Press E to go out')}else setPrompt(null);
   return S}
  // outside, on a balcony: walk into its door (L.upDoor, world {x,y,z,nx,nz}) and you are inside, at the top of the stair
  if(S.armed&&S.cool<=0)for(const L of lots){const U=L.upDoor;if(!U||!can(L)||Math.abs((pl.y||0)-U.y)>.6)continue;const px=U.x+U.nx*.45,pz=U.z+U.nz*.45;if(Math.hypot(pl.x-px,pl.z-pz)>.62)continue;
   const toward=vel?(vel.x*-U.nx+vel.z*-U.nz):0,speed=vel?Math.hypot(vel.x,vel.z):0;if(mode==='walk'?(speed>.2&&speed<15&&toward/speed>.45):keyE){S.target=L;S.lot=null;S.via='up';begin(L);return S}if(mode!=='walk')setPrompt('Press E to go in')}
  // outside: find the nearest finished lot whose doorstep the player is at
  let best=null,bd=1e9,bz=null;
  for(const L of lots){if(!can(L))continue;const dx=pl.x-L.x,dz=pl.z-L.z,R=(L.rad||6)+4;if(dx*dx+dz*dz>R*R)continue;if(Math.abs((pl.y||0)-(L.y||0))>4)continue;
   const z=zone(L,{blk:L.b&&!L.b.enter?L.b:null}),d=Math.hypot(pl.x-z.x,pl.z-z.z);if(d<z.r&&d<bd){bd=d;best=L;bz=z}}
  if(!S.armed){const k=S.armKey;if(!best||lotKey(best)!==k)S.armed=true}
  if(best&&S.armed&&S.cool<=0){const z=bz,toward=vel?(vel.x*-z.nx+vel.z*-z.nz):0,speed=vel?Math.hypot(vel.x,vel.z):0;
   if(mode==='walk'){if(speed>.2&&toward/speed>.45){S.target=best;S.lot=null;begin(best)}else setPrompt(null)}
   else{setPrompt('Press E to go in');if(keyE){S.target=best;S.lot=null;begin(best)}}}
  else setPrompt(null);
  return S};
 S.inside=()=>!!S.room;
 // keep the player in the room (belt and braces beside the wall colliders); returns the clamped position
 S.clamp=function(pl){if(!S.sh)return pl;const b=S.sh.bounds,g=S.sh.gap,e=S.room.z1,U=S.sh.up;let x=pl.x,z=pl.z;
  if(U&&x<b.x0&&z>U.z0+.2&&z<U.z1-.2)return{x:Math.max(x,U.x0-.7),z};
  if(z>b.z1&&x>g.x0&&x<g.x1){x=clamp(x,g.x0,g.x1);z=Math.min(z,e+.9)}else{x=clamp(x,b.x0,b.x1);z=clamp(z,b.z0,b.z1)}return{x,z}};
 // The game ignores blk below y=-2 (player(): `PL.y>-2&&blocked`), and the pocket lies far below the terrain, so the room's walls and furniture are enforced
 // by the ground hook: the floor exists only where a .3 m body fits. ground(x,z,y) in base.html must call S.ground(x,z,t) like qhGround.
 S.walkable=function(x,z){if(!S.room)return false;const b=S.sh.bounds,g=S.sh.gap,e=S.room.z1,U=S.sh.up;
  if(U&&x<b.x0&&x>U.x0-.7&&z>U.z0+.2&&z<U.z1-.2)return true;
  if(z>b.z1){if(!(x>g.x0&&x<g.x1&&z<e+.9&&z>b.z1-.05))return false}else if(x<b.x0||x>b.x1||z<b.z0)return false;
  for(const q of S.lay.blocks)if(x>q.x0-.3&&x<q.x1+.3&&z>q.z0-.3&&z<q.z1+.3)return false;return true};
 S.ground=function(x,z,t){if(S.room&&S.walkable(x,z))t(S.sh.floor)};
 S.yawOf=h=>h+PI; // base.html camera looks along (-sin yaw, -cos yaw); heading h looks along (sin h, cos h)
 // saving while inside: store the doorstep, never the pocket position
 S.savePos=pl=>S.state==='in'&&S.out?{x:S.out.x,z:S.out.z,h:S.out.h,y:null}:pl;
 S.leave=()=>{if(S.state==='in'){S.target=null;S.t=0;S.state='fadeout';call('sfx','door')}};
 return S}
return{clearUp,keeperSpot,tint,doorOf,collidersFor,zone,outSpot,kindOf,roomFor,shell,layout,build,make,lotKey,dims,T,WH,DW}})();
if(typeof module!=='undefined')module.exports=ENTER;
