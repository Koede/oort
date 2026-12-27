// node civiclife.test.js
const CL=require('./civiclife.js');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const open={};for(const k in CL.PLACES)open[k]=true;
const P=o=>Object.assign({seed:5,id:3,staff:null,sick:false,admitted:false,alms:false},o),slot=(act,loc)=>({act,loc,tpl:'A'}),W=(hour,day)=>({hour,day:day||2,torrent:false});
const at=(a,s,w,p)=>CL.slotFor(P(p),a,s,w,open);
let school=0;for(let id=0;id<200;id++){const r=at({kid:1,cls:'common'},slot('browse','Z'),W(10),{id});if(r&&r.loc==='civ:school')school++}
ok(school>150,'kids go to school in the morning: '+school);
ok(!at({kid:1,cls:'common'},slot('sleep','H'),W(2)),'kids sleep at night');
ok(at({cls:'common'},slot('browse','Z'),W(10),{sick:true,admitted:true}).loc==='civ:infirmary','the sick go to the infirmary');
ok(at({cls:'worker',job:'mason'},slot('work','S'),W(10),{sick:true}).loc==='H','a sick worker stays home without a bed');
ok(at({cls:'worker',job:'mason'},slot('work','S'),W(12))===null,'crews keep working');
ok(at({cls:'common'},slot('browse','Z'),W(10),{staff:'school'}).loc==='civ:school','the teacher goes to school');
for(const k in CL.PLACES){const D=CL.PLACES[k];ok(D.staff||D.visit||k==='infirmary',k+' does something')}
for(const f of require('fs').readdirSync(__dirname+'/civics').filter(f=>f.endsWith('.js')))ok(CL.PLACES[f.replace('.js','')],'building '+f+' has a use in civiclife.js');
// every building in the town kit has a use
const fs=require('fs'),defs=[],CIVICS={def:k=>{ok(!defs.some(x=>x.id===k.id),'duplicate '+k.id);defs.push(k)}};
const src=['kit'].concat(fs.readdirSync(__dirname+'/town').filter(f=>/^rows.*\.js$/.test(f)).map(f=>f.slice(0,-3)).sort()).map(f=>fs.readFileSync(__dirname+'/town/'+f+'.js','utf8')).join('\n');
const TOWN=new Function('CIVICS','module',src+';return TOWN')(CIVICS);
ok(defs.length>=140,'town kit buildings: '+defs.length);
for(const k of defs){const row=CL.fromUse(TOWN.USES[k.id]);ok(row.staff||row.visit||row.beds||row.give||row.boost,k.name+' does something');ok(k.pop<=100&&k.cost>0&&k.hw>=1.5,k.name+' numbers')}
{const n=CL.fromUse({name:'Beacon',job:'Beacon keeper',hours:[17,21]});ok(n.staff[0]===17&&n.staff[1]===21,'a keeper can work evening hours');ok(CL.fromUse({name:'X',job:'Y'}).staff[0]===8,'default hours stay 8 to 17')}
const BOOSTS=['haul','build','fire','health','caravan'];for(const k of defs){const u=TOWN.USES[k.id];if(/^hm(1[5-9]|[2-4])/.test(k.id))for(const b in u.boost||{})ok(BOOSTS.includes(b),k.name+' boost '+b+' has an effect in effects()')}
{const cc=CL.craftCfg({sellCap:60,sellShare:.72},{craft:20,trade:12});ok(cc.sellCap===84&&Math.abs(cc.sellShare-.78)<1e-9,'craft and trade bonuses reach the market: '+JSON.stringify(cc));ok(CL.craftCfg({sellCap:60,sellShare:.72},{}).sellCap===60,'no bonus, no change')}
{for(const id in TOWN.USES){CL.PLACES[id]=CL.fromUse(TOWN.USES[id]);open[id]=true}
 const cnt={};for(let id=0;id<300;id++){const r=CL.slotFor(P({id}),{kid:1,cls:'common'},slot('browse','Z'),W(16),open);const k=r?r.key:'none';cnt[k]=(cnt[k]||0)+1}
 ok(Object.keys(cnt).length>=5,'children spread over the places open at 16:00: '+JSON.stringify(cnt));ok((cnt.hm40|0)>10,'the treehouse gets visitors: '+(cnt.hm40|0))}
// keepers are paid by the Crown, within the Chest's reserve
{ok(CL.wageOf('school')===8&&CL.wageOf('limekiln')===6&&CL.wageOf('hm1')===0,'wage by building');
 const staff=[[1,'school'],[2,'limekiln'],[3,'firewatch']];
 ok(CL.wages(staff,1000,20).length===3,'a full Chest pays every keeper');
 ok(CL.wages(staff,50,20).length===0,'under the reserve nobody is paid');
 const w=CL.wages(staff,60+10,20);ok(w.length===2&&w[1][1]===2,'the wage bill never passes the Chest: '+JSON.stringify(w))}
// building tags for barks
{ok(CL.tagsFor('civ:school','school').join()==='at:school,keeper:school','keeper tags');ok(CL.tagsFor('civ:school',null).join()==='at:school','visitor tags');ok(CL.tagsFor('H','school').length===0,'no tags at home')
 const BKD=require('./barks.data.js');let n=0;for(const[g]of BKD.barks)for(const t of g){const m=/^(at|keeper):(\w+)$/.exec(t);if(m){n++;ok(CL.PLACES[m[2]],'bark tag '+t+' names a building')}}ok(n>=20,'building barks: '+n)}
const t=CL.totals({a:1,b:1},{a:{give:{bread:20}},b:{give:{bread:20}}});ok(t.give.bread===24,'goods are capped');
console.log(`${n-bad}/${n} passed`);process.exit(bad?1:0);
