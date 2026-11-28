// real-build check for detour bridges: runs days, reports scan results and any bridges raised
const {boot,begin}=require('/mnt/project-files/oort-game/qa/lib.js');
(async()=>{const {b,p,errs}=await boot();await begin(p,800);
const r=await p.evaluate(()=>{const O=__oort,G=OORT_WG;O.ST.beam=800;const out=[];
 for(let d=0;d<14;d++){for(let k=0;k<400;k++)__oort.sim(.25);const s=G.detourScan();out.push({d,scan:s&&{x:s.x|0,z:s.z|0,span:+s.span.toFixed(1),saved:s.saved|0,ratio:+s.ratio.toFixed(1)},br:G.WG.bridges.length,det:G.WG.detours,q:G.queue().length})}
 return {out,beam:O.ST.beam,bridges:G.WG.bridges.map(b=>({k:b.k,x:b.x|0,z:b.z|0,L:b.L,cells:b.cells.length})),rep:G.report().lotsWet,save:G.bridgeSave()}});
console.log(JSON.stringify(r,null,1).slice(0,3000));console.log('errs',errs.filter(e=>!/Failed to load|Fetch API/.test(e)).slice(0,4));await b.close()})();
