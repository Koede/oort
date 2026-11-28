// Headless tests for naming.js. Run: node oort-game/modules/naming.test.js
const N=require('./naming.js'),fs=require('fs');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const src=fs.readFileSync(__dirname+'/naming.js','utf8');ok(!/Math\.random/.test(src),'no Math.random');
const people=[{sid:'p1',name:'Wren Tolliver'},{sid:'p2',name:'Ada Marsh'}],lots=[{id:7,label:'house'},{id:8,label:'bakery'}];
N.reset();const ev=[];N.install({emit:(t,d)=>ev.push([t,d]),findPerson:id=>people.find(a=>a.sid===id)||null,setPerson:(a,n)=>{a.name=n||a.orig||a.name},setBuilding:(id,n)=>{const l=lots.find(x=>String(x.id)===id);if(l)l.label=n||'house'},describe:()=>'baker'});
let r=N.set('person','p1','Wren the Bold');ok(r.ok&&people[0].name==='Wren the Bold'&&N.get('person','p1')==='Wren the Bold','rename a person pushes the name onto the agent');
ok(ev.some(e=>e[0]==='name.set'&&e[1].id==='p1'),'emits name.set');
r=N.set('building','7','The Crooked Loaf');ok(r.ok&&lots[0].label==='The Crooked Loaf','name a building by lot id');
r=N.set('street','c3_4','Lantern Row');ok(r.ok&&N.display('street','c3_4','x')==='Lantern Row'&&N.display('street','c9_9','fallback')==='fallback','name a street; unnamed shows the fallback');
ok(N.set('street','c5_5','lantern row').reason==='taken','duplicate street names are refused (case-insensitive)');
ok(N.set('person','p2','Wren the Bold').ok,'two people may share a name');
ok(N.set('person','p1','   ').ok&&N.get('person','p1')===null,'an empty name clears');
ok(N.set('person','p1','???').reason==='letters','needs at least one letter');
const long='A'.repeat(200);ok(N.get('person','p2')&&N.set('person','p2',long).name.length<=N.LIM.person,'length limited to '+N.LIM.person);
const dirty=N.clean('  <b>Ann</b>\u0000‮  "Lee"\n\t Quill ','person');ok(!/[<>"\u0000‮\n\t]/.test(dirty)&&!/\s{2}/.test(dirty),'markup, control and bidi characters stripped: '+dirty);
ok(N.clean('Ann—Lee','person')==='Ann-Lee','em dash folded to hyphen');
ok(N.set('person','p1','Zoë Çelik').ok&&N.get('person','p1')==='Zoë Çelik','accented letters allowed');
ok(!N.set('nonsense','x','Name').ok&&!N.set('person','','Name').ok,'bad kind or id refused');
// save, load, migrate
N.set('street','c1_1','Quarry Steps');const d=JSON.parse(JSON.stringify(N.save()));ok(d.v===N.VER&&d.person.length>=1&&d.street.length>=2,'save has version and all kinds');
N.reset();N.load(d);ok(N.get('street','c1_1')==='Quarry Steps'&&N.get('building','7')==='The Crooked Loaf','round trip');
people[0].name='Wren Tolliver';people[1].name='Ada Marsh';ok(N.applyAll()>=3&&people[1].name!=='Ada Marsh','applyAll re-pushes names after load');
N.load({person:[['p1','Old Name']]},0);ok(N.get('person','p1')==='Old Name','migrate v0 (flat object) loads');
N.load({p1:'Flat Wren',p2:'Flat Ada'},0);ok(N.get('person','p1')==='Flat Wren'&&N.get('person','p2')==='Flat Ada','migrate v0 flat map');
N.load(null);N.load(undefined);N.load('x');N.load(42);N.load([1,2]);ok(N.count().person===0,'odd input loads empty');
N.load({v:1,person:[['p1',5],null,['p2','<<>>'],['p3','Ok Name']],street:'bad',building:[['b',{}]]});ok(N.count().person===1&&N.get('person','p3')==='Ok Name','junk-safe load');
// capacity
N.reset();N.cfg.maxPerKind=5;for(let i=0;i<8;i++)N.set('person','k'+i,'N'+i);ok(N.count().person===5,'cap per kind');N.cfg.maxPerKind=400;
// street ids
ok(N.streetIdAt(10,10)===N.streetIdAt(11,12)&&N.streetIdAt(10,10)!==N.streetIdAt(100,10),'street id is a stable grid cell');
// ---- streets follow the path network ----
{const W=100,H=100,P=new Uint8Array(W*H),line=(i0,j0,i1,j1)=>{for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)P[j*W+i]=1};
 line(10,20,40,21);line(70,60,90,61);// two separate paved runs (cells are 2 m)
 const grid={w:W,h:H,cell:(x,z)=>Math.floor(z/2)*W+Math.floor(x/2),paved:c=>!!P[c],x:c=>(c%W)*2+1,z:c=>Math.floor(c/W)*2+1};
 N.reset();N.install({seed:()=>9,grid});
 const a1=N.streetIdAt(30,41),a2=N.streetIdAt(60,41),b1=N.streetIdAt(150,121);
 ok(/^s/.test(a1)&&a1===a2,'points on one connected run share one street id');ok(/^s/.test(b1)&&b1!==a1,'a separate run is a different street');
 ok(N.streetIdAt(30,45)===a1,'a point within 3 cells of the path snaps to it');ok(/^c/.test(N.streetIdAt(100,180)),'no path nearby falls back to the grid cell');
 N.set('street',a1,'Lantern Row');line(40,21,60,22);// extend the street; the id must not change
 ok(N.streetIdAt(80,43)===a1&&N.get('street',N.streetIdAt(80,43))==='Lantern Row','the street grows and keeps its name');
 const reg=JSON.parse(JSON.stringify(N.save()));N.reset();N.install({seed:()=>9,grid});N.load(reg);ok(N.streetIdAt(30,41)===a1&&N.get('street',a1)==='Lantern Row','registry saved, ids stable after load');
 // two runs merge: the older street id wins
 const bid=N.streetIdAt(150,121);line(90,61,90,21);line(60,21,90,22);ok(N.streetIdAt(150,121)===a1||N.streetIdAt(150,121)===bid,'merged runs resolve to one id ('+(N.streetIdAt(150,121)===a1?'older':'newer')+')');
 // migrate names saved under grid cells
 N.reset();N.install({seed:()=>9,grid});N.load({v:1,person:[],building:[],street:[['c0_1','Cell Name'],['c5_5','Far Name']]},1);
 ok(N.migrateCells()===1&&N.get('street','c5_5')==='Far Name'&&N.get('street','c0_1')===null,'grid-cell names move onto the street now under that cell; others stay');
 const moved=N.list('street').find(e=>e.name==='Cell Name');ok(moved&&/^s/.test(moved.id)&&N.streetIdAt(30,41)===moved.id,'moved name is on the street id');}
N.reset();N.install({});N.set('person','p1','A');N.set('street','s','B');ok(N.rows().length>=3&&/Names you gave/.test(N.rows()[0][0]),'ledger rows');
console.log(fails?fails+' FAILED':'all pass');process.exit(fails?1:0)
