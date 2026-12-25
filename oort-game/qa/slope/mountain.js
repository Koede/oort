// The test mountain shared by run.js (headless plots) and the live viewer: a flat basin in the south, a 0.36-grade face, a flat bench on top.
// Shops and houses stand on both, so people must go up and down the face every day. makeTown(WALKERS, slide, seed) -> Town
function makeTown(WK,slide,seed){
 const Wd=72,Hd=64,h=new Float32Array(Wd*Hd);
 for(let y=0;y<Hd;y++)for(let x=0;x<Wd;x++)h[y*Wd+x]=Math.max(0,Math.min(10.8,(40-y)*0.36));
 const t=new WK.Town(seed,{W:Wd,H:Hd,height:h,slide}),put=(k,i,j)=>t.addBuilding(k,i,j,2,2);
 const depot=put('depot',35,50);t.depots.push(depot);t.buildings[depot].stock=96;
 t.shops=[[12,46],[58,50],[18,3],[50,5],[34,56]].map(([i,j])=>put('shop',i,j)).filter(x=>x>=0);
 const houses=[];for(let k=0;k<400&&houses.length<24;k++){const bench=k%2,i=3+((WK.hsh(seed,k,8,1)*(Wd-8))|0),j=bench?2+((WK.hsh(seed,k,8,2)*7)|0):44+((WK.hsh(seed,k,8,2)*17)|0);const id=put('house',i,j);if(id>=0)houses.push(id)}
 t.houses=houses;houses.forEach((b,k)=>t.spawnFor(b,k));return t}
if(typeof module!=='undefined')module.exports={makeTown};
