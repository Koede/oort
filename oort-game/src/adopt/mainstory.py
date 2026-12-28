# adopt group: mainstory (modules/mainstory.js, dlg/mainstory.json): the ten-chapter main story, opened by town size (Forest, 27 Dec 2026).
# A story, chapter or side, is a list of steps and scenes in the JSON; this file plays them. How to add one: mainstory.ADOPT.md.
# Each runs as an ordinary errand in QD/QSTEPS, so the journal line, the beam, the trail and the 'quests' save section need nothing new.
import json as _ms_json
_MS_SRC=open('/mnt/project-files/oort-game/modules/mainstory.js',encoding='utf8').read()
_MS_TXT=open('/mnt/project-files/oort-game/dlg/mainstory.json',encoding='utf8').read()
_ms_json.loads(_MS_TXT)
_MS_GEAR=open('/mnt/project-files/oort-game/src/adopt/mainstory.gear.js',encoding='utf8').read()
_MS_GLUE=r"""
(function(){try{
const TX=__TX__,M=MAINSTORY.create();
const S={quiet:0,await:0,held:0,scene:null,row:null,rowT:0};
const S_=typeof BIG!=='undefined'?BIG[4]:null;
const G=__GEAR__;
// ---------- the people a story may ask for ----------
// name: who they are. cls: who stands in if that person never came. bring: they come through the gate for this story (id of their written lines)
const CAST={queen:{cls:'queen'},aurelith:{name:'Aurelith Voss',cls:'seer'},caldris:{name:'Caldris',cls:'seer'},halvard:{name:'Steward Halvard Oake',cls:'ruler'},
 thessaly:{name:'Thessaly Quill',cls:'scholar',bring:'thessaly_quill'},dosk:{name:'Dosk Hallowell',cls:'scholar'},rhosyn:{name:'Captain Rhosyn Ironstep',cls:'warden'},
 tamsin:{name:'Tamsin Reel',cls:'warden',bring:'tamsin_reel',title:'Gauge Keeper'}};
if(DLG.npcs&&!DLG.npcs.some(n=>n.id==='tamsin_reel'))DLG.npcs.push(TX.people.tamsin_reel);
const cls=c=>agents.filter(a=>a.cls===c&&!a.captain&&!a.qh);
function who(k){if(k==='selvari')return el;const c=CAST[k];if(!c)return null;
 return c.name&&agents.find(a=>a.name===c.name)||(c.cls==='queen'?cls('queen')[0]:cls(c.cls).find(a=>a.own)||cls(c.cls)[0])||el}   // nobody of that kind in town: Selvari speaks for them
function bring(k){const c=CAST[k];if(!c||!c.bring||agents.some(a=>a.name===c.name))return;
 const a=addAgent(person(c.cls),73,-6,{sp:c.cls==='scholar'?1.9:2});dress(a,c);log(`Day ${day}: ${c.name} comes through the Diviners' Gate.`)}
function dress(a,c){const p=DLG.npcs.find(n=>n.id===c.bring);a.name=c.name;a.title=c.title||a.title;a.own=1;a.dlgA=1;if(p){a.pn=p;DUSED.add(p.id)}}
// a voice at the table: someone who speaks in a scene without the game moving them there
const V={};const voice=n=>V[n]||(V[n]={name:n,path:[],x:0,z:0});
// ---------- places ----------
const tav=()=>{const t=window.__TAV&&__TAV.M,k=t&&t.T&&t.T[0],d=k&&k.open&&t.door(k);return d?[d.x+d.nx*4.4,d.z+d.nz*4.4]:[3,-48]};
const crown=()=>lots.find(l=>l.kind==='great'&&!l.lodge);
const PIL=[7,-54];                     // beside the Gauge Pillar, the place the opening errand uses
// the crown room: the Tower's ground floor, open as soon as that storey is walled (Forest, 28 Dec 2026). One pocket room behind the Tower's door, like every other house.
// how much of that storey stands, counted in its own pieces: a player who helps to build may lay higher ones first (buildhelp.js swaps them forward in L.ps)
const walled=()=>{const L=crown();if(!L||!L.ps||!L.ps.length)return L&&(L.done||L.openFloor)?1:0;if(L.done||L.openFloor)return 1;
 let n=0,up=0;for(let i=0;i<L.ps.length;i++){const p=L.ps[i];if(p.ph===2&&!p.sc&&p.y-L.y<3.9){n++;if(i<L.placed)up++}}return n?up/n:0};
const inCourt=()=>typeof EN!=='undefined'&&EN.inside()&&!!EN.lot&&EN.lot===crown();
function court(){const L=crown();if(!L||L.interiorLayout||walled()<1)return;L.openFloor=1;L.host=()=>cls('queen')[0]||null;L.interiorLayout=G.court;
 if(!M.flag('court')){M.flag('court',1);if(cls('queen').length)log(`Day ${day}: ${TX.court.news}`)}if(M.on)qPlace()}
// a step that belongs in that room is played there once it stands; until then it is an ordinary talk, so a chapter begun before the room was built carries on
const kind=p=>p.room&&crown()&&crown().openFloor?'act':p.k,at=p=>PLACE[p.room||p.at]();
const PLACE={crown:()=>{if(inCourt()){const b=EN.sh.bounds,k=EN.sh.keeper;return k?[k.x,k.z+1.5,EN.sh.floor]:[(b.x0+b.x1)/2,(b.z0+b.z1)/2,EN.sh.floor]}const L=crown(),z=ENTER.zone(L,{blk:L.b&&!L.b.enter?L.b:null});return[z.x,z.z]},pillar:()=>PIL,murmur:()=>CAVE,pool:()=>[-15,-9],yard:()=>YARD,bakery:()=>[BK.x-3,BK.z+5],plaza:()=>[0,-45],tavern:tav,mouth:()=>[71,-5],
 doors:()=>[-27,-46,-20],back:()=>[3,-58,-20],ledge:()=>[3,-58,-20],bank:()=>[-18,-52,-20],landing:()=>[-27.4,-15,-20],footing:()=>[-88,-58,-40],
 tower:()=>{const L=crown();return L?[L.sx,L.sz]:[0,-186]}};
// ---------- conditions, words and effects ----------
const did=id=>!!(QS[id]&&QS[id].done),deepF=()=>step(CAVES[1].f),caveF=()=>step(CAVES[0].f);
const built=()=>{const L=crown();return L?(L.done?1:L.ps&&L.ps.length?L.placed/L.ps.length:0):0};
// what a story may ask of the town besides its size; HOPE says it to the player in the ledger
const free=()=>{try{return OP.S.stage==='free'}catch(e){return true}};       // the tour is over, finished or skipped
const skipped=()=>{try{return free()&&OP.S.tour==='skipped'}catch(e){return false}};
const HAS={tour:free,queen:()=>cls('queen').length>0,reading:()=>M.has('mq02')||typeof DIV!=='undefined'&&DIV.S.full>0,q12:()=>did('q12'),ilvene:()=>did('q03'),
 factions:()=>M.known(did).length>=3,bell:()=>agents.length>=250||M.clues.includes('02')&&M.clues.includes('07'),clues:()=>M.clues.length>=MAINSTORY.NEED,
 sq06:()=>M.has('sq06'),sq07:()=>M.has('sq07'),sq08:()=>M.has('sq08'),tower:()=>built()>=.8,crown:()=>walled()>=1};
const HOPE={crown:'when the Great Diviner Tower has its ground floor, and the Queen a room in it',tour:'when Selvari has shown you the city',queen:'when the Queen comes to Oort',reading:'when you have read a cave',q12:'when Steward Halvard Oake\'s errand, the unread house, is done',
 ilvene:'when Ilvene Marrowmere has her missing reading',factions:'when three of the town\'s houses know you',bell:'when you have looked into the two bells: the pillar\'s and the one at the Cave Mouth',
 clues:'when you have found five of the eight clues',sq06:'when Selvari has climbed the Crown Stair',sq07:'when Selvari has looked into the pool',sq08:'when Selvari has gone down the last stair',tower:'when the Great Diviner Tower is four fifths built'};
const ctx=()=>({pop:agents.length,has:k=>!!(HAS[k]&&HAS[k]())});
const CMP={'>=':(a,b)=>a>=b,'<=':(a,b)=>a<=b,'>':(a,b)=>a>b,'<':(a,b)=>a<b};
const VAL={candour:()=>M.candour(),trust:()=>M.trust()};
function when(c){if(!c)return true;if(c[0]==='!')return !when(c.slice(1));const m=/^(\w+)(>=|<=|>|<)(-?\d+)$/.exec(c);if(m)return CMP[m[2]]((VAL[m[1]]||(()=>M.standing(m[1],did)))(),+m[3]);
 const[k,v]=c.split(':');return k==='flag'?!!M.flag(v):k==='game'?!!FLAGS[v]:k==='flow'?step(omen.f)===+v:k==='cave'?caveF()===+v:k==='clue'?M.clues.includes(v):k==='done'?M.has(v):k==='lead'?lead()===v:k==='room'?inCourt():false}
const pickOf=x=>{if(typeof x==='string')return x;const r=(x||[]).find(p=>when(p[0]));return r?r[1]:''};
const W=()=>({flow:STEP[step(omen.f)],cave:STEP[caveF()],stone:Math.round(ST.ashlar),timber:Math.round(ST.beam),bread:Math.round(ST.bread),people:agents.length,get price(){return fmtC(G.price())}});
const words=t=>{const w=W();return t.replace(/\{(w\.)?(\w+)\}/g,(m,s,k)=>s?M.word(k)||'':w[k]!=null?w[k]:m)};
// which way the town leans when it walks the three bridges
const sum=(...h)=>h.reduce((n,k)=>n+M.standing(k,did),0);
function lead(){const c=sum('CRT','MAS','STW'),o=sum('SEE','ARC')*1.4+Math.max(0,M.candour()),s=sum('BRA','SAW','WAR');return o>=c&&o>=s?'open':c>=s?'crowned':'stair'}
function act1(e){const[k,a,b]=e.split(' ');if(k==='flag')M.flag(a,1);else if(k==='game')FLAGS[a]=FLAGS[a]||1;else if(k==='candour')M.candour(+a);else if(k==='trust')M.trust(+a);
 else if(k==='clue')M.clue(a);else if(k==='fav')M.favour(a,+b);else if(k==='word')M.word(a,words(b))}
const bells={high:[[1320,3,.08]],one:[[660,2.6,.14]],two:[[660,2.6,.14],[1320,2.8,.06,.9]],low:[[392,3,.15]],inorder:[[392,3,.15],[784,3,.13,1.6]],wrong:[[784,3,.13],[392,3,.15,1.6]],peal:[[392,3,.15],[784,3,.13,.5],[588,3,.12,1],[1176,3,.08,1.5]]};
// ---------- stories as errands ----------
const list=[...MAINSTORY.CHAPTERS,...MAINSTORY.SIDES].filter(c=>c.built&&TX[c.id]);
for(const c of list){const A=TX[c.id];QD.push({id:c.id,title:c.title,giver:'Selvari',pitch:'',reward:'',completion:'',get reward(){return words(pickOf(A.reward))},set reward(v){}});
 QSTEPS[c.id]=A.steps.map(p=>{const st=[p.k,p.say,p.k==='act'?()=>PLACE[p.at]():null],name=()=>{const a=who(pickOf(p.who));return a?a.name:''};
  if(p.room){Object.defineProperty(st,0,{get:()=>kind(p)});Object.defineProperty(st,1,{get:()=>kind(p)==='act'&&!inCourt()?p.way:pickOf(p.say)});Object.defineProperty(st,2,{get:()=>kind(p)==='act'?()=>at(p):name()});return st}
  Object.defineProperty(st,1,{get:()=>pickOf(p.say)+(p.k==='act'&&PLACE[p.at]().length>2&&PL.y>-5?' (travel stop 4)':'')});if(p.k==='talk')Object.defineProperty(st,2,{get:name});return st})}
const now=()=>{const id=M.on;if(!id||!QS[id]||QS[id].done)return null;const p=TX[id].steps[QS[id].s];return p?{id,p,A:TX[id]}:null};
const offers=()=>typeof started!=='undefined'&&started?M.open(ctx()).filter(c=>TX[c.id]):[];
const offered=()=>offers()[0]||null;
const busy=()=>!!exO||!$('say').hidden;
const near=(a,x,z,r)=>Math.hypot(a.x-x,a.z-z)<r,level=a=>Math.abs(a.y-PL.y)<4;
function accept(id){if(!M.start(id))return;for(const p of TX[id].steps){(p.bring||[]).forEach(bring);if(p.k==='talk')for(const k of typeof p.who==='string'?[p.who]:p.who.map(x=>x[1]))bring(k)}
 if(!QS[id]||QS[id].done)QS[id]={s:0};if(!QA.includes(id))QA.push(id);qPlace()}
// ---------- the invitation: Selvari brings every story ----------
function offer(c){c=c||offered();S.off=null;if(!c)return;const id=c.id,A=TX[id],sk=skipped()&&id==='mq01';M.asked(id,1);
 gShow(el,{id:'MS'+id,nodes:{a:{s:sk?A.offerSkipped:A.offer,o:[['I will be there.','y'],['Another day.','n']].concat(sk?[['Show me the city first.','t']]:[])},
  y:{f(){accept(id);return A.accept}},n:{s:A.decline},t:{f(){M.asked(id,0);setTimeout(()=>OP.on('talk'),40);return ''}}}},'a')}
// ---------- scenes ----------
// a node: s (text, or [condition, text] pairs), by (who speaks, else the person of the step, else nobody), n (next), o (choices), do (effects), snd.
// effects are kept while the scene runs and applied together at its end, so leaving halfway changes nothing and it can be heard again
function play(main){const c=now();if(!c)return;const N=TX[c.id].scenes[c.p.scene],did_=new Map,g={id:'MS'+c.id+c.p.scene,ms:1,nodes:{}};S.await=0;S.scene={main,g};
 for(const k of Object.keys(N)){if(k==='start')continue;const n=N[k],last=!n.n&&!n.o,x=g.nodes[k]={by:n.by,s:typeof n.s==='string'?n.s:n.s[0][1],n:n.n,ms:1,
   f(){if(n.do&&!did_.has(k)){did_.set(k,n.do);n.do.filter(e=>/^word /.test(e)).forEach(act1)}
    if(n.snd&&S.snd!==k+c.id){S.snd=k+c.id;(bells[n.snd]||[]).forEach(b=>tone(b[0],b[1],b[2],b[3]||0))}
    const t=words(pickOf(n.s));return last?t+end(c,did_):t}};
  if(n.o)x.oF=()=>n.o.filter(o=>when(o[2])).map(o=>[words(o[0]),o[1]])}
 if(main===el||c.p.with)el.path=[];S.snd='';gShow(main,g,N.start?pickOf(N.start):'1')}
function end(c,fx){if(S.scene&&S.scene.over)return S.scene.tail;for(const l of fx.values())l.filter(e=>!/^word /.test(e)).forEach(act1);S.scene.over=1;
 const id=c.id,fin=QS[id].s+1>=TX[id].steps.length;if(fin&&!M.finish(id))return S.scene.tail='';if(!fin&&c.p.rest)M.hold();
 const t=qStep(id);if(fin){try{if(typeof JOURNAL!=='undefined')JOURNAL.note('chapter',{key:id,text:words(pickOf(TX[id].diary))})}catch(e){}if(G.done)G.done(id)}
 return S.scene.tail=fin&&t?'<br>'+t:''}
// who speaks each node: a real person of the step, Selvari, or a voice
{const _g=gShow;gShow=function(a,g,id,pre){if(g&&g.ms){const n=g.nodes[id],b=n&&n.by,m=S.scene?S.scene.main:a;a=b==null?m:b==='selvari'?el:b===''?voice(''):voice(b);if(a!==el&&!agents.includes(a)){a.x=PL.x;a.z=PL.z}}return _g.call(this,a,g,id,pre)}}
const running=()=>exO&&exO.g.ms&&S.scene&&exO.g===S.scene.g;
const again=()=>{if(exO.o.length===1)dlgKey(0);else gShow(exO.a,exO.g,exO.id)};
const hour=p=>p.when==='dawn'?MAINSTORY.isDawn(dayF):p.when==='evening'?dayF>=.66||dayF<.12:p.when==='night'?dayF>=.78||dayF<.2:true;
// pressing the key at the place of the running step
function press(){if(running())return void again();const c=now();if(!c||kind(c.p)!=='act')return '';const p=c.p,P=at(p);
 if(p.room)return inCourt()?void play(voice(who(pickOf(p.who)).name)):TX.court.door;
 if(c.id==='mq01'&&!free())return TX.busy;
 if(M.waiting)return (TX[c.id].steps[QS[c.id].s-1]||{}).rest||'';
 if(!hour(p))return p.when==='dawn'&&dayF>=MAINSTORY.DAWN[1]&&dayF<.56?p.late:p.early;
 if(!p.with)return void play(voice(''));
 if(near(el,P[0],P[1],8)&&level(el))return void play(el);
 S.await=1;el.mode='follow';return p.coming||TX.coming}
// the errand's own place, kept separately because the journal places only the first running errand
const act={x:1e9,z:1e9,y:null,r:3.2,lab:()=>{const c=now();return c?QSTEPS[c.id][QS[c.id].s][1]:''},fn:press};acts.push(act);
function tick(dt){if(typeof started==='undefined'||!started)return;
 if((S.ct=(S.ct||0)-dt)<=0){S.ct=1;court()}
 const c=now(),P=c&&kind(c.p)==='act'?at(c.p):null;act.x=P?P[0]:1e9;act.z=P?P[1]:1e9;act.y=P&&P.length>2?P[2]:null;
 if(S.await&&(!P||!near(PL,P[0],P[1],10)||c.p.when==='dawn'&&!MAINSTORY.isDawn(dayF)))S.await=0;
 if(S.await&&!exO&&near(el,PL.x,PL.z,6)&&level(el))play(el);
 // some places she will not go: she waits where she is and walks on with you afterwards
 const alone=!!(c&&c.p.alone);if(alone&&el.mode==='follow'){el.mode='wait';el.path=[];S.held=1}else if(!alone&&S.held){S.held=0;if(el.mode==='wait')el.mode='follow'}
 if(G.tick)G.tick(dt);
 // she brings a story up herself once, in a quiet moment beside her
 if((S.offT=(S.offT||0)-dt)<=0||M.on){S.offT=1;S.off=M.on?null:offers().find(c=>!M.asked(c.id))}
 const o=S.off;if(!o){S.quiet=0;return}
 S.quiet=busy()||!near(el,PL.x,PL.z,9)||!level(el)?0:S.quiet+dt;if(S.quiet>12)offer(o)}
// ---------- the stair below the third landing: open for good once the wardens have taken the rope down (mainstory.gear.js) ----------
G.cut();window.__MSfloor=G.floor;window.__MSinside=()=>G.inside(PL);
// ---------- hooks ----------
// Selvari's menu gains each story while it waits; someone who skipped the tour hears of the first when they speak to her
{const _m=huMenu;huMenu=function(){const g=_m.apply(this,arguments);if(g.nodes.m)offers().slice(0,3).reverse().forEach((c,i)=>{const k='mq'+i;g.nodes.m.o.unshift([TX[c.id].menu,k]);g.nodes[k]={f(){setTimeout(()=>offer(c),40);return ''}}});return g}}
{const _t=talk;talk=function(a){const c=now();
 if(running()&&(S.scene.main===a||a===el))return again();
 // she stands beside you at the place of a step more often than not: speaking to her there is the step, when the hour is right
 if(a===el&&c&&c.p.k==='act'&&!c.p.room&&!M.waiting&&hour(c.p)&&free()){const P=PLACE[c.p.at]();if(near(PL,P[0],P[1],4)&&(P.length<3||Math.abs(PL.y-P[2])<4)){const t=press();return t?dlgSay(el,t):undefined}}
 if(c&&c.p.room&&kind(c.p)==='act'&&!running()&&a===who(pickOf(c.p.who)))return dlgSay(a,TX.court.elsewhere);
 if(c&&c.p.k==='talk'&&!running()&&a===who(pickOf(c.p.who))&&!(a===el&&!free()))return play(a);
 if(a===el&&skipped()&&el.mode==='opw'&&!(exO&&exO.a===el)&&offered())return offer();return _t.apply(this,arguments)}}
OORT.on('dawn','mainstory',()=>{M.dawn();G.raise();G.pay()},{order:32});
OORT.on('frame','mainstory',dt=>tick(dt),{order:78});
OORT.save.register('mainstory',{version:MAINSTORY.VER,order:94,save:()=>M.save(),load:d=>{M.load(d);S.await=S.quiet=S.held=0;S.scene=null;
 // the errand and the story are saved in two sections: the story decides
 for(const c of list){const id=c.id,q=QS[id],i=QA.indexOf(id),n=TX[id].steps.length;
  if(M.on===id){if(!q||q.done||!(q.s>=0&&q.s<n))QS[id]={s:0};if(i<0)QA.push(id)}
  else{if(i>=0)QA.splice(i,1);if(M.has(id))QS[id]={s:n,done:1};else delete QS[id]}}
 for(const k of Object.keys(CAST)){const c=CAST[k],a=c.bring&&agents.find(a=>a.name===c.name);if(a)dress(a,c)}
 if(G.load)G.load();court();qPlace()}});
// ---------- the ledger, Town tab ----------
function rows(){const R=[],c=now(),D=M.done;if(D.length>3)R.push(['Stories heard',String(D.length),D.map(M.title).join(', ')+'.']);else for(const id of D)R.push(['Story',M.title(id),'Heard to the end.']);if(c)R.push(['Story',M.title(c.id),pickOf(c.p.say)+'.']);
 const w=M.waits(ctx()),n=M.next(),o=offers();
 if(!c&&o.length)R.push(['Story','Selvari has something to tell you','Ask her when you are ready.']);
 if(n&&w!=='done'&&w!=='soon'&&!(c&&c.id===n.id))R.push(['The next chapter',w==='pop'?`When ${n.pop} people live in Oort`:HOPE[w]?HOPE[w][0].toUpperCase()+HOPE[w].slice(1):'',w==='clues'?`${M.clues.length} found so far.`:w==='factions'?'Errands, and what you choose in the story, both count. So far: '+(M.known(did).map(h=>MAINSTORY.HOUSES[h]).join(', ')||'none')+'.':w==='crown'?`Its walls are ${Math.floor(walled()*100)} percent up.`:'']);
 for(const k of M.clues)R.push(['Clue',TX.clues[k],'']);
 if(G.charter())R.push(['The Tower',TX.mq10.reward.find(x=>when(x[0]))[1].replace(', with your name on it',''),'']);
 if(G.due())R.push(['The weir and the bridge',`${fmtC(G.due())} still to pay`,`Of ${fmtC(G.price())}, out of the Tower Fund and what the Crown Chest can spare.`]);
 const p=MAINSTORY.plain(M.candour());if(p)R.push(['Your name',p,'']);
 const kn=M.known(did);if(M.has('mq03')&&kn.length)R.push(['Who knows you',kn.map(h=>MAINSTORY.HOUSES[h]).join(', '),'']);
 return R}
window.__MS={M,TX,G,S,QS,pick:pickOf,
 order:MAINSTORY.CHAPTERS.reduce((r,c)=>{const add=id=>{r.push(id);MAINSTORY.SIDES.filter(x=>x.after===id).forEach(x=>add(x.id))};add(c.id);return r},[]).filter(id=>list.some(c=>c.id===id)),PIL,PLACE,CAST,HAS,sleep:()=>sleep(),offer,offers,offered,press,atPillar:press,now,who,tick,rows,lead,built,walled,kind,at,inCourt,court,did,owns:id=>!!TX[id]&&id in QSTEPS&&list.some(c=>c.id===id),
 ground:(x,z,y)=>ground(x,z,y),stands:(x,z,y)=>y==null?!blocked(x,z)&&ground(x,z,hAt(x,z)+.5)!==null:ground(x,z,y+.6)!==null};
}catch(e){console.warn('mainstory adopt',e)}})();
"""
_ms_i=s.rfind("// ---------- seed the city ----------");assert _ms_i>0
s=s[:_ms_i]+("\n// ---------- adopt group: mainstory (mainstory.js) ----------\n"+_MS_SRC.replace("if(typeof module!=='undefined'&&module.exports)module.exports=MAINSTORY;\n",'')+_MS_GLUE.replace('__GEAR__',_MS_GEAR).replace('__TX__',_MS_TXT.replace('</','<\\/'))+"\n")+s[_ms_i:]
# the journal's own act for a story step plays its scene instead of simply ticking the step
rep("lab:st[1],fn(){return qStep(id)}}","lab:st[1],fn(){return window.__MS&&__MS.owns(id)?__MS.press():qStep(id)}}")
# the compass points below ground too: any third number of a place is its height (the errands already do this)
rep("y:p===CAVE?CAVE[2]:null,lab:st[1]}}","y:p.length>2?p[2]:null,lab:st[1]}}")
# the stair below the third landing is ground like any other, and the third-person camera steps inside the walker's head there, as it does indoors
rep("if(window.__EN)window.__EN.ground(x,z,t);","if(window.__EN)window.__EN.ground(x,z,t);if(window.__MSfloor)window.__MSfloor(x,z,t);")
rep("inRoom=!!(en&&en.state&&en.state!=='out');","inRoom=!!(en&&en.state&&en.state!=='out')||!!(window.__MSinside&&window.__MSinside());")
# the river after the Great Reading, now and in the forecast (mainstory.gear.js says by how much; 0 until then)
rep("const flow=c=>clamp(.5+.33","const flow=c=>clamp(.5+(window.__MSflow||0)+.33")
rep("const qlFl=(c,t)=>clamp(.5+.33","const qlFl=(c,t)=>clamp(.5+(window.__MSflow||0)+.33")
# ledger, Town tab: the chapters, above the diary
rep("safe(()=>{const N=gv('__NAMING');","safe(()=>{const M=gv('__MS');if(M)for(const r of M.rows())add(r[0],r[1],r[2])},0);\n  safe(()=>{const N=gv('__NAMING');")
