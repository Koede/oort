// Unit test for src/adopt/walkguard.py: extracts the injected JS and checks detours against a stub box. Run: node qa/walkguard/unit.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const py=fs.readFileSync(path.join(__dirname,'../../src/adopt/walkguard.py'),'utf8');
const js=py.split('_WG=r"""')[1].split('"""')[0];
const mk=(boxes)=>new Function("boxes",`let HLV=0;const bkxM=new Map(),bkxKey=(i,j)=>(i+8192)*16384+(j+8192);let bkxDirty=1,bkxN=-1;function bkxBuild(){bkxM.clear();for(const b of blk){for(let i=Math.floor((b.x0-.35)/4);i<=Math.floor((b.x1+.35)/4);i++)for(let j=Math.floor((b.z0-.35)/4);j<=Math.floor((b.z1+.35)/4);j++){const k=bkxKey(i,j);let c=bkxM.get(k);if(!c)bkxM.set(k,c=[]);c.push(b)}}bkxN=blk.length;bkxDirty=0};const window={};const blk=boxes;const blocked=(x,z)=>blk.some(b=>x>b.x0-.35&&x<b.x1+.35&&z>b.z0-.35&&z<b.z1+.35);${js};return {wkgGuard,wkgPush,WKG,wkgHit,wkgIn}`)(boxes);
const B={x0:0,x1:8,z0:0,z1:8};
const len=(a,pts)=>{let l=0,x=a.x,z=a.z;for(const p of pts){l+=Math.hypot(p[0]-x,p[1]-z);x=p[0];z=p[1]}return l};
// walk an agent along its path (stepping 0.2 m) and report the deepest intrusion into the raw box
function walk(G,a,box){let deep=0,guard=0;while(a.path.length&&guard++<20000){G.wkgGuard(a);const w=a.path[0],dx=w[0]-a.x,dz=w[1]-a.z,l=Math.hypot(dx,dz);if(l<.2){a.x=w[0];a.z=w[1];a.path.shift();continue}const ox=a.x,oz=a.z;a.x+=dx/l*.2;a.z+=dz/l*.2;G.wkgPush(a,ox,oz);deep=Math.max(deep,Math.min(a.x-box.x0,box.x1-a.x,a.z-box.z0,box.z1-a.z))}return {deep,guard}}
let n=0;const t=(name,f)=>{f();n++;console.log('ok',name)};
t('straight leg across a building is detoured round a corner',()=>{const G=mk([B]);const a={x:-4,z:4,y:0,path:[[14,4]]};const r=walk(G,a,B);assert(r.deep<=0,'entered the box, depth '+r.deep);assert(G.WKG.stats.det>=1)});
t('a clear leg is left alone',()=>{const G=mk([B]);const a={x:-4,z:-4,y:0,path:[[14,-4]]};G.wkgGuard(a);assert.deepStrictEqual(a.path,[[14,-4]]);assert.strictEqual(G.WKG.stats.det,0)});
t('goal at a door beside the wall: no detour round the whole building',()=>{const G=mk([B]);const a={x:4,z:14,y:0,path:[[4,8.4]]};G.wkgGuard(a);assert.deepStrictEqual(a.path,[[4,8.4]])});
t('goal just behind the building walks round, never through',()=>{const G=mk([B]);const a={x:4,z:-6,y:0,path:[[4,8.4]]};const r=walk(G,a,B);assert(r.deep<=0,'cut through, depth '+r.deep)});
t('goal inside a box (a yard post): enters from the nearest side, not across the far side',()=>{const G=mk([B]);const a={x:12,z:4,y:0,path:[[1,4]]};const r=walk(G,a,B);assert(Math.abs(a.x-1)<.3);assert(r.guard<2000)});
t('a walker already inside the box is not trapped',()=>{const G=mk([B]);const a={x:4,z:4,y:0,path:[[14,4]]};G.wkgGuard(a);assert.deepStrictEqual(a.path,[[14,4]])});
t('wkgPush undoes a step into a box and slides along the edge',()=>{const G=mk([B]);const a={x:-.1,z:4,y:0,path:[[14,4]],wkgS:new Set()};const ox=a.x,oz=a.z;a.x=.3;a.z=4.5;G.wkgPush(a,ox,oz);assert(a.x<=0.0001&&Math.abs(a.z-4.5)<1e-9)});
t('off boxes and other levels are ignored',()=>{const G=mk([{x0:0,x1:8,z0:0,z1:8,off:true}]);const a={x:-4,z:4,y:0,path:[[14,4]]};G.wkgGuard(a);assert.deepStrictEqual(a.path,[[14,4]])});
t('two buildings in a row: detours chain, nobody enters either',()=>{const B2={x0:10,x1:18,z0:0,z1:8};const G=mk([B,B2]);const a={x:-4,z:4,y:0,path:[[24,4]]};let deep=0,g=0;while(a.path.length&&g++<30000){G.wkgGuard(a);const w=a.path[0],dx=w[0]-a.x,dz=w[1]-a.z,l=Math.hypot(dx,dz);if(l<.2){a.x=w[0];a.z=w[1];a.path.shift();continue}a.x+=dx/l*.2;a.z+=dz/l*.2;for(const b of[B,B2])deep=Math.max(deep,Math.min(a.x-b.x0,b.x1-a.x,a.z-b.z0,b.z1-a.z))}assert(deep<=0,'depth '+deep)});
console.log(n+' passed');
