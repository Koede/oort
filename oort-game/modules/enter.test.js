// node oort-game/modules/enter.test.js
const I=require('./interiors.js'),E=require('./enter.js');let fails=0,n=0;
const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const inRect=(x,z,b)=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1;
const mkLot=(kind,rot,x,z,extra)=>{const hw=kind==='hall'?(extra&&extra.w||6)/2:0,hd=3,r=kind==='tower'?2.8:kind==='great'?4.6:0;
 return Object.assign({kind,rot,x,z,y:0,done:true,rad:6,name:'Test House',shape:kind==='hall'?[0,hw+.95,hd+.95]:kind==='dome'?[0,3.95,3.95]:[1,r+.95]},extra||{})};
// 1. door lies on the footprint edge, normal points out, for many rotations and kinds
for(const kind of['hall','dome','tower','great'])for(let k=0;k<16;k++){const rot=k/16*2*Math.PI,L=mkLot(kind,rot,10+k,-20);if(kind==='dome')L.shape=[0,3.95,3.95];
 const d=E.doorOf(L),D=E.dims(L),dx=d.x-L.x,dz=d.z-L.z,lx=dx*Math.cos(rot)-dz*Math.sin(rot),lz=dx*Math.sin(rot)+dz*Math.cos(rot);
 ok(Math.abs(Math.hypot(d.nx,d.nz)-1)<1e-9,'normal unit');
 ok(D.round?Math.abs(Math.hypot(lx,lz)-D.r)<1e-6:Math.abs(lz-(D.hd-.2))<1e-6&&Math.abs(lx)<1e-6,`${kind} door local pos`)}
// 2. colliders: inside the footprint (+pad), cover most of it, door doorstep not blocked, door reachable
for(const kind of['hall','tower','great'])for(let k=0;k<24;k++){const rot=k/24*2*Math.PI,L=mkLot(kind,rot,0,0,{w:k&1?8:6}),cs=E.collidersFor(L),D=E.dims(L),cr=Math.cos(rot),sr=Math.sin(rot);
 const inside=(x,z)=>{const lx=x*cr-z*sr,lz=x*sr+z*cr;return D.round?Math.hypot(x,z)<=D.r+.2+1e-6:Math.abs(lx)<=D.hw+.2+1e-6&&Math.abs(lz)<=D.hd+.2+1e-6};
 let bad=0;for(const b of cs)for(const[x,z]of[[b.x0,b.z0],[b.x0,b.z1],[b.x1,b.z0],[b.x1,b.z1]])if(!inside(x,z))bad++;
 ok(!bad,`${kind} rot${k} strip corner outside footprint`);
 let area=0,B=0;for(const b of cs)area+=(b.x1-b.x0)*(b.z1-b.z0);B=D.round?Math.PI*D.r*D.r:4*D.hw*D.hd;ok(area>B*.8,`${kind} coverage ${(area/B).toFixed(2)}`);
 const z=E.zone(L);ok(!cs.some(b=>inRect(z.x,z.z,b)),`${kind} rot${k} doorstep blocked`);ok(Math.hypot(z.x-E.doorOf(L).x,z.z-E.doorOf(L).z)<1.2,'zone near door')}
// 3. zone with the old AABB: doorstep is outside L.b
for(let k=0;k<24;k++){const rot=k/24*2*Math.PI,L=mkLot('hall',rot,5,5,{w:8}),e=4;L.b={x0:5-e,x1:5+e,z0:5-e,z1:5+e};const z=E.zone(L,{blk:L.b});ok(!inRect(z.x,z.z,L.b),`aabb doorstep rot${k}`);ok(Math.hypot(z.x-E.doorOf(L).x,z.z-E.doorOf(L).z)<4.2,'aabb zone distance')}
// 4. kinds
const kc=(o,k)=>ok(E.kindOf(Object.assign({kind:'hall'},o),I)===k,`kindOf ${JSON.stringify(o)} -> ${E.kindOf(Object.assign({kind:'hall'},o),I)} want ${k}`);
kc({biz:'bakery'},'bakery');kc({trade:'Smithy'},'smithy');kc({name:'Hale Workshop'},'mason');kc({name:'Orr House'},'house');kc({name:'Orr Scriptorium'},'office');kc({kind:'dome',name:'Ash Sanctuary'},'temple');kc({kind:'tower',name:'Ash Aviary'},'seer');kc({job:'baker'},'bakery');kc({},'house');
// 5. every kind x sizes x seeds: shell has door gap, floor flood-fill from spawn reaches the door, furniture clear of the doorway, deterministic, no licensed id when shareable
const org={x:0,y:-120,z:0};let rooms=0,drops=0;
for(const kind of I.kinds)for(const w of[5,6,8,9])for(let s=0;s<6;s++){
 const L={kind:'hall',rot:s,x:s*7,z:-s*3,y:0,done:true,biz:kind,shape:[0,w/2+.95,3.95],name:'x'+s};const R=E.roomFor(L,{origin:org,INTERIORS:I}),R2=E.roomFor(L,{origin:org,INTERIORS:I});rooms++;
 ok(JSON.stringify(R)===JSON.stringify(R2),'roomFor deterministic');ok(R.kind===kind||I.kinds.indexOf(kind)<0,'kind '+kind+' got '+R.kind);
 const sh=E.shell(R),lay=E.layout(R,{private:false,INTERIORS:I}),lay2=E.layout(R,{private:false,INTERIORS:I});ok(lay===lay2||JSON.stringify(lay)===JSON.stringify(lay2),'layout memo');
 const cols=sh.colliders.concat(lay.blocks);
 // door gap: walls leave the door gap free
 ok(!sh.colliders.some(b=>inRect(R.door.c,R.z1-.2,b)),'door gap blocked');
 // flood from spawn on a .2 grid with .3 body, must reach the exit zone
 const g=.2,x0=R.x0+.4,x1=R.x1-.4,z0=R.z0+.4,z1=R.z1+.6,nx=Math.ceil((x1-x0)/g),nz=Math.ceil((z1-z0)/g),bl=new Uint8Array(nx*nz);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*g,z=z0+(j+.5)*g;for(const b of cols)if(x>b.x0-.25&&x<b.x1+.25&&z>b.z0-.25&&z<b.z1+.25){bl[j*nx+i]=1;break}}
 const si=Math.floor((sh.spawn.x-x0)/g),sj=Math.floor((sh.spawn.z-z0)/g);ok(!bl[sj*nx+si],'spawn blocked');
 const seen=new Uint8Array(nx*nz),st=[sj*nx+si];seen[st[0]]=1;while(st.length){const c=st.pop(),i=c%nx,j=c/nx|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const A=i+a,B=j+b;if(A<0||B<0||A>=nx||B>=nz)continue;const k=B*nx+A;if(!seen[k]&&!bl[k]){seen[k]=1;st.push(k)}}}
 const ex=sh.exit;let hit=0;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*g,z=z0+(j+.5)*g;if(seen[j*nx+i]&&x>ex.x0&&x<ex.x1&&z>ex.z0&&z<ex.z1)hit++}
 ok(hit>0,`exit unreachable ${kind} ${w}x6 seed${s}`);
 let free=0,reach=0;for(let k=0;k<bl.length;k++)if(!bl[k]&&z0+(Math.floor(k/nx)+.5)*g<R.z1-.4){free++;if(seen[k])reach++}ok(reach/free>.9,`reach ${(reach/free).toFixed(2)} ${kind} w${w} s${s} dropped${lay.dropped} lr${lay.reach}`);
 ok(lay.reach>=.9,`layout reach ${lay.reach} ${kind}`);drops+=lay.dropped;
 ok(!lay.items.some(it=>/^@|^decor\.|prop\.bed|prop\.chest|prop\.armor/.test(it.id)),'licensed id in shareable layout');
 ok(!sh.parts.some(p=>p.x0>=p.x1||p.y0>=p.y1||p.z0>=p.z1),'degenerate part')}
// 5b. the ground hook alone keeps the player in: every walkable cell reachable from the spawn within the room is inside bounds, none under walls
{const S=E.make({origin:org,mode:'walk',INTERIORS:I,hooks:{}});for(const kind of I.kinds){const L={kind:'hall',rot:0,x:3,z:4,y:0,done:true,biz:kind,shape:[0,3.95,3.95],name:'w'+kind},lots=[L],z=E.zone(L);let pl={x:z.x,y:0,z:z.z};S.update(.1,pl,{x:-z.nx,z:-z.nz},lots,false);for(let i=0;i<30;i++)S.update(.05,pl,{x:0,z:0},lots,false);ok(S.state==='in','entered '+kind);
 const r=S.room,g=.1;let reach=0,bad=0;for(let x=r.x0-1;x<r.x1+1;x+=g)for(let zz=r.z0-1;zz<r.z1+1.5;zz+=g)if(S.walkable(x,zz)){if(zz<=r.z1-E.T&&!(x>r.x0+E.T&&x<r.x1-E.T&&zz>r.z0+E.T))bad++;if(zz>r.z1-E.T&&!(x>r.door.c-E.DW/2&&x<r.door.c+E.DW/2))bad++;reach++}
 ok(bad===0,'walkable cell outside the room '+kind);ok(reach>50,'room has floor '+kind);S.leave();for(let i=0;i<30;i++)S.update(.05,pl,{x:0,z:0},lots,false)}}
// 5c. keeper spot: walkable, inside the room, not on furniture; tint swaps window colours
for(const kind of I.kinds)for(let sd=0;sd<4;sd++){const L={kind:'hall',rot:0,x:sd,z:0,done:true,biz:kind,shape:[0,3.95,3.95],name:'k'+sd},R=E.roomFor(L,{origin:org,INTERIORS:I}),sh=E.shell(R),lay=E.layout(R,{INTERIORS:I}),k=E.keeperSpot(R,sh,lay);
 ok(k&&k.x>sh.bounds.x0&&k.x<sh.bounds.x1&&k.z>sh.bounds.z0&&k.z<sh.bounds.z1,'keeper inside '+kind);ok(!lay.blocks.some(q=>k.x>q.x0-.3&&k.x<q.x1+.3&&k.z>q.z0-.3&&k.z<q.z1+.3),'keeper clear '+kind)}
{class M{constructor(o){this.color=o.color}}E.tint.THREE={MeshBasicMaterial:M};const nodes=[{userData:{role:'window'},material:{color:1}},{userData:{role:'daylight'},material:{color:1}},{userData:{role:'wall'},material:{color:1}}];
 const g={traverse:f=>nodes.forEach(f)};E.tint(g,12);const dayC=nodes[0].material.color;E.tint(g,23);ok(nodes[0].material.color!==dayC&&nodes[0].material.color===0x5a7ab0,'night tint');ok(nodes[2].material.color===1,'walls untouched')}
// 6. state machine with fake hooks
function run(mode){const ev=[],cols=[];let tp=null,fadeLast=0,built=0,disposed=0;
 const S=E.make({origin:org,mode,INTERIORS:I,hooks:{fade:a=>fadeLast=a,prompt:t=>ev.push('prompt:'+t),sfx:n=>ev.push('sfx:'+n),teleport:(x,y,z,h)=>{tp={x,y,z,h};ev.push('tp')},
  build:()=>{built++;return{dispose(){disposed++}}},colliders:(l,add)=>{if(add)cols.push(...l);else cols.length=0},onEnter:()=>ev.push('enter'),onExit:()=>ev.push('exit')}});
 const L=mkLot('hall',.7,0,0,{w:6,biz:'bakery'});L.b={x0:-3.2,x1:3.2,z0:-3.2,z1:3.2};const lots=[L],z=E.zone(L,{blk:L.b}),pl={x:z.x+z.nx*3,y:0,z:z.z+z.nz*3};
 const step=(dt,vel,key)=>S.update(dt,pl,vel,lots,key);
 step(.05,{x:0,z:0});ok(S.state==='out','still outside');
 // walk towards the door
 for(let i=0;i<80&&S.state==='out';i++){const sp=2.5;pl.x-=z.nx*sp*.05;pl.z-=z.nz*sp*.05;step(.05,{x:-z.nx*sp,z:-z.nz*sp},false);if(mode==='key'&&Math.hypot(pl.x-z.x,pl.z-z.z)<z.r){step(.05,{x:0,z:0},false);ok(ev.includes('prompt:Press E to go in'),'key prompt');step(.05,{x:0,z:0},true);break}}
 ok(S.state==='fadeout','fade started '+S.state);
 for(let i=0;i<20&&S.state!=='in';i++)step(.05,{x:0,z:0},false);
 ok(S.state==='in'&&S.inside(),'inside');ok(ev.includes('enter')&&tp&&tp.y===-120+.1,'teleported to pocket');ok(built===1&&cols.length>=5,'built once, colliders added');
 ok(Math.abs(S.savePos(pl).x-S.out.x)<1e-9,'save position is the doorstep');
 pl.x=tp.x;pl.z=tp.z;let g=0;S.ground(pl.x,pl.z,y=>g=y);ok(Math.abs(g-(-120+.1))<1e-9,'ground hook');
 let gw=null;S.ground(S.room.x0+.1,S.room.z0+.1,y=>gw=y);ok(gw===null,'no floor inside a wall');gw=null;S.ground(pl.x,S.room.z1+.5,y=>gw=y);ok(gw!==null,'floor in the doorway');gw=null;S.ground(pl.x+3,S.room.z1+.5,y=>gw=y);ok(gw===null,'no floor outside beside the doorway');
 {const q=S.lay.blocks[0];if(q){gw=null;S.ground((q.x0+q.x1)/2,(q.z0+q.z1)/2,y=>gw=y);ok(gw===null,'no floor under furniture')}}
 ok(S.sh.keeper&&S.sh.keeper.h===0,'keeper set on entry');ok(Math.abs(S.yawOf(tp.h)-(tp.h+Math.PI))<1e-9,'yaw');
 const c=S.clamp({x:pl.x+50,z:pl.z-50});ok(c.x<=S.sh.bounds.x1&&c.z>=S.sh.bounds.z0,'clamp');
 step(.05,{x:0,z:0},false);ok(S.state==='in','no exit while standing at spawn');
 pl.z=S.room.z1-.4;step(.05,{x:0,z:1},false);if(mode==='key'){ok(ev.includes('prompt:Press E to go out'),'exit prompt');step(.05,{x:0,z:0},true)}
 ok(S.state==='fadeout','exit fade');for(let i=0;i<20&&S.state!=='out';i++)step(.05,{x:0,z:0},false);
 ok(S.state==='out'&&!S.inside(),'back out');ok(disposed===1&&cols.length===0,'disposed once, colliders removed');ok(ev.filter(e=>e==='exit').length===1,'one exit');
 ok(!inRect(tp.x,tp.z,L.b),'doorstep outside the AABB');ok(fadeLast===0,'fade cleared');
 // standing on the doorstep after exit must not re-enter
 pl.x=tp.x;pl.z=tp.z;for(let i=0;i<40;i++)step(.05,{x:-z.nx*2,z:-z.nz*2},mode==='key');ok(S.state==='out','no retrigger on the doorstep');
 // leaving and returning works again
 pl.x=z.x+z.nx*3;pl.z=z.z+z.nz*3;step(.1,{x:0,z:0});for(let i=0;i<80&&S.state==='out';i++){pl.x-=z.nx*.12;pl.z-=z.nz*.12;step(.05,{x:-z.nx*2.5,z:-z.nz*2.5},mode==='key'&&Math.hypot(pl.x-z.x,pl.z-z.z)<z.r)}
 ok(S.state==='fadeout','re-entry works');
 // unfinished lots and noEnter lots are ignored
 const S2=E.make({origin:org,mode:'walk',hooks:{}}),L2=Object.assign({},L,{done:false}),p2={x:z.x,y:0,z:z.z};S2.update(.05,p2,{x:-z.nx,z:-z.nz},[L2],false);ok(S2.state==='out','unfinished ignored');
 L2.done=true;L2.noEnter=1;S2.update(.05,p2,{x:-z.nx,z:-z.nz},[L2],false);ok(S2.state==='out','noEnter ignored');
 L2.noEnter=0;L2.done=false;L2.openFloor=1;S2.update(.05,p2,{x:-z.nx,z:-z.nz},[L2],false);ok(S2.state!=='out','an unfinished lot with its ground floor open can be entered');S2.state='out';L2.done=true;L2.openFloor=0;
 L2.own=1;S2.update(.05,p2,{x:-z.nx,z:-z.nz},[L2],false);ok(S2.state==='out','own interior ignored')}
run('walk');run('key');
// 7. build/dispose with a stub THREE: group removed, lights disposed, shared geometry kept
{let lightsDisposed=0;class V{constructor(){this.x=0;this.y=0;this.z=0}set(x,y,z){this.x=x;this.y=y;this.z=z}}
 class Obj{constructor(){this.children=[];this.position=new V;this.scale=new V;this.rotation={y:0};this.userData={};this.parent=null}add(c){c.parent=this;this.children.push(c)}remove(c){this.children=this.children.filter(k=>k!==c)}traverse(f){f(this);this.children.slice().forEach(c=>c.traverse?c.traverse(f):f(c))}}
 const THREE={Group:class extends Obj{},Mesh:class extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}},BoxGeometry:class{},MeshLambertMaterial:class{},MeshBasicMaterial:class{},PointLight:class extends Obj{constructor(){super();this.isLight=true}dispose(){lightsDisposed++}}};
 const L={kind:'hall',rot:0,x:0,z:0,done:true,biz:'tavern',shape:[0,4.95,3.95]},R=E.roomFor(L,{origin:org,INTERIORS:I}),sh=E.shell(R),lay=E.layout(R,{private:false,INTERIORS:I}),scene=new Obj;
 const v=E.build(THREE,sh,lay.items,{});scene.add(v.group);ok(v.group.children.length>sh.parts.length,'meshes built');ok(v.lights.length===2,'tavern has hearth light');
 const geo=v.group.children[0].geometry;v.dispose();ok(scene.children.length===0,'group removed');ok(lightsDisposed===2,'lights disposed');
 const v2=E.build(THREE,sh,lay.items,{});ok(v2.group.children[0].geometry===geo,'geometry shared between builds')}
console.log(`enter.test: ${n} checks, ${rooms} rooms (${drops} items dropped for reach), ${fails} failed`);process.exit(fails?1:0);
