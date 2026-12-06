// Idle probe: reports any quarrier that stands still (under 0.6 m) for over 400 game seconds during work hours.
//   OORT_HTML=../kingdom-of-oort.html node qa/idle-probe.js   (seeds below, 40 game days each; empty hits = none idle)

const {boot,begin}=require('./lib');
(async()=>{for(const seed of [20261126,1001]){process.env.SEED=seed;const {b,p}=await boot();await begin(p,1500);
const r=await p.evaluate(()=>{const o=__oort;OORT.clock.paused=true;const W={};const hits=[];let n=0,t=0;
while(OORT.clock.day<40&&n<4e6){o.sim(.5);n++;t+=.5;if(n%20)continue;
 const f=OORT.clock.T%1;if(!(f>.3&&f<.85)){for(const k in W)delete W[k];continue}
 for(const a of o.agents){if(a.job!=='quarrier')continue;const w=W[a.id||a.name]||(W[a.id||a.name]={x:a.x,z:a.z,t:t});
  if(Math.hypot(a.x-w.x,a.z-w.z)>.6){w.x=a.x;w.z=a.z;w.t=t;w.rep=0}
  else if(t-w.t>400&&!w.rep){w.rep=1;hits.push({day:OORT.clock.day,f:+f.toFixed(2),n:a.name,x:+a.x.toFixed(1),z:+a.z.toFixed(1),st:a.st,tt:a.t,pl:a.path&&a.path.length,w:a.w,hung:window.hungry,rt:a.rtS||(a.rt&&a.rt.s),sit:a.sit,fl:a.fl,hl:a.hurt})}}}
return {day:OORT.clock.day,hits:hits.slice(0,12)}});
console.log(seed,JSON.stringify(r));await b.close()}})()
