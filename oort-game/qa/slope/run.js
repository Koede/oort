// node qa/slope/run.js out.json [slide=1|0] [days=3] [seed]
// A town on a mountain: basin (flat) at the south, a 0.36-grade face, a bench (flat) at the top. Shops and houses on both.
// Writes the height field, final wear, traffic of slips, and walker traces for the plots and the live viewer.
const W=require('../../modules/walkers.js'),fs=require('fs');
const out=process.argv[2],slide=process.argv[3]!=='0',days=+(process.argv[4]||3),seed=+(process.argv[5]||20261222);
const {makeTown}=require('./mountain.js');const t=makeTown(W,slide,seed),Wd=t.W,Hd=t.H;
const DAY=240,dt=0.1,frames=[],every=2;let s=0;
const trails=t.walkers.map(()=>[]);
for(;s<DAY*days/dt;s++){t.step(dt);if(s%every===0){frames.push(t.walkers.map(w=>[+w.x.toFixed(2),+w.y.toFixed(2),w.inside>=0?1:0,w.sliding?1:0]))}
 if(s%10===0)t.walkers.forEach((w,i)=>{if(w.inside<0)trails[i].push([+w.x.toFixed(1),+w.y.toFixed(1)])})}
const summary={slide,days,seed,slips:t.slips,walkers:t.walkers.length,worn:t.wear.reduce((a,v)=>a+(v>=6?1:0),0),foot:t.wear.reduce((a,v)=>a+(v>=40?1:0),0)};
console.log(JSON.stringify(summary));
fs.writeFileSync(out,JSON.stringify({W:Wd,H:Hd,height:Array.from(t.hgt,v=>+v.toFixed(2)),wear:Array.from(t.wear,v=>+v.toFixed(1)),solid:Array.from(t.solid),buildings:t.buildings.map(b=>({k:b.kind,i:b.i,j:b.j,w:b.w,h:b.h})),trails,summary}));
