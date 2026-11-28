// Real heightmap with src/shelf.js applied, for castle.test.js. Mirrors SHELF in oort-game/src/shelf.js; update both together.
const fs=require('fs'),path=require('path');
function realEnv(seed,shelf){const j=JSON.parse(fs.readFileSync(path.join(__dirname,'..','hgt.json'))),b=Buffer.from(j.d,'base64'),W=j.w,H=j.h,hV=new Float32Array(W*H);for(let i=0;i<W*H;i++)hV[i]=b.readInt16LE(i*2)/100;
 const SH=Object.assign({cx:0,cz:-183,ax:54,az:40,y:40,blend:30},shelf||{});
 const n=a=>Math.sin(a*3+1.3)*.5+Math.sin(a*7+.4)*.3+Math.sin(a*13+2.1)*.2;
 for(let jj=0;jj<H;jj++)for(let i=0;i<W;i++){const x=-170+2*i,z=-230+2*jj,dx=(x-SH.cx)/SH.ax,dz=(z-SH.cz)/SH.az,e=Math.hypot(dx,dz),a=Math.atan2(dz,dx),edge=1+.08*n(a),d=(e-edge)*Math.min(SH.ax,SH.az),bl=SH.blend*(1+.35*n(a*1.7+2));if(d>bl)continue;const k=jj*W+i,o=hV[k];
  if(d<=0||o>=SH.y){hV[k]=Math.max(SH.y,d<=0?SH.y:o);if(d<=0)hV[k]=SH.y;continue}const t=d/bl,s=Math.pow(t*t*(3-2*t),.8);hV[k]=SH.y+(o-SH.y)*s}
 const h=(x,z)=>{const fx=Math.max(0,Math.min(W-1.001,(x+170)/2)),fz=Math.max(0,Math.min(H-1.001,(z+230)/2)),i=fx|0,jj=fz|0,u=fx-i,v=fz-jj;return hV[jj*W+i]*(1-u)*(1-v)+hV[jj*W+i+1]*u*(1-v)+hV[(jj+1)*W+i]*(1-u)*v+hV[(jj+1)*W+i+1]*u*v};
 return{seed:seed*7919+1,h,wear:(x,z)=>0,pathTier:()=>0,corridors:[],ramp:[]}}
module.exports=realEnv;
