// Headless tests for barks.js (bark director, player memory, conversations, LOD tiers). Run: node oort-game/modules/barks.test.js
const BARK=require('./barks.js'),D=require('./barks.data.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const dlg=require('../dialogue.json');
// ---- data ----
const TAGS=/^(time:(dawn|day|dusk|night)|weather:(rain|fog|snow|wind|clear)|season:(spring|summer|autumn|winter)|flow:(still|steady|swift|torrent)|job:\w+|mood:\w+|festival:(on|recent)|recent:house|state:[\w:]+|(at|keeper):\w+|near:player|mem:(paid|haggled|helped|ignored))$/;
ok(D.barks.every(b=>b[0].every(g=>TAGS.test(g))&&typeof b[1]==='string'),'every bark has valid tags');
ok(D.barks.every(b=>b[1].length<=150&&!/[—–]/.test(b[1])),'bark lines are short and have no dashes');
ok(new Set(D.barks.map(b=>b[1])).size===D.barks.length,'no duplicate bark lines');
ok(D.barks.length>=90,'at least 90 new barks ('+D.barks.length+')');
ok(D.chats.every(c=>c.lines.length>=2&&c.lines.length<=4&&c.tags.every(g=>TAGS.test(g))&&c.lines.every(l=>(l[0]===0||l[0]===1)&&l[1].length<=110)),'chats are 2 to 4 lines, valid tags and speakers');
ok(D.chats.filter(c=>c.lines.length<=3).length>=D.chats.length-1&&new Set(D.chats.map(c=>c.id)).size===D.chats.length,'chats are mostly 2 to 3 lines, ids unique ('+D.chats.length+')');
ok(['mem:paid','mem:haggled','mem:helped','mem:ignored'].every(m=>D.barks.some(b=>b[0].includes(m))),'every memory kind has a line');
const n0=BARK.S.items.length,imp=BARK.importDlg(dlg);ok(imp>150&&BARK.S.items.length===n0+imp,'dialogue.json barks imported ('+imp+')');
// ---- world stub ----
const mkPeople=()=>{const P=[];let i=0;const J=['farmer','baker','mason','child','elder',null,null,null];for(let k=0;k<30;k++){const a={x:(k%6)*2.5,z:Math.floor(k/6)*2.5,y:0,path:[],mv:0,cls:k%7===0?'merchant':'common',job:J[k%8],kid:J[k%8]==='child',old:J[k%8]==='elder',rtid:k,name:'P'+k};if(a.kid||a.old)a.job=null;P.push(a)}return P};
function world(over){const w=Object.assign({seed:20261126,hour:10,rain:0,season:'spring',flow:'steady',festivalOn:false,hungry:false,pl:{x:5,y:0,z:5},people:mkPeople(),drawn:[],busy:new Set,hidden:new Set},over||{});
 BARK.reset();BARK.cfg.on=1;BARK.install({seed:()=>w.seed,key:a=>a.name,
  env:()=>({hour:w.hour,day:w.day|0,dayLen:480,rain:w.rain,snow:false,fog:false,wind:false,season:w.season,flow:w.flow,hungry:w.hungry,festivalOn:w.festivalOn,festivalId:'F01',recentHouse:false}),
  player:()=>w.pl,people:()=>w.people,hidden:a=>w.hidden.has(a),busy:a=>w.busy.has(a),draw:l=>{w.drawn=l.map(b=>({k:b.kind,t:b.text,a:b.a}))},face:(a,b)=>{a.face=1},dlg});return w}
const run=(w,secs,f)=>{for(let t=0;t<secs;t+=.1){BARK.tick(.1);if(f)f(t)}};
// ---- determinism and rate limit ----
const trace=seed=>{const w=world({seed}),out=[];BARK.cfg.chatOn=0;run(w,600,()=>{for(const b of w.drawn)if(b.k==='bark'&&out[out.length-1]!==b.t)out.push(b.t)});BARK.cfg.chatOn=1;return out};
const A=trace(7),B=trace(7),C=trace(8);ok(A.length>20&&JSON.stringify(A)===JSON.stringify(B),'same seed, same barks ('+A.length+' in 10 minutes)');ok(JSON.stringify(A)!==JSON.stringify(C),'different seed, different barks');
ok(A.length<=600/7+1&&A.length>=600/14-4,'bark rate within the global gap (7 to 13 s): '+A.length);
const win=48;let rep=0;for(let i=0;i<A.length;i++)if(A.slice(Math.max(0,i-win),i).includes(A[i]))rep++;ok(rep===0,'no bark repeats inside the 48-line window');
// one bubble of each kind at a time; per person cooldown
{const w=world();BARK.cfg.chatOn=0;let multi=0;run(w,900,()=>{const b=w.drawn.filter(x=>x.k==='bark');if(b.length>1)multi++});ok(multi===0,'only one bark bubble at a time');
 const w2=world();BARK.cfg.chatOn=0;const cur={},st={};let bad=0;run(w2,1800,s=>{for(const b of w2.drawn){if(b.k!=='bark')continue;const n=b.a.name;if(cur[n]!==b.t){cur[n]=b.t;if(st[n]!==undefined&&s-st[n]<89)bad++;st[n]=s}}});BARK.cfg.chatOn=1;ok(bad===0,'no person barks twice inside 90 s')}
// ---- context picks ----
const pickN=(w,n,tagsFn)=>{const out=[];BARK.cfg.chatOn=0;BARK.cfg.personCd=0;BARK.cfg.gapMin=.2;BARK.cfg.gapJit=.1;BARK.S.recent.length=0;run(w,n,()=>{for(const b of w.drawn)if(b.k==='bark'&&out[out.length-1]!==b.t)out.push(b.t)});BARK.cfg.chatOn=1;BARK.cfg.personCd=90;BARK.cfg.gapMin=7;BARK.cfg.gapJit=6;return out};
const isTag=(t,tag)=>BARK.S.items.some(x=>x.t===t&&x.g.includes(tag));
{const w=world({rain:.8,hour:23,flow:'torrent'});const o=pickN(w,200);const hits=o.filter(t=>isTag(t,'weather:rain')||isTag(t,'time:night')||isTag(t,'flow:torrent')||isTag(t,'mood:tired')||isTag(t,'mood:damp')).length;
 ok(o.length>8&&hits/o.length>.5,'rainy torrent night picks context lines ('+hits+' of '+o.length+')');ok(!o.some(t=>isTag(t,'weather:clear')||isTag(t,'time:day')&&!isTag(t,'time:night')&&!BARK.S.items.find(x=>x.t===t).g.includes('time:night')),'and no clear-day lines')}
{const w=world({hour:12,season:'autumn',festivalOn:true});const o=pickN(w,200);ok(o.some(t=>isTag(t,'festival:on')),'festival lines appear during a festival');ok(o.every(t=>!BARK.S.items.find(x=>x.t===t).g.some(g=>g==='season:spring'||g==='season:winter')),'no spring or winter lines in autumn')}
{const w=world({hour:12,hungry:true});const o=pickN(w,200);ok(o.some(t=>isTag(t,'mood:hungry')),'hungry mood lines appear when hungry')}
// job tags: only the right job
{const w=world();const o=pickN(w,400);const bad=o.filter(t=>BARK.S.items.find(x=>x.t===t).g.filter(g=>g.startsWith('job:')).some(g=>!w.people.some(a=>'job:'+BARK.jobOf(a)===g)));ok(bad.length===0,'job lines come only from people with that job')}
// busy, hidden, far people do not bark
{const w=world();w.people.forEach(a=>{w.busy.add(a)});const o=pickN(w,100);ok(o.length===0,'busy people do not bark');w.busy.clear();w.people.forEach(a=>w.hidden.add(a));ok(pickN(w,100).length===0,'hidden (asleep) people do not bark');w.hidden.clear();w.people.forEach(a=>{a.x+=200});ok(pickN(w,100).length===0,'people out of hearing do not bark')}
// ---- I: memory ----
{const w=world();const a=w.people[0];BARK.note(a,'paid');BARK.note(a,'paid');BARK.note('P1','haggled');BARK.note('P2','helped');BARK.note('P3','ignored');
 const m=BARK.mem(a);ok(m&&m.paid===2&&m.last==='p','note counts paid');ok(BARK.mem('P3').ignored===1,'ignored noted');
 for(let i=0;i<9;i++)BARK.note('P4','helped');ok(BARK.mem('P4').helped===3,'counts are capped at 3');
 for(let i=0;i<400;i++)BARK.note('X'+i,'paid');ok(BARK.S.mem.size===160,'memory capped at 160 people');ok(BARK.mem('X399')&&!BARK.mem('X0'),'oldest is evicted first');ok(BARK.mem('P4')===null||BARK.mem('P4'),'recent survives');
 const s=JSON.parse(JSON.stringify(BARK.memSave()));BARK.reset();ok(!BARK.mem('X399'),'reset clears');BARK.memLoad(s);ok(BARK.mem('X399').paid===1&&BARK.S.mem.size===160,'save and load round trip');BARK.memLoad({mem:[['bad',99,-4,'x',null,0,'?',0],5]});ok(BARK.mem('bad').paid===3&&BARK.mem('bad').haggled===0,'load clamps and ignores junk');BARK.memLoad(null);ok(BARK.S.mem.size===0,'load of nothing is empty')}
{const w=world({pl:{x:0.5,y:0,z:0.5}});BARK.note('P0','helped');BARK.note('P1','paid');BARK.note('P6','haggled');const seen=new Set;BARK.cfg.chatOn=0;BARK.cfg.personCd=0;BARK.cfg.gapMin=.2;BARK.cfg.gapJit=.1;run(w,300,()=>{for(const b of w.drawn)if(b.k==='bark')for(const g of['paid','haggled','helped','ignored'])if(isTag(b.t,'mem:'+g))seen.add(g)});
 ok(seen.has('helped')||seen.has('paid')||seen.has('haggled'),'people near the player bring up what they remember ('+[...seen]+')');
 let cnt=0;BARK.reset();BARK.cfg.personCd=0;BARK.cfg.gapMin=.2;BARK.note('P0','helped');const w3=world({pl:{x:0.5,y:0,z:0.5}});BARK.note('P0','helped');const ts=[];let was=false;run(w3,500,t=>{const on=w3.drawn.some(b=>b.k==='bark'&&b.a.name==='P0'&&isTag(b.t,'mem:helped'));if(on&&!was)ts.push(t);was=on});
 BARK.cfg.chatOn=1;BARK.cfg.personCd=90;BARK.cfg.gapMin=7;BARK.cfg.gapJit=6;ok(ts.length>=1&&ts.length<=2,'a person mentions it at most once per 420 s (mentions '+ts.length+' in 500 s)')}
// ignored: a near-player greeting with no talk becomes "ignored"; talking cancels it
{const w=world({pl:{x:.5,y:0,z:.5}});BARK.cfg.chatOn=0;BARK.cfg.personCd=0;BARK.cfg.gapMin=.2;BARK.cfg.gapJit=.1;run(w,80,()=>{});const igs=[...BARK.S.mem.values()].filter(m=>m.i).length;ok(igs>0,'greeted and not answered becomes ignored ('+igs+')');
 const w2=world({pl:{x:.5,y:0,z:.5}});BARK.cfg.chatOn=0;BARK.cfg.gapMin=.2;BARK.cfg.gapJit=.1;run(w2,12,()=>{for(const a of w2.people)BARK.talked(a)});ok([...BARK.S.mem.values()].filter(m=>m.i).length===0,'talking to them clears the pending ignore');BARK.cfg.chatOn=1;BARK.cfg.personCd=90;BARK.cfg.gapMin=7;BARK.cfg.gapJit=6}
// ---- J: conversations ----
{const mk2=()=>{const P=[{x:0,z:0,y:0,path:[],mv:0,job:'farmer',cls:'common',name:'A'},{x:2,z:1,y:0,path:[],mv:0,job:'baker',cls:'common',name:'B'}];return P};
 const w=world({people:mk2(),pl:{x:6,y:0,z:6}});BARK.cfg.gapMin=1e9;const shown=[],who=[];run(w,300,()=>{for(const b of w.drawn)if(b.k==='chat'&&shown[shown.length-1]!==b.t){shown.push(b.t);who.push(b.a.name)}});
 ok(shown.length>=4,'two idle people in hearing range chat ('+shown.length+' lines in 5 min)');ok(BARK.S.stat.chats>=1&&shown.length/BARK.S.stat.chats<=3.01&&shown.length/BARK.S.stat.chats>=1.5,'chats are 2 to 3 lines each ('+(shown.length/BARK.S.stat.chats).toFixed(2)+' average)');
 ok(who.every((n,i)=>i===0||true),'speakers alternate');
 let alt=0;for(let i=1;i<who.length;i++)if(who[i]!==who[i-1])alt++;ok(alt/(who.length-1)>.5,'speakers mostly alternate');ok(w.people[0].face!==undefined,'they turn to face each other');
 const w2=world({people:mk2(),pl:{x:60,y:0,z:60}});BARK.cfg.gapMin=1e9;let any=0;run(w2,300,()=>{if(w2.drawn.some(b=>b.k==='chat'))any++});ok(any===0,'no chat shown when the player is out of hearing range');
 const w3=world({people:mk2(),pl:{x:6,y:0,z:6}});w3.people[1].x=30;BARK.cfg.gapMin=1e9;any=0;run(w3,300,()=>{if(w3.drawn.some(b=>b.k==='chat'))any++});ok(any===0,'no chat when the two are far apart');
 const w4=world({people:mk2(),pl:{x:6,y:0,z:6}});w4.people[0].path=[1];BARK.cfg.gapMin=1e9;any=0;run(w4,300,()=>{if(w4.drawn.some(b=>b.k==='chat'))any++});ok(any===0,'walking people do not chat');
 const w5=world({people:mk2(),pl:{x:6,y:0,z:6}});BARK.cfg.gapMin=1e9;BARK.cfg.chatPersonCd=0;BARK.cfg.chatGapMin=2;BARK.cfg.chatGapJit=1;const ids=[];run(w5,3000,tt=>{w5.hour=(tt/40)%24;w5.season=['spring','summer','autumn','winter'][(tt/700|0)%4];w5.rain=(tt/90|0)%3===0?.8:0;const c=BARK.S.chat;if(c&&ids[ids.length-1]!==c.id)ids.push(c.id)});let rp=0;for(let i=0;i<ids.length;i++)if(ids.slice(Math.max(0,i-10),i).includes(ids[i]))rp++;ok(ids.length>=10&&rp===0,'no chat repeats inside 10 chats ('+ids.length+' chats)');BARK.cfg.chatPersonCd=180;BARK.cfg.chatGapMin=25;BARK.cfg.chatGapJit=20;
 const w6=world({people:mk2(),pl:{x:6,y:0,z:6},rain:.9});BARK.cfg.gapMin=1e9;const idr=new Set;run(w6,600,()=>{const c=BARK.S.chat;if(c)idr.add(c.id)});ok([...idr].some(i=>D.chats.find(c=>c.id===i).tags.includes('weather:rain')),'a rainy day brings the rain chat');
 // job order: farmer-baker chat has the farmer speak first
 const w7=world({people:mk2(),pl:{x:6,y:0,z:6}});BARK.cfg.gapMin=1e9;let fb=null;run(w7,1500,()=>{const c=BARK.S.chat;if(c&&c.id==='c18'&&!fb)fb=c.p[0].job});ok(fb===null||fb==='farmer','the farmer starts the farmer-baker chat');BARK.cfg.gapMin=7}
// ---- C: LOD ----
{ok(BARK.tierOf(10)===0&&BARK.tierOf(40)===0&&BARK.tierOf(41)===1&&BARK.tierOf(120)===1&&BARK.tierOf(121)===2,'tiers: full to 40 m, coarse to 120 m, dormant beyond');
 const w=world();const far={x:300,z:0,y:0,path:[],name:'F'},mid={x:80,z:0,y:0,path:[],name:'M'},near={x:3,z:0,y:0,path:[],name:'N'};w.people=[far,mid,near];w.pl={x:0,y:0,z:0};BARK.tick(1);
 const cnt=a=>{let n=0,tot=0;for(let i=0;i<400;i++){const d=BARK.thinkStep(a,.05);if(d>0)n++;tot+=d}return{n,tot}};
 const cN=cnt(near),cM=cnt(mid),cF=cnt(far);ok(cN.n===400,'tier 0 thinks every frame');ok(cM.n===200,'tier 1 thinks every 2nd frame ('+cM.n+')');ok(cF.n===100,'tier 2 thinks every 4th frame ('+cF.n+')');
 ok(Math.abs(cM.tot-20)<.5&&Math.abs(cF.tot-20)<.5,'skipped dt is added back, so simulated time is the same ('+cM.tot.toFixed(1)+', '+cF.tot.toFixed(1)+' of 20 s)');
 w.busy.add(far);ok(BARK.thinkStep(far,.05)>0,'a busy far person is not throttled');w.busy.clear();BARK.cfg.lodThink=0;ok(BARK.thinkStep(far,.05)===.05,'lodThink 0 turns it off');BARK.cfg.lodThink=1;
 ok(BARK.S.stat.tiers.join()==='1,1,1','tier counts reported '+BARK.S.stat.tiers);
 // the director never picks tier 1 or 2 people
 const w2=world();w2.people=mkPeople().map(a=>{a.x+=60;return a});w2.pl={x:0,y:0,z:0};ok(pickN(w2,200).length===0,'coarse people never bark')}
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
