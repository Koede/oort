// ---- Tidewrack wiring (modules/shantytown.js) ----
SHANTY.seed=(typeof WORLD_SEED!=='undefined'?WORLD_SEED:0)|0;
OORT.sub('world.seeded',()=>SHANTY.init());
OORT.on('dawn','shanty',()=>{{const pop=agents.length,wd=agents.filter(a=>a.cls==='warden').length;SHANTY.setContext({pop,quay:FI.quay?1:0,stairTier:1,trade:BZ.open?Math.min(1,BZ.stalls.length/24):0,tithe:.6,wardenLax:pop?1-Math.min(1,wd/(pop/25)):1,courtMode:'fee'})};SHANTY.dawn()},{order:45});
OORT.on('frame','shanty',dt=>SHANTY.frame(dt,(typeof dayF!=='undefined'?dayF:0)*24));
OORT.sub('fish.landed',()=>SHANTY.landed());
OORT.save.register('shanty',{version:1,order:48,save:()=>SHANTY.save(),load:d=>{if(d)SHANTY.load(d)}});
// the boardwalk is walkable at TW_Y; each shack is solid
function twGround(x,z,t){if(!SHANTY.inited)return;if(z>12.2&&z<13.8&&((x>-30&&x<-8)||(x>12.6&&x<31)))t(TW_Y)}
SHANTY.addShack=(f=>function(type,plot){const k=f(type,plot);if(k){const hw=k.w/2,hd=k.d/2;blk.push({x0:k.x-hw,x1:k.x+hw,z0:k.z-hd,z1:k.z+hd,y0:TW_Y-1,shanty:1})}return k})(SHANTY.addShack);
window.__shanty=SHANTY;
// footbridge over the river (modules/water.js): walkable deck, clear solid bit 1 under it
function wtClearBridge(){const B=window.OORT_WATER&&OORT_WATER.bridgeAt&&OORT_WATER.bridgeAt();if(!B)return;const px=-B.nz,pz=B.nx;
  for(let s=-2.6;s<=2.6;s+=.5)for(let w=-1;w<=1;w+=.5){const x=B.x+B.nx*s+px*w,z=B.z+B.nz*s+pz*w;solid[CJ(z)*GW+CI(x)]&=~1}}
OORT.sub('world.seeded',wtClearBridge);OORT.on('dawn','wtbridge',wtClearBridge,{order:46});
OORT.sub('world.seeded',()=>{const W=window.OORT_WATER;if(W&&W.set){const f=W.set;W.set=function(k,o){const r=f.apply(this,arguments);wtClearBridge();return r}}});
