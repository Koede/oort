// goals.test.js: applies the goals.py patch pairs to modules/ledger.js and checks the Goals page. Run: node goals.test.js (from anywhere)
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert');
const root=process.env.OORT_ROOT||'/mnt/project-files/oort-game';
const adopt=process.env.GOALS_PY||path.join(root,'src/adopt/goals.py');
const out=path.join(require('os').tmpdir(),'ledger.goals.patched.js');
const py=`import sys\ns=open(sys.argv[1],encoding='utf8').read()\ndef rep(a,b):\n    global s\n    assert s.count(a)==1,(a[:50],s.count(a)); s=s.replace(a,b)\nexec(open(sys.argv[2],encoding='utf8').read())\nopen(sys.argv[3],'w',encoding='utf8').write(s)`;
cp.execFileSync('python3',['-I','-c',py,path.join(root,'modules/ledger.js'),adopt,out]);
const L=require(out),MILE=require(path.join(root,'modules/milestones.js'));
let n=0;const ok=(c,m)=>{assert(c,m);n++};
ok(L.TABS.length===6&&L.TABS[5][0]==='goals','sixth tab');
// no MILE: hides itself
L.ENV.MILE=null;let r=L.rows('goals',{});ok(r.length===1&&/not in this build/.test(r[0][1]),'hidden without MILE');
// fresh MILE: 25 rows, all Not yet, no hint text
L.ENV.MILE=MILE;MILE.reset();MILE.S().fresh=0;r=L.rows('goals',{});
ok(r.length===1+MILE.DEFS.length&&MILE.DEFS.length===25,'25 milestones listed');
ok(r[0][1]==='0 of 25 marked','summary');ok(r.slice(1).every(x=>x[1]==='Not yet'&&x[2]===''),'quiet: no hints for the unreached');
// mark two done: Done with the story line
MILE.ENV.snap=()=>({pop:30,houses:1,readings:0});MILE.ENV.seed=()=>7;MILE.ENV.log=()=>{};MILE.ENV.say=()=>{};MILE.ENV.emit=()=>{};MILE.ENV.give=()=>0;
MILE.cfg.perDawn=9;MILE.check();r=L.rows('goals',{});
const done=r.slice(1).filter(x=>x[1]==='Done');ok(done.length===3,'pop.12, house.1, pop.25 done: '+done.length);ok(done.every(x=>x[2].length>10),'story line shown');
ok(r[0][1]===`3 of 25 marked`,'summary updates');
// no percentage, no "next"
ok(!r.some(x=>/%|next|try|should/i.test(x[0]+x[1]+x[2])),'no percentage or nudges');
// other tabs untouched
ok(L.rows('town',{pop:1,adults:1,kids:0,homes:0,going:0,waiting:0,beds:0,roofless:0,builders:0,beams:0,stone:0,jobs:{},classes:{}}).length>0,'town page still works');
console.log('goals tests passed:',n);
