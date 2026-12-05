// Headless tests for modules/routines3.js. Run: node oort-game/modules/routines3.test.js
const RT=require('./routines.js'),R3f=require('./routines3.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const fs=require('fs');
function world(o){o=o||{};RT.reset();RT.cfg.workers='strict';RT.cfg.places={};RT.cfg.slotHook=null;const R3=R3f(RT);R3.reset();
 let T=o.t0||1.0;const homes=[];for(let i=0;i<40;i++)homes.push({x:-60+(i%10)*6,z:-30+Math.floor(i/10)*9});
 const env={month:o.month==null?4:o.month,snow:!!o.snow,rain:!!o.rain,fest:!!o.fest};
 const ctx={T:()=>T,seed:()=>o.seed||42,route:(a,x,z)=>Math.hypot(a.x-x,a.z-z)<.3?[]:[[x,z]],homes:()=>homes,work:()=>(((T%1)+1)%1)>.22&&(((T%1)+1)%1)<.9,
  rain:()=>env.rain,festival:()=>env.fest,env:()=>({month:env.month,snow:env.snow}),
  where:{K:[0,-66],Z:[0,-40],T:[-15,-9],G:[120,-5],S:[40,-50],Y:[-46,-30],M:[112,-82],B:[30,-42],F:[100,-60],V:[73,-4],W:[70,-12],C:[0,-190],P:[10,-5],N:[5,-60]},agents:()=>ags};
 const ags=[];RT.install(ctx);if(!o.off)R3.install(ctx);else R3.cfg.on=false;
 const mkA=(cls,x)=>Object.assign({x:0,z:0,y:0,path:[],sp:2.4,cls,coin:60,g:{visible:true,position:{set(){}}},sit:0,carry:{visible:false}},x||{});
 const kinds=['common','merchant','artisan','scholar','common','warden','common','merchant'];for(let i=0;i<64;i++)ags.push(mkA(kinds[i%kinds.length]));
 for(let i=0;i<12;i++)ags.push(mkA('worker',{job:'farmer'}),mkA('worker',{st:'back'}),mkA('worker',{job:'baker'}),mkA('worker',{job:'quarrier'}));
 const log=[];
 const step=dt=>{T+=dt/480;for(const a of ags){if(RT.covers(a))RT.tick(a,dt);else if(a.cls==='worker')RT.divert(a,dt);if(a.path.length){const q=a.path.shift();a.x=q[0];a.z=q[1]}}};
 // run whole days; sample every game hour what each person's slot says
 const run=(days,fn)=>{const per=24*30;let lastH=-1;for(let s=0;s<days*per;s++){step(480/per);const h=Math.floor(T*24-.6);if(h!==lastH){lastH=h;fn&&fn(h,Math.floor(h/24)+1)}}};
 return{ags,R3,env,ctx,T:()=>T,setT:v=>{T=v},run,step,homes}}
const slotsOf=(w,fn)=>{const hh=Math.floor(w.T()*24-.6)%24;for(const a of w.ags){const R=RT.stOf(a);if(R.slot&&((R.hour%24)+24)%24===hh)fn(a,R,R.slot,R.hour)}};
// 1. calendar derived from the seed
{const R3=R3f(RT);const dows=new Set();for(let s=1;s<=40;s++)dows.add(R3.mktDow(s));ok(dows.size>=5,'market weekday varies by world seed ('+dows.size+' of 7 seen)');
 const sd=42,days=[];for(let d=1;d<=14;d++)days.push(R3.mktDay(sd,d));ok(days.filter(x=>x===2).length===2&&days.filter(x=>x===1).length===2,'two full and two half market days in two weeks');
 const m=R3.mktDow(sd),pd=[];for(let d=1;d<=7;d++)if(R3.isPayday(sd,d))pd.push(d);ok(pd.length===1&&pd[0]-1!==m,'exactly one payday a week, not on a market day')}
// 2. determinism
{const f=()=>{const w=world();const out=[];w.run(6,(h,d)=>{slotsOf(w,(a,R,s)=>{out.push(s.loc+s.act)})});return out.join('|')+JSON.stringify(w.R3.S.stat)};ok(f()===f(),'six days run twice give the same slots and the same stats')}
// 3. market day pulls people to the market, and merchants man the stalls
{const sd=42,w=world();const R3=w.R3;let mk=[0,0,0],pop=[0,0,0],stall=0,prod=0,bread=0;
 w.run(14,(h,d)=>{if(h%24<9||h%24>16)return;const m=R3.mktDay(sd,d);slotsOf(w,(a,R,s)=>{if(RT.classOf(a)==='kid')return;pop[m]++;if(s.loc==='K')mk[m]++;if(s.why==='market day'&&s.loc==='K'&&s.act==='work')stall++;if(s.why==='market day'&&a.job==='farmer')prod++;if(s.why==='market day'&&a.job==='baker')bread++})});
 const sh=m=>mk[m]/Math.max(1,pop[m]);ok(sh(2)>sh(0)*1.5,'more people at the market on a full day ('+(sh(2)*100).toFixed(0)+'%) than on an ordinary day ('+(sh(0)*100).toFixed(0)+'%)');
 ok(sh(1)>sh(0),'a half market sits between ('+(sh(1)*100).toFixed(0)+'%)');ok(stall>0,'merchants man stalls on a full market day ('+stall+' hour-slots)');
 ok(prod>0,'farmers take produce to market ('+prod+')');ok(bread>0,'bakers sell bread at the market ('+bread+')')}
// 4. payday at the tavern
{const w=world();const sd=42,R3=w.R3;let pay=0,pdN=0,otherN=0,pd17=0,od17=0;
 w.run(14,(h,d)=>{if(h%24!==17)return;slotsOf(w,(a,R,s)=>{if(!['bld','qs','fm'].includes(R.P.cls))return;const isP=R3.isPayday(sd,d);if(isP){pd17++;if(s.why==='payday')pdN++}else{od17++;if(s.why==='payday')otherN++}})});
 ok(pd17>0&&pdN>0,'workers stop at the tavern on payday ('+pdN+' of '+pd17+')');ok(otherN===0,'never off payday')}
// 5. evenings are varied (not everyone in the same place), by place and by person
{const w=world({month:6});const where={};let n=0,per=new Map();
 w.run(14,(h,d)=>{if(h%24!==20)return;slotsOf(w,(a,R,s)=>{if(RT.classOf(a)==='kid'||R.P.cls==='bk'||s.act==='sleep')return;where[s.loc]=(where[s.loc]||0)+1;n++;const set=per.get(a)||new Set();set.add(s.loc);per.set(a,set)})});
 const kinds=Object.keys(where);ok(kinds.length>=5,'summer evenings use at least 5 places ('+kinds.join(',')+')');ok(Math.max(...Object.values(where))/n<.6,'no one place takes 60% of evenings (max '+(Math.max(...Object.values(where))/n*100).toFixed(0)+'%)');
 const multi=[...per.values()].filter(s=>s.size>=3).length;ok(multi>per.size*.5,'most people spend their evenings in 3 or more places over two weeks ('+multi+' of '+per.size+')')}
// 6. season: winter evenings stay in, summer evenings go out to views and steps; summer runs an hour late
{const cnt=m=>{const w=world({month:m});const c={home:0,out:0,late:0,n:0};w.run(14,(h,d)=>{const hh=h%24;if(hh!==20&&hh!==21)return;slotsOf(w,(a,R,s)=>{if(RT.classOf(a)==='kid'||R.P.cls==='bk')return;if(hh===20){c.n++;if(s.loc==='H')c.home++;if(s.loc==='V'||s.loc==='W'||s.loc==='U')c.out++}else if(s.loc!=='H'&&s.act!=='sleep'&&s.why&&/evening/.test(s.why))c.late++})});return c};
 const wi=cnt(0),su=cnt(6);ok(wi.home/wi.n>su.home/su.n+.05,'winter evenings are spent at home more ('+(wi.home/wi.n*100).toFixed(0)+'% vs '+(su.home/su.n*100).toFixed(0)+'% in summer)');
 ok(su.out/su.n>wi.out/wi.n,'summer evenings go to steps and views more ('+(su.out/su.n*100).toFixed(0)+'% vs '+(wi.out/wi.n*100).toFixed(0)+'%)');ok(su.late>0&&wi.late===0,'summer evening runs late (21:00 outings: '+su.late+', winter '+wi.late+')')}
// 7. rain: nobody goes up to the cave mouth or tower for an evening, and the plaza empties
{const cnt=rain=>{const w=world({month:5,rain});let z=0,v=0,n=0;w.run(10,(h,d)=>{if(h%24!==20)return;slotsOf(w,(a,R,s)=>{if(RT.classOf(a)==='kid'||R.P.cls==='bk'||s.act==='sleep')return;n++;if(s.loc==='Z')z++;if(s.loc==='V'||s.loc==='W')v++})});return{z:z/n,v:v/n}};
 const dry=cnt(false),wet=cnt(true);ok(wet.z<dry.z*.5,'rain empties the plaza in the evening ('+(wet.z*100).toFixed(0)+'% vs '+(dry.z*100).toFixed(0)+'% dry)');ok(wet.v<dry.v||dry.v===0,'rain keeps people from the views ('+(wet.v*100).toFixed(1)+'% vs '+(dry.v*100).toFixed(1)+'%)')}
// 8. protected hours stay protected: sleep 0-4, prayer at 18 are never moved away from home or the temple
{const w=world({month:1});let bad=0,n=0;w.run(10,(h,d)=>{const hh=h%24;slotsOf(w,(a,R,s)=>{if(RT.classOf(a)==='kid')return;if(hh===18&&s.act!=='pray'&&R.P.cls!=='wd'&&R.P.cls!=='bk'&&s.why!=='hunger'&&s.why!=='rain'&&s.why!=='torrent'&&s.why!=='rest day'&&s.why!=='festival'&&s.why!=='schedule'){bad++;if(bad<4)console.log('  offender',hh,R.P.cls,JSON.stringify(s))}n++;if(hh>=1&&hh<=3&&s.act!=='sleep'&&R.P.cls!=='wd'&&R.P.cls!=='bk'&&s.why!=='schedule'){bad++;if(bad<4)console.log('  offender',hh,R.P.cls,JSON.stringify(s))}})});
 ok(bad===0,'prayer at 18:00 and sleep at 01:00 to 03:00 are never overridden ('+n+' slots checked)')}
// 9. winter lie-in: some wake rows become sleep in winter, none for bakers or in summer
{const cnt=m=>{const w=world({month:m});let n=0,bk=0;w.run(14,(h,d)=>{slotsOf(w,(a,R,s)=>{if(s.why==='winter'){n++;if(R.P.cls==='bk')bk++}})});return[n,bk]};const wi=cnt(0),su=cnt(6);
 ok(wi[0]>0&&wi[1]===0&&su[0]===0,'winter lie-ins happen ('+wi[0]+'), never for bakers, never in summer')}
// 10. neighbours: house clusters share one step of the night; it changes by day
{const w=world({month:6});w.run(1);const R3=w.R3;const a1=w.ags[0],a2=w.ags[8];RT.stOf(a1);RT.stOf(a2);RT.state.W.day=3;RT.state.W.T=3.5;
 RT.stOf(a1).hour=19;const p1=RT.cfg.places.U(a1,RT.stOf(a1)),p1b=RT.cfg.places.U(a1,RT.stOf(a1));ok(p1&&Number.isFinite(p1.x),'a step place is produced');ok(p1.x===p1b.x&&p1.z===p1b.z,'the step is stable within a day');
 // everyone in one cell chooses the same host house: points are within the ring radius (3.2 m) of one house
 const cell=new Map();for(const a of w.ags.slice(0,40)){const R=RT.stOf(a);R.hour=19;const hp=RT.cfg.places.H&&RT.cfg.places.H(a,R)||R.home;if(!hp)continue;const k=Math.floor(hp.x/R3.cfg.cell)+','+Math.floor(hp.z/R3.cfg.cell);const p=RT.cfg.places.U(a,R);if(!p)continue;(cell.get(k)||cell.set(k,[]).get(k)).push(p)}
 let tight=true;for(const L of cell.values()){const cx=L.reduce((s,p)=>s+p.x,0)/L.length,cz=L.reduce((s,p)=>s+p.z,0)/L.length;for(const p of L)if(Math.hypot(p.x-cx,p.z-cz)>6.5)tight=false}
 ok(tight&&cell.size>0,'people in one cluster gather round one house ('+cell.size+' clusters)')}
// 11. rest days: a mix of outings, all one place per hour block, none on festival days
{const w=world({month:4});const c={};w.run(21,(h,d)=>{if(h%24!==14)return;slotsOf(w,(a,R,s)=>{if(s.why==='rest day'||s.why==='neighbours'&&s.tpl==='D'||s.why==='market day'&&s.tpl==='D')c[s.loc+':'+s.act]=(c[s.loc+':'+s.act]||0)+1})});
 ok(Object.keys(c).length>=3,'rest-day afternoons include different outings ('+Object.keys(c).join(', ')+')');
 const wf=world({month:4,fest:true});let any=0;wf.run(5,(h,d)=>{slotsOf(wf,(a,R,s)=>{if(s.why==='market day'||s.why==='payday'||s.why==='errand')any++})});ok(any===0,'nothing changes on festival days')}
// 12. errands: a small share of working hours, never wardens, always finish (next hour is normal)
{const w=world({month:4});let err=0,n=0,wdE=0;w.run(14,(h,d)=>{const hh=h%24;slotsOf(w,(a,R,s)=>{if(hh>=9&&hh<=16){n++;if(s.why==='errand'){err++;if(R.P.cls==='wd'&&hh!==13&&hh!==14)wdE++}}})});
 ok(err>0&&err/n<.1,'errands happen but stay rare ('+(err/n*100).toFixed(1)+'% of daytime hours)');ok(wdE===0,'wardens keep their posts')}
// 13. lunch varies: tavern, market stalls, home, workplace
{const w=world({month:4});const c={};w.run(14,(h,d)=>{if(h%24!==12)return;slotsOf(w,(a,R,s)=>{if(s.act==='meal')c[s.loc]=(c[s.loc]||0)+1})});ok(Object.keys(c).length>=3,'lunch is eaten in different places ('+JSON.stringify(c)+')')}
// 14. full run stays sane: positions finite, people reach their places, stats recorded
{const w=world({month:7});w.run(7,()=>{});ok(w.ags.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.z)),'no NaN positions after a week');const st=w.R3.S.stat;ok(Object.keys(st).length>=6,'many kinds of change recorded ('+Object.keys(st).length+')')}
// 15. off switch restores routines exactly
{const out=()=>{const w=world({off:1});const o=[];w.run(3,(h)=>{slotsOf(w,(x,R,s)=>o.push(s.loc+s.act))});return o.join('|')};const A=out(),B=out();ok(A===B&&A.length>100,'with cfg.on=false it is a pure no-op (deterministic baseline)')}
// 15b. the market point is a ring round the basin
{const w=world();const ctx2=Object.assign({},w.ctx,{ring:{x:0,z:-66,r0:6.4,r1:10.5}});w.R3.install(ctx2);let okr=true;for(const a of w.ags){RT.stOf(a);const p=RT.cfg.places.K(a,RT.stOf(a));const d=Math.hypot(p.x,p.z+66);if(d<6.3||d>10.6)okr=false}ok(okr,'market and tavern-fallback points stand 6.4 to 10.5 m from the basin centre, never inside it')}
// 16. tavern override and no Math.random
{const w=world();const ctx2=Object.assign({},w.ctx,{tavern:a=>({x:11,z:22})});w.R3.install(ctx2);const p=RT.cfg.places.N(w.ags[0],RT.stOf(w.ags[0]));ok(p&&p.x===11&&p.z===22,'a real tavern replaces the market fallback when the game has one');
 ok(!/Math\.random/.test(fs.readFileSync(__dirname+'/routines3.js','utf8').replace(/\/\/.*$/gm,'')),'no Math.random in the module')}
console.log(fails?'\n'+fails+' FAILED':'\nall passed');process.exit(fails?1:0);
