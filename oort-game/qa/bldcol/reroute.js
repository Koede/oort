// QA: a worn or paved path through a building never lets a walker through it (src/adopt/zbldcol.py, walkguard.py).
// Run from oort-game: OORT_HTML=built.html THREE=test/three.min.js node qa/bldcol/reroute.js   (env: SEEDS=3,5 DAYS=8)
// For each standing lot: stamp a worn+paved lane straight through the lot's box (tread 200, lvA 3, paved), put a walker 6 m before it, ask the game's own A* for a route
// to a point 6 m beyond it, then walk the sim and sample the walker every step. Pass: the route's waypoints and every sample stay out of the box (25 cm slack).
const {boot,begin,Rec}=require('../lib.js');
(async()=>{
 const seeds=(process.env.SEEDS||'3').split(','),days=+(process.env.DAYS||8);const R=new Rec();let tot=0,bad=0;
 for(const seed of seeds){process.env.SEED=seed;const {b,p,errs}=await boot();await begin(p,800);
  const r=await p.evaluate(([D,CLR])=>{const O=__oort,B=__bldcol,W=__wguard;const t0=O.T;let n=0;while(O.T-t0<D&&n++<400000)O.sim(.25);
   const res={n:0,bad:[],lots:0};
   const ins=(bx,x,z,s)=>x>bx.x0+s&&x<bx.x1-s&&z>bx.z0+s&&z<bx.z1-s;
   for(const L of O.lots){if(!L.b||L.b.off||!(L.done||L.active))continue;const bx=L.b;res.lots++;
    for(const ax of ['x','z']){
     const cx=(bx.x0+bx.x1)/2,cz=(bx.z0+bx.z1)/2;
     const A=ax==='x'?[bx.x0-6,cz]:[cx,bx.z0-6],Z=ax==='x'?[bx.x1+6,cz]:[cx,bx.z1+6];
     if(B.blocked(A[0],A[1])||B.blocked(Z[0],Z[1]))continue;
     // the worn lane
     const g=O.tread;const GWc=Math.round(Math.sqrt(g.length));
     const a=O.agents.find(q=>!q.rt&&q.y>-2&&!q.air&&q.cls!=='worker')||O.agents[0];
     const len=Math.hypot(Z[0]-A[0],Z[1]-A[1]);for(let t=0;t<=len;t+=1){const x=A[0]+(Z[0]-A[0])*t/len,z=A[1]+(Z[1]-A[1])*t/len;B.stamp(x,z,CLR)}
     a.x=A[0];a.z=A[1];a.y=O.hAt(A[0],A[1]);a.path=B.route(a,Z[0],Z[1]);a.inside=0;a.st='walk';
     res.n++;let badHere=0,worst=0;
     for(const w of a.path)if(w.length<=2&&ins(bx,w[0],w[1],.25)){badHere++}
     let steps=0;const pinned=[a.path.length];
     while(a.path.length&&steps++<900){const keep=a.path.slice();O.sim(.1);if(!a.path.length)break;if(ins(bx,a.x,a.z,.25)){badHere++;worst=Math.max(worst,Math.min(a.x-bx.x0,bx.x1-a.x,a.z-bx.z0,bx.z1-a.z))}}
     if(badHere)res.bad.push({kind:L.kind,ax,at:[+cx.toFixed(1),+cz.toFixed(1)],badHere,worst:+worst.toFixed(2)})}}
   return res},[days,process.env.CLEAR==='1']);
  tot+=r.n;bad+=r.bad.length;console.log('seed',seed,'lots',r.lots,'runs',r.n,'bad',JSON.stringify(r.bad));
  R.check('RR1-'+seed,'P0','worn lane through a building: walker goes round (seed '+seed+')',r.bad.length===0&&r.n>0,r.n+' runs, '+r.bad.length+' bad');
  R.check('RR2-'+seed,'P1','no page errors (seed '+seed+')',errs.filter(e=>!/pack\/index\.json|ERR_FAILED|URL scheme/.test(e)).length===0,errs.slice(0,2).join(' | '));
  await b.close()}
 const s=R.summary();console.log(JSON.stringify({runs:tot,bad,total:s.total,pass:s.pass,fail:s.fail}));process.exit(s.fail?1:0)})();
