const C=require('./codex.js');let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m)}};
C.reset(7);const ev=[],ts=[];C.install({seed:7,emit:(k,d)=>ev.push([k,d.id]),toast:s=>ts.push(s)});
t(C.total()>=120,'entries loaded '+C.total());
t(C.count()===0,'starts locked');
const nm=[...C.ENT.values()].find(e=>e.cat==='Person');
t(C.meet(nm.title)&&C.has(nm.id),'meet opens person');t(C.meet(nm.title)===null,'second meet is null');
t(ev.length===1&&ev[0][0]==='codex.found'&&ts.length===1,'event and toast once');
const b=[...C.ENT.values()].find(e=>e.cat==='Building'&&e.title.length>4);
t(C.see('a finished '+b.title.toLowerCase(),['Building']).includes(b.id),'see opens building');
t(C.see('xyz',['Building']).length===0,'see ignores nonsense');
const l0=C.list('All');t(l0.some(x=>!x.found&&x.title==='Unknown entry'&&x.trig),'locked rows show hints');
t(!l0.some(x=>!x.found&&x.title!=='Unknown entry'),'locked titles hidden');
const g=C.get(nm.id);t(g&&g.body.length>40&&g.see.every(s=>typeof s.found==='boolean'),'get entry');
t(C.get(b.id+'zz')===null,'get unknown');
// hearing is seeded and repeatable
function run(seed){C.reset(seed);const a=[];for(let i=0;i<8;i++){const e=C.hear('scholar','n'+i);a.push(e&&e.id)}return a.join()}
t(run(11)===run(11),'seeded hearing repeatable');t(run(11)!==run(12),'seed changes hearing');
C.reset(3);let n=0;for(let i=0;i<500;i++)if(C.hear('seer','k'))n++;
const seerCats=new Set(C.TELLS.seer);t([...C.S.found.keys()].every(id=>seerCats.has(C.ENT.get(id).cat)),'seer tells only seer categories');
t(C.hear('seer','k')===null,'tells run out');
// save and load round trip, bad data
C.reset(3);C.hear('scholar','a');C.hear('scholar','b');C.get([...C.S.found.keys()][0]);const sv=JSON.parse(JSON.stringify(C.save()));
C.reset(3);C.load(sv);t(C.count()===2&&C.S.seen.size===1,'round trip');
C.load({found:[['NOPE',1],['CDX-001',2]],seen:['ZZ'],rum:'x'});t(C.count()<=1,'bad ids dropped');C.load(null);t(C.count()===0,'null load');
t(!/[–—]/.test(JSON.stringify([...C.ENT.values()])),'no dashes in entries');
console.log(ok+' ok, '+bad+' fail');process.exit(bad?1:0)
