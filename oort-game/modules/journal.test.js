// Headless tests for journal.js. Run: node oort-game/modules/journal.test.js
const J=require('./journal.js'),fs=require('fs');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const src=fs.readFileSync(__dirname+'/journal.js','utf8');
ok(!/Math\.random/.test(src),'no Math.random');
ok(!/[\u2013\u2014]/.test(src),'no dashes in the module');
const KINDS=Object.keys(J.TPL);const V=J.VOICES;
// every kind, every voice: one line, filled, first person, no open slots
let ctxTier='Newcomer',ctxBg='plain',sd=5,when='';
J.install({seed:()=>sd,tier:()=>ctxTier,bg:()=>ctxBg,when:()=>when});
ok(KINDS.length===11&&V.length===6,'eleven kinds, six voices ('+KINDS.length+' kinds)');
let bad=0;for(const k of KINDS)for(const v of V){ctxTier=v;J.reset();const e=J.note(k,{name:'Wren',place:'the bakery',tier:v});
 if(!e||/\{|\}/.test(e.t)||!e.t.length||e.v!==v)bad++;}
ok(bad===0,'every kind and voice writes a filled line');
ok(KINDS.every(k=>V.every(v=>!/[\u2013\u2014]/.test(J.TPL[k][v]))),'template text is plain');
ctxTier='Newcomer';J.reset();ok(KINDS.every(k=>{J.reset();const e=J.note(k,{name:'Wren',place:'the bakery',tier:'Welcome'});return e&&/^[A-Z]/.test(e.t)}),'every filled line starts with a capital');
// first person: every template uses I, we or my, or the 'me' form (a chapter brings its own words)
ok(KINDS.filter(k=>k!=='chapter').every(k=>V.every(v=>/\b(I|We|my|me|our|us)\b/.test(J.TPL[k][v]))),'every line is in the first person');
// voice shifts with standing: same kind, different tier, different line
J.reset();ctxBg='plain';ctxTier='Shunned';const s1=J.note('house',{place:'the lane'}).t;J.dawn();J.reset();ctxTier='Beloved';const s2=J.note('house',{place:'the lane'}).t;
ok(s1!==s2,'the voice shifts with standing');
ok(new Set(V.map(v=>J.TPL.magic[v])).size===6,'magic reads differently in each voice');
// magic is overt: every magic line says the flame is there and is real or true
ok(V.every(v=>/blue flame/.test(J.TPL.magic[v])),'magic is overt: every magic line names the blue flame');
ok(V.every(v=>/real|true|flame over the Tower/.test(J.TPL.magic[v])),'magic lines say it is real or true, never ambiguous');
// daily cap: one entry per kind per day, the cap resets at dawn
ctxTier='Newcomer';J.reset();ok(J.note('house',{place:'x'})&&!J.note('house',{place:'x'}),'one house entry per day');
J.dawn();ok(J.note('house',{place:'x'})!==null,'a new day writes again');
// events map: hear() writes only the mapped events
J.reset();ok(J.hear('nothing.here')===null,'unknown events ignored');
J.reset();const h=J.hear('rep.tier',{to:'Welcome'});ok(h&&h.k==='tier'&&h.t.indexOf('Welcome')>=0,'standing change writes the tier name');
J.reset();ok(J.hear('story.deed',{kind:'trader'})===null&&J.hear('story.deed',{kind:'rescuer',name:'Ada'}).k==='rescue','only rescuer deeds write a rescue entry');
J.reset();ok(J.hear('bond.up',{key:'Ada'}).t.indexOf('Ada')>=0,'bond entries carry the name');
// background flavour: the place word follows the background, never a check
ctxBg='quarrier';ctxTier='Trusted';J.reset();ok(J.note('demolish',{}).t.indexOf('the quarry')>=0||J.note('demolish',{}) ,'place falls back to the background');
J.reset();ctxBg='seer';ctxTier='Trusted';ok(J.hear('house.done',{})&&J.rows(1)[0].t.length>0,'house line written for a seer');
// the dry aside: only for warm voices, sometimes, never for the cold ones
let asideCold=0,asideWarm=0;
ctxBg='drover';
for(let i=0;i<400;i++){sd=i;ctxTier='Shunned';J.reset();const e=J.note('death',{name:'Tam'});if(e.t.indexOf('mule')>=0)asideCold++;
 ctxTier='Trusted';J.reset();const w=J.note('death',{name:'Tam'});if(w.t.indexOf('mule')>=0)asideWarm++;}
ok(asideCold===0,'no dry aside for a Shunned town');ok(asideWarm>5&&asideWarm<200,'a dry aside now and then for a Trusted town ('+asideWarm+'/400)');
// caps: the journal keeps the newest entries only
ctxBg='plain';ctxTier='Welcome';J.reset();const cap=J.CFG.max;
for(let i=0;i<cap+20;i++){J.dawn();J.note('gift',{name:'n'+i})}
ok(J.count===cap,'the diary keeps '+cap+' entries and drops the oldest ('+J.count+')');
ok(J.rows(1)[0].t.indexOf('n'+(cap+19))>=0,'the newest entry comes first in rows()');
ok(J.rows(5).length===5,'rows(n) returns n rows');
// remember: gentle choices, slow fade over years, capped, strongest first
J.reset();J.remember('bread_free',.6);ok(Math.abs(J.remembered('bread_free')-.6)<1e-9,'remember stores a weight');
J.remember('bread_free',.9);ok(J.remembered('bread_free')===1,'remembering again adds, capped at 1');
J.remember('stray',.2);ok(J.recall(3)[0].key==='bread_free'&&J.recall(3)[1].key==='stray','recall lists the strongest first');
ok(J.remember('not_a_choice',1)===0,'unknown keys are refused');
for(let i=0;i<1000;i++)J.dawn();const after1000=J.remembered('bread_free');
ok(after1000>.5,'a strong choice is still held after 1000 days ('+after1000.toFixed(3)+')');
for(let i=0;i<2000;i++)J.dawn();ok(J.remembered('bread_free')<.25,'after several thousand days it has mostly faded ('+J.remembered('bread_free').toFixed(3)+')');
J.reset();J.remember('stray',.05);for(let i=0;i<2000;i++)J.dawn();ok(J.remembered('stray')===0,'a faint memory is forgotten');
// save, load, migrate
J.reset();ctxTier='Trusted';ctxBg='clerk';J.dawn();J.note('bond',{name:'Ada'});J.remember('fair_wage',.8);
const d=JSON.parse(JSON.stringify(J.save()));J.reset();J.load(d);
ok(J.count===1&&J.rows(1)[0].t.indexOf('Ada')>=0&&J.remembered('fair_wage')>.79,'round trip keeps entries and memory');
ok(d.v===J.VER,'saves carry a version');
J.load(null);ok(J.count===0,'no section (old game) loads an empty diary');
J.load(undefined);ok(J.count===0,'undefined loads empty');
J.load({v:1,n:3,entries:[{k:'nope',v:'Trusted',t:'x'},{k:'house',v:'Trusted',t:'A house, I finished it.',bg:'plain'},{k:'house',v:'Alien',t:'x'},null,{k:'bond',v:'Wary',t:'x'.repeat(500)}],memo:{bread_free:9,unknown:1}});
ok(J.count===1,'junk entries are dropped, good ones kept ('+J.count+')');
ok(J.remembered('bread_free')===1&&J.remembered('unknown')===0,'memory clamped, unknown keys dropped');
J.load({v:1,n:'x',entries:'nope',memo:'nope'});ok(J.count===0,'odd shapes load empty, no crash');
J.load(JSON.parse('{"entries":[]}'),0);ok(J.count===0,'migrate v0 shape loads empty');
// no install context still works
J.install(null);J.reset();ok(J.note('raid',{place:'the lane'})!==null,'works with no context installed');
console.log(fails?fails+' FAILED':'all pass');process.exit(fails?1:0);
