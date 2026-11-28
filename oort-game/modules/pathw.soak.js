// pathw.soak.js: run the BUILT game headless and measure walker separation and stalls. usage: OORT_HTML=built.html node pathw.soak.js [sim steps] [label]
const {boot,begin}=require('/mnt/project-files/oort-game/qa/lib.js');
(async()=>{
 const steps=+process.argv[2]||12000,label=process.argv[3]||'run';
 const {b,p,errs}=await boot();await begin(p,800);
 const out=await p.evaluate(async(steps)=>{
  const O=__oort,R={samples:0,closeSamples:0,min:99,minAt:null,hist:{lt03:0,lt055:0,lt08:0},walkingSamples:0,stuck:0,pairs:0};
  const last=new Map();let maxStuck=0;
  for(let k=0;k<steps;k++){O.sim(.12);
   if(k%4)continue;
   const A=O.agents.filter(a=>!a.rt&&a.y>-2&&a.g&&a.g.visible!==false);
   for(let i=0;i<A.length;i++){const a=A[i];
    for(let j=i+1;j<A.length;j++){const q=A[j];if(Math.abs(a.y-q.y)>1.5)continue;const dx=a.x-q.x,dz=a.z-q.z,d2=dx*dx+dz*dz;if(d2>1.5)continue;const d=Math.sqrt(d2);R.samples++;
     if(d<.55){R.closeSamples++;(R.ev=R.ev||[]).length<6&&R.ev.push([k,+d.toFixed(2),[a,q].map(z=>[z.cls,z.job||'',z.st,z.path.length,z.mv,z.sit|0,z.air|0,+z.y.toFixed(1),z.wid|0,z.rtid|0,+z.x.toFixed(1),+z.z.toFixed(1)].join('/'))])}if(d<.3)R.hist.lt03++;if(d<.55)R.hist.lt055++;if(d<.8)R.hist.lt08++;if(d<R.min){R.min=d}}
    {const t=k*.12,m=last.get(a);if(!m||Math.hypot(a.x-m.x,a.z-m.z)>1||!a.path.length||a.sit||a.y<-2){last.set(a,{x:a.x,z:a.z,t})}else{const e=t-m.t;if(e>maxStuck){maxStuck=e;R.stuckA=[a.cls,a.job||'',a.st,a.path.length,+a.x.toFixed(1),+a.z.toFixed(1),a.pwB,a.pwQ?[a.pwQ.cls,+a.pwQ.x.toFixed(1),+a.pwQ.z.toFixed(1),a.pwQ.path.length]:0].join('/')}}}}
  }
  R.maxStuckS=+maxStuck.toFixed(1);R.n=O.agents.length;R.day=O.T;R.min=+R.min.toFixed(3);
  const P=window.__PW;return R},steps);
 console.log(label,JSON.stringify(out));if(errs.length)console.log('ERRORS',errs.slice(0,5));
 await b.close()})();
