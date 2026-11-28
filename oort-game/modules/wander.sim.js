// wander.sim.js: multi-agent walk used by wander.test.js and sweeps. Walks the way moveA would: drift, personal space, aim, move, pop waypoints.
const W=require('./wander.js');
const SEED=20261126;
const corridor=(h)=>(x,z)=>!(x>-5&&x<40&&Math.abs(z)>=h);
const ROUTE=[];for(let x=0;x<=30;x++)ROUTE.push([x,0]);
// starts = [{x,z}] per walker, id = seeded person id. Returns per-walker tracks and the overlap count.
function sim(opts,ok){ ok=ok||corridor(0.95);
 const route=opts.route||ROUTE,dt=1/30,T=opts.maxT||20,N=opts.starts.length;
 const cum=[0];for(let i=1;i<route.length;i++)cum.push(cum[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
 const ag=opts.starts.map((p,i)=>({id:opts.ids?opts.ids[i]:i+1,x:p.x,z:p.z,pi:1,prog:Math.hypot(p.x-route[0][0],p.z-route[0][1]),
   sp:(opts.speed||2.2)*(0.9+0.2*W.hsh(SEED,i+1,0,9)),st:W.init(SEED,opts.ids?opts.ids[i]:i+1),done:false,track:[]}));
 W.cfg.on=opts.on!==false;
 let overlap=0,samples=0,closeAt={};
 for(let s=0;s<T/dt;s++){
  const act=ag.filter(a=>!a.done);
  for(const a of act){
   const nb=act.filter(b=>b!==a&&Math.hypot(b.x-a.x,b.z-a.z)<1.2);
   const w=route[a.pi],last=a.pi===route.length-1;
   const rest=cum[cum.length-1]-cum[a.pi];
   const dX=w[0]-a.x,dZ=w[1]-a.z,dl=Math.hypot(dX,dZ)||1;
   W.avoid(a.st,{x:a.x,z:a.z,prog:a.prog,sp:a.sp,id:a.id},dX/dl,dZ/dl,nb.map(b=>({x:b.x,z:b.z,prog:b.prog,sp:b.sp,id:b.id})),dt,ok);
   const ctx={tight:false,near:nb.length,rest};
   const aimP=W.aim(a.st,{x:a.x,z:a.z},w,ctx,ok);
   const s1=a.sp*a.st.slow*dt;const dx=aimP[0]-a.x,dz=aimP[1]-a.z,l=Math.hypot(dx,dz)||1;
   const mx=Math.min(s1,l)*dx/l,mz=Math.min(s1,l)*dz/l;a.x+=mx;a.z+=mz;a.prog+=Math.hypot(mx,mz);
   a.track.push([a.x,a.z]);
   if(W.reached({x:a.x,z:a.z},w,last,s1)){if(last)a.done=true;else a.pi++}
  }
  if(s*dt>=(opts.count0||0)&&s%5===0){
   for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){const a=ag[i],b=ag[j];if(a.done||b.done)continue;samples++;
    if(Math.hypot(a.x-b.x,a.z-b.z)<W.cfg.space){overlap++}}
  }
 }
 W.cfg.on=true;
 return{tracks:ag.map(a=>a.track),overlap,samples,done:ag.filter(a=>a.done).length,ag};
}

module.exports={sim,corridor,ROUTE,SEED,W};
