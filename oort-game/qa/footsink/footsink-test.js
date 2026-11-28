// footsink checks: ground waits until stepped on, each footstep deepens the divot where it lands, mesh == hAt, pavers fill flush, dawn relaxes.
//   OORT_HTML=<built html> node qa/footsink-test.js
const {boot,begin,Rec,save}=require('./lib');
(async()=>{
 const {b,p,errs}=await boot();await begin(p,1200);
 const rec=new Rec();
 const r=await p.evaluate(()=>{
  const F=__footsink,t=F.tread,pv=F.paved,lv=F.lvA;
  // a clean 6 x 3 block of cells on the flat shelf: no solid, not steep, untrodden
  let J=-1,I0=-1;for(let jj=92;jj<=110&&J<0;jj++)for(let ii=5;ii<150&&J<0;ii++){let ok=true;for(let dj=0;dj<3&&ok;dj++)for(let q=0;q<6&&ok;q++){const c=(jj+dj)*170+ii+q;if(F.solid[c]||F.steep[c]||t[c]>0||pv[c]||lv[c])ok=false}if(ok){J=jj;I0=ii}}
  if(J<0)return{err:'no clean block'};
  F.tick();F.flush();                                   // installs the walk hook
  // A: a vertex inside the block; B: the next vertex east; Q: an untouched vertex two cells further
  const ax=-170+2*(I0+2),az=-230+2*(J+1),bx=ax+2,qx=ax+6;
  const q0=F.dip(qx,az);
  const seq=[];let prev=0,each=true;
  for(let n=1;n<=150;n++){F.walk(ax,az,1);if(n<=20||n%10===0){F.flush();const d=F.dip(ax,az);if(n<=20&&!(d>prev))each=false;prev=d;if([1,6,14,40,150].includes(n))seq.push([n,+d.toFixed(4)])}}
  F.flush();
  const dA=F.dip(ax,az),dB=F.dip(bx,az),dQ=F.dip(qx,az);
  // mesh vertex Y must equal hAt round the divot
  const pa=F.mesh.geometry.attributes.position;let maxd=0,nv=0;
  for(let k=0;k<pa.count;k++){const x=pa.getX(k),z=pa.getZ(k);if(Math.abs(x-ax)<=6&&Math.abs(z-az)<=6){const d=Math.abs(pa.getY(k)-F.hAt(x,z));if(d>maxd)maxd=d;nv++}}
  const stA=F.stage((J+1)*170+I0+2);
  // dawn relaxes the divot a little
  F.dawn();F.flush();const dDawn=F.dip(ax,az);
  // pavers fill the rut: pave the 4 cells round A
  for(const c of[J*170+I0+1,J*170+I0+2,(J+1)*170+I0+1,(J+1)*170+I0+2]){pv[c]=1;lv[c]=2}
  F.flush();const dPaved=F.dip(ax,az);
  return{J,I0,q0,seq,each,dA,dB,dQ,maxd,nv,stA,dDawn,dPaved};
 });
 if(r.err){console.log(r.err);process.exit(1)}
 rec.check('FS1','high','ground waits: untouched ground stays at grass height',r.q0===0&&r.dQ===0,`untouched dip ${r.q0} -> ${r.dQ}`);
 rec.check('FS2','high','each footstep deepens the divot (first 20 steps all increase)',r.each,JSON.stringify(r.seq));
 rec.check('FS3','high','divot forms where the foot lands (stepped vertex deeper than its neighbour)',r.dA>0&&r.dA>r.dB,`A ${r.dA.toFixed(4)} B ${r.dB.toFixed(4)}`);
 rec.check('FS4','high','depth eases toward the cap (about 4.5 cm)',r.dA<=.045&&r.seq[r.seq.length-1][1]>r.seq[2][1],`150 steps: ${r.dA.toFixed(4)} m`);
 rec.check('FS5','high','mesh vertex Y equals hAt round the divot',r.nv>0&&r.maxd<1e-4,`max diff ${r.maxd} over ${r.nv} vertices`);
 rec.check('FS6','high','150 steps turns the cell fully dirt (stage 3)',r.stA===3,`stage ${r.stA}`);
 rec.check('FS7','high','dawn relaxes the divot a little',r.dDawn<r.dA&&r.dDawn>0,`${r.dA.toFixed(4)} -> ${r.dDawn.toFixed(4)}`);
 rec.check('FS8','high','pavers fill the rut flush with grass',Math.abs(r.dPaved)<1e-6,`dip under paving ${r.dPaved}`);
 const e=errs.filter(x=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(x));
 rec.check('FS9','high','no page errors',!e.length,e.slice(0,3).join(' | '));
 console.log(JSON.stringify(rec.summary()));save('footsink.json',{rows:rec.rows,r});
 await b.close();process.exit(rec.summary().fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
