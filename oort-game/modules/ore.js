// ---------- quarry ore, smelting and tool wear (Design: Blacksmith and Working Resource Sites v1.1, section 13; every number is a tuning guess) ----------
// One self-contained module, wired only through OORT.on / OORT.handle / OORT.filter / OORT.sub (see ore.ADOPT.md). It adds:
//  veins   finite iron and copper veins at the quarry, seeded from the 'ore' stream (richness R, a roll on every quarry bench cut)
//  miners  a quarrier sub-role (a.miner) that cuts ore and carries it to the Bloomery ore bay
//  clamp   a charcoal clamp tended by a cutter sub-role (a.collier)
//  bloomery a foundational building, chosen by a seeded chance (16.2b) or forced by the 8-day stall guard, then raised from bricks and planks
//  smelting one furnace burns a full game day: 3 ore + 2 charcoal + 0.1 flux block -> 1 bar; copper 3 ore + 1 charcoal -> 1 ingot; scrap re-smelts
//  forge   the smith's existing tools (smith.js) draw bars from the bar yard first and imports second (never a dead end)
//  wear    tool life, wear, breakage, scrap and the tool-less 0.5x rule through the work.time filter
// No day-number triggers: everything fires from stock, state and the seeded streams. Shareable build: procedural meshes only; the private pack adds quarry.ore.* models.
const OC={BASKET:1.4,CUT:9.5,RATE_BRONZE:.6,SMELT:12,SMELT_ORE:36,ORE_PER_BAR:3,CHAR_PER_BAR:2,FLUX_PER_BAR:.1,CU_ORE:3,CU_CHAR:1,
 BENCH:500,CAP_VEINS:8,VEIN_MAX:5,STONE_COVER:1,BAR_IMPORT:3.6,BAR_BASE:3,BUILD_DAYS:8,BRICKS:2400,PLANKS:60,
 LIFE:[20,40,80],SCRAP:[0,.5,.8],WIND:[-1,-.3],POP_STEEL:180,FOUND:{base:.06,step:.05,pity:16},STALL:8,
 PRICE0:{iron:.46,cu:.55,flux:.05,bar:3.4,ingot:2.8,char:.5},LOGP:2.3};
var OR=null,OREX={};
const orS=()=>OORT.rng('ore'),orF=()=>OORT.rng('foundational'),orW=()=>OORT.rng('orewalk');
const orGauss=s=>Math.sqrt(-2*Math.log(Math.max(1e-9,s())))*Math.cos(6.2831853*s());
const orLog=m=>{if(typeof fast==='undefined'||!fast)log(m)};
const orEC=()=>typeof EC!=='undefined'&&EC;
const orQ=()=>agents.filter(a=>a.job==='quarrier');
function orNew(){return{R:1,veins:[],vid:0,bench:0,deep:0,red:0,bay:{iron:0,cu:0},flux:0,char:0,bars:0,ingots:0,scrap:0,
 bl:{state:0,x:0,z:0,ry:0,prog:0,n:0,barsTotal:0,burn:null,today:0,why:'',ext:0},clamp:{built:0,x:0,z:0,burn:0,sacks:0},P:Object.assign({},OC.PRICE0),
 impLog:[],sg:{a:0,b:0,c:0},dry:0,seenMade:0,builtSeen:0,use:3,owed:{ore:0,flux:0,char:0,logs:0},spares:{},vis:0,helpDays:0,made:{iron:0,cu:0}}}
// ---- seeding: richness, the start vein, and every later vein, all from the 'ore' stream ----
const orSlots=[[-9,-13],[-10,-1],[-9.5,9],[-12,15],[-12,-7],[-13,3],[-14,-15],[-14,10]];
function orSpot(s){const free=orSlots.map((p,i)=>({i,x:QW.x+p[0],z:QW.z+p[1]})).filter(c=>!OR.veins.some(v=>Math.hypot(v.x-c.x,v.z-c.z)<7));
 if(!free.length)return null;const k=s.int?s.int(free.length):Math.floor(s()*free.length);return free[k]}
function orSize(s,lo,hi){return Math.round(Math.max(lo,Math.min(hi,Math.exp(Math.log(Math.sqrt(lo*hi))+.4*orGauss(s))))*1)}
function orAddVein(m,size,o){const s=orS(),sp=o&&o.low?orLowest():orSpot(s);if(!sp)return null;const v={id:++OR.vid,m,size,left:size,x:sp.x,z:sp.z,ry:s()*6.28,host:1+Math.floor(s()*3),deep:!!(o&&o.deep),red:!!(o&&o.red),stage:0,stack:0};OR.veins.push(v);return v}
function orLowest(){const c=orSlots.map(p=>({x:QW.x+p[0],z:QW.z+p[1]})).filter(c=>!OR.veins.some(v=>Math.hypot(v.x-c.x,v.z-c.z)<7));if(!c.length)return null;let b=c[0];for(const k of c)if(hAt(k.x,k.z)<hAt(b.x,b.z))b=k;return b}
function orInit(){OR=OR||orNew();if(OR.init)return;OR.init=1;const s=orS();OR.R=+(.5+1.3*s()).toFixed(3);orAddVein('iron',300+Math.round(600*s()),{low:1});OR.bench=Math.floor((ST.mined||0)/OC.BENCH);orEco()}
function orEco(){const E=orEC();if(!E)return;for(const[k,n,v]of[['bloom','Bloomery till',120],['char','Charcoal till',60]])if(!E.till[k]){E.till[k]={n,v:0};pay(E.chest,E.till[k],v*DR,'',1)}}
// new veins come with the cut: each bench advance rolls an iron vein at 0.25R and a copper vein at 0.12R
function orBenches(){const nb=Math.floor((ST.mined||0)/OC.BENCH),s=orS();while(OR.bench<nb){OR.bench++;const a=s(),b=s(),si=orSize(s,400,1200),sc=orSize(s,400,1200);
  if(a<.25*OR.R&&OR.veins.filter(v=>v.left>0).length<OC.CAP_VEINS){if(orAddVein('iron',si))orLog(`Day ${day}: the new bench shows a rust-red streak in the pale rock.`)}
  if(b<.12*OR.R&&OR.veins.filter(v=>v.left>0).length<OC.CAP_VEINS){if(orAddVein('cu',sc))orLog(`Day ${day}: green stains in the fresh cut. Copper, says the quarry gang.`)}}
 // the Deep Seam waits for the first Steel pick; the Red Seam for a Torrent that floods the banks, and only in a town that can use it (state, not a day number)
 if(!OR.deep&&orQ().some(a=>(a.tier|0)>=2)){OR.deep=1;orAddVein('iron',2*orSize(s,400,1200),{deep:1});orLog(`Day ${day}: a Steel pick bites a seam that bronze could not touch. The Deep Seam is open.`)}
 if(!OR.red&&OR.bl.state===3&&OR.bl.barsTotal>=30&&typeof omen!=='undefined'&&step(omen.f)===3){const r=orS();if(r()<.15){OR.red=1;orAddVein('iron',2000+Math.round(1000*r()),{red:1});orLog(`Day ${day}: the flood wash left the Red Seam bare, iron the colour of a sunset.`)}}}
// ---- the Bloomery as a foundational building (16.2b): chance, pity cap, need weight and the 8-day stall guard ----
const orIronPattern=()=>typeof SM!=='undefined'&&SM.arrived&&Object.keys(SM.pat||{}).length>0;
const orImp10=()=>OR.impLog.filter(e=>day-e.d<10).reduce((s,e)=>s+e.n,0);
const orCover=()=>ST.rough/Math.max(8,2*agents.filter(a=>a.job==='mason').length);
function orEligible(){const L=[];if(!(typeof SM!=='undefined'&&SM.arrived))L.push('smith');if(!(orIronPattern()||orImp10()>=15))L.push('pattern or imports');if(!OR.veins.some(v=>v.m==='iron'&&v.left>0))L.push('vein');if(orCover()<OC.STONE_COVER)L.push('stone cover');return L}
function orForced(){const g=OR.sg;return g.a>=OC.STALL||g.b>=OC.STALL||g.c>=OC.STALL||(day>=8&&OR.impLog.filter(e=>day-e.d<8&&e.n>0).length>=6)}
function orGuard(){const have=OR.bars>=1,want=typeof smNext==='function'&&!!smNext(),worn=agents.some(a=>a.brk&&(a.tier|0)>=1);
 OR.sg.a=want&&!have?OR.sg.a+1:0;OR.sg.c=worn&&!have?OR.sg.c+1:0;OR.sg.b=OR.impLog.some(e=>e.d===day-1&&e.n>0)?OR.sg.b+1:0}
function orFoundation(){const B=OR.bl;OR.cand=null;if(B.state)return;orGuard();const miss=orEligible(),forced=orForced()&&!miss.includes('stone cover')&&!miss.includes('vein');B.why=miss.length?'waiting for '+miss.join(', '):'eligible';
 if(miss.length&&!forced)return;
 OR.cand={id:'bloomery',need:1+Math.min(1,orImp10()/15),forced};
 if(B.ext||typeof FOUND!=='undefined')return;                     // src/found.js (the shared 16.2b roll) owns the roll; it starts forced candidates at dawn
 const f=OC.FOUND;B.n++;const need=1+Math.min(1,orImp10()/15),p=Math.min(1,(f.base+f.step*B.n)*need);
 if(forced||B.n>=f.pity||orF()()<p)orSite(forced?'the stall guard':'the town needed it')}
function orSite(why){const B=OR.bl,s=orF(),a={x:QW.x,z:QW.z},b={x:MY.x,z:MY.z},C=orCentroid();let best=null;
 for(let k=0;k<14;k++){const t=.2+.35*s(),side=s()<.5?-1:1,off=side*(9+7*s()),dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),x=a.x+dx*t-dz/L*off,z=a.z+dz*t+dx/L*off;
  let sl=0;for(const[ox,oz]of[[6,6],[-6,6],[6,-6],[-6,-6]])sl=Math.max(sl,Math.abs(hAt(x+ox,z+oz)-hAt(x,z)));let pen=sl*2;
  for(const l of lots||[])if(l&&l.x!=null&&Math.hypot(l.x-x,l.z-z)<18)pen+=10;pen-=((x-C.x)*OC.WIND[0]+(z-C.z)*OC.WIND[1])*.02;if(!best||pen<best.pen)best={x,z,pen}}
 B.how=why;B.x=best.x;B.z=best.z;B.ry=Math.atan2(MY.x-B.x,MY.z-B.z);B.state=2;B.prog=0;orLog(`Day ${day}: ${why==='the stall guard'?'with iron coming in by cart every day':'with a vein in the quarry and a smith who wants it'}, the Steward calls for a Bloomery beside the quarry track.`);orVis()}
function orCentroid(){const L=(lots||[]).filter(l=>l&&l.x!=null);if(!L.length)return{x:0,z:0};return{x:L.reduce((s,l)=>s+l.x,0)/L.length,z:L.reduce((s,l)=>s+l.z,0)/L.length}}
// raised from bricks and planks, about 8 build days when the yards keep up; the Hearth Fund pays the yards
function orRaise(){const B=OR.bl;if(B.state!==2)return;const E=orEC(),bk=OC.BRICKS/OC.BUILD_DAYS,pl=OC.PLANKS/OC.BUILD_DAYS;
 if(ST.ashlar>=bk+300&&ST.beam>=pl+40){ST.ashlar-=bk;ST.beam-=pl;if(E){pay(E.hearth,E.till.yard,bk*E.P.brick*DR,'Bloomery bricks',1);pay(E.hearth,E.till.sawpit,pl*E.P.beam*DR,'Bloomery planks',1)}B.prog+=1/OC.BUILD_DAYS;B.stalled=0}else B.stalled=(B.stalled||0)+1;
 if(B.prog>=1){B.prog=1;B.state=3;for(const v of OR.veins){OR.bay[v.m]+=v.stack;v.stack=0}orLog(`Day ${day}: the Bloomery is lit. Iron comes out of the quarry now.`);if(typeof tone==='function'&&!fast)tone(262,.7,.08)}
 orVis()}
// ---- charcoal clamp: a small fixture, burns logs (and sawpit offcuts) into sacks ----
function orClamp(){const C=OR.clamp,B=OR.bl;if(!C.built&&(B.state>=1||ST.log>=40)){const x=QW.x+16+orW()()*4,z=QW.z+20+orW()()*4;C.x=B.state?B.x+7:x;C.z=B.state?B.z-6:z;C.built=1;orLog(`Day ${day}: a charcoal clamp smokes beside the grove track.`);orVis()}
 if(!C.built)return;const col=agents.find(a=>a.collier&&a.job==='cutter');if(!col)return;const planks=ST.beam>=40,off=1.5*agents.filter(a=>a.job==='sawyer').length;
 const room=OR.char<Math.max(40,24*OR.use);const logs=planks&&room?Math.max(0,Math.min(12,ST.log-8)):0;ST.log-=logs;if(logs>0)OR.owed.logs+=logs;const sacks=room?3*(logs+off):0;OR.char+=sacks;C.sacks=sacks;C.burn=sacks>0?1:0}
// ---- staffing: miners (cap 25% of quarriers, one if fewer than 12), smelter, stoker, collier ----
// sub-role flags belong to a trade: a worker who changes job drops them (QA 26 Nov: 19 farmers still carried the collier flag by day 160)
const OR_ROLE={miner:'quarrier',smelter:'mason',stoker:'porter',collier:'cutter'};
function orStale(){for(const a of agents)for(const f in OR_ROLE)if(a[f]&&a.job!==OR_ROLE[f]&&!(f==='miner'&&a.helper)){a[f]=0}}
function orStaff(){orStale();const B=OR.bl,Q=orQ(),cap=Math.max(B.state?1:0,Q.length<12?1:Math.floor(Q.length*.25))+(OR.helpDays>0?1:0);
 const live=OR.veins.filter(v=>v.left>0&&(!v.deep||Q.some(a=>(a.tier|0)>=2)));let want=0;
 if(B.state>=1&&live.length&&orCover()>=OC.STONE_COVER){const days=OR.bay.iron/Math.max(3,OR.use*OC.ORE_PER_BAR);want=days<5?Math.min(cap,Math.max(1,Q.filter(a=>a.miner).length+1)):days>10?Math.max(0,Q.filter(a=>a.miner).length-1):Q.filter(a=>a.miner).length;want=Math.min(want,cap,live.length*2)}
 const ms=Q.filter(a=>a.miner&&!a.helper);while(ms.length>want){const a=ms.pop();a.miner=0;a.st='idle';a.t=0;if(a.carry)a.carry.visible=false}
 for(const a of Q)if(ms.length<want&&!a.miner&&a.st!=='haul'){a.miner=1;ms.push(a);a.st='idle';a.t=0}
 // a sub-role never takes the last plain worker of a trade: with one mason the town's stone dressing stops (QA 26 Nov: the town stalled)
 const role=(flag,job,on)=>{const J=agents.filter(a=>a.job===job),A=J.filter(a=>a[flag]),free=J.filter(a=>!a.miner&&!a.smelter&&!a.stoker&&!a.collier);
  if(on&&!A.length&&free.length>=2){const c=free[0];c[flag]=1;c.st='idle';c.t=0}else if(A.length&&(!on||!free.length))for(const a of A){a[flag]=0;a.st='idle';a.t=0}};
 role('smelter','mason',B.state===3);role('stoker','porter',B.state===3);role('collier','cutter',!!OR.clamp.built);
 for(const a of agents)if(a.helper&&--a.helpT<=0){a.helper=0;a.miner=0;a.st='idle'}}
// the 4-day dry rule: stoker and smelter help at the face and the steward moves one quarrier to mining for 2 days
function orDryRule(){const B=OR.bl;if(B.state!==3)return;OR.dry=OR.bay.iron<OC.ORE_PER_BAR&&!OR.veins.some(v=>v.stack>0)?OR.dry+1:0;if(OR.dry>=4&&!OR.helpDays){OR.helpDays=2;for(const a of agents)if(a.smelter||a.stoker){a.helper=1;a.helpT=2;a.miner=1;a.st='idle'}orLog(`Day ${day}: the bay is dry. The smelter and stoker walk up to the face to help the miners.`)}else if(OR.helpDays>0)OR.helpDays--}
// ---- the furnace: the batch started at dawn burns through the day and the pallet is drawn the next morning ----
function orSmelt(){const B=OR.bl;if(B.state!==3)return;const b=B.burn;if(b){OR.bars+=b.bars;OR.ingots+=b.ing;B.barsTotal+=b.bars;B.today=b.bars;OR.made.iron+=b.bars;OR.made.cu+=b.ing;B.burn=null;if(b.bars+b.ing>0)orLog(`Day ${day}: ${b.bars} iron bars${b.ing?' and '+b.ing+' copper ingots':''} are drawn from the Bloomery.`)}
 // inputs: scrap is re-smelted bar for bar with no ore, local ore fills the rest of the 12 bars
 const room=Math.max(0,Math.ceil(Math.max(OC.SMELT,8*OR.use)-OR.bars)),cap=Math.min(OC.SMELT,room),sc=Math.min(cap,Math.floor(OR.scrap)),oreBars=Math.min(cap-sc,Math.floor(OR.bay.iron/OC.ORE_PER_BAR));let bars=sc+oreBars;
 const fluxNeed=bars*OC.FLUX_PER_BAR;if(OR.flux<fluxNeed){const take=Math.min(Math.ceil(fluxNeed-OR.flux),Math.floor(ST.rough));ST.rough-=take;OR.owed.flux+=take;OR.flux+=take}
 bars=Math.min(bars,Math.floor(OR.flux/OC.FLUX_PER_BAR+1e-9));const charBars=Math.min(bars,Math.floor(OR.char/OC.CHAR_PER_BAR));B.lim=bars>charBars?'Waiting for charcoal':!bars&&OR.bay.iron<OC.ORE_PER_BAR?'Waiting for ore':OR.flux<fluxNeed?'Waiting for flux':'';bars=charBars;
 const fromScrap=Math.min(sc,bars);OR.scrap-=fromScrap;OR.bay.iron-=(bars-fromScrap)*OC.ORE_PER_BAR;OR.char-=bars*OC.CHAR_PER_BAR;OR.flux-=bars*OC.FLUX_PER_BAR;OR.owed.ore+=(bars-fromScrap)*OC.ORE_PER_BAR;
 let ing=0;if(B.state===3&&B.barsTotal>=10){ing=Math.min(OC.SMELT,Math.floor(OR.bay.cu/OC.CU_ORE),Math.floor(OR.char/OC.CU_CHAR));OR.bay.cu-=ing*OC.CU_ORE;OR.char-=ing*OC.CU_CHAR;OR.owed.ore+=ing*OC.CU_ORE}
 if(bars+ing>0)B.burn={bars,ing,start:day};}
// ---- the forge reads local bars first and imports second; the smith's tools themselves stay in smith.js ----
function orForge(){if(typeof SM==='undefined')return;const n=(SM.made|0)-OR.seenMade;if(n<=0){OR.seenMade=SM.made|0;return}OR.seenMade=SM.made|0;const E=orEC();let imp=0;
 for(let i=0;i<n;i++){let use=1;if(OR.bars>=use){OR.bars-=use;if(E&&SM.a&&E.till.bloom)pay(SM.a,E.till.bloom,OR.P.bar*DR,'iron bar')}else{imp++;if(E&&SM.a)sink(SM.a,Math.min(OC.BAR_IMPORT,OR.P.bar*1.2)*DR)}
  const c=Math.min(OR.char,OC.CHAR_PER_BAR);OR.char-=c;if(E&&c&&E.till.char&&SM.a)pay(SM.a,E.till.char,c*OR.P.char*DR,'charcoal')}
 OR.use=.7*OR.use+.3*n;if(imp){OR.impLog.push({d:day,n:imp});OR.impLog=OR.impLog.filter(e=>day-e.d<12)}}
OREX.ironwork=function(bars){if(OR.bars>=bars){OR.bars-=bars;return'local'}OR.impLog.push({d:day,n:bars});return'import'};
OREX.steelGate=()=>!!OR&&OR.bl.state===3&&agents.length>=OC.POP_STEEL&&typeof SM!=='undefined'&&!!SM.arrived;
// ---- tool wear, breakage, scrap, spares and the tool-less rule (13.5) ----
const orTradeJobs=['quarrier','mason','cutter','sawyer','farmer'];
function orWear(){const E=orEC();for(const a of agents){if(!orTradeJobs.includes(a.job))continue;const t=a.tier|0,life=OC.LIFE[t];if(!a.brk){a.wd=(a.wd||0)+(a.st&&a.st!=='idle'?1:.4);
  if(a.wd>=2*life){a.brk=1;OR.scrap+=OC.SCRAP[t];if(typeof PL!=='undefined'&&Math.hypot(PL.x-a.x,PL.z-a.z)<60)orLog(`Day ${day}: ${a.name||'a worker'}'s ${['bronze','iron','steel'][t]} tool splits at the head and goes back to Nasir for scrap.`)}}
  if(a.brk){const T=E&&E.till[({quarrier:'quarry',mason:'yard',cutter:'sawpit',sawyer:'sawpit',farmer:'bakery'})[a.job]],price=((typeof TLINE!=='undefined'&&TLINE[a.job]?TLINE[a.job][2]:30)*(t>1?2.5:1))*DR;
   const spare=OR.spares[a.job]||0,pool=Math.floor(agents.filter(b=>b.job===a.job).length/6),can=T&&T.v>=8*(BAND[a.job]||6)*DR&&typeof SM!=='undefined'&&SM.a;
   if(can){let cost=price;if(t===0){if(OR.ingots>=1){OR.ingots--;cost=6*DR}}else if(OR.bars>=1)OR.bars--;else sink(SM.a,Math.min(OC.BAR_IMPORT,OR.P.bar*1.2)*DR);pay(T,SM.a,cost,'replacement tool');a.brk=0;a.wd=0}
   else if(t===0&&spare<pool&&!a.spare){OR.spares[a.job]=spare+1;a.spare=1;a.brk=0;a.wd=life}}}}
// work.time filter: worn tools cost 10 percent, broken ones with no spare run at 0.5x
OORT.filter('work.time','ore-wear',(t,a)=>{if(a.brk)return t/.5;const l=OC.LIFE[a.tier|0];return a.wd>=l?t/.9:t},{order:60});
OREX.trowelM=a=>a&&a.trow?1.2:1;
// ---- prices: cost-plus on first listing, then cover-driven inside the 0.75 to 1.5 clamp and the 4 percent daily step cap (13.6) ----
function orPrices(){const P=OR.P,step4=(k,tgt)=>{P[k]=+Math.min(Math.max(tgt,P[k]*.96),P[k]*1.04).toFixed(3)};const cov=(have,use,days)=>Math.min(1.5,Math.max(.75,Math.pow(Math.max(.05,have/Math.max(1e-6,use*days)),-.35)));
 const cost=3*P.iron+2*P.char+OC.FLUX_PER_BAR*P.flux*10+1.25-.4,mBar=cov(OR.bars,OR.use,8);step4('bar',Math.min(OC.BAR_IMPORT,cost*mBar));step4('iron',OC.PRICE0.iron*cov(OR.bay.iron,OR.use*3,5));step4('cu',OC.PRICE0.cu*cov(OR.bay.cu,1,5));
 step4('ingot',OC.PRICE0.ingot*cov(OR.ingots,1,8));step4('char',OC.PRICE0.char*cov(OR.char,OR.use*2,6));step4('flux',OC.PRICE0.flux)}
// ---- money: miners earn 1 dr extra for dark close work; the Bloomery till pays the quarry, yards and charcoal till for what it takes ----
function orPay(){const E=orEC();if(!E||!E.till.bloom)return;const w=OR.owed,T=E.till;for(const a of agents)if(a.miner&&!a.helper)pay(T.quarry,a,DR,'',1);
 pay(T.bloom,T.quarry,(w.ore*OR.P.iron+w.flux*OR.P.flux)*DR,'ore and flux',1);pay(T.char,T.sawpit,w.logs*OC.LOGP*DR,'logs',1);w.ore=w.flux=w.logs=0;
 // iron works and charcoal sales settle between the tills; a till in debt is lent to by the Crown at payday, as for the food and stone tills
 const hold=T.bloom.v;if(hold>400*DR)pay(T.bloom,E.chest,(hold-400*DR)*.25,'Bloomery dues')}
// ---- builders and small iron sinks: trowels to the crew on the newest site, hinges and nails per building ----
function orBuilders(){const E=orEC();const nb=Math.max(0,(typeof built==='number'?built:0)-OR.builtSeen);OR.builtSeen=typeof built==='number'?built:OR.builtSeen;if(nb)OREX.ironwork(nb*.55,'hinges and nails');
 if(OR.bars>=2)for(const a of agents)if(a.cls==='worker'&&a.job==='builder'&&!a.trow&&a.lot&&OR.bars>=1){a.trow=1;OR.bars--;break}}
// ---- visuals: procedural veins and Bloomery for the shareable build; quarry.ore.* models in the private pack ----
const orCol={iron:0xa4552e,cu:0x4a9a82,host:0x8c857b};
const orStage=v=>Math.min(4,Math.floor(5*(1-v.left/v.size)));
function orVeinGroup(v){const g=new THREE.Group(),sc=[1,.78,.58,.4,.24][v.gs|0],host=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25,0),new THREE.MeshLambertMaterial({color:orCol.host}));host.scale.set(1.3*sc+.25,.9*sc+.2,1.1*sc+.25);host.position.y=.55*sc;g.add(host);
 const nug=new THREE.MeshLambertMaterial({color:orCol[v.m]}),n=[9,7,5,3,1][v.gs|0];for(let k=0;k<n;k++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.16+.05*(k%3),0),nug),a=k*2.39+v.id;m.position.set(Math.cos(a)*.9*sc,.5*sc+.3*Math.sin(k*1.7)+.2,Math.sin(a)*.8*sc);g.add(m)}return g}
function orVeinMesh(v){if(typeof THREE==='undefined'||typeof scene==='undefined')return;const st=orStage(v);if(v.g&&v.gs===st&&!v.dirty)return;const was=v.gs==null?0:v.gs;v.gs=st;v.dirty=0;
 if(v.g){scene.remove(v.g);v.g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 const place=g=>{g.position.set(v.x,hAt(v.x,v.z)-.2,v.z);g.rotation.y=v.ry;v.g=g;scene.add(g)};
 if(typeof PK!=='undefined'&&PK.ok&&typeof pkGet==='function'){const my=v.id;pkGet(`quarry.ore.${v.m==='cu'?'copper':'iron'}.s${st}`).then(m=>{if(!m||v.gs!==st)return;if(v.g)scene.remove(v.g);m.scale.setScalar(1.25);place(m)}).catch(()=>{});if(!v.g)place(orVeinGroup(v))}
 else place(orVeinGroup(v));
 if(st!==was&&typeof wsChip==='function'){wsChip(v.x,hAt(v.x,v.z)+1,v.z,orCol[v.m],14,2.4);if(OR.vis&&st>0)orChunk(v)}}
function orChunk(v){const k=1+(v.id+v.gs)%3,x=v.x+(k-2)*1.4,z=v.z+1.6+k*.3,c=()=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.28,.2,.24),new THREE.MeshLambertMaterial({color:orCol[v.m]}));return m};
 const put1=m=>{m.position.set(x,hAt(x,z)+.1,z);m.rotation.y=k*1.9;scene.add(m)};if(typeof PK!=='undefined'&&PK.ok&&typeof pkGet==='function')pkGet(`quarry.orechunk.${v.m==='cu'?'copper':'iron'}.${k}`).then(m=>m?put1(m):put1(c())).catch(()=>put1(c()));else put1(c())}
function orBoxes(g,parts){for(const[w,h,d,x,y,z,col,s]of parts){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col}));m.position.set(x,y,z);m.userData.s=s;g.add(m)}}
function orBloomGroup(){const g=new THREE.Group();let M=null;if(typeof OortModels!=='undefined'&&OortModels.build&&OortModels.toThree)try{M=OortModels.toThree(THREE,OortModels.build('BLOOMERY',{seed:OORT.rng.seed|0}))}catch(e){M=null}
 if(M){M.userData.s=.5;M.scale.setScalar(1.6);g.add(M)}
 else orBoxes(g,[[7,.2,6,0,.1,0,0x6d6458,0],[2.6,4.6,2.6,-1.5,2.4,-.5,0x8a5a44,.45],[1.6,1.2,1.6,-1.5,5.2,-.5,0x6b3f2e,.6],[3.2,2,2.4,2.3,1.1,-.8,0x9a8466,.7],[2.4,.8,1.8,1.5,.45,2.2,0x5a5148,.8],[1.8,.8,1.8,-3.2,.45,2.2,0x6d6458,.85],[1.4,2,1.4,-2.6,1,1.6,0x7a4a38,.95]]);
 // scaffold while it is built: lashed poles and a plank deck (polish pass, QA-UGLY.md; was a see-through brown slab)
 g.sc=new THREE.Group();{const tm=new THREE.MeshLambertMaterial({color:0x8a6a47}),pm=new THREE.MeshLambertMaterial({color:0x9c7a52}),pole=new THREE.CylinderGeometry(.07,.08,4.2,6),pl=new THREE.BoxGeometry(.3,.06,6.2);
  for(const x of[-3.6,0,3.6])for(const z of[-3.1,3.1]){const m=new THREE.Mesh(pole,tm);m.position.set(x,2.1,z);m.rotation.z=(x?.03:-.02);g.sc.add(m)}
  for(let k=0;k<20;k++){const m=new THREE.Mesh(pl,pm);m.position.set(-3.6+.37*k+.18,3,0);m.rotation.y=(k%3-1)*.012;g.sc.add(m)}
  for(const z of[-3.1,3.1]){const r=new THREE.Mesh(new THREE.BoxGeometry(7.4,.1,.1),tm);r.position.set(0,3.9,z);g.sc.add(r)}}
 g.add(g.sc);
 g.glow=new THREE.Mesh(new THREE.BoxGeometry(.9,.7,.12),new THREE.MeshBasicMaterial({color:0xff7a2a}));g.glow.position.set(-1.5,.9,.85);g.add(g.glow);return g}
function orVis(){if(typeof THREE==='undefined'||typeof scene==='undefined'||(typeof fast!=='undefined'&&fast))return;const B=OR.bl;OR.vis=1;for(const v of OR.veins)orVeinMesh(v);
 if(B.state>=2&&!OR.bg){OR.bg=orBloomGroup();OR.bg.position.set(B.x,hAt(B.x,B.z),B.z);OR.bg.rotation.y=B.ry;scene.add(OR.bg);if(typeof wsBoard==='function')OR.board=wsBoard(B.x+5,B.z+5,'The Bloomery')}
 if(OR.bg){const p=B.prog;OR.bg.children.forEach(o=>{if(o.userData.s!=null)o.visible=p>=o.userData.s});OR.bg.sc.visible=B.state<3;OR.bg.glow.visible=B.state===3}
 if(OR.clamp.built&&!OR.cm){const C=OR.clamp,m=new THREE.Mesh(new THREE.SphereGeometry(1.4,8,6,0,6.283,0,1.5),new THREE.MeshLambertMaterial({color:0x4a3a2c}));m.position.set(C.x,hAt(C.x,C.z),C.z);m.scale.y=.7;scene.add(m);OR.cm=m}}
function orFrame(dt){if(!OR||!OR.vis)return;const B=OR.bl,t=nowT/1000;if(OR.bg&&B.state===3){const g=OR.bg.glow,on=B.burn?1:.12;g.material.color.setHex(0xff6a1a).multiplyScalar((.55+.2*Math.sin(t*3.3))*on+.25*on);
  if(B.burn&&typeof wsChip==='function'&&(OR.sp=(OR.sp||0)-dt)<=0){OR.sp=.9;if(Math.hypot(B.x-PL.x,B.z-PL.z)<45)wsChip(B.x-1.5,hAt(B.x,B.z)+5.6,B.z-.5,0xffb347,3,1.6)}}
 if(OR.cm&&OR.clamp.burn&&typeof wsChip==='function'&&(OR.sc=(OR.sc||0)-dt)<=0){OR.sc=1.4;if(Math.hypot(OR.clamp.x-PL.x,OR.clamp.z-PL.z)<40)wsChip(OR.clamp.x,hAt(OR.clamp.x,OR.clamp.z)+1.2,OR.clamp.z,0x777777,2,1.2)}
 OR.bt=(OR.bt||0)-dt;if(OR.bt>0)return;OR.bt=1;if(OR.board&&Math.hypot(OR.board.x-PL.x,OR.board.z-PL.z)<50)wsDraw(OR.board,orCard('bloom'));
 const v=orNearest(PL.x,PL.z,22);if(v&&typeof wsBoard==='function'){if(!OR.vb)OR.vb=wsBoard(v.x,v.z,'Vein');OR.vb.s.position.set(v.x+2,hAt(v.x,v.z)+3,v.z);OR.vb.x=v.x;OR.vb.z=v.z;OR.vb.s.visible=true;wsDraw(OR.vb,orCard('vein',v))}else if(OR.vb)OR.vb.s.visible=false}
function orNearest(x,z,r){let b=null,d=r;for(const v of OR.veins){const k=Math.hypot(v.x-x,v.z-z);if(k<d){d=k;b=v}}return b}
// ---- hover cards and chain readout (13.9): plain text lines for wsDraw or the hover system ----
function orCard(kind,v){const B=OR.bl,f=n=>Math.round(n).toLocaleString('en');
 if(kind==='vein'){const m=agents.filter(a=>a.miner).length,l=Math.max(0,Math.round(v.left/10)*10);return[(v.m==='cu'?'Copper':'Iron')+(v.deep?' (Deep Seam)':v.red?' (Red Seam)':'')+' vein','About '+f(l)+' ore left',`${m} miner${m===1?'':'s'}, 21 a day each`,'Stage s'+orStage(v)+' of 4']}
 const lim=B.state<3?`Raising: ${Math.round(B.prog*100)} percent`+(B.stalled?' (waiting for bricks or planks)':''):B.lim||(B.burn?'Furnace burning':'Idle');
 return['Ore '+f(OR.bay.iron)+', copper '+f(OR.bay.cu),'Charcoal '+f(OR.char)+', flux '+f(OR.flux),`Bars ${f(OR.bars)} (${f(B.today)} drawn today)`,lim]}
OREX.card=(kind,v)=>OR?orCard(kind,v):[];OREX.cardAt=(x,z)=>{if(!OR)return null;const v=orNearest(x,z,4);if(v)return orCard('vein',v).join('. ');const B=OR.bl;if(B.state&&Math.hypot(B.x-x,B.z-z)<8)return orCard('bloom').join('. ');return null};
// the chain view (7.2) wants ribbons ore -> Bloomery -> Smithy -> worker, with the red pulse on the limiting step
OREX.chain=()=>{if(!OR)return null;const B=OR.bl;return{steps:[{id:'mine',label:'Vein to bay',stock:OR.bay.iron+OR.bay.cu,limit:B.lim==='Waiting for ore'},{id:'clamp',label:'Charcoal',stock:OR.char,limit:B.lim==='Waiting for charcoal'},{id:'smelt',label:'Bloomery',stock:OR.bars,limit:false},{id:'forge',label:'Forge',stock:OR.bars,limit:B.state===3&&OR.bars<1},{id:'issue',label:'Tools in hand',stock:agents.filter(a=>(a.tier|0)>0).length,limit:false}]}};
// ---- agent jobs: miner, smelter, stoker, collier. Same shape as smith.js: a job function is called when a timer ends or a path is walked ----
function orVeinFor(a){const steel=(a.tier|0)>=2;let b=null,d=1e9;for(const v of OR.veins){if(v.left<=0||v.deep&&!steel)continue;const k=Math.hypot(v.x-a.x,v.z-a.z);if(k<d){d=k;b=v}}return b}
function orDrop(v){const B=OR.bl;return B.state>=2?{x:B.x-4,z:B.z+3,bay:1}:{x:v.x+2.5,z:v.z-2.5,bay:0}}
// a load picked up before a save comes back without its vein (the vein holds meshes): it goes to a vein of the same ore
function orDeposit(b){const B=OR.bl;if(B.state===3){OR.bay[b.m]+=b.n;return}const v=OR.veins.includes(b.v)?b.v:OR.veins.find(v=>v.m===b.m)||OR.veins[0];if(v)v.stack+=b.n}
function mnTick(a){const v=orVeinFor(a);if(!v){a.t=4;a.st='at';return true}
 if(a.st==='go'){a.st='oMine';a.t=OC.CUT/(((a.tier|0)>=1?1:OC.RATE_BRONZE)*(typeof toolM==='function'?toolM(a):1));a.face=v.ry+1.6}
 else if(a.st==='oMine'){const n=Math.min(OC.BASKET,v.left);v.left=Math.max(0,v.left-n);v.stage=orStage(v);a.bk={m:v.m,n,v};if(typeof carry==='function')carry(a,orCol[v.m]);a.w=3;const D=orDrop(v);a.path=route(a,D.x,D.z);a.st='oHaul';orVeinMesh(v)}
 else{if(a.st==='oHaul'&&a.bk){orDeposit(a.bk);a.bk=null;if(a.carry)a.carry.visible=false;a.w=1}const c=orVeinFor(a)||v;a.path=route(a,c.x+orW()()*3-1.5,c.z+orW()()*3-1.5);a.st='go'}return true}
function orSiteTick(a,x,z,at){if(Math.hypot(a.x-x,a.z-z)>1.4){a.path=route(a,x,z);a.st='go';return true}a.face=at;a.st='work';a.t=4;return true}
OORT.handle('agent.job','ore',(a,dt)=>{if(!OR)return;
 if(a.miner&&(a.job==='quarrier'||a.helper))return mnTick(a,dt);   // helpers: the smelter and stoker under the 4-day dry rule
 const B=OR.bl;if(a.smelter&&a.job==='mason'&&B.state===3)return orSiteTick(a,B.x+1.8,B.z+2.6,B.ry+PI);
 if(a.stoker&&a.job==='porter'&&B.state===3)return orSiteTick(a,B.x-3.2,B.z+3.4,B.ry);
 if(a.collier&&a.job==='cutter'&&OR.clamp.built)return orSiteTick(a,OR.clamp.x+2,OR.clamp.z,PI/2)},{order:15});
// ---- dawn: one pass in a fixed order so the same seed gives the same ore ----
function orDawn(){if(!OR){if(!lots.seeded)return;orInit()}orEco();orBenches();orRaise();orFoundation();orClamp();orStaff();orDryRule();orSmelt();orWear();orBuilders();orPrices();orVis()}
function orHour(){if(OR)orPay()}
function orTick(){if(OR)orForge()}
// Before engine E2 is adopted, base.html has no 'agent.job' or 'work.time' extension points (E2 adds simTime, so its absence is the test).
// Then jTick is wrapped here, the way grain.js wraps it: ore sub-roles take their turn first, and a freshly set work timer goes through work.time.
if(typeof simTime!=='function'&&typeof jTick==='function')jTick=(f=>function(a,dt){
 if(!a.path.length&&work&&a.t<=0&&(a.miner||a.smelter||a.stoker||a.collier)){a.sit=0;a.swing=0;if(OORT.first('agent.job',a,dt)!==undefined)return}
 const t0=a.t;f(a,dt);if(t0<=0&&a.t>0&&(a.st==='cut'||a.st==='chop'||a.st==='reap'||a.st==='work'||a.st==='bake'||a.st==='grind'))a.t=OORT.apply('work.time',a.t,a)})(jTick);
OORT.on('dawn','ore',orDawn,{order:12});
OORT.on('hour','ore-pay',orHour,{at:17,order:60});
OORT.on('tick','ore-forge',orTick,{order:45});
OORT.on('frame','ore-visual',dt=>orFrame(dt));
OORT.sub('world.seeded',()=>orInit());
OORT.filter('smith.steelOk','ore',ok=>ok&&OREX.steelGate());
// the shared 16.2b roll (src/found.js): the Bloomery joins as a candidate; orFoundation keeps the stall guard (forced)
OORT.filter('foundational.eligible','ore',list=>OR&&OR.cand?list.concat([OR.cand]):list);
OORT.handle('foundational.start','ore',(id,c)=>{if(id!=='bloomery'||!OR||OR.bl.state)return;orSite(c&&c.forced?'the stall guard':'the town needed it');return true});
// save: plain data only, plus the 'ore' and 'orewalk' stream states (the engine's own rng section is overwritten, see ore.ADOPT.md)
if(typeof OORT!=='undefined'&&OORT.save&&OORT.save.register)OORT.save.register('ore',{version:1,order:56,
 // the stream states are saved here too: the engine's own 'rng' section is overwritten by e4-game.js's legacy 'rng' section (QA 26 Nov)
 save:()=>OR?Object.assign(JSON.parse(JSON.stringify(OR,(k,v)=>k==='g'||k==='bg'||k==='cm'||k==='vb'||k==='board'||k==='cand'?undefined:v)),{rs:{ore:OORT.rng('ore').getState(),orewalk:OORT.rng('orewalk').getState()}}):null,
 load:d=>{if(!d)return;if(d.rs){for(const k in d.rs)OORT.rng(k).setState(d.rs[k]);d=Object.assign({},d);delete d.rs}OR=Object.assign(orNew(),d);OR.vis=0;OR.bg=OR.cm=OR.vb=OR.board=null;for(const v of OR.veins){v.g=null;v.dirty=1}orEco();orVis()}});
// debug and tests
OREX.state=()=>OR;OREX.eligible=orEligible;OREX.setExternal=on=>{if(OR)OR.bl.ext=on?1:0};OREX.forceSite=()=>{if(OR&&!OR.bl.state)orSite('the stall guard')};
if(typeof window!=='undefined'){window.OREX=OREX;Object.defineProperty(window,'__ore',{get:()=>OR,configurable:true})}
