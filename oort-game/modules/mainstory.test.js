// node modules/mainstory.test.js: the chapter order, the town sizes, saves, and the rules of the writing
const M=require('./mainstory.js'),fs=require('fs'),path=require('path');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL '+m)}};
const all=M.CHAPTERS.map(c=>Object.assign({},c,{built:1})),yes={pop:1000,has:()=>true};
ok(M.CHAPTERS.length===10&&M.CHAPTERS.every((c,i)=>c.id==='mq'+String(i+1).padStart(2,'0')),'ten chapters in order');
ok(M.CHAPTERS.every((c,i)=>!i||c.pop>=M.CHAPTERS[i-1].pop),'town sizes never step down');
// a new town
let s=M.create(M.CHAPTERS.map((c,i)=>({...c,built:i?0:1})));ok(!s.ready({pop:7,has:()=>false}),'chapter 1 waits for the end of the tour');
ok(s.ready({pop:7,has:k=>k==='tour'}).id==='mq01','chapter 1 opens in a town of seven');
ok(s.start('mq01')&&!s.ready(yes),'nothing else opens while a chapter runs');ok(!s.start('mq01'),'no double start');
ok(!s.finish('mq02')&&s.finish('mq01')&&!s.finish('mq01'),'a chapter ends once');s.dawn();
ok(!s.ready(yes)&&!s.start('mq02'),'a chapter that is not built never opens');
// a large old town, all chapters built: one at a time, a dawn between
s=M.create(all);const seen=[];for(let i=0;i<10;i++){const c=s.ready(yes);if(!c)break;seen.push(c.id);s.start(c.id);s.finish(c.id);ok(!s.ready(yes),'the next one waits for a dawn');s.dawn()}
ok(seen.join()===M.CHAPTERS.map(c=>c.id).join(),'a large town still gets all ten in order: '+seen);ok(!s.ready(yes)&&!s.next(),'and then the story is over');
// size gates, and a size once reached stays reached
s=M.create(all);s.load({done:['mq01','mq02']});ok(!s.ready({pop:39,has:()=>true}),'39 is too small for chapter 3');ok(s.ready({pop:40,has:()=>true}).id==='mq03','40 opens it');
ok(s.ready({pop:31,has:()=>true}).id==='mq03','and it stays open if people leave');ok(!s.ready({pop:40,has:()=>false}),'needs are asked each time');
// saves
s=M.create();s.start('mq01');s.flag('mq01.asked',true);let t=M.create();t.load(JSON.parse(JSON.stringify(s.save())));ok(t.on==='mq01'&&t.flag('mq01.asked')===1,'a running chapter survives a save');
t.finish('mq01');let u=M.create();u.load(t.save());ok(u.done.join()==='mq01'&&!u.on&&!u.ready(yes),'a finished one stays finished');
for(const d of[undefined,null,0,'x',[],{},{done:'mq01'},{done:['mq03'],on:'mq03'},{on:'nope',best:'a',flags:7},{done:[null],flags:{'__proto__.x':1,evil:2}}]){const v=M.create();v.load(d);ok(!v.done.length&&!v.on&&v.ready(yes).id==='mq01','broken or missing save starts at chapter 1: '+JSON.stringify(d))}
// first light
ok(!M.isDawn(.19)&&M.isDawn(.2)&&M.isDawn(.24)&&M.isDawn(.33)&&!M.isDawn(.34)&&!M.isDawn(.7),'first light');
// saves from stage one: one yes or no for "she has asked", nothing about candour, clues or favour
s=M.create(all);s.load({v:1,done:['mq01'],on:null,rest:0,asked:1,best:12,flags:{'mq01.asked':1}});ok(s.asked('mq02')&&!s.asked('mq03')&&s.trust()===3&&s.candour()===0&&!s.clues.length,'a stage one save loads');
// side stories: after their chapter, one at a time with the chapters, a dawn between
const X=M.SIDES.map(x=>({...x,built:1}));s=M.create(all,X);s.load({done:['mq01','mq02','mq03']});
ok(s.open({pop:50,has:()=>false}).map(c=>c.id).join()==='cl02','a side story opens after its chapter');ok(s.open(yes)[0].id==='mq04'&&s.open(yes)[1].id==='cl02','the chapter is offered first');
ok(!s.start('cl03')&&s.start('cl02')&&!s.start('mq04')&&!s.open(yes).length,'one story at a time');s.finish('cl02');ok(!s.open(yes).length,'and a dawn before the next');s.dawn();ok(s.open(yes).length===1&&!s.start('cl02'),'a side story is told once');
t=M.create(all,X);t.load(JSON.parse(JSON.stringify(s.save())));ok(t.has('cl02')&&t.next().id==='mq04','a finished side story survives a save');
t.load({done:['mq01','cl02','sq07'],on:'cl03'});ok(t.done.join()==='mq01'&&!t.on,'a side story cannot come before its chapter');
ok(M.SIDES.every(x=>M.CHAPTERS.concat(M.SIDES).some(c=>c.id===x.after)),'every side story follows something');
// candour, trust, clues, favour
s=M.create();s.candour(1);s.candour(-3);ok(s.candour()===-2&&s.candour(-99)===-10,'candour stays within ten');ok(s.trust()===2&&s.trust(99)===10,'trust starts at two and stops at ten');
s.clue('01');s.clue('01');s.clue('99');ok(s.clues.join()==='01','a clue is found once');s.favour('SEE',2);s.favour('XXX',5);
ok(s.standing('SEE',q=>q==='q07')===3&&s.known(q=>q==='q07').join()==='SEE'&&!s.known(()=>false).length,'favour counts errands and the story');
t=M.create();t.load(JSON.parse(JSON.stringify(s.save())));ok(t.candour()===-10&&t.trust()===10&&t.clues.join()==='01'&&t.favour('SEE')===2,'all of it is saved');
s=M.create();ok(s.waits({pop:7,has:()=>false})==='tour'&&s.waits(yes)==='soon','the ledger can say what the story waits for');
s.word('heard','<b>Still</b>');t.load(s.save());ok(!/[<>]/.test(t.word('heard')),'kept words hold no markup');
// the words: every story that is built has its steps, every scene can be walked to its end, every effect is one the game knows
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'../dlg/mainstory.json'),'utf8')),built=[...M.CHAPTERS,...M.SIDES].filter(c=>c.built),lines=[];
const texts=x=>typeof x==='string'?[x]:(x||[]).map(p=>p[1]);
for(const c of built){const A=D[c.id];ok(!!A,c.id+' has words');if(!A)continue;for(const k of['menu','offer','accept','decline'])ok(typeof A[k]==='string',`${c.id} has its ${k}`);
 lines.push(A.menu,A.offer,A.accept,A.decline,...texts(A.reward),...texts(A.diary));ok(texts(A.reward).length&&texts(A.diary).length,c.id+' has a reward and a diary page');
 for(const p of A.steps){lines.push(...texts(p.say),...['early','late','coming','rest'].map(k=>p[k]).filter(Boolean));ok(p.k==='act'?!!p.at:!!p.who,`${c.id}: a place or a person`);if(p.when)ok(!!p.early,`${c.id}: says so at the wrong hour`);
  const N=A.scenes[p.scene];ok(!!N,`${c.id} scene ${p.scene}`);if(!N)continue;const seen=new Set(),todo=N.start?texts(N.start):['1'];let ends=0;
  while(todo.length){const k=todo.pop();if(seen.has(k))continue;seen.add(k);const n=N[k];ok(!!n,`${c.id}.${p.scene}.${k} exists`);if(!n)continue;if(typeof n.s!=='string')ok(n.s[n.s.length-1][0]==='',`${c.id}.${p.scene}.${k} always has something to say`);
   lines.push(...texts(n.s));if(n.o){ok(n.o.length>1,`${c.id}.${p.scene}.${k} is a real choice`);for(const o of n.o){lines.push(o[0]);todo.push(o[1])}}else if(n.n)todo.push(n.n);else ends++;
   for(const e of n.do||[])ok(/^(flag (mq|cl|sq)\d\d\.\w+|game \w+|candour -?1|trust -?[12]|clue 0[1-8]|fav (CRT|SEE|STW|ARC|MAS|SAW|WAR|BRA) \d|word [a-z]+ \{\w+\})$/.test(e),`${c.id}: effect "${e}"`)}
  ok(ends>0,`${c.id}.${p.scene} ends`);for(const k of Object.keys(N))ok(k==='start'||seen.has(k),`${c.id}.${p.scene}.${k} can be reached`)}
 const used=JSON.stringify(A).match(/flag:[\w.]+/g)||[],set=JSON.stringify(D).match(/"flag [\w.]+/g).map(x=>x.slice(6));for(const u of used)ok(set.includes(u.slice(5)),`${c.id} asks about ${u}, which something sets`)}
ok(D.mq01.scenes.A[2].s.length===4&&['Still','Steady','Swift','Torrent'].every((w,i)=>D.mq01.scenes.A[2].s[i][1].includes(w)),'one line per flow');
lines.push(D.busy,D.coming,...Object.values(D.clues));ok(M.CLUES.every(k=>D.clues[k]),'every clue has its line');
// writing rules: no dashes, no exclamation marks, no contractions, a line fits the box
for(const l of lines){ok(!/[\u2010-\u2015]|\s-\s|!/.test(l),'no dash or exclamation mark: '+l);ok(!/\w'(t|re|ll|ve|d|m)\b|\b(it|that|there|here|what|who|he|she|let|where)'s\b/i.test(l),'no contraction: '+l);ok(l.length<345,`fits the box (${l.length}): `+l)}
ok(!lines.some(l=>/\d+ (drips|dr)\b/.test(l)),'the story pays no coin');
console.log(bad?`${bad} of ${n} failed`:`mainstory: all ${n} checks passed`);process.exit(bad?1:0);
