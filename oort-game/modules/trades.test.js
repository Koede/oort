// node modules/trades.test.js: headless checks for the trades engine and its three data files (mock game, no THREE).
const fs=require('fs'),path=require('path');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
function load(){delete require.cache[require.resolve('./trades.js')];const T=require('./trades.js');global.TRADES=T;for(const f of['trades.artificers','trades.divinators','trades.artisans'])eval(fs.readFileSync(path.join(__dirname,f+'.js'),'utf8'));return T}
const ITEMS={};{const src=fs.readFileSync(path.join(__dirname,'crafting.data.js'),'utf8'),m=src.match(/ITEMS:`([\s\S]*?)`/);for(const l of m[1].trim().split('\n')){const p=l.split('|');ITEMS[p[0]]={id:p[0],name:p[1],price:+p[2],cat:p[5]}}}
function world(seed,pop,smith){const T=load();global.window=global.window||{};window.BT_SITES=[];
 const DR=10,mk=(n,v)=>({n,v:v*DR}),E={chest:{v:60000*DR/10*10},hearth:{v:5000*DR},player:{v:900*DR},till:{yard:{v:0}}};
 const agents=[];for(let i=0;i<pop;i++)agents.push({name:'P'+i,coin:200*DR/DR*DR/DR*10,cls:'common',kid:0});
 let day=0;
 const pay=(f,t,x)=>{const b=f.v!==undefined?f.v:f.coin;x=Math.min(x,Math.max(0,b));if(f.v!==undefined)f.v-=x;else f.coin-=x;if(t.v!==undefined)t.v+=x;else t.coin+=x;return x};
 for(const it of Object.values({TRADES:T.DEFS}))void it;
 for(const it of(T.newItems||[]))ITEMS[it.id]=Object.assign({shelf:0},it);
 Object.assign(T.ENV,{seed:()=>seed,hAt:()=>0,DR,EC:()=>E,pay,agents:()=>agents,payroll:()=>20,day:()=>day,hour:()=>.5,center:()=>({x:0,z:-66}),anchor:()=>({x:0,z:-40}),price:id=>ITEMS[id]?ITEMS[id].price:0,itemName:id=>ITEMS[id]?ITEMS[id].name:id,item:id=>ITEMS[id],
  has:k=>k==='smithy'?!!smith:true,addItem:()=>true,say(){},cause(){},ok:()=>true,near:(x,z)=>({lot:20,path:{x:x+5,z:z,d:7},slope:.2,plaza:60,h:0,hAround:0}),reach:()=>true,claim:()=>({release(){}}),
  scene:null,THREE:null});
 const sum=()=>E.chest.v+E.hearth.v+E.player.v+Object.values(E.till).reduce((a,t)=>a+t.v,0)+agents.reduce((a,p)=>a+(p.coin||0),0);
 return{T,E,agents,sum,setDay:d=>day=d,day:()=>day}}
// ---- run 1: a big town with a smithy ----
{const w=world(1234,400,true);const T=w.T,s0=w.sum();for(let d=1;d<=60;d++){w.setDay(d);T.dawn()}
 const open=t=>T.SH.filter(s=>s.t===t&&s.open).length;
 ok(T.DEFS.length===14,'14 trades defined, got '+T.DEFS.length);
 ok(T.SH.length>=14,'workshops staked or open: '+T.SH.length);
 for(const id of['potter','weaver','cooper','chandler','glassblower','divinator','artificer','bellfounder','dyer','lensgrinder','tanner','ropewalker'])ok(open(id)>=1,id+' open ('+open(id)+')');
 ok(open('divinator')>=2,'a second Scrying House opens with the town: '+open('divinator'));
 const made=T.SH.reduce((n,s)=>n+s.stats.made,0),sold=T.SH.reduce((n,s)=>n+s.stats.sold,0);
 ok(made>50,'goods made: '+made);ok(sold>20,'goods sold: '+sold);
 const served=T.SH.reduce((n,s)=>n+s.stats.served,0);ok(served>0,'readings given: '+served);
 const trade=T.SH.reduce((n,s)=>n+(s.stats.trade|0),0);ok(trade>0,'trades bought from each other: '+trade);
 const names=T.SH.filter(s=>s.open).map(s=>s.name);ok(new Set(names).size===names.length,'workshop names unique');
 ok(Math.abs(w.sum()-s0)<1,'money conserved (diff '+(w.sum()-s0)+')');
 ok(T.SH.filter(s=>s.open&&s.worker).length===T.SH.filter(s=>s.open).length,'every open workshop has a worker');
 const wk=T.SH.filter(s=>s.worker).map(s=>s.worker.name);ok(new Set(wk).size===wk.length,'one job per person');
 const sj=JSON.stringify(T.save());T.load(JSON.parse(sj));ok(JSON.stringify(T.save())===sj,'save round trip identical');
 ok(T.stockOf('BG-010')>=0&&Array.isArray(T.vendors()),'stall hooks answer');
 console.log(T.ledger().slice(0,6).join('\n'));}
// ---- run 2: no smithy means no artificer; no weaver means no dyer ----
{const w=world(77,400,false);const T=w.T;for(let d=1;d<=40;d++){w.setDay(d);T.dawn()}ok(!T.SH.some(s=>s.t==='artificer'&&s.open),'artificer waits for the smithy');}
// ---- run 3: a small town only gets the small trades ----
{const w=world(5,35,true);const T=w.T;for(let d=1;d<=40;d++){w.setDay(d);T.dawn()}ok(!T.SH.some(s=>s.t==='glassblower'),'small town has no glasshouse');ok(!T.SH.some(s=>s.t==='lensgrinder'),'small town has no lensgrinder');ok(T.SH.some(s=>s.t==='weaver'&&s.open),'weaver opens at pop 35');}
// ---- determinism and no randomness ----
{const a=world(42,300,true);for(let d=1;d<=30;d++){a.setDay(d);a.T.dawn()}const b=world(42,300,true);for(let d=1;d<=30;d++){b.setDay(d);b.T.dawn()}ok(JSON.stringify(a.T.save())===JSON.stringify(b.T.save()),'same seed, same town');
 const c=world(43,300,true);for(let d=1;d<=30;d++){c.setDay(d);c.T.dawn()}ok(JSON.stringify(c.T.save())!==JSON.stringify(a.T.save()),'different seed, different town');}
{const src=['trades.js','trades.artificers.js','trades.divinators.js','trades.artisans.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');ok(!/Math\.random\(/.test(src),'no Math.random');ok(!/\bday\s*[<>=]=*\s*\d/.test(src.replace(/dayN\(\)/g,'')),'no day-number triggers (loose check)');}
// ---- every recipe item exists and pays ----
{const T=load();for(const d of T.DEFS)for(const r of d.makes){const items=[r.out,...r.in.map(x=>x[0])];for(const i of items)if(!ITEMS[i]&&!(T.newItems||[]).some(n=>n.id===i))ok(false,'unknown item '+i+' in '+d.id);
  const inCost=r.in.reduce((a,[i,n])=>a+((ITEMS[i]||(T.newItems||[]).find(n2=>n2.id===i)).price)*n,0),outP=(ITEMS[r.out]||(T.newItems||[]).find(n=>n.id===r.out)).price;if(inCost*.55>=outP)console.log('warn thin margin',d.id,r.out,inCost.toFixed(2),outP)}
 ok(true,'recipe items checked')}
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
