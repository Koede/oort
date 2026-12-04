// wornpath checks: node qa/wornpath/wornpath-test.js  (OORT_HTML = built game, THREE as lib.js)
// 1 module live  2 walked line makes a rut mesh and covers those cells  3 deep wear sinks the ground 8 cm or more and hAt follows
// 4 paving fills it back to grass level (within 1 cm) and sets stones  5 real people wear edges while the sim runs  6 chunk build time  7 no page errors
// 8 a bridge landing raises the path to deck height with no step  9 a disused path regrows
const {boot,begin,Rec}=require('../lib');
(async()=>{const R=new Rec();const {b,p,errs}=await boot({viewport:{width:900,height:560}});await begin(p,800);
 const r=await p.evaluate(()=>{const W=window.__wornpath,F=window.__footsink;if(!W||!F)return{live:0};
  let J=-1,I0=-1;for(let jj=40;jj<=100&&J<0;jj++)for(let ii=5;ii<150&&J<0;ii++){let ok=true;for(let q=0;q<11&&ok;q++)for(let r=-1;r<4&&ok;r++){const c=(jj+r)*170+ii+q;if(F.solid[c]||F.steep[c]||F.tread[c]>0||F.paved[c]||F.lvA[c])ok=false}if(ok){J=jj;I0=ii}}
  const z0=-229+2*J,x0=-169+2*I0+.5,xm=x0+9;const h0=__oort.hAt(xm,z0+3);
  const cells=W.line(x0,z0,x0+19,z0,300,0);W.flush();const deep=W.field(xm,z0),hA=__oort.hAt(xm,z0),cov=cells.filter(c=>W.cover(c)).length;
  for(const c of cells){F.paved[c]=1;F.lvA[c]=3}W.setPave(cells,1);W.flush();const paved=W.field(xm,z0);
  return{live:1,cells:cells.length,cov,deep:deep.off,hAt:hA-(__oort.hAt(xm,z0)-paved.off),pavedOff:paved.off,stones:W.stoneTris(),meshes:W.mesh().length,E0:W.E.size,stats:W.stats}});
 R.check('WP1','P0','wornpath module is live',r.live);
 if(r.live){R.check('WP2','P0','a walked line covers its cells with the rut mesh',r.cov>=r.cells-1&&r.meshes>0,`${r.cov}/${r.cells} cells, ${r.meshes} meshes`);
  R.check('WP3','P0','deep wear sinks the ground and hAt follows',r.deep<-.08,`offset ${r.deep.toFixed(3)} m`);
  R.check('WP4','P0','paving fills to grass level and sets stones',Math.abs(r.pavedOff)<.01&&r.stones>0,`offset ${r.pavedOff.toFixed(3)} m, ${r.stones} stone triangles`);
  const e1=await p.evaluate(()=>{const W=window.__wornpath,n0=[...W.E.values()].reduce((s,e)=>s+e.n,0);for(let k=0;k<1200;k++)__oort.sim(.25);return{n0,n1:[...W.E.values()].reduce((s,e)=>s+e.n,0)}});
  R.check('WP5','P1','people wear walked edges while the sim runs',e1.n1>e1.n0,`edge wear ${e1.n0.toFixed(0)} -> ${e1.n1.toFixed(0)}`);
  const st=await p.evaluate(()=>window.__wornpath.stats);R.check('WP6','P1','chunk rebuild time (swiftshader)',st.builds>0&&st.ms/st.builds<25,`${st.builds} builds, mean ${(st.ms/st.builds).toFixed(1)} ms, max ${st.maxMs.toFixed(1)} ms`)}
 const r2=await p.evaluate(()=>{const W=window.__wornpath,F=window.__footsink;if(!W||!W.bridge||!W.edge)return{ok:0};
  let J=-1,I0=-1;for(let jj=40;jj<=100&&J<0;jj++)for(let ii=5;ii<150&&J<0;ii++){let ok=true;for(let q=0;q<11&&ok;q++)for(let r=-1;r<4&&ok;r++){const c=(jj+r)*170+ii+q;if(F.solid[c]||F.steep[c]||F.tread[c]>0||F.paved[c]||F.lvA[c])ok=false}if(ok){J=jj;I0=ii}}
  const z0=-229+2*J+20,x0=-169+2*I0+.5,x1=x0+19;const cells=W.line(x0,z0,x1,z0,300,0);
  for(let q=1;q<cells.length;q++){const e=W.edge(cells[q-1],cells[q]);if(e){e.pk=1;e.n=4}}W.setPave(cells,0);
  const g=__oort.hAt(x1+.3,z0),y=g+.45;W.bridge({id:'wp-test',x:x1+.3,z:z0,y,dx:-1,dz:0,w:1.1,kind:'stone'});W.flush();
  const atDeck=__oort.hAt(x1+.1,z0),back=W.field(x1-4,z0),mid=W.field(x0+6,z0);return{ok:1,gap:Math.abs(atDeck-y-.06),rise:atDeck-g,rg:mid.rg,dis:mid.off}});
 if(r2.ok){R.check('WP8','P0','bridge hook: path rises to the deck with no step',r2.gap<.08&&r2.rise>.3,`deck gap ${r2.gap.toFixed(3)} m, rise ${r2.rise.toFixed(2)} m`);
  R.check('WP9','P1','disused path regrows (grass returns over the old rut)',r2.rg>.3,`regrowth ${r2.rg.toFixed(2)}, offset ${r2.dis.toFixed(3)} m`)}else R.check('WP8','P0','bridge hook present',0,'no __wornpath.bridge/edge');
 const r3=await p.evaluate(()=>{const P=window.__wppref;if(!P)return{ok:0};const a={npcSeed:12345},t=[0,.5,1].map(x=>P.gnd(x));return{ok:1,t,tau:P.tauOf(a,10,-100),tau2:P.tauOf(a,10,-100)}});
 if(r3.ok){const[g0,g5,g1]=r3.t;R.check('WP10','P0','path preference: higher tiers pull harder, tolerance only softens dirt most',g0[3]<g0[2]&&g0[2]<=g0[1]&&g0[1]<g0[0]&&(g1[1]-g0[1])>(g1[3]-g0[3])&&r3.tau===r3.tau2&&r3.tau>=0&&r3.tau<=1,`tier costs at tolerance 0: ${Array.from(g0).map(v=>v.toFixed(2))}, at 1: ${Array.from(g1).map(v=>v.toFixed(2))}`)}else R.check('WP10','P0','path preference hook present',0,'no __wppref');
 const r4=await p.evaluate(()=>{const W=window.__wornpath;if(!W)return{ok:0};const cells=W.line(-8,-60,8,-60,300,0);W.flush();return{ok:1,n:cells.length,cov:cells.filter(c=>W.cover(c)).length,pv:window.__wppave}});
 if(r4.ok)R.check('WP11','P0','wear draws in the town square (reserved ground) and pave pace knobs exist',r4.cov>=r4.n-1&&r4.pv&&r4.pv.g>=60,`${r4.cov}/${r4.n} plaza cells covered, gravel at tread ${r4.pv&&r4.pv.g}`);
 const bad=errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e));R.check('WP7','P0','no page errors',!bad.length,bad.slice(0,2).join(' | '));
 console.log(JSON.stringify(R.summary()));await b.close();process.exit(R.summary().fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
