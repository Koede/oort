// ---------- smithy, Steel Shed, blister steel and the charcoal chain (Design: Blacksmith and Working Resource Sites v1.2 sections 1.2, 1.4, 1.5, 1.7, 13.3; every number is a tuning guess) ----------
// Follow-up to ore.js. Wired only through OORT.on / OORT.handle / OORT.filter / OORT.sub and the small SMX API (see smith2.ADOPT.md). Must be inlined AFTER smith.js and ore.js.
//  smithy   the awning forge is raised into a roofed smithy (1,800 bricks, 40 planks, 12 rough stone, about 6 build days); before that Nasir works at half speed
//  sharpen  at 17:00 workers with worn tools queue at the grindstone (a quarter smith-hour, 1 dr)
//  steel    gate: smithy + Steel Shed + Bloomery + pop 180 + quest "Blister Steel". The Steel Shed holds the cementation chest: 6 iron bars + 12 charcoal, 3 days -> 5 or 6 steel bars
//  charcoal a second clamp opens when charcoal runs short (it burns logs for the chest, the smith's fire and the Bloomery)
// No day-number triggers: everything starts from stock, state and the seeded 'smith2' stream.
const SC={SM_BRICKS:1800,SM_PLANKS:40,SM_STONE:12,SM_DAYS:6,SHED_BRICKS:900,SHED_DAYS:4,SM_WORK:2,        // SM_WORK: awning forge works at half speed (timer x2)
 CHEST_BARS:6,CHEST_CHAR:12,FIRE_DAYS:3,YIELD:[5,6],LINING:20,STEWARD_WAIT:5,STEEL_FEE:3,KEEP_BARS:4,
 SHARP_COST:1,SHARP_CHAR:.15,SHARP_CAP:6,CLAMP2_DRY:3,CLAMP2_LOGS:10,SACKS:2.5,POP:180};
var SX=null,SMX={};
const sxS=()=>OORT.rng('smith2');
const sxLog=m=>{if(typeof fast==='undefined'||!fast)log(m)};
const sxEC=()=>typeof EC!=='undefined'&&EC;
const sxOre=()=>typeof OR!=='undefined'&&OR&&OR.bl?OR:null;
const sxJobs=['quarrier','mason','cutter','sawyer','farmer'],sxTill={quarrier:'quarry',mason:'yard',cutter:'sawpit',sawyer:'sawpit',farmer:'bakery'};
function sxNew(){return{sm:{state:0,prog:0,stalled:0},shed:{state:0,prog:0,x:0,z:0,ry:0,stalled:0},q:{stage:0,wait:0,sat:0,trowel:0},
 steel:0,t2seen:0,chest:{batch:0,days:0,first:0},clamp2:{built:0,x:0,z:0,burn:0,dry:0},sharpened:0,sharpToday:0,made:{steel:0},open:0,vis:0,fees:{}}}
function sxInit(){SX=SX||sxNew();if(SX.init)return;SX.init=1}
// ---- gates (design 1.4): all of them are state, none is a day number ----
const sxSmithy=()=>!!SX&&SX.sm.state===3;
const sxShed=()=>!!SX&&SX.shed.state===3;
const sxBloom=()=>{const o=sxOre();return!!o&&o.bl.state===3};
const sxPop=()=>agents.length>=SC.POP;
SMX.steelGate=()=>!!SX&&sxSmithy()&&sxShed()&&sxBloom()&&sxPop()&&SX.q.stage>=4;
OORT.filter('smith.steelOk','smith2',ok=>ok&&SMX.steelGate(),{order:70});
const sxOpen=()=>SMX.steelGate()&&OORT.apply('smith.steelOk',true);
// ---- the smithy: awning forge raised into a roofed building ----
function sxSmithyReady(){return typeof SM!=='undefined'&&SM.arrived&&SM.built&&SM.a&&Object.keys(SM.pat||{}).length>=1&&(SM.made|0)>=3}
function sxRaise(key,bricks,planks,stone,days,done){const B=SX[key],E=sxEC(),bk=bricks/days,pl=planks/days,st=stone/days;
 if(ST.ashlar>=bk+300&&ST.beam>=pl+20&&ST.rough>=st){ST.ashlar-=bk;ST.beam-=pl;ST.rough-=st;
  if(E&&E.hearth&&E.till&&E.till.yard){pay(E.hearth,E.till.yard,bk*E.P.brick*DR,'smithy bricks',1);if(pl)pay(E.hearth,E.till.sawpit,pl*E.P.beam*DR,'smithy planks',1)}
  B.prog+=1/days;B.stalled=0}else B.stalled=(B.stalled||0)+1;
 if(B.prog>=1-1e-9){B.prog=1;B.state=3;done()}}
function sxSmithyStart(){if(SX.sm.state||!sxSmithyReady())return;if(ST.ashlar<SC.SM_BRICKS+300)return;SX.sm.state=2;SX.sm.prog=0;
 sxLog(`Day ${day}: Nasir wants a roof. The Steward sends bricks to the forge beside the yard.`)}
function sxSmithyDone(){sxLog(`Day ${day}: the Smithy is roofed. Nasir hangs the pick and hammer sign and works at full speed.`);if(typeof tone==='function'&&!fast)tone(330,.6,.08)}
// the awning forge is slow until the roof is on (the timer is set in smTick; the wrapper doubles it)
// ---- Steel Shed: sited by the seeded stream near the smithy, away from the yard and other lots ----
function sxShedSite(){if(SX.shed.state)return;const s=sxS(),B=SX.shed;let best=null;
 for(let k=0;k<12;k++){const a=s()*6.283,r=9+4*s(),x=SM.x+Math.cos(a)*r,z=SM.z+Math.sin(a)*r;let sl=0;
  for(const[ox,oz]of[[3,3],[-3,3],[3,-3],[-3,-3]])sl=Math.max(sl,Math.abs(hAt(x+ox,z+oz)-hAt(x,z)));let pen=sl*2;
  if(typeof MY!=='undefined')pen+=Math.hypot(MY.x-x,MY.z-z)<9?20:0;for(const l of lots||[])if(l&&l.x!=null&&Math.hypot(l.x-x,l.z-z)<14)pen+=10;
  if(!best||pen<best.pen)best={x,z,pen}}
 B.x=best.x;B.z=best.z;B.ry=Math.atan2(SM.x-B.x,SM.z-B.z);B.state=2;B.prog=0}
// ---- "Blister Steel" (1.7): ask, lining stone, shed, first firing (optionally sat through with Nasir), reward ----
function sxQuest(){const q=SX.q;
 if(q.stage===0&&sxSmithy()&&sxBloom()&&sxPop()){q.stage=1;q.wait=0;sxLog(`Day ${day}: Nasir wants a sealed chest to bake iron in charcoal. "Twenty blocks of good stone for the lining, and a shed to put it in."`)}
 else if(q.stage===1){q.wait++;// the player may hand stone over in talk (SMX.bringStone); otherwise the Steward supplies it once the yard has plenty
  if(q.wait>=SC.STEWARD_WAIT&&ST.rough>=SC.LINING+40)sxLining(true)}
 else if(q.stage===2){if(!SX.shed.state)sxShedSite();if(SX.shed.state===2)sxRaise('shed',SC.SHED_BRICKS,0,0,SC.SHED_DAYS,()=>{q.stage=3;sxLog(`Day ${day}: the Steel Shed stands behind the smithy, its chest sealed with fire clay.`)})}}
function sxLining(steward){const E=sxEC();if(ST.rough<SC.LINING)return false;ST.rough-=SC.LINING;
 if(steward&&E&&E.hearth&&E.till&&E.till.quarry)pay(E.hearth,E.till.quarry,SC.LINING*((E.P&&(E.P.rough||E.P.brick))||.5)*DR,'chest lining',1);
 SX.q.stage=2;sxLog(`Day ${day}: ${steward?'the Steward sends':'you hand over'} twenty blocks of rough stone for the chest lining.`);return true}
SMX.bringStone=()=>!!SX&&SX.q.stage===1&&sxLining(false);
// ---- cementation chest: iron bars bake in charcoal, then draw as blister steel ----
function sxDemand(){let n=0;for(const j of sxJobs)if(SM.pat&&SM.pat[j]>=2)n+=agents.filter(a=>a.job===j&&(a.tier|0)<2).length;return n}
function sxChest(){const C=SX.chest,o=sxOre();if(!o||!sxShed())return;
 if(C.batch){C.days++;if(C.days>=SC.FIRE_DAYS){const s=sxS(),y=SC.YIELD[s()<.3?1:0];SX.steel+=y;SX.made.steel+=y;C.batch=0;C.days=0;
   if(C.first){C.first=0;SX.q.stage=4;SX.open=1;SX.q.trowel=SX.q.sat?2:1;sxLog(`Day ${day}: the chest is drawn. Blister steel rings like a bell. Nasir weeps a little, loudly.`);if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit('smith2.steel',{sat:SX.q.sat})}
   else sxLog(`Day ${day}: ${y} blister steel bars come out of the Steel Shed.`)}}
 if(C.batch)return;
 const first=SX.q.stage===3,want=first||(SX.open&&sxDemand()>SX.steel);
 if(!want||o.bars<SC.CHEST_BARS+(first?0:SC.KEEP_BARS)||o.char<SC.CHEST_CHAR)return;
 const E=sxEC();o.bars-=SC.CHEST_BARS;o.char-=SC.CHEST_CHAR;
 if(E&&SM.a){if(E.till.bloom)pay(SM.a,E.till.bloom,SC.CHEST_BARS*o.P.bar*DR,'bars for the chest');if(E.till.char)pay(SM.a,E.till.char,SC.CHEST_CHAR*o.P.char*DR,'charcoal for the chest')}
 C.batch=SC.CHEST_BARS;C.days=0;if(first)C.first=1;sxLog(`Day ${day}: Nasir packs the chest with ${SC.CHEST_BARS} bars in charcoal and seals it. Three days of fire.`)}
// the first firing can be sat through with Nasir, at night, by the glow (reward: his steel trowel for the player's wall rack)
SMX.canSit=()=>!!SX&&SX.chest.first&&!SX.q.sat&&SX.chest.days>=1;
SMX.sitFiring=()=>{if(!SMX.canSit())return null;SX.q.sat=1;if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit('smith2.sat');return'Nasir feeds the fire and tells you nothing, for hours. Near dawn he says: "Listen. That sound is the iron changing its mind."'};
// ---- steel tools: patterns (3x the iron fee, player pays first, Steward only when the Crown is rich), one steel bar per tool ----
const sxFee=j=>TLINE[j][1]*SC.STEEL_FEE*DR;
SMX.patternOptions=()=>sxOpen()?Object.keys(TLINE).filter(j=>SM.pat[j]===1):[];
SMX.buyPattern=(j,payer)=>{const E=sxEC();if(!sxOpen()||!TLINE[j]||SM.pat[j]!==1)return false;const fee=sxFee(j);const who=payer||(E&&E.player);
 if(E&&(!who||who.v<fee))return false;if(E)pay(who,SM.a,fee,'steel '+TLINE[j][0]+' pattern');SM.pat[j]=2;return true};
function sxPatterns(){const E=sxEC();if(!sxOpen()||!E||!SM.a)return;
 for(const j in TLINE)if(SM.pat[j]===1&&E.chest.v>sxFee(j)*6&&SX.steel>=1){pay(E.chest,SM.a,sxFee(j),'steel '+TLINE[j][0]+' pattern');SM.pat[j]=2;sxLog(`Day ${day}: the Steward pays Nasir for the steel ${TLINE[j][0]} pattern.`);break}}
// smNext in smith.js picks the next tool; steel needs a bar in the steel store, otherwise that line falls back to iron
if(typeof smNext==='function')smNext=function(){for(const j in TLINE){const t0=SM.pat[j]|0;if(!t0)continue;const t=t0>=2&&!(SX&&SX.steel>=1&&sxOpen())?1:t0,w=agents.find(a=>a.job===j&&(a.tier|0)<t);if(w)return{j,w,t}}return null};
function sxSteelUse(){let n=0;for(const a of agents)if((a.tier|0)>=2)n++;const d=n-SX.t2seen;if(d>0)SX.steel=Math.max(0,SX.steel-d);SX.t2seen=n}
// ---- charcoal: a second clamp when the first cannot keep up ----
function sxClamp2(){const C=SX.clamp2,o=sxOre();if(!o||!o.clamp.built)return;const need=Math.max(20,o.use*4+(SX.chest.batch?0:6));
 if(!C.built){C.dry=o.char<need?C.dry+1:0;if(C.dry>=SC.CLAMP2_DRY&&ST.log>=40){const s=sxS();C.x=o.clamp.x+(s()<.5?-8:8)+s()*2;C.z=o.clamp.z+4+s()*4;C.built=1;sxLog(`Day ${day}: charcoal runs short, so a second clamp smokes beside the first.`);sxVis()}return}
 const col=agents.some(a=>a.collier&&a.job==='cutter'),room=o.char<24*o.use+SC.CLAMP2_LOGS*3;C.burn=0;if(!col||!room||ST.beam<40)return;
 const logs=Math.max(0,Math.min(SC.CLAMP2_LOGS,ST.log-8));if(logs<=0)return;ST.log-=logs;o.owed.logs+=logs;o.char+=logs*SC.SACKS;C.burn=1}
// ---- sharpening queue at 17:00 (1.5): worn tools walk to the grindstone ----
function sxQueue(){const o=sxOre();if(!sxSmithy()||!o||!SM.a)return;let n=0;SX.sharpToday=0;
 for(const a of agents){if(n>=SC.SHARP_CAP)break;if(!sxJobs.includes(a.job)||a.brk||a.sharp)continue;const life=OC.LIFE[a.tier|0];
  if((a.wd||0)>=life){a.sharp=1;a.sharpT=1;a.st='idle';a.t=0;n++}}}
OORT.on('hour','smith2-queue',sxQueue,{at:17,order:62});
function sxSharpTick(a){const x=SM.x+2.6,z=SM.z+1.6;if(!SM.a||!sxSmithy()){a.sharp=0;return}
 if(Math.hypot(a.x-x,a.z-z)>1.5){a.path=route(a,x+(sxS()()-.5),z+(sxS()()-.5));a.st='go';return true}
 if(a.st==='sharpen'){a.sharp=0;a.st='idle';const o=sxOre(),E=sxEC(),T=E&&E.till[sxTill[a.job]];a.wd=Math.floor(OC.LIFE[a.tier|0]*.5);SX.sharpened++;SX.sharpToday++;
  if(E&&T&&T.v>=SC.SHARP_COST*DR)pay(T,SM.a,SC.SHARP_COST*DR,'sharpening');if(o)o.char=Math.max(0,o.char-SC.SHARP_CHAR);return true}
 a.face=PI;a.st='sharpen';a.t=Math.max(2,(typeof DAY==='number'?DAY:300)/24/4);return true}
OORT.handle('agent.job','smith2',(a,dt)=>{if(a.sharp)return sxSharpTick(a,dt)},{order:16});
// a sharpening trip that never ended (blocked path) is dropped at dawn
const sxDrop=()=>{for(const a of agents)if(a.sharp&&a.sharpT--<=0){a.sharp=0;a.st='idle'}};
// before E2 is adopted base.html has no 'agent.job': jTick is wrapped here, like ore.js and grain.js; the awning forge's timer is doubled
if(typeof simTime!=='function'&&typeof jTick==='function')jTick=(f=>function(a,dt){
 if(a.sharp&&!a.path.length&&work&&a.t<=0){a.sit=0;a.swing=0;if(OORT.first('agent.job',a,dt)!==undefined)return}f(a,dt)})(jTick);
if(typeof smTick==='function')smTick=(f=>function(a,dt){const t0=a.t,s0=a.st;f(a,dt);if(SX&&!sxSmithy()&&a.st==='work'&&s0!=='work'&&a.t>0)a.t*=SC.SM_WORK})(smTick);
// ---- dawn: one pass, fixed order, after ore.js (order 12) ----
function sxDawn(){if(typeof lots==='undefined'||!lots.seeded)return;sxInit();sxDrop();
 sxSmithyStart();if(SX.sm.state===2)sxRaise('sm',SC.SM_BRICKS,SC.SM_PLANKS,SC.SM_STONE,SC.SM_DAYS,sxSmithyDone);
 sxQuest();sxSteelUse();sxChest();sxPatterns();sxClamp2();sxVis()}
OORT.on('dawn','smith2',sxDawn,{order:13});
OORT.sub('world.seeded',()=>sxInit());
// ---- visuals: roof walls, sign, grindstone and trough on the awning forge; the Steel Shed; clamp 2. Shareable build: boxes only; the private pack can swap props later ----
function sxBox(g,parts){for(const[w,h,d,x,y,z,col,s]of parts){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col}));m.position.set(x,y,z);m.userData.s=s;g.add(m)}}
function sxSmithyGroup(){const g=new THREE.Group();
 sxBox(g,[[7.2,3,.3,0,1.5,-3.2,0xcfc3a8,.2],[.3,3,6.4,-3.6,1.5,0,0xcfc3a8,.3],[.3,3,2.4,3.6,1.5,-2,0xcfc3a8,.4],[7.4,.35,6.6,0,3.15,0,0x8c3a2e,.6],[.5,1.6,.5,-2.2,3.9,-2.1,0x8a5a44,.65],
  [1.1,1.1,1.1,2.6,.55,1.6,0x77706a,.75],[1.9,.5,.9,-.6,.5,1.8,0x55606b,.85],[.5,.5,.5,-.6,.85,1.8,0x2a3a50,.9],[1.4,.8,.9,3,.4,-2.2,0x5a3b26,.95]]);
 const sign=new THREE.Group();sxBox(sign,[[.1,1.4,.1,0,0,0,0x3a2a1c,.95],[1.1,.08,.08,.5,.65,0,0x3a2a1c,.95],[.7,.5,.06,1,.3,0,0x9c7a52,.95]]);sign.position.set(3.3,2.2,3.1);g.add(sign);
 const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.14,12),new THREE.MeshLambertMaterial({color:0x8d8f94}));wheel.rotation.z=1.57;wheel.position.set(2.6,1.25,1.6);wheel.userData.s=.75;g.add(wheel);g.wheel=wheel;return g}
function sxShedGroup(){const g=new THREE.Group();
 sxBox(g,[[5,.2,5,0,.1,0,0x6d6458,0],[4.6,2.6,.3,0,1.5,-2.3,0xb8704f,.3],[.3,2.6,4.6,-2.3,1.5,0,0xb8704f,.45],[.3,2.6,4.6,2.3,1.5,0,0xb8704f,.6],[4.6,.3,.3,0,2.6,2.3,0xb8704f,.7],
  [5.4,.3,5.4,0,2.95,0,0x6b3f2e,.85],[.7,1.8,.7,1.4,3.8,-1.4,0x8a5a44,.9],[2,1.2,1.4,-.4,.7,-.9,0x4a4540,.95]]);
 g.glow=new THREE.Mesh(new THREE.BoxGeometry(1.2,.5,.1),new THREE.MeshBasicMaterial({color:0xff6a1a}));g.glow.position.set(-.4,.9,-.15);g.add(g.glow);return g}
function sxVis(){if(!SX||typeof THREE==='undefined'||typeof scene==='undefined'||(typeof fast!=='undefined'&&fast)||typeof SM==='undefined'||!SM.built)return;SX.vis=1;
 if(SX.sm.state>=2){if(!SX.sg){SX.sg=sxSmithyGroup();SX.sg.position.set(SM.x,hAt(SM.x,SM.z),SM.z);scene.add(SX.sg)}const p=SX.sm.state===3?1:SX.sm.prog;SX.sg.children.forEach(o=>{if(o.userData.s!=null)o.visible=p>=o.userData.s});if(SX.sg.wheel)SX.sg.wheel.visible=p>=.75}
 if(SX.shed.state>=2){const B=SX.shed;if(!SX.hg){SX.hg=sxShedGroup();SX.hg.position.set(B.x,hAt(B.x,B.z),B.z);SX.hg.rotation.y=B.ry;scene.add(SX.hg);if(typeof wsBoard==='function')SX.board=wsBoard(B.x+3,B.z+3,'The Steel Shed')}
  SX.hg.children.forEach(o=>{if(o.userData.s!=null)o.visible=B.state===3||B.prog>=o.userData.s});SX.hg.glow.visible=B.state===3}
 const C=SX.clamp2;if(C.built&&!SX.cm){const m=new THREE.Mesh(new THREE.SphereGeometry(1.3,8,6,0,6.283,0,1.5),new THREE.MeshLambertMaterial({color:0x4a3a2c}));m.position.set(C.x,hAt(C.x,C.z),C.z);m.scale.y=.7;scene.add(m);SX.cm=m}}
function sxFrame(dt){if(!SX||!SX.vis)return;const t=nowT/1000,C=SX.chest;
 if(SX.hg&&SX.shed.state===3){SX.hg.glow.material.color.setHex(0xff6a1a).multiplyScalar(C.batch?.6+.2*Math.sin(t*2.7):.1);
  if(C.batch&&typeof wsChip==='function'&&(SX.sp=(SX.sp||0)-dt)<=0){SX.sp=1.2;const B=SX.shed;if(Math.hypot(B.x-PL.x,B.z-PL.z)<45)wsChip(B.x+1.4,hAt(B.x,B.z)+4.6,B.z-1.4,0x888888,3,1.6)}}
 if(SX.cm&&SX.clamp2.burn&&typeof wsChip==='function'&&(SX.sc=(SX.sc||0)-dt)<=0){SX.sc=1.5;const c=SX.clamp2;if(Math.hypot(c.x-PL.x,c.z-PL.z)<40)wsChip(c.x,hAt(c.x,c.z)+1.2,c.z,0x777777,2,1.2)}
 if(SX.sg&&SX.sg.wheel&&SX.sharpToday)SX.sg.wheel.rotation.x+=dt*4;
 SX.bt=(SX.bt||0)-dt;if(SX.bt>0)return;SX.bt=1;if(SX.board&&Math.hypot(SX.board.x-PL.x,SX.board.z-PL.z)<50&&typeof wsDraw==='function')wsDraw(SX.board,SMX.card('shed'))}
OORT.on('frame','smith2-visual',dt=>sxFrame(dt));
// ---- readouts and dialogue ----
SMX.card=kind=>{if(!SX)return[];const o=sxOre(),C=SX.chest,f=n=>Math.round(n).toLocaleString('en');
 if(kind==='smithy')return[SX.sm.state===3?'Smithy: roofed, full speed':SX.sm.state===2?`Smithy: raising ${Math.round(SX.sm.prog*100)} percent${SX.sm.stalled?' (waiting for bricks)':''}`:'Awning forge: half speed',`Sharpened ${f(SX.sharpened)} tools, ${f(SX.sharpToday)} today`];
 if(!sxShed())return[SX.q.stage<=0?'Steel Shed: not yet':SX.q.stage===1?'Blister Steel: Nasir needs 20 blocks of stone':`Steel Shed: raising ${Math.round(SX.shed.prog*100)} percent`];
 return[C.batch?`Chest firing, day ${C.days+1} of ${SC.FIRE_DAYS}`:SX.open?'Chest idle':'Chest ready for the first firing',`Steel bars ${f(SX.steel)}`,o?`Iron bars ${f(o.bars)}, charcoal ${f(o.char)}`:'',SX.clamp2.built?'Two clamps burning':'One clamp']};
SMX.chain=()=>{if(!SX)return null;const o=sxOre();return{steps:[{id:'bars',label:'Iron bars',stock:o?o.bars:0},{id:'chest',label:'Cementation chest',stock:SX.chest.batch,limit:SX.open&&!SX.chest.batch&&sxDemand()>SX.steel&&o&&(o.bars<SC.CHEST_BARS+SC.KEEP_BARS||o.char<SC.CHEST_CHAR)},{id:'steel',label:'Steel bars',stock:SX.steel}]}};
// Add to smTalk before gShow(...): SMX.talkNodes(N,a)
SMX.talkNodes=(N,a)=>{if(!SX||!N||!N.m)return N;const q=SX.q,add=(k,o)=>{N.m.o.splice(Math.max(0,N.m.o.length-1),0,[k,o])},bk=()=>[['Back','m'],['Goodbye','b']];
 if(q.stage>=1&&q.stage<4)add('About the steel','sx');if(SMX.patternOptions().length)for(const j of SMX.patternOptions())add(`Steel ${TLINE[j][0]} pattern · ${fmtC(sxFee(j))}`,'sx_'+j);
 N.sx={f:()=>q.stage===1?`The chest lining wants twenty blocks of rough stone. ${ST.rough>=SC.LINING?'You could spare it from the yard.':'The yard has too little just now.'}`:q.stage===2?'The Steel Shed is going up. Come when the walls are dry.':SMX.canSit()?'The fire is lit. Sit with me tonight and you will hear it.':q.stage===3?'Bring me bars and charcoal and we start the first firing.':'Steel is ready.',
  o:(q.stage===1&&ST.rough>=SC.LINING?[['Hand over 20 rough stone','sx_stone']]:[]).concat(SMX.canSit()?[['Sit with Nasir at the fire','sx_sit']]:[]).concat(bk())};
 N.sx_stone={f:()=>SMX.bringStone()?'Good stone. Pale as a tooth. I will line the chest tonight.':'Not enough on the yard, friend.',o:bk()};
 N.sx_sit={f:()=>SMX.sitFiring()||'Not tonight.',o:bk()};
 for(const j of Object.keys(TLINE))N['sx_'+j]={f:()=>SMX.buyPattern(j)?`Done. Every ${j} in Oort gets a steel ${TLINE[j][0]} as the bars come out of the chest.`:`Not yet. ${fmtC(sxFee(j))} and a steel bar to start with.`,o:bk()};
 return N};
// ---- save: plain data only ----
if(typeof OORT!=='undefined'&&OORT.save&&OORT.save.register)OORT.save.register('smith2',{version:1,order:57,
 save:()=>SX?JSON.parse(JSON.stringify(SX,(k,v)=>k==='sg'||k==='hg'||k==='cm'||k==='board'?undefined:v)):null,
 load:d=>{if(!d)return;SX=Object.assign(sxNew(),d);SX.vis=0;SX.sg=SX.hg=SX.cm=SX.board=null;SX.init=1}});
if(typeof OORT!=='undefined'&&OORT.sub)OORT.sub('save.resumed',()=>{if(SX)sxVis()});  // R1 M4: show the smithy right after a resume
SMX.state=()=>SX;SMX.cfg=SC;SMX.demand=()=>SX?sxDemand():0;
if(typeof window!=='undefined'){window.SMX=SMX;Object.defineProperty(window,'__smith2',{get:()=>SX,configurable:true})}
if(typeof module!=='undefined'&&module.exports)module.exports={SMX,SC,sxDawn:()=>sxDawn(),sxQueue:()=>sxQueue()};
