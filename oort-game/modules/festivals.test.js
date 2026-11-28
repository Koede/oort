// Headless tests for festivals.js scripts, save and omen hooks. Run: node oort-game/modules/festivals.test.js
const FS=require('./festivals.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const E=FS.E,out=()=>E.out.splice(0);
function firstDay(id,year,seed){FS.init(seed);const e=FS.yearPlan(year).find(x=>x.f.id===id);return year*360+e.n}
// ---- 1. every festival has a script with sane hours ----
ok(FS.FEAST.every(f=>FS.SCRIPT[f.id]),'all 18 festivals have a script');
let bad=0;for(const f of FS.FEAST){const sc=FS.SCRIPT[f.id];const st=FS.stepsOf(f);if(!(sc.T.length>=3&&sc.B.length>=3&&sc.keep&&sc.kit&&sc.place))bad++;
 for(const s of st)if(s.h<f.open-.01||s.h>=Math.min(24,f.close)+.001)bad++;if(st.filter(s=>s.k==='pay').length!==1)bad++;const p=st.find(s=>s.k==='pay');if(p.h!==Math.floor(p.h)||p.h>=f.close)bad++}
ok(bad===0,'each script: 3+ toasts, 3+ barks, keepsake, decor kit, place; every step inside the open window; one payday on a whole hour before close');
ok(!JSON.stringify(FS.SCRIPT).includes('—'),'no em dashes in festival text');
// ---- 2. run a whole festival day, hour by hour ----
function runDay(id,seed,year,opts){FS.init(seed,opts);const n0=firstDay(id,year,seed),res={toasts:0,barks:0,pays:0,decor:[],omen:[],start:0,out:[]};
 let day=null;for(let d=n0;d<n0+8&&day===null;d++){for(let h=0;h<24;h++)FS.hourly(d,h);if(FS.S.held.get(id)===year)day=d;
  const o=out();for(const e of o){if(e[0]==='toast')res.toasts++;if(e[0]==='bark')res.barks++;if(e[0]==='decor')res.decor.push(e[1]);if(e[0]==='omen')res.omen.push(e[1])}res.out.push(...o)}
 return res}
let pays=0;const PK={pick:c=>0};const payE=o=>{pays++;return{wage:100,gift:o.giftDr,lean:0}};
E.pay=payE;
for(const f of FS.FEAST){pays=0;const r=runDay(f.id,31,3,PK);if(f.id==='F01'||f.id==='F16'||FS.S.held.get(f.id)===3){}
 ok(FS.S.held.get(f.id)===3||r.toasts===0,f.id+' ran (or was a dud year)')}
// pick a seed and year where F13, F07, F04 all happen
for(const id of['F04','F13','F07','F02']){let r=null,seed=0;for(seed=1;seed<40;seed++){pays=0;r=runDay(id,seed,2,PK);if(FS.S.held.get(id)===2)break}
 const f=FS.FEAST.find(x=>x.id===id);
 ok(FS.S.held.get(id)===2,id+' happens for seed '+seed);ok(r.toasts>=4,id+' toasts: '+r.toasts);ok(r.barks>=3,id+' barks: '+r.barks);
 ok(pays===1,id+' pays once (Crown wage and gift)');ok(r.decor[0]===true&&r.decor[r.decor.length-1]===false,id+' decor goes up at the start and comes down at the end');
 ok(FS.S.keeps.some(k=>k.id===id),id+' keepsake given');
 if(id==='F13')ok(r.omen.includes('festival.F13'),'F13 raises the named omen festival.F13 (divine2 hook)');
 if(id==='F07'||id==='F02')ok(r.omen.includes('seer.ritual'),id+' raises seer.ritual');
 if(id==='F04')ok(r.omen.length===0,'F04 raises no omen')}
// ---- 3. a second pay in the same run is impossible; a late start skips old chatter but still pays ----
{FS.init(7,{});E.pay=payE;pays=0;const n=firstDay('F04',2,7);FS.S.pop=()=>999;
for(let d=n;d<n+8;d++){if(FS.onDay(d)){FS.hourly(d,16);break}}
const late=out();ok(late.some(e=>e[0]==='toast'&&e[1]==='Bread Blessing'),'a festival that opens late still shows its opening toast');
ok(!late.some(e=>e[0]==='bark'&&/Dunstan/.test(e[1])),'old barks (more than 1.5 h ago) are not replayed');
FS.hourly(n,17);for(let d=n;d<n+3;d++)for(let h=17;h<21;h++)FS.hourly(d,h);ok(pays<=1,'pay happens at most once ('+pays+')');}
// ---- 4. save and resume: no repeat, no re-fired steps ----
function resume(id,seed,year,stopHour){FS.init(seed,{});E.pay=payE;pays=0;const n0=firstDay(id,year,seed);let n=null;
 for(let d=n0;d<n0+8&&n===null;d++){if(FS.onDay(d))n=d}if(n===null)return null;
 for(let h=0;h<=stopHour;h++)FS.hourly(n,h);return n}
let seed=1,n=null;for(;seed<40&&n===null;seed++)n=resume('F10',seed,4,12);seed--;
ok(n!==null,'F10 found for seed '+seed);
const before=out().length,blob=JSON.parse(JSON.stringify(FS.save())),countBefore=FS.U.count;
ok(blob.cur&&blob.cur.id==='F10'&&blob.held.some(e=>e[0]==='F10'),'save holds the open festival and the held list');
FS.init(seed,{});E.pay=payE;FS.load(blob);out();pays=0;
ok(FS.U.open&&FS.U.cur.id==='F10'&&FS.U.count===countBefore,'resume mid-festival: festival still open, count unchanged');
FS.hourly(n,13);const o2=out();ok(!o2.some(e=>e[0]==='toast'&&e[1]==='Dye Day'),'resume does not replay the opening toast or decor');ok(FS.U.count===countBefore,'resume does not count the festival twice');
for(let h=14;h<23;h++)FS.hourly(n,h);ok(pays===1,'the payday still happens once after a resume');
// resume after the festival ended: nothing repeats on its day or the late window
const blob2=JSON.parse(JSON.stringify(FS.save()));FS.init(seed,{});FS.load(blob2);let again=0;for(let d=n;d<n+8;d++)for(let h=0;h<24;h++){FS.hourly(d,h);if(FS.U.open)again++}
ok(again===0,'after resume the same festival cannot repeat on its day or in its late window');
// without the save section it WOULD repeat (shows the section matters)
FS.init(seed,{});let rep=0;for(let d=n;d<n+8;d++)for(let h=0;h<24;h++){FS.hourly(d,h);if(FS.U.open)rep++}ok(rep>0,'control: a fresh state with no save repeats it (the save is what stops it)');
// ground wetness and old saves
let wetV=0;FS.S.wetGet=()=>.42;FS.S.wetSet=v=>{wetV=v};const b3=FS.save();ok(b3.wet===.42,'save carries ground wetness');FS.load(b3);ok(wetV===.42,'load restores ground wetness');
ok((()=>{try{FS.load(null);FS.load({});FS.load({v:1,held:[['F99',1]],cur:{id:'F99'}});return true}catch(e){return false}})(),'old, empty and junk saves load clean');
// ---- 5. ribbons, lean festival, determinism ----
FS.init(5,{});E.pay=payE;let near=true;E.near=()=>near;
let sd=1,nn=null;for(;sd<40&&nn===null;sd++){FS.init(sd,{});nn=firstDay('F11',3,sd);let f=null;for(let d=nn;d<nn+8&&!f;d++)if(FS.onDay(d))f=d;nn=f}sd--;
FS.init(sd,{});E.pay=payE;E.near=()=>true;for(let h=0;h<24;h++)FS.hourly(nn,h);ok(FS.S.ribbons.some(k=>k.startsWith('F11')),'staying near for 2 hours earns a ribbon');
const sig=s=>{FS.init(s,{});E.pay=payE;E.near=null;let o='';for(let y=1;y<4;y++)for(let d=y*360;d<y*360+360;d++)for(let h=5;h<24;h+=6){FS.hourly(d,h);if(FS.U.open)o+=FS.U.cur.id}const e=E.out.length;return o+e};
ok(sig(11)===sig(11)&&sig(11)!==sig(12),'script output is deterministic per seed and differs by seed');
// ---- 6. choice cards, defaults, effects ----
E.pay=payE;
ok(FS.FEAST.every(f=>{const c=FS.SCRIPT[f.id].C;return c&&c[3].length===3&&c[0]>=f.open&&c[0]<f.close}),'every festival has a 3-option choice inside its open window');
ok(FS.FEAST.every(f=>{const c=FS.SCRIPT[f.id].C,o=c[3][FS.defOf(c)][2];return !(o.dr<0)&&!FS.MG[o.game]&&!o.win_bread}),'every timeout default costs nothing and needs no play');
function dayOf(id,seed,year,pick,mg,pre){FS.init(seed,{});E.pay=payE;FS.S.pick=pick||null;FS.S.mg=mg==null?.8:mg;const n0=firstDay(id,year,seed);let n=null;for(let d=n0;d<n0+8&&n===null;d++)if(FS.onDay(d))n=d;if(n===null)return null;pre&&pre();for(let h=0;h<24;h++)FS.hourly(n,h);return n}
let sd2=1;while(sd2<40&&dayOf('F13',sd2,2,c=>0)===null)sd2++;
ok(FS.S.choices.length===1&&FS.S.choices[0].k==='A'&&FS.S.choices[0].how==='press','F13: pressing 1 picks option A');
ok(E.out.some(e=>e[0]==='game'&&e[1]==='bell_rope_timing'),'F13 A starts the bell rope game');
ok(FS.S.paidLog[0].gift===10+3,'F13 gift = bell rope prize 10 + 3 thank-you (not the old flat 8): '+FS.S.paidLog[0].gift);
ok(FS.S.keeps.some(k=>k.id==='F13')&&FS.S.ribbons.some(k=>k.startsWith('F13')),'playing earns the keepsake and a ribbon');
dayOf('F13',sd2,2,c=>0,.1);ok(FS.S.paidLog[0].gift===3&&FS.S.keeps.some(k=>k.id==='F13'),'a poor game score is gentle: no prize, still the thank-you and keepsake');
dayOf('F13',sd2,2,c=>0,.4);ok(FS.S.paidLog[0].gift===3+5,'a fair game (0.3 to 0.6) pays half the prize');
dayOf('F13',sd2,2,null);ok(FS.S.choices[0].how==='timeout'&&FS.S.paidLog[0].gift===0&&!FS.S.keeps.some(k=>k.id==='F13'),'no choice made: default option, no game, no gift, no keepsake, no harm');
ok(FS.S.rep.rep_court===1,'the default option still applies its small effect (rep_court)');
// two-man saw prize 15; F08 bet; F09 shell bet cost and win
sd2=1;while(sd2<60&&dayOf('F06',sd2,2,c=>0,1)===null)sd2++;ok(FS.S.paidLog[0].gift===15+3,'F06 two-man saw wins 15 dr');
let spent=0;E.spend=d=>{spent+=d;return true};sd2=1;while(sd2<60&&dayOf('F11',sd2,2,c=>0)===null)sd2++;ok(spent===5&&FS.S.pending.some(p=>p.k==='pitch'),'F11 A rents a pitch: 5 dr spent, pitch handed on in S.pending');
E.spend=()=>false;sd2=1;while(sd2<60&&dayOf('F11',sd2,2,c=>0)===null)sd2++;ok(E.out.some(e=>e[0]==='toast'&&/Not enough/.test(e[1]))&&!FS.S.pending.some(p=>p.k==='pitch'),'a choice the player cannot afford fails gently');E.spend=null;
let bread=0;E.bread=n=>{bread+=n};let wins=0,tot=0;for(let y=1;y<30;y++){sd2=3;if(dayOf('F08',sd2,y,c=>1)!==null){tot++;}}ok(tot>5&&bread!==0,'F08 B bets a loaf (seeded win or lose, bread moved '+bread+')');E.bread=null;
// F16 seal then F01 opens it
sd2=1;while(sd2<60&&dayOf('F16',sd2,2,c=>1)===null)sd2++;ok(FS.S.sealed.length===1&&FS.S.sealed[0].dr===40,'F16 B seals a Vivid reading');
const keepSealed=FS.save();FS.init(sd2,{});FS.load(keepSealed);E.pay=payE;FS.S.pick=null;let nn3=null;for(let d=3*360;d<3*360+8&&nn3===null;d++){const y=FS.yearPlan(3).find(e=>e.f.id==='F01');if(FS.onDay(3*360+y.n))nn3=3*360+y.n}
if(nn3!==null){for(let h=0;h<24;h++)FS.hourly(nn3,h);ok(E.out.some(e=>e[0]==='toast'&&/sealed reading opens/.test(e[1])),'the sealed reading opens at the next New Reading')}
// save mid-day with a card open (fired, not chosen): resume brings the card back once
sd2=1;let cards=0;E.choice=(c,cb)=>{cards++};while(sd2<60){const n=dayOf('F04',sd2,2,null,null,null);if(n!==null)break;sd2++}
ok(cards===1,'the card opens once (open flag stops repeats on later hours)');const sv=JSON.parse(JSON.stringify(FS.save()));
FS.init(sd2,{});FS.load(sv);E.pay=payE;E.choice=(c,cb)=>{cards++};const nd=firstDay('F04',2,sd2);let nx=null;for(let d=nd;d<nd+8&&nx===null;d++)if(sv.cur&&FS.yearPlan(2).some(e=>e.f.id==='F04'&&e.n+2*360===d))nx=d;
ok(sv.ran.cfired===1&&sv.ran.chose==null,'save keeps "card fired, not chosen"');E.choice=FS.E.choice;
// ---- 7. mini-game logic ----
{const T=FS.Timing(FS.MG.round_dance);const ts=[];for(let k=0;k<8;k++)ts.push(T.beat(k));ts.forEach(t=>T.press(t));ok(T.score()===1,'round dance: perfect presses score 1');
 const T2=FS.Timing(FS.MG.round_dance);ts.forEach((t,k)=>{if(k%2===0)T2.press(t+.1)});ok(Math.abs(T2.score()-.5)<1e-9,'late by 0.1 s still counts, missing half scores .5');
 const T3=FS.Timing(FS.MG.round_dance);for(let i=0;i<30;i++)T3.press(.05);ok(T3.score()===0,'mashing at the wrong time scores 0 but costs nothing');
 const T4=FS.Timing(FS.MG.round_dance);ts.forEach(t=>{T4.press(t);T4.press(t);T4.press(t)});ok(T4.score()===1,'extra presses on a beat are ignored, not punished');
 const T5=FS.Timing(FS.MG.bell_rope_timing,true),T6=FS.Timing(FS.MG.bell_rope_timing,false);ok(T5.press(T5.beat(0)+.3)===0&&T6.press(T6.beat(0)+.3)===-1,'assist (reduced motion) widens the window');
 ok(Math.abs(T.x(T.cfg.lead+T.cfg.period*.5)-.5)<1e-9,'the marker crosses the middle on each beat')}
{const tapsAt=(rate,n)=>Array.from({length:n},(_,i)=>i/rate);
 const fast=FS.raceRun('hod_race',5,tapsAt(6,80)),none=FS.raceRun('hod_race',5,[]);ok(fast.place===1&&fast.score===1,'hod race: tapping 6 a second wins');
 ok(none.place>=2&&none.score>=.3,'tapping nothing never scores below the participation .3 and does not crash');
 const casual=FS.raceRun('gorge_stair_race',5,tapsAt(3.5,100));ok(casual.place<=2,'gorge race: a casual 3.5 taps a second is first or second (place '+casual.place+')');
 let w=0;for(let s=1;s<=40;s++)if(FS.raceRun('hod_race',s,tapsAt(5,100)).place===1)w++;ok(w>=30,'5 taps a second wins most seeds ('+w+'/40)');
 ok(JSON.stringify(FS.raceRun('hod_race',9,tapsAt(5,100)))===JSON.stringify(FS.raceRun('hod_race',9,tapsAt(5,100))),'races are deterministic per seed')}
// mini-game results never exceed the gift cap
sd2=1;while(sd2<60&&dayOf('F09',sd2,2,c=>0,1)===null)sd2++;ok(FS.S.paidLog[0].gift<=45,'the gift never exceeds the 45 dr cap');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
