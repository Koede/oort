// Headless tests for the bonds and rename extension in stories.js. Run: node oort-game/modules/bonds.test.js
const ST=require('./stories.js'),fs=require('fs');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const mkw=seed=>{ST.reset();ST.cfg.minGap=0;ST.cfg.chance=1;const P=[];for(let i=0;i<20;i++)P.push({name:'Wren Tolliver'+i,cls:'common',x:i,z:0,job:'baker',sid:'p'+i});
 const ups=[];ST.install({seed:()=>seed,key:a=>a.sid,people:()=>P,name:a=>a.name,job:a=>a.job,home:a=>'the Cove',working:a=>!!a.job,env:()=>({dayLen:480}),onBond:(a,lv,line)=>ups.push([a&&a.sid,lv,line])});return{P,ups}};
let {P,ups}=mkw(5);const a=P[2],crowd=P[3];ST.deed(a,'rescued');ST.tick(5);ok(a.pn&&a.pn.generated,'promoted');
ok(ST.bond.add(crowd,'talk')===0&&ST.bond.level(crowd)===0,'bonds only for promoted people');
ok(ST.bond.add(a,'talk')>0&&ST.bond.of(a)>0,'talking raises the bond');
let before=ST.bond.of(a);for(let i=0;i<20;i++)ST.bond.add(a,'talk');ok(ST.bond.of(a)-before<=3,'daily cap per act: talking cannot be ground ('+(ST.bond.of(a)-before).toFixed(1)+')');
for(let d=0;d<30;d++){ST.bond.dawn();ST.bond.add(a,'talk');ST.bond.add(a,'buy')}ok(ST.bond.level(a)>=2,'friendship grows over days ('+ST.bond.info(a).name+', '+ST.bond.of(a).toFixed(0)+' points)');
ok(ups.length>=2&&ups[0][1]===1&&ups.every(u=>typeof u[2]==='string'&&u[2].length>0),'level-up callback with a line each level');
ok(ST.bond.add(a,'promise_broken')<0&&ST.bond.of(a)>=0,'a broken promise costs points, never below 0');
for(let d=0;d<30;d++){ST.bond.dawn();ST.bond.add(a,'rescue');ST.bond.add(a,'gift')}ok(ST.bond.level(a)===4&&ST.bond.info(a).next===null,'reaches Sworn, no next level');
// lines
ST.bond.map.m.set('p2',20);const L1=ST.bond.line(a,1),L2=ST.bond.line(a,1);ok(L1&&L1===L2,'bond line deterministic');ok(/^[^{}]+$/.test(L1)&&!/[–—]/.test(L1),'bond line clean: '+L1);
ST.bond.map.m.set('p2',0);ok(ST.bond.line(a,1)===null,'stranger has no bond line');
const all=new Set;for(let lv=1;lv<=4;lv++){ST.bond.map.m.set('p2',ST.bond.LEVELS[lv][1]);for(let v=0;v<6;v++)all.add(ST.bond.line(a,v))}ok(all.size>=8,'many distinct bond lines across levels ('+all.size+')');
// save and migrate
ST.bond.map.m.set('p2',20.34);const d=JSON.parse(JSON.stringify(ST.save()));ok(d.v===2&&d.bonds.length===1&&d.bonds[0][1]===20.3,'save v2 holds bonds');
let W=mkw(5);ST.load(d);ok(ST.bond.of('p2')===20.3,'round trip bond');ok(ST.S.done.has('p2'),'story kept');
const v1={v:1,done:d.done,svc:[]};W=mkw(5);ST.load(v1,1);ok(ST.S.done.size===1&&ST.bond.of('p2')===0,'migrate v1 save (no bonds) loads with zero bonds');
W=mkw(5);ST.load(['p1','p2'],0);ok(ST.S.done.size===2&&ST.bond.of('p1')===0,'migrate v0 bare list');
W=mkw(5);ST.load({v:2,done:d.done,bonds:[['zz',50],['p2','x'],7,['p2',9999]]});ok(ST.bond.of('zz')===0&&ST.bond.of('p2')===100,'junk bond entries dropped, values clamped');
ST.load(null);ST.load('x');ok(ST.S.done.size===0&&ST.bond.map.m.size===0,'null load clears bonds');
// rename
W=mkw(9);const b=W.P[4];ST.deed(b,'rescued');ST.tick(5);ok(ST.rename('p4','Old Marrow')===1&&b.name==='Old Marrow'&&ST.info(b).name==='Old Marrow'&&b.pn.name==='Old Marrow','rename a promoted person rebuilds name everywhere');
const d2=JSON.parse(JSON.stringify(ST.save()));W=mkw(9);ST.load(d2);ST.reattach();ok(W.P[4].pn&&W.P[4].pn.name==='Old Marrow','renamed person reattaches with the new name');
ok(ST.rename('p9','X')===0&&ST.rename('p4','')===0,'rename of a crowd member or empty name refused here (naming.js stores those)');
console.log(fails?fails+' FAILED':'all pass');process.exit(fails?1:0)
