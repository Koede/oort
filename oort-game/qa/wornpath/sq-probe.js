const {boot,begin}=require('../lib');
(async()=>{const {b,p}=await boot({viewport:{width:600,height:400}});await begin(p,800);
 const r=await p.evaluate(()=>{const W=__wornpath,F=__footsink,o=__oort;let sol=0,lv=0,tr=0,n=0,stp=0;for(let j=0;j<115;j++)for(let i=0;i<170;i++){const dx=-169+2*i,dz=-229+2*j+66;if(dx*dx+dz*dz<26*26){n++;if(F.solid[j*170+i])sol++;if(F.lvA[j*170+i])lv++;if(F.tread[j*170+i]>0)tr++;if(F.steep[j*170+i])stp++}}
  const cells=W.line(-8,-66,8,-66,300,0);W.flush();const f=W.field(0,-66);return{n,sol,stp,lv,tr,cells:cells.length,cov:cells.filter(c=>W.cover(c)).length,off:f.off,bare:f.bare,y:o.hAt(0,-66)}});
 console.log(JSON.stringify(r));await b.close()})();
