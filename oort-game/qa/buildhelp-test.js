// buildhelp adopt group test: the player fetches a hod from the yard, stacks it at a site, then lays a free-chosen piece. Real E key presses.
// Run: OORT_HTML=/path/to/kingdom-of-oort.html node buildhelp-test.js   (needs playwright, same as the other qa scripts)
const {boot,begin,Rec}=require('./lib.js');
(async()=>{
 const {b,p,errs}=await boot();const R=new Rec();const ev=(f,a)=>p.evaluate(f,a);// the world seed is random each run: keep the test about the module by topping up yard stock and moving walkers (and Selvari, who follows the player) out of E range
const clear=()=>ev(()=>{const ST=window.BH.stock(),PL=__oort.PL;if(ST.ashlar<400)ST.ashlar=400;if(ST.beam<60)ST.beam=60;for(const a of __oort.agents)if(Math.hypot(a.x-PL.x,a.z-PL.z)<6){a.x+=40;if(a.path)a.path=[]}});
 const ctxHas=async w=>{try{await p.waitForFunction(w=>document.getElementById('ctx').textContent.includes(w),w,{timeout:15000})}catch(e){}};
 await begin(p);
 await ev(()=>{for(let i=0;i<4000;i++)__oort.sim(.25)});
 R.check('B0','P1','module present and sites exist',await ev(()=>!!window.BH&&__oort.lots.some(l=>l.active&&!l.done)));
 const yardPress=async(x,z,k)=>{await ev(([x,z])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt?o.hAt(x,z):0},[x,z]);await clear();await ctxHas('Pick up');await p.keyboard.press('KeyE');await p.waitForTimeout(250)};
 // 1. bricks from the mason's yard
 await clear();const st0=await ev(()=>window.BH.stock().ashlar);
 const my={x:-45,z:-29};
 await yardPress(my.x,my.z);
 const h1=await ev(()=>window.BH.hold);
 R.check('B1','P1','E at the mason yard lifts a hod of bricks',h1&&h1.kind==='brick'&&h1.n>0,JSON.stringify(h1)+' ctx='+await ev(()=>document.getElementById('ctx').textContent+' | say='+document.getElementById('say').textContent+' | y='+__oort.PL.y));
 R.check('B1b','P1','yard stock went down by the load',await ev(()=>window.BH.stock().ashlar)===st0-h1.n);
 R.check('B1c','P2','carried load has a visible mesh',await ev(()=>!!window.BH.mesh&&window.BH.mesh.parent!==null));
 // 2. stack at the nearest site
 const site=await ev(()=>{const A=__oort.lots.filter(l=>l.active&&!l.done&&l.ps.length),far=l=>Math.min(1e9,...A.filter(m=>m!==l).map(m=>Math.hypot(m.x-l.x,m.z-l.z)));const L=A.sort((p,q)=>far(q)-far(p))[0];return L?{x:L.x,z:L.z,y:L.y,rad:L.rad||6,name:L.name,i:__oort.lots.indexOf(L),lad:L.lad&&[L.lad[0][0],L.lad[0][1]]}:null});
 await ev(([s])=>{const o=__oort;const lx=s.lad?s.lad[0]-s.x:1,lz=s.lad?s.lad[1]-s.z:0,k=Math.hypot(lx,lz)||1;o.PL.x=s.x-lx/k*(s.rad+2);o.PL.z=s.z-lz/k*(s.rad+2);o.PL.y=s.y},[site]);
 const stBefore=await ev(i=>__oort.lots[i].st,site.i);
 await clear();await ctxHas('Stack');await p.keyboard.press('KeyE');await p.waitForTimeout(250);
 const stAfter=await ev(i=>__oort.lots[i].st,site.i);
 // builders also draw on site stock while we wait, so the check uses the module's own counter, not a before/after read of L.st
 R.check('B2','P1','E at the site stacks the hod into site stock',await ev(()=>window.BH.stacked)===h1.n&&!(await ev(()=>window.BH.hold)),'stacked '+await ev(()=>window.BH.stacked)+', site stock '+stBefore+' -> '+stAfter);
 site.i=await ev(()=>window.BH.siteIdx());  // the site the module itself picks at this spot (another site may be nearer than the one we aimed for)
 // 3. free placement: face a bare ground-level piece and press E
 const aim=await ev(i=>{const L=__oort.lots[i];for(let k=L.n;k<L.ps.length;k++){const q=L.ps[k];if(q&&!q.sc&&!q.strike&&(q.sl===undefined?Math.max(0,Math.floor((q.y-L.y-.3)/1.75)):q.sl)===0)return{x:q.x,z:q.z,y:L.y}}return null},site.i);
 R.check('B3a','P1','a ground-level piece exists to place',!!aim);
 if(aim){
  const before=await ev(i=>__oort.lots[i].placed,site.i);
  await ev(([a])=>{const o=__oort;const l=window.BH.ladderXZ&&window.BH.ladderXZ(),dx=l?a.x-l[0]:1,dz=l?a.z-l[1]:0,k=Math.hypot(dx,dz)||1;o.PL.x=a.x+dx/k*2.5;o.PL.z=a.z+dz/k*2.5;o.PL.y=a.y;o.setYaw(Math.atan2(1,0)*1,0)},[aim]);
  await p.waitForTimeout(400);
  await ev(([a])=>{__oort.setYaw(Math.atan2(a.x-__oort.PL.x,a.z-__oort.PL.z)+Math.PI,0)},[aim]);
  await clear();await ctxHas('Lay the next');await p.keyboard.press('KeyE');await p.waitForTimeout(600);
  const after=await ev(i=>__oort.lots[i].placed,site.i);
  R.check('B3','P1','E lays at least one piece in reach',after>before,before+' -> '+after+' say='+await ev(()=>document.getElementById('say').textContent+' | ctx='+document.getElementById('ctx').textContent));
 }
 site.i=await ev(()=>window.BH.siteIdx());
 // 4. scaffold ladder: climb to deck 1, lay a high piece if one is open, then climb to the top and back down
 const lad=await ev(i=>{const L=__oort.lots[i];return L.lad&&L.nd?{x:L.lad[0][0],z:L.lad[0][1],y:L.y,nd:L.nd}:null},site.i);
 R.check('B5a','P1','site has a scaffold ladder',!!lad);
 if(lad){
  await ev(([l])=>{const o=__oort;o.PL.x=l.x+.8;o.PL.z=l.z;o.PL.y=l.y;o.setYaw(Math.atan2(1,0),0)},[lad]);await clear();await ctxHas('ladder');
  await p.keyboard.press('KeyE');await p.waitForFunction(()=>window.BH.level===1&&!window.BH.rise,null,{timeout:20000}).catch(()=>{});
  const up=await ev(([l])=>({lv:window.BH.level,dy:__oort.PL.y-l.y}),[lad]);
  R.check('B5','P1','E at the ladder climbs to deck 1 and the player stands on it',up.lv===1&&up.dy>1.5,JSON.stringify(up));
  for(let k=1;k<lad.nd;k++){await p.keyboard.press('KeyE');await p.waitForFunction(k=>window.BH.level===k+1&&!window.BH.rise,k,{timeout:20000}).catch(()=>{})}
  R.check('B6','P1','reaches the top deck',await ev(()=>window.BH.level)===lad.nd);
  await p.keyboard.press('KeyE');await p.waitForTimeout(600);
  R.check('B7','P1','E on the top deck climbs down',await ev(()=>window.BH.level)===0);
 }
 R.check('B4','P1','no page errors',errs.filter(e=>!/pack\/index.json|ERR_FAILED/.test(e)).length===0,errs.slice(0,3).join(' | '));
 console.log(JSON.stringify(R.summary()));
 await b.close();process.exit(R.summary().fail?1:0);
})();
