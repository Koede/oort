const {chromium}=require('playwright');const path=require('path');const file=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const dir=path.dirname(path.resolve(file));await p.route('**/three.min.js',r=>r.fulfill({path:dir+'/three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.g*/**',r=>r.abort());
await p.goto('file://'+path.resolve(file)+'?new&seed='+(process.argv[3]||'20261126'));await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
await p.evaluate(()=>__oort.start());await p.waitForTimeout(500);
await p.evaluate(()=>{const o=__oort;while(OORT.clock.day<(+(window.D||40)))o.sim(.25)});
const r=await p.evaluate(()=>{const M=__mods,Q=M.QH;Q.q=3;Q.wall=1;const out={gaps:[],blocked:[],samples:0};
 // walk the helix from the top down at mid radius
 const k=(Q.yTop-Q.yBot)/(Q.turns*2*Math.PI),rm=(Q.rIn+Q.rOut)/2;let y=Q.yTop,prev=null;
 for(let s=0;s<=Q.turns*2*Math.PI;s+=0.05){let ph=(2*Math.PI-0.0001)-((s)%(2*Math.PI));// descend: angle decreasing? try both
  const x=Q.sx+Math.cos(s)*rm,z=Q.sz+Math.sin(s)*rm;const g=M.ground(x,z,y);out.samples++;
  if(g==null){out.gaps.push([+x.toFixed(2),+z.toFixed(2),+y.toFixed(2)]);continue}
  if(M.blocked(x,z))out.blocked.push([+x.toFixed(2),+z.toFixed(2),+g.toFixed(2)]);y=g}
 out.end=+y.toFixed(2);out.bot=Q.yBot;
 // entry: from the shelf landing (-17.7,-8) at yTop down to the stair
 out.landing=M.ground(-17.7,-8,Q.yTop);out.cellar=M.ground(-14.5,-7,Q.yTop);out.ramp=[-14.3,-15,-16,-16.7].map(x=>{const g=M.ground(x,-5.4,0.5);return g==null?null:+g.toFixed(2)});
 out.line=[];for(let x=-13.5;x>=-21;x-=.25){const z=-8;out.line.push(x.toFixed(2)+':'+(M.blocked(x,z)?'B':'.')+(M.ground(x,z,Q.yTop)==null?'n':(+M.ground(x,z,Q.yTop)).toFixed(1)))}out.blks=M.blocked.toString().length;return out});
r.gaps=r.gaps.slice(0,6);r.nb=r.blocked.length;r.blocked=r.blocked.slice(0,6);console.log(JSON.stringify(r));await b.close()})()
