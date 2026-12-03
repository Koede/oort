// ON-SITE builders only (within 8 m of own lot door). clump probe (#46): builders (cls worker, no job) near a lot door. Counts builder pairs closer than 1.0 m and the share of
// builder-ticks spent in a pile (3+ builders inside 1.2 m of one builder). Usage: OORT_HTML=... node clump.js [steps]
const {boot,begin}=require('./lib');(async()=>{const {b,p,errs}=await boot();await begin(p,1200);
const r=await p.evaluate(([N,PEOPLE,BUILD])=>{const o=__oort,dt=.25;let g=0;while(o.agents.length<PEOPLE&&g++<400)o.hmArrive();for(let i=0;i<2000;i++)o.sim(dt);
 let cv=0;for(const a of o.agents){if(cv<BUILD&&a.cls==='worker'&&(a.job==='mason'||a.job==='quarrier')&&!a.path.length){a.job=undefined;a.st='idle';a.bag=null;cv++}}let samples=0,pairs=0,piled=0,bs=0,maxB=0,wids=new Set,stuck=0,by={};
 for(let i=0;i<N;i++){o.sim(dt);if(i%8)continue;
  const B=o.agents.filter(a=>a.cls==='worker'&&!a.job&&a.lot&&a.y>-2&&!a.air&&Math.hypot(a.x-a.lot.sx,a.z-a.lot.sz-1.2)<8);bs+=B.length;maxB=Math.max(maxB,B.length);
  B.forEach(a=>wids.add(a.wid||0));
  for(let x=0;x<B.length;x++){let near=0;for(let y=0;y<B.length;y++){if(x===y)continue;const d=Math.hypot(B[x].x-B[y].x,B[x].z-B[y].z);if(d<1.0&&y>x)pairs++;if(d<1.2)near++}if(near>=2){piled++;const k=B[x].st+(B[x].path.length?'+p':'');by[k]=(by[k]||0)+1}}
  samples++}
 return{samples,builders:+(bs/samples).toFixed(1),maxB,pairsPerSample:+(pairs/samples).toFixed(3),pileShare:+(piled/Math.max(1,bs)).toFixed(4),distinctWid:wids.size,pileBySt:by,t:o.T}},[+(process.argv[2]||12000),+(process.argv[3]||90),+(process.argv[4]||14)]);
console.log(JSON.stringify(r));console.log('errs',errs.length,errs[0]||'');await b.close()})()
