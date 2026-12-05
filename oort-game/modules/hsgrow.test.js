const H=require('./hsgrow.js');let ok=0,bad=0;const t=(c,m)=>{if(c){ok++}else{bad++;console.log('FAIL',m)}};
// storeys
const base={storeysOf:L=>L.s};const mk=s=>({done:true,kind:'hall',ex:1,bseed:1,s,x:0,z:0,tallSeen:0});
const near=n=>()=>Array.from({length:n},(_,i)=>({d:10,storeys:3}));
t(H.targetOf(0)===1&&H.targetOf(2)===2&&H.targetOf(4)===3&&H.targetOf(20)===5,'target');
const c={pop:60,T:50,near:near(0),backRise:()=>0};
t(H.desire(mk(1),c,base)===0,'no neighbours: stay 1');
t(H.desire(mk(1),Object.assign({},c,{near:near(2)}),base)===2,'2 nb: 2nd storey');
t(H.desire(mk(2),Object.assign({},c,{near:near(2)}),base)===0,'2 nb: no 3rd (target 2)');
t(H.desire(mk(2),Object.assign({},c,{near:near(4)}),base)===3,'4 nb all 3 storeys: 3rd');
t(H.desire(mk(2),Object.assign({},c,{near:()=>[1,2,3,4].map(()=>({d:10,storeys:2}))}),base)===3,'3rd needs neighbours at 2 storeys: ok');
t(H.desire(mk(2),Object.assign({},c,{near:()=>[1,2,3,4].map(()=>({d:10,storeys:1}))}),base)===0,'3rd refused when neighbours only 1 storey');
t(H.desire(mk(5),Object.assign({},c,{near:near(20)}),base)===0,'cap 5');
t(H.desire(mk(1),Object.assign({},c,{pop:10,near:near(4)}),base)===0,'first quiet hour');
t(H.desire(mk(1),Object.assign({},c,{near:()=>[{d:25,storeys:3},{d:30,storeys:3}]}),base)===0,'neighbours beyond 20 m do not count');
// strolls
const adj=new Map([['a',[{id:'b',level:1}]],['b',[{id:'a',level:1},{id:'c',level:1}]],['c',[{id:'b',level:1},{id:'d',level:1}]],['d',[{id:'c',level:1}]]]);
let v=0,s=0,none=0;for(let i=0;i<400;i++){const p=H.strollPlan('a',adj,k=>H.h01('x'+i+'|'+k));if(!p)none++;else if(p.kind==='visit'){v++;t(p.ids.length===1,'visit one deck')}else{s++;t(p.ids.length>=1&&p.ids.length<=4,'stroll hops')}}
t(none>200&&none<290,'chance ~0.6 none '+none);t(v>30&&s>30,'both kinds '+v+' '+s);
t(H.strollPlan('z',adj,()=>0)===null,'no neighbours: null');
// platforms
const bs=[],ks=[];for(let i=0;i<5;i++)bs.push({id:'b'+i,level:1,x:i*8,z:0,y:3.9,state:'done'});
for(let i=0;i<4;i++)ks.push({id:'k'+i,a:'b'+i,b:'b'+(i+1),level:1,state:'done',bornT:0,len:5,ea:[i*8+1.2,3.9,0],eb:[(i+1)*8-1.2,3.9,0],hw:.5});
let g=H.groups(bs,ks,20);t(g.length===0,'a straight chain is not a platform (leaves pruned)');
ks.push({id:'k4',a:'b0',b:'b2',level:1,state:'done',bornT:0,len:5,ea:[1.2,3.9,0],eb:[14.8,3.9,0],hw:.5},{id:'k5',a:'b2',b:'b4',level:1,state:'done',bornT:0,len:5,ea:[17.2,3.9,0],eb:[30.8,3.9,0],hw:.5});g=H.groups(bs,ks,20);t(g.length===1&&g[0].ids.length===5,'five decks with cross spans group');
t(H.groups(bs,ks,5).length===0,'too young');
t(H.groups(bs.slice(0,3),[ks[0],ks[1],ks[4]],20).length===0,'3 decks < minDecks');
t(H.groups(bs,ks.map(k=>Object.assign({},k,{len:15})),20).length===0,'links too long');
t(H.groups(bs.map(b=>Object.assign({},b,{level:2})),ks,20).length===0,'other level');
const ctx={onDeck:(b,x,z)=>Math.abs(x-b.x)<1.2&&Math.abs(z-b.z)<.7,blocked:(x,z)=>false};
const R=H.raster(g[0],ctx);t(R&&R.W>10,'raster');let n=0;for(const c of R.solid)n+=c;t(n>50,'solid cells '+n);
// a 3 m lane gap between two parallel strips gets closed
const ks0=ks;const bs2=[],ks2=[];for(let i=0;i<4;i++)bs2.push({id:'q'+i,level:1,x:(i%2)*5,z:i<2?0:3.4,y:3.9});
ks2.push({id:'m0',a:'q0',b:'q1',level:1,state:'done',bornT:0,len:3,ea:[1.2,3.9,0],eb:[3.8,3.9,0],hw:.5},{id:'m1',a:'q2',b:'q3',level:1,state:'done',bornT:0,len:3,ea:[1.2,3.9,3.4],eb:[3.8,3.9,3.4],hw:.5},{id:'m2',a:'q0',b:'q2',level:1,state:'done',bornT:0,len:2,ea:[0,3.9,.7],eb:[0,3.9,2.7],hw:.5},{id:'m3',a:'q1',b:'q3',level:1,state:'done',bornT:0,len:2,ea:[5,3.9,.7],eb:[5,3.9,2.7],hw:.5});
const g2=H.groups(bs2,ks2,20);t(g2.length===1,'ring group');const R2=H.raster(g2[0],ctx);let fill=0;for(let i=0;i<R2.solid.length;i++)if(R2.solid[i]&&!R2.deck[i])fill++;t(fill>10,'gap filled '+fill);
const P=H.pieces(g2[0],R2,{groundY:()=>0});t(P.some(p=>p.st===1)&&P.some(p=>p.st===2)&&P.some(p=>p.st===0),'pieces all stages '+P.length);
t(P.every(p=>Number.isFinite(p.x+p.y+p.z+p.sx+p.sy+p.sz)),'pieces finite');
const pa=H.paths(g2[0],R2);t(pa.length>3,'paths '+pa.length);
// buildings are never covered
const ctx3={onDeck:ctx.onDeck,blocked:(x,z)=>x>1.5&&x<3.5&&z>.4&&z<2.8};const R3=H.raster(g2[0],ctx3);let bad3=0;for(let j=0;j<R3.H;j++)for(let i=0;i<R3.W;i++)if(R3.blk[j*R3.W+i]&&R3.solid[j*R3.W+i]&&!R3.deck[j*R3.W+i])bad3++;t(bad3===0,'no fill on buildings');
console.log(ok+' ok, '+bad+' failed');process.exit(bad?1:0);
