// node brickfix.test.js [path/to/src/base.html]   (defaults to oort-game/src/base.html)
// Checks the course-cutting helper cut() in base.html. Bug: cut() drops any wall remnant of 0.2 m or less beside a
// door or window opening, so a notch up to 0.2 m wide is left in the outer brick skin (bake() draws only the outer
// face, so the notch shows the inside of the building). Fix: keep remnants of 0.06 m or more (see brickfix.ADOPT.md).
const fs=require('fs'),path=require('path');
const file=process.argv[2]||path.join(__dirname,'../src/base.html');
const src=fs.readFileSync(file,'utf8').split('\n');
const line=src.find(l=>l.startsWith('const cut='));
if(!line){console.log('cut() not found');process.exit(2)}
const cut=new Function(line.replace(/^const cut=/,'return ').replace(/;\s*$/,''))();
const MAX_REMNANT=.06, JOINT=.03;   // a wall piece is 0.03 m short of its slot, so an uncovered sliver up to this is a joint
let fail=0,checks=0,worst=0,worstCase=null;
function uncoveredOutside(a,b,cs,kept){
  // uncovered length of [a,b] that is not inside an opening (cs) and not covered by a kept piece
  let len=0;const pts=[a,b];for(const[c0,c1]of cs){pts.push(Math.max(a,Math.min(b,c0)),Math.max(a,Math.min(b,c1)))}
  const xs=[...new Set(pts)].sort((p,q)=>p-q);const segs=[];
  for(let i=0;i<xs.length-1;i++){const m0=xs[i],m1=xs[i+1],mid=(m0+m1)/2;if(m1-m0<1e-9)continue;
    if(cs.some(([c0,c1])=>mid>c0&&mid<c1))continue;
    if(kept.some(([x,y])=>mid>x&&mid<y))continue;
    segs.push([m0,m1]);len+=m1-m0}
  return{len,segs}}
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
for(let k=0;k<4000;k++){
  const a=-4+rnd()*2, b=a+1+rnd()*6;                       // a wall run
  const n=1+(rnd()*3|0), cs=[];
  for(let j=0;j<n;j++){const c=a+rnd()*(b-a);cs.push([c-.5,c+.5])}  // windows are 1 m cuts; doors are 1.4 m
  if(rnd()<.4)cs.push([-.7,.7]);
  const kept=cut(a,b,cs);
  const{len,segs}=uncoveredOutside(a,b,cs,kept);
  // a sliver is only allowed at the run ends (corner joints), and only up to a joint
  for(const[s0,s1]of segs){const L=s1-s0;const atEnd=Math.abs(s0-a)<1e-9||Math.abs(s1-b)<1e-9;
    checks++;const lim=atEnd?Infinity:(MAX_REMNANT+JOINT)+1e-9;   // run ends meet a perpendicular wall at the corner
    if(L>worst){worst=L;worstCase={a:+a.toFixed(2),b:+b.toFixed(2),cs:cs.map(c=>c.map(v=>+v.toFixed(2))),gap:[+s0.toFixed(3),+s1.toFixed(3)]}}
    if(L>lim){fail++;if(fail<=3)console.log("FAIL gap",L.toFixed(3),"lim",lim.toFixed(3),'in run',a.toFixed(2),b.toFixed(2),'openings',JSON.stringify(cs.map(c=>c.map(v=>+v.toFixed(2)))),'gap at',s0.toFixed(3),s1.toFixed(3))}}
}
// the door-jamb case seen on the front wall of a hall (seed 2): a 0.1 m notch between the door and a brick edge
const jamb=cut(-.8,-.3,[[-.7,.7]]);const jambGap=-.7-(jamb.length?Math.max(...jamb.map(p=>p[1])):-.7);
checks++;if(jambGap>MAX_REMNANT+1e-9){fail++;console.log('FAIL door jamb notch',jambGap.toFixed(3),JSON.stringify(jamb))}
console.log(`brickfix: ${checks} checks, ${fail} failures, largest uncovered sliver ${worst.toFixed(3)} m`+(worstCase?` (run ${worstCase.a}..${worstCase.b}, openings ${JSON.stringify(worstCase.cs)}, gap ${JSON.stringify(worstCase.gap)})`:''));
process.exit(fail?1:0);
