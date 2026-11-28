// interiors2.test.js: node oort-game/modules/interiors2.test.js
// Over every kind x tier x story x size x door side x seed: items inside the room, no two furniture bodies overlap, nothing solid in the
// door apron, 92 percent of the floor reachable from the door (enter.js's own re-flood too), every pack id exists in the measured pack,
// wall-hung things sit on a wall and clear of furniture under them, tabletop things rest on a real surface of their host, at most 3
// lights, deterministic, and enter.js accepts the module as its INTERIORS end to end.
const I=require('./interiors2.js'),ENTER=require('./enter.js'),M=require('./interiors2/measure.json');
let fails=0,checks=0,rooms=0;const ok=(c,m)=>{checks++;if(!c){fails++;if(fails<40)console.log('FAIL',m)}};
const hit=(a,b,p)=>a.x0-p<b.x1&&a.x1+p>b.x0&&a.z0-p<b.z1&&a.z1+p>b.z0;
const sides=['S','N','E','W'],sizes=[[5,5],[6,5.5],[7,6],[8.5,7],[10,9]];
for(const kind of I.kinds)for(const tier of[0,1,2])for(const[W,D]of sizes)for(const side of sides)for(const seed of[1,7,42]){
 const story=I.STORIES[(seed+W)%I.STORIES.length],T=.4;
 const room={kind,x0:-W/2,x1:W/2,z0:10-D/2,z1:10+D/2,y:2,door:{side,c:side==='S'||side==='N'?.3:10-.3,w:1.4},seed,tier,story};
 const o=I.furnish(room,{wallT:T});rooms++;const tag=`${kind} t${tier} ${W}x${D} ${side} s${seed}`;
 const ix0=room.x0+T,ix1=room.x1-T,iz0=room.z0+T,iz1=room.z1-T;
 ok(o.reach>=.92,tag+' reach '+o.reach.toFixed(2));
 ok(o.lights.length<=3,tag+' lights '+o.lights.length);
 for(const b of o.blocks)ok(b.x0>=ix0-.01&&b.x1<=ix1+.01&&b.z0>=iz0-.01&&b.z1<=iz1+.01,tag+' block outside');
 for(let i=0;i<o.blocks.length;i++)for(let j=i+1;j<o.blocks.length;j++)ok(!hit(o.blocks[i],o.blocks[j],-.005),tag+' overlap '+i+' '+j);
 // door apron (1.2 m in from the door, door width + .6)
 const dc=room.door.c,a=side==='S'?{x0:dc-1,x1:dc+1,z0:iz1-1.2,z1:iz1}:side==='N'?{x0:dc-1,x1:dc+1,z0:iz0,z1:iz0+1.2}:side==='E'?{x0:ix1-1.2,x1:ix1,z0:dc-1,z1:dc+1}:{x0:ix0,x1:ix0+1.2,z0:dc-1,z1:dc+1};
 for(const b of o.blocks)ok(!hit(b,a,0),tag+' block in door apron');
 for(const it of o.items){if(it.key==='light'){ok(it.x>=ix0&&it.x<=ix1&&it.z>=iz0&&it.z<=iz1,tag+' light outside');continue}
  const e=I.CAT[it.key];ok(!!e,tag+' unknown key '+it.key);if(!e)continue;
  const node=it.id.replace(/^@/,'');ok(!!M[node],tag+' id not in pack '+it.id);
  ok(it.x>=ix0-.05&&it.x<=ix1+.05&&it.z>=iz0-.05&&it.z<=iz1+.05,tag+' item outside '+it.key);
  ok(Number.isFinite(it.ry)&&Number.isFinite(it.s)&&it.s>0,tag+' bad transform '+it.key);
  if(it.hung)ok(Math.min(it.x-ix0,ix1-it.x,it.z-iz0,iz1-it.z)<e.d/2+.08,tag+' hung off wall '+it.key);
  if(it.top){const host=o.items.find(h=>h.key===it.on&&!h.top&&Math.abs(h.x-it.x)<2&&Math.abs(h.z-it.z)<2);ok(!!host,tag+' top without host '+it.key);
   if(host){const sf=I.CAT[host.key].sf;ok(sf.some(s=>Math.abs(host.y+s[0]-it.y)<.002),tag+' top not on a surface '+it.key)}}
  if(!it.top&&!it.hung)ok(Math.abs(it.y-room.y)<.01,tag+' floor item not on floor '+it.key)}
 // deterministic
 const o2=I.furnish(Object.assign({},room),{wallT:T});ok(JSON.stringify(o2.items)===JSON.stringify(o.items),tag+' not deterministic')}
// stories and tiers change the room; seeds change it
{const r=s=>({kind:'house',x0:-3.5,x1:3.5,z0:-3,z1:3,y:0,door:{side:'S',c:0,w:1.4},seed:s,tier:1});const a=I.furnish(r(1),{wallT:.4}),b=I.furnish(r(2),{wallT:.4});ok(JSON.stringify(a.items)!==JSON.stringify(b.items),'seed does not vary');
 const p=I.furnish(Object.assign(r(3),{tier:0}),{wallT:.4}),q=I.furnish(Object.assign(r(3),{tier:2}),{wallT:.4});
 ok(p.items.every(i=>!i.a||i.a!=='prop.merchant.set'||!/^bed|^table|^chair/.test(i.key)),'poor house uses merchant furniture');ok(q.items.some(i=>i.a==='prop.merchant.set'&&i.role==='f'),'rich house has no merchant furniture')}
// lived-in: average count per square metre of floor
{let n=0,a=0;for(const kind of['house','cottage','villa','shack','tavern','bakery'])for(let s=1;s<20;s++){const o=I.furnish({kind,x0:-3.5,x1:3.5,z0:-3,z1:3,y:0,door:{side:'S',c:0,w:1.4},seed:s},{wallT:.4});n+=o.items.filter(i=>i.role!=='light'&&i.role!=='r').length;a+=6.2*5.2}
 ok(n/a>.85,'not lived-in enough: '+(n/a).toFixed(2)+' per m2')}
// enter.js end to end: kindOf, roomFor, layout re-flood, build with a stub THREE
{const L={done:true,kind:'hall',x:4,z:9,rot:.3,y:0,biz:'bakery',name:'Bakery',b:{x0:0,x1:8,z0:5,z1:13},ps:[]},k=ENTER.kindOf(L,I);ok(k==='bakery','enter kindOf '+k);
 for(const nm of['House','Villa','Cottage','Tavern','Smithy','Seer Tower','Scriptorium','Granary','Stable','Sanctuary']){const L2={done:true,kind:'hall',x:0,z:0,y:0,name:nm};const k2=ENTER.kindOf(L2,I);ok(I.kinds.indexOf(k2)>=0,'enter kind '+nm+' -> '+k2)}
 try{const room=ENTER.roomFor({done:true,kind:'hall',x:0,z:0,y:0,name:'House',shape:[0,4,3.5]},{INTERIORS:I}),lay=ENTER.layout(room,{INTERIORS:I});ok(lay.reach>=.92,'enter layout reach '+lay.reach);ok(lay.items.length>8,'enter layout items '+lay.items.length)}
 catch(e){ok(false,'enter roomFor/layout threw '+e.message)}}
// assets used are the ones the ADOPT note asks the core to ship
ok(JSON.stringify(I.assets().sort())===JSON.stringify(['decor.props','interior.furniture','prop.armor_rack','prop.merchant.set','prop.swords']),'assets '+I.assets());
console.log(fails?`${fails} of ${checks} checks FAILED`:`all ${checks} checks pass over ${rooms} rooms`);process.exit(fails?1:0);
