// path preference probe: an L-shaped path round a 24 x 24 m square; walkers go corner to corner.
// Prints, per tier, the share of route cells on the path and the spread across walkers.
const {boot,begin}=require('../lib');
(async()=>{const {b,p,errs}=await boot({viewport:{width:600,height:400}});await begin(p,600);
 const r=await p.evaluate((CF)=>{if(CF&&window.__wppref)Object.assign(window.__wppref.cfg,CF);const F=window.__footsink,U=window.__uw;if(!F||!U||!window.__wppref)return{live:0};
  const N=13;let J=-1,I0=-1;for(let jj=30;jj<=95&&J<0;jj++)for(let ii=5;ii<150&&J<0;ii++){let ok=true;for(let q=-1;q<=N&&ok;q++)for(let r=-1;r<=N&&ok;r++){const c=(jj+r)*170+ii+q;if(F.solid[c]||F.steep[c]||F.tread[c]>0||F.paved[c]||F.lvA[c])ok=false}if(ok){J=jj;I0=ii}}
  if(J<0)return{live:1,nosite:1};const cell=(i,j)=>j*170+i,L=[];for(let k=0;k<N;k++)L.push(cell(I0+k,J));for(let k=1;k<N;k++)L.push(cell(I0+N-1,J+k));
  const wx=i=>-169+2*i,wz=j=>-229+2*j,out={};
  for(const geo of['square','gentle']){const LL=geo==='square'?L:L.slice(0,N+4),set=new Set(LL),TJ=geo==='square'?J+N-1:J+4;
  for(const[tier,tr,pv]of[[1,20,0],[2,60,1],[3,150,1]]){for(const c of L){F.lvA[c]=0;F.tread[c]=0;F.paved[c]=0}for(const c of LL){F.lvA[c]=tier;F.tread[c]=tr;F.paved[c]=pv}for(const c of L){F.lvA[c]=tier;F.tread[c]=tr;F.paved[c]=pv}
   const sh=[];for(let k=0;k<40;k++){const a={x:wx(I0)+.1,z:wz(J)+.1,npcSeed:1000+k*7919,lyr:0,path:[]};const P=(k===39?U.astar(a.x,a.z,wx(I0+N-1)+.1,wz(TJ)+.1):U.route(a,wx(I0+N-1)+.1,wz(TJ)+.1));let on=0;for(const q of P){const c=((q[1]+230)>>1)*170+((q[0]+170)>>1);if(set.has(c))on++}sh.push(P.length?on/P.length:0)}
   const old=sh.pop();sh.sort((x,y)=>x-y);out[geo+' t'+tier]={old:+old.toFixed(2),mean:+(sh.reduce((s,v)=>s+v,0)/sh.length).toFixed(2),min:+sh[0].toFixed(2),max:+sh[sh.length-1].toFixed(2),allOn:sh.filter(v=>v>.85).length,cut:sh.filter(v=>v<.4).length}}}
  for(const c of L){F.lvA[c]=0;F.tread[c]=0;F.paved[c]=0}
  return{live:1,out}},process.env.CFG?JSON.parse(process.env.CFG):null);
 console.log(JSON.stringify(r));await b.close()})();
