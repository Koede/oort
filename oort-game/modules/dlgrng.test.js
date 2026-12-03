// FWI-285: src/dlg.js must be deterministic per seed (no Math.random). Run: node oort-game/modules/dlgrng.test.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=fs.readFileSync(path.join(__dirname,'../src/dlg.js'),'utf8');
let f=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)f++};
ok(!/Math\.random/.test(src),'dlg.js has no Math.random');
const first=src.split('\n').slice(0,3).join('\n'),m=/let dlgS=null;[^\n]*/.exec(first);
const mk=seed=>{const c={WORLD_SEED:seed};vm.createContext(c);vm.runInContext(m[0]+';this.dlgR=dlgR;this.dlgSeed=dlgSeed',c);return c};
const draw=(c,n)=>Array.from({length:n},()=>c.dlgR());
const a=draw(mk(20261126),20),b=draw(mk(20261126),20),d=draw(mk(7),20);
ok(JSON.stringify(a)===JSON.stringify(b),'same seed gives the same sequence (talk, barks, haggle picks)');
ok(JSON.stringify(a)!==JSON.stringify(d),'a different seed gives a different sequence');
ok(a.every(x=>x>=0&&x<1),'values in [0,1)');
const pk=(r,x)=>x[r*x.length|0],L=['a','b','c','d','e','f'],c1=mk(5),c2=mk(5);
ok(draw(c1,30).map(r=>pk(r,L)).join()===draw(c2,30).map(r=>pk(r,L)).join(),'picks from a line pool repeat for a seed');
const c3=mk(9);draw(c3,5);c3.dlgSeed(9);ok(JSON.stringify(draw(c3,5))===JSON.stringify(draw(mk(9),5)),'dlgSeed resets the stream');
const mean=draw(mk(1),4000).reduce((x,y)=>x+y,0)/4000;ok(mean>.45&&mean<.55,'roughly uniform (mean '+mean.toFixed(3)+')');
console.log(f?'FAILED':'all passed');process.exit(f?1:0)
