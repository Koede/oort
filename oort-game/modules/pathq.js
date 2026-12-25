// pathq.js (F2, 27 Nov 2026): faster path search and a deterministic per-step search budget.
// Injected into the same classic script as base.html, AFTER the original `function astar`
// (for example right before `function route(a,tx,tz){`, or beside the other modules before `function talk0`).
// A second `function astar` in one script replaces the first, so nothing else in base.html has to change.
// Same cost rule, same 7000 expansion cap, same partial path on failure as the original (paths.js ground cost and RB included).
// Why it is faster than the original: heap in two preallocated typed arrays (the original grows two JS arrays per call),
// Math.hypot replaced with sqrt (V8 hypot is slow, and the original calls it twice per expanded cell), tread and level
// terms hoisted out of the neighbour loop, row offsets precomputed instead of c%GW and c/GW|0 for every neighbour.
// Budget: PQ.cap expansions per sim step. pqGate(a) tells simStep to skip the decision tick of an agent that has nothing to
// walk along while the step's budget is spent. The agent stands for a tenth of a second longer and asks again next step.
// Expansions are counted, not milliseconds, so the same seed still plays out the same way on any machine.
const PQ={cap:6000,spent:0,calls:0,exp:0,deferred:0,peak:0};
const PQH_N=new Int32Array(GW*GH*8),PQH_F=new Float32Array(GW*GH*8),PQ_OFF=new Int32Array(8),PQ_L=new Float32Array(8);
for(let d=0;d<8;d++){PQ_OFF[d]=DZ[d]*GW+DX[d];PQ_L[d]=d<4?2:2.83}
// uphill steepness cost term 0..1 (steep slopes slide, see SLD in base.html); 0 when the slide is off
function SLDup(rise,L){if(typeof SLD==='undefined'||!SLD.on)return 0;const u=Math.max(0,Math.min(1,(rise/L-SLD.g0)/(SLD.g1-SLD.g0)));return u*u}
function astar(sx,sz,tx,tz){const s=CJ(sz)*GW+CI(sx),t=CJ(tz)*GW+CI(tx);if(s===t)return[[tx,tz]];stampN++;
 const ti=t%GW,tj=(t/GW)|0,hn=PQH_N,hf=PQH_F,CAP=hn.length-8;let hl=0;
 gS[s]=0;stamp[s]=stampN;cameF[s]=-1;hn[0]=s;hf[0]=0;hl=1;let found=false,ex=0,bn=s,bh=1e9;
 while(hl>0){
  // pop the cheapest entry
  const c=hn[0];{const n=hn[--hl],f=hf[hl];if(hl){let k=0;for(;;){let q=2*k+1;if(q>=hl)break;if(q+1<hl&&hf[q+1]<hf[q])q++;if(hf[q]>=f)break;hn[k]=hn[q];hf[k]=hf[q];k=q}hn[k]=n;hf[k]=f}}
  if(c===t){found=true;break}if(++ex>7000)break;
  const j=(c/GW)|0,i=c-j*GW,g=gS[c],hc=hg[c],gc=GND[lvA[c]];
  {const ei=i-ti,ej=j-tj,h=Math.sqrt(ei*ei+ej*ej);if(h<bh){bh=h;bn=c}}
  for(let d=0;d<8;d++){const ni=i+DX[d],nj=j+DZ[d];if(ni<1||nj<1||ni>GW-2||nj>GH-2)continue;const n=c+PQ_OFF[d];if(solid[n]&1&&n!==t)continue;
   const dh=Math.abs(hg[n]-hc),L=PQ_L[d],tr=tread[n]/140,
    ng=g+(dh>2.3?280+L:L*(GND[lvA[n]]+gc)*.5*(1+Math.max(0,dh/L-.15)*5)*(1+7*SLDup(hg[n]-hc,L))*(1-.4*(1+RB)*(tr<1?tr:1)));
   if(stamp[n]!==stampN||ng<gS[n]){stamp[n]=stampN;gS[n]=ng;cameF[n]=c;
    if(hl<CAP){const ei=ni-ti,ej=nj-tj,f=ng+.76*Math.sqrt(ei*ei+ej*ej);let k=hl++;while(k>0){const p=(k-1)>>1;if(hf[p]<=f)break;hn[k]=hn[p];hf[k]=hf[p];k=p}hn[k]=n;hf[k]=f}}}}
 PQ.calls++;PQ.exp+=ex;PQ.spent+=ex;if(ex>PQ.peak)PQ.peak=ex;
 if(!found){const out=[];let c=bn;while(c>=0&&c!==s){out.push([wx(c%GW),wz((c/GW)|0)]);c=cameF[c]}out.reverse();out.push([tx,tz]);return out}
 const out=[[tx,tz]];let c=cameF[t];while(c>=0&&c!==s){out.push([wx(c%GW),wz((c/GW)|0)]);c=cameF[c]}return out.reverse()}
// call at the top of simStep: a new step, a fresh budget
function pqStep(){PQ.spent=0}
// true when this agent should skip its decision tick this step (only agents with an empty path, so nobody stops in the middle of a walk)
function pqGate(a){if(PQ.spent>=PQ.cap&&a.path.length===0){PQ.deferred++;return true}return false}
