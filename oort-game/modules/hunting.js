// hunting.js: wild game, the player's bow and snares, townsfolk hunters, the larder (everything spoils), game prices.
// Global style like fishing.js and gulls.js: names HNT and hn*. All logic is plain JS (no THREE), so it runs in node (hunting.test.js).
// Game is never dangerous: animals only watch, freeze and flee. Seeded: every animal, shot and catch is hash(HNT.seed, ...), no unseeded randomness.
// Species map to Living World spec 9: Wheat Hare ANI-04, Wheat Quail ANI-20, Cliff Goat ANI-02, Terrace Deer ANI-37.
// The Mist Stag (ANI-17) is protected and never huntable. Every number marked TUNE is a guess. See hunting.ADOPT.md for the wiring.

const HNT={seed:1,ctx:{hour:12,month:5,wx:'clear',wind:.2,windDir:0,day:1,pop:20},
  cfg:{maxHunters:6,popPerHunter:40,minPop:20,floor:.3,maxSnares:6,snareCost:1,bowCost:12,snareDays:3,
    closed:{mode:'fine',months:[2,3,4],fine:12,witness:.5},      // spring closed season for deer, goat, hare; mode 'fine' | 'warn' | 'none'
    shelfFresh:4,shelfCured:24,cureCap:30,cureYield:.85,foodCap:.25,hideShare:1},
  // regions (x, z, r) where each species lives; replace with HNT.setRegions from the wiring (terraces, wheat plots, cliffs)
  regions:{deer:{x:-60,z:-40,r:25},goat:{x:-80,z:-60,r:20},hare:{x:30,z:-50,r:30},quail:{x:25,z:-45,r:25}},
  S:{},animals:[],carcasses:[],snares:[],larder:[],hunters:[],total:{meat:0,hide:0,spoiled:0,poached:0},shots:0,snareId:1,carcId:1,inited:0,player:{x:0,z:0,speed:0,crouch:0},hunted:{}};
// species table. meat in food units (1 = one daily loaf, as in grain.js), hide in pieces, K carrying count, vis animals drawn at most
HNT.SP={
  hare:{id:'ANI-04',name:'Wheat Hare',hp:1,meat:2,hide:.25,K:40,vis:8,alert:14,run:7,walk:1.2,small:1,win:h=>h<8.5||h>=16.5,hide_:0,price:.9},
  quail:{id:'ANI-20',name:'Wheat Quail',hp:1,meat:1,hide:0,K:50,vis:8,alert:10,run:6,walk:1,small:1,win:h=>h>=5&&h<11,price:.9},
  goat:{id:'ANI-02',name:'Cliff Goat',hp:2,meat:8,hide:1,K:16,vis:5,alert:22,run:7,walk:1.3,small:0,win:h=>h>=7&&h<18,price:.9},
  deer:{id:'ANI-37',name:'Terrace Deer',hp:2,meat:14,hide:1,K:14,vis:5,alert:28,run:11,walk:1.6,small:0,win:h=>h>=4.5&&h<8.5||h>=17&&h<20,price:.9}};
HNT.PROTECTED=['stag'];                       // ANI-17 Mist Stag: no kill, no snare, shot misses and wardens frown
// seasonal herd size, month 0 Stillwane .. 11 Ashtide: lean in winter, young in Brightwater to Sunspill, peak at harvest
HNT.SEASON=[.55,.5,.6,.8,1,1,1,1,1,1,.8,.65];
HNT.BIRTH=[0,0,.02,.06,.08,.04,0,0,0,0,0,0];  // extra regrowth a day by month
HNT.WX={clear:1,haze:1,mist:.9,overcast:1,rain:.35,downpour:0,torrent:0};   // animals shelter in rain; hunters stay home in downpour
// price a unit of fresh meat by month: winter dear, autumn glut (a moderate effect, 0.85 to 1.3)
HNT.PRICE_M=[1.25,1.3,1.2,1.1,1,.95,.95,.95,.9,.85,1,1.15];
HNT.HIDE_PRICE={deer:5,goat:4,hare:1,quail:0};
HNT.TUNE={fleeT:[6,10],woundT:20,pickR:2.6,bowRange:45,carry:40,dressT:3,huntOut:[4.5,5.5],huntLen:[4,7]};

// ---- seeded helpers (like glsRng and glsHash) ----
function hnRng(s){let a=(s>>>0)||1;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function hnHash(){let h=2166136261>>>0;for(let i=0;i<arguments.length;i++){const v=arguments[i];const s=typeof v==='string'?v:String((v*1000)|0);for(let j=0;j<s.length;j++)h=Math.imul(h^s.charCodeAt(j),16777619)>>>0;h=Math.imul(h^35,16777619)>>>0}return h}
function hnR(){return hnRng(hnHash.apply(null,[HNT.seed].concat([].slice.call(arguments))))}
function hnPost(t,p){if(typeof OORT!=='undefined'&&OORT.post){try{OORT.post(t,p)}catch(e){}}}
function hnMonth(){return(((HNT.ctx.month|0)%12)+12)%12}
function hnClosed(sp){const c=HNT.cfg.closed;return c.mode!=='none'&&c.months.indexOf(hnMonth())>=0&&sp!=='quail'}

// ---- stock: the herd count per species, regrows logistically against a seasonal level, floor 30 percent ----
function hnK(sp){return HNT.SP[sp].K*HNT.SEASON[hnMonth()]}
function hnStockInit(){for(const sp in HNT.SP)if(HNT.S[sp]===undefined)HNT.S[sp]=.8*HNT.SP[sp].K*HNT.SEASON[hnMonth()]}
function hnStockStep(){for(const sp in HNT.SP){const K=hnK(sp),F=HNT.SP[sp].K*HNT.cfg.floor*HNT.SEASON[hnMonth()],r=.06+HNT.BIRTH[hnMonth()];let s=HNT.S[sp];
  s+=r*s*(1-s/K);if(s>K)s+=(K-s)*.15;HNT.S[sp]=Math.max(F,Math.min(HNT.SP[sp].K,s))}}
function hnVisible(sp){return Math.max(0,Math.min(HNT.SP[sp].vis,Math.floor(HNT.S[sp]*HNT.SP[sp].vis/HNT.SP[sp].K+.5)))}

// ---- animals ----
function hnNewAnimal(sp,i){const R=hnR('animal',sp,i),H=HNT.regions[sp],a=R()*6.2832,r=Math.sqrt(R())*H.r;
  const o={sp,i,hx:H.x+Math.cos(a)*r,hz:H.z+Math.sin(a)*r,x:0,z:0,yaw:R()*6.28,st:'graze',t:2+R()*8,hp:HNT.SP[sp].hp,fear:0,tx:0,tz:0,alive:1,vis:0,tint:(R()-.5)*.1,rnd:hnR('step',sp,i)};
  o.x=o.hx;o.z=o.hz;o.tx=o.hx;o.tz=o.hz;return o}
function hnBuild(){HNT.animals=[];for(const sp in HNT.SP)for(let i=0;i<HNT.SP[sp].vis;i++)HNT.animals.push(hnNewAnimal(sp,i))}
function hnSetAlive(){const keep={};for(const a of HNT.animals){const n=hnVisible(a.sp);keep[a.sp]=(keep[a.sp]||0);const on=a.i<n;if(on&&!a.alive){a.alive=1;a.hp=HNT.SP[a.sp].hp;a.x=a.hx;a.z=a.hz;a.st='graze';a.fear=0}else if(!on)a.alive=0}}
function hnActive(sp){const c=HNT.ctx,w=HNT.WX[c.wx];return HNT.SP[sp].win(c.hour)&&(w===undefined?1:w)>=.3}
// how far an animal notices the player: crouching halves it, sprinting raises it, downwind of the player is worse (the wind carries scent)
function hnAlertR(a,P){const sp=HNT.SP[a.sp],c=HNT.ctx;let r=sp.alert*(P.crouch?.5:1)*(P.speed>3.5?1.6:P.speed<.3?.7:1);
  const dx=a.x-P.x,dz=a.z-P.z,d=Math.hypot(dx,dz)||1,wx=Math.cos(c.windDir||0),wz=Math.sin(c.windDir||0);   // wind blows toward windDir
  const down=(dx*wx+dz*wz)/d;                                                                                  // +1: animal is downwind of the player, it smells you
  return r*(1+.5*(c.wind||0)*down)}
// one step of one animal: graze and wander at home, freeze when it notices you, bolt when you are close, never attacks
function hnStep(a,dt,env){const sp=HNT.SP[a.sp],P=env.player||HNT.player,ground=env.ground||(()=>0);if(!a.alive){a.vis=0;return}
  const act=hnActive(a.sp);a.vis=act?1:0;
  if(a.st==='wounded'){a.fear-=dt;a.x+=Math.cos(a.yaw)*sp.run*.7*dt;a.z+=Math.sin(a.yaw)*sp.run*.7*dt;if(a.fear<=0)hnKill(a,'wound');return}
  if(!act){a.st='bed';a.x=a.hx;a.z=a.hz;return}
  if(a.st==='bed')a.st='graze';
  const d=Math.hypot(P.x-a.x,P.z-a.z),R=hnAlertR(a,P);a.t-=dt;if(a.fear>0)a.fear-=dt;
  if(d<R*.45||(a.fear>0&&a.st==='flee')){if(a.st!=='flee'){a.st='flee';a.fear=a.rnd()*(HNT.TUNE.fleeT[1]-HNT.TUNE.fleeT[0])+HNT.TUNE.fleeT[0]}
    const k=Math.hypot(a.x-P.x,a.z-P.z)||1;a.yaw=Math.atan2(a.z-P.z,a.x-P.x);a.x+=(a.x-P.x)/k*sp.run*dt;a.z+=(a.z-P.z)/k*sp.run*dt;
    if(a.fear<=0&&d>R)a.st='graze'}
  else if(d<R){a.st='alert';a.yaw=Math.atan2(P.z-a.z,P.x-a.x)}
  else{if(a.st==='alert'||a.st==='flee')a.st='graze';
    if(a.t<=0){const r=a.rnd();if(r<.4){const ang=a.rnd()*6.28,rr=Math.sqrt(a.rnd())*HNT.regions[a.sp].r;a.tx=HNT.regions[a.sp].x+Math.cos(ang)*rr;a.tz=HNT.regions[a.sp].z+Math.sin(ang)*rr;a.st='walk';a.t=6+a.rnd()*8}else{a.st='graze';a.t=3+a.rnd()*6}}
    if(a.st==='walk'){const dd=Math.hypot(a.tx-a.x,a.tz-a.z);if(dd<.6)a.st='graze';else{a.yaw=Math.atan2(a.tz-a.z,a.tx-a.x);a.x+=Math.cos(a.yaw)*sp.walk*dt;a.z+=Math.sin(a.yaw)*sp.walk*dt}}}
  a.y=ground(a.x,a.z)}

// ---- kills, carcasses, dressing ----
function hnKill(a,how){a.alive=0;a.st='dead';HNT.S[a.sp]=Math.max(0,HNT.S[a.sp]-1);HNT.hunted[a.sp]=(HNT.hunted[a.sp]||0)+1;
  HNT.carcasses.push({id:HNT.carcId++,sp:a.sp,x:a.x,z:a.z,day:HNT.ctx.day,how});return HNT.carcasses[HNT.carcasses.length-1]}
function hnShelfBase(k){return k==='cured'?HNT.cfg.shelfCured:HNT.cfg.shelfFresh}
// warm months spoil faster, cold months keep longer (Highsun x0.7, Rimefall x1.4)
function hnWarm(){return [1.4,1.4,1.2,1,.9,.8,.7,.75,.9,1,1.15,1.3][hnMonth()]}
function hnShelf(k){return Math.max(1,hnShelfBase(k)*hnWarm())}
function hnAddLarder(k,n,day,sp){if(n<=0)return;const b=HNT.larder.find(x=>x.k===k&&x.d===day&&x.sp===sp);if(b)b.n+=n;else HNT.larder.push({k,n,d:day,sp})}
HNT.dress=function(c){const sp=HNT.SP[c.sp],m=Math.round(sp.meat*(.9+.2*hnR('dress',c.id)())*10)/10;hnAddLarder('meat',m,c.day,c.sp);
  if(sp.hide>0)hnAddLarder('hide',sp.hide,c.day,c.sp);HNT.total.meat+=m;HNT.total.hide+=sp.hide;
  const i=HNT.carcasses.indexOf(c);if(i>=0)HNT.carcasses.splice(i,1);hnPost('hunt.dressed',{sp:c.sp,meat:m,hide:sp.hide});return{meat:m,hide:sp.hide}};
// the player walks up to a carcass and dresses it (E). Returns null when nothing is in reach.
HNT.pickup=function(px,pz){let best=null,bd=HNT.TUNE.pickR;for(const c of HNT.carcasses){const d=Math.hypot(c.x-px,c.z-pz);if(d<bd){bd=d;best=c}}return best?HNT.dress(best):null};
// carcasses left a game day rot where they lie (a wasted kill): the herd does not get it back
function hnRotCarcasses(day){for(let i=HNT.carcasses.length-1;i>=0;i--)if(day>HNT.carcasses[i].day){HNT.carcasses.splice(i,1);HNT.total.spoiled++}}

// ---- the player's bow ----
// shoot from (px,pz) facing yaw (radians, same as animal yaw: atan2(dz,dx)). Cone 4 degrees, range 45 m. Returns {hit,killed,sp,poach} or {hit:0}.
HNT.shoot=function(px,pz,yaw,env){env=env||{};const n=++HNT.shots,R=hnR('shot',n);let best=null,bd=1e9;
  for(const a of HNT.animals){if(!a.alive||!a.vis)continue;const dx=a.x-px,dz=a.z-pz,d=Math.hypot(dx,dz);if(d>HNT.TUNE.bowRange||d<1)continue;
    let da=Math.abs(Math.atan2(Math.sin(Math.atan2(dz,dx)-yaw),Math.cos(Math.atan2(dz,dx)-yaw)));if(da*d>(HNT.SP[a.sp].small?.35:.7))continue;if(d<bd){bd=d;best=a}}
  if(!best)return{hit:0,shot:n};
  const aware=best.st==='alert'||best.st==='flee',p=Math.max(.1,(1-bd/60)*(aware?.55:1)*(best.st==='flee'?.7:1)*(HNT.SP[best.sp].small?.8:1));
  best.fear=Math.max(best.fear,6);if(best.st!=='wounded'&&best.st!=='flee')best.st='flee';
  if(R()>p)return{hit:0,near:1,sp:best.sp,shot:n};
  best.hp--;const poach=hnClosed(best.sp)&&HNT.cfg.closed.mode!=='none';let out={hit:1,killed:0,sp:best.sp,shot:n,poach:0};
  if(best.hp<=0){out.killed=1;const c=hnKill(best,'bow');c.byPlayer=1;if(poach)out.poach=hnPoach(c,R)}
  else{best.st='wounded';best.fear=HNT.TUNE.woundT;best.yaw=Math.atan2(best.z-pz,best.x-px)}   // wounded game runs 20 s, then drops; follow the trail
  return out};
function hnPoach(c,R){const C=HNT.cfg.closed;HNT.total.poached++;const seen=R()<C.witness;if(!seen)return 0;
  const o={sp:c.sp,fine:C.mode==='fine'?C.fine:0,warn:C.mode==='warn'?1:0,day:HNT.ctx.day};hnPost('hunt.poach',o);if(HNT.env&&HNT.env.fine&&o.fine)HNT.env.fine(o.fine);return o}

// ---- snares: set, wait, collect ----
HNT.setSnare=function(x,z){if(HNT.snares.length>=HNT.cfg.maxSnares)return{ok:0,why:'You carry only '+HNT.cfg.maxSnares+' snares.'};
  const s={id:HNT.snareId++,x,z,day:HNT.ctx.day,got:null,age:0};HNT.snares.push(s);return{ok:1,id:s.id,cost:HNT.cfg.snareCost}};
// each dawn a snare may take one small animal. Chance from the game living within 25 m, the weather and the season. Only hare and quail.
function hnSnareDawn(){for(const s of HNT.snares){s.age++;if(s.got)continue;if(s.age>HNT.cfg.snareDays+2)continue;
  let best=null,bw=0;for(const sp of['hare','quail']){const H=HNT.regions[sp];const near=Math.max(0,1-Math.hypot(H.x-s.x,H.z-s.z)/(H.r+25));const w=near*HNT.S[sp]/HNT.SP[sp].K;if(w>bw){bw=w;best=sp}}
  if(!best)continue;const R=hnR('snare',s.id,HNT.ctx.day),wx=HNT.WX[HNT.ctx.wx]===undefined?1:HNT.WX[HNT.ctx.wx];
  if(R()<Math.min(.7,bw*1.4)*(.5+.5*wx)&&HNT.S[best]>HNT.SP[best].K*HNT.cfg.floor*HNT.SEASON[hnMonth()]+1){s.got=best;HNT.S[best]=Math.max(0,HNT.S[best]-1);HNT.hunted[best]=(HNT.hunted[best]||0)+1}}}
HNT.collectSnare=function(id,px,pz){const i=HNT.snares.findIndex(s=>s.id===id);if(i<0)return{ok:0};const s=HNT.snares[i];if(Math.hypot(s.x-px,s.z-pz)>HNT.TUNE.pickR+1)return{ok:0,why:'Too far.'};
  HNT.snares.splice(i,1);if(!s.got)return{ok:1,empty:1};const c={id:HNT.carcId++,sp:s.got,x:s.x,z:s.z,day:HNT.ctx.day,how:'snare'};HNT.carcasses.push(c);const r=HNT.dress(c);r.sp=s.got;r.ok=1;return r};
// a snare left more than snareDays + 2 dawns is rusted and removed with a log line
function hnSnareDecay(){for(let i=HNT.snares.length-1;i>=0;i--)if(HNT.snares[i].age>HNT.cfg.snareDays+2&&!HNT.snares[i].got){HNT.snares.splice(i,1);hnPost('hunt.snare.lost',{})}}

// ---- townsfolk hunters: abstract trips with a walking marker the wiring can bind to a real person ----
HNT.hunterCount=function(pop){if(pop<HNT.cfg.minPop)return 0;return Math.min(HNT.cfg.maxHunters,Math.floor(pop/HNT.cfg.popPerHunter)+1)};
function hnPlanHunts(day){const c=HNT.ctx,w=HNT.WX[c.wx]===undefined?1:HNT.WX[c.wx];HNT.hunters=HNT.hunters.slice(0,HNT.hunterCount(c.pop));
  while(HNT.hunters.length<HNT.hunterCount(c.pop))HNT.hunters.push({i:HNT.hunters.length,person:null,state:'home',trip:null});
  const base=(day-1)*24;let landed=0;
  for(const h of HNT.hunters){h.trip=null;h.state='home';if(w<.3||(c.wind||0)>.8)continue;const R=hnR('hunt',h.i,day),T=HNT.TUNE;
    const t0=base+T.huntOut[0]+R()*(T.huntOut[1]-T.huntOut[0]),len=T.huntLen[0]+R()*(T.huntLen[1]-T.huntLen[0]);
    h.trip={t0,t1:t0+len,take:null,sp:null};
    // what they bring home: weights, closed season skips deer, goat and hare; only above the floor
    const wt={hare:.35,quail:.3,goat:.15,deer:.2};let tot=0,pk=null,r=R()*1;
    for(const sp in wt){if(hnClosed(sp))continue;if(HNT.S[sp]<HNT.SP[sp].K*HNT.cfg.floor*HNT.SEASON[hnMonth()]+1)continue;tot+=wt[sp]}
    if(!tot)continue;r*=tot;for(const sp in wt){if(hnClosed(sp)||HNT.S[sp]<HNT.SP[sp].K*HNT.cfg.floor*HNT.SEASON[hnMonth()]+1)continue;if(r<wt[sp]){pk=sp;break}r-=wt[sp]}
    if(!pk)continue;const ok=R()<(.55+.3*HNT.S[pk]/HNT.SP[pk].K)*w;if(!ok)continue;h.trip.sp=pk;h.trip.take=1}}
function hnHuntTick(nowH){for(const h of HNT.hunters){const t=h.trip;if(!t){h.state='home';continue}
  h.state=nowH<t.t0?'home':nowH<t.t0+.6*(t.t1-t.t0)?'out':nowH<t.t1?'back':'home';
  if(nowH>=t.t1&&t.take&&!t.done){t.done=1;HNT.S[t.sp]=Math.max(0,HNT.S[t.sp]-1);HNT.hunted[t.sp]=(HNT.hunted[t.sp]||0)+1;
    const c={id:HNT.carcId++,sp:t.sp,x:0,z:0,day:HNT.ctx.day,how:'hunter'};HNT.carcasses.push(c);HNT.dress(c);hnPost('hunt.landed',{day:HNT.ctx.day,sp:t.sp,hunter:h.i})}}}
// where the wiring draws the hunter: 0 at home, 1 at the hunting ground; the wiring walks the person on the real path
HNT.hunterPhase=function(h,nowH){const t=h.trip;if(!t)return 0;const m=t.t0+.5*(t.t1-t.t0);return nowH<t.t0?0:nowH<m?Math.min(1,(nowH-t.t0)/(.5*(m-t.t0)||1)):nowH<t.t1?Math.max(0,1-(nowH-m)/(t.t1-m)):0};

// ---- larder: everything spoils ----
function hnSpoilDay(day){let lost=0;const keep=[];
  for(const b of HNT.larder){if(b.k==='hide'){keep.push(b);continue}const age=day-b.d,sh=hnShelf(b.k);if(age>=sh){lost+=b.n;continue}keep.push(b)}
  HNT.larder=keep;if(lost>0){HNT.total.spoiled+=lost;hnPost('hunt.spoiled',{day,meat:Math.round(lost*10)/10})}}
// smoke or salt: each dawn up to cureCap units of fresh meat (oldest first) become cured meat that keeps 24 days; 15 percent is lost
function hnCureDay(day){let cap=HNT.cfg.cureCap;if(!(HNT.env&&HNT.env.canCure===undefined?true:HNT.env.canCure()))return;
  const fresh=HNT.larder.filter(b=>b.k==='meat').sort((a,b)=>a.d-b.d);
  for(const b of fresh){if(cap<=0)break;const take=Math.min(b.n,cap);b.n-=take;cap-=take;hnAddLarder('cured',Math.round(take*HNT.cfg.cureYield*10)/10,day,b.sp)}
  HNT.larder=HNT.larder.filter(b=>b.n>0.001)}
HNT.stock=function(){const o={fresh:0,cured:0,hide:0};for(const b of HNT.larder){if(b.k==='meat')o.fresh+=b.n;else if(b.k==='cured')o.cured+=b.n;else o.hide+=b.n}
  o.fresh=Math.round(o.fresh*10)/10;o.cured=Math.round(o.cured*10)/10;return o};
// freshness 1 (new) to 0.4 (last day): turning meat sells and feeds at a discount
HNT.fresh=function(b){const age=HNT.ctx.day-b.d,sh=hnShelf(b.k);return b.k==='hide'?1:Math.max(.4,Math.min(1,1.2-.8*age/sh))};
HNT.price=function(kind,sp){const m=HNT.PRICE_M[hnMonth()];
  if(kind==='hide')return Math.round((HNT.HIDE_PRICE[sp||'deer']||2)*m*100)/100;
  return Math.round((kind==='cured'?1.3:.9)*m*100)/100};
// sell the oldest first; returns dr earned
HNT.sell=function(kind,n,sp){let left=n,dr=0;const bs=HNT.larder.filter(b=>b.k===kind&&(!sp||b.sp===sp)).sort((a,b)=>a.d-b.d);
  for(const b of bs){if(left<=0)break;const t=Math.min(b.n,left);b.n-=t;left-=t;dr+=t*HNT.price(kind,b.sp)*HNT.fresh(b)}
  HNT.larder=HNT.larder.filter(b=>b.n>0.001);return{sold:n-left,dr:Math.round(dr*10)/10}};
// the town eats game, oldest first, but never more than foodCap of the day's food (the wiring passes total demand)
HNT.takeFood=function(demand){const cap=demand*HNT.cfg.foodCap;let left=cap,got=0;
  const bs=HNT.larder.filter(b=>b.k==='meat'||b.k==='cured').sort((a,b)=>a.d-b.d);
  for(const b of bs){if(left<=0)break;const t=Math.min(b.n,left);b.n-=t;left-=t;got+=t}
  HNT.larder=HNT.larder.filter(b=>b.n>0.001);return Math.round(got*10)/10};

// ---- the day, the frame, save ----
HNT.setContext=function(c){for(const k in c)HNT.ctx[k]=c[k]};
HNT.setRegions=function(r){for(const k in r)HNT.regions[k]=r[k];if(HNT.inited)hnBuild()};
HNT.init=function(env){HNT.env=env||HNT.env||{};hnStockInit();hnBuild();hnSetAlive();HNT.inited=1};
HNT.dawn=function(){const d=HNT.ctx.day;hnStockStep();hnSnareDawn();hnSnareDecay();hnRotCarcasses(d);hnSpoilDay(d);hnCureDay(d);hnPlanHunts(d);hnSetAlive();hnPost('hunt.dawn',{day:d,stock:HNT.stock()})};
HNT.frame=function(dt,nowH){if(!HNT.inited)return;const env=HNT.env||{};if(HNT.env&&HNT.env.player)HNT.player=HNT.env.player();
  for(const a of HNT.animals)hnStep(a,dt,{player:HNT.player,ground:env.ground});if(nowH!==undefined)hnHuntTick(nowH)};
HNT.view=function(){return HNT.animals.filter(a=>a.alive&&a.vis)};
HNT.save=function(){return{v:1,S:HNT.S,larder:HNT.larder,carcasses:HNT.carcasses,snares:HNT.snares,total:HNT.total,shots:HNT.shots,snareId:HNT.snareId,carcId:HNT.carcId,closed:HNT.cfg.closed,hunted:HNT.hunted}};
HNT.load=function(d){if(!d||typeof d!=='object')return;
  if(d.S)for(const k in d.S)if(HNT.SP[k]&&isFinite(d.S[k]))HNT.S[k]=d.S[k];
  const arr=(x)=>Array.isArray(x)?x:[];HNT.larder=arr(d.larder).filter(b=>b&&b.k&&isFinite(b.n)&&isFinite(b.d));HNT.carcasses=arr(d.carcasses).filter(c=>c&&HNT.SP[c.sp]);HNT.snares=arr(d.snares);
  if(d.total)for(const k in HNT.total)if(isFinite(d.total[k]))HNT.total[k]=d.total[k];
  HNT.shots=d.shots|0;HNT.snareId=d.snareId|0||1;HNT.carcId=d.carcId|0||1;if(d.hunted)HNT.hunted=d.hunted;
  if(d.closed&&Array.isArray(d.closed.months))HNT.cfg.closed=d.closed;if(HNT.inited)hnSetAlive()};
// wiring: save section 'hunt' (order 49). An old save with no 'hunt' section just starts the herds at 80 percent of the seasonal level.
try{if(typeof OORT!=='undefined'&&OORT.save&&OORT.save.register)OORT.save.register('hunt',{version:1,order:49,save:()=>HNT.save(),load:d=>{HNT.load(d)}})}catch(e){}
if(typeof module!=='undefined'&&module.exports)module.exports=HNT;
