// Headless tests for modules/fishcrew.js, modules/hoistcarry.js and the carry.js additions. Run: node oort-game/modules/fishcrew.test.js
// Stub world: simple agents with a 2 m/s mover, a fishing.js-shaped FI (boats with trips), a stub winch for hoistcarry; carry.js runs against the real three.js r128.
const fs=require('fs'),path=require('path'),vm=require('vm');
const FCW=require('./fishcrew.js'),HCR=require('./hoistcarry.js');
let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
// ---------- 1. pure helpers ----------
ok(FCW.hsh(1,2,3)===FCW.hsh(1,2,3)&&FCW.hsh(1,2,3)!==FCW.hsh(1,2,4),'hsh is deterministic and varies');
const cands=[];for(let i=0;i<30;i++)cands.push({id:i,a:{}});
const p1=FCW.pick(cands,20261126,0,3).map(c=>c.id),p2=FCW.pick(cands,20261126,0,3).map(c=>c.id),p3=FCW.pick(cands,777,0,3).map(c=>c.id),p4=FCW.pick(cands,20261126,1,3).map(c=>c.id);
ok(p1.join()===p2.join()&&p1.length===3&&new Set(p1).size===3,'pick: same seed, same crew, no repeats ('+p1+')');
ok(p1.join()!==p3.join(),'pick: another world seed picks other people ('+p3+')');
ok(p1.join()!==p4.join(),'pick: another boat picks other people ('+p4+')');
const B={cls:'common'};
ok(FCW.eligible(B)&&FCW.eligible({cls:'artisan'}),'common and artisan folk are eligible');
ok(!FCW.eligible({cls:'worker'})&&!FCW.eligible({cls:'scholar'})&&!FCW.eligible({cls:'seer'}),'workers, scholars and seers are not');
FCW.cfg.named='any';
ok(FCW.eligible({cls:'common',own:1,title:'Tailor'})&&!FCW.eligible({cls:'common',own:1,title:'Tailor',shop:{}})&&!FCW.eligible({cls:'common',shanty:1})&&!FCW.eligible({cls:'common',gard:1})&&!FCW.eligible({cls:'common',kid:1})&&!FCW.eligible({cls:'common',mode:'gardener'})&&!FCW.eligible({cls:'common',fc:{}}),'shopkeepers, shanty, gardener, child and already-crew people are not');
ok(!FCW.eligible({cls:'common',dlgA:1,qh:1}),'someone in a conversation is not');
ok(FCW.creelsFor(175,3)===2&&FCW.creelsFor(30,3)===1&&FCW.creelsFor(0,3)===1&&FCW.creelsFor(9999,2)===2,'creelsFor: 1 to 2 creels');
{const w=FCW.waitSpot(0,1,3,20261126,5),m=FCW.mooring(0);ok(Math.abs(w[0]-m.x)<1.2&&w[1]>20.5&&w[1]<22,'waitSpot lies on the quay edge by the mooring ('+w.map(v=>v.toFixed(2))+')')}
// stand-ins: none without the quay; 2 gutters; boat slots minus real crew
ok(FCW.standIns({quay:0,boats:[],padY:-11,seaY:-12}).length===0,'standIns: nothing before the Quay');
ok(FCW.standIns({quay:1,boats:[],gutUsed:[],padY:-11,seaY:-12}).length===2,'standIns: two gutters on the quay');
ok(FCW.standIns({quay:1,boats:[],gutUsed:[0,1],padY:-11,seaY:-12}).length===0,'standIns: gutters hidden when real crew gut');
{const bs=[{x:0,z:40,yaw:0,mv:1,n:3,real:[]},{x:0,z:45,yaw:0,mv:1,n:2,real:[0,1]},{x:0,z:50,yaw:0,mv:0,n:2,real:[]}];
 const r=FCW.standIns({quay:1,boats:bs,gutUsed:[0,1],padY:-11,seaY:-12});ok(r.length===3,'standIns: 3 for the cove boat, 0 for the fully-crewed skiff, 0 for the moored one ('+r.length+')');
 const r2=FCW.standIns({quay:1,boats:[{x:0,z:40,yaw:0,mv:1,n:3,real:[1]}],gutUsed:[0,1],padY:-11,seaY:-12});ok(r2.length===2&&Math.abs(r2[0].x+.7)<1e-9&&Math.abs(r2[1].x-.7)<1e-9,'standIns: the real crew member keeps slot 1, the stand-ins take slots 0 and 2')}
// ---------- 2. hoistcarry against a stub winch ----------
function stubCH(){const CH={y:0,goal:null,cargo:0,real:false,sim:false,pl:false,spd:1.5};
 CH.step=dt=>{if(CH.goal!==null){const d=CH.goal-CH.y,s=CH.spd*dt;if(Math.abs(d)<=s){CH.y=CH.goal;CH.goal=null}else CH.y+=Math.sign(d)*s}};
 CH.onPlat=()=>CH.pl;CH.atEnd=e=>CH.goal===null&&Math.abs(CH.y-e)<.05;return CH}
function mkAgent(x,z,name){return{x,z,y:-11,path:[],sp:2,mv:0,name,carry:{visible:false},cls:'common',g:null}}
function mover(a,dt){if(a.hcT&&a.hcT.st==='aboard')return;if(a.path.length){const w=a.path[0],dx=w[0]-a.x,dz=w[1]-a.z,l=Math.hypot(dx,dz),s=Math.min(a.sp,2)*dt;if(l<=s){a.x=w[0];a.z=w[1];a.path.shift()}else{a.x+=dx/l*s;a.z+=dz/l*s}a.mv=1}else a.mv=0}
{const CH=stubCH(),held=[];HCR.reset();
 HCR.install({CH,cap:2,hold:(a,k,n)=>{a.carry.visible=true;a.ldk=k;a.ldn=n;held.push(['hold',a.name,n])},drop:a=>{a.carry.visible=false;a.ldk=null;a.ldn=0;held.push(['drop',a.name])},
  route:(a,x,z)=>[[x,z]],far:()=>true,hAt:()=>0});
 ok(CH.real&&CH.sim,'install switches the winch to real cargo and sim time');
 const A=[mkAgent(0,19,'a'),mkAgent(1,19,'b'),mkAgent(-1,19,'c'),mkAgent(2,19,'d'),mkAgent(-2,19,'e')],done=[];
 for(const a of A)ok(HCR.enlist(a,2,[0,-66],(p,n,why)=>done.push([p.name,n,why])),'enlist '+a.name);
 ok(!HCR.enlist(A[0],2,null,null),'cannot enlist twice');
 let maxCargo=0,sawUp=false,riders=0,t=0;const ys=[];
 while(t<400&&done.length<5){t+=.1;for(const a of A)mover(a,.1);HCR.step(.1);maxCargo=Math.max(maxCargo,CH.cargo);if(CH.y>-10.9&&CH.y<-.1)sawUp=true;ys.push(CH.y);
  for(const a of A)if(a.hcT&&a.hcT.st==='aboard'){riders++;if(Math.abs(a.y-CH.y)>1e-9)ok(false,'rider rides at platform height')}}
 ok(done.length===5&&done.every(d=>d[1]===2&&d[2]==='ok'),'all five delivered 2 creels each ('+JSON.stringify(done)+')');
 ok(maxCargo===8,'platform carried 8 creels at most (4 riders x 2 creels) ('+maxCargo+')');
 ok(HCR.stat.lifts===2&&HCR.stat.delivered===10&&HCR.stat.lost===0,'two lifts for five people, 10 creels delivered ('+JSON.stringify(HCR.stat)+')');
 ok(sawUp&&CH.cargo===0&&CH.atEnd(0),'the platform was seen between the ends, ends empty at the top');
 ok(A.every(a=>!a.hcT&&!a.carry.visible&&Math.hypot(a.x-0,a.z+66)<.5),'everyone ended at the stall, hands empty');
 ok(held.filter(h=>h[0]==='hold').length===10&&held.filter(h=>h[0]==='drop').length>=10,'loads were held on enlist and again at the top, dropped at boarding and at the stall');
 ok(Math.max(...ys)<=0&&Math.min(...ys)>=-11,'platform stays between -11 and 0');}
{ // player on the platform blocks the winch; a lost ticket gives up gently
 const CH=stubCH();HCR.reset();HCR.install({CH,cap:2,hold:(a,k,n)=>{a.carry.visible=true},drop:a=>{a.carry.visible=false},route:(a,x,z)=>[[x,z]],far:()=>true,hAt:()=>0});
 CH.pl=true;const a=mkAgent(0,19,'p'),done=[];HCR.enlist(a,1,null,(p,n,w)=>done.push(w));
 for(let t=0;t<120;t+=.1){mover(a,.1);HCR.step(.1)}
 ok(CH.y===0&&CH.goal===null,'with the player on the winch nothing is called down');
 CH.pl=false;for(let t=0;t<120;t+=.1){mover(a,.1);HCR.step(.1)}
 ok(done.length===1&&done[0]==='ok','once the player steps off the person is carried up');
 HCR.reset();const b=mkAgent(0,19,'q'),d2=[];CH.pl=true;HCR.enlist(b,1,null,(p,n,w)=>d2.push(w));for(let t=0;t<2400&&!d2.length;t+=.25){mover(b,.25);HCR.step(.25)}
 ok(d2[0]==='lost'&&HCR.stat.lost===1&&!b.hcT,'a ticket stuck behind the player for 25 minutes is dropped gently (lost)')}
// ---------- 3. a stub town: crew recruited, aboard, gut, haul, home ----------
function world(seed,nCommon,opts){opts=Object.assign({start0:.5},opts||{});
 const agents=[];for(let i=0;i<nCommon;i++){const a=mkAgent(10+i*3,-20-i,'P'+i);a.cls=i%7===0?'artisan':'common';a.y=0;a.rtid=i;agents.push(a)}
 for(let i=0;i<6;i++){const a=mkAgent(0,-30,'W'+i);a.cls='worker';agents.push(a)}
 const mk=(id,kind,i,base)=>({id,kind,base,mx:-3.5-i*2.6,mz:24.5,x:-3.5-i*2.6,z:24.5,mv:0,trip:null,g:{rotation:{y:0},position:{y:-11.8}}});
 const FI={quay:1,boats:[mk('B1','cove',0,135),mk('B2','skiff',1,70),mk('B3','skiff',2,70)],today:{fe:220,trips:3}};
 const T={h:(opts.day||1)*24-24+opts.start0};   // start hour of day 1
 const rtLog={ticks:0,redecide:0,unhide:0};
 const CH=stubCH();HCR.reset();
 const ctx={fi:FI,hc:HCR,seed:()=>seed,agents:()=>agents,now:()=>T.h,secPerHour:20,route:(a,x,z)=>[[x,z]],far:a=>opts.near?false:true,stair:null,
  rt:{tick:(a,dt)=>{rtLog.ticks++},stOf:a=>({hid:!!a.parked}),unhide:(a,R)=>{rtLog.unhide++;a.parked=0},redecide:a=>{rtLog.redecide++}}};
 HCR.install({CH,cap:2,hold:(a,k,n)=>{a.carry.visible=true;a.ldk=k;a.ldn=n},drop:a=>{a.carry.visible=false},route:(a,x,z)=>[[x,z]],far:()=>true,hAt:()=>0});
 FCW.S.crew=[[],[],[]];FCW.install(ctx);for(const k in FCW.stat)FCW.stat[k]=0;
 return {agents,FI,T,CH,rtLog,ctx}}
function planTrips(W,d){const base=(d-1)*24;W.FI.boats.forEach((b,i)=>{const t0=base+5.5+i*.1;b.trip={t0,t1:t0+1,t2:t0+3.5,t3:t0+4.5,tx:0,tz:45}});W.FI.today={fe:220,trips:3}}
function boatPos(W){const h=W.T.h;for(const b of W.FI.boats){const tr=b.trip;b.mv=tr&&h>=tr.t0&&h<tr.t3?1:0;b.x=b.mx;b.z=b.mv?(h<tr.t1?b.mz+(tr.tz-b.mz)*(h-tr.t0):h<tr.t2?tr.tz:tr.tz+(b.mz-tr.tz)*(h-tr.t2)/(tr.t3-tr.t2)):b.mz;b.g.position.y=-11.8}}
function runDay(W,hours,collect){const dt=.1,steps=Math.round(hours*20/dt);const log=[];
 for(let s=0;s<steps;s++){W.T.h+=dt/20;boatPos(W);
  for(const a of W.agents){if(a.fc){FCW.tick(a,dt)}if(!(a.fc&&a.fc.st==='aboard'))mover(a,dt)}
  HCR.step(dt);if(collect&&s%20===0)log.push({h:W.T.h,fig:FCW.figs().length,aboard:W.agents.filter(a=>a.fc&&a.fc.st==='aboard').length,st:W.agents.filter(a=>a.fc).map(a=>a.fc.st)})}
 return log}
{const W=world(20261126,40);planTrips(W,1);const n=FCW.staff();
 const crew=W.agents.filter(a=>a.fc);
 ok(n===7&&crew.length===7,'staff recruits 3+2+2 crew when the town has enough civilians ('+crew.length+')');
 ok(crew.every(a=>a.mode==='fishcrew'&&(a.cls==='common'||a.cls==='artisan')),'crew are civilians with a.mode set (routines.js leaves them alone)');
 ok(FCW.S.crew.map(l=>l.length).join()==='3,2,2'&&new Set(crew.map(a=>a.fc.boat+':'+a.fc.slot)).size===7,'every boat slot has exactly one person');
 ok(FCW.staff()===0,'a second dawn recruits nobody new for full crews');
 // a morning: off-duty people use the routine, then walk down, board
 const log=runDay(W,5.2,true);   // 00:30 to 05:42
 ok(W.rtLog.ticks>0,'off-duty crew follow routines.js (RT.tick called '+W.rtLog.ticks+')');
 const L=log[log.length-1];
 ok(L.aboard===7,'by half past five all 7 are aboard ('+L.aboard+', '+L.st.join()+')');
 ok(L.fig===2,'only the two quay gutters are still drawn once real crew stand in every boat (figs '+L.fig+')');
 W.T.h=5.8;boatPos(W);ok(FCW.figs().length===2,'boats out and fully crewed: no boat stand-ins ('+FCW.figs().length+' = the two gutters)');
}
// the gutters: stand-ins show on the quay until real crew gut, then hide
{const W=world(20261126,40);planTrips(W,1);FCW.staff();const log=runDay(W,16,true);
 const maxAboard=Math.max(...log.map(l=>l.aboard));ok(maxAboard===7,'all 7 aboard at the peak');
 ok(log.some(l=>l.st.includes('gut')),'crew gut the catch on the quay after the boats land');
 ok(log.some(l=>l.st.includes('hoist')),'crew then haul it up on the hoist');
 ok(HCR.stat.delivered===7&&HCR.stat.lost===0,'creels reached the stall ('+JSON.stringify(HCR.stat)+')');
 ok(W.agents.filter(a=>a.fc).every(a=>a.fc.st==='off'),'everyone is back off duty by evening ('+W.agents.filter(a=>a.fc).map(a=>a.fc.st)+')');
 ok(W.rtLog.redecide>=7,'each person is handed back to routines.js (redecide '+W.rtLog.redecide+')');
 ok(FCW.stat.missed===0&&FCW.stat.aboard===7&&FCW.stat.landed===7&&FCW.stat.hauled===7,'stats: '+JSON.stringify(FCW.stat));
 ok(W.CH.cargo===0&&W.agents.every(a=>!a.hcT),'winch empty, nobody left in the queue')}
// a sleeping (parked) person is woken for the sail
{const W=world(20261126,40);planTrips(W,1);FCW.staff();for(const a of W.agents)if(a.fc)a.parked=1;runDay(W,2.4);ok(W.rtLog.unhide>=7,'parked sleepers are unhidden when their boat day starts ('+W.rtLog.unhide+')')}
// the midnight plan (dawn event runs before the day rolls over) is moved to the morning
{const W=world(20261126,40);W.T.h=23.99;W.FI.boats.forEach(b=>{b.trip={t0:24.04,t1:25.04,t2:27.54,t3:28.54,tx:0,tz:45}});const n=FCW.fixPlans();
 ok(n===3&&W.FI.boats.every(b=>b.trip.t0>=29.5&&b.trip.t0<=30.01&&Math.abs(b.trip.t3-b.trip.t0-4.5)<1e-9),'trips planned for midnight are moved to 05:30-06:00, same length ('+W.FI.boats.map(b=>b.trip.t0.toFixed(2))+')');
 ok(FCW.fixPlans()===0,'a plan already in the morning is left alone');
 W.T.h=12;W.FI.boats.forEach(b=>{b.trip={t0:12.05,t1:13,t2:15,t3:16}});ok(FCW.fixPlans()===0,'a mid-day plan is never touched')}
// a thin town: only the share cap is recruited, stand-ins fill the rest
{const W=world(20261126,8);planTrips(W,1);const n=FCW.staff();ok(n>=1&&n<=3,'8 civilians: at most a third are recruited ('+n+')');
 W.T.h=5.7;boatPos(W);const fs=FCW.figs().length;ok(fs>=2,'stand-ins still sail the empty slots ('+fs+' figures)')}
// no trips (bad weather): nobody is recruited and nobody leaves home
{const W=world(20261126,40);const n=FCW.staff();ok(n===0,'no trips today, no recruits');W.T.h=5;runDay(W,1);ok(W.agents.every(a=>!a.fc),'nobody on duty')}
// same world, same crew; other world, other crew
{const names=s=>{const W=world(s,40);planTrips(W,1);FCW.staff();return W.agents.filter(a=>a.fc).map(a=>a.name).join()};
 ok(names(20261126)===names(20261126),'same seed gives the same crew');ok(names(20261126)!==names(5150),'another seed gives other crew')}
// near the player nobody teleports: a slow walker misses the boat and climbs back
{const W=world(20261126,40,{near:true});planTrips(W,1);FCW.staff();for(const a of W.agents)if(a.fc){a.x=150;a.z=-150}   // 250 m away
 runDay(W,6);ok(FCW.stat.missed>=1&&FCW.stat.aboard===0,'far-off crew who are not snapped miss the boat and carry on ('+FCW.stat.missed+')');
 ok(FCW.stat.snaps===0,'no teleports when the player is near');W.T.h=5.8;boatPos(W);ok(FCW.figs().length===2+7,'stand-ins sail the boats instead ('+FCW.figs().length+')')}
// save shape
{const W=world(20261126,40);planTrips(W,1);FCW.staff();const s=FCW.save();ok(s.v===1&&s.crew.length===3&&s.crew[0].length===3&&typeof s.crew[0][0]==='string','save: names per boat');
 FCW.S.crew=[[],[],[]];for(const a of W.agents){delete a.fc;delete a.mode}FCW.load(JSON.parse(JSON.stringify(s)));FCW.resumed();ok(FCW.S.crew.map(l=>l.length).join()==='3,2,2'&&W.agents.filter(a=>a.fc).length===7,'load: the same people are crew again')}
// ---------- 4. carry.js with the real three.js: creel kind ----------
{const T3=require(path.join(__dirname,'../test/three.min.js'));
 const scene=new T3.Scene(),agents=[],PL={x:0,z:0,y:0},g=new T3.Group();
 const limb=()=>{const o=new T3.Object3D();o.lo=new T3.Object3D();return o};
 const mk=(x,z)=>{const gg=new T3.Group();gg.position.set(x,0,z);scene.add(gg);const a={g:gg,x,z,y:0,carry:{visible:false,scale:{setScalar(){}},material:null},la:limb(),ra:limb(),mv:0,ph:0,cls:'common'};agents.push(a);return a};
 const src=fs.readFileSync(path.join(__dirname,'carry.js'),'utf8');
 const CY=new Function('THREE','scene','agents','PL','window',src+';return CY')(T3,scene,agents,PL,{});
 const a=mk(3,3),b=mk(80,80);CY.hold(a,'creel',2,0xffffff);CY.hold(b,'creel',2,0xffffff); // b is beyond CY.RANGE (60 m)
 ok(CY.cap('creel')===2&&a.ldk==='creel'&&a.ldn===2&&a.carry.visible,'CY.hold creel sets the load');
 CY.tick(.016);const M=scene.children.filter(o=>o.name==='carry.creel')[0];
 ok(M&&M.count===2,'creel mesh draws 2 baskets for the near carrier and none for the far one ('+(M&&M.count)+')');
 CY.pose(a);ok(a.la.rotation.x<-2&&a.ra.rotation.x<-2,'both arms go up on a two-creel yoke');
 CY.drop(a);CY.tick(.016);ok(M.count===0&&!a.carry.visible,'CY.drop clears the load');
 const c=mk(2,2);CY.hold(c,'creel',1,0xffffff);CY.tick(.016);ok(M.count===1,'one creel draws one basket');
 const total=Object.keys(CY).length;ok(typeof CY.drop==='function'&&typeof CY.hold==='function','API: hold, drop, cap, tick, pose');
 // porter's empty cart is not pushed while routines has them off the job
 const p=mk(1,1);p.cls='worker';p.job='porter';p.mv=1;CY.tick(.016);const cm=scene.children.find(o=>o.name==='carry.cart');ok(cm.count===1,'a working porter pushes the empty cart');
 const win={__RT:{stOf:()=>({div:1})}};const CY2=new Function('THREE','scene','agents','PL','window',src+';return CY')(T3,scene,agents,PL,win);CY2.tick(.016);
 ok(scene.children.filter(o=>o.name==='carry.cart').pop().count===0,'a porter whom routines has sent to lunch pushes no cart')}
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
