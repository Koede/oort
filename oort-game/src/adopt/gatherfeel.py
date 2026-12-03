# Adopt group "gatherfeel" (thread "Make mining and logging rewarding", 3 Dec 2026). One file, rep() only.
# Turns the one-press gather at a seeded node (crafting.js, CRAFT.gather) into a short run of strikes:
#  - each press is a strike; the node needs N strikes (cracks shown in the label, e.g. "Gather at the Cypress grove (2/5)")
#  - a "clean" strike lands on the beat (about 1.1 s after the last one, +-0.2 s); clean strikes give a bigger camera nudge and count for the streak
#  - the last strike calls the untouched CRAFT.gather(), so stock, carry weight, regrow, seasons and coin stay as before
#  - a streak of 3 or more clean swings adds one unit; a seeded "glint" (5 in 100) adds one more unit of the same raw
#  - a swing left alone for six seconds starts over; reduced motion skips the camera nudge
# Names are prefixed gfs/gf to avoid clashes. Sound hooks are not wired (no sfx system yet); see gatherfeel.ADOPT.md.

rep(r'''function ringAct(){''', r'''// ---- gatherfeel (adopt): strikes at a node, the beat, cracks in the label, streaks and glints ----
const gfsBeat=1.1,gfsWin=.2;
const gfsNeed={clay:3,pale_clay:3,trunk:5,offcuts:2,ironwood:6,cave_sand:2,brass_ore:5,flax:2,wool:2,hemp:2,wheat:2,tallow:1,wax:2,red_madder:2,blue_dye:2,sawdust:2,fuel:2,wick:2,water:1};
const gfsS={prog:{},streak:0,best:0,box:{},run:0};
function gfsNeedOf(n){return gfsNeed[n.kind]||3}
function gfsNow(){return(typeof performance!=='undefined'?performance.now():Date.now())/1000}
function gfsLab(n,c){const base=(c.ok?'Gather at the ':'The ')+n.def.name.toLowerCase(),p=gfsS.prog[n.i];return p&&c.ok?base+' ('+p.k+'/'+gfsNeedOf(n)+')':base}
function gfsNudge(k){try{if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;pitch-=k;setTimeout(()=>{try{pitch+=k*.6}catch(e){}},90)}catch(e){}}
// node markers: crafting.js drew them with gv('put'), which resolves to the module's own inventory put() and drew nothing. Draw the box here, and let a strike shake it and darken it as it cracks.
function gfsDraw(id,sh,frac){const b=gfsS.box[id];if(!b)return;const T=THREE,H=b.H,w=Math.sin(sh*40)*sh*.07;
 const m=new T.Matrix4().compose(new T.Vector3(b.x+w,b.y-.1*sh,b.z),new T.Quaternion().setFromEuler(new T.Euler(0,0,w*1.5)),new T.Vector3(1.1,.6*(1-.25*sh),1.1));
 H.setMatrixAt(b.i,m);H.instanceMatrix.needsUpdate=true;if(frac!=null&&H.setColorAt){H.setColorAt(b.i,new T.Color(b.col).multiplyScalar(1-.5*frac));if(H.instanceColor)H.instanceColor.needsUpdate=true}}
function gfsBox(H,n,y,col){if(!H||H.count>=H.cap)return;const i=H.count++;gfsS.box[n.i]={H,i,x:n.x,y:y+.3,z:n.z,col,sh:0};gfsDraw(n.i,0,0)}
function gfsKick(n,frac){const b=gfsS.box[n.i];if(!b)return;b.sh=1;b.fr=frac;if(gfsS.run||typeof requestAnimationFrame!=='function'){gfsDraw(n.i,1,frac);return}
 gfsS.run=1;let t=gfsNow();const f=()=>{const t2=gfsNow(),dt=t2-t;t=t2;let live=0;for(const k in gfsS.box){const q=gfsS.box[k];if(q.sh>0){q.sh=Math.max(0,q.sh-dt*5);gfsDraw(k,q.sh,q.fr);if(q.sh>0)live=1}}if(live)requestAnimationFrame(f);else gfsS.run=0};requestAnimationFrame(f)}
function gfsStrike(n){const c=gatherCheck(n);if(!c.ok)return c.why;
 const t=gfsNow();let p=gfsS.prog[n.i];if(p&&t-p.t>6){p=null;delete gfsS.prog[n.i]}
 if(p&&t-p.t<.25)return;   // key auto-repeat or mashing inside a quarter second: not a strike (holding E must not skip the swing)
 const clean=!!p&&Math.abs(t-p.t-gfsBeat)<=gfsWin;
 if(!p){p={k:0,clean:0,t:t};gfsS.prog[n.i]=p}
 p.k++;p.t=t;if(clean)p.clean++;
 const need=gfsNeedOf(n);gfsNudge(clean?.012:.005);gfsKick(n,p.k<need?p.k/need:0);
 if(p.k<need)return(clean?'Clean strike. ':'Chip. ')+p.k+' of '+need+'.';
 delete gfsS.prog[n.i];
 const r=gather(n.i);if(!r.ok)return r.why;
 let line=r.text;
 gfsS.streak=need>1&&p.clean>=Math.min(need-1,Math.ceil(need*.6))?gfsS.streak+1:0;gfsS.best=Math.max(gfsS.best,gfsS.streak);
 if(gfsS.streak>=3){add(n.def.raw,1);line+=' A streak of '+gfsS.streak+' clean swings brings one more.'}
 if(hsh(seed(),n.i,S.visits[n.i]|0,71)<.05){add(n.def.raw,1);line+=' A glint in the broken face: one more.'}
 return line}
function ringAct(){''')

rep(r'''return(c.ok?'Gather at the ':'The ')+n.def.name.toLowerCase()}''', r'''return gfsLab(n,c)}''')

rep(r'''fn(){const r=gather(n.i);return r.ok?r.text:r.why}''', r'''fn(){return gfsStrike(n)}''')

# the node box: draw it ourselves (the stock gv('put') call lands on the inventory put and draws nothing)
rep(r"""if(pu&&Hm)try{pu(Hm,n.x,y+.3,n.z,1.1,.6,1.1,COL[n.kind]||0x888888)}catch(e){}""", r"""try{gfsBox(Hm,n,y,COL[n.kind]||0x888888)}catch(e){}""")
