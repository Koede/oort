// paving pace: runs 60 days twice (old thresholds, new thresholds) and prints paved cell counts per 10 days; also edges inside the town square (must be 0)
const {boot,begin}=require('../lib');
(async()=>{const out={};for(const [name,cfg] of [['old',{g:40,c:140,hg:3,hc:5}],['new',null]]){
 const {b,p}=await boot({viewport:{width:600,height:400}});await begin(p,800);
 out[name]=await p.evaluate(([cfg])=>{const o=__oort,F=__footsink,P=window.__wppave;if(cfg)Object.assign(P,cfg);OORT.clock.paused=true;const rows=[];let last=-1;const d0=OORT.clock.day;
  for(let k=0;k<60*480/.25;k++){o.sim(.25);const d=OORT.clock.day-d0;if(d%10===0&&d!==last&&d>0){last=d;let g=0,c=0;for(let i=0;i<F.lvA.length;i++){if(F.lvA[i]===2)g++;else if(F.lvA[i]===3)c++}rows.push([d,g,c,o.agents.length])}}
  let inSq=0;const W=__wornpath;for(const e of W.E.values()){for(const c of[e.a,e.b]){const dx=-169+2*(c%170),dz=-229+2*((c/170)|0)+66;if(dx*dx+dz*dz<28*28)inSq++}}return{rows,inSq}},[cfg]);await b.close()}
 console.log(JSON.stringify(out))})();
