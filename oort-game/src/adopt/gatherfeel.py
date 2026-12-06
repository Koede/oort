# Adopt group "gatherfeel" (thread "Make mining and logging rewarding", 3 Dec 2026). One file, rep() only.
# Turns the one-press gather at a seeded node (crafting.js, CRAFT.gather) into a short run of strikes:
#  - each press is a strike; the node needs N strikes (cracks shown in the label, e.g. "Gather at the Cypress grove (2/5)")
#  - a "clean" strike lands on the beat (about 1.1 s after the last one, +-0.2 s); clean strikes give a bigger camera nudge and count for the streak
#  - the last strike calls the untouched CRAFT.gather(), so stock, carry weight, regrow, seasons and coin stay as before
#  - a streak of 3 or more clean swings adds one unit; a seeded "glint" (5 in 100) adds one more unit of the same raw
#  - a swing left alone for twenty seconds starts over (quiet pace: stepping away briefly keeps progress); reduced motion skips the camera nudge
# Sound: the existing tone() helper (clean and chip strikes, a two-note yield). Node models (own meshes): cypress and ironwood trees, a log pile, rocks and mounds;
# a notch cuts into the model each strike, chips fly, a tree falls at the yield and leaves a stump until the node regrows; rocks break down.
# Names are prefixed gfs to avoid clashes. See gatherfeel.ADOPT.md.

rep(r'''function ringAct(){''', r'''// ---- gatherfeel (adopt): strikes at a node, the beat, cracks in the label, streaks and glints ----
const gfsBeat=1.1,gfsWin=.2;
const gfsNeed={clay:3,pale_clay:3,trunk:5,offcuts:2,ironwood:6,cave_sand:2,brass_ore:5,flax:2,wool:2,hemp:2,wheat:2,tallow:1,wax:2,red_madder:2,blue_dye:2,sawdust:2,fuel:2,wick:2,water:1};
const gfsS={prog:{},streak:0,best:0,nudges:0,sounds:0,lie:2.5};   // lie: seconds a felled tree stays on the ground
try{if(typeof window!=='undefined')window.__gfs=gfsS}catch(e){}   // QA reads __gfs
const gfsCol={clay:0x8a5a3a,pale_clay:0xcfc0a0,trunk:0xc9a070,offcuts:0x9a7a4a,ironwood:0x8a6a4a,cave_sand:0xd8c690,brass_ore:0xb08a3a};   // chip colours: fresh wood is pale, stone and clay keep their own
const gfsFxS={chips:[],geo:null,mats:{},run:0};
function gfsScene(){try{const S0=gv('scene');if(S0&&S0.add)return S0}catch(e){}try{return window.__oort.H.parent}catch(e){return null}}
function gfsY(n){try{const h=gv('hAt');if(typeof h==='function')return h(n.x,n.z)}catch(e){}try{return window.__oort.hAt(n.x,n.z)}catch(e){return 0}}
function gfsMat(c){if(!gfsFxS.mats[c])gfsFxS.mats[c]=new THREE.MeshLambertMaterial({color:c});return gfsFxS.mats[c]}
function gfsReduced(){try{return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}
// node models: wood and stone nodes get something to strike (a cypress or ironwood tree, a log pile, a rock or a mound).
// The notch cuts into the model each strike; at the yield a tree falls and leaves a stump, a rock breaks down, until the node regrows.
const gfsWood={trunk:{bark:0x6b4a2e,crown:0x2f5a34,tall:1},ironwood:{bark:0x3a2a1a,crown:0x3f4f2a,tall:1,round:1},offcuts:{bark:0x7a5a32,pile:1}};
const gfsStone={brass_ore:{col:0x7d7870,fleck:0xc9a040},pale_clay:{col:0xcfc0a0,mound:1},clay:{col:0x8a5a3a,mound:1},cave_sand:{col:0xd8c690,mound:1}};
const gfsP={};let gfsG=null;try{if(typeof window!=='undefined')window.__gfsP=gfsP}catch(e){}   // QA reads __gfsP
function gfsGeo(){if(gfsG)return gfsG;const T=THREE,g={};
 g.trunk=new T.CylinderGeometry(.17,.24,1.8,7);g.trunk.translate(0,.9,0);
 g.cone=new T.ConeGeometry(.55,2.6,7);g.cone.translate(0,2.9,0);
 g.ball=new T.DodecahedronGeometry(.85,0);g.ball.translate(0,2.3,0);
 g.stump=new T.CylinderGeometry(.22,.26,.32,7);g.stump.translate(0,.16,0);
 g.log=new T.CylinderGeometry(.13,.13,1.1,6);g.log.rotateZ(Math.PI/2);
 g.rock=new T.DodecahedronGeometry(.55,0);g.rock.translate(0,.3,0);
 g.box=new T.BoxGeometry(1,1,1);return gfsG=g}
function gfsBuild(n){const T=THREE,G=gfsGeo(),sc=gfsScene();if(!sc)return null;const w=gfsWood[n.kind],st=gfsStone[n.kind];if(!w&&!st)return null;
 const root=new T.Group();root.position.set(n.x,gfsY(n),n.z);root.rotation.y=hsh(n.i,3,9,1)*6.283;const P={root,kind:n.kind,down:0};
 if(w&&w.tall){const tree=new T.Group(),bark=gfsMat(w.bark);tree.add(new T.Mesh(G.trunk,bark));tree.add(new T.Mesh(w.round?G.ball:G.cone,gfsMat(w.crown)));
  const sz=.9+.25*hsh(n.i,5,1,2);tree.scale.setScalar(sz);const pivot=new T.Group();pivot.add(tree);root.add(pivot);P.tree=tree;P.pivot=pivot;
  const stump=new T.Mesh(G.stump,bark);stump.visible=false;root.add(stump);P.stump=stump;
  const notch=new T.Mesh(G.box,gfsMat(0xe0c08a));notch.position.set(.13,.55,0);notch.visible=false;tree.add(notch);P.notch=notch;P.wood=1}
 else if(w&&w.pile){const bark=gfsMat(w.bark),pile=new T.Group();[[0,.13,-.15],[0,.13,.15],[0,.36,0]].forEach((q,j)=>{const m=new T.Mesh(G.log,bark);m.position.set(q[0],q[1],q[2]);m.rotation.y=(j-1)*.12;pile.add(m)});root.add(pile);P.body=pile;
  const notch=new T.Mesh(G.box,gfsMat(0xe0c08a));notch.position.set(.3,.36,0);notch.visible=false;pile.add(notch);P.notch=notch;P.wood=1}
 else{const body=new T.Group(),rock=new T.Mesh(G.rock,gfsMat(st.col));if(st.mound)rock.scale.set(1.3,.45,1.1);body.add(rock);
  if(st.fleck)for(let j=0;j<8;j++){const f=new T.Mesh(G.box,gfsMat(st.fleck)),a=j*.79+.3;f.scale.set(.15,.07+.05*(j%2),.15);f.rotation.set(j*.7,a,j*.4);f.position.set(Math.cos(a)*.47,.3+((j%3)-1)*.17,Math.sin(a)*.47);body.add(f)}
  root.add(body);P.body=body;const notch=new T.Mesh(G.box,gfsMat(0x2a2420));notch.position.set(0,st.mound?.28:.62,0);notch.visible=false;body.add(notch);P.notch=notch}
 sc.add(root);return P}
function gfsPL(){try{const o=gv('PL');if(o&&o.x!=null)return o}catch(e){}try{return window.__oort.PL}catch(e){return null}}
function gfsToward(obj){const pl=gfsPL();if(!pl||!obj)return null;obj.updateMatrixWorld(true);const v=obj.worldToLocal(new THREE.Vector3(pl.x,pl.y||0,pl.z)),L=Math.hypot(v.x,v.z);return L>1e-3?{x:v.x/L,z:v.z/L}:null}
function gfsDown(P,on,anim){P.down=on?1:0;if(P.tree){if(!on){P.tree.visible=true;P.tree.rotation.set(0,0,0);P.pivot.rotation.set(0,0,0);P.stump.visible=false;return}
  P.stump.visible=true;if(!anim||gfsReduced()){P.tree.visible=false;return}
  const d=gfsToward(P.root);if(d)P.pivot.rotation.y=Math.atan2(-d.z,d.x);   // the tree falls away from the player
  const t0=gfsNow(),fall=()=>{const k=Math.min(1,(gfsNow()-t0)/.9);P.tree.rotation.z=1.5*k*k;if(k<1)requestAnimationFrame(fall);else setTimeout(()=>{if(P.down)P.tree.visible=false},(gfsS.lie||2.5)*1000)};requestAnimationFrame(fall)}
 else if(P.body){P.body.scale.set(on?1:1,on?.55:1,on?1:1);P.body.position.y=0}}
function gfsSync(){try{if(typeof THREE==='undefined'||!NODES.length||!gfsScene())return;for(const n of NODES){if(!gfsWood[n.kind]&&!gfsStone[n.kind])continue;let P=gfsP[n.i];if(!P){P=gfsP[n.i]=gfsBuild(n);if(!P)continue}
  const ok=gatherCheck(n).ok||!inSeason(n.def);if(P.down&&ok)gfsDown(P,0);else if(!P.down&&!ok)gfsDown(P,1,0)}}catch(e){}}
if(typeof window!=='undefined'&&typeof setInterval==='function')setInterval(gfsSync,1500);
// crack stage: the notch on the node model deepens with each strike, gone at the yield
function gfsCrack(n,k){try{const P=gfsP[n.i];if(!P||!P.notch)return;const need=gfsNeedOf(n),m=P.notch;
 if(k<=0||k>=need){m.visible=false;return}const f=k/need;m.visible=true;
 if(P.wood){const host=P.tree||P.body,d=gfsToward(host),r=P.tree?.15:.3,y=P.tree?.55:.36;if(d){m.position.set(d.x*r,y,d.z*r);m.rotation.y=Math.atan2(-d.z,d.x)}m.scale.set(.06+.16*f,.1+.1*f,.22+.12*f)}else m.scale.set(.5+.4*f,.03,.05+.05*f)}catch(e){}}
function gfsFell(n){try{const P=gfsP[n.i];if(P)gfsDown(P,1,1)}catch(e){}}
// chips: small pieces fly off the strike and fall (fewer, and no flight, with reduced motion)
function gfsChips(n,clean){try{if(typeof THREE==='undefined')return;const sc=gfsScene();if(!sc)return;if(!gfsFxS.geo)gfsFxS.geo=new THREE.BoxGeometry(1,1,1);
 const y0=gfsY(n)+.6,cnt=gfsReduced()?2:(clean?7:4),mat=gfsMat(gfsCol[n.kind]||0x9a8a7a);
 for(let j=0;j<cnt;j++){const h=hsh(n.i,j,gfsFxS.chips.length,33),h2=hsh(j,n.i,77,5),a=h*6.283,sp=gfsReduced()?0:(clean?3.2:2.2)*(.6+.4*h2);
  const c=new THREE.Mesh(gfsFxS.geo,mat);const z=.06+.06*h2;c.scale.set(z,z*.7,z);c.position.set(n.x+Math.cos(a)*.25,y0,n.z+Math.sin(a)*.25);sc.add(c);
  gfsFxS.chips.push({c,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,vy:gfsReduced()?0:2.4+2*h2,t:0,y0:y0-.55})}
 if(!gfsFxS.run){gfsFxS.run=1;let last=gfsNow();const step=()=>{const t=gfsNow(),dt=Math.min(.05,t-last);last=t;
  for(let q=gfsFxS.chips.length-1;q>=0;q--){const o=gfsFxS.chips[q];o.t+=dt;o.vy-=9.8*dt;o.c.position.x+=o.vx*dt;o.c.position.z+=o.vz*dt;o.c.position.y=Math.max(o.y0,o.c.position.y+o.vy*dt);o.c.rotation.x+=dt*6;o.c.rotation.z+=dt*4;
   if(o.t>.9){sc.remove(o.c);gfsFxS.chips.splice(q,1)}}
  if(gfsFxS.chips.length)requestAnimationFrame(step);else gfsFxS.run=0};requestAnimationFrame(step)}}catch(e){}}
function gfsSnd(f,d,v,t0){try{if(typeof tone==='function'){tone(f,d,v,t0);gfsS.sounds++}}catch(e){}}
function gfsNeedOf(n){return gfsNeed[n.kind]||3}
function gfsNow(){return(typeof performance!=='undefined'?performance.now():Date.now())/1000}
function gfsLab(n,c){const base=(c.ok?'Gather at the ':'The ')+n.def.name.toLowerCase(),p=gfsS.prog[n.i];return p&&c.ok?base+' ('+p.k+'/'+gfsNeedOf(n)+')':base}
function gfsNudge(k){try{if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;pitch-=k;gfsS.nudges++;setTimeout(()=>{try{pitch+=k}catch(e){}},90)}catch(e){}}
function gfsStrike(n){const c=gatherCheck(n);if(!c.ok)return c.why;
 const t=gfsNow();let p=gfsS.prog[n.i];if(p&&t-p.t>20){p=null;delete gfsS.prog[n.i]}
 const clean=!!p&&Math.abs(t-p.t-gfsBeat)<=gfsWin;gfsS.dt=p?+(t-p.t).toFixed(3):0;gfsS.cleanLast=clean;
 if(!p){p={k:0,clean:0,t:t};gfsS.prog[n.i]=p}
 p.k++;p.t=t;if(clean)p.clean++;
 const need=gfsNeedOf(n);gfsNudge(clean?.012:.005);gfsSnd(clean?660:220,clean?.08:.06,clean?.05:.04);gfsChips(n,clean);
 if(p.k<need){gfsCrack(n,p.k);return(clean?'Clean strike. ':'Chip. ')+p.k+' of '+need+'.'}
 delete gfsS.prog[n.i];
 const r=gather(n.i);if(!r.ok)return r.why;
 gfsCrack(n,need);gfsFell(n);gfsSnd(523,.25,.05);gfsSnd(784,.3,.04,.12);
 let line=r.text;if(p.clean>=need-1)line+=' Clean work.';
 gfsS.streak=p.clean>=Math.ceil(need*.6)?gfsS.streak+1:0;gfsS.best=Math.max(gfsS.best,gfsS.streak);
 if(gfsS.streak>=3){add(n.def.raw,1);line+=' A streak of '+gfsS.streak+' clean swings brings one more.'}
 if(hsh(seed(),n.i,S.visits[n.i]|0,71)<.05){add(n.def.raw,1);line+=' A glint in the broken face: one more.'}
 return line}
function ringAct(){''')

rep(r'''return(c.ok?'Gather at the ':'The ')+n.def.name.toLowerCase()}''', r'''return gfsLab(n,c)}''')

rep(r'''fn(){const r=gather(n.i);return r.ok?r.text:r.why}''', r'''fn(){return gfsStrike(n)}''')

