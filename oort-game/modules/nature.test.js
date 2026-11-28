// Headless tests for modules/nature.js LOD (mid-distance hand over). Run: node oort-game/modules/nature.test.js
// Needs three r128 at ../test/three.min.js. Loads nature.js into a stub game closure (no GL: geometry, instancing and tick logic only).
const fs=require('fs'),path=require('path');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const THREE=require(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
const src=fs.readFileSync(path.join(__dirname,'nature.js'),'utf8');
function mk(MID,seed,N){const trees=[];let s=seed||7;const r=()=>(s=(Math.imul(s,1103515245)+12345)>>>0)/4294967296;
  for(let i=0;i<(N||500);i++){const a=r()*6.283,d=5+r()*160;trees.push({x:Math.sin(a)*d,z:Math.cos(a)*d,y:0,h:6+r()*8,s:.6+r()*.4,ry:r()*6.28})}
  const scene={add(){}},cam={position:new THREE.Vector3(0,2,0)},TR={visible:true},hAt=()=>0,handlers={},OORT={on(e,n,f){handlers[n]=f},seasons:{u:{month:6,snow:0}}};
  const f=new Function('THREE','scene','cam','TR','trees','hAt','OORT','window',src+';NT.MID='+MID+';return{NT,nInit,nTick,nTierW,nBounds}');
  const win={};const g=f(THREE,scene,cam,TR,trees,hAt,OORT,win);return{g,cam,trees}}
// 1. tier weights: sum to 1, monotone hand over, solid outside the bands
for(const bs of[[70],[42,70]]){const W=bs.length>1?7:12,out=[0,0,0],{g}=mk(0);let bad=0,solid=0;
  for(let d=0;d<=200;d+=.5){g.nTierW(d,bs,W,out);const sm=out.slice(0,bs.length+1).reduce((a,b)=>a+b);if(Math.abs(sm-1)>1e-9)bad++;if(out.some(v=>v>.999))solid++}
  ok(bad===0,`weights sum to 1 for boundaries ${bs} (W ${W})`);ok(solid>300,`most distances are a single solid tier (${solid}/401)`)}
{const out=[0,0],{g}=mk(0);g.nTierW(40,[70],12,out);ok(out[0]===1&&out[1]===0,'near tree is fully near');g.nTierW(100,[70],12,out);ok(out[0]===0&&out[1]===1,'distant tree is fully far');g.nTierW(70,[70],12,out);ok(Math.abs(out[0]-.5)<1e-9,'half and half at the boundary')}
// 2. init builds 8 tree draw calls by default, 12 with the mid tier
for(const MID of[0,1]){const{g,cam}=mk(MID);g.nInit();const NT=g.NT;ok(NT.on===1&&NT.ready===1,`init ok (MID ${MID}): ${NT.why}`);
  ok(NT.sp.length===4&&NT.sp.every(s=>s.tiers.length===(MID?3:2)),`4 species, ${MID?3:2} tiers each`);
  ok(NT.calls===4*(MID?3:2)+5,`draw calls ${NT.calls} (${MID?'trees 12':'trees 8'} plus 5 cover)`);
  const tr=NT.sp.map(s=>s.tiers.map(t=>t.tris));ok(tr.every(t=>t.every((v,i)=>i===0||v<t[i-1])),'each tier has fewer triangles than the one nearer: '+JSON.stringify(tr));
  if(MID)ok(tr.every(t=>t[1]>=14&&t[1]<=80),'mid meshes are 14 to 80 triangles');
  // 3. tick: every tree is drawn at least once, blend band trees twice, slices tile 0..1
  for(const x of[0,30,55,66,70,76,95,150]){cam.position.set(x,2,0);g.nTick();
    const placed=NT.sp.reduce((a,s)=>a+s.tiers.reduce((b,t)=>b+t.I.count,0),0),st=NT.stats;
    ok(placed>=NT.items.length,`cam x=${x}: ${placed} instances for ${NT.items.length} trees, ${st.blending} blending, ${st.treeTris} tris`);
    // per tree tiling: rebuild from instance data by position is overkill; check ranges instead
    let badR=0;for(const s of NT.sp)for(const t of s.tiers){const a=t.I.geometry.attributes.aFade.array;for(let i=0;i<t.I.count;i++){const lo=a[2*i],hi=a[2*i+1];if(!(lo>=0&&hi>lo&&hi<=2))badR++}}
    ok(badR===0,`cam x=${x}: all fade slices valid (lo>=0, hi>lo)`)}}
// 4. tiling: for a tree in the band the slices of its tiers cover [0,1) with no gap or overlap
{const{g,cam}=mk(1,3,1);g.nInit();const NT=g.NT;let gap=0,checked=0;
  for(let x=-40;x<=130;x+=1.7){cam.position.set(x,2,0);g.nTick();const sl=[];
    for(const s of NT.sp)for(const t of s.tiers)for(let i=0;i<t.I.count;i++){const a=t.I.geometry.attributes.aFade.array;sl.push([a[2*i],Math.min(1,a[2*i+1])])}
    sl.sort((a,b)=>a[0]-b[0]);let e=0;for(const[lo,hi]of sl){if(Math.abs(lo-e)>1e-2)gap++;e=hi}if(Math.abs(e-1)>1e-2)gap++;checked++}
  ok(checked>90&&gap===0,`slices of one tree's tiers tile [0,1) with no gap on ${checked} camera positions (tolerance .01 from the .004 weight cut)`)}
// 5. shader source: fade chunk present and valid-looking
{const{g}=mk(0);g.nInit();const m=g.NT.sp[0].near.material,sh={uniforms:{},vertexShader:'#include <common>\n#include <color_vertex>',fragmentShader:'#include <common>\nvoid main(){\n#include <clipping_planes_fragment>\n}'};m.onBeforeCompile(sh);
  ok(/attribute vec2 aFade/.test(sh.vertexShader)&&/vFade=aFade/.test(sh.vertexShader),'vertex shader reads aFade');ok(/discard/.test(sh.fragmentShader)&&/varying vec2 vFade/.test(sh.fragmentShader),'fragment shader dithers with discard');
  ok(m.customProgramCacheKey()==='nt-fade','tree material has its own program cache key (cover material is separate)')}
console.log(fails?`${fails} FAILED`:'all passed');process.exit(fails?1:0);
