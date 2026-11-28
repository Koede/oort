// wire-gulls.js: seagulls (modules/gulls.js) replace the black sky flock in the private build. pkBirds builds them from sky.birds.
let guH=-1,guP=0;
function guWx(){const W=OORT.weather;if(!W)return'clear';const r=W.rain||0;return r>.8?'torrent':r>.5?'downpour':r>.05?'rain':(W.fog||1)>1.25?'mist':'clear'}
function guPerches(){const o=[];if(typeof FI!=='undefined'&&FI.quay){[[-1.2,24],[1.2,24],[-1.2,30],[1.2,30],[-1.2,34],[1.2,34]].forEach((p,i)=>o.push({id:'post'+i,x:p[0],z:p[1],y:FI_PAD_Y,h:1}));
 for(const b of FI.boats||[])if(b.id!=null)o.push({id:'boat'+b.id,x:b.x,z:b.z,y:-11.1,h:.4})}
 if(typeof PWm!=='undefined'&&PWm.berths)for(const p of PWm.berths())o.push({id:'pw'+p.id,x:p.x,z:p.z,y:FI_PAD_Y,h:1});return o}
let guI=0;
OORT.on('frame','gulls',dt=>{if(!GLS.inited)return;
 if(!guI){guI=1;GLS.setBoats(()=>(typeof FI!=='undefined'?FI.boats||[]:[]).filter(b=>b.trip).map(b=>({x:b.x,z:b.z})))}
const h=Math.floor((typeof dayF!=='undefined'?dayF:.5)*24);
 if(h!==guH){guH=h;GLS.setContext({hour:h,month:OORT.seasons?OORT.seasons.u.month:4,wx:guWx(),wind:typeof GN!=='undefined'&&GN.wind!=null?GN.wind:.2});GLS.setLow(QO.low);const H0=[{x:-8,z:34,r:30},{x:0,z:24,r:18}];if(typeof BZ!=='undefined'&&BZ.open)H0.push({x:BZC.x,z:BZC.z,r:26});GLS.setHaunts(H0)}
 if((guP-=dt)<=0){guP=2;GLS.setPerches(guPerches())}GLS.frame(dt)});
window.__GU=GLS;
