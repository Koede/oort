const {boot,begin}=require('/mnt/project-files/oort-game/qa/lib.js');
(async()=>{const {b,p,errs}=await boot();await begin(p,800);
const r=await p.evaluate(()=>{const O=__oort,G=OORT_WG;O.ST.beam=500;OORT.emit('wg.crossing',{ford:1,x:34,z:-32,n:400});const q0=G.queue().length;
 for(let k=0;k<2000;k++)__oort.sim(.25);
 const rep=G.report();return {q0,q1:G.queue().length,bridges:G.WG.bridges.map(b=>({k:b.k,cells:b.cells.length,y:b.y})),floor:G.floor(34,-32),beam:O.ST.beam,stats:rep.stats,wornWet:rep.wornWet,pavedWet:rep.pavedWet,wet:G.WG.stats.wet,near:G.WG.stats.near}});
console.log(JSON.stringify(r));console.log('errs',errs.filter(e=>!/Failed to load|Fetch API/.test(e)).slice(0,4));await b.close()})();
