// node boardwalk.test.js
const B=require('./boardwalk.js');const fs=require('fs');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
// a street: grid of houses, each with a balcony per level, links to the 4 neighbours within 12 m
function town(R,C,pitch,levels){const bs=[],ls=[];let id=0;const H=(r,c)=>'h'+r+'_'+c;
 for(let l=1;l<=levels;l++)for(let r=0;r<R;r++)for(let c=0;c<C;c++)bs.push({id:'b'+l+'_'+r+'_'+c,level:l,house:H(r,c),x:c*pitch,z:r*pitch,y:3.4*l});
 for(let l=1;l<=levels;l++)for(let r=0;r<R;r++)for(let c=0;c<C;c++){const a='b'+l+'_'+r+'_'+c;
  if(c+1<C)ls.push({id:'k'+(id++),a,b:'b'+l+'_'+r+'_'+(c+1),level:l,len:pitch-6,bornT:0,ea:[c*pitch+3,3.4*l,r*pitch],eb:[(c+1)*pitch-3,3.4*l,r*pitch]});
  if(r+1<R)ls.push({id:'k'+(id++),a,b:'b'+l+'_'+(r+1)+'_'+c,level:l,len:pitch-6,bornT:0,ea:[c*pitch,3.4*l,r*pitch+3],eb:[c*pitch,3.4*l,(r+1)*pitch-3]})}
 return{bs,ls}}
const t=town(4,4,14,3);
const T=B.tiers(t.bs,t.ls,50);
ok(T.gs.filter(g=>g.level===1).length===1,'one L1 boardwalk');ok(T.gs.find(g=>g.level===1).houses.size===16,'16 houses at L1');
// grid: corners have 2 spans (edge), edges 3, interior 4: core = 12 houses (all but corners)
ok(T.gs.find(g=>g.level===1).core.size===12,'core 12 at L1 got '+T.gs.find(g=>g.level===1).core.size);
const l2=T.gs.find(g=>g.level===2);ok(l2&&l2.houses.size===12,'L2 only over the L1 core, got '+(l2&&l2.houses.size));ok(![...l2.houses].some(h=>h==='h0_0'),'corner not in L2');
const l3=T.gs.find(g=>g.level===3);ok(l3&&l3.houses.size<=l2.houses.size,'tiers narrow or stay');
ok(T.pmax.get('h0_0')===1&&T.pmax.get('h1_1')>=2,'pmax per house');
// taper
ok(B.taper(2,2,{pmax:1,pcore:0})===2,'edge stops pmax+1');ok(B.taper(2,5,{pmax:1,pcore:0})===2,'edge capped');ok(B.taper(2,2,{pmax:1,pcore:1})===3,'core may grow past density target');ok(B.taper(4,2,{pmax:4,pcore:4})===5,'max storeys 5');ok(B.taper(2,3,null)===3,'no boardwalk: density target');
// too few houses, long spans, young links: nothing
ok(B.tiers(town(1,3,14,1).bs,town(1,3,14,1).ls,50).gs.length===0,'3 houses no boardwalk');
const young=town(4,4,14,1);young.ls.forEach(k=>k.bornT=48);ok(B.tiers(young.bs,young.ls,50).gs.length===0,'young links wait mergeDays');
const wide=town(4,4,20,1);ok(B.tiers(wide.bs,wide.ls,50).gs.length===0,'spans over 12 m do not merge');
// chain of 6 houses: leaves pruned, nothing merges
const ch=town(1,6,14,1);ok(B.tiers(ch.bs,ch.ls,50).gs.length===0,'a chain is a gallery, not a boardwalk');
// no tiny triangles
{const pos=new Map([['a',[0,0]],['b',[10,0]],['c',[5,8]],['d',[40,0]]]);const E=[{id:'1',a:'a',b:'b'},{id:'2',a:'b',b:'c'},{id:'3',a:'a',b:'c'},{id:'4',a:'b',b:'d'}];
 const r=B.noTris(E,pos);ok(r.length===3&&!r.find(e=>e.id==='1')===false||r.length===3,'triangle opened');ok(r.length===3,'one span dropped');ok(r.find(e=>e.id==='4'),'tail kept');
 const big=new Map([['a',[0,0]],['b',[40,0]],['c',[20,35]]]);ok(B.noTris([{id:'1',a:'a',b:'b'},{id:'2',a:'b',b:'c'},{id:'3',a:'a',b:'c'}],big).length===3,'big triangle kept')}
// features
const g1=T.gs.find(g=>g.level===1);const F=B.features(g1,'7');ok(F.length>=1&&F.length<=10,'features '+F.length);ok(F.every(f=>f.y===g1.y),'on deck height');
ok(F.every((f,i)=>F.every((o,j)=>i===j||Math.hypot(f.x-o.x,f.z-o.z)>=B.CFG.featureGap)),'features spaced');
ok(JSON.stringify(B.features(g1,'7'))===JSON.stringify(F),'features deterministic');ok(JSON.stringify(B.features(g1,'8'))!==JSON.stringify(F)||F.length<2,'seed varies');
const small=T.gs.find(g=>g.level===3);const sg=Object.assign({},g1,{houses:new Set(['a','b','c','d','e'])});ok(B.features(sg,'7').length===0,'under 6 houses: none');
const g7=Object.assign({},g1,{houses:new Set('abcdefg'.split(''))});ok(!B.features(g7,'7').some(f=>f.k==='fountain'),'no fountain below 8 houses');
let fk=new Set();for(let s=0;s<30;s++)B.features(g1,'s'+s).forEach(f=>fk.add(f.k));ok(['stall','performer','tarot','bed','fountain'].every(k=>fk.has(k)),'all five kinds appear across seeds: '+[...fk]);
// pieces
for(const k of fk){const P=B.featurePieces({x:0,z:0,y:3.4,k,yaw:.3,id:'x'},()=>0);ok(P.length>4&&P.every(p=>isFinite(p.x+p.y+p.z+p.sx+p.sy+p.sz)),'feature pieces '+k)}
ok(B.pavilionPieces({x:0,z:0,hw:3,hd:3,rot:0,y:3.4,yTop:9},'pavilion').length>5,'pavilion');ok(B.pavilionPieces({x:0,z:0,hw:3,hd:3,rot:0,y:3.4,yTop:9},'pagoda').length>8,'pagoda');
// ring: house at 0,0 with spans round it
{const segs=[];for(let i=0;i<8;i++){const a=i*Math.PI/4+.2,x=Math.cos(a)*10,z=Math.sin(a)*10;segs.push({ax:x-1,az:z-1,bx:x+1,bz:z+1})}
 ok(B.ringed({x:0,z:0,r:3},segs,null),'ringed');ok(!B.ringed({x:0,z:0,r:3},segs.slice(1),null),'one side open: not ringed');ok(B.ringed({x:0,z:0,r:3},[],(x,z)=>Math.hypot(x,z)>9),'ringed by decks')}
// undercroft stages
ok(B.under(0,20,10).lanterns===1&&!B.under(0,20,10).mats&&B.under(0,20,10).fill===0,'day 0 one lantern');ok(B.under(7,20,10).mats&&B.under(7,20,10).fill===0,'mats from 6');ok(B.under(18,20,10).fill===0,'rooms start at 18');ok(B.under(80,20,10).fill>0&&B.under(80,20,10).fill<=(10-2.4)/2+.01,'rooms fill the gap');ok(B.under(80,20,2).fill===0,'no room in a short gap');ok(B.under(100,20,10).lanterns===4,'lantern cap len/5');
const U=B.underPieces({a:[0,0],b:[20,0],y:0,hwA:3,hwB:3,gap:14,age:80,deckY:3.4},()=>0);ok(U.some(p=>p.st===3)&&U.length>6,'under pieces');
{const R=U.filter(p=>p.c===B.UNDER.wall);ok(R.length===2&&R.every(p=>Math.abs(p.y+p.sy/2-(3.4-.22))<.01),'rooms reach the deck underside, no separate roof');
 const Hi=B.underPieces({a:[0,0],b:[20,0],y:0,hwA:3,hwB:3,gap:14,age:80,deckY:9},()=>0);ok(!Hi.some(p=>p.c===B.UNDER.wall),'no room under a deck more than a storey up');
 const Up=B.underPieces({a:[0,0],b:[20,0],y:0,hwA:3,hwB:3,gap:14,age:80,deckY:3.4,floor:false},()=>0);ok(!Up.some(p=>p.c===B.UNDER.wall||p.c===0x8e2f2a)&&Up.some(p=>p.st===3),'no floor: lanterns only');}
{const c=B.coast('11');ok(c.stacks.length>=5,'stacks '+c.stacks.length);ok(c.stacks.every(s=>Math.abs(s.x)>=B.COAST.keepX),'stacks clear of the Quay and pier');
 ok(c.points.length===0,'headland points are off: real coves replace them');
 ok(JSON.stringify(B.coast('11'))===JSON.stringify(c),'coast deterministic');ok(JSON.stringify(B.coast('12'))!==JSON.stringify(c),'coast varies with seed')}
{const cv=B.coves('11');ok(cv.length===3,'three coves');ok(cv.every((c,i)=>c.xc-c.hw>=B.COVE.zones[i][0]-.01&&c.xc+c.hw<=B.COVE.zones[i][1]+.01),'coves stay in their zones');
 const keep=[[-70,70],[112,128]];ok(cv.every(c=>keep.every(k=>c.xc+c.hw<k[0]||c.xc-c.hw>k[1])),'coves clear of lanes, gate, caves and balconies');
 ok(JSON.stringify(B.coves('11'))===JSON.stringify(cv)&&JSON.stringify(B.coves('12'))!==JSON.stringify(cv),'coves seeded');
 const c0=cv[0];ok(B.recess(c0.xc,-20,cv,'11')>c0.depth*.5,'deep in the middle below the lip');ok(B.recess(c0.xc,-2,cv,'11')===0,'lip untouched above y -2.5');ok(B.recess(c0.xc+c0.hw+1,-20,cv,'11')===0,'outside the bowl nothing moves');ok(B.recess(0,-20,cv,'11')===0,'Quay and Cove Stair untouched');
 let mono=true,prev=-1;for(let y=-2.5;y>=-9;y-=.8){const r=B.recess(c0.xc,y,cv,'11');if(r<prev-c0.depth*.3)mono=false;prev=r}ok(mono,'eased in below the lip');
 ok(B.coast('11').stacks.length>=3&&B.coast('11').stacks.slice(0,3).every((s,i)=>Math.abs(s.x-cv[i].xc)<=cv[i].hw),'a stack in each cove mouth')}
// upper-tier buildings: perches on stack tops, apartments over core spans
{const tw=town(4,4,14,3),TT=B.tiers(tw.bs,tw.ls,50),info={pmax:TT.pmax,pcore:TT.pcore};
 const all=TT.gs.flatMap(g=>B.uppers(g,info,'7').map(u=>Object.assign({lv:g.level},u)));const pr=all.filter(u=>u.kind==='perch'),ap=all.filter(u=>u.kind==='apt');
 ok(pr.length>0&&pr.every(u=>TT.pmax.get(u.house)===u.lv),'perches only at a house\'s highest boardwalk');
 ok(new Set(pr.map(u=>u.house)).size===pr.length,'one perch stack per house');
 ok(ap.length>0,'a big boardwalk gets apartments');{const one=town(3,4,14,1),T1=B.tiers(one.bs,one.ls,50);ok(T1.gs.some(g=>B.uppers(g,{pmax:T1.pmax,pcore:T1.pcore},'7').some(u=>u.kind==='apt')),'a single-tier boardwalk gets flats')}
 const g1=TT.gs.find(g=>g.level===1),a1=B.uppers(g1,info,'7').filter(u=>u.kind==='apt');ok(a1.length<=Math.min(B.UPPER.aptMax,Math.max(1,Math.floor(g1.houses.size/B.UPPER.aptPer))),'apartment cap');
 const hs=new Map(g1.bs.map(b=>[b.id,b.house]));ok(a1.length===0,'no apartments under a higher boardwalk (every L1 house here carries L2)');ok(TT.gs.every(g=>{const m=new Map(g.bs.map(b=>[b.id,b.house]));return B.uppers(g,info,'7').filter(u=>u.kind==='apt').every(a=>{const k=g.links.find(k=>k.id===a.link);return TT.pmax.get(m.get(k.a))===g.level&&TT.pmax.get(m.get(k.b))===g.level})}),'apartments only where both houses top out');
 ok(JSON.stringify(B.uppers(g1,info,'7'))===JSON.stringify(B.uppers(g1,info,'7'))&&JSON.stringify(B.uppers(g1,info,'7'))!==JSON.stringify(B.uppers(g1,info,'8')),'seeded');
 const sm=Object.assign({},g1,{houses:new Set([...g1.houses].slice(0,B.UPPER.aptMin-1))});ok(!B.uppers(sm,info,'7').some(u=>u.kind==='apt'),'no apartments on a small boardwalk');
 const P=B.perchPieces({x:0,z:0,hw:3,hd:3,rot:0,yTop:10},{n:2,ox:1,oz:0,yaw:.2,sz:.6,col:0,roof:0,h2:0});const body=P.filter(p=>p.c===B.UPPER.walls[0]);
 ok(body.length===1&&body[0].x+body[0].sx/2>3.3,'a perch overhangs its host');ok(P.some(p=>p.y>13.5),'two stacked cabins');ok(P.some(p=>p.st===3),'perch windows glow');
 const A=B.aptPieces({ax:0,az:0,bx:10,bz:0,y:3.4,w:5,st:3,col:1,roof:1,lean:.3});const posts=A.filter(p=>p.y<3.4+2.7&&p.sy===2.7);
 ok(posts.length===8,'arcade posts at deck level');ok(!A.some(p=>p.c===B.UPPER.walls[1]&&p.y-p.sy/2<3.4+2.7),'walkway passes under the flats');ok(Math.max(...A.map(p=>p.y))>3.4+2.7+3*3.1,'flats rise st storeys');}
const src=fs.readFileSync(__dirname+'/boardwalk.js','utf8');ok(!/Math\.random|Date\.now|new Date/.test(src),'no random or clock');
console.log(n+' checks, '+bad+' failed');process.exit(bad?1:0);
