# Town Hall upgrades (Selvari's commissions), civic stages H1-H3 and the Steward's Review. Executed by build.py after townhall.py.
# Layout of the hall itself belongs to townhall.py / oort-house.js; this file only wires gameplay.
rep("hooks:{getFlow:()=>omen.f,","""hooks:{getFlow:()=>omen.f,
 groundY:(x,z)=>hAt(x,z),
 onUse:id=>{if(id==='HALL_04'&&huReviewDue()){setTimeout(()=>gShow(SEC,huReviewG(),'m'),60);return 'Your secretary sets the Review papers before you.'}return ''},
 gardenExtra:()=>dayF<.3?'Dew on everything. A thrush is working the lawn.':dayF>.7?'The glasshouse holds the last of the warmth.':'The gardener waves a trowel at you and goes back to the beans.',
 towerView:()=>'The whole of Oort lies below: '+agents.length+' people under '+(lots.list?lots.list.filter(L=>L.done).length+' roofs':'their roofs')+'. The river runs '+STEP[step(omen.f)].toLowerCase()+' today, and the sea beyond is the colour of pewter.',
 moot:()=>{const p=petitionsText();return 'The moot roll. '+(HU.tabled.length?'Agreed at past Reviews: '+HU.tabled.slice(-3).join('; ')+'. ':'')+(p?'Still asked: '+p:'Nothing outstanding.')},
 HALL_10:()=>'Today\\'s reading is copied fair: the river runs '+STEP[step(omen.f)].toLowerCase()+'. The lowland buyers will have it by nightfall, sealed with the comet eye.',
 HALL_11:()=>'The Chancellor\\'s clerk unrolls the charter book.'+(typeof ecLedger==='function'?ecLedger():''),""")

rep("homeL.push(...home.lights);","""homeL.push(...home.lights);
const HU={u:{},q:{},c:{},tabled:[],rv:-1,d:-1};
const HUP={garden:{n:'the Great Garden',c:250,t:2,about:'a walled garden behind the Hall: beds, an orchard row, a pond, a pergola and a glasshouse'},
 turret:{n:'a bell turret',c:120,t:1,about:'a copper-capped turret on the ridge with a bell of its own'},
 floor2:{n:'a proper second floor',c:600,t:4,about:'the walls raised a full storey, so the loft becomes real living quarters with windows on every side'},
 tower:{n:'the Quarters Tower',c:900,t:6,need:'floor2',about:'a round tower against the east gable with a spiral stair, a bedroom at the top and a balcony over the whole city'},
 rim:{n:'a stone rim for the pond',c:60,t:1,pond:1,about:'a dressed stone rim round the pond, with stepping stones across the shallows'},
 lilies:{n:'lilies and reeds',c:40,t:1,pond:1,about:'water lilies on the pond and reeds along the brook'},
 koi:{n:'koi for the pond',c:90,t:1,pond:1,need:'lilies',about:'a dozen koi, gold and white, brought up from the lowland fish ponds'},
 bridge:{n:'a footbridge',c:140,t:2,pond:1,need:'garden',about:'an arched footbridge over the brook, from the garden gate to the pond'},
 lanterns:{n:'four stone lanterns',c:110,t:1,pond:1,need:'rim',about:'four stone lanterns on the rim, lit every night'},
 fountain:{n:'a comet fountain',c:320,t:3,pond:1,need:'garden',about:'a fountain in the middle of the pond, the water thrown up in the shape of the comet'}};
const HUC={h1:{n:'the Moot loggia',c:950,ok:()=>agents.length>=40},h2:{n:'the forecourt and gallery',c:1350,ok:()=>HU.c.h1&&HU.c.h1.s===2&&agents.length>=100},h3:{n:'the Readings Desk and the Chancery',c:1600,ok:()=>HU.c.h2&&HU.c.h2.s===2&&agents.length>=300}};
function huApply(){for(const k in HUP)home.setExt(k,HU.u[k]?2:HU.q[k]?1:0);if(window.OORT_WATER){OORT_WATER.set('garden',HU.u.garden?1:0);for(const k of ['rim','lilies','koi','bridge','lanterns','fountain'])if(HUP[k])OORT_WATER.set(k,HU.u[k]?1:0)}for(const k in HUC)home.setExt(k,HU.c[k]?HU.c[k].s:0)}
function huTick(){if(HU.d===day)return;HU.d=day;
 for(const k in HU.q){const o=HU.q[k];if(day>=o.done){delete HU.q[k];HU.u[k]=1;const P=EC&&EC.player;if(P&&o.owe>0){sv(P,gv(P)-o.owe);EC.sunk+=o.owe;(EC.pl||(EC.pl=[])).push({d:day,v:-o.owe,why:'Selvari: '+HUP[k].n,who:'Selvari'});EC.led.push(`Day ${day}: the Keeper paid Selvari's builders ${fmtC(o.owe)} for ${HUP[k].n}`)}
  log(`Day ${day}: Selvari's builders finish ${HUP[k].n}.`);say('',`Selvari's builders have finished ${HUP[k].n}. ${o.owe?fmtC(o.owe)+' comes out of your purse.':''}`,7)}}
 for(const k in HUC){const o=HU.c[k],C=HUC[k];if(o&&o.s===1&&day>=o.done){o.s=2;log(`Day ${day}: the Hall opens ${C.n}.`);say('',`The town has finished ${C.n} at the Town Hall.`,6)}
  else if(!o&&EC&&C.ok()&&gv(EC.hearth)>=C.c*DR){sink(EC.hearth,C.c*DR);HU.c[k]={s:1,done:day+(k==='h1'?2:3)};log(`Day ${day}: the Hearth Fund pays ${fmtC(C.c*DR)} to begin ${C.n} at the Town Hall.`)}}
 huApply()}
const huReviewDue=()=>day>0&&day%7===0&&HU.rv!==day&&!!EC;
function huReviewG(){SEC.name=SEC.name||'Your secretary';const T=(t,eff)=>({f(){if(HU.rv===day)return 'The Review is closed for this week.';HU.rv=day;eff();HU.tabled.push(t);if(HU.tabled.length>12)HU.tabled.shift();log(`Day ${day}: at the Steward's Review the Keeper tables: ${t}.`);return 'Your secretary writes it into the book. "'+cap(t)+'. I will see it done, Keeper."'}});
 return{id:'HREV',start:'m',nodes:{
  m:{f:()=>`"The Steward's Review, Keeper. Wages stand at ${Math.round(EC.wi*100)} percent and a loaf costs ${fmtC(Math.round(EC.P.loaf*DR))}.${ecLedger()} You may table one matter this week."`,
   o:[['More stone for the masons (100 dr from the Chest)','s'],['Open new house sites (100 dr to the Hearth Fund)','h'],['Ease the bread price (wages up 2 percent)','b'],['Nothing this week','n']]},
  s:T('more stone for the masons',()=>pay(EC.chest,EC.till.quarry,100*DR,'Review: stone')),
  h:T('new house sites opened',()=>pay(EC.chest,EC.hearth,100*DR,'Review: house sites')),
  b:T('wages raised against the price of bread',()=>{EC.wi=clamp(EC.wi+.02,.9,1.3)}),
  n:{f(){HU.rv=day;return '"Then the book closes as it stands. Until next week, Keeper."'}}}}}
function huMenu(){const N={},o=[];
 const busy=Object.keys(HU.q);
 const po=[];for(const k in HUP){const U=HUP[k];if(HU.u[k]||HU.q[k]||U.need&&!HU.u[U.need])continue;(U.pond?po:o).push([`${cap(U.n)}, ${U.c} dr`,'u_'+k]);
  N['u_'+k]={f:()=>`"${cap(U.n)}: ${U.about}. ${U.c} dr in all. I take a tenth now, ${Math.round(U.c/10)} dr, and the rest when my builders finish, in about ${U.t} day${U.t>1?'s':''}. You will have the purse for it by then, I hope."`,o:[['Commission it','b_'+k],['Not now','m']]};
  N['b_'+k]={f(){const dep=Math.round(U.c*DR/10);if(HU.q[k]||HU.u[k])return '"It is already in hand."';if(!EC||gv(EC.player)<dep)return `"Come back with ${fmtC(dep)} for the deposit, Keeper. My builders do not lift a stone for promises."`;
   sink(EC.player,dep);(EC.pl||(EC.pl=[])).push({d:day,v:-dep,why:'Selvari: deposit',who:'Selvari'});HU.q[k]={done:day+U.t,owe:U.c*DR-dep};huApply();log(`Day ${day}: you commission ${U.n} from Selvari.`);
   return `"Done. ${U.pond?'My people start at the pond today':'The scaffold goes up today'} and ${U.n} will be yours in about ${U.t} day${U.t>1?'s':''}."`}}}
 if(po.length){po.push(['Back','m']);N.p={s:'"The pond outside the east gate could be made lovely. Choose what you like."',o:po};o.push(['The garden pond','p'])}
 const prog=busy.map(k=>HUP[k].n+' (ready day '+HU.q[k].done+')');
 o.push(el.mode==='follow'?['Wait here','w']:['Walk with me','f']);o.push(['Something else','x']);o.push(['Goodbye','g']);
 N.m={f:()=>'"The Hall can grow, Keeper. My kin build quickly, for a price."'+(prog.length?' Under way: '+prog.join(', ')+'.':'')+(o.length<=3?' There is nothing more I can add to it for now.':''),o};
 N.w={f(){el.mode='wait';el.path=[];return '"I will wait here. Speak to me when you want company."'}};
 N.f={f(){el.mode='follow';return '"Lead on."'}};
 N.x={f(){HU.skip=1;setTimeout(()=>talk(el),40);return '"What is it?"'}};
 N.g={s:'"Go well, Keeper."'};
 return{id:'HUPG',start:'m',nodes:N}}
OORT.save.register('hall',{version:1,order:47,save:()=>({u:HU.u,q:HU.q,c:HU.c,tabled:HU.tabled,rv:HU.rv}),load:d=>{if(d){Object.assign(HU,d);HU.d=-1}huApply()}});
window.OORT_HALL={HU,ev:c=>eval(c),apply:huApply,tick:huTick,menu:()=>gShow(el,huMenu(),'m'),review:()=>gShow(SEC,huReviewG(),'m')};""")
rep("home.update(dt,{night,dayF,flow:fa,player:PL,focused:cur});","home.update(dt,{night,dayF,flow:fa,player:PL,focused:cur});huTick();")
# Selvari offers the upgrades whenever she is walking with you or waiting
rep("function talk(a){if(!dlgUp)dlgInit();if(a.job==='smith')return smTalk(a);","function talk(a){if(!dlgUp)dlgInit();if(a.job==='smith')return smTalk(a);if(a===el&&(el.mode==='follow'||el.mode==='wait')&&!(exO&&exO.a===el)){if(HU.skip)HU.skip=0;else return gShow(el,huMenu(),'m')}")
