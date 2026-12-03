// Continuous-day probe: grows the city (NB buildings, NA people), then runs the clock through whole game days
// with sim(DT) and records every step (dayF, ms, people). No clock jumps, so the real dawn transition is measured.
// Run: OORT_HTML=... NB=150 NA=600 DAYS=2 DT=.25 LABEL=x node contprobe.js
const {boot,begin}=require('../lib');
const NB=+process.env.NB||150,NA=+process.env.NA||600,DAYS=+process.env.DAYS||2,DT=+process.env.DT||.25,LABEL=process.env.LABEL||'cont';
(async()=>{
const {b,p,errs}=await boot();await begin(p,1500);
const grown=await p.evaluate(([nb,na])=>{const o=__oort,kinds=['hall','hall','tower','dome','hall'];let made=0;
  for(let k=0;made<nb&&k<nb*4;k++){if(o.EV('inst0')(5+k%9,kinds[k%kinds.length]))made++}
  let g=0;while(o.agents.length<na&&g++<na*3)o.EV('hmArrive')();return {lots:o.lots.filter(l=>l.done).length,agents:o.agents.length}},[NB,NA]);
console.log('grown',JSON.stringify(grown));
await p.waitForTimeout(1000);
// equivalence: the indexed blocked() must match the original linear scan on random and collider-edge points
if(process.env.EQ){const eq=await p.evaluate(()=>__oort.EV(`(()=>{let bad=0,hits=0,n=0;const ref=(x,z)=>blk.some(b=>!b.off&&(b.lv==null||b.lv===HLV)&&x>b.x0-.35&&x<b.x1+.35&&z>b.z0-.35&&z<b.z1+.35);
 for(let i=0;i<40000;i++){let x,z;if(i%2){x=-170+Math.random()*340;z=-230+Math.random()*230}else{const b=blk[i%blk.length];x=b.x0-.4+Math.random()*(b.x1-b.x0+.8);z=b.z0-.4+Math.random()*(b.z1-b.z0+.8)}
  const r=ref(x,z),g=blocked(x,z);n++;if(r!==g)bad++;if(r)hits++}return {n,bad,hits,blk:blk.length}})()`));console.log('EQ',JSON.stringify(eq))}
const series=[];
for(let d=0;d<DAYS;d++){
  const s=await p.evaluate(([dt])=>{const o=__oort,out=[];const T0=o.EV('Math.floor(OORT.clock.T)');let n=0;
    while(o.EV('Math.floor(OORT.clock.T)')===T0&&n<20000){const f=o.EV('OORT.clock.T%1');const a=performance.now();o.sim(dt);out.push([+f.toFixed(4),+(performance.now()-a).toFixed(2),o.agents.length]);n++}
    return out},[DT]);
  series.push(...s);
  const ms=s.map(x=>x[1]).sort((a,b)=>a-b);
  console.log(JSON.stringify({day:d,steps:s.length,mean:+(ms.reduce((a,b)=>a+b,0)/ms.length).toFixed(2),p99:ms[Math.floor(ms.length*.99)],max:ms[ms.length-1],over16:ms.filter(x=>x>16).length}));
}
// bins by dayF (0.02 wide): mean and max ms over all days
const bins={};for(const [f,ms] of series){const k=Math.floor(f*50);(bins[k]=bins[k]||[]).push(ms)}
console.log('bins 0.02-day: '+Object.keys(bins).map(Number).sort((a,b)=>a-b).map(k=>`${(k/50).toFixed(2)}:${(bins[k].reduce((a,b)=>a+b,0)/bins[k].length).toFixed(1)}/${Math.max(...bins[k]).toFixed(0)}`).join(' '));
require('fs').writeFileSync(require('path').join(__dirname,LABEL+'.series.json'),JSON.stringify({grown,series,errs:errs.slice(0,3)}));
await b.close();process.exit(0);
})().catch(e=>{console.error('PROBE FAIL',e);process.exit(1)});
