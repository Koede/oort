// ---------- the Quiet House (world spec 7): the Gauge House of Shelf Row, a plain cottage over the Murmur cave ----------
// No cave mouths in the cliffs. A limewashed cottage on Shelf Row hides a larder hatch, a root cellar, a false wall of shelves and a
// 17 m spiral stair down to the Murmur. Diviners pass through four times a day (the hint that it matters). Keeper: Hesper Lowe.
// REMOVED 27 Nov 2026 (Forest): the Quiet House is gone. QH stays only as an inert shell (on:0, never built) so old references
// and old saves keep working; the Murmur and Deep Roar caves and their seers are the readings system again.
var QH={on:0,x:-14,z:-8,X0:-17.3,X1:-10.7,Z0:-11.5,Z1:-4.5,q:0,inside:0,dT:0,pOpen:0,wall:0,wallT:0,hatchT:0,
 sx:-21,sz:-8,rIn:.55,rOut:2.75,yTop:-3.3,yBot:-20,turns:6,CX0:-17,CX1:-12,CZ0:-9,CZ1:-4.9,OX0:-16.6,OX1:-14.2,OZ0:-6,OZ1:-4.9,DZ:-8,vis:0};
const QH_SLOTS=[.25,.5,.75,.92];
// ground hook (called by ground()): cellar floor, stair ramp, passage, and the spiral stair
function qhGround(x,z,y,t){
 if(!QH||!QH.built)return;
 if(QH.q>=2){
  if(x>QH.CX0&&x<QH.CX1&&z>QH.CZ0&&z<QH.CZ1)t(QH.yTop);
  if(x>-16.8&&x<=QH.OX1&&z>QH.OZ0&&z<QH.OZ1)t(clamp((x+14.2)/2.6*3.3,-3.3,0))}
 if(QH.wall&&x>-18.5&&x<-16.9&&z>-8.7&&z<-7.3)t(QH.yTop);
 const dx=x-QH.sx,dz=z-QH.sz,r=Math.hypot(dx,dz);
 if(QH.wall&&r>QH.rIn&&r<QH.rOut){const k=(QH.yTop-QH.yBot)/(QH.turns*2*PI);let ph=Math.atan2(dz,dx);ph=((ph%(2*PI))+2*PI)%(2*PI);
  if(ph>2*PI-.6)t(QH.yTop);for(let n=0;n<QH.turns;n++){const h=QH.yTop-k*(ph+2*PI*n);if(h>=QH.yBot-.02)t(h)}}}
// the stair well is a hole in the town's ground while the hatch stands open
const qhHole=(x,z)=>QH&&QH.built&&QH.q>=2&&x>QH.OX0-.2&&x<QH.OX1&&z>QH.OZ0&&z<QH.OZ1;
const qhIn=()=>QH&&QH.built&&PL.y>-5&&PL.x>QH.X0&&PL.x<QH.X1&&PL.z>QH.Z0&&PL.z<QH.Z1;
const qhLight=[];let qhFire,qhDoor,qhHatch,qhWallG,qhRug,qhKeeper=null;
function qhBuild(){
 const X0=QH.X0,X1=QH.X1,Z0=QH.Z0,Z1=QH.Z1,cx=QH.x,cz=-8,WH=2.9,WALL=LIME[2],T=.4,DW=1.4,dz0=QH.DZ-DW/2,dz1=QH.DZ+DW/2;
 const bx=(x0,x1,y0,y1,z0,z1,col,j)=>put(H,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,col,0,0,0,j==null?.025:j);
 const sol=(x0,x1,z0,z1,o)=>{const r={x0,x1,z0,z1,off:false};blk.push(r);return r};
 // reserve the plot and an apron for the sitting score (bit 2 does not block walking)
 mark(cx,cz,5.4,2);
 // walls
 bx(X0,X0+T,0,WH,Z0,Z1,WALL);bx(X0+T,X1-T,0,WH,Z0,Z0+T,WALL);bx(X0+T,X1-T,0,WH,Z1-T,Z1,WALL);
 bx(X1-T,X1,0,WH,Z0,dz0,WALL);bx(X1-T,X1,0,WH,dz1,Z1,WALL);bx(X1-T,X1,2.25,WH,dz0,dz1,WALL);
 sol(X0,X0+T,Z0,Z1);sol(X0+T,X1-T,Z0,Z0+T);sol(X0+T,X1-T,Z1-T,Z1);sol(X1-T,X1,Z0,dz0);sol(X1-T,X1,dz1,Z1);
 qhDoor={g:new THREE.Group,col:sol(X1-T,X1,dz0,dz1)};qhDoor.col.off=true;qhDoor.col.off=false;
 // plinth, quoins, door frame
 for(const[a,b,c,d]of[[X0-.05,X1+.05,Z0-.05,Z0],[X0-.05,X1+.05,Z1,Z1+.05]])bx(a,b,0,.45,c,d,0x9a948c,.04);
 bx(X0-.05,X0,0,.45,Z0,Z1,0x9a948c,.04);bx(X1,X1+.05,0,.45,Z0,dz0,0x9a948c,.04);bx(X1,X1+.05,0,.45,dz1,Z1,0x9a948c,.04);
 for(const sx of[X0,X1])for(const sz of[Z0,Z1])for(let y=.5;y<WH;y+=.5)put(H,sx+(sx<0?.02:-.02),y+.25,sz+(sz<-8?.02:-.02),.52,.46,.52,LIME[(y*2|0)&3],0,0,0,.05);
 bx(X1,X1+.08,0,2.3,dz0-.16,dz0,LIME[2]);bx(X1,X1+.08,0,2.3,dz1,dz1+.16,LIME[2]);bx(X1,X1+.1,2.25,2.42,dz0-.16,dz1+.16,LIME[2]);
 // the door leaf, hinged on the north jamb, opens outward
 {const g=qhDoor.g;g.position.set(X1-.15,0,dz0);scene.add(g);part(GB,0x6e5238,g,0,1.1,DW/2,.09,2.2,DW);for(let k=0;k<4;k++)part(GB,0x5a4430,g,.05,.5+k*.55,DW/2,.03,.07,DW-.1);part(GS,BRASS,g,.07,1.05,DW-.15,.06,.06,.06)}
 // shutters, always closed: the only closed shutters on the Row
 const shut=(x,z,wide,ry)=>{const w=wide,h=1.25;const px=x,pz=z;put(H,px,1.55,pz,ry?.1:w,h,ry?w:.1,0x5d4a37,0,0,0,.04);for(let k=0;k<5;k++)put(H,px+(ry?.06:0),1.55-h/2+.1+k*.27,pz+(ry?0:.06*(z<-8?-1:1)),ry?.04:w-.06,.05,ry?w-.06:.04,0x3e3022,0,0,0,.04)};
 shut(X1+.03,-10.1,1.0,1);shut(X1+.03,-5.9,1.0,1);shut(-12.4,Z0-.03,1.0,0);shut(-15.6,Z0-.03,1.0,0);shut(-12.4,Z1+.03,1.0,0);shut(-15.6,Z1+.03,1.0,0);
 // the jar of river water on the sill, glowing faintly blue
 put(K,X1+.2,.98,-5.9,.12,.2,.12,0x6fe0ff,0,0,0,0);halo(HC,X1+.2,1.0,-5.9,0x6fe0ff);bx(X1,X1+.3,.9,.97,-6.5,-5.3,LIME[0]);
 // gable roof of terracotta tiles, ridge north to south
 const A=.62,ca=Math.cos(A),sa=Math.sin(A),hs=3.3+.45,RY=2.75+hs*Math.tan(A),len=hs/ca,D=Z1-Z0+.9;
 for(const s of[-1,1])for(let k=0;k<14;k++){const sp=(k+.5)*.34,x=cx+s*sp*ca,y=RY-sp*sa+.1;for(let m=0;m<13;m++){const z=Z0-.45+(m+.5)*D/13;put(H,x,y,z,.36,.075,D/13+.02,VERD[(k*3+m)%3],0,0,-s*A,.07)}}
 for(const s of[-1,1])put(H,cx+s*hs/2,RY-hs*Math.tan(A)/2,cz,len,.14,D,0x4a3a2e,0,0,-s*A,.03);
 put(H,cx,RY+.12,cz,.34,.14,D+.1,0x3d7a6e,0,0,0,.03);
 for(let k=0;k<8;k++){const y0=WH+k*.3,hw=(RY-.16-(y0+.3))/Math.tan(A);if(hw<.1)break;for(const z of[Z0+T/2,Z1-T/2])put(H,cx,y0+.15,z,Math.min(hw,3.3)*2,.3,T,WALL,0,0,0,.025)}
 // chimney on the west wall
 put(H,X0+.55,3.4,cz,1.0,7.2,1.3,0x8a8478,0,0,0,.05);put(H,X0+.55,7.05,cz,1.2,.16,1.5,0x5f5a52,0,0,0,.03);put(H,X0+.4,6.9,cz-.3,.22,.4,.22,0x7a3f30,0,0,0,.03);put(H,X0+.7,6.9,cz+.3,.22,.4,.22,0x7a3f30,0,0,0,.03);
 // outside: bench, woodpile, vegetable bed, a worn doorstep. No lantern, no sign, no gauge, no bell.
 put(H,X1+.75,.45,-6.2,.5,.08,1.5,0x8a6a47,0,0,0,.05);for(const z of[-6.8,-5.6])put(H,X1+.75,.22,z,.46,.44,.12,0x6e5238,0,0,0,.05);sol(X1+.4,X1+1.1,-7,-5.4);
 for(let r=0;r<4;r++)for(let k=0;k<6-(r&1);k++)put(H,X0-.45,.12+r*.22,-9.2+k*.24+(r&1)*.12,.34,.2,.22,[0x7d5d3b,0x6e5238,0x8a6a47][(k+r)%3],0,0,0,.08);sol(X0-.7,X0-.2,-9.6,-7.6);
 put(H,cx-1,.1,Z0-1.6,4.2,.2,1.9,0x4a3a28,0,0,0,.04);for(let i=0;i<5;i++)for(let k=0;k<4;k++)put(H,cx-2.6+i*.9,.34,Z0-2.2+k*.44,.34,.3,.3,[0x4f8a4a,0x5d9a52,0x6aa65a][(i+k)%3],0,0,0,.1);
 put(H,X1+.8,.03,dz1-.7,1.5,.06,1.8,0xa59d8c,0,0,0,.05);
 // interior: floor of boards with the stairwell cut out, hearth, table, bed, shelves, the larder with its rug
 const fx0=X0+T,fx1=X1-T,fz0=Z0+T,fz1=Z1-T,FL=0x7a5c3c;
 bx(fx0,fx1,0,.1,fz0,QH.OZ0,FL,.04);bx(fx0,QH.OX0,0,.1,QH.OZ0,fz1,FL,.04);bx(QH.OX1,fx1,0,.1,QH.OZ0,fz1,FL,.04);
 bx(fx0,fx1,WH-.12,WH,fz0,fz1,0x7a5c3c,.04);for(const x of[-15.6,-13.8,-12])bx(x-.12,x+.12,WH-.3,WH-.1,fz0,fz1,0x4a3a28,.04);
 bx(fx0,fx0+.9,.1,1.1,-8.9,-7.1,0x8a8478,.05);bx(fx0,fx0+.5,.1,.9,-8.6,-7.4,0x2a2622,0);put(K,fx0+.25,.35,cz,.34,.2,.5,0xff8a30,0,0,0,0);
 qhFire={k:K.count-1,halo:null};halo(HC,fx0+.3,.5,cz,0xff9a40);
 const fl=new THREE.PointLight(0xffa860,.9,11,1.6);fl.position.set(fx0+1,.9,cz);scene.add(fl);qhLight.push(fl);qhFire.l=fl;
 const lamp=new THREE.PointLight(0xffd9a0,.35,8,1.8);lamp.position.set(-13.4,1.9,-8.5);scene.add(lamp);qhLight.push(lamp);
 // table and chairs
 bx(-14.2,-12.6,.7,.78,-8.9,-8.0,0x8a6a47,.03);for(const x of[-14.1,-12.7])for(const z of[-8.85,-8.05])bx(x-.04,x+.04,.1,.7,z-.04,z+.04,0x6e5238,.03);
 for(const[x,z]of[[-13.4,-9.4],[-13.4,-7.5]]){bx(x-.22,x+.22,.42,.48,z-.22,z+.22,0x7d5d3b,.03);bx(x-.22,x+.22,.48,1.0,z+(z<-8?-.2:.2)-.02,z+(z<-8?-.2:.2)+.02,0x7d5d3b,.03)}
 put(G,-13.4,.82,-8.45,.12,.16,.12,0xffd18a,0,0,0,0);put(H,-13.9,.8,-8.3,.3,.04,.3,0xe9e1d0,0,0,0,.05);sol(-14.4,-12.4,-9.1,-7.8);
 // bed in the north-east corner
 bx(-12.5,-11.1,.1,.4,-11.05,-9.1,0x6e5238,.03);bx(-12.45,-11.15,.4,.58,-11.0,-9.2,0xe9e1d0,.04);bx(-12.45,-11.15,.45,.62,-10.1,-9.2,0x5a6e8a,.05);bx(-12.5,-11.1,.4,1.2,-11.1,-11.0,0x6e5238,.03);sol(-12.6,-11.0,-11.1,-9.1);
 // the larder on the south wall: shelves and jars
 for(const y of[.55,1.1,1.65])bx(-13.6,-11.2,y,y+.05,Z1-.5,Z1-T,0x6e5238,.03);bx(-13.65,-13.55,.1,1.9,Z1-.5,Z1-T,0x6e5238,.03);bx(-11.25,-11.15,.1,1.9,Z1-.5,Z1-T,0x6e5238,.03);
 for(let y=0;y<3;y++)for(let k=0;k<5;k++)put(H,-13.35+k*.46,.55+y*.55+.16,Z1-.7,.22,.3,.22,[0xb87a3a,0x8a4a3a,0x6a8a4a,0xd9c27a,0x7a6a9a][(y+k)%5],0,0,0,.08);
 sol(-13.7,-11.1,Z1-.55,Z1-T);
 // river water jar on the mantel
 put(K,fx0+.5,1.18,-8.0,.1,.2,.1,0x6fe0ff,0,0,0,0);
 // the rug over the hatch, and the hatch itself
 qhRug=new THREE.Mesh(GB,lam(0x2c3a6a));qhRug.scale.set(2.5,.025,1.15);qhRug.position.set(-15.4,.115,-5.45);scene.add(qhRug);
 const hg=new THREE.Group;hg.position.set(QH.OX0,.1,QH.OZ0+.55);scene.add(hg);const lf=part(GB,0x6e5238,hg,1.2,0,0,2.4,.07,1.05);part(GB,BRASS,hg,2.0,.05,0,.18,.03,.18);qhHatch=hg;hg.userData.leaf=lf;
 // the root cellar below: stone walls, floor, shelves of jars, barrels and sacks
 const cb=(x0,x1,y0,y1,z0,z1,col)=>bx(x0,x1,y0,y1,z0,z1,col,.05);
 cb(QH.CX0-.3,QH.CX1+.3,-3.5,-3.3,QH.CZ0-.3,QH.CZ1+.3,0x6a6678);cb(QH.CX0-.3,QH.CX0,-3.4,0,QH.CZ0-.3,QH.CZ1+.3,0x8a8478);cb(QH.CX1,QH.CX1+.3,-3.4,0,QH.CZ0-.3,QH.CZ1+.3,0x8a8478);
 cb(QH.CX0,QH.CX1,-3.4,0,QH.CZ0-.3,QH.CZ0,0x8a8478);cb(QH.CX0,QH.CX1,-3.4,0,QH.CZ1,QH.CZ1+.3,0x8a8478);
 // steps of the cellar stair beside the south wall, solid down to the floor
 for(let i=0;i<11;i++){const x=-14.4-i*.235,top=-i*.3;put(H,x,(top-3.3)/2,-5.45,.25,top+3.3,1.0,0x9a948c,0,0,0,.05)}
 for(const y of[-2.6,-1.7])cb(QH.CX0+.05,QH.CX0+.35,y,y+.06,-6.9,-6.0,0x6e5238);
 for(let k=0;k<4;k++)put(H,-12.6+k*.5,-3.0,-8.6,.4,.6,.4,0x7d5d3b,0,0,0,.08);for(let k=0;k<3;k++)put(H,-12.5+k*.45,-3.1,-6.8,.36,.4,.36,0xb8a47a,0,0,.1,.08);
 put(H,-12.5,-2.9,-4.6+.0,.4,.9,.4,0x6e5238,0,0,0,.04);
 // the false wall of shelves in the west wall, hinged on its north edge (swings aside once the keeper's key is turned)
 {const g=new THREE.Group;g.position.set(QH.CX0+.1,-3.3,-8.7);scene.add(g);qhWallG=g;part(GB,0x6e5238,g,0,1.05,.7,.12,2.1,1.4);for(let y=0;y<4;y++)part(GB,0x5a4430,g,.1,.4+y*.55,.7,.18,.05,1.4);
  for(let y=0;y<3;y++)for(let k=0;k<4;k++)part(GB,[0xb87a3a,0x8a4a3a,0x6a8a4a,0xd9c27a][(y+k)%4],g,.15,.62+y*.55,.2+k*.33,.16,.26,.16)}
 // the stair shaft: masonry ring through the rock, central column, treads, lanterns
 const sx=QH.sx,sz=QH.sz;
 for(let row=0;row<10;row++)for(let k=0;k<28;k++){const th=k/28*2*PI;if(Math.min(th,2*PI-th)<.2&&row<4)continue;put(H,sx+Math.cos(th)*3.05,-1.0-row,sz+Math.sin(th)*3.05,.55,1.02,.72,[0x6a6678,0x5f5b72,0x757087][(row+k)%3],-th+PI/2,0,0,.06)}
 {const cap=new THREE.Mesh(new THREE.CircleGeometry(3.4,28),lam(0x3a384c));cap.rotation.x=PI/2;cap.position.set(sx,-.45,sz);scene.add(cap);
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,QH.yTop-QH.yBot+.2,16),lam(0x8a8478));col.position.set(sx,(QH.yTop+QH.yBot)/2-.1,sz);scene.add(col)}
 const N=QH.turns*31,k=(QH.yTop-QH.yBot)/(QH.turns*2*PI);
 for(let i=0;i<=N;i++){const ph=i/N*QH.turns*2*PI,h=QH.yTop-k*ph,r=1.65;put(H,sx+Math.cos(ph)*r,h-.1,sz+Math.sin(ph)*r,2.2,.2,.46,[0xcfc6b2,0xc4bba6,0xd8cfba][i%3],-ph,0,0,.05);
  if(i%8===0){put(H,sx+Math.cos(ph)*2.68,h+.5,sz+Math.sin(ph)*2.68,.06,1.0,.06,BRASS,0,0,0,.02);if(i%16===0){put(K,sx+Math.cos(ph)*2.68,h+1.15,sz+Math.sin(ph)*2.68,.2,.28,.2,AMBER,0,0,0,0);halo(HC,sx+Math.cos(ph)*2.68,h+1.15,sz+Math.sin(ph)*2.68,AMBER)}}}
 const sl=new THREE.PointLight(0xffb060,.9,16,1.5);sl.position.set(sx+1.4,-5,sz);scene.add(sl);qhLight.push(sl);const sl2=new THREE.PointLight(0xffb060,.9,16,1.5);sl2.position.set(sx-1.5,-13,sz);scene.add(sl2);qhLight.push(sl2);
 const cl=new THREE.PointLight(0xffb060,.7,10,1.6);cl.position.set(-14.5,-1.8,-7.6);scene.add(cl);qhLight.push(cl);
 // keeper
 const a=addAgent(person('common'),-13.4,-9.36,{sp:1.2,o:0,qh:1,rt:1,old:1});a.name='Hesper Lowe';a.title='Keeper of the Gauge House';a.dlgA=1;a.pn={id:'HESPER',name:'Hesper Lowe',lines:[],file:'qh'};a.own=1;a.sit=1;a.seat=.48;a.face=0;qhKeeper=a;
}
// the keeper's lines: wary until the errand is done
function qhTalk(a){
 if(qTalk(a))return 1;
 const S=QS.qh;
 if(QH.q===0&&!S){gShow(a,{id:'qh0',start:'p',nodes:{p:{s:"The shutters are closed, traveller. Nobody calls here but the diviners, and they knock. <i>She watches you over a jar of river water on the sill.</i> If it is the Row's readings you want, bring me a loaf from the bakery and we will see.",o:[['I will fetch one.','y'],['I was only passing.','n']]},y:{s:'Still warm, if you can. The bakery stands by the windmill road.'},n:{s:'Mind the step on your way out.'}},onPick:k=>{if(k===0){QS.qh={s:0};QA.push('qh');QH.q=1;qPlace()}}},'p');return 1}
 if(S&&!S.done&&S.s===0){dlgSay(a,'A loaf from the bakery, if you please. I do not take callers on an empty table.');return 1}
 if(S&&S.s>=2&&!S.done){dlgSay(a,"The rug in my larder is only a rug. <i>She taps the brass key on its cord.</i> It sings if you let it. Mind the third stair.");return 1}
 dlgSay(a,pick(['Is the kettle on? It always is.','The river is '+STEP[step(CAVES[0].f)]+' this hour, they tell me. I only keep the house.','Diviners come and go. I put out the bread and they put out their lanterns.','Wipe your boots on the step, there is a dear.']));return 1}
function qhOnStep(id,s){if(id!=='qh')return;
 if(s===2){QH.q=2;QH.hatchT=1;if(qhKeeper)say('Hesper Lowe','<i>Hesper lifts the corner of the rug in her larder and sets her heel on a ring in the boards.</i> A hatch, dear. Everyone has a cellar.')}
 if(s===3){QH.wall=1;QH.wallT=1;say('Hesper Lowe',"<i>The shelves swing aside on a smell of wet stone.</i> Down you go. Mind the third stair.")}
 if(s>=4){QH.q=3}}
// seers go through the front door on their rounds, vanish into the cellar and come back smelling of river
const qhDS=()=>[QH.X1+1.5,QH.DZ],qhBench=()=>[QH.X1+1.3,-5.9];
function qhRoute(a,p){a.path=route(a,p[0],p[1])}
function qhSeer(a,dt){
 if(a.sl===undefined){a.sl=[agents.filter(x=>x.cls==='seer').indexOf(a)%4];a.sl.push((a.sl[0]+2)%4);a.vl=-1;a.wn=0}
 const c=a.cave,t=c.f;
 if(a.st==='home'){if(a.path.length)return;
  const still=step(CAVES[0].f)===0,tor=step(CAVES[0].f)===3;
  for(let i=0;i<4;i++){const mine=a.sl.includes(i)||(tor&&i===2);if(!mine||still&&(i===1||i===3))continue;
   if(dayF>=QH_SLOTS[i]&&dayF<QH_SLOTS[i]+.14&&a.vl!==day*8+i){a.vl=day*8+i;a.wn=0;qhRoute(a,qhDS());a.st='toDoor';a.vi=i;break}}}
 else if(a.st==='toDoor'){if(a.path.length)return;
  if(QH.inside>=3){a.wn++;if(a.wn>3){qhRoute(a,[a.hx,a.hz]);a.st='home';return}qhRoute(a,qhBench());a.st='wait';a.t=9;return}
  a.face=-PI/2;a.st='knock';a.t=1.5;QH.dT=5}
 else if(a.st==='wait'){if(a.path.length)return;a.t-=dt;if(a.t<=0){qhRoute(a,qhDS());a.st='toDoor'}}
 else if(a.st==='knock'){a.t-=dt;a.face=-PI/2;if(a.t<=0){if(QH.inside>=3){a.st='toDoor';return}a.path=[[QH.X1-.9,QH.DZ]];a.st='enter'}}
 else if(a.st==='enter'){if(a.path.length)return;QH.inside++;a.st='in';a.t=70+rnd()*70;a.qin=1;a.g.visible=false;a.cy=0}
 else if(a.st==='in'){a.t-=dt;
  const inCave=PL.y<-6&&PL.x>-34&&PL.x<14;
  if(a.t<a.t0&&false){}
  if(inCave&&!a.qs&&a.t<50){a.qs=1;a.qin=2;a.x=-2.4+rnd()*1.5;a.z=-13.3+rnd();a.y=c.y||-20;a.face=-PI/2;a.up=1;a.g.visible=true;a.g.position.set(a.x,a.y,a.z)}
  if(!inCave&&a.qs){a.qs=0;a.qin=1;a.up=0;a.g.visible=false}
  if(a.t<=0){QH.inside=Math.max(0,QH.inside-1);a.qs=0;a.qin=0;a.up=0;a.x=QH.X1-.9;a.z=QH.DZ;a.y=0;a.g.visible=true;QH.dT=5;
   omen={f:c.f,n:c.n};mul=.7+.8*c.f;if(a.vi===0)log(`Day ${day}: ${a.name} reads ${c.n} at the gauge: <b>${STEP[step(c.f)]}</b>.`);hud();
   qhRoute(a,[a.hx,a.hz]);a.st='up'}}
 else if(a.st==='up'){if(!a.path.length)a.st='home'}}
function qhTick(dt){if(!QH.on||!QH.built)return;
 if(!QH.dd){QH.dd=1}
 // door swing
 const want=(QH.dT>0||QH.pOpen)?1.5:0;QH.dT=Math.max(0,QH.dT-dt);QH.da=(QH.da||0)+(want-(QH.da||0))*Math.min(1,dt*4);qhDoor.g.rotation.y=QH.da;qhDoor.col.off=QH.da>.9;
 // hatch and rug
 if(QH.q>=2){qhRug.visible=false;QH.ha=(QH.ha||0)+(1.7-(QH.ha||0))*Math.min(1,dt*3);qhHatch.userData.leaf.visible=true;qhHatch.rotation.z=-QH.ha}else qhHatch.userData.leaf.visible=false;
 QH.wa=(QH.wa||0)+((QH.wall?1.7:0)-(QH.wa||0))*Math.min(1,dt*2);qhWallG.rotation.y=-QH.wa;
 // lights only near
 const near=Math.hypot(PL.x-QH.x,PL.z-QH.z)<44&&PL.y>-30,inside=PL.y>-30&&PL.x>-26&&PL.x<-8&&PL.z>-14&&PL.z<-2;
 for(let i=0;i<qhLight.length;i++){const l=qhLight[i];if(l.bi==null)l.bi=l.intensity;l.intensity=(i<2?near:inside||PL.y<-1.5)?l.bi:0;if(i===0&&near)l.intensity=l.bi*(.8+.25*Math.sin(nowT/90)+.12*Math.sin(nowT/37))}
 // never missable: the cave quests send the player to the keeper
 if(QH.on&&!QH.nudged&&QH.q===0&&!QS.qh&&QA.some(id=>['q03','q04','q08'].includes(id))){QH.nudged=1;QS.qh={s:0};QA.push('qh');QH.q=1;qPlace();log('Hesper Lowe, keeper of a plain house on Shelf Row, has asked for a loaf of bread. The way to the river runs through her larder.')}
}
// the door is for the player too
function qhActs(){
 acts.push({x:QH.X1+.6,z:QH.DZ,y:0,r:2.2,lab:()=>QH.pOpen?'Close the door':'Knock and open the door',fn(){QH.pOpen^=1;return QH.pOpen?'The door gives with a long creak. Warm air, bread, woodsmoke.':'The latch drops back into place.'}});
 acts.push({x:-15.4,z:-5.5,y:0,r:1.8,lab:()=>QH.q>=2?'Go down the cellar steps':'Look at the rug',fn(){return QH.q>=2?'The steps are steep and cold, and a long way down.':'A blue rug over the larder boards, worn on one side where someone often stands.'}});
 acts.push({x:-16.4,z:-8,y:QH.yTop,r:1.9,lab:()=>QH.wall?'Take the stair down':'Look at the shelves',fn(){return QH.wall?'A spiral stair winds down into the dark. The air smells of wet stone, and somewhere a river sings.':'Shelves of jars and a smell of river. Something about the back wall sounds hollow.'}});
}
function qhInit(){if(!QH.on||QH.built)return;QH.built=1;qhRegister();qhBuild();qhActs();OORT.save.register('quiet',{version:1,order:46,save:()=>({q:QH.q,wall:QH.wall,nudged:QH.nudged||0}),load:d=>{QH.q=d.q;QH.wall=d.wall;QH.nudged=d.nudged;QH.inside=agents.filter(a=>a.st==='in'&&a.qin).length}})}

function qhRegister(){QD.push({id:'qh',title:'The Quiet House',giver:'Hesper Lowe',pitch:'Bring me a loaf.',completion:'<i>The keeper closes your fingers round a small brass key.</i> It sings if you let it, dear. Mind the third stair.',reward:'20 divining coins'});
 QSTEPS.qh=[['act','Take a loaf from the bakery',()=>[BK.x+1,BK.z],'loaf of bread'],['talk','Bring the loaf to Hesper Lowe','Hesper Lowe'],['act','Lift the rug in the larder',()=>[-15.4,-5.5]],['act','Turn the brass key in the cellar shelves',()=>[-16.4,-8,-3.3]]]}
// Old saves carry a 'quiet' section (Quiet House progress). Accept it and drop it (migration for the removal, 27 Nov 2026).
OORT.save&&OORT.save.register&&OORT.save.register('quiet',{version:2,order:46,save:()=>undefined,load:()=>{},migrate:{1:()=>({})}});
