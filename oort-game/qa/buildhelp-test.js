// buildhelp adopt group test: the player fetches a hod from the yard, stacks it at a site, then lays a free-chosen piece. Real E key presses.
// Run: OORT_HTML=/path/to/kingdom-of-oort.html node buildhelp-test.js   (needs playwright, same as the other qa scripts)
const {boot,begin,Rec}=require('./lib.js');
(async()=>{
 const {b,p,errs}=await boot();const R=new Rec();const ev=(f,a)=>p.evaluate(f,a);
 await begin(p);
 await ev(()=>{for(let i=0;i<4000;i++)__oort.sim(.25)});
 R.check('B0','P1','module present and sites exist',await ev(()=>!!window.BH&&__oort.lots.some(l=>l.active&&!l.done)));
 const yardPress=async(x,z,k)=>{await ev(([x,z])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt?o.hAt(x,z):0},[x,z]);await p.waitForTimeout(500);await p.keyboard.press('KeyE');await p.waitForTimeout(250)};
 // 1. bricks from the mason's yard
 const st0=await ev(()=>__oort.ST?__oort.ST.ashlar:null);
 const my={x:-45,z:-29};
 await yardPress(my.x,my.z);
 const h1=await ev(()=>window.BH.hold);
 R.check('B1','P1','E at the mason yard lifts a hod of bricks',h1&&h1.kind==='brick'&&h1.n>0,JSON.stringify(h1));
 R.check('B1b','P1','yard stock went down by the load',st0==null||await ev(()=>__oort.ST.ashlar)===st0-h1.n);
 R.check('B1c','P2','carried load has a visible mesh',await ev(()=>!!window.BH.mesh&&window.BH.mesh.parent!==null));
 // 2. stack at the nearest site
 const site=await ev(()=>{const L=__oort.lots.find(l=>l.active&&!l.done&&l.ps.length);return L?{x:L.x,z:L.z,y:L.y,rad:L.rad||6,name:L.name,i:__oort.lots.indexOf(L)}:null});
 await ev(([s])=>{const o=__oort;o.PL.x=s.x+s.rad+2;o.PL.z=s.z;o.PL.y=s.y},[site]);
 const stBefore=await ev(i=>__oort.lots[i].st,site.i);
 await p.waitForTimeout(500);await p.keyboard.press('KeyE');await p.waitForTimeout(250);
 const stAfter=await ev(i=>__oort.lots[i].st,site.i);
 R.check('B2','P1','E at the site stacks the hod into site stock',stAfter===stBefore+h1.n&&!(await ev(()=>window.BH.hold)),stBefore+' -> '+stAfter);
 // 3. free placement: face a bare ground-level piece and press E
 const aim=await ev(i=>{const L=__oort.lots[i];for(let k=L.n;k<L.ps.length;k++){const q=L.ps[k];if(q&&!q.sc&&!q.strike&&(q.sl===undefined?Math.max(0,Math.floor((q.y-L.y-.3)/1.75)):q.sl)===0)return{x:q.x,z:q.z,y:L.y}}return null},site.i);
 R.check('B3a','P1','a ground-level piece exists to place',!!aim);
 if(aim){
  const before=await ev(i=>__oort.lots[i].placed,site.i);
  await ev(([a])=>{const o=__oort;o.PL.x=a.x+2.5;o.PL.z=a.z;o.PL.y=a.y;o.setYaw(Math.atan2(1,0)*1,0)},[aim]);
  await p.waitForTimeout(400);
  await ev(([a])=>{__oort.setYaw(Math.atan2(a.x-__oort.PL.x,a.z-__oort.PL.z)+Math.PI,0)},[aim]);
  await p.waitForTimeout(400);await p.keyboard.press('KeyE');await p.waitForTimeout(300);
  const after=await ev(i=>__oort.lots[i].placed,site.i);
  R.check('B3','P1','E lays at least one piece in reach',after>before,before+' -> '+after);
 }
 R.check('B4','P1','no page errors',errs.filter(e=>!/pack\/index.json|ERR_FAILED/.test(e)).length===0,errs.slice(0,3).join(' | '));
 console.log(JSON.stringify(R.summary()));
 await b.close();process.exit(R.summary().fail?1:0);
})();
