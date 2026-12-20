// ---------- quests (q01..q12 from the Game Bible; steps mapped onto the live city) ----------
const QD=DLG.quests||[],QS={},QA=[];let qTalkN=0;
const qWho=g=>(g||'').replace(/\s*\(.*\)$/,'').replace(/^Seer /,'');
const qLot=()=>lots.filter(l=>l.active&&!l.done&&l.kind!=='great').sort((a,b)=>Math.hypot(a.x-PL.x,a.z-PL.z)-Math.hypot(b.x-PL.x,b.z-PL.z))[0]||lots[0];
const qDone=n=>lots.filter(l=>l.done&&l.kind!=='great').sort((a,b)=>Math.hypot(a.x-PL.x,a.z-PL.z)-Math.hypot(b.x-PL.x,b.z-PL.z))[n]||lots[n];
const qPool=()=>{const p=home.actions.find(a=>a.id==='HOUSE_13');return p?[p.x,p.z]:[13.9,-18.7]};
const CAVE=[-3.4,-12,-20],STAIR3=[2,-75],PLANK=[SP.x+3,SP.z+3],BASIN=[7,-53],YARD=[MY.x+2,MY.z+4],FIELD=[86,-18];
// step: [type, text shown in the journal, arg]; types: talk (a person, by name), act (a place: [x,z] or fn, optional y), talkN (n townsfolk)
const QSTEPS={
 q01:[['act','Inspect the third stair on the grand stair',()=>STAIR3],['act','Take a cypress plank from the sawpit',()=>PLANK,'cypress plank'],['act','Set the plank into the third stair',()=>STAIR3]],
 q02:[['act','Lift a flour sack at the windmill',()=>[BK.x+6,BK.z-4],'flour sack'],['talk','Deliver the sack to Marta Millwheel','Marta Millwheel']],
 q03:[['act','Read the flow at the gauge pillar in the Murmur cave',()=>CAVE],['talk','Bring the reading to Ilvene Marrowmere','Ilvene Marrowmere']],
 q04:[['talk','Take a tallow candle from Moira Candlewick','Moira Candlewick','tallow candle'],['act','Light the lantern at the head of the cellar stair',()=>[-14.5,-5.5]]],
 q05:[['act',"Take a hod from the mason's yard",()=>YARD,'hod'],['act','Lend a hand at the nearest building site',()=>{const L=qLot();return[L.sx,L.sz]}],['talk','Report to Brannoc Stonehand','Brannoc Stonehand']],
 q06:[['talk','Get silver thread from Nym Glassblower','Nym Glassblower','silver thread'],['act','Leave the thread at the Great Diviner Tower',()=>{const L=lots.find(l=>l.kind==='great');return[L.sx,L.sz]}]],
 q07:[['act','Read the water at the scrying basin in the plaza',()=>BASIN],['act','Bathe at the divining pool in your house',qPool],['talk','Return to Caldris','Caldris']],
 q08:[['talk','Take rope from Wenna Stairfoot','Wenna Stairfoot','rope'],['act','Ring the sleeping bell in the Murmur cave',()=>CAVE]],
 q09:[['talk','Take three candles from Moira Candlewick','Moira Candlewick','three candles'],['act','Light a candle at the first finished house',()=>{const L=qDone(0);return[L.x,L.z]}],['act','Light a candle at the second house',()=>{const L=qDone(1);return[L.x,L.z]}],['act','Light a candle at the third house',()=>{const L=qDone(2);return[L.x,L.z]}]],
 q10:[['act','Pick up a sack in the wheat fields',()=>FIELD],['act','Pick up a second sack',()=>[FIELD[0]+4,FIELD[1]-3]],['act','Pick up a third sack',()=>[FIELD[0]-3,FIELD[1]-5]],['act',"Load the mason's cart",()=>YARD]],
 q11:[['talkN','Talk with three townsfolk about the Brass Fish',3],['act','Read the scrying basin and bring back the word',()=>BASIN],['talk','Return to Odalys Spice-and-Salt','Odalys Spice-and-Salt']],
 q12:[['act','Inspect the house going up on the nearest site',()=>{const L=qLot();return[L.sx,L.sz]}],['act','Fetch a timber plank from the sawpit',()=>PLANK,'timber plank'],['talk','Return to Steward Halvard Oake','Steward Halvard Oake']]};
let qAct=null,qBeam=null;
function qHud(){let e=$('quest');if(!e){e=document.createElement('div');e.id='quest';e.style.cssText='margin-top:6px;color:var(--brass);font-size:13.5px';$('hud').appendChild(e)}
 const pin=QL&&QL.pin&&QA.includes(QL.pin)?QL.pin:QA[0];e.innerHTML=QA.map(id=>{const q=QD.find(x=>x.id===id),st=QSTEPS[id][QS[id].s];return `${id===pin?'📍 ':''}<b style="display:inline">${q.title}</b>: ${st[1]}${st[0]==='talkN'?` (${QS[id].n||0}/${st[2]})`:''}${typeof qlNote==='function'?qlNote(id):''}`}).join('<br>')+(QA.length>1?'<div style="opacity:.6;font-size:12px">J changes which quest the trail follows</div>':'')}
function qPlace(){if(qAct){const i=acts.indexOf(qAct);if(i>=0)acts.splice(i,1);qAct=null}
 for(const id of QA){const st=QSTEPS[id][QS[id].s];if(st[0]!=='act')continue;const p=st[2](),y=p===CAVE?CAVE[2]:(p.length>2?p[2]:null);qAct={x:p[0],z:p[1],y,r:3.2,q:id,lab:st[1],fn(){return qStep(id)}};acts.push(qAct);break}
 if(!qBeam){qBeam=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,14,12,1,true),new THREE.MeshBasicMaterial({color:0x7fe8ff,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));scene.add(qBeam)}
 qBeam.visible=!!qAct;if(qAct)qBeam.position.set(qAct.x,(qAct.y!=null?qAct.y:hAt(qAct.x,qAct.z))+7,qAct.z);qHud()}
function qStep(id,a){const q=QD.find(x=>x.id===id),S=QS[id],st=QSTEPS[id][S.s];S.s++;let t=st[3]?`You take the ${st[3]}.`:st[0]==='act'?'✓ '+st[1]+'.':'';
 if(S.s>=QSTEPS[id].length){S.done=1;QA.splice(QA.indexOf(id),1);const cm=/(\d+) (?:divining coins|drips)/.exec(q.reward);if(cm&&EC)pay(EC.chest,EC.player,+cm[1]*DR,q.title,1);if(/loaves/.test(q.reward))INV.Bread=(INV.Bread||0)+2;q.reward=q.reward.replace(/(\d+) divining coins/,(m,n)=>n+' drips');t=`<b style="display:inline">${q.title}</b> complete. `+(a?'':`${q.completion} `)+`<span style="opacity:.75">Reward: ${q.reward}</span>`;if(a){dlgSay(a,q.completion+`<br><span style="opacity:.75">${q.title} complete. Reward: ${q.reward}</span>`);t=null}tone(784,.8,.1);tone(1047,1,.08,.15)}
 qhOnStep(id,S.s);qPlace();if(t&&a)dlgSay(a,`<i>${t}</i>`);return t||undefined}
function qTalk(a){if(!QD.length)return 0;
 for(const id of QA){const st=QSTEPS[id][QS[id].s];if(st[0]==='talk'&&a.name===st[2]){qStep(id,a);return 1}if(st[0]==='talkN'&&a.cls!=='guide'&&!a.qN){a.qN=1;QS[id].n=(QS[id].n||0)+1;if(QS[id].n>=st[2])qStep(id);else qHud()}}
 if(!a.own||(a.tk||0)<1)return 0;
 const q=QD.find(q=>!QS[q.id]&&qWho(q.giver)===a.name&&!(a.qSkip>a.tk));if(!q||QA.length>=5)return 0;
 gShow(a,{id:q.id,start:'p',nodes:{p:{s:q.pitch,o:[['I will do it.','y'],['Not now.','n']]},y:{s:'Good. '+QSTEPS[q.id][0][1]+'.'},n:{s:'Then I will ask someone else. Or you, later.'}},onPick:k=>{if(k===0){QS[q.id]={s:0};QA.push(q.id);qPlace()}else a.qSkip=(a.tk||0)+4}},'p');return 1}
