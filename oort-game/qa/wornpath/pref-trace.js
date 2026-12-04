// draws route traces of 8 walkers over an L-shaped road per tier (dirt, gravel, cobbles) into pref-trace.png
const {boot,begin}=require('../lib');const {chromium}=require('playwright');
(async()=>{const {b,p}=await boot({viewport:{width:600,height:400}});await begin(p,600);
 const D=await p.evaluate(()=>{const F=window.__footsink,U=window.__uw,N=13;let J=-1,I0=-1;for(let jj=30;jj<=95&&J<0;jj++)for(let ii=5;ii<150&&J<0;ii++){let ok=true;for(let q=-1;q<=N&&ok;q++)for(let r=-1;r<=N&&ok;r++){const c=(jj+r)*170+ii+q;if(F.solid[c]||F.steep[c]||F.tread[c]>0||F.paved[c]||F.lvA[c])ok=false}if(ok){J=jj;I0=ii}}
  const wx=i=>-169+2*i,wz=j=>-229+2*j,L=[];for(let k=0;k<N;k++)L.push([I0+k,J]);for(let k=1;k<N;k++)L.push([I0+N-1,J+k]);const out=[];
  for(const[tier,tr,pv]of[[1,20,0],[2,60,1],[3,150,1]]){for(const[i,j]of L){const c=j*170+i;F.lvA[c]=tier;F.tread[c]=tr;F.paved[c]=pv}
   const rs=[];for(let k=0;k<8;k++){const a={x:wx(I0)+.1,z:wz(J)+.1,npcSeed:1000+k*7919,lyr:0,path:[]};rs.push(U.route(a,wx(I0+N-1)+.1,wz(J+N-1)+.1).map(q=>[(q[0]-wx(I0))/2,(q[1]-wz(J))/2]))}
   out.push({tier,rs});for(const[i,j]of L){const c=j*170+i;F.lvA[c]=0;F.tread[c]=0;F.paved[c]=0}}
  return{out,N}});
 await b.close();const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1500,height:560}});
 await pg.setContent('<canvas id=c width=1500 height=560></canvas>');
 await pg.evaluate(D=>{const c=document.getElementById('c').getContext('2d'),S=30,N=D.N;c.fillStyle='#fff';c.fillRect(0,0,1500,560);c.font='16px sans-serif';
  D.out.forEach((o,t)=>{const ox=20+t*495,oy=40;c.fillStyle='#000';c.fillText(['Dirt (tier 1)','Gravel (tier 2)','Cobbles (tier 3)'][t]+': 8 walkers, corner to corner',ox,22);
   c.fillStyle='#cfe8c0';c.fillRect(ox,oy,N*S,N*S);c.fillStyle=['#a9835a','#b8b1a0','#8d8a95'][t];for(let k=0;k<N;k++)c.fillRect(ox+k*S,oy,S,S);for(let k=1;k<N;k++)c.fillRect(ox+(N-1)*S,oy+k*S,S,S);
   o.rs.forEach((r,k)=>{c.strokeStyle=`hsl(${k*45},80%,35%)`;c.lineWidth=2;c.beginPath();r.forEach((q,i)=>{const x=ox+(q[0]+.5)*S+(k-4)*1.5,y=oy+(q[1]+.5)*S+(k-4)*1.5;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()})})},D);
 await pg.screenshot({path:'/home/claude/work/qa/pref-trace.png'});await br.close()})();
