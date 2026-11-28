// node fx.test.js : headless checks for fx.disasters.js, fx.rubble.js and fx.walls.js with a stub THREE (no WebGL needed)
const fs=require('fs');
const FXD=require('./fx.disasters.js'),FXRUB=require('./fx.rubble.js'),FXW=require('./fx.walls.js');
const DIS=require('./disasters.js');
let pass=0,fail=0;const ck=(n,ok,d='')=>{if(ok){pass++}else{fail++}console.log((ok?'PASS ':'FAIL ')+n+(d?' :: '+d:''))};

// ---- stub THREE: just enough of the r128 surface the modules use ----
class Vec{constructor(){this.x=0;this.y=0;this.z=0}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
class Obj{constructor(){this.children=[];this.position=new Vec();this.rotation={x:0,y:0,z:0};this.scale=new Vec();this.scale.set(1,1,1);this.visible=true}
 add(o){this.children.push(o);return this}
 remove(o){const i=this.children.indexOf(o);if(i>=0)this.children.splice(i,1);return this}}
class Group extends Obj{}
class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}}
class InstancedMesh extends Obj{constructor(g,m,cap){super();this.geometry=g;this.material=m;this._cap=cap;this.count=cap;
 this.instanceMatrix={array:new Float32Array(cap*16),needsUpdate:false};this.instanceColor=null;this.colors=[]}
 setColorAt(i,c){if(!this.instanceColor)this.instanceColor={array:new Float32Array(this._cap*3),needsUpdate:false};this.colors[i]=c}}
class Geo{constructor(){this.attributes={}}setAttribute(n,a){this.attributes[n]=a;return this}setIndex(i){this.index=i;return this}dispose(){this.disposed=true}}
class Attr{constructor(arr,n){this.array=arr;this.count=arr.length/n}}
class Mat{constructor(o){Object.assign(this,o||{})}}
class Col{constructor(h){this.h=h}}
const THREE={Group,Mesh,InstancedMesh,Color:Col,
 BufferGeometry:Geo,Float32BufferAttribute:Attr,BufferAttribute:Attr,
 ConeGeometry:class extends Geo{},SphereGeometry:class extends Geo{},BoxGeometry:class extends Geo{},
 MeshBasicMaterial:Mat,MeshLambertMaterial:Mat,DoubleSide:2};
const scene=new Group();
const active=(m,i)=>{const o=i*16;return m.instanceMatrix.array[o]>0};
const nActive=m=>{let n=0;for(let i=0;i<m._cap;i++)if(active(m,i))n++;return n};

// ---- fx.disasters ----
const fx=FXD.make({THREE,scene,ground:()=>0.5,grid:()=>({W:20,H:20,cs:2,x0:0,z0:0}),cfg:{maxFlames:4,maxSmoke:12,maxRubble:20,rubblePer:2}});
const H=fx.hooks;
H.fireStart({id:'f1',x:10,z:10,stage:'smoulder'});
ck('fire start takes a flame slot',fx.stats().flames===1&&fx.stats().flameSlots===1);
H.fireBlaze({id:'f1',x:10,z:10,stage:'blaze'});
ck('blaze recolours the flame, no new slot',fx.stats().flames===1&&fx.stats().flameSlots===1);
for(let i=0;i<4;i++)fx.update(.25,1+i*.25); // dt is clamped to .25 s a frame, so step like a game
ck('flame is drawn with a real scale after update',nActive(fx.root.children[0])===1,'active='+nActive(fx.root.children[0]));
ck('smoke is emitted while a fire burns',fx.stats().smoke>=1,'smoke='+fx.stats().smoke);
H.fireOut({id:'f1'});
ck('fire out frees the slot',fx.stats().flames===0&&fx.stats().flameSlots===0);
for(let i=0;i<10;i++)H.fireStart({id:'c'+i,x:i,z:i});
ck('flames never exceed the cap',fx.stats().flames<=4,'flames='+fx.stats().flames);
fx.update(5,5);
ck('smoke never exceeds its cap',fx.stats().smoke<=12,'smoke='+fx.stats().smoke);

// flicker is deterministic: same fire, same time, same matrices
const a=FXD.make({THREE,scene:new Group(),ground:()=>0,grid:()=>null}),b=FXD.make({THREE,scene:new Group(),ground:()=>0,grid:()=>null});
a.hooks.fireStart({id:'d',x:3,z:4,stage:'smoulder'});b.hooks.fireStart({id:'d',x:3,z:4,stage:'smoulder'});
a.update(.3,2.5);b.update(.3,2.5);
const fa=a.root.children.find(c=>c.instanceMatrix),fb=b.root.children.find(c=>c.instanceMatrix);
ck('flicker identical for the same id and time',fa&&fb&&Array.from(fa.instanceMatrix.array).join()===Array.from(fb.instanceMatrix.array).join());

// flood: one quad per wet cell, hidden when dry, rebuilt only on change
const F=FXD.make({THREE,scene:new Group(),ground:()=>0,grid:()=>({W:10,H:10,cs:2,x0:0,z0:0}),cfg:{datum:0}});
F.hooks.flood(new Set(),0.5);
ck('no flood when the set is empty',F.stats().floodCells===0);
F.hooks.flood(new Set([0,1,10,11]),0.5);
ck('flood: 4 cells give 4 quads',F.stats().floodCells===4,'cells='+F.stats().floodCells);
const floodMesh=F.root.children.find(c=>c.geometry&&c.geometry.attributes&&c.geometry.attributes.position);
ck('flood water sits at stage + datum + lift',floodMesh&&Math.abs(floodMesh.geometry.attributes.position.array[1]-(0.5+FXD.DEF.floodLift))<1e-9);
F.hooks.flood(new Set([0,1,10,11]),0.5);
ck('same flood is not rebuilt',F.stats().floodCells===4);
F.hooks.flood(new Set([0,1,10,11]),0);
ck('dry stage hides the water',!floodMesh.visible);

// debris: bury then unbury frees the same slots, twice the same cells is idempotent
const D=FXD.make({THREE,scene:new Group(),ground:()=>0,grid:()=>({W:10,H:10,cs:2,x0:0,z0:0}),cfg:{maxRubble:8,rubblePer:2}});
D.hooks.bury([0,1,2],true);
const used=D.stats().rubbleSlots;
D.hooks.bury([0,1,2],true);
ck('burying twice adds nothing',D.stats().rubbleSlots===used&&used===6,'used='+used);
D.hooks.bury([0,1,2],false);
ck('clearing frees the debris',D.stats().rubbleSlots===0&&D.stats().buriedCells===0);
D.hooks.bury([0,1,2,3,4,5],true);
ck('debris stops at the cap',D.stats().rubbleSlots===8,'used='+D.stats().rubbleSlots);

// fire lanes: one strip per distinct line, oriented along it
const L=FXD.make({THREE,scene:new Group(),ground:()=>0,grid:()=>null});
L.hooks.clearLane(0,0,10,0,6);L.hooks.clearLane(0,0,10,0,6);L.hooks.clearLane(5,5,5,5,6);
ck('lane: duplicates ignored, zero-length ignored',L.stats().lanes===1,'lanes='+L.stats().lanes);
const strip=L.root.children.find(c=>c.rotation&&c.scale&&c.scale.x===10);
ck('lane runs along its line',strip&&Math.abs(strip.rotation.y)<1e-9&&strip.scale.x===10);

// every VIEW hook disasters.js calls has a drawer (logic hooks such as spoil, mood or take are not drawn)
const src=fs.readFileSync(__dirname+'/disasters.js','utf8');
const VIEW=['damage','setOpen','ruin','fireStart','fireBlaze','fireOut','flood','bury','clearLane','displace'];
const called=new Set([...src.matchAll(/hook\('(\w+)'/g)].map(m=>m[1]));
const handled=new Set([...Object.keys(fx.hooks),...Object.keys(FXRUB.make({THREE,scene:new Group()}).hooks)]);
const missing=VIEW.filter(n=>called.has(n)&&!handled.has(n));
ck('every view hook disasters.js calls has a drawer',missing.length===0,'missing: '+missing.join(', '));
ck('disasters.js still calls the view hooks it is meant to',VIEW.every(n=>called.has(n)),'not called: '+VIEW.filter(n=>!called.has(n)).join(', '));

// ---- fx.rubble ----
const R=FXRUB.make({THREE,scene:new Group(),ground:()=>0});
const hb={id:'h1',x:20,z:20,y:0,rad:4};
R.hooks.damage(hb,60);
ck('scorched house gets soot',R.flags('h1').soot===true&&R.stats().shown===1);
R.hooks.setOpen(hb,false);
ck('shut after a fire: boarded, not wet',R.flags('h1').boarded===true&&R.flags('h1').wet===false);
R.hooks.damage(hb,100);R.hooks.setOpen(hb,true);
ck('repaired and open: nothing shown',R.stats().shown===0,'shown='+R.stats().shown);
R.hooks.setOpen(hb,false);
ck('shut at full health: flood wet line',R.flags('h1').wet===true&&R.flags('h1').boarded===false);
R.hooks.setOpen(hb,true);
R.hooks.ruin(hb);
ck('ruin: rubble, no boards',R.flags('h1').ruin===true&&R.flags('h1').boarded===false);
const rg=R.root.children.find(g=>g.name==='fx.rubble.h1');
ck('ruin pile has blocks',rg&&rg.children.length===7,'blocks='+(rg&&rg.children.length));
R.hooks.displace({id:'h2',x:30,z:20,y:0,rad:4},3,4);
ck('displaced folk get tents (max 3)',R.stats().displaced===1&&R.root.children.find(g=>g.name==='fx.rubble.h2').children.length===3);
R.look({id:'s1',x:40,z:20,y:0,rad:4},{id:'s1',boarded:true,soot:false,wetLine:false,rubble:false,roofGone:true});
ck('upgrade look: boarded and roof-gone reported',R.flags('s1').boarded===true&&R.stats().roofGone===1);
R.remove('h1');
ck('remove drops the building',R.stats().buildings===2&&!R.flags('h1'));

// ---- fx.walls ----
const GW=6,GH=6,solid=new Uint8Array(GW*GH);
const W=FXW.make({THREE,scene:new Group(),GW,GH,solid,ground:()=>0});
// a horizontal run on row 2: cells 12..17, with a gate at 14 and 15 (left open)
const run=[12,13,16,17];
for(const c of run){solid[c]|=8;W.drawWall(c)}
W.sync();
ck('wall run: 4 body blocks',W.stats().walls===4,'walls='+W.stats().walls);
ck('wall run: 4 ends get posts (gate jambs and run ends)',W.stats().posts===4,'posts='+W.stats().posts);
ck('wall cells are solid cells the game reads',W.isWall(12)&&!W.isWall(14));
// take one out (wallDown) and the sync drops it
solid[13]&=~8;W.undrawWall(13);W.sync();
ck('wall taken down: sync removes it',W.stats().walls===3,'walls='+W.stats().walls);
// cell 12 is now a lone stub (no neighbours), so it still gets a post; 13 is gone and gets none
ck('run ends re-post: 12 (stub), 16 and 17 (gate jamb, run end)',W.stats().posts===3,'posts='+W.stats().posts);
// debounce: many draws, one rebuild on update
const before=W.stats().rebuilds;
for(const c of[18,24,30])solid[c]|=8;
W.drawWall(18);W.drawWall(24);W.drawWall(30);
W.update(0.1);
ck('update does not rebuild inside the debounce window',W.stats().rebuilds===before);
W.update(0.3);
ck('update rebuilds after the debounce window',W.stats().rebuilds===before+1&&W.stats().walls===6,'walls='+W.stats().walls);
// cap
const big=new Uint8Array(40*40);for(let i=0;i<big.length;i++)big[i]=8;
const Wb=FXW.make({THREE,scene:new Group(),GW:40,GH:40,solid:big,ground:()=>0,cfg:{maxWalls:50}});
const sb=Wb.sync();
ck('walls stop at the cap and report the rest',sb.walls===50&&sb.dropped===1550,JSON.stringify(sb));

// ---- static: no Math.random or wall-clock seeds in the drawing modules ----
for(const f of['fx.disasters.js','fx.rubble.js','fx.walls.js']){
 const t=fs.readFileSync(__dirname+'/'+f,'utf8');
 ck(f+' calls no Math.random() or Date.now()',!/Math\.random\s*\(|Date\.now\s*\(/.test(t));
}

console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
