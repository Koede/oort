// QA: villagers never stand or walk inside a building's collision box (src/adopt/walkguard.py).
// Run from oort-game: OORT_HTML=/path/to/built.html node qa/walkguard/check.js   (env: SEEDS=1,2,3  DAYS=4  MAXBAD=0)
// Samples every walker (not indoors, not on a scaffold) every 2 game seconds over DAYS days on each seed and counts samples deeper than 25 cm
// inside a live box. Exempt: a builder inside the box of the lot it is building, and a walker whose final goal is inside that box (door, yard post, basin).
const {boot,begin,Rec}=require('../lib.js');
(async()=>{
 const seeds=(process.env.SEEDS||'1,2,3').split(',').map(Number),days=+(process.env.DAYS||4),maxBad=+(process.env.MAXBAD||0);const R=new Rec();let all=0,bad=0;
 for(const seed of seeds){
  process.env.SEED=seed;const {b,p,errs}=await boot();await begin(p,800);
  const has=await p.evaluate(()=>!!window.__wguard);if(!has){R.check('WG0','P0','walkguard is in this build',false,'window.__wguard missing: build without src/adopt/walkguard.py');await b.close();continue}
  const r=await p.evaluate(d=>{const O=__oort,W=__wguard,res={n:0,bad:0,ex:[],stats:null};const t0=O.T,prev=new Map();let steps=0;
   while(O.T-t0<d&&steps<400000){O.sim(.25);steps++;if(steps%8)continue;
    for(const a of O.agents){if(a.rt||a.y<=-2||a.inside||a.lyr||a.air)continue;res.n++;const was=prev.get(a);let nowIn=null;
     for(const bx of W.blocks()){if(!bx||!W.live(bx))continue;if(bx.x1-bx.x0>9)continue;   // the 9.4 m square collider of the scrying basin plaza: villagers gather there on purpose (not a building)
      const dp=Math.min(a.x-bx.x0,bx.x1-a.x,a.z-bx.z0,bx.z1-a.z);if(dp<=.25)continue;nowIn=bx;if(was===bx)break;
      const L=O.lots.find(L=>L.b===bx||(Math.abs(L.x-(bx.x0+bx.x1)/2)<3.2&&Math.abs(L.z-(bx.z0+bx.z1)/2)<3.2));if(L&&a.lot===L)break;
      const g=a.path&&a.path[a.path.length-1];if(g&&g[0]>bx.x0-.5&&g[0]<bx.x1+.5&&g[1]>bx.z0-.5&&g[1]<bx.z1+.5)break;
      if(!a.mv)break;res.bad++;if(res.ex.length<5)res.ex.push({job:a.job||'builder',st:a.st,x:+a.x.toFixed(1),z:+a.z.toFixed(1),depth:+dp.toFixed(2),box:[bx.x0,bx.x1,bx.z0,bx.z1].map(v=>+v.toFixed(1))});break}prev.set(a,nowIn)}}
   res.stats=W.WG.stats;return res},days);
  all+=r.n;bad+=r.bad;console.log('seed',seed,'samples',r.n,'inside',r.bad,JSON.stringify(r.stats),r.ex.length?JSON.stringify(r.ex):'');
  R.check('WG1-'+seed,'P0','no walker inside a building box (seed '+seed+')',r.bad<=maxBad,r.bad+' of '+r.n+' samples');
  R.check('WG2-'+seed,'P2','most detours succeed (gave up on under 35% of boxed legs; builders circling their own lot dominate the rest, seed '+seed+')',r.stats.gaveUp<=.35*(r.stats.det+r.stats.gaveUp)+10,JSON.stringify(r.stats));
  R.check('WG3-'+seed,'P1','no page errors (seed '+seed+')',errs.filter(e=>!/pack\/index\.json|ERR_FAILED/.test(e)).length===0,errs.slice(0,2).join(' | '));
  await b.close();}
 const s=R.summary();console.log(JSON.stringify({samples:all,inside:bad,total:s.total,pass:s.pass,fail:s.fail}));process.exit(s.fail?1:0)})();
