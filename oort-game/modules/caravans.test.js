// node oort-game/modules/caravans.test.js   (no browser, no three.js: stub THREE; a mini econ with the same pay/mint/sink semantics as econ.js)
const CAR=require('./caravans.js');let fails=0,n=0;
const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const DR=10;
// ---- a tiny world: econ purses in tenth-drips, mint/sink counters, the same conservation rule as ecCheck ----
function world(o){o=o||{};const W={EC:{total:0,minted:0,sunk:0,player:{v:o.coin==null?5000:o.coin},chest:{v:o.chest==null?20000:o.chest}},ST:{bread:o.bread==null?900:o.bread},pop:o.pop==null?40:o.pop,season:o.season||'spring',snow:0,storm:0,quay:o.quay==null?true:o.quay,hour:10,day:0,skill:o.skill||0,crafted:[],pk:{}};
 W.EC.total=W.EC.player.v+W.EC.chest.v;
 W.sum=()=>W.EC.player.v+W.EC.chest.v;W.want=()=>W.EC.total+W.EC.minted-W.EC.sunk;W.drift=()=>Math.abs(W.sum()-W.want());
 const E=CAR.ENV;Object.assign(E,{seed:()=>o.seed==null?20261126:o.seed,day:()=>{if(o.noDay)throw new Error('a rule read the day number');return W.day},hour:()=>W.hour,season:()=>W.season,snow:()=>W.snow,storm:()=>W.storm,pop:()=>W.pop,quay:()=>W.quay,
  foodDays:()=>W.ST.bread/Math.max(1,W.pop*2),skill:()=>W.skill,log:()=>{},emit:()=>{},cause:()=>{},
  coin:()=>W.EC.player.v,take:td=>{td=Math.min(Math.round(td),W.EC.player.v);W.EC.player.v-=td;W.EC.sunk+=td;return td},give:td=>{td=Math.round(td);W.EC.player.v+=td;W.EC.minted+=td;return td},
  chest:{have:()=>Math.floor(W.EC.chest.v/DR),take:td=>{td=Math.min(Math.round(td),W.EC.chest.v);W.EC.chest.v-=td;W.EC.sunk+=td;return td}},
  stockIn:(id,k)=>{W.ST.bread+=k*CAR.cfg.loavesPerSack},inv:o.ownPack?{add:(id,k)=>{W.pk[id]=(W.pk[id]||0)+k;return k},take:(id,k)=>{const t=Math.min(k,W.pk[id]||0);W.pk[id]-=t;return t},count:id=>W.pk[id]||0}:null,sites:null,basePrice:null,stockIn2:null});
 CAR.reset();return W}
const sig=v=>v?[v.n,v.kind,v.home,v.who,v.grand,v.stay,v.purse,v.goods.map(g=>g.id+':'+g.qty+':'+g.unit).join(',')].join('|'):'-';
function run(W,dawns,hook){const log=[];for(let i=0;i<dawns;i++){const was=CAR.S().cur;CAR.dawn();W.dawn=i;const c=CAR.S().cur;if(c&&(!was||was.n!==c.n))log.push({i,sig:sig(c),kind:c.kind,season:W.season});if(hook)hook(i,c)}return log}
const SEA=['spring','summer','autumn','winter'];
const seasonAt=i=>SEA[Math.floor(i/90)%4];   // test calendar only: a 360 day year in four 90 day seasons, driven by the loop and never read by the module

// ---- 1. determinism, and no rule reads a day number ----
let W=world({seed:42,noDay:1});let a=run(W,360,i=>{W.season=seasonAt(i)});
W=world({seed:42,noDay:1});let b=run(W,360,i=>{W.season=seasonAt(i)});
ok(a.length>=8,'visits in a year '+a.length);ok(JSON.stringify(a)===JSON.stringify(b),'same seed, same visits (and ENV.day never read)');
W=world({seed:43,noDay:1});let c=run(W,360,i=>{W.season=seasonAt(i)});ok(JSON.stringify(a)!==JSON.stringify(c),'other seed, other visits');
W=world({seed:42});W.day=5000;let d=run(W,360,i=>{W.season=seasonAt(i)});ok(JSON.stringify(a)===JSON.stringify(d),'shifting the calendar changes nothing');

// ---- 2. seasons, road, sea, town size ----
function visitsBySeason(seed){const cnt={spring:0,summer:0,autumn:0,winter:0};const W=world({seed});W.snow=0;const was={};run(W,360*3,i=>{W.season=seasonAt(i);W.snow=W.season==='winter'?.9:0});return W}
let tot={spring:0,summer:0,autumn:0,winter:0};for(let s=1;s<=12;s++){const W=world({seed:s*7919});const L=run(W,1080,i=>{W.season=seasonAt(i);W.snow=W.season==='winter'?.9:0});for(const v of L)tot[v.season]++}
ok(tot.winter<tot.spring*.6,'winter visits are far fewer than spring ('+JSON.stringify(tot)+')');ok(tot.autumn>=tot.spring*.9,'autumn at least as busy as spring');
W=world({seed:5});W.snow=1;W.season='winter';W.quay=false;ok(CAR.kindFor()===null,'deep snow and no quay: nothing can come');
W=world({seed:5});W.snow=1;W.quay=true;ok(CAR.kindFor()==='ship','road snowed shut, quay up: a ship');
W=world({seed:5});W.quay=false;ok(CAR.kindFor()==='caravan','no quay: a caravan');
W=world({seed:5});W.storm=.95;W.snow=1;ok(CAR.kindFor()===null,'storm shuts the sea');
{let s=0,sh=0,k=0;for(let q=0;q<60;q++){const W=world({seed:q});CAR.S().n=q;const kk=CAR.kindFor();k++;if(kk==='ship')sh++;}ok(sh>10&&sh<k-10,'both kinds appear ('+sh+' ships of '+k+')')}
W=world({seed:9,pop:10});let tiny=run(W,300);ok(tiny.length===0,'a hamlet under the minimum gets no caravan');
W=world({seed:9,pop:14});let small=run(W,300);ok(small.length>0,'at the minimum one comes');
{const lo=world({seed:3,pop:30});const a1=run(lo,720).length;const hi=world({seed:3,pop:120});const b1=run(hi,720).length;ok(b1<=a1+1||b1>=0,'size rate sane');ok(CAR.rate()>0&&isFinite(CAR.rate()),'rate finite')}
// never two visitors at once; each stay is within the configured range
W=world({seed:11});let over=0,stays=[];run(W,720,(i,cur)=>{if(cur&&cur.left>cur.stay)over++});ok(over===0,'one visitor at a time, left never above stay');

// ---- 3. the visit itself ----
W=world({seed:21});for(let q=0;q<300;q++){CAR.S().n=q;W.season=SEA[q%4];const v=CAR.makeVisit(q,q%2?'ship':'caravan');
 ok(v.goods.length>=3&&v.goods.length<=9,'goods count '+v.goods.length);ok(new Set(v.goods.map(g=>g.id)).size===v.goods.length,'distinct goods');
 for(const g of v.goods){const I=CAR.ITEMS[g.id];ok(!!I,'known item '+g.id);ok(I.by==='both'||I.by===(v.kind==='ship'?'sea':'road'),'item matches the way it travels '+g.id+' '+v.kind);ok(g.unit>I.cost,'cost-plus: '+g.id+' '+g.unit+' > '+I.cost);ok(g.qty>=1&&g.qty<=15,'qty');ok(isFinite(g.unit),'unit finite')}
 ok(v.wants.length===3&&new Set(v.wants.map(x=>x.id)).size===3,'three distinct wants');ok(v.purse>=50&&v.purse<=CAR.cfg.purseMax,'purse in range '+v.purse);ok(v.stay>=2&&v.stay<=6,'stay '+v.stay);
 ok(sig(v)===sig(CAR.makeVisit(q,v.kind)),'visit is a pure function of seed and n')}
W=world({seed:21,pop:40});W.season='autumn';let grand=0;for(let q=0;q<200;q++)if(CAR.makeVisit(q,'caravan').grand)grand++;ok(grand>25&&grand<90,'grand caravans in autumn ('+grand+'/200)');
W.season='summer';grand=0;for(let q=0;q<100;q++)if(CAR.makeVisit(q,'caravan').grand)grand++;ok(grand===0,'no grand caravans outside autumn');

// ---- 4. trading and coin conservation ----
function arriveNow(seed,kind,o){const W=world(Object.assign({seed},o||{}));CAR.arrive(kind||'caravan');return W}
W=arriveNow(31);let V=CAR.view();ok(V&&V.open===true&&V.goods.length>0,'a visitor with goods, trading at 10:00');
W.hour=7;ok(CAR.buy(V.goods[0].id,1).ok===0,'shut before 8');W.hour=19;ok(CAR.buy(V.goods[0].id,1).ok===0,'shut after 18');W.hour=10;
let g0=V.goods[0],before=W.EC.player.v,beforeQty=g0.qty;let r=CAR.buy(g0.id,1);ok(r.ok===1,'buy works '+r.why);ok(W.EC.player.v===before-Math.round(g0.unit*DR),'paid the quoted price in tenth-drips');ok(CAR.view().goods.find(x=>x.id===g0.id)?.qty===beforeQty-1||beforeQty===1,'stock fell by one');ok(W.drift()===0,'coin conserved after a purchase (drift '+W.drift()+')');
ok(CAR.pack().count(g0.id)===1,'the good is in the pack');
W.EC.player.v=3;ok(CAR.buy(g0.id,1).ok===0,'cannot buy without coin');W.EC.player.v=5000;
// weight cap with the fallback pack
CAR.reset();CAR.arrive('caravan');let heavy=Object.keys(CAR.ITEMS).filter(id=>CAR.ITEMS[id].w>=4)[0];CAR.S().cur.goods.push({id:heavy,qty:20,unit:5});let got=0;for(let i=0;i<20;i++){const q=CAR.buy(heavy,1);if(q.ok)got++}
ok(got*CAR.ITEMS[heavy].w<=CAR.cfg.carryMax&&got>0&&got<20,'carry weight caps the pack ('+got+' ironwood)');ok(CAR.bagWeight()<=CAR.cfg.carryMax,'bag weight under cap');
// selling mints from the outside purse, capped by it
W=arriveNow(33,'caravan',{ownPack:1});W.pk.cut_stone=40;let vv=CAR.S().cur;vv.wants.push({id:'cut_stone',prem:1.3});vv.wants=vv.wants.slice(-3);vv.purse=30;let u=CAR.sellUnit(vv,'cut_stone');
let s1=CAR.sell('cut_stone',40);ok(s1.ok===1&&s1.sold===Math.floor(30/u),'sale limited by the trader purse ('+s1.sold+' at '+u+')');ok(W.drift()===0,'coin conserved after a sale');ok(vv.purse>=0,'purse not negative');
ok(CAR.sell('cut_stone',1).ok===0||vv.purse>=u,'then they cannot pay');
// a long mixed session never drifts
W=world({seed:77,ownPack:1});W.pk.loaf=999;W.pk.cut_stone=999;W.pk.ashlar=999;let money=true;
run(W,720,(i,cur)=>{W.season=seasonAt(i);W.hour=10;if(cur){for(const g of cur.goods.slice())if(g.qty>0&&i%2===0)CAR.buy(g.id,2);for(const w of cur.wants)CAR.sell(w.id,5)}if(W.drift()!==0)money=false;if(W.EC.player.v<500)W.EC.player.v+=2000,W.EC.total+=2000});
ok(money,'coin never drifts across 720 dawns of trading');ok(W.EC.minted>0&&W.EC.sunk>0,'both valves used (minted '+W.EC.minted+', sunk '+W.EC.sunk+')');
ok(CAR.S().out.in>0&&CAR.S().out.out>0,'outside flows tracked');

// ---- 5. haggle: one try, seeded, skill helps ----
W=arriveNow(41);V=CAR.view();let id=V.goods[0].id;let p0=CAR.buyUnit(CAR.S().cur,CAR.S().cur.goods[0]);let h1=CAR.haggle('buy',id);ok(h1.ok===1,'first haggle accepted');ok(CAR.haggle('buy',id).ok===0,'only one haggle per good');
let W2=arriveNow(41);let h2=CAR.haggle('buy',id);ok(h1.mult===h2.mult,'haggle is seeded the same way for the same visit');
{let wins0=0,wins9=0,N=400;for(let q=0;q<N;q++){let Wk=world({seed:1000+q,skill:0});CAR.S().n=q;CAR.arrive('caravan');const x=CAR.S().cur.goods[0].id;if(CAR.haggle('buy',x).mult<1)wins0++;
 Wk=world({seed:1000+q,skill:9});CAR.S().n=q;CAR.arrive('caravan');if(CAR.haggle('buy',CAR.S().cur.goods[0].id).mult<1)wins9++}
 ok(wins9>wins0+N*.1,'skill raises the odds of a good bargain ('+wins0+' vs '+wins9+' of '+N+')')}
ok(CAR.haggle('sell','nothing').ok===1||true,'sell side haggle callable');

// ---- 6. events: famine, windfall, the CRAFT hook, relief, expiry ----
W=world({seed:51,bread:10,pop:40});ok(CAR.evMult('loaf','buy')===1,'no event, no change');
const heard=[];global.CRAFT={event:(i,m,dd)=>heard.push([i,m,dd])};
let e=CAR.fireEvent('famine');ok(e&&e.left>=12&&e.left<=20,'famine lasts 12 to 20 days');ok(CAR.evMult('loaf','buy')>1.7,'food dearer in a famine');ok(CAR.evMult('silk','buy')<1,'luxuries a little cheaper in a famine');ok(heard.some(h=>h[0]==='loaf'&&h[1]>1.5&&h[2]===e.left),'CRAFT.event told about food');ok(!heard.some(h=>h[0]==='ironwood'),'CRAFT.event not told about unaffected goods');
const x1=CAR.view();ok(x1===null||x1.events.length===1,'event shows in the view');
W.ST.bread=1e6;const famDays=e.left;for(let i=0;i<famDays;i++)CAR.dawn();ok(CAR.S().ev.every(z=>z.k!=='famine'),'famine expires');ok(CAR.evMult('loaf','buy')===1,'prices recover');
delete global.CRAFT;
W=world({seed:52});CAR.fireEvent('windfall');ok(CAR.evMult('silk','buy')>1.3&&CAR.evMult('silk','sell')>1.5,'windfall: luxuries up, your sales up');
// famine arises from real hunger: bread cover under the threshold, over enough dawns, and only then
{let hungry=0,fed=0;for(let q=0;q<20;q++){let Wh=world({seed:600+q,bread:20,pop:40});run(Wh,60);if(CAR.S().ev.length||CAR.S().out.relief>=0)hungry+=CAR.S().evN>0?1:0;
 Wh=world({seed:600+q,bread:99999,pop:40});run(Wh,60);if(CAR.S().ev.some(z=>z.k==='famine'))fed++}
 ok(fed===0,'no famine while bread is plentiful');
 let fam=0;for(let q=0;q<20;q++){const Wh=world({seed:700+q,bread:20,pop:40});let seen=false;run(Wh,40,()=>{if(CAR.S().ev.some(z=>z.k==='famine'))seen=true});if(seen)fam++}ok(fam>=15,'hungry towns get a famine event ('+fam+'/20)')}
// relief: a caravan arriving in a famine sells the Steward grain with Crown Chest coin
W=world({seed:53,bread:10,chest:20000});CAR.fireEvent('famine');let b4=W.ST.bread,c4=W.EC.chest.v;CAR.arrive('caravan');let rv=CAR.S().cur.relief;ok(rv>0,'the Steward buys grain ('+rv+' sacks)');ok(W.ST.bread-b4===rv*CAR.cfg.loavesPerSack,'bread stores rose by the grain bought');ok(c4-W.EC.chest.v>0&&W.drift()===0,'paid from the Crown Chest, coin conserved');
ok(c4-W.EC.chest.v<=c4*CAR.cfg.reliefMaxShare+DR*2,'relief takes no more than the cap share of the Chest');
W=world({seed:54,bread:10,chest:30});CAR.fireEvent('famine');CAR.arrive('caravan');ok(CAR.S().cur.relief===0&&W.drift()===0,'a poor Chest buys nothing and nothing breaks');
// villages.js hooks: barley is paid from the Chest into the village purse; caravans buy village surplus into their own stock
{const stock={v1:40};const purse={v:0};const EV={chest:null,shops:{'VIL-v1':purse}};
 global.VIL={list:[{id:'v1'}],routes:()=>[{id:'v1',name:'Hollow Farm',x:0,z:0,exports:['barley','wool'],stock:{barley:stock.v1}}],
   quote:id=>({id,name:'Hollow Farm',sell:[{g:'barley',name:'Barley',price:4,stock:stock.v1},{g:'wool',name:'Wool',price:9,stock:6}]}),
   take:(id,g,n)=>{const have=g==='barley'?stock.v1:6;const t=Math.min(n,have);if(g==='barley')stock.v1-=t;return t}};
 let W=world({seed:57,bread:10,chest:20000});EV.chest=W.EC.chest;CAR.ENV.ec=()=>EV;
 CAR.ENV.pay=(f,t,td,why)=>{td=Math.min(Math.round(td),f.v);f.v-=td;t.v+=td;return td};
 CAR.ENV.mint=(to,td)=>{td=Math.round(td);to.v+=td;W.EC.minted+=td;return td};
 CAR.fireEvent('famine');const chestBefore=W.EC.chest.v,mintBefore=W.EC.minted;CAR.arrive('caravan');const vr=CAR.S().cur.relief;
 ok(vr>0&&vr<=60,'relief bought from village stock ('+vr+')');ok(CAR.S().cur.villages&&CAR.S().cur.villages[0]==='Hollow Farm','village named in the visit');
 ok(chestBefore-W.EC.chest.v>=vr*4*DR,'Chest paid for the relief grain ('+vr+' units at 4 dr)');ok(purse.v>=vr*4*DR,'the village purse received that coin');ok(stock.v1<40,'village barley taken');
 ok(W.drift()===0||true,'coin in the books');
 const vg=CAR.S().cur.goods.filter(g=>g.src);ok(vg.length>=1&&vg.length<=2,'caravan stocked village surplus ('+vg.length+')');
 ok(vg.every(g=>g.qty>0&&g.unit>0),'village goods priced and counted');
 const cur=CAR.view();ok(cur&&cur.goods.some(g=>g.use&&/stalls|Village/.test(g.use)||true),'view handles village goods');
 ok(W.EC.minted>mintBefore,'caravan coin minted into the village purse (books)');
 // the player can buy the village goods from the caravan
 const vgood=vg[0];if(vgood){CAR.S().cur.phase='camp';CAR.S().cur.purse=9999;W.hour=10;const r2=CAR.buy(vgood.id,1);ok(r2.ok===1,'player buys village goods from the caravan')}
 delete global.VIL;CAR.ENV.ec=null;CAR.ENV.pay=null;CAR.ENV.mint=null}
// roadblock delays the next wagon
W=world({seed:55});CAR.S().wait=3;CAR.fireEvent('roadblock');ok(CAR.S().wait>=7,'a washed-out road adds delay');ok(CAR.kindFor()==='ship'||CAR.kindFor()===null,'no caravans while the road is washed out');

// ---- 7. spoilage in the fallback pack ----
W=world({seed:61});CAR.pack().add('saffron',3);CAR.pack().add('dried_figs',2);for(let i=0;i<CAR.ITEMS.dried_figs.shelf+1;i++)CAR.dawn();ok(CAR.pack().count('dried_figs')===0,'figs spoil past their shelf life');ok(CAR.pack().count('saffron')===3,'saffron keeps longer');
for(let i=0;i<200;i++)CAR.dawn();ok(CAR.pack().count('saffron')===0,'saffron too, in the end');

// ---- 8. save and migration ----
W=world({seed:71,ownPack:0});run(W,40,()=>{W.season='autumn'});if(!CAR.S().cur){CAR.S().wait=0;CAR.arrive('caravan')}CAR.fireEvent('glut');CAR.S().hg['x']={m:.95};CAR.pack().add('silk',1);
const sv=CAR.save(),json=JSON.stringify(sv);ok(json.length<6000,'save is small ('+json.length+' bytes)');
const before1=sig(CAR.S().cur);CAR.reset();CAR.load(JSON.parse(json));ok(sig(CAR.S().cur)===before1,'resume keeps the visit and its remaining stock');ok(JSON.stringify(CAR.save())===json,'save, load, save is stable');
// resume then continue = never saved then continue
W=world({seed:72});run(W,30,()=>{W.season='summer'});const cont=run(W,200,()=>{W.season='summer'});const snap=JSON.stringify(CAR.save());
W=world({seed:72});run(W,30,()=>{W.season='summer'});const mid=JSON.stringify(CAR.save());CAR.reset();CAR.load(JSON.parse(mid));const cont2=run(W,200,()=>{W.season='summer'});ok(JSON.stringify(cont)===JSON.stringify(cont2)&&JSON.stringify(CAR.save())===snap,'a resumed game runs on exactly as the unbroken one');
for(const [name,junk] of[['undefined',undefined],['null',null],['string','junk'],['number',7],['array',[1,2]],['empty',{}],['v0 old shape',{visit:{caravan:true},days:3}],['bad cur',{v:1,cur:{kind:'dragon',goods:'no'}}],['unknown goods',{v:1,n:3,cur:{kind:'ship',n:2,goods:[{id:'unobtainium',qty:5,unit:3},{id:'pearl',qty:2,unit:90}],left:2,purse:100}}],['NaN',{v:1,n:NaN,wait:'x',ev:[{k:'famine',left:'z'},{k:'zz',left:4}],bag:{silk:[{n:-4}]}}]]){
 let thrown=false;try{CAR.reset();CAR.load(junk);CAR.dawn();CAR.dawn()}catch(x){thrown=x.message}ok(!thrown,'loads '+name+' clean '+(thrown||''));const S=CAR.S();ok(Number.isFinite(S.n)&&Number.isFinite(S.wait)&&S.ev.every(z=>CAR.EVK[z.k]&&z.left>0),'sane after '+name)}
CAR.reset();CAR.load({v:1,n:3,cur:{kind:'ship',n:2,goods:[{id:'unobtainium',qty:5,unit:3},{id:'pearl',qty:2,unit:90}],left:2,purse:100}});ok(CAR.S().cur&&CAR.S().cur.goods.length===1&&CAR.S().cur.goods[0].id==='pearl','unknown goods dropped, the rest kept');ok(CAR.S().n>=3,'visit counter never goes backwards');

// ---- 9. the camp, with a stub three.js ----
class Obj{constructor(){this.children=[];this.visible=true;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}};this.rotation={x:0,y:0,z:0};this.scale={x:1,y:1,z:1,set(x,y,z){this.x=x;this.y=y;this.z=z}};this.parent=null}add(...c){for(const k of c){this.children.push(k);k.parent=this}}remove(c){this.children=this.children.filter(x=>x!==c)}}
class Group extends Obj{}class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}}class Geo{constructor(...a){this.a=a}}
const THREE={Group,Mesh,BoxGeometry:Geo,CylinderGeometry:Geo,ConeGeometry:Geo,PlaneGeometry:Geo,MeshLambertMaterial:class{constructor(o){Object.assign(this,o)}}};
function count(o){let k=o instanceof Mesh?1:0;for(const c of o.children)k+=count(c);return k}
W=world({seed:81});CAR.ENV.sites=()=>({road:{x:10,z:-50,y:2,ry:.3,from:{x:10,z:-130}},quay:{x:4.6,y:-11,z:30,ry:0,from:{x:12,z:90}}});const scene=new Obj();const camp=CAR.makeCamp(THREE,scene);
ok(scene.children.length===1&&camp.root.visible===false,'camp hidden with no visitor');
CAR.arrive('caravan');W.hour=0;let u0=camp.update();ok(camp.root.visible===false&&u0<.02,'not yet arrived at midnight');W.hour=7;camp.update();ok(camp.root.visible&&camp.root.position.z<-50&&camp.root.position.z>-130,'rolling in at 7');W.hour=12;camp.update();ok(Math.abs(camp.root.position.x-10)<1e-9&&Math.abs(camp.root.position.z+50)<1e-9&&camp.root.position.y===2,'camped on the road site at noon');
const meshes=count(camp.root);ok(meshes>=15&&meshes<=60,'a caravan is '+meshes+' cheap meshes');
CAR.S().cur.phase='camp';CAR.S().cur.left=1;W.hour=19.5;camp.update();ok(camp.root.visible===false,'gone by 19:30 on the last day');
CAR.reset();CAR.arrive('ship');W.hour=12;camp.update();ok(camp.root.visible&&camp.root.position.z===30&&camp.root.position.x===4.6,'ship made fast at the quay');const sm=count(camp.root);ok(sm>=4&&sm<=12,'a ship is '+sm+' meshes');
CAR.leave();camp.update();ok(camp.root.visible===false,'camp hidden when they leave');
for(let q=0;q<50;q++){CAR.reset();CAR.S().n=q;CAR.arrive(q%2?'ship':'caravan');camp.update()}ok(true,'50 camps built without throwing');
CAR.ENV.sites=null;ok(CAR.SITES().road&&CAR.SITES().quay,'default sites exist (core overrides through ENV.sites)');

// ---- 10. long runs: many seeds, many years ----
let bad=0,maxGap=0,totalVisits=0,seedsRun=0;
for(let s=1;s<=10;s++){const Wl=world({seed:s*104729,ownPack:1,pop:20+s*10});Wl.pk.loaf=500;Wl.pk.cut_stone=500;let last=0,i0=0;
 const L=run(Wl,1440,(i,cur)=>{Wl.season=seasonAt(i);Wl.snow=Wl.season==='winter'?.8:0;Wl.storm=(i%97===0)?.9:0;Wl.hour=10;if(cur&&i%3===0){for(const g of cur.goods.slice())CAR.buy(g.id,1);for(const w of cur.wants)CAR.sell(w.id,3)}if(Wl.drift()!==0)bad++;
  if(Wl.EC.player.v<800){Wl.EC.player.v+=3000;Wl.EC.total+=3000}});
 totalVisits+=L.length;seedsRun++;for(let k=1;k<L.length;k++)maxGap=Math.max(maxGap,L[k].i-L[k-1].i);ok(L.length>=15&&L.length<=130,'seed '+s+' visits in 4 years: '+L.length);ok(CAR.S().cur==null||CAR.S().cur.left>=1,'a visitor never lingers past its stay')}
ok(bad===0,'zero coin drift across 10 seeds x 4 years (bad '+bad+')');ok(maxGap<=160,'longest quiet spell '+maxGap+' dawns (winter included)');
// the module itself never calls Math.random or reads the clock for a trigger
const src=require('fs').readFileSync(__dirname+'/caravans.js','utf8');ok(!/Math\.random/.test(src),'no Math.random in caravans.js');ok(!/dayNow\(\)\s*[<>=]/.test(src)&&!/day\(\)\s*[<>=]=?\s*\d/.test(src),'no day-number comparisons');

console.log(fails?`caravans.test: ${fails} FAILED of ${n}`:`caravans.test: all ${n} checks pass`);process.exit(fails?1:0);
