# adopt group: towngrow. Fixes the stalled city growth found by the 3 Dec review (issues #118, #119, #120, and the builder side of #151).
# Root causes, each fixed here with one rep (see towngrow.ADOPT.md for the numbers before and after):
#  1. routines.js picked the weekly rest day with hash(seed, id, week) < 1/7, so one person in seven rested the WHOLE week (a lone builder stopped 7 days).
#     Now each person rests one seeded weekday in every week (same one-in-seven rate, no lost weeks).
#  2. Raising a storey (tall.py) un-finishes the house (built--), so the bed count fell and newcomers stopped; nobody was sent to it either.
#     A house that is gaining a storey keeps its beds (the family lives on the old floors), and no storey starts while the town waits for beds.
#  3. Newcomers became the 3rd and 4th quarrier (rough stone is always near 0 because masons dress it at once) while dressed stone sat in the thousands,
#     so the town had one builder. Quarriers are only hired while dressed stone is not plentiful, and while people wait for beds a newcomer joins the builders.
#  4. While beds are short, one surplus worker a dawn (a quarrier or cutter over a full store, or a spare porter) lays down the tools and joins the builders.
#  5. Builders stayed on the Seers' Lodge tower while the house waited. While beds are short, builders pick homes first, and at dawn a builder moves from a
#     tower or other civic site to an understaffed home (each civic site keeps one, so it still creeps up). New random sites are homes while beds are short.
#  6. Porters carried stone to sites with nobody working on them; they now favour sites with builders, and homes while beds are short.
# No day-number triggers: everything keys off beds, people, stock and crews. rnd() call counts are unchanged (seeded worlds stay the same until state differs).
# One IIFE installed at world.seeded; top-level name TGW only. Globals: window.__TGW (QA and the rep hooks below).

# 1. weekly rest day: one seeded weekday per person per week
rep("const restDay=hsh(P.seed,P.id,977,Math.floor(W.day/7))<1/7;",
    "const restDay=Math.floor(hsh(P.seed,P.id,977,Math.floor(W.day/7))*7)===((W.day%7)+7)%7;")
# 2b. no new storey while people wait for beds (tall's own check counts unfinished halls as beds)
rep("if(agents.length-lots.filter(l=>l.kind==='hall').length*6>CF.maxShort)return;",
    "if(agents.length-lots.filter(l=>l.kind==='hall').length*6>CF.maxShort)return;if(window.__TGW&&(__TGW.short()||__TGW.homeNeed()>0))return;")
# 3. job choice for newcomers
rep("if(ST.rough<12&&jobN('quarrier')<=jobN('mason')*2)return'quarrier';",
    "if(ST.rough<12&&jobN('quarrier')<=jobN('mason')*2&&!(window.__TGW&&__TGW.stoneRich()))return'quarrier';")
rep("if(ST.ashlar<900&&jobN('mason')*3<=jobN('quarrier')*2+1)return'mason';",
    "if(window.__TGW&&__TGW.wantBuilder())return null;if(ST.ashlar<900&&jobN('mason')*3<=jobN('quarrier')*2+1)return'mason';")
# 5. builders pick homes first while beds are short
rep("function wkPick(a){let best=null,bs=1e9;for(const L of lots)if(L.active&&!L.done&&L.builders.length<L.crew){const s=L.builders.length*60+Math.hypot(L.sx-a.x,L.sz-a.z);",
    "function wkPick(a){let best=null,bs=1e9;const tgS=window.__TGW?__TGW.short():false;for(const L of lots)if(L.active&&!L.done&&L.builders.length<L.crew){const s=L.builders.length*60+Math.hypot(L.sx-a.x,L.sz-a.z)+(tgS&&!__TGW.home(L)?400:0);")
rep("kind=kind||hmKind(homes,r0);","kind=kind||hmKind(homes||!quiet&&!!(window.__TGW&&__TGW.short()),r0);")
# 6. porters favour staffed sites, and homes while beds are short (one rnd() per candidate, as before)
rep("const u=(.5+rnd())/(1+(k==='ashlar'?L.st:L.bm*3))","const u=(.5+rnd())/(1+(k==='ashlar'?L.st:L.bm*3))*(window.__TGW?__TGW.pw(L):1)")

# 7. (#170) trades follow demand: the fallback trade for a newcomer is the shortest material chain, not a random pick (59 quarriers to 1 sawyer by day 350)
rep("return b<4+pop/4?null:pickR(()=>OORT.rng('arrivals')(),['quarrier','mason','farmer','cutter'])}",
    "if(b>=4+pop/4){const fb=pickR(()=>OORT.rng('arrivals')(),['quarrier','mason','farmer','cutter']);return window.__TGW?__TGW.trade(fb):fb}return null}")
rep("jobN('cutter')&&!jobN('sawyer'))return'sawyer';","jobN('cutter')&&(!jobN('sawyer')||window.__TGW&&__TGW.needSawyer()))return'sawyer';")
# 8. (#170) the Hearth Fund does not stop building while dressed stone and beams sit idle in the yards (wages are paid by IOU when short, as before)
rep("ecCanFund=()=>!EC||(EC.hearth.v>2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR&&","ecCanFund=()=>!EC||((EC.hearth.v>2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR||!!(window.__TGW&&__TGW.idleStock()))&&")

# 9. (#170, Forest's card "Cap by PC speed") perfguard's population cap may grow past 300 while this PC stays smooth with the city pressing the cap,
# and shrinks again under load (perfguard already does that). The learned cap is saved per machine (localStorage 'oort.pg').
rep("capK:1,capMin:.6,","capK:1,capMin:.6,capMax:3.7,capBest:1,")
rep("for(const k of['on','adapt','popSoft','popHard','lotSoft','lotHard','targetMs','res','minD'])","for(const k of['on','adapt','popSoft','popHard','lotSoft','lotHard','targetMs','res','minD','capK','capBest'])")
rep("if(PG.cool>30){PG.capK=Math.min(1,PG.capK*1.04);PG.cool=0}","if(PG.cool>30){if(PG.capK<1||(typeof agents!=='undefined'&&agents.length>=PG.popSoft*PG.capK*.85)){PG.capK=Math.min(PG.capMax,PG.capK*1.04);PG.capBest=Math.max(PG.capBest,PG.capK);pgSave()}PG.cool=0}")
rep("if(PG.hot>20){PG.capK=Math.max(PG.capMin,PG.capK*.92);PG.hot=0}","if(PG.hot>20){PG.capK=Math.max(PG.capMin,PG.capK*.92);PG.hot=0;pgSave()}")

_TGW_JS = r"""
// ---------- adopt group: towngrow (stalled growth fixes, 3 Dec review #118 #119 #120) ----------
const TGW=(function(){
 const CFG={stoneRich:2400,beamRich:400,civicKeep:1,idleW:.2,homeW:2,subscribe:true,reliefShare:.01,reliefMin:20,stoneLow:300,woodLow:60,idleStone:2400,glutStone:6000,idleBeam:150,share:true,stipend:.3,homeFee:40,taperAt:600,taperPow:2};   // tuning guesses
 const S={retasked:0,moved:0,subs:0,subDr:0,stone:0,wood:0,shareDr:0,log:[]};
 const isHome=L=>!!L&&L.kind==='hall'&&!L.lodge&&!L.castle&&!L.tallUp;   // a new storey adds no beds, so it waits behind homes
 const cap=()=>{const b=EF.bl();return 8+b*(4+Math.min(3,b/10|0))+(window.__OV?__OV.free():0)};
 // the same test the HUD uses for "Waiting for homes": every bed is taken
 const short=()=>{try{return lots.seeded&&agents.length>=cap()}catch(e){return false}};
 const stock=()=>{let n=ST.ashlar;for(const L of lots)if(L.active&&!L.done)n+=L.st||0;return n};   // porters empty the yard into site stacks, so count both
 const stoneRich=()=>stock()>=CFG.stoneRich;
 const open=()=>lots.filter(L=>L.active&&!L.done);
 const homeNeed=()=>{let n=0;for(const L of open())if(isHome(L))n+=Math.max(0,(L.crew||1)-L.builders.length);return n};
 // a newcomer joins the builders while people wait for beds and a home site is short of hands (food and timber come first in hmWorker)
 const wantBuilder=()=>short()&&homeNeed()>0&&bldN()<4+agents.length/4;
 const pw=L=>(L.builders&&L.builders.length?1:CFG.idleW)*(short()&&isHome(L)?CFG.homeW:1);
  const say=s=>{S.log.push(s);if(S.log.length>40)S.log.shift();try{if(!fast)log(s)}catch(e){}};
 // dawn 1: a spare hand joins the builders (state-driven, one a dawn)
 function retask(){if(homeNeed()<=0)return;const J=a=>agents.filter(q=>q.job===a);
  const c=[];const q=J('quarrier'),cu=J('cutter'),po=J('porter');
  if(stoneRich()&&q.length>1)c.push([q,'lays down the pick']);
  if(ST.beam>=CFG.beamRich&&cu.length>1)c.push([cu,'hangs up the axe']);
  if(po.length*2>bldN()+2)c.push([po,'sets down the hod']);
  for(const[list,verb]of c){const a=list.filter(x=>!x.hurt&&!x.pier&&!x.captain&&!x.shanty&&!x.gs&&!(x.carry&&x.carry.visible)&&!x.path.length).sort((x,y)=>(x.wid||0)-(y.wid||0)).pop();if(!a)continue;
   const was=a.job;a.job=null;a.title='Builder';a.st='idle';a.lot=null;a.bag=null;a.n=0;a.res=null;a.L=null;a.t=0;a.swing=0;if(a.carry)a.carry.visible=false;S.retasked++;
   say(`Day ${day}: every bed in town is taken, so ${a.name} ${verb} and joins the builders.`);try{OORT.emit('towngrow.retask',{a,was})}catch(e){}return}}
 // dawn 2: homes first. A builder on a tower or other civic site moves to a home that is short of hands; each civic site keeps one
 // (the move happens at the builder's next safe moment: nothing in hand, no bag of pieces, see the bTick wrapper in install)
 function rebalance(){const homes=open().filter(L=>isHome(L)&&L.builders.length<L.crew).sort((x,y)=>(y.n/y.ps.length)-(x.n/x.ps.length));if(!homes.length)return;
  for(const a of agents)if(a.tgTo&&(a.tgTo.done||!a.tgTo.active))a.tgTo=null;
  const civ=open().filter(L=>!isHome(L));
  for(const H of homes){let want=H.crew-H.builders.length-agents.filter(a=>a.tgTo===H).length;
   for(const C of civ){if(want<=0)break;let keep=C.builders.filter(a=>!a.tgTo).length;
    for(const a of C.builders){if(want<=0||keep<=CFG.civicKeep)break;if(a.tgTo)continue;a.tgTo=H;keep--;want--}}}}
 function moveNow(a){const H=a.tgTo,src=a.lot;a.tgTo=null;if(!H||H.done||!H.active||!src||src===H||H.builders.length>=H.crew)return false;
  const i=src.builders.indexOf(a);if(i>=0)src.builders.splice(i,1);H.builders.push(a);a.lot=H;a.st='idle';a.path=[];S.moved++;
  say(`Day ${day}: people are waiting for beds, so ${a.name} leaves ${src.name||'the works'} to help raise <b>${H.name}</b>.`);return true}
 const safeNow=a=>!(a.bag&&a.bag.length)&&!a.n&&!(a.carry&&a.carry.visible)&&!a.air&&!a.on&&!a.climb&&a.st!=='fetch'&&a.st!=='fetched';
 // dawn 3 (Forest's card: "Crown mints extra relief"): the Hearth Fund is too low to break ground while people wait for beds,
 // so the Crown mints relief straight into the Hearth Fund (up to 1% of the coin in town a day, times the difficulty valve). Never the player's or townsfolk's purses.
 function subscribe(){if(typeof EC==='undefined'||!EC||ecCanFund()||!CFG.subscribe)return;if(typeof FISCAL!=='undefined'&&FISCAL.paused&&FISCAL.paused())return;
  const gate=2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR,want=gate*1.2-EC.hearth.v;if(want<=0)return;
  let cap;try{cap=ecSum()*CFG.reliefShare*valve()}catch(e){cap=want}const td=Math.round(Math.min(want,Math.max(cap,CFG.reliefMin*DR)));if(td<DR)return;
  mint(EC.hearth,td,'Relief minted by the Crown for new homes');S.subs++;S.subDr+=td/DR;
  say(`Day ${day}: every bed is taken and the Hearth Fund is low, so the Crown mints ${Math.round(td/DR)} dr into it for the next house.`)}
 // dawn 4: no dressed stone in the yard or on any site while a crew waits for stone: a spare porter (or a builder, when there are plenty) goes to the quarry or the mason's yard
 function stoneHands(){let rs=0,av=ST.ashlar,wt=0;for(const L of open()){rs+=L.rs||0;av+=L.st||0;if(L.wait==='st'&&L.builders.length)wt++}if(av>=CFG.stoneLow||!wt||rs<200)return;   // porters empty the yard into site stacks, so count those too
  const q=agents.filter(a=>a.job==='quarrier').length,m=agents.filter(a=>a.job==='mason').length;if(q+m>=2+bldN()/3)return;
  const job=(ST.rough<24&&q<=m*2)?'quarrier':'mason';
  const po=agents.filter(a=>a.job==='porter'),bl=agents.filter(a=>a.cls==='worker'&&!a.job&&!a.tgTo&&safeNow(a));
  const a=(po.length>=2?po:bl.length>=4?bl:[]).filter(x=>!x.hurt&&!x.pier&&!x.captain&&!x.shanty&&!x.gs&&!(x.carry&&x.carry.visible)).pop();if(!a)return;
  if(a.lot){const i=a.lot.builders.indexOf(a);if(i>=0)a.lot.builders.splice(i,1)}
  a.job=job;a.title=job[0].toUpperCase()+job.slice(1);a.st='idle';a.lot=null;a.bag=null;a.n=0;a.res=null;a.L=null;a.t=0;a.swing=0;a.path=[];if(a.carry)a.carry.visible=false;S.stone++;
  say(`Day ${day}: the stone yard is empty and the sites are waiting, so ${a.name} goes to work as a ${job}.`)}
 const pop_=()=>agents.length,jn=j=>agents.filter(a=>a.job===j).length;
 const beamLow=()=>ST.beam<200+pop_()*3;
 const needSawyer=()=>beamLow()&&ST.log>=4&&jn('sawyer')*2<jn('cutter');
 // the trade a newcomer takes when hmWorker's own needs are met: whatever chain is shortest
 function trade(fb){const p=pop_(),q=jn('quarrier'),m=jn('mason'),cu=jn('cutter'),sw=jn('sawyer'),f=jn('farmer'),bk=jn('baker');
  if(beamLow()){if(ST.log<20&&cu<=sw*2+1)return'cutter';if(sw*2<cu+1)return'sawyer';return'cutter'}
  if(ST.bread<p*3){if(f<=bk*2)return'farmer';return'baker'}
  if(!stoneRich()){if(ST.rough<24&&q<=m*2)return'quarrier';return'mason'}
  if(fb==='quarrier'||fb==='mason')return null;   // stone is plentiful: join the builders instead
  return fb}
 // a stocked yard: plenty of dressed stone and beams that only builders can turn into houses
 const idleStock=()=>stock()>=CFG.idleStone&&ST.beam>=CFG.idleBeam;
 // dawn 5: timber is short while a crew waits for beams: a quarrier (stone plentiful) or spare porter goes to the sawpit or the woods
 function woodHands(){let av=ST.beam,wt=0;for(const L of open()){av+=L.bm||0;if(L.wait==='bm'&&L.builders.length)wt++}if(av>=CFG.woodLow||!wt)return;
  const cu=jn('cutter'),sw=jn('sawyer');const job=ST.log<10&&cu<=sw*2+1?'cutter':'sawyer';
  const qs=stoneRich()?agents.filter(a=>a.job==='quarrier'):[],po=agents.filter(a=>a.job==='porter');
  const a=(qs.length>1?qs:po.length>=2?po:[]).filter(x=>!x.hurt&&!x.pier&&!x.captain&&!x.shanty&&!x.gs&&!(x.carry&&x.carry.visible)).pop();if(!a)return;
  a.job=job;a.title=job[0].toUpperCase()+job.slice(1);a.st='idle';a.bag=null;a.n=0;a.res=null;a.L=null;a.t=0;a.swing=0;a.path=[];if(a.carry)a.carry.visible=false;S.wood++;
  say(`Day ${day}: the sites are waiting for timber, so ${a.name} goes to work as a ${job}.`)}
 // dawn 6: far more dressed stone than the sites can use: one spare quarrier a dawn joins the builders (any time, not only when beds are short)
 function stoneGlut(){if(stock()<CFG.glutStone)return;const lim=2+agents.length/40;
  const q=agents.filter(a=>a.job==='quarrier'),m=agents.filter(a=>a.job==='mason');const list=q.length>lim?q:m.length>lim?m:null;if(!list)return;
  const a=list.filter(x=>!x.hurt&&!(x.carry&&x.carry.visible)&&!x.path.length).pop();if(!a)return;const was=a.job;
  a.job=null;a.title='Builder';a.st='idle';a.lot=null;a.bag=null;a.n=0;a.res=null;a.L=null;a.t=0;a.swing=0;if(a.carry)a.carry.visible=false;S.retasked++;
  say(`Day ${day}: the stone yards are overflowing, so ${a.name} ${was==='mason'?'puts down the chisel':'lays down the pick'} and joins the builders.`)}
 // (#177) the founder's share: the Crown pays the player a small share as the town grows. A dawn stipend per townsperson and a fee for each finished home,
 // scaled by the difficulty valve (Gentle 1, Standard .9, Hard .8 from econtune), paid only while the Chest stays above its relief line. Money moves only through pay().
 const valve=()=>{try{const B=window.__EBAL;return B&&B.cfg&&B.cfg.diff?(B.cfg.diff[B.diff()]||{valve:1}).valve:1}catch(e){return 1}};
 // taper: full share while the purse is under taperAt dr, then it eases off as (taperAt/purse)^taperPow so the purse is about 1,000 dr at day 100 on the Relaxed day and a rich late game grows gently
 const taper=()=>{try{const p=EC.player.v/DR;return p<=CFG.taperAt?1:Math.max(.1,Math.pow(CFG.taperAt/p,CFG.taperPow))}catch(e){return 1}};
 const chestOk=n=>{try{return EC.chest.v-n>3*ecPayroll()*DR}catch(e){return false}};
 function share(n,why){if(!CFG.share||typeof EC==='undefined'||!EC||!EC.player)return 0;n=Math.round(n*valve()*taper()*DR);if(n<1||!chestOk(n))return 0;const g=pay(EC.chest,EC.player,n,why,1)||0;S.shareDr+=g/DR;return g}
 function stipend(){const p=agents.filter(a=>!a.kid).length;share(CFG.stipend*p,"Founder's share")}
 function homeDone(L){if(!lots.seeded||!L||L.kind!=='hall'||!L.done)return;const g=share(CFG.homeFee,"Founder's share: "+(L.name||'a new home'));
  if(g>0)say(`Day ${day}: <b>${L.name}</b> is finished. The Crown sends you ${Math.round(g/DR)} dr, your founder's share.`)}
 // (#170) the "Five hundred" and "A thousand people" goals follow the size this PC can carry smoothly: the top goal is perfguard's soft cap
 // at the best cap this machine has reached (300 at first, up to about 1,100), and the middle goal sits a third of the way from 250 to it. Goals never move down.
 const W1=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'],
  W10=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
 function words(n){if(n>=1000)return n===1000?'a thousand':(n%1000?words(1000)+' and '+words(n%1000):'');const h=Math.floor(n/100),r=n%100;
  let t=r<20?W1[r]:W10[Math.floor(r/10)]+(r%10?'-'+W1[r%10]:'');return(h?(h===1?'a hundred':W1[h]+' hundred')+(t?' and ':''):'')+t}
 const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
 const gT={top:0,mid:0};
 function goals(){try{if(typeof MILE==='undefined'||!MILE.BYID||!window.OORT_PG)return;const PG=OORT_PG.PG,best=Math.max(PG.capBest||1,PG.capK||1);
  let top=Math.min(1000,Math.round(PG.popSoft*best/50)*50);top=Math.max(top,300);const mid=Math.min(500,Math.round((250+(top-250)/3)/10)*10);
  if(top<=gT.top&&mid<=gT.mid)return;gT.top=Math.max(gT.top,top);gT.mid=Math.max(gT.mid,mid);
  const a=MILE.BYID['pop.500'],b=MILE.BYID['pop.1000'];for(const d of[a,b])if(d&&!d.tg0)d.tg0={title:d.title,say:d.say};
  if(a&&!MILE.S().done[a.id]){const n=gT.mid,w=cap1(words(n));a.when=s=>s.pop>=n;Object.assign(a,a.tg0);if(n!==500){a.title=w;a.say=[`${w} people. Whole streets you have never walked.`,`${w}. The town no longer needs you to know it.`]}}
  if(b&&!MILE.S().done[b.id]){const n=gT.top,w=cap1(words(n));b.when=s=>s.pop>=n;Object.assign(b,b.tg0);if(n!==1000){b.title=w+' people';b.say=[`${w} people walk Oort. Whoever walks into the Diviners' Gate now arrives at a city.`,`${w}. The river has company.`]}}
 }catch(e){console.warn('towngrow goals',e)}}
 function dawn(){try{if(!lots.seeded)return;goals();stipend();stoneHands();woodHands();stoneGlut();if(!short())return;rebalance();retask();subscribe()}catch(e){console.warn('towngrow dawn',e)}}
 function install(){
  // 2a. a house gaining a storey keeps its beds: count it as built until its new storey is done
  if(typeof EF!=='undefined'&&EF.bl&&!EF.bl.tgw){const bl0=EF.bl;EF.bl=function(){let n=bl0();for(const L of lots)if(L.tallUp&&!L.done&&!(L.ps&&L.ps.length&&L.n/L.ps.length>=EF.half))n++;return n};EF.bl.tgw=1}
  OORT.on('dawn','towngrow',dawn,{order:68});goals();
  // the founder's fee for each finished home (and each finished storey)
  if(typeof complete==='function'&&!complete.tgw){const c0=complete;complete=function(L,a,all){const was=L&&L.done;const r=c0(L,a,all);try{if(!was&&!all)homeDone(L)}catch(e){}return r};complete.tgw=1}
  // outermost bTick wrapper: a builder told to move to a home switches at the first safe moment
  if(typeof bTick==='function'&&!bTick.tgw){const b0=bTick;bTick=function(a,dt){if(a.tgTo&&safeNow(a))moveNow(a);return b0(a,dt)};bTick.tgw=1}
 }
 return{CFG,S,goals,words,gT,install,short,stoneRich,trade,needSawyer,idleStock,wantBuilder,homeNeed,pw,home:isHome,cap,rebalance,retask}})();
window.__TGW=TGW;
if(lots.seeded)TGW.install();else OORT.sub('world.seeded',()=>TGW.install());   // this block sits after the world.seeded emit in the built page
"""
_m='// ---------- seed the city ----------';_i=s.rindex(_m)
s=s[:_i]+_TGW_JS+"\n"+s[_i:]
