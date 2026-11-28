// Headless check for the terrace need rule in modules/hill.js (27 Nov 2026, "too many terraces built for no reason other than cliff gradient").
// Run: node oort-game/modules/hill.need.test.js
// Loads the pre-change file (hill.pre-need.js.bak) and the new hill.js in two Node VM contexts with the game's heightfield (src/hgt.json),
// runs the same planner on several seeds, and counts terraces built before and after. House lots are SYNTHETIC here (the real layout is only in the game);
// the in-game check is listed in hill.need.ADOPT.md.
const fs=require('fs'),path=require('path'),vm=require('vm');
const DIR=__dirname,SRC=path.join(DIR,'..','src');
let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};

// the game's heightfield: 171 x 116 Int16 samples at 2 m, /100 (same decode and bilinear as oort-private.html hT/hAt)
const J=JSON.parse(fs.readFileSync(path.join(SRC,'hgt.json'),'utf8')),b=Buffer.from(J.d,'base64'),H=new Int16Array(b.length/2);
for(let i=0;i<H.length;i++)H[i]=(b[2*i]|b[2*i+1]<<8)<<16>>16;
const clamp=(v,a,c)=>Math.min(c,Math.max(a,v));
const hT=(x,z)=>{const fx=clamp((x+170)/2,0,169.999),fz=clamp((z+230)/2,0,114.999),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=j*171+i;return((H[a]*(1-u)+H[a+1]*u)*(1-v)+(H[a+171]*(1-u)+H[a+172]*u)*v)/100};
const hV=new Float32Array(171*116);for(let j=0;j<116;j++)for(let i=0;i<171;i++)hV[j*171+i]=hT(-170+2*i,-230+2*j);
const hAt=(x,z)=>{const fx=clamp((x+170)/2,0,169.999),fz=clamp((z+230)/2,0,114.999),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=j*171+i;return(hV[a]*(1-u)+hV[a+1]*u)*(1-v)+(hV[a+171]*(1-u)+hV[a+172]*u)*v};

const GW=170,GH=115;
function makeCtx(file){
 const ctx={console,Math,Float32Array,Uint8Array,Int32Array,Map,Set,JSON,
  THREE:{},window:{},GW,GH,hAt,clamp,lots:[],tread:new Float32Array(GW*GH),
  CI:x=>clamp((x+170)>>1,0,GW-1),CJ:z=>clamp((z+230)>>1,0,GH-2),WORLD_SEED:1};
 vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(DIR,file),'utf8'),ctx,{filename:file});
 return ctx;
}
// one planner run: the same call hlInit makes, minus the Three.js meshes
function plan(ctx,seed){
 return vm.runInContext(`(function(){const seed=${seed};HL.paths=[];HL.dead=new Set();HL.terr=[];
   const R=hlRng(seed^0x77),avoid=[{x:0,z:-185,r:20}];
   const p=hlPlan({seed,h:hAt,river:[],avoid,xmin:-164,xmax:164,zmin:-226,zmax:-92});
   return{p,R}})()`,ctx);
}
// synthetic house lots (8 m square footprints, 12 m apart)
const lotAt=(x,z)=>({done:1,b:{x0:x-4,x1:x+4,z0:z-4,z1:z+4}});
const SCEN={
 none:[],
 footRow:(()=>{const a=[];for(let x=-60;x<=60;x+=12)a.push(lotAt(x,-98));return a})(),
 hillTown:(()=>{const a=[];for(let x=-60;x<=60;x+=12)for(let z=-124;z<=-94;z+=12)a.push(lotAt(x,z));return a})()
};
const SEEDS=[5,7,99,20261126];

const oldCtx=makeCtx('hill.pre-need.js.bak'),newCtx=makeCtx('hill.js');
const rows=[];
for(const seed of SEEDS){
 // before: the old planner builds every candidate it finds (wall, slab, cell block) at startup
 const o=plan(oldCtx,seed);
 const before=vm.runInContext(`HL.terr=hlTerraces(__p,__R);HL.terr.length`,Object.assign(oldCtx,{__p:o.p,__R:o.R}));
 // after: same planner, same candidates; a candidate is built only when something needs it
 const n=plan(newCtx,seed);
 vm.runInContext(`HL.cand=hlTerraces(__p,__R);HL.terr=[];HL.cand.length`,Object.assign(newCtx,{__p:n.p,__R:n.R}));
 const cand=vm.runInContext('HL.cand.length',newCtx);
 ok(cand===before,`seed ${seed}: candidate siting unchanged by the rule (${cand} candidates)`);
 const res={seed,candidates:before};
 for(const [name,lots] of Object.entries(SCEN)){
  newCtx.lots.length=0;newCtx.lots.push(...lots);
  vm.runInContext('HL.terr=[];HL.cand.forEach(t=>{t.on=0;t.skip=0;t.id=0});HL.dead=new Set()',newCtx);
  const built=vm.runInContext('hlPromote();HL.terr.length',newCtx);
  res[name]=built;
  // every built terrace is needed, ids are 0..n-1 in promotion order
  const allNeeded=vm.runInContext('HL.terr.every(t=>hlNeeded(t))',newCtx);
  const idsOk=vm.runInContext('HL.terr.every((t,i)=>t.id===i)',newCtx);
  ok(allNeeded&&idsOk,`seed ${seed} ${name}: built terraces are needed and numbered in order (${built})`);
  if(name==='none')ok(built===0,`seed ${seed} none: no houses and no wear gives no terraces`);
  // monotone: taking the houses away does not remove a built terrace
  newCtx.lots.length=0;
  const again=vm.runInContext('hlPromote();HL.terr.length',newCtx);
  ok(again===built,`seed ${seed} ${name}: built terraces stay when the need goes (${again})`);
 }
 ok(res.hillTown<=before&&res.footRow<=before,`seed ${seed}: built never exceeds candidates`);
 rows.push(res);
}
console.log('\nterraces built per seed (candidates = what the old file built at startup):');
console.log('seed      old_built  none  footRow  hillTown');
for(const r of rows)console.log(String(r.seed).padEnd(10)+String(r.candidates).padEnd(11)+String(r.none).padEnd(6)+String(r.footRow).padEnd(9)+String(r.hillTown));
const sumOld=rows.reduce((s,r)=>s+r.candidates,0),sumFoot=rows.reduce((s,r)=>s+r.footRow,0),sumTown=rows.reduce((s,r)=>s+r.hillTown,0);
console.log(`totals over ${SEEDS.length} seeds: old ${sumOld}, footRow ${sumFoot}, hillTown ${sumTown}`);
ok(sumFoot<sumOld,'the rule removes terraces that nothing needs (footRow scenario)');
console.log(fails?`\n${fails} FAILED`:'\nall checks passed');
process.exit(fails?1:0);
