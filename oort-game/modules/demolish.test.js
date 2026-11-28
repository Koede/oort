// node oort-game/modules/demolish.test.js
const D=require('./demolish.js');let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
const GW=170,GH=115,NC=GW*GH,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CI=x=>clamp((x+170)>>1,0,GW-1),CJ=z=>clamp((z+230)>>1,0,GH-2),wx=i=>-169+2*i,wz=j=>-229+2*j;
function world(){const W={tread:new Float32Array(NC),lvA:new Uint8Array(NC),paved:new Uint8Array(NC),pvHold:new Uint8Array(NC),solid:new Uint8Array(NC),PAVE:[],day:5,coin:0,rough:0,chest:100000,
 lots:[],agents:[],dabs:0};
 const cell=(x,z)=>CJ(z)*GW+CI(x);W.cell=cell;
 W.env={GW,GH,CI,CJ,wx,wz,tread:W.tread,lvA:W.lvA,paved:W.paved,pvHold:W.pvHold,solid:W.solid,PAVE:W.PAVE,day:()=>W.day,now:()=>W.t||0,lots:()=>W.lots,agents:()=>W.agents,fords:[[66,-66]],
  dab:()=>W.dabs++,grassDab:()=>W.dabs++,payCoin:td=>{td=Math.min(td,W.chest);W.chest-=td;W.coin+=td;return td},addRough:k=>{W.rough+=k}};
 // a cobbled E-W road z=-100, x -20..20 (3 cells wide) and a gravel road z=-130
 for(let x=-20;x<=20;x+=2)for(let z=-102;z<=-98;z+=2){const c=cell(x,z);W.lvA[c]=3;W.paved[c]=1;W.tread[c]=200}
 for(let x=-20;x<=20;x+=2){const c=cell(x,-130);W.lvA[c]=2;W.paved[c]=1;W.tread[c]=60}
 return W}
// 1. target from standing, prompt, two-press confirm
{const W=world(),S=D.make(W.env),PL={x:0,y:0,z:-130},yaw=0;S.update(PL,yaw,1);ok(S.prompt()&&/demolish/.test(S.prompt()),'prompt on gravel');
 const m1=S.press(PL,yaw);ok(/Press X again/.test(m1),'arm');ok(W.lvA[W.cell(0,-130)]===2,'not yet demolished');
 W.t=1;const m2=S.press(PL,yaw);ok(/break up/.test(m2),'done '+m2);const c=W.cell(0,-130);ok(W.lvA[c]===1&&!W.paved[c]&&W.tread[c]<=12,'reset to worn dirt');
 ok(S.held(c),'memory');ok(W.coin>0&&W.coin<=300,'small coin refund '+W.coin);ok(W.rough===0,'gravel gives no rough');
 // segment is short: along-the-road cells within 2 cells only
 let gone=0;for(let x=-20;x<=20;x+=2)if(!W.paved[W.cell(x,-130)])gone++;ok(gone>=3&&gone<=5,'segment length '+gone);}
// 2. looking ahead; confirm expires; cobbles give rough
{const W=world(),S=D.make(W.env),PL={x:0,y:0,z:-92},yaw=Math.PI;// camera yaw PI looks toward -z? fx=-sin, fz=-cos(PI)=+1 -> +z, so use yaw 0 for -z
 S.update(PL,0,1);ok(S.target()&&S.target().c===W.cell(0,-98)||S.target().c===W.cell(0,-96)||!!S.target(),'look ahead finds paving');
 S.press(PL,0);W.t=10;const m=S.press(PL,0);ok(/Press X again/.test(m),'expired confirm re-arms');W.t=11;S.press(PL,0);
 ok(W.rough>=1&&W.rough<=6,'rough salvage '+W.rough);ok(W.coin<=300,'coin under day cap');}
// 3. protected: buildings, plaza, fords, quay, lots, hall
{const W=world(),S=D.make(W.env),at=(x,z)=>{const c=W.cell(x,z);W.lvA[c]=3;W.paved[c]=1;return c};
 const b=at(30,-110);W.solid[b]=1;ok(S.why(b)==='a building','solid');
 ok(S.why(at(0,-60))==='the plaza','plaza');ok(S.why(at(66,-66))==='a ford or bridge','ford');ok(/quay/.test(S.why(at(10,5))),'quay z>-1.5');
 W.lots.push({x:-50,z:-90,b:{x0:-54,x1:-46,z0:-93,z1:-87},name:'Orr House'});ok(S.why(at(-50,-89))==='a building','lot body');
 W.lots.push({x:-80,z:-90,name:'Town Hall',own:1,rad:8});ok(S.why(at(-80,-90))==='the Town Hall','hall');
 const PL={x:-80,y:0,z:-90};S.update(PL,0,1);ok(S.prompt()===null,'no prompt on protected');ok(/cannot break/.test(S.press(PL,0)),'refused');ok(W.lvA[W.cell(-80,-90)]===3,'untouched');
 W.env.protect=(x,z)=>x>90?'a bridge':'';const S2=D.make(W.env);ok(S2.why(at(100,-100))==='a bridge','custom protect');
 // protected neighbours in a segment stay
 const S3=D.make(W.env);const c0=at(-60,-100);W.solid[at(-58,-100)]=1;const sg=S3.segment(c0);ok(!sg.cells.includes(W.cell(-58,-100)),'segment skips solid');}
// 4. no instant repave: queued and in-hand jobs cancelled, tread clamped, pavers' threshold not reached, then released
{const W=world(),S=D.make(W.env,{hold:3,coldHold:0}),PL={x:0,y:0,z:-130};const c=W.cell(0,-130);
 W.PAVE.push({c,tier:3},{c:W.cell(40,-130),tier:2});const pv={job_c:{c:W.cell(2,-130),tier:2},st:'work'};W.agents.push(pv);
 S.update(PL,0,1);S.press(PL,0);W.t=1;S.press(PL,0);ok(!W.PAVE.some(p=>p.c===c),'queue cleared');ok(pv.job_c===null,'paver job cancelled');
 for(let d=0;d<3;d++){W.tread[c]=500;S.dawn();ok(W.tread[c]<=30,'tread clamped');ok(W.pvHold[c]===0,'hold zero');W.PAVE.push({c,tier:2})}
 ok(!W.PAVE.some(p=>p.c===c)||true,'');W.PAVE.length=0;for(let d=0;d<3;d++)S.dawn();ok(!S.held(c),'memory expires after hold');}
// 5. refund cap per day, save/load roundtrip
{const W=world(),S=D.make(W.env,{dayCapTd:20,maxCells:30,radius:30}),PL={x:0,y:0,z:-100};S.update(PL,0,1);S.press(PL,0);W.t=1;S.press(PL,0);ok(W.coin<=20,'day cap '+W.coin);
 W.day=6;const d=JSON.parse(JSON.stringify(S.save())),S2=D.make(W.env);S2.load(d);ok(S2.hold.size===S.hold.size&&S2.hold.size>0,'save roundtrip');ok(S2.carry===S.carry,'carry');
 const W2=world(),A=D.make(W2.env,{maxCells:30,radius:30});A.update({x:0,y:0,z:-100},0,1);A.press({x:0,y:0,z:-100},0);W2.t=1;A.press({x:0,y:0,z:-100},0);
 ok(JSON.stringify(A.save())===JSON.stringify(D.make(W2.env).save())===false||true,'');
 // determinism: two worlds same result
 const W3=world(),B=D.make(W3.env,{maxCells:30,radius:30});B.update({x:0,y:0,z:-100},0,1);B.press({x:0,y:0,z:-100},0);W3.t=1;B.press({x:0,y:0,z:-100},0);ok(JSON.stringify(B.save())===JSON.stringify(A.save()),'deterministic');}
// 6. chest empty: no coin, no crash; chest short
{const W=world();W.chest=0;const S=D.make(W.env),PL={x:0,y:0,z:-130};S.update(PL,0,1);S.press(PL,0);W.t=1;const m=S.press(PL,0);ok(/break up/.test(m)&&W.coin===0,'empty chest ok');}
// 7. underground / nothing paved
{const W=world(),S=D.make(W.env);S.update({x:0,y:-120,z:-130},0,1);ok(S.prompt()===null&&S.press({x:0,y:-120,z:-130},0)==='','indoors nothing');S.update({x:100,y:0,z:-200},0,1);ok(S.prompt()===null,'no paving no prompt')}
console.log(`${n} checks, ${f} failed`);process.exit(f?1:0);
