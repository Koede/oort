// Before and after check for waterguard.js. OORT_HTML must be a build with the debug getters (solid, tread, lvA, hg, lots, agents, paved, hAt, ST, day) added to window.__oort. node waterguard-audit.js 8
const {boot,begin}=require('/mnt/project-files/oort-game/qa/lib.js');
(async()=>{const {b,p,errs}=await boot();await begin(p,1000);
 const days=+process.argv[2]||5;const t0=Date.now();
 const r=await p.evaluate((days)=>{
  const O=__oort,GW=170,GH=115;const wx=i=>-169+2*i,wz=j=>-229+2*j;const W=window.OORT_WATER;
  const wet=(x,z)=>{const L=W&&W.level?W.level(x,z):null;return (L!=null&&L>O.hAt(x,z)-0.02)||O.hg[Math.round((z+229)/2)*GW+Math.round((x+169)/2)]<-12.05};
  const meas=()=>{let tot=0,tw=0,pw=0,ex=[];for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const c=j*GW+i,x=wx(i),z=wz(j);const w=wet(x,z);if(O.tread[c]>=6||O.lvA[c]>0){tot++;if(w){tw++;if(ex.length<6)ex.push([x,z,O.tread[c]|0,O.lvA[c]])}}if((O.lvA[c]>=2||O.paved[c])&&w)pw++}
   const lw=[];for(const L of O.lots){let n=0,m=0;const R=(L.rad||4);for(let a=0;a<16;a++)for(const rr of[0,R*.5,R]){m++;if(wet(L.x+Math.cos(a/16*6.283)*rr,L.z+Math.sin(a/16*6.283)*rr))n++}if(n)lw.push({k:L.kind||L.k,x:L.x|0,z:L.z|0,f:+(n/m).toFixed(2)})}
   return {day:O.day,agents:O.agents.length,lots:O.lots.length,done:O.lots.filter(l=>l.done).length,worn:tot,wornWet:tw,pavedWet:pw,ex,lotsWet:lw}};
  const out=[meas()];
  for(let d=1;d<=days;d++){for(let k=0;k<1900;k++)__oort.sim(.25);out.push(meas())}
  return out},days);
 console.log(JSON.stringify(r,null,0).replace(/\},\{/g,'},\n{'));console.log('secs',(Date.now()-t0)/1000,'errs',errs.filter(e=>!/cc0|Failed to load/.test(e)).slice(0,4));await b.close()})();
