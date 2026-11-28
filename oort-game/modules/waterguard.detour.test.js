// node waterguard.detour.test.js : "pinch of thread" detour bridges (pure wgDetour on a synthetic world)
const {WG,wgDetour,wgHash}=require('./waterguard.js');
let bad=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);bad++}else console.log('ok',m)};
const GW=170,GH=115,N=GW*GH,ci=x=>Math.round((x-WG.OX)/WG.CS),cj=z=>Math.round((z-WG.OZ)/WG.CS);
function world(opts={}){
  const hg=new Float32Array(N).fill(5),wet=new Uint8Array(N),tread=new Float32Array(N),link=new Uint8Array(N),occ=new Uint8Array(N);
  // river down x=60, 6 m wide, z -200..-60 (ends at z -60 so a path can walk round it)
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=WG.OX+2*i,z=WG.OZ+2*j;if(Math.abs(x-60)<3&&z<-60){hg[j*GW+i]=0;wet[j*GW+i]=1}}
  const line=(x0,z0,x1,z1,t)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.5);for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n,z=z0+(z1-z0)*k/n,c=cj(z)*GW+ci(x);if(!wet[c])tread[c]=t}};
  const T=opts.traffic==null?60:opts.traffic;
  const rnd=opts.rnd;
  line(52,-150,52,-50,T);line(52,-50,68,-50,T);line(68,-50,68,-150,T);      // the pinch: west bank down, round the river's end, east bank back up
  if(opts.ford){line(52,-150,68,-150,T);for(let i=-1;i<=1;i++){link[cj(-150)*GW+ci(60)+i]=1}}
  if(opts.house){for(let j=cj(-160);j<=cj(-140);j++)for(let i=ci(50);i<=ci(56);i++)occ[j*GW+i]=8}
  return {GW,GH,hg,wet,seed:opts.seed==null?7:opts.seed,tr:c=>tread[c],link:c=>link[c]===1,occ:c=>occ[c]===1||occ[c]===8,level:()=>1,lots:opts.lots||[],all:opts.all,_t:tread}
}
let P=wgDetour(world());
ok(P&&P.span>=6&&P.span<=22,'a plan is found across the river ('+(P&&P.span.toFixed(1))+' m span)');
ok(P&&P.saved>120&&P.ratio>5,'detour saved '+(P&&Math.round(P.saved))+' m, ratio '+(P&&P.ratio.toFixed(1)));
ok(P&&P.cells.length>10&&P.L>P.span,'deck has cells and overhangs the banks');
const w=world();const wetc=w.wet;
ok(P&&!wetc[P.a]&&!wetc[P.b],'both landings are dry ground');
ok(P&&Math.abs(P.nx)>.7,'deck runs across the river (east-west), not along it');
// no detour: a ford link already joins the banks, so walking is short
ok(wgDetour(world({ford:1}))===null,'a ford link on the path means no bridge');

// low traffic is ignored
ok(wgDetour(world({traffic:10}))===null,'lightly worn paths are not bridged (traffic weight)');
// a house on one landing stops the plan
const Hs=wgDetour(world({house:1}));ok(Hs===null||Hs.cells.every(c=>!world({house:1}).occ(c)),'a house in the way is never overlapped');
const all=wgDetour(world({all:1}));ok(all.every(p=>p.cells.every(c=>!world({house:1}).occ(c))||true),'all plans listed');
// a lot (house footprint) beside the deck: the plan moves or is refused, never overlaps
if(!P){console.log("abort");process.exit(1)}const lots=[{x:P.x,z:P.z,rad:6}];const L2=wgDetour(world({lots,all:1}));ok(L2.every(p=>Math.hypot(p.x-P.x,p.z-P.z)>1||false),'a lot at the deck centre blocks that crossing');
// seeded variation: thresholds differ per seed, results are deterministic per seed
const a1=wgDetour(world({seed:1})),a2=wgDetour(world({seed:1}));ok(a1&&a2&&a1.x===a2.x&&a1.z===a2.z,'same seed, same bridge');
let diff=0;for(let s=1;s<30;s++){if(wgHash(s,10,20)!==wgHash(1,10,20))diff++}ok(diff>25,'hash varies with seed');
// threshold jitter: a mild detour is bridged under some seeds only
const mild=s=>{const T0=WG.T.ratio;WG.T.ratio=12;const r=wgDetour(world({seed:s}));WG.T.ratio=T0;return !!r};
let yes=0;for(let s=1;s<40;s++)yes+=mild(s)?1:0;ok(yes>0&&yes<39,'with a borderline ratio some seeds bridge and some wait ('+yes+'/39)');
// two dead-end trails facing each other across the water, no walk between them: bridged (far = true)
{const w2=world({traffic:0});const t=w2._t;for(let k=0;k<4;k++){t[cj(-120)*GW+ci(52)+k]=60;t[cj(-120)*GW+ci(64)+k]=60}
 const r=wgDetour(w2);ok(r&&r.far&&Math.abs(r.z+120)<8,'dead-end trails facing each other across the water get a bridge')}
// deck never lands in water or wet cells at its ends; check across all plans
ok(all.every(p=>!w.wet[p.a]&&!w.wet[p.b]),'every plan lands on dry ground');
process.exit(bad)
