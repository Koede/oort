// Headless tests for stories.js. Run: node oort-game/modules/stories.test.js
const ST=require('./stories.js'),D=require('./stories.data.js'),V=require('./stories.voices.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const src=require('fs').readFileSync(__dirname+'/stories.js','utf8');
ok(!/Math\.random/.test(src),'no Math.random');
ok(!/[—–]/.test(src+require('fs').readFileSync(__dirname+'/stories.data.js','utf8')+require('fs').readFileSync(__dirname+'/stories.voices.js','utf8')),'no dashes in module text');
const mk=(n,o)=>Object.assign({name:'Wren Tolliver'+n,cls:'common',x:n,z:0,job:n%2?'baker':'',sid:'p'+n},o||{});
let people=[];const mkw=seed=>{ST.reset();ST.cfg.tone='mixed';ST.cfg.on=1;people=[];for(let i=0;i<40;i++)people.push(mk(i));people.push(mk(99,{cls:'scholar',own:1,pn:{id:'sc_1'}}));
 ST.install({seed:()=>seed,key:a=>a.sid,people:()=>people,name:a=>a.name,job:a=>a.job,home:a=>'the Cove',working:a=>!!a.job,env:()=>({dayLen:480})});return people};
// ---- data ----
ok(Object.keys(D.KINDS).length===10&&Object.keys(D.T).length===10,'10 deed kinds, all with templates');
let bad=0;for(const k in D.T)for(const t of D.TONES){const x=D.T[k][t];if(!x||x.greet.length<2||x.idle.length<3||x.open.length<1||x.ask.length<2)bad++}ok(!bad,'every kind has all three tones, filled');
ok(V.count>=5000&&V.ARCH.length>=40,'5,000+ speech voices ('+V.count+', '+V.ARCH.length+' archetypes)');
// ---- voices ----
mkw(7);const ids=new Set;for(let i=0;i<3000;i++)ids.add(ST.voiceOf('k'+i).id);ok(ids.size>1000,'3000 people draw '+ids.size+' distinct voices');
const A=ST.say('k1','Hello, friend. I work here.',1),B=ST.say('k1','Hello, friend. I work here.',1);ok(A===B,'same person, same line, same voice output');
const outs=new Set;for(let i=0;i<300;i++)outs.add(ST.say('v'+i,'The bread is warm today. Come and take some.',1));ok(outs.size>150,'one line comes out '+outs.size+' different ways across 300 people');
mkw(8);ok(ST.say('k1','The bread is warm today.',1)!==undefined,'say works for another seed');
// ---- builder: all kinds x tones x 60 people ----
let n=0,slot=0,dash=0,long_=0,nospace=0,gr=0;mkw(11);
for(const kind of Object.keys(D.T))for(const tone of D.TONES)for(let i=0;i<60;i++){const p=ST.build({key:'b'+i,name:'Ada Marsh',job:'baker',home:'the Cove',kind,tone,extra:['loss']});n++;
 const all=[p.greet,...p.lines.map(l=>l[1]),...p.graphs[0].nodes.s.o.map(o=>o[0]),p.graphs[0].nodes.s.s,p.graphs[0].nodes.a.s,p.graphs[0].nodes.b.s];
 for(const s of all){if(/\{|\}|undefined|NaN/.test(s))slot++;if(/[—–]/.test(s))dash++;if(s.length>260)long_++;if(/\s{2,}|,,/.test(s))nospace++}
 if(!p.id||!p.graphs[0].id.startsWith('STY-')||p.graphs[0].nodes.s.o.length!==2||!p.generated||!p.story.summary)gr++}
ok(slot===0&&dash===0&&long_===0&&nospace===0&&gr===0,'built '+n+' personas: no open slots, dashes, runaway lines or bad graphs');
const p1=ST.build({key:'z',name:'Ada Marsh',job:'baker',home:'the Cove',kind:'house',tone:'w'}),p2=ST.build({key:'z',name:'Ada Marsh',job:'baker',home:'the Cove',kind:'house',tone:'w'});
ok(JSON.stringify(p1)===JSON.stringify(p2),'build is pure and deterministic');
const p3=ST.build({key:'zz',name:'Ada Marsh',job:'baker',home:'the Cove',kind:'house',tone:'w'});ok(JSON.stringify(p1.lines)!==JSON.stringify(p3.lines),'different person, different telling');
ok(p1.story.props.length>0&&ST.homeProps('loss').length>0,'home props for enterable homes');
// ---- tone setting ----
mkw(5);ST.cfg.tone='y';ok(ST.build({key:'t',name:'A B',kind:'loss'}).story.tone==='y','tone y forced');ST.cfg.tone='mixed';const tones=new Set;for(let i=0;i<60;i++)tones.add(ST.build({key:'m'+i,name:'A B',kind:'loss'}).story.tone);ok(tones.size===3,'mixed tone uses all three');
// ---- promotion rules ----
{const P=mkw(21);const a=P[3];
 ok(ST.deed(a,'service')===1&&!a.pn,'a small deed alone does not promote');
 ok(ST.deed(P[40],'rescuer')===0,'authored cast people ignored');
 ok(ST.deed(a,'rescued')===3,'a strong deed (raid rescue) queues promotion');ST.tick(5);
 ok(a.pn&&a.pn.generated&&a.own===1&&a.pn.story.kind==='rescued','tick promotes: persona attached, own set');
 ok(a.pn.graphs.length===1&&a.pn.greet&&a.pn.lines.length>=3,'persona has greeting, idle lines, one graph');
 ok(ST.info(a).voice&&ST.info(a).voice.id===ST.voiceOf('p3').id,'person keeps the one voice seeded for them');
 ok(ST.deed(a,'loss')===2&&a.pn.lines.length>=4&&ST.info(a).extra.includes('loss'),'later deed adds an idle line to the story');
 ok(ST.deed(a,'festival')===2&&ST.deed(a,'haggle')===2&&ST.info(a).extra.length<=ST.cfg.maxExtra,'extra deeds capped at '+ST.cfg.maxExtra)}
{const P=mkw(22);ST.cfg.chance=1;const a=P[4];ST.deed(a,'service');ST.deed(a,'trade');ST.tick(5);ok(a.pn&&a.pn.story.kind==='trade','weak deeds add up past the threshold (service 2 + trade 3)');ST.cfg.chance=.55}
{const P=mkw(23);ST.cfg.chance=0;const a=P[5];ST.deed(a,'service');ST.deed(a,'trade');ST.tick(5);ok(!a.pn&&ST.S.stat.skipped>=1,'seeded gate can decline a weak promotion');ST.cfg.chance=.55}
{const P=mkw(24);for(let i=0;i<5;i++)ST.deed(P[i],'loss');ST.tick(5);const first=P.filter(x=>x.pn&&x.pn.generated).length;ST.tick(10);ok(first===1&&P.filter(x=>x.pn&&x.pn.generated).length===1,'min gap: one promotion per '+ST.cfg.minGap+' s');
 ST.tick(100);ST.tick(100);ST.tick(100);ST.tick(100);ST.tick(100);ok(P.filter(x=>x.pn&&x.pn.generated).length===5,'queue drains one at a time ('+P.filter(x=>x.pn&&x.pn.generated).length+')')}
{const P=mkw(25);ST.cfg.cap=3;ST.cfg.minGap=0;for(let i=0;i<8;i++)ST.deed(P[i],'loss');for(let i=0;i<20;i++)ST.tick(3);ok(P.filter(x=>x.pn&&x.pn.generated).length===3,'cap on promoted people');ST.cfg.cap=30;ST.cfg.minGap=90}
{const P=mkw(26);const r=[];for(let s=0;s<2;s++){const q=mkw(26);ST.deed(q[2],'rescuer');ST.tick(5);r.push(JSON.stringify(q[2].pn))}ok(r[0]===r[1],'same seed, same promoted story')}
{const P=mkw(27),a=P[10];ST.cfg.minGap=0;ST.cfg.serviceDays=1;for(let i=0;i<200;i++)ST.tick(3);ok(ST.S.stat.deeds>0,'long service deed fires for working people by their own time on the job, not a day number');ST.cfg.serviceDays=6}
// ---- save, load, migrate ----
{const P=mkw(31);ST.cfg.minGap=0;ST.deed(P[1],'rescuer');ST.deed(P[2],'loss');ST.tick(5);ST.tick(5);ST.deed(P[1],'festival');const before=JSON.stringify([P[1].pn,P[2].pn]);const d=JSON.parse(JSON.stringify(ST.save()));
 ok(d.v===ST.VER&&d.done.length===2,'save section has version and 2 stories');
 const Q=mkw(31);ST.load(d);ok(Q.every(x=>!(x.pn&&x.pn.generated)),'load alone does not touch agents');ok(ST.reattach()===2,'reattach restores 2 promoted people');ok(JSON.stringify([Q[1].pn,Q[2].pn])===before,'reloaded personas are identical');
 ST.load({done:[{key:'p1',kind:'bogus'},null,{key:5},{key:'p3',kind:'loss',extra:['zzz','festival','festival','festival'],name:7,tone:'q'}],svc:[['p4','x'],['p5',12],7],cfgTone:'nope'});
 ok(ST.S.done.size===1&&ST.S.done.get('p3').tone==='p'&&ST.S.done.get('p3').extra.length<=2&&ST.S.svc.size===1,'junk-safe load');
 ST.load(null);ST.load(undefined);ST.load('x');ST.load(42);ok(ST.S.done.size===0,'null and odd input load empty');
 ST.load(['p1','p2',9],0);ok(ST.S.done.size===2&&ST.S.done.get('p1').kind==='service','migrate v0 (bare id list) to v1 stories');
 ST.load({ids:['p7']},0);ok(ST.S.done.has('p7'),'migrate v0 object with ids');
 const R=mkw(31);ST.load(ST.migrate[0](['p1']));ST.reattach();ok(R[1].pn&&R[1].pn.generated,'migrated people reattach with a built persona')}
// ---- integration shape with dlg.js: persona fields dlg.js and barks.js read ----
{const P=mkw(41);ST.cfg.chance=1;ST.deed(P[6],'bigtrade');ST.deed(P[6],'bigtrade');ST.tick(5);const pn=P[6].pn;
 ok(Array.isArray(pn.lines)&&pn.lines.every(l=>l[0]==='idle'&&typeof l[1]==='string')&&Array.isArray(pn.barks)&&Array.isArray(pn.ex)&&Array.isArray(pn.graphs),'persona matches the dlg.js shape (lines, barks, ex, graphs)');
 const g=pn.graphs[0];ok(g.nodes[g.start]&&g.nodes[g.start].o.every(o=>g.nodes[o[1]]),'graph start and option targets exist')}
console.log(fails?fails+' FAILED':'all pass');process.exit(fails?1:0)
