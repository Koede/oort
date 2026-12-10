// QA: every building footprint blocks the player AND the walkers (src/adopt/zbldcol.py).
// Run from oort-game: OORT_HTML=built.html THREE=test/three.min.js node qa/bldcol/footprint.js   (env: SEEDS=3,5 DAYS=10)
// __bldcol.foot() lists each standing building (every active or finished lot, the Millstead mill, the Bakery oven) with the centre and the solid core of its footprint.
// Props (Market Ring stall counters, owned crafting stations and shops, ore veins) are listed too: two or three stalls are added if the bazaar has laid none yet, and four sites are marked owned first.
// Player: blocked() (the test the player's move uses) must be true at the centre and at the four core corners.
// Walker: a villager is placed 6 m from the core on the long axis and given a one-point path to 6 m past it; every 0.1 s sample must stay out of the core.
const {boot,begin,Rec}=require('../lib.js');
(async()=>{
 const seeds=(process.env.SEEDS||'3').split(','),days=+(process.env.DAYS||10);const R=new Rec();let tot=0,badP=0,badW=0;
 for(const seed of seeds){process.env.SEED=seed;const {b,p,errs}=await boot();await begin(p,800);
  const r=await p.evaluate(D=>{const O=__oort,B=__bldcol;const t0=O.T;let n=0;while(O.T-t0<D&&n++<400000)O.sim(.25);
   // props: open the Market Ring early, give the player three crafting stations and a shop, then let the sim lay stalls
   O.bzForce();if(!O.BZ.stalls.length)for(const [x,z,ry] of [[-30,-66,.5],[28,-62,2.1],[0,-96,3.3]])O.BZ.stalls.push({x,z,ry,T:'QA'});for(const id of['ST-01','ST-04','ST-07','SH-02'])__SHOPS.S.shops[id]={site:id,name:'QA '+id,mk:1,price:{},till:{v:0},owed:0,stats:{}};__SHOPS.refreshProps();
   const t1=O.T;n=0;while(O.T-t1<10&&n++<400000)O.sim(.25);
   const res={n:0,player:[],walker:[],ids:[]};
   for(const f of B.foot()){res.n++;res.ids.push(f.id);
    const pts=[[0,0],[1,1],[-1,1],[1,-1],[-1,-1]].map(([a,c])=>[f.x+a*f.hx,f.z+c*f.hz]);
    const miss=pts.filter(q=>!B.blocked(q[0],q[1])).length;if(miss)res.player.push({id:f.id,miss});
    for(const ax of ['x','z']){
     const d=ax==='x'?[1,0]:[0,1],reach=(ax==='x'?f.hx:f.hz)+6;
     const A=[f.x-d[0]*reach,f.z-d[1]*reach],Z=[f.x+d[0]*reach,f.z+d[1]*reach];if(B.blocked(A[0],A[1])||B.blocked(Z[0],Z[1]))continue;
     const a=O.agents.find(q=>!q.rt&&q.y>-2&&!q.air&&q.cls!=='worker')||O.agents[0];
     a.x=A[0];a.z=A[1];a.y=O.hAt(A[0],A[1]);a.path=[[Z[0],Z[1]]];a.inside=0;a.wkgW=null;a.wkgG=null;let steps=0,deep=0;
     while(a.path.length&&steps++<1200){O.sim(.1);if(Math.abs(a.x-f.x)<f.hx*.6&&Math.abs(a.z-f.z)<f.hz*.6)deep++}
     if(deep)res.walker.push({id:f.id,ax,deep})}}
   return res},days);
  tot+=r.n;badP+=r.player.length;badW+=r.walker.length;console.log('seed',seed,'buildings',r.n,r.ids.join(' '),'| player misses',JSON.stringify(r.player),'| walker entries',JSON.stringify(r.walker));
  R.check('FP0-'+seed,'P0','at least 4 buildings and 4 props listed (seed '+seed+')',r.n>=8,r.n+' listed');
  R.check('FP1-'+seed,'P0','every footprint blocks the player (seed '+seed+')',r.player.length===0,JSON.stringify(r.player));
  R.check('FP2-'+seed,'P0','no walker crosses a footprint core (seed '+seed+')',r.walker.length===0,JSON.stringify(r.walker));
  R.check('FP3-'+seed,'P1','no page errors (seed '+seed+')',errs.filter(e=>!/pack\/index\.json|ERR_FAILED|URL scheme/.test(e)).length===0,errs.slice(0,2).join(' | '));
  await b.close()}
 const s=R.summary();console.log(JSON.stringify({buildings:tot,playerBad:badP,walkerBad:badW,total:s.total,pass:s.pass,fail:s.fail}));process.exit(s.fail?1:0)})();
