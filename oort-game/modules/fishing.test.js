// node oort-game/modules/fishing.test.js
// Headless check of the fish swap: fiFishFit (pure) and FI.setFishGeometry (with a stub THREE and scene).
const fs=require('fs'),path=require('path'),vm=require('vm');
let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};

// minimal THREE stub: only what setFishGeometry touches
class Attr{constructor(a,s){this.array=a;this.itemSize=s}}
class Geo{constructor(){this.attributes={};this.index=null}setAttribute(k,a){this.attributes[k]=a}setIndex(a){this.index=a}}
class Mat{constructor(o){Object.assign(this,o||{})}}
class IMesh{constructor(g,m,cap){this.geometry=g;this.material=m;this.instanceMatrix={count:cap};this.count=0;this.visible=true}}
class Scene{constructor(){this.children=[]}add(o){this.children.push(o)}remove(o){this.children=this.children.filter(x=>x!==o)}}
const THREE={BufferGeometry:Geo,BufferAttribute:Attr,InstancedBufferAttribute:Attr,InstancedMesh:IMesh,MeshLambertMaterial:Mat,Color:class{constructor(h){this.h=h}}};
const scene=new Scene();

// load the module as the game does (one shared script scope)
const src=fs.readFileSync(path.join(__dirname,'fishing.js'),'utf8');
const ctx=vm.createContext({THREE,scene,console});
vm.runInContext(src,ctx);
const run=s=>vm.runInContext(s,ctx);

// 1. fiFishFit: a fish 0.6 m long, shifted far away, nose (the wider head) at +z
const pos=[];
const verts=[[0,0.1,0.3],[0,-0.1,0.3],[0.04,0,0.3],[-0.04,0,-0.3],[0,0.1,-0.3],[0,-0.1,-0.3],[0,0,0]];
for(const[x,y,z]of verts)pos.push(x+5,y+2,z+7);
const P=new Float32Array(pos);
const F=run('fiFishFit');
const out=F(P);
let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
for(let i=0;i<out.length;i+=3){x0=Math.min(x0,out[i]);x1=Math.max(x1,out[i]);y0=Math.min(y0,out[i+1]);y1=Math.max(y1,out[i+1]);z0=Math.min(z0,out[i+2]);z1=Math.max(z1,out[i+2])}
ok(Math.abs(z1-z0-1.3)<1e-5,'length 1.3 m, got '+(z1-z0));
ok(Math.abs((z0+z1)/2)<1e-6&&Math.abs((x0+x1)/2)<1e-6&&Math.abs((y0+y1)/2)<1e-6,'centred on the box');
// the vertex at z=+0.3 (wide head) must still sit at the +z end
const headZ=out[2*3+2];ok(headZ>0.6&&headZ<=0.65+1e-6,'head at +z end, got '+headZ);
const tailZ=out[3*3+2];ok(tailZ<-0.6,'tail at -z end, got '+tailZ);
ok(Math.abs(out[2*3]-0.04*(1.3/0.6))<1e-5,'uniform scale keeps proportions');
ok(P[0]===Math.fround(5)&&P[2]===Math.fround(7.3)&&P.length===21,'input array not mutated');

// 2. setFishGeometry with a model: swaps the mesh, keeps the school count and the 200 capacity
run('FI.inited=1;FI.mat={fish:new THREE.MeshLambertMaterial({color:0xffffff})};FI.fishGeoProc=new THREE.BufferGeometry();'+
    'FI.fishGeoProc.setAttribute("position",new THREE.BufferAttribute(new Float32Array([0,0,0,0,0,1]),3));'+
    'FI.fish=new THREE.InstancedMesh(FI.fishGeoProc,FI.mat.fish,200);FI.fish.count=37;FI.fish.frustumCulled=false;scene.add(FI.fish);');
const oldFish=run('FI.fish');const procGeo=run('FI.fishGeoProc');
const model=new Geo();
model.setAttribute('position',new Attr(new Float32Array(verts.flatMap(v=>v)),3));
model.setAttribute('color',new Attr(new Float32Array(verts.map(()=>1)),3));
ctx.__model=model;
ok(run('FI.setFishGeometry(__model)')===true,'swap returns true');
const newFish=run('FI.fish');
ok(newFish!==oldFish,'a new instanced mesh replaces the old one');
ok(scene.children.indexOf(oldFish)===-1&&scene.children.indexOf(newFish)!==-1,'scene holds only the new fish');
ok(newFish.count===37,'school count kept');
ok(newFish.instanceMatrix.count===200,'capacity kept at 200');
ok(newFish.material.vertexColors===true,'vertex colours on when the model has them');
ok(newFish.geometry!==model,'the module copies the model, does not share it');
ok(newFish.geometry.attributes.position.itemSize===3,'position attribute fit');
ok(run('FI.fishModel')===1,'flag set for a model');

// 3. null: falls back to the drawn fish
ok(run('FI.setFishGeometry(null)')===true,'fallback returns true');
ok(run('FI.fish').geometry===procGeo,'fallback uses the drawn geometry');
ok(run('FI.fish').material.vertexColors===false,'no vertex colours on the drawn fish');
ok(run('FI.fishModel')===0,'flag cleared');
ok(run('FI.fish').count===37,'count survives the fallback');

// 4. a model without colours turns vertex colours off
const plain=new Geo();plain.setAttribute('position',new Attr(new Float32Array(verts.flatMap(v=>v)),3));ctx.__plain=plain;
run('FI.setFishGeometry(__plain)');
ok(run('FI.fish').material.vertexColors===false,'no colour attribute, no vertex colours');

console.log(n-fails+'/'+n+' checks passed');
if(fails)process.exit(1);
