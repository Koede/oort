// ---- the Crown shelf: the summit plateau widened and levelled (Forest: castle on the Tower plateau, Tower inside the walls) ----
// The level top has a ragged edge and a long, uneven fall back to the old ground, so it reads as a hilltop, not a drum.
const SHELF={cx:0,cz:-183,ax:54,az:40,y:40,blend:30};
(()=>{const n=(a)=>Math.sin(a*3+1.3)*.5+Math.sin(a*7+.4)*.3+Math.sin(a*13+2.1)*.2;
 for(let j=0;j<116;j++)for(let i=0;i<171;i++){const x=-170+2*i,z=-230+2*j,dx=(x-SHELF.cx)/SHELF.ax,dz=(z-SHELF.cz)/SHELF.az,e=Math.hypot(dx,dz),a=Math.atan2(dz,dx),
  edge=1+.08*n(a),d=(e-edge)*Math.min(SHELF.ax,SHELF.az),bl=SHELF.blend*(1+.35*n(a*1.7+2));if(d>bl)continue;const k=j*171+i,o=hV[k];
  if(d<=0||o>=SHELF.y){hV[k]=Math.max(SHELF.y,d<=0?SHELF.y:o);if(d<=0)hV[k]=SHELF.y;continue}const t=d/bl,s=Math.pow(t*t*(3-2*t),.8);hV[k]=SHELF.y+(o-SHELF.y)*s}})();
