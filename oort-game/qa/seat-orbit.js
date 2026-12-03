// orbit burst on a builder site (#46): finds the lot with the most on-site builders (stress: 14 workers converted to builders), then circles the door at
// 3 distances and 2 heights for ~20 s of game time, a frame about every 1.5 s, plus one dusk frame. Output: shots/seat-<tag>/NN.png
const {boot,begin}=require('./lib');const fs=require('fs');const TAG=process.env.TAG||'after';const dir='shots/seat-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p}=await boot({viewport:{width:1100,height:650}});await begin(p,1200);
const info=await p.evaluate(()=>{const o=__oort;let g=0;while(o.agents.length<90&&g++<400)o.hmArrive();for(let i=0;i<2000;i++)o.sim(.25);
 let cv=0;for(const a of o.agents){if(cv<14&&a.cls==='worker'&&(a.job==='mason'||a.job==='quarrier')&&!a.path.length){a.job=undefined;a.st='idle';a.bag=null;cv++}}
 let q=0;while((OORT.clock.dayF*24<9.5||OORT.clock.dayF*24>11)&&q++<40000)o.sim(.25);
 let best=null,bn=-1;for(let i=0;i<400;i++){o.sim(.25);if(i%10)continue;for(const L of o.lots){if(!L.active||L.done)continue;const n=o.agents.filter(a=>a.lot===L&&!a.job&&Math.hypot(a.x-L.sx,a.z-L.sz-1.2)<7&&!a.air).length;if(n>bn){bn=n;best=[L.sx,L.sz+1.2,i]}}if(bn>=6)break}
 return{best,bn}});
console.log(JSON.stringify(info));const [cx,cz]=info.best;
const frames=[[5,2.4],[8,3.5],[12,6]];let n=0;
for(const [r,h] of frames)for(let k=0;k<7;k++){const an=k/7*6.28+r;
 await p.evaluate(([cx,cz,r,h,an])=>{const o=__oort;for(let i=0;i<6;i++)o.sim(.25);const x=cx+Math.cos(an)*r,z=cz+Math.sin(an)*r;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.PL.vy=0;const dx=cx-x,dz=cz-z,ey=o.PL.y+1.6;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(o.hAt(cx,cz)+.9-ey,Math.hypot(dx,dz)))},[cx,cz,r,h,an]);
 await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${String(n++).padStart(2,'0')}-r${r}.png`})}
await p.evaluate(()=>{const o=__oort;let q=0;while(OORT.clock.dayF*24<18.3&&q++<40000)o.sim(.25)});await p.waitForTimeout(400);await p.screenshot({path:`${dir}/21-dusk.png`});
console.log('frames',n);await b.close()})()
