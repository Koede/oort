// node modules/mainstory.test.js: the chapter order, the town sizes, saves, and the rules of the writing
const M=require('./mainstory.js'),fs=require('fs'),path=require('path');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL '+m)}};
const all=M.CHAPTERS.map(c=>Object.assign({},c,{built:1})),yes={pop:1000,has:()=>true};
ok(M.CHAPTERS.length===10&&M.CHAPTERS.every((c,i)=>c.id==='mq'+String(i+1).padStart(2,'0')),'ten chapters in order');
ok(M.CHAPTERS.every((c,i)=>!i||c.pop>=M.CHAPTERS[i-1].pop),'town sizes never step down');
// a new town
let s=M.create();ok(!s.ready({pop:7,has:()=>false}),'chapter 1 waits for the end of the tour');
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
// writing rules: no dashes, no exclamation marks, no contractions from Selvari, four flows
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'../dlg/mainstory.json'),'utf8')).mq01,lines=Object.values(D).flat();
ok(D.flow.length===4&&['Still','Steady','Swift','Torrent'].every((w,i)=>D.flow[i].includes(w)),'one line per flow');
for(const l of lines){ok(!/[\u2010-\u2015]|\s-\s|!/.test(l),'no dash or exclamation mark: '+l);ok(!/\w'(t|s|re|ll|ve|d|m)\b/.test(l),'no contraction: '+l);ok(l.length<330,'fits the box: '+l)}
ok(!/\d+ drips|loaves/.test(D.reward),'chapters pay no coin');
console.log(bad?`${bad} of ${n} failed`:`mainstory: all ${n} checks passed`);process.exit(bad?1:0);
