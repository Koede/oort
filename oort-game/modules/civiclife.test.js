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
console.log(`${n-bad}/${n} passed`);process.exit(bad?1:0);
