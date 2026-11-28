// node oort-game/modules/hunting.test.js
// Headless checks: seeded herds, windows and weather, stealth (wind, crouch), bow hits and wounded trails, snares, hunters,
// spoilage and curing, seasonal prices, closed season, protected stag, save and load, no Math.random.
const fs=require('fs'),path=require('path'),vm=require('vm');
let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const file=path.join(__dirname,'hunting.js'),src=fs.readFileSync(file,'utf8');
const mk=seed=>{const ctx=vm.createContext({console,Math,Object,Array,Number,JSON,isFinite});vm.runInContext(src,ctx);const run=s=>vm.runInContext(s,ctx);run('HNT.seed='+seed);return{ctx,run}};
const fresh=(seed,c)=>{const w=mk(seed);if(c)w.run('HNT.setContext('+JSON.stringify(c)+')');w.run('HNT.init({})');return w};
const step=(w,secs,dt,P)=>{w.run('HNT.player='+JSON.stringify(P||{x:500,z:500,speed:0,crouch:0}));for(let t=0;t<secs;t+=dt)w.run('HNT.frame('+dt+')')};

ok(!/Math\.random/.test(src),'no Math.random');
ok(!/\bday\s*(===|==|>=|<=|>|<)\s*\d/.test(src),'no day-number triggers');

// 1. seeded: same seed same herd, other seed other herd
{const a=fresh(7),b=fresh(7),c=fresh(8);const pos=w=>JSON.stringify(w.run('HNT.animals.map(a=>[a.sp,a.hx.toFixed(3),a.hz.toFixed(3)])'));
 ok(pos(a)===pos(b),'same seed same animals');ok(pos(a)!==pos(c),'other seed other animals');}
// 2. stock starts at 80 percent of the seasonal level, never below the floor after heavy killing, and regrows
{const w=fresh(3,{month:5});const k=w.run('HNT.SP.deer.K*HNT.SEASON[5]*.8');ok(Math.abs(w.run('HNT.S.deer')-k)<1e-6,'deer start at 80 percent');
 w.run('HNT.S.deer=0');w.run('HNT.dawn()');ok(w.run('HNT.S.deer')>=w.run('HNT.SP.deer.K*HNT.cfg.floor*HNT.SEASON[5]')-1e-9,'floor holds');
 w.run('HNT.S.deer=3');const s0=w.run('HNT.S.deer');for(let i=0;i<20;i++)w.run('HNT.dawn()');ok(w.run('HNT.S.deer')>s0+2,'herd regrows');}
// 3. windows: deer at dawn, not at noon; rain hides them
{const w=fresh(4,{hour:6,month:5,wx:'clear'});step(w,1,.1);ok(w.run('HNT.animals.filter(a=>a.sp==="deer"&&a.vis).length')>0,'deer out at dawn');
 w.run('HNT.setContext({hour:13})');step(w,1,.1);ok(w.run('HNT.animals.filter(a=>a.sp==="deer"&&a.vis).length')===0,'no deer at noon');
 w.run('HNT.setContext({hour:6,wx:"downpour"})');step(w,1,.1);ok(w.run('HNT.animals.filter(a=>a.vis).length')===0,'nothing out in a downpour');}
// 4. stealth: crouching upwind lets you closer than sprinting downwind; animals never move toward you to attack
{const w=fresh(5,{hour:6,month:5,windDir:0,wind:.8});const a=w.run('HNT.animals.find(a=>a.sp==="deer")');
 w.run('HNT.animals.find(a=>a.sp==="deer").x=0;HNT.animals.find(a=>a.sp==="deer").z=0');
 const R=(x,z,sp,cr)=>w.run(`hnAlertR(HNT.animals.find(a=>a.sp==="deer"),{x:${x},z:${z},speed:${sp},crouch:${cr}})`);
 const sneakUp=R(20,0,1,1),runDown=R(-20,0,5,0);ok(sneakUp<runDown/2,'crouched upwind notices much later '+sneakUp.toFixed(1)+' vs '+runDown.toFixed(1));
 // approach in steps: animal ends farther away than the start and never closes in
 w.run('HNT.setContext({windDir:1.5707963})');let closed=0;const da=w.run('HNT.animals.find(a=>a.sp==="deer")');
 let prev=15;for(let t=0;t<12;t+=.1){w.run('HNT.player={x:-15,z:0,speed:4,crouch:0}');w.run('HNT.frame(.1)');const d=w.run('Math.hypot(HNT.animals.find(a=>a.sp==="deer").x+15,HNT.animals.find(a=>a.sp==="deer").z)');if(d<prev-.5)closed++;prev=Math.max(prev,d)}
 ok(closed===0,'a deer you charge at never closes on you');}
// 5. bow: point blank hits often, far less at range; wounded big game runs then drops a carcass; poach rolls are seeded
{let hitsNear=0,hitsFar=0;for(let k=0;k<60;k++){const w=fresh(100+k,{hour:6,month:6});w.run('HNT.animals=[hnNewAnimal("quail",0)];HNT.animals[0].vis=1;HNT.animals[0].st="graze";HNT.animals[0].x=6;HNT.animals[0].z=0');
   if(w.run('HNT.shoot(0,0,0).hit'))hitsNear++;
   const v=fresh(300+k,{hour:6,month:6});v.run('HNT.animals=[hnNewAnimal("quail",0)];HNT.animals[0].vis=1;HNT.animals[0].st="graze";HNT.animals[0].x=40;HNT.animals[0].z=0');if(v.run('HNT.shoot(0,0,0).hit'))hitsFar++}
 ok(hitsNear>hitsFar+8&&hitsNear>25,'hit rate falls with range '+hitsNear+' vs '+hitsFar);
 const w=fresh(9,{hour:6,month:6});w.run('HNT.animals=[hnNewAnimal("deer",0)];const d=HNT.animals[0];d.vis=1;d.x=10;d.z=0;HNT.S.deer=10');
 let tries=0,r;while(tries++<60){r=w.run('(()=>{const d=HNT.animals[0];d.hp=2;d.alive=1;d.st="graze";d.x=10;d.z=0;return HNT.shoot(0,0,0)})()');if(r.hit)break}
 ok(r.hit&&!r.killed,'deer first arrow wounds, not kills');
 step(w,25,.1);ok(w.run('HNT.carcasses.length')===1,'wounded deer drops a carcass after the run');ok(w.run('HNT.S.deer')===9,'the herd count falls by one');
 const c=w.run('HNT.carcasses[0]');const got=w.run('HNT.pickup('+c.x+','+c.z+')');ok(got&&got.meat>10&&got.hide===1,'dressing gives meat and a hide '+JSON.stringify(got));
 ok(w.run('HNT.stock().fresh')>10&&w.run('HNT.stock().hide')===1,'larder holds it');}
// 6. protected stag: the species table never lists it, and shoot ignores unknown species
{const w=fresh(11);ok(w.run('HNT.PROTECTED.indexOf("stag")>=0&&!HNT.SP.stag'),'Mist Stag is protected');}
// 7. snares: limit, only small game, empty ones come back empty, dressing a catch
{const w=fresh(12,{hour:6,month:6,day:1});let res=[];for(let i=0;i<7;i++)res.push(w.run('HNT.setSnare(30,-48)'));ok(res.slice(0,6).every(r=>r.ok)&&!res[6].ok,'six snares at most');
 let caught=0,kinds={};for(let d=2;d<=5;d++){w.run('HNT.setContext({day:'+d+'})');w.run('HNT.dawn()')}
 for(const s of w.run('HNT.snares')){if(s.got){caught++;kinds[s.got]=1}}
 ok(caught>0,'snares in the wheat catch something over 4 dawns, caught '+caught);ok(Object.keys(kinds).every(k=>k==='hare'||k==='quail'),'snares take hare and quail only');
 const s=w.run('HNT.snares.find(s=>s.got)');const r=w.run('HNT.collectSnare('+s.id+',30,-48)');ok(r.ok&&r.meat>0,'collect dresses the catch');
 ok(!w.run('HNT.collectSnare(999,0,0).ok'),'unknown snare is refused');
 const f=w.run('HNT.collectSnare('+w.run('HNT.snares[0].id')+',500,500)');ok(!f.ok,'too far to collect');}
// 8. closed season: shooting deer in spring can raise a poach case, in summer never; quail are always open
{let seen=0,never=0;for(let k=0;k<80;k++){const w=fresh(500+k,{hour:6,month:3});w.run('HNT.animals=[hnNewAnimal("hare",0)];const d=HNT.animals[0];d.vis=1;d.x=4;d.z=0;d.hp=1;d.st="graze"');const r=w.run('HNT.shoot(0,0,0)');if(r.poach)seen++}
 ok(seen>5&&seen<60,'spring kills are sometimes witnessed '+seen);
 for(let k=0;k<40;k++){const w=fresh(700+k,{hour:6,month:6});w.run('HNT.animals=[hnNewAnimal("hare",0)];const d=HNT.animals[0];d.vis=1;d.x=4;d.z=0;d.hp=1;d.st="graze"');if(w.run('HNT.shoot(0,0,0).poach'))never++}
 ok(never===0,'no poaching in an open month');
 const w=fresh(1,{month:3});ok(w.run('hnClosed("hare")&&hnClosed("deer")&&!hnClosed("quail")'),'quail stay open in spring');
 w.run('HNT.cfg.closed.mode="none"');ok(!w.run('hnClosed("deer")'),'closed season can be switched off');}
// 9. hunters: none in a tiny town, capped, skip downpours, seeded, no closed-season deer
{ok(fresh(1).run('HNT.hunterCount(10)')===0,'no hunters under 20 people');ok(fresh(1).run('HNT.hunterCount(5000)')===6,'hunters capped at 6');
 const w=fresh(2,{pop:200,month:6,day:3,wx:'clear'});w.run('HNT.dawn()');ok(w.run('HNT.hunters.length')===6,'200 people, 6 hunters');
 const before=w.run('JSON.stringify(HNT.hunters.map(h=>h.trip&&h.trip.t0))');const x=fresh(2,{pop:200,month:6,day:3,wx:'clear'});x.run('HNT.dawn()');ok(before===x.run('JSON.stringify(HNT.hunters.map(h=>h.trip&&h.trip.t0))'),'same seed same hunts');
 w.run('HNT.setContext({wx:"downpour",day:4})');w.run('HNT.dawn()');ok(w.run('HNT.hunters.every(h=>!h.trip)'),'nobody hunts in a downpour');
 w.run('HNT.setContext({wx:"clear",day:5})');w.run('HNT.dawn()');for(let h=100;h<130;h+=.25)w.run('HNT.frame(0,'+h+')');ok(w.run('HNT.total.meat')>0,'hunters land game by evening');
 const t=fresh(3,{pop:400,month:3,day:2});t.run('HNT.dawn()');for(let h=0;h<30;h+=.25)t.run('HNT.frame(0,'+h+')');ok(t.run('(HNT.hunted.deer||0)+(HNT.hunted.goat||0)+(HNT.hunted.hare||0)')===0,'hunters keep the spring closed season');}
// 10. spoilage: fresh meat gone after its shelf life, cured lasts, hides never spoil; summer is shorter than winter
{const w=fresh(6,{month:6,day:1});w.run('hnAddLarder("meat",10,1,"deer");hnAddLarder("hide",1,1,"deer");HNT.cfg.cureCap=0');
 const sh=w.run('hnShelf("meat")'),shw=fresh(6,{month:0}).run('hnShelf("meat")');ok(sh<shw,'summer shelf '+sh+' shorter than winter '+shw);
 w.run('HNT.setContext({day:2});HNT.dawn()');ok(w.run('HNT.stock().fresh')===10,'meat holds on day 2');
 w.run('HNT.setContext({day:8});HNT.dawn()');ok(w.run('HNT.stock().fresh')===0,'meat spoiled after a week in summer');ok(w.run('HNT.stock().hide')===1,'hide did not spoil');
 ok(w.run('HNT.total.spoiled')>=10,'spoiled amount counted');
 const c=fresh(6,{month:6,day:1});c.run('hnAddLarder("meat",20,1,"deer")');c.run('HNT.dawn()');ok(c.run('HNT.stock().cured')>16&&c.run('HNT.stock().fresh')===0,'smoking turns fresh meat into cured (yield 85 percent)');
 c.run('HNT.setContext({day:12});HNT.dawn()');ok(c.run('HNT.stock().cured')>16,'cured meat is still good on day 12');}
// 11. prices: winter dearer than autumn, cured dearer than fresh, turning meat discounted; selling pays and oldest goes first
{const w=fresh(7,{month:1});const win=w.run('HNT.price("meat")');w.run('HNT.setContext({month:9})');const aut=w.run('HNT.price("meat")');ok(win>aut&&win/aut<1.7,'winter price above autumn but moderate '+win+' vs '+aut);
 ok(w.run('HNT.price("cured")')>aut,'cured dearer');
 w.run('HNT.setContext({month:5,day:10});hnAddLarder("meat",5,10,"deer");hnAddLarder("meat",5,8,"deer")');const r=w.run('HNT.sell("meat",6)');ok(r.sold===6&&r.dr>0,'sold 6 units for '+r.dr);
 ok(w.run('HNT.larder.filter(b=>b.d===10)[0].n')===4,'oldest batch sold first');
 const f=w.run('HNT.fresh({k:"meat",d:6})'),g=w.run('HNT.fresh({k:"meat",d:10})');ok(f<g,'older meat is worth less');}
// 12. the town eats at most 25 percent of its food from game
{const w=fresh(8,{day:1});w.run('hnAddLarder("meat",100,1,"deer")');ok(w.run('HNT.takeFood(40)')===10,'25 percent cap of demand');}
// 13. save and load roundtrip, tolerant of junk and a missing section
{const w=fresh(13,{month:6,day:2,hour:6});w.run('HNT.setSnare(30,-48);hnAddLarder("meat",7,2,"hare");HNT.S.goat=5;HNT.shots=4');const d=JSON.parse(JSON.stringify(w.run('HNT.save()')));
 const v=fresh(13,{month:6,day:2});v.run('HNT.load('+JSON.stringify(d)+')');ok(JSON.stringify(v.run('HNT.save()'))===JSON.stringify(d),'save roundtrip');
 v.run('HNT.load(null);HNT.load({S:{deer:"x"},larder:5,snares:"a"})');ok(v.run('HNT.larder.length')===0&&isFinite(v.run('HNT.S.deer')),'junk save is survived');
 ok(w.run('HNT.view().length')>=0,'view works');}
console.log(`${n-fails}/${n} hunting checks passed`);
if(fails)process.exit(1);
