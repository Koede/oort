const H=require('./heir.js');let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m)}};
H.reset(5);const ev=[];H.install({seed:5,emit:(k,d)=>ev.push(k)});
const rows=[{key:'a',name:'Mira Tallow',job:'baker',pts:20},{key:'b',name:'Kid One',pts:30,kid:1},{key:'c',name:'Weak Friend',pts:4},{key:'d',name:'Old Dov',pts:40}];
const c=H.cands(rows);t(c.length===2&&c[0].key==='d'&&c[1].key==='a','candidates: adults with a Friend bond, strongest first');
t(!H.name(c[0],'Wary').ok,'cannot name below Welcome');t(!H.name(rows[2],'Trusted').ok,'weak bond refused');
t(H.name(c[1],'Welcome').ok&&H.S.heir.key==='a','name heir');t(H.retract().ok&&!H.S.heir,'retract');H.name(c[1],'Welcome');
t(!H.ready('Welcome',80).ok,'not ready: standing');t(!H.ready('Trusted',20).ok,'not ready: too small');t(H.ready('Trusted',60).ok,'ready');
const p=H.plan({tier:'Trusted',pop:60,rep:50,keeper:'Ravel'});t(p&&p.rep===30&&p.old==='Ravel'&&p.gen===2&&p.heir==='Mira Tallow','plan: 60 percent standing kept');
t(H.plan({tier:'Wary',pop:60,rep:50})===null,'no plan when not ready');
t(H.commit(p,{pop:60}).ok&&H.S.gen===2&&H.S.keeper==='Mira Tallow'&&H.S.line.length===1&&H.S.heir===null,'commit');
t(ev.includes('heir.handed'),'event');
const l=H.letter('Trusted','x');t(l&&l.from==='Ravel'&&!/[–—]/.test(l.text),'letter in old keeper voice, names heir, no dashes');
t(H.S.pendingLetter===0,'letter clears pending');
H.reset(5);t(H.letter('Welcome','k')===null,'no letter without a predecessor');
// seeded: same inputs same letter
function run(s){H.reset(s);H.S.keeper='Z';H.S.line=[{name:'Old',gen:1,tier:'Beloved',pop:1}];return H.letter('x','k').text}
t(run(9)===run(9),'seeded letters repeat');
// all voices, no dashes
for(const v of H.VOICES)for(const s of H.LET[v])t(!/[–—]|--/.test(s),'letter text clean '+v);
// save, load, bad data
H.reset(5);H.S.keeper='Q';H.S.gen=3;H.S.line=[{name:'A',gen:1,tier:'Welcome',pop:40},{name:'B',gen:2,tier:'Trusted',pop:50}];H.S.heir={key:'k',name:'N',job:'j'};
const sv=JSON.parse(JSON.stringify(H.save()));H.reset(5);H.load(sv);t(H.S.gen===3&&H.S.line.length===2&&H.S.heir.key==='k'&&H.S.keeper==='Q','round trip');
H.load({gen:'x',line:'no',heir:{key:1}});t(H.S.gen===1&&H.S.line.length===0&&H.S.heir===null,'bad data safe');H.load(null);t(H.S.gen===1,'null load');
t(H.rows().some(r=>r[0]==='Keeper'),'rows');
console.log(ok+' ok, '+bad+' fail');process.exit(bad?1:0)
