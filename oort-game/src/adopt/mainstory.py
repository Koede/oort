# adopt group: mainstory (modules/mainstory.js, dlg/mainstory.json): the ten-chapter main story, opened by town size (Forest, 27 Dec 2026).
# Stage one: the chapter opener, its save section, and chapter 1, First Light. Later chapters get their own scene here and built:1 in the module.
# A chapter is an ordinary errand in QD/QSTEPS, so the journal line, the beam, the trail and the 'quests' save section need nothing new.
import json as _ms_json
_MS_SRC=open('/mnt/project-files/oort-game/modules/mainstory.js',encoding='utf8').read()
_MS_TXT=open('/mnt/project-files/oort-game/dlg/mainstory.json',encoding='utf8').read()
_ms_json.loads(_MS_TXT)
_MS_GLUE=r"""
(function(){try{
const TX=__TX__,M=MAINSTORY.create(),A=TX.mq01,ID='mq01';
const PIL=[7,-54];                     // beside the Gauge Pillar, the place the opening errand uses
const S={quiet:0,await:0,said:0};
QD.push({id:ID,title:M.title(ID),giver:'Selvari',pitch:'',reward:A.reward,completion:''});
QSTEPS[ID]=[['act',A.step,()=>PIL]];
const free=()=>{try{return OP.S.stage==='free'}catch(e){return true}};       // the tour is over, finished or skipped
const skipped=()=>{try{return free()&&OP.S.tour==='skipped'}catch(e){return false}};
// what a chapter may ask of the town besides its size; later stages add their words here
const HAS={tour:free,queen:()=>agents.some(a=>a.job==='queen')};
const ctx=()=>({pop:agents.length,has:k=>!!(HAS[k]&&HAS[k]())});
const offered=()=>{const c=typeof started!=='undefined'&&started&&M.ready(ctx());return c&&c.id===ID?c:null};
const busy=()=>!!exO||!$('say').hidden;
const near=(a,x,z,r)=>Math.hypot(a.x-x,a.z-z)<r;
function accept(){if(!M.start(ID))return;if(!QS[ID]){QS[ID]={s:0};QA.push(ID)}qPlace()}
// ---------- the invitation ----------
function offer(){M.asked(1);const sk=skipped();
 gShow(el,{id:'MQ01A',nodes:{a:{s:sk?A.offerSkipped:A.offer,o:[['I will be there.','y'],['Another day.','n']].concat(sk?[['Show me the city first.','t']]:[])},
  y:{f(){accept();return A.accept}},n:{s:A.decline},t:{f(){M.asked(0);setTimeout(()=>OP.on('talk'),40);return ''}}}},'a')}
// ---------- first light at the Gauge Pillar ----------
function scene(){S.await=0;const f=step(omen.f),end=asked=>()=>{finish(f,asked);return A.end+S.tail};
 el.path=[];gShow(el,{id:'MQ01',nodes:{a:{s:A.quiet,n:'b'},b:{s:A.flow[f],n:'c'},
  c:{s:A.confess,o:[[A.optAsk,'d'],[A.optRest,'e']]},d:{s:A.ask,n:'x'},e:{s:A.rest,n:'y'},x:{f:end(1)},y:{f:end(0)}}},'a')}
function finish(f,asked){S.tail='';M.flag('mq01.asked',asked);if(!M.finish(ID))return;
 const t=QS[ID]&&!QS[ID].done?qStep(ID):'';S.tail=t?'<br>'+t:'';
 try{if(typeof JOURNAL!=='undefined')JOURNAL.note('chapter',{key:ID,text:(asked?A.diaryAsk:A.diaryRest).replace('{flow}',STEP[f])})}catch(e){}}
// pressing the key at the pillar while the chapter runs
function atPillar(){
 if(exO&&exO.a===el&&exO.g.id==='MQ01'){if(exO.o.length===1)dlgKey(0);else gShow(el,exO.g,exO.id);return}
 if(!free())return A.busy;
 if(!MAINSTORY.isDawn(dayF))return dayF>=MAINSTORY.DAWN[1]&&dayF<.56?A.late:A.early;
 if(near(el,PIL[0],PIL[1],8)&&Math.abs(el.y-PL.y)<4)return void scene();
 S.await=1;el.mode='follow';return A.coming}
// the errand's own place, kept separately because the journal places only the first running errand
const act={x:1e9,z:1e9,y:null,r:3.2,lab:A.step,fn:atPillar};acts.push(act);
function tick(dt){if(typeof started==='undefined'||!started)return;
 const on=M.on===ID;act.x=on?PIL[0]:1e9;act.z=on?PIL[1]:1e9;
 if(S.await&&(!on||!MAINSTORY.isDawn(dayF)||!near(PL,PIL[0],PIL[1],10)))S.await=0;
 if(S.await&&!exO&&near(el,PL.x,PL.z,6)&&Math.abs(el.y-PL.y)<4)scene();
 // she brings it up herself once, in a quiet moment beside her
 if(M.asked()||!offered()){S.quiet=0;return}
 S.quiet=busy()||!near(el,PL.x,PL.z,9)||Math.abs(el.y-PL.y)>4?0:S.quiet+dt;if(S.quiet>12)offer()}
// ---------- hooks ----------
// Selvari's menu gains the chapter while it waits; someone who skipped the tour hears of it when they speak to her
{const _m=huMenu;huMenu=function(){const g=_m.apply(this,arguments);if(offered()&&g.nodes.m){g.nodes.m.o.unshift([A.menu,'mq']);g.nodes.mq={f(){setTimeout(offer,40);return ''}}}return g}}
{const _t=talk;talk=function(a){if(a===el&&skipped()&&el.mode==='opw'&&!(exO&&exO.a===el)&&offered())return offer();return _t.apply(this,arguments)}}
OORT.on('dawn','mainstory',()=>M.dawn(),{order:32});
OORT.on('frame','mainstory',dt=>tick(dt),{order:78});
OORT.save.register('mainstory',{version:MAINSTORY.VER,order:94,save:()=>M.save(),load:d=>{M.load(d);S.await=S.quiet=0;
 // the errand and the chapter are saved in two sections: the chapter decides
 const q=QS[ID],i=QA.indexOf(ID);
 if(M.on===ID){if(!q||q.done)QS[ID]={s:0};if(i<0)QA.push(ID)}
 else{if(i>=0)QA.splice(i,1);if(M.done.includes(ID))QS[ID]={s:1,done:1};else delete QS[ID]}
 qPlace()}});
window.__MS={M,TX,sleep:()=>sleep(),offer,offered,scene,atPillar,tick,S,PIL,rows:()=>M.done.map(id=>['Story',M.title(id),'Heard to the end.']).concat(M.on?[['Story',M.title(M.on),TX[M.on].step+'.']]:[])};
}catch(e){console.warn('mainstory adopt',e)}})();
"""
_ms_i=s.rfind("// ---------- seed the city ----------");assert _ms_i>0
s=s[:_ms_i]+("\n// ---------- adopt group: mainstory (mainstory.js) ----------\n"+_MS_SRC.replace("if(typeof module!=='undefined'&&module.exports)module.exports=MAINSTORY;\n",'')+_MS_GLUE.replace('__TX__',_MS_TXT.replace('</','<\\/'))+"\n")+s[_ms_i:]
# the journal's own act for this errand goes to the same scene instead of simply ticking the step
rep("lab:st[1],fn(){return qStep(id)}}","lab:st[1],fn(){return id==='mq01'&&window.__MS?__MS.atPillar():qStep(id)}}")
# ledger, Town tab: the chapters, above the diary
rep("safe(()=>{const N=gv('__NAMING');","safe(()=>{const M=gv('__MS');if(M)for(const r of M.rows())add(r[0],r[1],r[2])},0);\n  safe(()=>{const N=gv('__NAMING');")
