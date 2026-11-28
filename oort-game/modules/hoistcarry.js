// hoistcarry.js: the Cliff Hoist really lifts what people carry (27 Nov 2026, leftover from cliffhoist.ADOPT.md "baskets are decoration").
// People who bring a load to the foot of the hoist (fishcrew.js: the day's catch in fish creels) are enlisted with HCR.enlist(a,n,dest,done).
// They walk the catwalk to the foot landing, wait for the platform, step on and set their creels down (CH.cargo counts them, the platform draws
// that many baskets of silver fish), the winch hauls them up, they take the creels up again (carry.js draws them on the shoulders), walk off the
// jetty and carry them to `dest` (the fish stall at the market), drop them and `done(a,n,why)` is called.
// Needs cliffhoist.js (CH, chPose) and carry.js (CY). No randomness, no day numbers, no save data (a trip in flight is lost on save, the catch is not).
// Gentle failure: a person who cannot reach the hoist or wait their turn drops the load where they stand after a long timeout (done(a,0,'lost')).
// The winch moves in SIM time here (CH.sim=true, HCR.step calls CH.step), so it keeps pace with the people at any game speed.
const HCR=(function(){
const cfg={cap:4,loadWait:5,loadMax:20,walkMax:240,waitMax:1500,dest:[0,-66],foot:[11,9.8],plat:[11,6.2],
 ride:[[-.95,.95],[.95,.95],[-.95,-.95],[.95,-.95]],top:[[11,3.2],[11,-1.4]],catwalk:[[6.6,12.4],[7.6,11.2],[10.2,11.2]]};
const S={q:[],riders:[],ph:'idle',t:0,last:0,ctx:null,on:false,stat:{lifts:0,creels:0,delivered:0,lost:0,snaps:0}};
const dist=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
function install(ctx){S.ctx=ctx;S.on=true;if(ctx.CH){ctx.CH.real=true;ctx.CH.sim=true}return HCR}
// HCR.enlist(a, n creels, dest [x,z] | fn(a)->[x,z] | null, done(a,n,why)). a needs a.carry (carry.js draws the creels on them).
function enlist(a,n,dest,done){const c=S.ctx;if(!c||!S.on||a.hcT||!(n>0))return false;
 const t={a,n:Math.max(1,Math.min(c.cap||2,n|0)),dest,done,st:'walk',t:0,tw:0};a.hcT=t;S.q.push(t);S.stat.creels+=t.n;
 c.hold(a,'creel',t.n);a.path=walkPath(a);return true}
function walkPath(a){const p=[];if(a.x<8.6)for(const q of cfg.catwalk)p.push([q[0],q[1]]);p.push([cfg.foot[0],cfg.foot[1]]);return p}
function finish(t,why){const a=t.a,i=S.q.indexOf(t);if(i>=0)S.q.splice(i,1);const j=S.riders.indexOf(t);if(j>=0)S.riders.splice(j,1);
 if(a.hcT===t)a.hcT=null;if(why==='lost')S.stat.lost++;else S.stat.delivered+=t.n;S.ctx.drop(a);a.path=a.path||[];
 if(t.done)try{t.done(a,why==='lost'?0:t.n,why||'ok')}catch(e){console.warn('[hoistcarry] done',e)}}
const destOf=t=>{const d=typeof t.dest==='function'?t.dest(t.a):t.dest;return d||cfg.dest};
function snapTo(a,x,z,y){const c=S.ctx;a.x=x;a.z=z;a.y=y!==undefined?y:c.hAt?c.hAt(x,z):a.y;if(a.g)a.g.position.set(a.x,a.y,a.z);a.path=[];S.stat.snaps++}
function rideAt(t,i){const a=t.a,CH=S.ctx.CH,r=cfg.ride[i%cfg.ride.length];a.x=cfg.plat[0]+r[0];a.z=cfg.plat[1]+r[1];a.y=CH.y;a.path=[];a.mv=0;a.sit=0;a.swing=0;a.face=Math.PI}
function step(dt){const c=S.ctx;if(!c||!S.on)return;const CH=c.CH;dt=Math.min(.25,dt||0);CH.step(dt);
 const player=CH.onPlat();
 for(const t of S.q.slice()){const a=t.a;t.t+=dt;
  if(t.st==='walk'){t.tw+=dt;if(!a.path.length){t.st='wait';t.tw=0;a.face=0}
   else if(t.tw>cfg.walkMax&&c.far(a)){snapTo(a,cfg.foot[0],cfg.foot[1],-11);t.st='wait';t.tw=0}}
  else if(t.st==='wait'){t.tw+=dt;if(t.tw>cfg.waitMax&&c.far(a)){finish(t,'lost');continue}}
  else if(t.st==='aboard')rideAt(t,S.riders.indexOf(t));
  else if(t.st==='exit'){t.tw+=dt;
   if(!a.path.length){const d=destOf(t);a.path=c.route(a,d[0],d[1]);if(!a.path.length){snapTo(a,d[0],d[1])}t.st='carry';t.tw=0;t.exp=dist(a,d[0],d[1])/Math.max(1,a.sp||2)*2.5+25}}
  else if(t.st==='carry'){t.tw+=dt;if(!a.path.length)finish(t,'ok');else if(t.tw>t.exp&&c.far(a)){const d=destOf(t);snapTo(a,d[0],d[1]);finish(t,'ok')}}}
 // the winch
 if(S.ph==='idle'){if(player)return;const wait=S.q.some(t=>t.st==='wait');if(!wait)return;
  if(CH.atEnd(0)){CH.goal=-11;S.ph='down'}else if(CH.atEnd(-11)){S.ph='load';S.t=0;S.last=0}}
 else if(S.ph==='down'){if(CH.atEnd(-11)){S.ph='load';S.t=0;S.last=0}}
 else if(S.ph==='load'){S.t+=dt;S.last+=dt;
  for(const t of S.q)if(t.st==='wait'&&S.riders.length<cfg.cap&&dist(t.a,cfg.foot[0],cfg.foot[1])<2.8){t.st='aboard';S.riders.push(t);CH.cargo+=t.n;c.drop(t.a);rideAt(t,S.riders.length-1);S.last=0}
  const coming=S.q.some(t=>t.st==='walk');
  if(S.riders.length&&!player&&(S.riders.length>=cfg.cap||S.last>=cfg.loadWait&&!coming||S.t>=cfg.loadMax)){CH.goal=0;S.ph='up'}
  else if(!S.riders.length&&S.t>cfg.loadMax)S.ph='idle'}
 else if(S.ph==='up'){if(CH.atEnd(0)){
   for(const t of S.riders){const a=t.a;c.hold(a,'creel',t.n);a.x=cfg.top[0][0];a.z=cfg.top[0][1];a.y=CH.y;a.path=cfg.top.slice(1).map(p=>[p[0],p[1]]);t.st='exit';t.tw=0}
   S.riders=[];CH.cargo=0;S.stat.lifts++;S.ph='idle'}}}
const HCR={cfg,S,install,enlist,step,stat:S.stat,busy:()=>S.q.length>0,reset(){S.q.length=0;S.riders.length=0;S.ph='idle';S.t=0;S.last=0;S.stat.lifts=S.stat.creels=S.stat.delivered=S.stat.lost=S.stat.snaps=0}};
return HCR})();
if(typeof module!=='undefined')module.exports=HCR;
// ---- game wiring (only inlined in the game closure; skipped under node) ----
if(typeof CH!=='undefined'&&typeof CY!=='undefined'&&typeof OORT!=='undefined'&&typeof module==='undefined'){
 HCR.install({CH,cap:2,hold:(a,k,n)=>CY.hold(a,k,n,0xffffff),drop:a=>{CY.drop(a)},route:(a,x,z)=>route(a,x,z),far:a=>Math.hypot(a.x-PL.x,a.z-PL.z)>45,hAt:(x,z)=>hAt(x,z)});
 OORT.on('tick','hoistcarry',dt=>HCR.step(dt),{order:46});
 const _mA2=moveA;moveA=function(a,dt){if(a.hcT&&a.hcT.st==='aboard')return;return _mA2(a,dt)};
 window.__hc=HCR;window.__ch=CH}
