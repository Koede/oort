// ---------- weather: rain, snow-days, wet ground (Living World 11A weather_mult; routines.js reads OORT.weather.rain) ----------
// Sound-free. One seeded plan per calendar day, correlated with the season and (softly) the Gauge flow, never tied to a day number.
// Visual: a streak layer that follows the camera, fog thickening, a dim value the sky and lights can read. Effects: work, walking, farm water.
// Hooks only (no base.html or src/ edits). Adoption: weather.ADOPT.md. Node-testable: require('./weather.js') gives WX.
const WX=(()=>{
const YEAR=360,MON=['Stillwane','Rimefall','Thawmere','Brightwater','Greenledge','Sunspill','Highsun','Lanternhaze','Reedfall','Cragharvest','Dimwater','Ashtide'];
const C={
 YEAR0:134,                       // same as seasons.js: game day 1 is day 135 of the year
 WET:[.22,.20,.34,.40,.38,.22,.15,.20,.32,.36,.40,.28],   // chance a day has precipitation, by month (TG): wet spring and Dimwater, dry high summer
 SPELL:.15,                       // extra chance after a wet day (spells of weather, not coin flips)
 FLOW:{still:-.08,steady:0,swift:.07,torrent:.2},          // the flow nudges odds; it never decides the day
 PEAK:[[.35,'drizzle',.55],[.7,'rain',.35],[1,'storm',.10]], // [peak intensity, name, weight]; the storm weight rises with flow
 DUR:[3,14],                      // hours of a wet spell inside the day
 SNOWMON:[1,1,0,0,0,0,0,0,0,0,0,1],  // months where precipitation falls as snow (matches seasons.js SNOW keyframes); Rimefall and Stillwane, Ashtide
 SNOWSCALE:.6,                    // a snow day counts as lighter wet for work (snow is slow, rain is wet)
 WORK:[[.5,1],[.75,.9],[1.01,.75]],             // [rain up to, work multiplier]
 MOVE:[[.3,1],[.6,.97],[1.01,.9]],              // walking speed on wet ground
 DRY:.012,WETUP:.05,              // ground wetness: dries per game minute, wets per minute at full rain
 DROPS:2000,BOX:[56,36,56],FALL:42,
};
const hsh=(...a)=>{let x=0x9e3779b1;for(const n of a){x=Math.imul((x^(n|0))>>>0,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16}return(x>>>0)/4294967296};
const S={seed:20261126,flow:()=>'steady',cache:new Map()};
const pick=(tbl,r)=>{let t=0;for(const e of tbl)t+=e[2];r*=t;for(const e of tbl){r-=e[2];if(r<=0)return e}return tbl[tbl.length-1]};
// ---- the plan for absolute day n (0 = day 1 of the year 0 calendar): wet?, window, peak ----
function plan(n){let p=S.cache.get(n);if(p)return p;
 const m=Math.floor(((n%YEAR)+YEAR)%YEAR/30),flowB=C.FLOW[S.flow(n)]||0;
 const prev=wetOnly(n-1,2);
 const chance=C.WET[m]+(prev?C.SPELL:0)+flowB;
 const wet=hsh(S.seed,n,1)<Math.max(.02,Math.min(.9,chance));
 p={n,m,wet,snow:false,start:0,len:0,peak:0,name:'dry'};
 if(wet){const W=C.PEAK.map(e=>[e[0],e[1],e[2]*(e[1]==='storm'&&flowB>.1?2.5:1)]);const e=pick(W,hsh(S.seed,n,2));p.peak=e[0];p.name=e[1];
  p.len=C.DUR[0]+Math.floor(hsh(S.seed,n,3)*(C.DUR[1]-C.DUR[0]+1));p.start=Math.floor(hsh(S.seed,n,4)*24);p.snow=!!C.SNOWMON[m];
  if(p.snow){p.peak*=C.SNOWSCALE;p.name=p.name==='storm'?'blizzard':p.name==='rain'?'snow':'flurries'}}
 S.cache.set(n,p);if(S.cache.size>800)S.cache.delete(S.cache.keys().next().value);return p}
// cheap recursion for the spell rule: only asks "was it wet", bounded depth so it stays O(1)
function wetOnly(n,d){const m=Math.floor(((n%YEAR)+YEAR)%YEAR/30);let ch=C.WET[m]+(d>0&&wetOnly(n-1,d-1)?C.SPELL:0)+(C.FLOW[S.flow(n)]||0);return hsh(S.seed,n,1)<Math.max(.02,Math.min(.9,ch))}
// precipitation level 0..1 at day n and hour h (float); windows may run past midnight into the next day
function at(n,h){let best=0,kind='dry',name='dry';
 for(const k of[0,-1]){const p=plan(n+k);if(!p.wet)continue;const t=h-p.start+(k<0?24:0);
  if(t<0||t>p.len)continue;const x=t/p.len,env=Math.sin(Math.PI*x),v=p.peak*Math.min(1,env*1.6)*(.85+.3*hsh(S.seed,n+k,5,Math.floor(h)));  // quick start, long fade, hourly flutter
  if(v>best){best=v;kind=p.snow?'snow':'rain';name=p.name}}
 return{rain:Math.min(1,best),kind,name}}
const clockN=d=>d-1+C.YEAR0,  // absolute day index from the game day
 tier=(v,T)=>{for(const e of T)if(v<e[0])return e[1];return T[T.length-1][1]};
const workMult=r=>tier(r,C.WORK),moveMult=r=>tier(r,C.MOVE);
function forecast(n,h,days){const o=[];for(let i=0;i<days;i++){const p=plan(n+i);o.push({day:n+i,wet:p.wet,name:p.name,snow:p.snow,start:p.start,len:p.len,peak:+p.peak.toFixed(2)})}return o}
// ---- state read by every other system (OORT.weather points at this) ----
const U={foggy:false,rain:0,kind:'dry',name:'dry',snow:false,wet:0,dim:0,fog:1,workMult:1,moveMult:1,farmWater:0,gust:0,month:4,hourRainMin:0,spellDays:0};
let _lastH=-1;
function update(n,h,dm){const a=at(n,h);dm=dm==null?1:dm;U.rain+=(a.rain-U.rain)*Math.min(1,dm*.12);if(Math.abs(U.rain-a.rain)<.003)U.rain=a.rain;
 U.kind=U.rain>.02?a.kind:'dry';U.name=U.rain>.02?a.name:'dry';U.snow=U.kind==='snow';U.month=Math.floor(((n%YEAR)+YEAR)%YEAR/30);
 // ground wetness: rain wets it per game minute, the sun and wind dry it; snow does not make mud, it melts later
 const gm=dm;                                                      // dm = game minutes since the last call
 U.wet=Math.max(0,Math.min(1,U.wet+(U.snow?0:U.rain)*C.WETUP*gm-C.DRY*gm*(U.rain>.05?0.3:1)));
 U.dim=U.rain*(U.snow?.3:.45);U.fog=1+U.rain*(U.snow?.8:1.4);U.foggy=U.rain>=.5; // 3 Dec: a real fog flag for dialogue and sky (was inferred from rain in dialogue.py)
 U.workMult=workMult(U.rain);U.moveMult=moveMult(Math.max(U.rain,U.wet*.5));
 if(a.rain>.5&&a.kind==='rain')U.farmWater=Math.min(1,U.farmWater+.02*gm);else U.farmWater=Math.max(0,U.farmWater-.0008*gm);
 U.gust=U.rain>.7?.6+.4*hsh(S.seed,n,6,Math.floor(h)):U.rain*.3;
 return U}
function init(seed,opts){S.seed=seed|0;S.cache.clear();Object.assign(S,opts||{});U.wet=0;U.rain=0}
// ---- visuals (browser only): rain streaks around the camera, fog thickening ----
let V=null;
function visuals(THREE,scene,cam){
 const N=C.DROPS,pos=new Float32Array(N*6),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const m=new THREE.LineBasicMaterial({color:0xb7c6dd,transparent:true,opacity:0,depthWrite:false,fog:false});
 const L=new THREE.LineSegments(g,m);L.frustumCulled=false;L.renderOrder=9;scene.add(L);
 const sd=new Float32Array(N*3);for(let i=0;i<N;i++){sd[i*3]=hsh(S.seed,i,11);sd[i*3+1]=hsh(S.seed,i,12);sd[i*3+2]=hsh(S.seed,i,13)}
 V={L,m,g,pos,sd,fog0:scene.fog?scene.fog.density:null,t:0,cam,scene};return V}
function frame(dt){if(!V)return;const r=U.kind==='rain'?U.rain:0;V.L.visible=r>.02;if(scene_fog())V.scene.fog.density=V.fog0*U.fog;if(!V.L.visible)return;
 V.t+=dt;V.m.opacity=Math.min(.8,.2+r*.6);const B=C.BOX,cx=V.cam.position.x,cy=V.cam.position.y,cz=V.cam.position.z,N=Math.floor(C.DROPS*Math.min(1,.25+r)),fall=C.FALL*(.7+.5*r),len=.7+r*.9,w=U.gust*3;
 const P=V.pos,sd=V.sd;for(let i=0;i<C.DROPS;i++){const o=i*6;if(i>=N){P[o]=P[o+3]=cx;P[o+1]=P[o+4]=-9999;P[o+2]=P[o+5]=cz;continue}
  let y=((sd[i*3+1]*B[1]-V.t*fall*(.8+.4*sd[i*3+2]))%B[1]+B[1])%B[1];const x=cx+((((sd[i*3]*B[0]-cx)%B[0])+B[0])%B[0])-B[0]/2+w*(1-y/B[1])*2,z=cz+((((((sd[i*3+2]*7.7)%1)*B[2]-cz)%B[2])+B[2])%B[2])-B[2]/2;  // drops sit on a fixed world lattice, so walking past them gives parallax
  P[o]=x;P[o+1]=cy-B[1]/2+y;P[o+2]=z;P[o+3]=x-w*.08;P[o+4]=cy-B[1]/2+y+len;P[o+5]=z}
 V.g.attributes.position.needsUpdate=true}
const scene_fog=()=>V&&V.scene.fog&&V.fog0!=null;
const API={C,S,U,hsh,plan,at,forecast,workMult,moveMult,update,init,visuals,frame,MON,clockN,
 // convenience for the game: the absolute day and hour from game day / fraction
 tick(day,dayF,dm){return update(day-1+C.YEAR0,(dayF||0)*24,dm)}};
return API})();
if(typeof module!=='undefined')module.exports=WX;
// ---- game wiring (browser only, when inlined in the game closure) ----
if(typeof OORT!=='undefined'&&typeof THREE!=='undefined'&&typeof scene!=='undefined'&&typeof cam!=='undefined'){
 WX.init(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,{flow:()=>{try{return(OORT.gauge&&OORT.gauge.flow&&OORT.gauge.flow())||'steady'}catch(e){return'steady'}}});
 WX.visuals(THREE,scene,cam);
 OORT.weather=WX.U;OORT.weatherApi=WX;
 let _h=-1,_last=-1;
 OORT.on('frame','weather',(dt)=>{const C=OORT.clock,d=C?C.day:day,f=C?(C.dayF!=null?C.dayF:(C.hour||0)/24):(typeof dayF!=='undefined'?dayF:0);
  const tot=d*1440+f*1440,dm=_last<0?0:Math.max(0,Math.min(60,tot-_last));_last=tot;WX.tick(d,f,dm);WX.frame(dt);const h=Math.floor(f*24);if(h!==_h){_h=h;OORT.emit('weather.hour',WX.U)}});
}
