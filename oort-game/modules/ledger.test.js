// node modules/ledger.test.js : headless checks for ledger.js (snapshot, rows, trends, actions, keyboard panel via a tiny fake DOM)
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
global.day=5;global.started=true;global.DR=10;
global.agents=[{cls:'worker',name:'a'},{cls:'worker',job:'baker'},{cls:'common',kid:1},{cls:'common',shanty:1},{cls:'seer'}];
global.lots=[{done:1,kind:'hall',x:0,z:0},{done:1,kind:'house',x:10,z:0},{done:0,wait:'st'}];
global.ST={beam:40,ashlar:100,rough:20,log:5,bread:3,wheat:30,flour:4};
global.EC={P:{loaf:1,brick:.3,beam:.5},chest:{v:20000},hearth:{v:100},tower:{v:0},granary:{v:0},player:{v:500},wi:1};
global.SHANTY={shacks:[{stage:3,doneDawns:3},{stage:1,doneDawns:3}]};
global.GARD={stock:{veg:4,fruit:2,flowers:0,wine:1,herbs:3}};
let tithe='fair',calls=[];
global.COURT={royalSits:()=>true,mode:()=>'protect',shielded:()=>true,S:{purse:10,fines:0,tax:'fair'},petitions:()=>[{id:'road',lab:'Mend the upper road',who:'Guild',cost:30}],ledgerLine:()=>'Court quiet purse 10 dr.',
 setTax:l=>{tithe=l;return{ok:1,text:'Tithe '+l}},setMode:m=>{calls.push(m);return{ok:1,text:m}},answer:(id,h)=>{calls.push(id+h);return{ok:1,text:'done'}}};
global.OORT={festival:{next:()=>[{name:'Lamp Night',day:9,month:'Frost',ready:true}],on:false}};
global.DIV={S:{cave:[{id:'OM-X'}]},omenById:()=>['OM-X','YYNN','Hush Over Stairs','soft','Quiet errands.']};
global.SK={s:{x:1,z:2,used:1}};global.PL={x:3,z:4};
let planted=null,pulled=0;global.skPlace=(x,z)=>{planted=[x,z]};global.skPull=()=>{pulled++};
const L=require('./ledger.js');
let sn=L.snap();
ok(sn.pop===5&&sn.kids===1&&sn.homes===2&&sn.beds===9,'population, homes and beds');
ok(sn.cove.people===1&&sn.cove.built===1&&sn.roofless===0&&sn.waiting===1&&sn.going===1,'cove people, built shacks, waiting site');
ok(sn.builders===1&&sn.beams===40,'builders and beams');
ok(sn.hungry===true,'bread short flagged');
L.sample(sn);global.day=6;global.EC.P.loaf=1.2;L.sample(L.snap());
ok(L.trendOf('loaf')===1&&L.trendOf('brick')===0,'price trend rising and steady');
const t=L.rows('town',L.snap()).map(r=>r.join(' ')).join('\n');ok(/People 5/.test(t)&&/Crown Chest/.test(t),'town page rows');
const st=L.rows('stores',L.snap()).map(r=>r.join(' ')).join('\n');ok(/Gardeners/.test(st)&&/rising/.test(st)&&/short/.test(st),'stores page: gardens, trend, shortage');
const sk=L.rows('sky',L.snap()).map(r=>r.join(' ')).join('\n');ok(/Hush Over Stairs/.test(sk)&&/Lamp Night/.test(sk),'omen and feast page');
const cv=L.rows('cove',L.snap()).map(r=>r.join(' ')).join('\n');ok(/royal Court sits/.test(cv)&&/Mend the upper road/.test(cv),'cove and court page');
ok(/planted at 1, 2/.test(L.rows('steer',L.snap()).map(r=>r.join(' ')).join('\n')),'steer page shows stake');
let r=L.act.plant(0,0);ok(r.ok&&planted[0]===3&&planted[1]===4,'plant stake at feet');
r=L.act.plantDir('N');ok(r.ok&&planted[0]===5&&planted[1]===-40,'plant stake north of town centre');
ok(L.act.plantDir('Q').ok===0,'bad bearing refused');
r=L.act.pull();ok(r.ok&&pulled===1,'pull stake');
L.act.tithe('heavy');L.act.cove('tax');L.act.petition('road','grant');ok(tithe==='heavy'&&calls.join()==='tax,roadgrant','court actions call COURT');
let q=L.save();L.load(q);ok(L.S.hist.length===2,'save and load history');
// missing modules never throw
const keep=global.COURT;delete global.COURT;delete global.GARD;delete global.EC;sn=L.snap();ok(sn.court===null&&sn.gardens===null,'works without Court, gardens, money');
ok(L.rows('cove',sn).length>0&&L.rows('stores',sn).length>0,'rows without modules');global.COURT=keep;
// fake DOM: open, tabs, esc
const mk=()=>{const el={_h:'',hidden:true,children:[],attrs:{},listeners:{},focused:null,setAttribute(k,v){this.attrs[k]=v},addEventListener(t,f){this.listeners[t]=f},appendChild(){},querySelector(){return null},querySelectorAll(){return[]},contains(){return false},focus(){}};
 Object.defineProperty(el,'innerHTML',{get(){return this._h},set(v){this._h=v}});return el};
const el=mk();global.document={createElement:()=>el,body:{appendChild(){}},head:{appendChild(){}},getElementById:()=>null,activeElement:null};
const ev=(code)=>{let pd=0,st=0;return{code,type:'keydown',repeat:false,target:{tagName:'DIV'},preventDefault(){pd=1},stopImmediatePropagation(){st=1},get pd(){return pd},get st(){return st}}};
let e=ev('KeyL');L.key(e);ok(!el.hidden&&e.pd&&e.st&&/Steward's Ledger/.test(el.innerHTML),'L opens the book and swallows the key');
e=ev('Digit4');L.key(e);ok(L.S.tab==='cove'&&/Protect/.test(el.innerHTML)&&/Put it off/.test(el.innerHTML),'4 turns to Cove & Court, with Court buttons');
e=ev('ArrowRight');L.key(e);ok(L.S.tab==='steer'&&/Pull up/.test(el.innerHTML),'Right turns to Steering');
e=ev('Escape');L.key(e);ok(el.hidden,'Esc closes');
console.log(fails?fails+' FAILED':'all pass');process.exit(fails?1:0)
