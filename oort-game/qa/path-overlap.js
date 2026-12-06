// Path-overlap probe (Forest 4 Dec: "dont let building be built on top of existing paths, just next to them").
// For every lot the moment it is created, counts footprint cells (radius rad, sampled every 1 m) whose tread is >= 3 (faint) and >= 6 (worn).
// Run from oort-game/qa:  OORT_HTML=/home/claude/pub/kingdom-of-oort.html node path-overlap.js [days] [seed...]
// Exit 1 when a self-sited lot (not a civic/castle/redev placement) lands on tread >= 3.
const {boot,begin}=require('./lib');
const DAYS=+process.argv[2]||90,SEEDS=process.argv.slice(3).length?process.argv.slice(3).map(Number):[20261126,1001,3003];
(async()=>{let bad=0;for(const seed of SEEDS){process.env.SEED=seed;const {b,p}=await boot();await begin(p,1500);
const r=await p.evaluate(DAYS=>{const o=__oort;OORT.clock.paused=true;const seen=new Set(),out=[];let n=0;const T=o.tread,GW=170;
 const wx=x=>Math.max(0,Math.min(168,(x+170)>>1)),wz=z=>Math.max(0,Math.min(113,(z+230)>>1));
 const meas=L=>{const R=(L.rad||5)+.6;let c3=0,c6=0,tot=0;for(let dz=-R;dz<=R;dz+=1){for(let dx=-R;dx<=R;dx+=1){if(dx*dx+dz*dz>R*R)continue;tot++;const i=wx(L.x+dx),j=wz(L.z+dz);const v=T[j*GW+i]||0;if(v>=3)c3++;if(v>=6)c6++}}return {c3,c6,tot}};
 while(OORT.clock.day<DAYS&&n<6e6){o.sim(.5);n++;if(n%8)continue;for(const L of o.lots||[]){if(seen.has(L)||!L.ps)continue;seen.add(L);const m=meas(L);out.push({day:OORT.clock.day,k:L.kind,n:L.name,x:+L.x.toFixed(1),z:+L.z.toFixed(1),rad:L.rad,c3:m.c3,c6:m.c6,tot:m.tot,rd:!!L.rdk,castle:!!L.castle})}}
 return {day:OORT.clock.day,lots:out}},DAYS);
const hit=r.lots.filter(l=>l.c3>0);console.log('seed',seed,'day',r.day,'lots',r.lots.length,'on-path',hit.length);for(const l of hit.slice(0,25))console.log(' ',JSON.stringify(l));
bad+=hit.filter(l=>!l.castle&&!l.rd).length;await b.close()}
process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message);process.exit(2)});
