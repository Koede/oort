// Headless tests for modules/routines.js. Run: node oort-game/modules/routines.test.js
const RT=require('./routines.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const CLS=Object.keys(RT.SCHED);
// 1. every class has A..D (kid has all via alias), every template covers 24 hours, prayer 18:00 for non-torrent, sleep >= 6 hours
ok(CLS.every(c=>['A','B','C','D'].every(t=>RT.SCHED[c][t]&&RT.SCHED[c][t].length===24&&RT.SCHED[c][t].every(r=>r&&r.act&&r.loc))),'all classes x 4 templates cover 24 hours');
let bad=[];for(const c of CLS)for(const t of 'ABCD'){const T=RT.SCHED[c][t],sl=T.filter(r=>r.act==='sleep').length;if(c!=='wd'&&sl<6)bad.push(c+t+' sleep '+sl)}
ok(bad.length===0,'sleep at least 6 hours in every template'+(bad.length?' '+bad:''));
ok(CLS.filter(c=>c!=='kid').every(c=>['A','C','D'].every(t=>{const r=RT.SCHED[c][t][18];return r.act==='pray'||c==='bk'&&t==='A'||c==='bld'&&t==='C'||c==='bld'&&t==='B'})),'prayer at 18:00 (exceptions are the table cells that say otherwise)');
// 2. determinism: same seed gives identical day, different seeds differ
const mk=(seed,id,cls)=>RT.person(seed,id,cls),W0={day:12,hour:0,hungry:0,rain:0,torrent:0,festival:0};
const trace=(P,W)=>{const o=[];for(let h=0;h<24;h++){const r=RT.resolve(P,Object.assign({},W,{hour:h}));o.push(r.act+r.loc)}return o.join(',')};
ok(trace(mk(5,10,'bld'),W0)===trace(mk(5,10,'bld'),W0),'same seed, same person, same day');
const tr=new Set();for(let i=0;i<200;i++)tr.add(trace(mk(7,i,'mc'),W0));ok(tr.size>=12,'200 merchants produce '+tr.size+' distinct day traces (traits and templates vary)');
// 3. a population over 10 days: at 03:00 nearly everyone (not bakers) is asleep at home; at 12:00 most are eating; at 18:00 most are praying
const pop=[];const kinds=['bld','bld','bld','qs','qs','fm','fm','bk','sc','wd','mc','mc','mc','mc','ct','kid'];for(let i=0;i<400;i++)pop.push(mk(99,i,kinds[i%kinds.length]));
const cnt=(h,f)=>{let n=0,t=0;for(const P of pop)for(let d=1;d<=10;d++){const r=RT.resolve(P,{day:d,hour:h,hungry:0,rain:0,torrent:0,festival:0});t++;if(f(r,P))n++}return n/t};
ok(cnt(3,(r,P)=>r.act==='sleep'&&r.loc==='H'||P.cls==='wd'&&r.act==='work'||P.cls==='bk')>.97,'at 03:00 everyone sleeps at home (bakers and night wardens excepted): '+cnt(3,(r,P)=>r.act==='sleep').toFixed(2));
ok(cnt(12,r=>r.act==='meal')>.75,'at 12:00 most people eat: '+cnt(12,r=>r.act==='meal').toFixed(2));
ok(cnt(18,r=>r.act==='pray')>.8,'at 18:00 most people pray: '+cnt(18,r=>r.act==='pray').toFixed(2));
ok(cnt(10,r=>r.act==='work')>.55,'at 10:00 most people work: '+cnt(10,r=>r.act==='work').toFixed(2));
ok(cnt(20,r=>r.act==='social'||r.act==='festival'||r.act==='rest')>.8,'evenings are social or rest: '+cnt(20,r=>true).toFixed(2));
// utility nudge only touches free slots: a work row is never replaced when nothing interrupts
let touched=0,tot=0;for(const P of pop)for(let d=1;d<=10;d++)for(let h=0;h<24;h++){const r0=RT.resolve(P,{day:d,hour:h,hungry:0,rain:0,torrent:0,festival:0}),base=RT.rowAt(P,r0.tpl||P.tpl,h),r=RT.resolve(P,{day:d,hour:h,hungry:0,rain:0,torrent:0,festival:0});if(r.why==='utility'){tot++;if(base.act==='work'||base.act==='pray'||base.act==='sleep'||base.act==='meal')touched++}}
ok(touched===0&&tot>0,'utility nudges only free slots ('+tot+' nudges, 0 on work, prayer, sleep or meals)');
// 4. interrupts: Torrent > Hunger > Rain > Festival
const b=mk(3,1,'bld');b.traits=[19,12];b.tpl='A';b.seed=3;
const W=h=>({day:3,hour:h,hungry:0,rain:0,torrent:0,festival:0});
const R0=h=>RT.resolve(b,W(h));
const dayRest=[...Array(60)].map((_,d)=>d).find(d=>RT.resolve(b,Object.assign(W(10),{day:d})).why!=='rest day');
const w10=Object.assign(W(10),{day:dayRest});
ok(RT.resolve(b,w10).act==='work'&&RT.resolve(b,w10).loc==='S','builder lays brick at 10:00 on a normal day');
ok(RT.resolve(b,Object.assign({},w10,{rain:1})).loc==='N'&&RT.resolve(b,Object.assign({},w10,{rain:1})).why==='rain','rain sends the builder to the tavern');
const tor=RT.resolve(b,Object.assign({},w10,{torrent:1,rain:1,hungry:1}));ok(tor.why==='torrent'&&tor.loc==='Y','Torrent outranks rain and hunger: builder under cover at the yard');
ok(RT.resolve(b,Object.assign({},w10,{torrent:1,hour:18})).act==='pray','Torrent: everyone to the temple at 18:00');
const so=mk(3,2,'mc');so.traits=[12,13];const social=[...Array(30)].map((_,d)=>RT.resolve(so,{day:d,hour:20,hungry:1,rain:0,torrent:0,festival:0})).filter(r=>r.act==='meal');ok(social.length>5&&social.every(r=>r.loc==='B'&&r.why==='hunger'),'hunger replaces the social slot with the bakery');
const fe=RT.resolve(so,{day:5,hour:20,hungry:0,rain:0,torrent:0,festival:1});ok(fe.loc==='Z'&&(fe.act==='festival'),'festival: template D, plaza at 20:00');
const cyn=mk(3,3,'bld');cyn.traits=[11,12];ok(RT.resolve(cyn,Object.assign({},w10,{torrent:1})).loc==='S','Cynical ignores the Torrent warning and keeps working');
// 5. traits: early riser shifts an hour, never both early riser and night owl, weekly rest day about 1 in 7
let both=0,n2=0,n3=0;for(let i=0;i<2000;i++){const t=RT.traitsOf(11,i);if(t.includes(4)&&t.includes(5))both++;(t.length===2?n2++:n3++)}ok(both===0&&n2>0&&n3>0,'2 or 3 traits, never Early riser with Night owl ('+n2+' of 2, '+n3+' of 3)');
const er=mk(1,1,'bld');er.traits=[4,12];er.tpl='A';ok(RT.rowAt(er,'A',5).act==='wake','Early riser reads the day an hour on');
let rest=0,all=0;for(const P of pop.filter(P=>P.cls!=='bk'&&P.cls!=='kid').slice(0,100))for(let d=1;d<=700;d++){all++;if(RT.resolve(P,{day:d,hour:10,hungry:0,rain:0,torrent:0,festival:0}).why==='rest day')rest++}
ok(Math.abs(rest/all-1/7)<.02&&rest>0,'each person rests about one day in seven ('+(rest/all).toFixed(3)+')');
// 6. no day-number triggers: shifting every day by 7000 gives the same activity profile (weekly hash differs per person, the aggregate does not)
const prof=off=>{let c=0;for(const P of pop.slice(0,100))for(let d=1;d<=14;d++)if(RT.resolve(P,{day:d+off,hour:10,hungry:0,rain:0,torrent:0,festival:0}).act==='work')c++;return c/1400};ok(Math.abs(prof(0)-prof(7000))<.03,'work share is flat over 7000 days ('+prof(0).toFixed(3)+' vs '+prof(7000).toFixed(3)+')');
// 7. task machine against a stub world: 120 people over 3 days, with a fake route that teleports in 3 steps
function sim(mode){RT.reset();RT.cfg.workers=mode;let T=1.0,seed=77;const pos=[[0,-66],[0,-40],[0,-9]];const homes=[];for(let i=0;i<20;i++)homes.push({x:-30+i*3,z:-20});
 const ctx={T:()=>T,seed:()=>seed,route:(a,x,z)=>[[x,z]],homes:()=>homes,work:()=>(((T%1)+1)%1)>.22&&(((T%1)+1)%1)<.9,where:{K:[0,-66],Z:[0,-40],T:[-15,-9],G:[120,-5],S:[40,-50],Y:[-46,-30],M:[112,-82],B:[30,-42],F:[100,-60],V:[73,-4],W:[70,-12],C:[0,-190],P:[10,-5]}};
 RT.install(ctx);const ags=[];const kinds=['worker','worker','warden','scholar','common','common','merchant','ruler'];
 for(let i=0;i<120;i++){const a={x:0,z:0,y:0,path:[],sp:2.4,cls:kinds[i%kinds.length],g:{visible:true,position:{set(){}}},sit:0};if(a.cls==='worker'){a.job=['quarrier','farmer','baker',null][i%4]}ags.push(a)}
 const log=[];let maxSleepNoon=0;
 for(let step=0;step<3*24*30;step++){T+=1/(24*30);for(const a of ags){const cov=RT.covers(a);if(cov)RT.tick(a,.1);else if(a.cls==='worker')RT.divert(a,.1);
   if(a.path.length){const q=a.path.shift();a.x=q[0];a.z=q[1]}}
  const h=((T%1)*24);if(step%30===0)log.push([Math.round(h)%24,ags.filter(a=>RT.isHidden(a)).length])}
 return{ags,log}}
for(const mode of['strict','light']){const{ags,log}=sim(mode);const hid=h=>Math.max(...log.filter(l=>l[0]===h).map(l=>l[1]));
 ok(hid(3)>=ags.length*.55,mode+': at 03:00 sleepers are hidden indoors ('+hid(3)+' of '+ags.length+')');
 ok(hid(13)<=ags.length*.35,mode+': at 13:00 few are indoors asleep ('+hid(13)+')');
 ok(ags.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.z)),mode+': no NaN positions');
 const mid=ags.filter(a=>RT.stOf(a).slot);ok(mid.length>=ags.length*.9,mode+': nearly all of the '+ags.length+' got a slot ('+mid.length+')')}
// 8. say() reads sensibly
const sA={x:0,z:0,y:0,path:[],cls:'common',g:{visible:true,position:{set(){}}}};RT.tick(sA,.1);ok(typeof RT.say(sA)==='string'&&RT.say(sA).length>0,'say() describes the current slot: "'+RT.say(sA)+'"');
console.log(fails?'\n'+fails+' FAILED':'\nall passed');process.exit(fails?1:0);
