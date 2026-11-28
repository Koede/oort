// Headless tests for modules/castle.js (castle.md section 12). Run: node oort-game/modules/castle.test.js
// A synthetic Crown shelf stands in for the heightmap: flat 40 m plateau with a seeded rim, steep fall outside, one worn road from the south.
const C=require('./castle.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
function mkEnv(seed){const bump=(x,z)=>Math.sin(x*.07+seed)*1.2+Math.cos(z*.05+seed*1.7)*1.1;
 const rim=(x,z)=>{const a=Math.atan2(x,z+168),R=72+14*Math.sin(a*2+seed*.3)+9*Math.cos(a*3-seed)+(z>-168?10:0);return Math.hypot(x,z+168)-R};
 const h=(x,z)=>{const d=rim(x,z);return d<0?40+Math.max(0,bump(x,z))*.2:40-d*1.4-bump(x,z)};
 const road=(x,z)=>{const px=6*Math.sin((z+168)*.03);return Math.abs(x-px)<2.2&&z>-170?3:0};
 return{seed:seed*7919+1,h,pathTier:road,wear:(x,z)=>road(x,z)*40,ramp:[[0,-120]],corridors:[],excl:[{x:0,z:-185,r:20}],centre:[0,-150]}}
const N=30,plans=[];for(let s=1;s<=N;s++)plans.push({e:mkEnv(s),p:C.makePlan(mkEnv(s))});
// 1. same seed same plan, 30 seeds differ, perimeter spread
ok(JSON.stringify(C.makePlan(mkEnv(5)))===JSON.stringify(plans[4].p),'same seed gives a byte-identical plan');
const sig=new Set(plans.map(({p})=>[p.cls,p.palace.st,p.garden.t,p.ord.mode,p.tp,p.towers.length,Math.round(p.per/5)].join('|')));ok(sig.size>=25,`30 seeds give ${sig.size} distinct plans (need 25)`);
const per=plans.map(({p})=>p.per),m=per.reduce((a,b)=>a+b)/N,cv=Math.sqrt(per.reduce((a,b)=>a+(b-m)**2,0)/N)/m;ok(cv>=.15,`perimeter cv ${cv.toFixed(3)} (need .15)`);
ok(plans.every(({p})=>JSON.stringify(p).length<8000),'plan JSON stays under 8 KB (max '+Math.max(...plans.map(({p})=>JSON.stringify(p).length))+' B)');
// 2. wall: closed, positive area, never cuts a tier 2 path without a gate
ok(plans.every(({p})=>p.poly.length>=20&&C.path(p.poly,true).L>200),'wall polygon closed with at least 20 vertices');
let cuts=0;for(const{e,p}of plans){const P=C.path(p.poly,true);for(let s=0;s<P.L;s++){const a=P.at(s);if(e.pathTier(a[0],a[1])>=2&&!p.gates.some(g=>Math.hypot(g.x-a[0],g.z-a[1])<g.hw+1.5))cuts++}}ok(cuts===0,'no tier 2 path is cut by the wall (gate at every crossing)');
ok(plans.every(({p})=>p.gates[0].k==='main'),'main gate is gate 0 on every seed');
// 3. towers 6 to 11, adjacency rules
let tv=0;for(const{p}of plans){const T=p.towers,n=T.length;if(n<6||n>11)tv++;for(let i=0;i<n;i++){const a=T[i],b=T[(i+1)%n],c=T[(i+2)%n];if(a.roof===b.roof||Math.abs(a.h-b.h)<.5||(a.k===b.k&&b.k===c.k))tv++}}ok(tv===0,'towers: 6 to 11, no repeated roof or height, at most 2 same shape in a row');
// 4. stable yard: outside the wall, downwind flank or rear arc of the palace (within 70 degrees at level 0), 30 to 60 m from a gate, off V1 and V2
let sv=0,lv=[0,0,0,0];for(const{p,e}of plans){const s=p.stable;if(!s){sv++;continue}lv[s.lvl]++;if(C.pip(p.poly,s.x,s.z))sv++;if(s.lvl===0&&s.bear>70)sv++;if(!(s.lk>=30&&s.lk<=60))sv++;
 const wl=Math.hypot(e.wind?e.wind[0]:0,e.wind?e.wind[1]:-1);const w=e.wind||[0,-1],bx=s.x-p.palace.x,bz=s.z-p.palace.z;const ang=Math.acos((bx*w[0]+bz*w[1])/(Math.hypot(bx,bz)*(wl||1)))*180/Math.PI;if(ang>s.bear+1.5&&s.lvl===0)sv++}
ok(sv===0,`stable yard rules hold on 30 seeds (relaxation levels used: ${lv.join('/')}; level 0 is the strict rule, 3 needs the bake to carve a pad)`);
// 5. every site builds finite pieces near the ground; counts per stage near the 9A recipes
let bad=0,tot=0;for(const{e,p}of plans.slice(0,6))for(const s of C.sitesOf(p)){const b=C.buildSite(p,s.id,e);tot+=b.ps.length;for(const q of b.ps){if(!['x','y','z','sx','sy','sz','ry','rx','rz','c'].every(k=>Number.isFinite(q[k])))bad++;const g=e.h(q.x,q.z);if(q.y-g<-14||q.y-g>45)bad++}}ok(bad===0,'all pieces finite and within -14 to +45 m of the ground ('+tot+' pieces on 6 seeds)');
const tt=plans.map(({p})=>p.est.total);ok(Math.min(...tt)>45000&&Math.max(...tt)<100000,`castle total ${Math.min(...tt)} to ${Math.max(...tt)} pieces (recipe 75k to 85k plus ward walls)`);
const st=plans[0].p.est;console.log('     seed 1 pieces by stage',JSON.stringify(st));
ok(plans.every(({p})=>p.miss.length<=1),'at most one part per castle fails to find room ('+plans.filter(({p})=>p.miss.length).map(({p})=>p.miss).join(';')+')');
// 6. gates: every stage opens only when its state holds; the pause is relative; nothing depends on the day number
function sim(day0,S0){const CS={};let day=day0,opened=[],fin=[],started={},viol=0;
 for(let t=0;t<700;t++,day++){const pop=Math.min(800,250+t*.8),b=Math.min(50,10+t*.1);
  const S=Object.assign({seed:99,pop,builders:b,wardens:Math.floor(pop/40),stone:300,steward:pop>=350,chest:20000,reserve:2000,surplus:pop*1.9,payroll:300,crownIncome:pop*2.1,hearthOk:true,gardenersHoused:true,artificer:true,lodgeStands:t>20,finished:fin.slice(),recent:{}},S0||{});
  const a=C.tick(CS,S,day,()=>plans[1].e);for(const s of a.opened){opened.push([t,s]);}
  for(const id of a.start)started[id]=t;
  if(CS.plan)for(const id in CS.sites)if(CS.sites[id]===1&&!fin.includes(id)&&t-started[id]>=CS.plan.cnt[id]/(Math.max(2,b*.125)*55))fin.push(id);if(CS.done)break}
 return{opened,CS}}
const A=sim(5),B=sim(5000);ok(JSON.stringify(A.opened)===JSON.stringify(B.opened),'stage timeline is the same shifted by 5000 days (no day-number triggers)');
ok(A.CS.done!=null,'a full Works runs to the last site on synthetic growth (opened '+A.opened.map(x=>x[1]+'@'+x[0]).join(' ')+')');
const early=sim(1,{builders:30}).opened;ok(!early.length,'with 30 builders stage C1 never opens (needs 40)');
ok(!sim(1,{wardens:3}).opened.some(x=>x[1]==='C2'),'with 3 wardens stage C2 never opens (needs 8)');
ok(!sim(1,{stone:50}).opened.some(x=>x[1]==='C2'),'with dressed stone 50 stage C2 never opens (needs 120)');
const poor=sim(1,{chest:1000,reserve:2000});ok(!Object.keys(poor.CS.sites||{}).length,'the Chest below its Reserve starts no site (never below the Reserve because of the Works)');
// 7. roster: payroll at most 55 percent of Crown income, posts follow finished buildings
{const{p}=plans[3],CS2={sites:{}};for(const s of C.sitesOf(p))CS2.sites[s.id]=2;const r=C.roster(p,{crownIncome:1200,payroll:300,filled:{}},CS2);ok(r.add<=.55*1200-300+1e-6&&r.posts.length>0,`roster adds ${r.add} dr, cap room ${(r.cap-300)} (55 percent of income)`)}
// 8. save and load
{const CSx=A.CS,j=C.saveState===undefined?null:null;C.reset();Object.assign(C.state,JSON.parse(JSON.stringify(A.CS)));const s=C.saveState();C.loadState(s);ok(JSON.stringify(C.saveState())===JSON.stringify(s),'saveState and loadState round trip ('+(JSON.stringify(s).length/1024).toFixed(1)+' KB)')}
// 9. ghost: kit pieces only
{const{p,e}=plans[0],s=C.sitesOf(p).find(x=>x.k==='tower');const g=C.ghostOf(p,s,e);ok(g.length===1&&/^tower_/.test(g[0].glb),'tower ghost is a castle.json kit piece ('+g[0].glb+')')}

// 10. SUMMIT PLATEAU (C5, 2026-11-27): the live heightmap with src/shelf.js applied, the Seers' Tower INSIDE the wall
{const R=require('/mnt/project-files/oort-game/modules/castle.real.js'),sp=[];for(let s=1;s<=20;s++){const e=R(s);sp.push({e,p:C.makePlan(e)})}
 const inside=sp.every(({p})=>C.pip(p.poly,p.seers.x,p.seers.z));ok(inside,'summit: the Seers Tower stands inside the wall on 20 seeds');
 let nearest=1e9;for(const{p}of sp){const P=C.path(p.poly,true);for(let q=0;q<P.L;q++){const a=P.at(q);nearest=Math.min(nearest,Math.hypot(a[0]-p.seers.x,a[1]-p.seers.z))}}ok(nearest>=p0r(sp)+5,'summit: the wall never comes closer than the Tower close plus 5 m (nearest '+nearest.toFixed(1)+' m)');
 ok(sp.every(({p})=>p.gates.some(g=>g.k==='seers')),"summit: a Seers' Gate on every seed (the Seers keep their own door)");
 ok(sp.every(({p})=>p.inner.every(ip=>!C.pip(ip,p.seers.x,p.seers.z)&&Math.min(...ip.map(q=>Math.hypot(q[0]-p.seers.x,q[1]-p.seers.z)))>p.seers.r)),'summit: no inner ward wall swallows or cuts the Tower close');
 let bad2=0;for(const{p}of sp)for(const b of(p.bl||[]))if(b.x!=null&&Math.hypot(b.x-p.seers.x,b.z-p.seers.z)<p.seers.r)bad2++;ok(bad2===0,'summit: no building stands in the Tower close');
 ok(sp.every(({p})=>p.miss.length<=1),'summit: at most one part misses room ('+sp.filter(({p})=>p.miss.length).map(({p})=>p.miss).join(';')+')');
 ok(sp.every(({p})=>p.stable&&!C.pip(p.poly,p.stable.x,p.stable.z)),'summit: stable yard found and outside the wall on every seed');
 const per2=sp.map(({p})=>p.per),pm=Math.min(...per2),pM=Math.max(...per2);ok(pm>=240&&pM<=340,`summit: perimeter ${pm} to ${pM} m (the plateau caps it; the 410 to 460 m martial range cannot fit)`);
 const sig2=new Set(sp.map(({p})=>[p.cls,p.palace.st,p.garden.t,p.ord.mode,p.tp,p.towers.length].join('|')));ok(sig2.size>=14,`summit: ${sig2.size} distinct plans in 20 seeds`);
 let bad3=0,tot3=0;for(const{e,p}of sp.slice(0,5))for(const s of C.sitesOf(p)){const b=C.buildSite(p,s.id,e);tot3+=b.ps.length;for(const q of b.ps){if(!['x','y','z','sx','sy','sz'].every(k=>Number.isFinite(q[k])))bad3++;const g=e.h(q.x,q.z);if(q.y-g<-14||q.y-g>45)bad3++}}ok(bad3===0,'summit: all pieces finite and near the ground ('+tot3+' pieces on 5 seeds)');
 const tt2=sp.map(({p})=>p.est.total);console.log('     summit total pieces',Math.min(...tt2),'to',Math.max(...tt2));}
function p0r(sp){return sp[0].p.seers.r}
console.log(fails?`${fails} FAILED`:'all passed');process.exit(fails?1:0);
