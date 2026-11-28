// node oort-game/modules/orders.test.js
const O=require('./orders.js');let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
const GW=170,GH=115,NC=GW*GH,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// the test grid is shifted so z=0 is not on the clamped bottom row (GH-2) of the grid
const CI=x=>clamp((x+170)>>1,0,GW-1),CJ=z=>clamp((z+190)>>1,0,GH-2),wx=i=>-169+2*i,wz=j=>2*j-190;
// a fake world: open ground, a stone building block, a worn footpath, a river column, a paved road
function world(opt){opt=opt||{};
 const W={tread:new Float32Array(NC),lvA:new Uint8Array(NC),paved:new Uint8Array(NC),solid:new Uint8Array(NC),PAVE:[],
  stone:opt.stone===undefined?200:opt.stone,t:0,lots:[],fords:[],given:0};
 const cell=(x,z)=>CJ(z)*GW+CI(x);W.cell=cell;
 W.env={GW,GH,CI,CJ,wx,wz,tread:W.tread,lvA:W.lvA,paved:W.paved,solid:W.solid,PAVE:W.PAVE,quayZ:999,
  now:()=>W.t,lots:()=>W.lots,fords:W.fords,have:k=>k==='ashlar'?W.stone:0,
  stock:(k,n)=>{if(k==='ashlar')W.stone+=n;if(n>0)W.given+=n}};
 return W}
const PL=(x,z)=>({x,z});

// 1. a road: start, end, confirm; stone is paid, PAVE gets the cells with o:1
{const W=world(),ORD=O.make(W.env);
 const a=ORD.press('road',PL(0,0));ok(/starts here/.test(a),'start marked: '+a);
 W.t=1;const b=ORD.press('road',PL(20,0));ok(/to here/.test(b)&&/ashlar/.test(b),'preview: '+b);
 ok(W.stone===200,'nothing paid before confirm');
 W.t=2;const c=ORD.press('road',PL(20,0));ok(/ordered/.test(c),'ordered: '+c);
 ok(W.stone<200&&W.stone>=180,'paid stone '+(200-W.stone));
 ok(W.PAVE.length>=10&&W.PAVE.every(p=>p.o===1&&p.tier===2),'PAVE entries tier 2 o:1');
 ok(W.PAVE[0].c===W.cell(0,0)&&W.PAVE[W.PAVE.length-1].c===W.cell(20,0),'road runs from start to end');}

// 2. the route goes around a building block; it never goes through it
{const W=world(),ORD=O.make(W.env);
 for(let x=8;x<=12;x+=2)for(let z=-6;z<=6;z+=2)W.solid[W.cell(x,z)]|=2;  // a block with a bit-2 footprint
 // bit 2 is refused as a building: the block is solid, so the route must go around it
 const pv=ORD.preview('road',W.cell(0,0),W.cell(20,0));
 ok(!pv.err&&pv.cells.every(c=>!(W.solid[c]&~4)),'no route cell in the building');
 ok(pv.cells.length>=11,'detour is longer than straight: '+pv.cells.length);}

// 3. no way round: an enclosed target fails and spends nothing
{const W=world(),ORD=O.make(W.env);
 for(let x=-4;x<=4;x+=2)for(let z=-4;z<=4;z+=2)if(Math.abs(x)===4||Math.abs(z)===4)W.solid[W.cell(x+20,z)]|=2;
 const pv=ORD.preview('road',W.cell(0,0),W.cell(20,0));ok(pv.err==='no way round','enclosed: '+pv.err);
 ok(W.stone===200,'nothing spent');}

// 4. water and fords and the plaza are refused as start or on the way
{const W=world(),ORD=O.make(W.env);
 W.solid[W.cell(0,0)]|=1;ok(/water/.test(ORD.press('road',PL(0,0))),'water start refused');
 const W2=world(),ORD2=O.make(W2.env);W2.fords.push([10,0]);
 ok(/ford/.test(ORD2.press('road',PL(10,0))),'ford start refused');
 const W3=world(),ORD3=O.make(W3.env);ok(/plaza/.test(ORD3.press('road',PL(0,-60))),'plaza refused');
 const W4=world(),ORD4=O.make(Object.assign({},W4.env,{quayZ:undefined}));ok(/quay/.test(ORD4.press('road',PL(0,0))),'quay boardwalk refused');
 const W5=world(),ORD5=O.make(W5.env);for(let x=-2;x<=40;x+=2)for(let z=-2;z<=2;z+=2)W5.solid[W5.cell(x,z)]|=1;
 const pv=ORD5.preview('road',W5.cell(0,0),W5.cell(30,0));ok(pv.err==='water'||/water|no way/.test(pv.err),'water blocks: '+pv.err);}

// 5. not enough stone: the road is refused, nothing taken
{const W=world({stone:3}),ORD=O.make(W.env);
 ORD.press('road',PL(0,0));W.t=1;ORD.press('road',PL(20,0));W.t=2;const m=ORD.press('road',PL(20,0));
 ok(/Short of/.test(m),'short of stone: '+m);ok(W.stone===3,'stone untouched');ok(W.PAVE.length===0,'nothing queued');}

// 6. confirm expires after 8 s and re-previews instead of ordering
{const W=world(),ORD=O.make(W.env);
 ORD.press('road',PL(0,0));W.t=1;ORD.press('road',PL(20,0));W.t=20;const m=ORD.press('road',PL(20,0));
 ok(/to here/.test(m)&&W.PAVE.length===0,'expired confirm re-arms: '+m);}

// 7. a wall: gates on worn paths, stone paid per cell at dawn, a per-dawn cap, no holes at diagonals
{const W=world(),ORD=O.make(W.env);
 for(let z=-20;z<=20;z+=2)W.tread[W.cell(10,z)]=12;  // a worn footpath crossing the wall line
 ORD.press('wall',PL(0,0));W.t=1;const b=ORD.press('wall',PL(20,0));ok(/Wall to here/.test(b)&&/gates/.test(b),'wall preview '+b);
 W.t=2;const c=ORD.press('wall',PL(20,0));ok(/Wall ordered/.test(c),'wall ordered');
 ok(W.stone===200,'walls cost nothing up front');
 const gate=W.cell(10,0);ok(!W.solid[gate],'gate on the footpath stays open');
 ORD.dawn(0);ok(W.stone===200,'no builder, no stone spent');
 ORD.dawn(1);const built=[...W.solid].filter(v=>v&8).length;
 ok(built>0&&built<=24,'dawn cap 24 cells: '+built);ok(W.stone<200,'stone paid as built');
 for(let k=0;k<20;k++)ORD.dawn(1);
 const all=[...W.solid].filter(v=>v&8).length;ok(all>=built,'more built on later dawns '+all);
 ok(!(W.solid[gate]&8),'footpath gate never walled');}

// 8. a wall with no stone waits, then continues when stone arrives
{const W=world({stone:2}),ORD=O.make(W.env);
 ORD.press('wall',PL(0,0));W.t=1;ORD.press('wall',PL(14,0));W.t=2;ORD.press('wall',PL(14,0));
 ORD.dawn(1);const first=[...W.solid].filter(v=>v&8).length;ok(first>=1&&first<=2,'stone limits the wall '+first);
 W.stone+=40;ORD.dawn(1);ok([...W.solid].filter(v=>v&8).length>first,'continues after stone');}

// 9. demolish a built wall cell: refund 70% of 2 ashlar = 1, the cell opens again
{const W=world(),ORD=O.make(W.env);
 ORD.press('wall',PL(0,0));W.t=1;ORD.press('wall',PL(10,0));W.t=2;ORD.press('wall',PL(10,0));ORD.dawn(1);
 const c=W.cell(4,0);ok(W.solid[c]&8,'wall cell built');const before=W.stone;
 const back=ORD.wallDown(c);ok(back===1,'refund 1 ashlar');ok(W.stone===before+1,'stone given back');ok(!(W.solid[c]&8),'cell open again');
 ok(ORD.wallDown(W.cell(60,60))===0,'no wall there -> 0');}

// 10. save and load: walls keep their solid bits, roads queue again, older saves load empty
{const W=world(),ORD=O.make(W.env);
 ORD.press('road',PL(0,0));W.t=1;ORD.press('road',PL(10,0));W.t=2;ORD.press('road',PL(10,0));
 ORD.press('wall',PL(0,4));W.t=3;ORD.press('wall',PL(12,4));W.t=4;ORD.press('wall',PL(12,4));ORD.dawn(1);
 const snap=JSON.parse(JSON.stringify(ORD.save()));
 const W2=world(),ORD2=O.make(W2.env);
 for(let i=0;i<W.solid.length;i++)W2.solid[i]=0;
 ok(ORD2.load(snap)===true,'loads');
 ok(ORD2.save().walls.length===ORD.save().walls.length,'walls restored');
 ok(W2.PAVE.length>0&&W2.PAVE.every(p=>p.o===1),'unfinished road queued again');
 const built=[...W.solid].filter(v=>v&8).length,built2=[...W2.solid].filter(v=>v&8).length;ok(built2===built&&built>0,'wall bits restored '+built2);
 ok(ORD2.load(undefined)===false&&ORD2.save().roads.length===0,'older save: empty, no throw');}

// 11. deterministic: the same inputs give the same route
{const W=world(),ORD=O.make(W.env),W2=world(),ORD2=O.make(W2.env);
 const p1=ORD.preview('road',W.cell(0,0),W.cell(30,20)),p2=ORD2.preview('road',W2.cell(0,0),W2.cell(30,20));
 ok(JSON.stringify(p1.cells)===JSON.stringify(p2.cells),'same route both times');}

console.log(f?`${f} of ${n} checks FAILED`:`orders.test.js: ${n} checks passed`);
process.exit(f?1:0);
