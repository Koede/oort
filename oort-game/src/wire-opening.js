// ---- opening wiring (modules/opening.ADOPT.md): staged welcome, 8-stop tour, first errands ----
// Inlined after opening.js, before the city is seeded. Needs: dlg.js (dlgSay, optH, exO, DLG), qst.js (QD, QS, QA, QSTEPS, qPlace),
// base.html (el = Selvari, PL, route, moveA, say, started, MY, SP, BK, keys). Hooks from build.py reps: opTalk, opStep, guide() 'opw' branch.
const OPD=JSON.parse(($('opdata')||{textContent:'{}'}).textContent);
const OP=OPENING.create(OPD,DLG.selvari||{},{});
// world positions of the tour stops and quest places, taken from the old svTour / QSTEPS
const OPPL={
 gate:()=>[9.6,-7.2],                 // arrival terrace beside the player's house (Selvari's start; old tour stop 1)
 pillar:()=>[7,-56],                  // gauge pillar / scrying basin (svTour S2)
 yard:()=>[MY.x+4,MY.z+7],            // mason's yard (svTour S3)
 sawpit:()=>[SP.x+5,SP.z+6],          // sawpit (svTour S4)
 bakery:()=>[BK.x-3,BK.z+5],          // Daily Loaf (svTour S5)
 market:()=>[14,-49],                 // market steps (svTour S6)
 grate:()=>[QH.x+6.5,QH.z],                 // Diviners' Gate, head of the cave descent (svTour S7)
 tower:()=>[4,-72],                   // foot of the grand stair, tower view (svTour S8)
 quern:()=>[BK.x+6,BK.z-4]            // flour sack at the quern (QSTEPS q02)
};
const OPQ={bread:'q02',pillar:'op_pillar',course:'op_course'};   // opening quest -> qst.js id
const OPQR={q02:'bread',op_pillar:'pillar',op_course:'course'};
// the two "lite" errands live in qst.js so the journal, beam and rewards work as for any quest
QD.push({id:'op_pillar',title:OPD.quests.pillar.title,giver:'Selvari',pitch:'',reward:'6 drips',completion:''},
        {id:'op_course',title:OPD.quests.course.title,giver:'Selvari',pitch:'',reward:'6 drips',completion:''});
QSTEPS.op_pillar=[['act',OPD.quests.pillar.steps[0][1],()=>[7,-54]]];
QSTEPS.op_course=[['act',OPD.quests.course.steps[0][1],()=>[MY.x+2,MY.z+4]]];
const OPW={key:null,to:null,pend:null,in:{},lx:null,lz:null,paid:0};
// {time} and {pause} in a hint become the keys the player has set
const opKeys=t=>t.replace(/\{(\w+)\}/g,(m,id)=>{const a=typeof STG_ACT!=='undefined'&&STG_ACT.find(x=>x[0]===id);return a?stgName(stgKeyOf(a)):m});
function opHint(t){if(!t||typeof QO!=='undefined'&&QO&&QO.hints===0)return;let e=$('ophint');
 if(!e){e=document.createElement('div');e.id='ophint';e.style.cssText='position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:3;max-width:min(86vw,460px);background:var(--panel);color:var(--brass);padding:6px 14px;border-radius:10px;font-size:14px;pointer-events:none;text-align:center;border-bottom:2px solid var(--cyan);transition:opacity .5s';document.body.appendChild(e)}
 e.textContent=opKeys(t);e.style.opacity=1;clearTimeout(e._t);e._t=setTimeout(()=>{e.style.opacity=0},7000)}
function opChips(prompt,opts,timeout,id,pick,who){const g={id,nodes:{},onPick:pick};say(who||el.name,prompt+optH(opts.map(o=>[o])));
 exO={a:el,g,id,o:opts.map(o=>[o,null])};sayT=(timeout||25)+1}
function opWalk(key){const p=OPPL[key]();OPW.key=key;OPW.to=p;el.sp=4.4;el.mode='opw';el.path=route(el,p[0],p[1])}
function opStart(id){const q=OPQ[id];if(!q||QS[q]||QA.length>=5)return;QS[q]={s:0};QA.push(q);qPlace()}
function opAct(a){
 if(a.k==='say'){const who=/^BAKER/.test(a.key)?'Marta Millwheel':el.name;if(OPW.pend){const id=OPW.pend;OPW.pend=null;
   opChips(a.text,['I will do it.','Not now.'],40,'opq',i=>OP.on('questTalk',i?{id,decline:1}:{id,accept:1}),who)}
  else say(who,a.text)}
 else if(a.k==='hint')opHint(a.text);
 else if(a.k==='box')opChips(a.text,a.opts,a.timeout,a.id,i=>OP.on('reply',{id:a.id,n:i}));
 else if(a.k==='boxclose'){if(exO&&exO.g&&(exO.g.id===a.id||exO.g.id==='opq'||exO.g.id==='opskip'))exO=null;if(a.why==='timeout'||a.why==='away')$('say').hidden=true}
 else if(a.k==='walk')opWalk(a.key);
 else if(a.k==='quest'){if(a.op==='offer'){OPW.pend=a.id}else if(a.op==='start'){OPW.pend=null;opStart(a.id)}}
 else if(a.k==='coin'){if(OPW.paid>0){OPW.paid--;return}   // qst.js already paid its own reward
  if(typeof EC!=='undefined'&&EC&&a.drips)pay(EC.chest,EC.player,a.drips*DR,'Opening errand',1);if(a.loaves)INV.Bread=(INV.Bread||0)+a.loaves}}
function opFrame(dt){
 if(!started)return;const d0=OPW.lx==null?0:Math.hypot(PL.x-OPW.lx,PL.z-OPW.lz);OPW.lx=PL.x;OPW.lz=PL.z;
 let atStop=false;if(OPW.to&&el.mode==='opw'){const dd=Math.hypot(el.x-OPW.to[0],el.z-OPW.to[1]);if(dd<6||!el.path.length){atStop=true;el.path=[]}}
 let pad=false;try{pad=[...(navigator.getGamepads?navigator.getGamepads():[])].some(g=>g&&g.connected)}catch(e){}
 const acts=OP.tick(dt,{px:PL.x,pz:PL.z,sx:el.x,sz:el.z,moveDelta:d0<4?d0:0,sprint:!!(keys.ShiftLeft||keys.ShiftRight),pad,atStop});
 for(const a of acts)opAct(a);
 if(el.mode==='opw'&&OP.S.stage==='free'&&OP.S.tour==='done')el.mode='follow';
 if(OP.S.stage==='free'){for(const k of['bakery','pillar','yard']){const p=OPPL[k](),inn=Math.hypot(PL.x-p[0],PL.z-p[1])<6;if(inn&&!OPW.in[k])OP.on('place',{key:k});OPW.in[k]=inn}}}
// Selvari talked to: true when the opening handled it
function opTalk(){const S=OP.S;
 if(S.stage==='free'&&S.tour==='skipped'||S.stage==='rest'&&S.tour==='on'){OP.on('talk');return true}
 if(S.stage==='walk'||S.stage==='stop'){if(exO&&exO.a===el)return true;
  opChips(OPD.lines['SKIP-ASK'],['Enough for now.','Keep going.'],15,'opskip',i=>{if(!i){OP.on('skip');el.path=[];OPW.to=null}});return true}
 return S.stage!=='free'}
function opStep(id,last){const m=OPQR[id];if(!m)return;if(last)OPW.paid++;OP.on('questStep',{id:m,last})}
// after a load: the tour continues from where it was (the walk target and queued lines are not saved)
function opResume(){const S=OP.S;if(S.stage==='free'){el.mode=S.tour==='done'?'follow':'opw';return}el.mode='opw';
 if(S.stage==='walk'&&S.stop>=0)opWalk(OPENING.STOP_PLACE[OPENING.STOPS[S.stop]]);else if(['stop','close','choice'].includes(S.stage))S.stage='rest'}
el.mode='opw';el.path=[];
OORT.on('frame','opening',dt=>opFrame(dt));
OORT.save.register('opening',{version:1,order:16,save:()=>OP.state(),load:d=>{if(d){OP.load(d);opResume()}}});
window.__opening={OP,OPPL,opFrame,opTalk,OPW,get QA(){return QA},qStep:id=>qStep(id)};
