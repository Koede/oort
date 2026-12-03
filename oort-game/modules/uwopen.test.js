// node uwopen.test.js : checks for the air-and-light rules (pure module, no game)
const U=require('./uwopen.js');let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++}else{fail++;console.log('FAIL',m)}};
const gal=(id,x0,len,y)=>({id,kind:'gallery',len,hw:.6,ea:[x0,y||3.8,0],eb:[x0+len,y||3.8,0],side:[0,-1],a:'b'+id,b:'b'+(+id+1)});
// 1 open bays: every gallery (link plus one balcony bay) is at least a third open; short links open fully, none shorter than 0.8 m
for(const len of[.9,1.2,1.8,2.4,3,3.6,4.8,6]){const k=gal('1',0,len),cl=U.classes(k,false),segs=cl.length,ls=len/segs,open=cl.filter(c=>c).length*ls;
 ok(open>=(len+U.CFG.bay)/3-ls*.6||open>=len-2*U.CFG.openPad-.01,'open share len '+len+' got '+open.toFixed(2))}
ok(U.classes(gal('1',0,.5),false).every(c=>c===0),'too short: no window');
ok(U.classes({id:'p',kind:'plank',len:4,hw:.5,ea:[0,3.8,0],eb:[4,3.8,0],side:[0,1]},true).every(c=>c===0),'a plank bridge has no bay classes');
// 2 the window is centred and contiguous
{const cl=U.classes(gal('1',0,6),false),i0=cl.indexOf(1),i1=cl.lastIndexOf(1);ok(i0>0&&i1<cl.length-1,'window keeps both ends');ok(cl.slice(i0,i1+1).every(c=>c===1),'window contiguous')}
// 3 airwell window is inside the open window and keeps a catwalk
{const cl=U.classes(gal('1',0,5),true);ok(cl.includes(2),'airwell marked');const rs=U.rects(gal('1',0,5),true);ok(rs.some(r=>r.hw===U.CFG.airWalk),'airwell leaves only a catwalk');
 const a=cl.filter(c=>c===2).length*5/cl.length;ok(a>=U.CFG.airLen-1.3&&a<=U.CFG.airLen+1.3,'airwell about 2 m '+a.toFixed(2))}
// 4 cover rectangles: an open bay is cut to half width on the outer side only
{const k=gal('1',0,4),f=U.frame(k),rs=U.rects(k,false);const mid=rs.find(r=>r.hw===.3);ok(!!mid,'half-width rect exists');
 // side [0,-1], span along +x, lateral p=(-sz,sx)=(0,1): outward is -z so fo=-1, the inner (facade) strip sits at +z
 ok(f.fo===-1,'outward sign');ok(mid.az>0,'facade strip kept, lane strip cut ('+mid.az+')')}
// 5 cover cap on a 50 m cell: lanes everywhere, then fill 45 percent with decks
{const lane=(x,z)=>true,mk=ys=>U.index(ys),cells=25*25;
 const full=[];for(let x=0;x<50;x+=1)full.push({ax:x,az:5,bx:x+1,bz:5,hw:2,y:3.8});// bands of 4 m, one every .. later
 const bands=n=>{const o=[];for(let i=0;i<n;i++)o.push({ax:0,az:i*5+1,bx:50,bz:i*5+1,hw:2,y:3.8});return o};
 const c3=U.coverCell(mk(bands(3)),lane,10,10);ok(c3.frac<.45&&c3.frac>.2,'3 bands about 25 percent '+c3.frac);
 const c5=U.coverCell(mk(bands(5)),lane,10,10);ok(c5.frac>=.35,'5 bands');
 const ctx={idx:mk(bands(5)),lane,lots:null,breeze:false};
 const cand={id:'c',kind:'gallery',len:4,hw:.6,ea:[20,3.8,41],eb:[24,3.8,41],side:[0,-1]};
 // a new span over uncovered lane in a nearly full cell is refused; one in a thin cell is fine
 const r1=U.judge({idx:mk(bands(8)),lane,breeze:false},cand);ok(!r1.ok&&r1.why.includes('cover'),'cover cap refuses '+JSON.stringify(r1.info));
 const r0=U.judge({idx:mk(bands(1)),lane,breeze:false},cand);ok(r0.ok,'thin cell allows '+JSON.stringify(r0))
 // no lane, no cap
 const rn=U.judge({idx:mk(bands(8)),lane:()=>false,breeze:false},cand);ok(rn.ok,'no lane: no cap')}
// 6 a span across a lane leaves 40 percent open: parallel bridges 1 m apart are refused
{const idx=U.index([]),lane=()=>true,b=(z)=>({id:'p'+z,kind:'plank',len:4,hw:.5,ea:[0,3.8,z],eb:[4,3.8,z],side:[0,1]});
 ok(U.judge({idx,lane,breeze:false},b(0)).ok,'one bridge ok');
 const near=[];for(const z of[-2,-1,1,2,3,-3])near.push(...U.rects(b(z),false));
 // the lane axis of a span along +x is z
 const r=U.judge({idx:U.index(near),lane:()=>false,breeze:false},b(0));ok(!r.ok&&r.why.includes('spanopen'),'crowded bridges refused '+JSON.stringify(r))}
// 7 sun: a deck due south and 3.4 m up of a plot throws shade; a plot with decks only north is untouched
{const lot={b:{x0:0,x1:8,z0:0,z1:8},y:0};const none=U.index([]),l0=U.sunLit(none,lot.b,0);ok(l0===1,'no decks, fully lit');
 const south={id:'s',kind:'gallery',len:10,hw:1,ea:[-1,3.8,11],eb:[9,3.8,11],side:[0,1]};const sr=U.rects(south,false);
 const lit=U.sunLit(U.index([]),lot.b,0,sr);ok(lit<1,'south deck shades some: '+lit);
 const north={id:'n',kind:'gallery',len:10,hw:1,ea:[-1,3.8,-6],eb:[9,3.8,-6],side:[0,1]};ok(U.sunLit(U.index([]),lot.b,0,U.rects(north,false))===1,'north deck throws no shade');
 const J=U.judge({idx:none,lane:null,lots:[lot],breeze:false},south);ok(J.info.sunLoss>0,'judge reports a loss '+J.info.sunLoss);
 // a deck that kills most of the light is refused
 const wide={id:'w',kind:'gallery',len:14,hw:3,ea:[-3,3.8,6.5],eb:[11,3.8,6.5],side:[0,1]};const JW=U.judge({idx:none,lane:null,lots:[lot],breeze:false},wide);ok(!JW.ok&&JW.why.includes('sun'),'big shade refused '+JSON.stringify(JW))}
// 8 breeze: open = 1, closed in = low, wind aligned opening beats a crossing one
{const none=U.index([]);ok(U.breeze(none,0,0)===1,'open lane breeze 1');
 const roof=[];for(let x=-14;x<=14;x+=2)for(let z=-14;z<=14;z+=2)roof.push({ax:x,az:z,bx:x+2,bz:z,hw:1.5,y:4});
 ok(U.breeze(U.index(roof),0,0)<.1,'roofed lane almost no breeze');
 // a wall of decks across the wind (wind along z, band along x) vs along it
 const across=[];for(let x=-14;x<=14;x+=2)across.push({ax:x,az:5,bx:x+2,bz:5,hw:1.5,y:4});
 const along=[];for(let z=-14;z<=14;z+=2)along.push({ax:5,az:z,bx:5,bz:z+2,hw:1.5,y:4});
 const bA=U.breeze(U.index(across),0,0),bB=U.breeze(U.index(along),0,0);ok(bA<bB,'deck band across the wind (4 m up the wind) costs more than one along it '+bA+' '+bB)}
// 9 view corridors
{const idx=U.index([]),cand={id:'c',kind:'gallery',len:4,hw:.6,ea:[0,3.8,0],eb:[4,3.8,0],side:[0,1]};
 ok(!U.judge({idx,corr:[[2,-20,2,20,6]],breeze:false},cand).ok,'span in a view corridor refused');ok(U.judge({idx,corr:[[40,-20,40,20,6]],breeze:false},cand).ok,'span away from it fine')}
// 10 airwell plan: one per 12 m, stable, never twice, seeded
{const links=[];for(let i=0;i<8;i++)links.push({id:'k'+i,kind:'gallery',a:'b'+i,b:'b'+(i+1),len:3,ea:[i*5.4,3.8,0],eb:[i*5.4+3,3.8,0]});
 const w=()=>2.4,have=new Set(),p1=U.airPlan(links,w,have);const L=8*3+9*2.4;ok(p1.length===Math.floor(L/12),'airwells for '+L.toFixed(1)+' m: '+p1.length);
 ok(new Set(p1).size===p1.length,'no duplicates');for(const i of p1)have.add(i);ok(U.airPlan(links,w,have).length===0,'stable: nothing more to add');
 const p2=U.airPlan(links,w,new Set());ok(JSON.stringify(p1)===JSON.stringify(p2),'deterministic');
 ok(U.airPlan(links.slice(0,1),w,new Set()).length===0,'a short gallery needs none');
 const ids=p1.map(i=>+i.slice(1));ok(ids.length<2||Math.abs(ids[0]-ids[1])>=2,'airwells are spread out')}
// 11 effects
{const a=U.effects(1),b=U.effects(.2);ok(a.smoke>b.smoke&&a.dry>b.dry,'breeze helps smoke and drying');ok(a.summerMood>0&&b.summerMood===0,'summer bonus only when breezy');ok(a.summerMood<=.05,'small')}
console.log(pass+' of '+(pass+fail)+' passed');process.exit(fail?1:0);
