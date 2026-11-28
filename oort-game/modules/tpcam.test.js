// Headless tests for tpcam.js. Run: node oort-game/modules/tpcam.test.js   (uses ../test/three.min.js for the body checks)
const T=require('./tpcam.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
// ---- a toy world: flat floor at y=0, one wall box x 4..6, z -10..10, 9 m tall, ceiling-less ----
const world=(walls=[{x0:4,x1:6,z0:-10,z1:10,h:9}])=>(x,y,z)=>{if(y<T.C.floorGap)return true;for(const w of walls)if(x>w.x0&&x<w.x1&&z>w.z0&&z<w.z1&&y<w.h)return true;return false};
const open=()=>world([]);
// ---- math ----
const f=T.fwd(0,0);ok(near(f[0],0)&&near(f[1],0)&&near(f[2],-1),'yaw 0 looks down -z (same as the player controller)');
const f2=T.fwd(Math.PI/2,0);ok(near(f2[0],-1)&&near(f2[2],0,1e-9),'yaw 90 looks down -x');
ok(T.fwd(0,.5)[1]>0,'positive pitch looks up (same as cam.rotation.x)');
const r=T.right(0);ok(near(r[0],1)&&near(r[2],0),'right of yaw 0 is +x');
ok(near(T.wrap(7),7-2*Math.PI),'wrap folds into -pi..pi');
let a=3.0;for(let i=0;i<200;i++)a=T.faceTo(a,-3.0,.016);ok(Math.abs(T.wrap(a+3.0))<.01,'faceTo takes the short way round the circle (3.0 to -3.0)');
ok(T.faceTo(0,1,0)===0,'faceTo with dt 0 does not move');
let z=T.C.dist;for(let i=0;i<200;i++)z=T.zoom(z,-120);ok(z===T.C.min,'wheel zoom clamps at the minimum');for(let i=0;i<400;i++)z=T.zoom(z,120);ok(z===T.C.max,'wheel zoom clamps at the maximum');
// ---- open ground ----
const P={x:0,y:0,z:0,yaw:0,pitch:0};
let s=T.solve(P,open(),T.C.dist);ok(near(s.dist,T.C.dist)&&!s.hit,'open ground: full boom length '+s.dist.toFixed(2));
ok(s.z>0&&Math.abs(s.x-T.C.shoulder)<.05,'camera sits behind (+z) and over the right shoulder (x '+s.x.toFixed(2)+', z '+s.z.toFixed(2)+')');
ok(s.y>T.C.pivotY-.1,'camera is about head height or a little above ('+s.y.toFixed(2)+')');
// ---- walls ----
for(const yaw of[0,.7,-1.2,2.4,3.14]){for(const pitch of[-.5,-.1,0,.2]){const probe=world();
 const p={x:3.3,y:0,z:0,yaw,pitch};const c=T.solve(p,probe,T.C.dist);
 ok(T.clear(probe,c.x,c.y,c.z,0)||c.dist<=T.C.minDist+1e-6,'camera never inside the wall (yaw '+yaw+' pitch '+pitch+')')}}
// wall right behind the player: boom shrinks, never negative, avatar will fade
{const probe=world([{x0:-.9,x1:-.2,z0:-5,z1:5,h:9}]);const c=T.solve({x:0,y:0,z:0,yaw:Math.PI/2,pitch:0},probe,T.C.dist); // yaw 90 looks -x, boom goes +x: wall is in FRONT of player; flip to put it behind
 const c2=T.solve({x:0,y:0,z:0,yaw:-Math.PI/2,pitch:0},probe,T.C.dist);ok(c2.dist<T.C.dist&&c2.dist>=T.C.minDist,'wall behind: boom shortened to '+c2.dist.toFixed(2));ok(c.dist===T.C.dist,'wall in front does not shorten the boom')}
// camera passes over a low wall but not through a tall one
{const low=world([{x0:-3,x1:-2,z0:-5,z1:5,h:.8}]),tall=world([{x0:-3,x1:-2,z0:-5,z1:5,h:9}]);const p={x:0,y:0,z:0,yaw:-Math.PI/2,pitch:.35};
 ok(T.solve(p,low,5).dist>T.solve(p,tall,5).dist,'tall wall blocks the boom sooner than a low one')}
// floor: looking up steeply from standing on the ground puts the boom under the floor, so it shrinks
{const c=T.solve({x:0,y:0,z:0,yaw:0,pitch:1.3},open(),T.C.dist);ok(c.dist<T.C.dist&&c.y>=T.C.floorGap-1e-6,'looking up: boom shortened so the camera stays above the ground ('+c.dist.toFixed(2)+', y '+c.y.toFixed(2)+')')}
// shoulder offset collapses when a wall is at the shoulder
{const probe=world([{x0:.2,x1:2,z0:-5,z1:5,h:9}]);const c=T.solve({x:0,y:0,z:0,yaw:0,pitch:0},probe,T.C.dist);ok(c.sh<T.C.shoulder&&T.clear(probe,c.x,c.y,c.z,0),'wall at the shoulder: offset reduced to '+c.sh.toFixed(2)+' and camera clear')}
// stress: random positions and angles never put the camera inside solid
{let seed=12345;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;const probe=world([{x0:4,x1:6,z0:-10,z1:10,h:9},{x0:-8,x1:-6,z0:-3,z1:3,h:6},{x0:0,x1:2,z0:8,z1:12,h:20}]);let bad=0,n=4000;
 for(let i=0;i<n;i++){const p={x:rnd()*24-12,y:0,z:rnd()*24-12,yaw:rnd()*7-3.5,pitch:rnd()*2.4-1.2};if(T.clear(probe,p.x,p.y+T.C.pivotY,p.z,0)===false||probe(p.x,p.y+.5,p.z))continue;
  const c=T.solve(p,probe,T.C.dist);if(probe(c.x,c.y,c.z)&&c.dist>T.C.minDist+1e-6)bad++}
 ok(bad===0,'4000 random poses: camera never inside solid ('+bad+' bad)')}
// ---- easing ----
ok(T.easeDist(5,2,.016)===2,'boom shrinks at once');
{let d=1,t=0;while(d<3.6&&t<10){d=T.easeDist(d,3.6,.016);t+=.016}ok(t>.3&&t<2.5,'boom grows back over '+t.toFixed(2)+' s, not in one frame')}
// ---- state machine: step() ----
{const probe=open();T.probe=probe;T.S.mode='first';T.S.lx=null;let w={x:0,y:0,z:0,yaw:0,pitch:0,air:false};
 ok(T.step(w,.016)===null,'first person returns no third-person pose');
 T.setMode('third');ok(T.S.mode==='third','setMode third');
 let pose=null;for(let i=0;i<120;i++)pose=T.step(w,.016);ok(pose&&near(pose.dist,T.C.dist,.01),'third person settles to the boom after the dolly-out ('+(pose&&pose.dist.toFixed(2))+')');
 ok(near(T.S.face,T.wrap(Math.PI),1e-6),'standing still the body first faces away from the camera');
 // walk forward (-z) at 6 m/s: body faces -z (atan2(0,-1)=pi)
 for(let i=0;i<60;i++){w.z-=6*.016;T.step(w,.016)}ok(near(Math.abs(T.S.face),Math.PI,.05)&&T.S.mv>.9,'walking -z: body faces -z, walk blend ~1 (face '+T.S.face.toFixed(2)+', mv '+T.S.mv.toFixed(2)+')');
 const ph0=T.S.ph;for(let i=0;i<30;i++){w.z-=6*.016;T.step(w,.016)}ok(T.S.ph>ph0,'walk phase advances while moving');
 for(let i=0;i<60;i++){w.x+=6*.016;T.step(w,.016)}ok(near(T.S.face,Math.PI/2,.05),'walking +x: body faces +x (face '+T.S.face.toFixed(2)+')');
 const ph1=T.S.ph;for(let i=0;i<60;i++)T.step(w,.016);ok(near(T.S.ph,ph1)&&T.S.mv<.05,'standing still: phase stops and walk blend falls to 0');
 const keep=T.S.face;for(let i=0;i<30;i++)T.step(w,.016);ok(T.S.face===keep,'standing still: body keeps its facing');
 w={x:300,y:0,z:300,yaw:0,pitch:0,air:false};T.step(w,.016);ok(T.S.dist<=T.C.min+1e-9||T.S.dist<1,'teleport resets the dolly (no streaking across the map, dist '+T.S.dist.toFixed(2)+')');
 T.S.forced=true;ok(T.step(w,.016)===null,'forced first person (inside a room) returns no pose');T.S.forced=false;
 T.setMode('first');ok(T.S.mode==='first','setMode first');T.setMode('banana');ok(T.S.mode==='first','junk mode falls back to first');
 ok(T.toggle()==='third'&&T.toggle()==='first','toggle flips');}
// ---- limb pose ----
{const L0=T.limbPose(0,0,0,0,0);ok(L0.legL===0&&L0.legR===0&&L0.lean===0,'standing: legs straight, no lean');
 const L1=T.limbPose(Math.PI/2,1,0,0,0);ok(near(L1.legL,-L1.legR)&&near(L1.armL,-L1.armR)&&L1.legL*L1.armL<0,'walking: legs and arms swing in opposition');
 const Lr=T.limbPose(Math.PI/2,1,1,0,0);ok(Math.abs(Lr.legL)>Math.abs(L1.legL)&&Lr.lean>L1.lean,'running swings wider and leans more');
 const La=T.limbPose(1,1,0,1,0);ok(La.kneeL>.5&&La.armL<-1,'airborne: legs tucked, arms up');
 let finite=true;for(let i=0;i<500;i++){const L=T.limbPose(i*.37,(i%11)/10,(i%7)/6,i%3?0:1,i*.1);for(const k in L)if(!isFinite(L[k]))finite=false}ok(finite,'limb pose is finite everywhere')}
// ---- body (needs three r128) ----
let THREE=null;try{THREE=require('../test/three.min.js')}catch(e){}
if(!THREE)console.log('skip body checks: ../test/three.min.js not found');else{
 const b=T.makeBody(THREE);const P=b.userData.parts;let meshes=0,tri=0;b.traverse(o=>{if(o.isMesh){meshes++;tri+=o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3}});
 ok(['legL','legR','armL','armR','torso','cloak','head','hips','shadow'].every(k=>P[k]),'body has every named part');
 ok(meshes<=45,'body is small: '+meshes+' meshes, '+Math.round(tri)+' triangles');ok(tri<6000,'under 6,000 triangles');
 const box=new THREE.Box3().setFromObject(b);ok(box.min.y>=-.01&&box.max.y>1.6&&box.max.y<1.9,'body stands on y=0 and is about 1.7 m tall ('+box.max.y.toFixed(2)+')');
 // head of the body sits just below the eye height 1.68 of the first-person camera
 const hb=new THREE.Box3().setFromObject(P.head);ok(hb.max.y>1.6,'head top above 1.6 m');
 T.animate(b,T.limbPose(1.2,1,0,0,0),.016);ok(Math.abs(P.legL.rotation.x)>.1&&Math.abs(P.legR.rotation.x)>.1,'animate poses the legs');
 const m1=T.makeBody(THREE),m2=T.makeBody(THREE);const sig=o=>{const r=[];o.traverse(x=>{if(x.isMesh)r.push(x.position.toArray().map(v=>v.toFixed(3)).join(',')+x.material.color.getHex())});return r.join('|')};ok(sig(m1)===sig(m2),'body is deterministic (no random)');
 let hasRandom=/Math\.random|rnd\(/.test(require('fs').readFileSync(__dirname+'/tpcam.js','utf8').replace(/\/\/.*$/mg,''));ok(!hasRandom,'module never calls Math.random or rnd()');
}
console.log(fails?('\n'+fails+' FAILED'):'\nall passed');process.exit(fails?1:0);
