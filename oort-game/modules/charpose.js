// charpose.js (issue #78, #31): one set of poses for everybody. The skinned figures near the player (Selvari, the Queen and the
// townsfolk, all on the VRoid skeleton) and the far puppets (lodperson.js) read the same joint angles, so a person does not
// change what they are doing when the detail level changes.
//   CPOSE.state(a)            what a person is doing, read from the sim's own flags (a.climb, a.sit, a.carry, a.swing, a.st, a.mv)
//   CPOSE.solve(q, D, P)      joint angles for that, for a body with measurements D. Pure maths: no THREE, no game state, no randomness.
//   CPOSE.apply(C, a, dt)     drives a skinned figure, with a short crossfade when the pose changes
// Angles: rotation about x, negative swings a limb forward. out lifts an arm sideways, yaw turns it towards the other hand. gR and gL close
// the fingers (0 relaxed, 1 a fist round a handle).
// Right is -x, left is +x (people face +z). Loads and tools: the shoulder of the first load is the right one, the tool hand is the left.
// Hands that hold something real (a rung, a hod handle, cart handles, thighs) are placed by two-bone IK, so any body size reaches them.
var CPOSE=(function(){
const PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),OUT0=PI/2-1.3;
const S={on:true,FADE:.24,RUNG:.3,LADDER:.33};
const KEYS=['aR','aL','oR','oL','eR','eL','yR','yL','tR','tL','kR','kL','fR','fL','sx','sy','sz','hy','hx','drop','gR','gL'];
S.KEYS=KEYS;S.blank=()=>{const P={};for(const k of KEYS)P[k]=0;return P};
// a grown figure, metres: sh shoulder height, hip hip joint height, kn knee height, an ankle height, a1 a2 arm bones, l1 l2 leg bones, sx shoulder half width
S.BODY={sh:1.34,hip:.91,kn:.53,an:.11,a1:.235,a2:.31,l1:.38,l2:.42,sx:.115};
// two-bone reach in the side plane: ty up, tz forward of the joint. bend -1 elbow, +1 knee. Out of reach is clamped, so the limb straightens.
const _ik=[0,0];
function ik(l1,l2,ty,tz,bend){const L=l1+l2,d=cl(Math.hypot(ty,tz),Math.abs(l1-l2)+.02,L*.995),b=Math.atan2(-tz,-ty);
 const A=Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),B=PI-Math.acos(cl((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1));_ik[0]=b-bend*A;_ik[1]=bend*B;return _ik}
S.ik=(a,b,c,d,e)=>ik(a,b,c,d,e).slice();
const hand=(P,D,s,ty,tz,yaw,out)=>{ik(D.a1,D.a2,ty,tz,-1);if(s<0){P.aR=_ik[0];P.eR=_ik[1];P.yR=yaw||0;P.oR=out==null?-.12:out}else{P.aL=_ik[0];P.eL=_ik[1];P.yL=yaw||0;P.oL=out==null?-.12:out}};
// ---- what is this person doing
const TOOL={cut:'pick',chop:'axe',reap:'reap',bake:'knead'},JOBT={quarrier:'pick',miner:'pick',cutter:'axe',farmer:'reap',baker:'knead',sawyer:'saw',paver:'tamp'};
S.state=(a,Q)=>{const q=Q||{},mv=a.mv||0,load=typeof CY!=='undefined'&&CY.styleOf?CY.styleOf(a):a.carry&&a.carry.visible?'hands':null;
 q.mv=mv;q.ph=a.ph||0;q.t=(typeof nowT==='number'?nowT:0)/1000;q.y=a.y||0;q.id=a.npcSeed!=null?a.npcSeed:a.wid||0;q.load=load;q.hold=0;q.old=a.old?1:0;q.kid=a.kid?1:0;
 q.talk=a.talk>q.t*1000?1:0;q.seat=a.seat||0;q.work=null;q.u=0;
 if(a.climb)q.k='climb';else if(a.up)q.k='up';else if(a.sit&&!(mv>.05))q.k='sit';
 else if(mv>.05)q.k='walk';
 else if(a.st==='place'&&a.bag&&a.bag[0]){q.k='work';q.work='place';q.u=cl((a.bag[0].y||0)-(a.y||0),.15,2.1)}
 else if(a.swing||a.st==='work'&&a.job){q.k='work';q.work=TOOL[a.st]||JOBT[a.job]||'mallet'}
 else q.k='idle';
 q.beat=Math.sin(q.t*1000/110+q.ph);   // the same beat worksite.js uses for its chips and tool sounds: +1 is the hit
 return q};
S.keyOf=q=>q.k==='sit'?q.seat?'sit':'sit.ground':q.k==='work'?'work.'+q.work:(q.k==='walk'||q.k==='idle'||q.k==='climb')&&q.load?q.k+'.'+q.load:q.k;
// ---- leg helpers
const seg=(D,t,k)=>D.l1*Math.cos(t)+D.l2*Math.cos(t+k);
const flat=P=>{P.fR=cl(-(P.tR+P.kR),-.75,.55);P.fL=cl(-(P.tL+P.kL),-.75,.55)};
// the lower of the two feet stands on the ground: the hips drop by what the bent legs lose in height
const ground=(P,D)=>{const L=D.l1+D.l2;P.drop=Math.min(0,Math.max(seg(D,P.tR,P.kR),seg(D,P.tL,P.kL))-L)};
const squat=(P,D,k,stag)=>{P.tR=-k*.5-(stag||0);P.kR=k;P.tL=-k*.5+(stag||0);P.kL=k;flat(P);ground(P,D)};
function walk(P,D,q){const m=q.mv,s=Math.sin(q.ph),c=Math.cos(q.ph),A=(q.load==='push'?.56:q.load?.52:.6)*m,sw=x=>Math.max(0,x);
 // the leg that comes forward bends at the knee, the one that pushes back stays nearly straight
 P.tR=s*A-sw(-c)*.22*m;P.tL=-s*A-sw(c)*.22*m;P.kR=.06+sw(-c)*.95*m;P.kL=.06+sw(c)*.95*m;flat(P);
 P.fR+=sw(s)*.25*m;P.fL+=sw(-s)*.25*m;P.fR=cl(P.fR,-.6,.7);P.fL=cl(P.fL,-.6,.7);ground(P,D);
 P.hy=-s*.09*m;P.sy=s*.17*m;P.sz=c*.025*m;P.sx=.045*m;
 P.aR=-s*.46*m;P.aL=s*.46*m;P.eR=-.22-sw(s)*.38*m;P.eL=-.22-sw(-s)*.38*m;P.oR=P.oL=-.1}
function idle(P,D,q){const t=q.t+(q.id%97)*.31,w=Math.sin(t*.42),v=(q.id>>>3)%5;
 // weight on one leg, then the other
 P.sz=w*.022;P.tR=-.03-Math.max(0,w)*.1;P.kR=.06+Math.max(0,w)*.2;P.tL=-.03-Math.max(0,-w)*.1;P.kL=.06+Math.max(0,-w)*.2;flat(P);ground(P,D);P.sx=.01+Math.sin(t*1.7)*.006;P.sy=w*.03;
 P.aR=.03+Math.sin(t*.9)*.02;P.aL=.03-Math.sin(t*.9)*.02;P.eR=P.eL=-.24;P.oR=P.oL=-.1;
 if(!q.talk&&(v===1||q.old&&v<3)){hand(P,D,-1,-(D.a1+D.a2)*.8,.17,.52,-.1);hand(P,D,1,-(D.a1+D.a2)*.77,.19,.52,-.1)}   // hands folded in front
 else if(v===2&&!q.kid&&!q.talk){P.oL=.5;P.aL=.32;P.eL=-1.55;P.yL=.75}                                               // a hand on the hip
 else{const g=Math.max(0,Math.sin(t*.55)-.5)*2*(q.talk?1.5:.35);P.aL-=g*.85;P.eL-=g*1.1;P.yL+=g*.25;if(q.talk){const h=Math.max(0,Math.sin(t*.83+2)-.3)*1.2;P.aR-=h*.6;P.eR-=h*.95;P.yR+=h*.3}}}
function loadArms(P,D,q){const s=Math.sin(q.ph)*q.mv,L=(D.a1+D.a2)/.52,b=Math.abs(Math.cos(q.ph))*.012*q.mv,free=w=>{if(w<0){P.aR=-s*.36;P.eR=-.3;P.oR=-.02;P.yR=0}else{P.aL=s*.36;P.eL=-.3;P.oL=-.02;P.yL=0}};
 switch(q.load){
 case'hod':hand(P,D,-1,-.27*L+b,.2*L,-.02,-.05);free(1);P.gR=1;P.sz-=.05;P.sx+=.05;break;                   // the hod's handle, in front of the right shoulder
 case'shoulder':hand(P,D,-1,.06*L,.3*L,.02,-.1);free(1);P.gR=.7;P.sz-=.045;P.sx+=.05;break;
 case'shoulders':hand(P,D,-1,.06*L,.3*L,.02,-.1);hand(P,D,1,.06*L,.3*L,.02,-.1);P.gR=P.gL=.7;P.sx+=.09;break;
 case'push':{const y=Math.min(-.2*L,.76-(D.sh+P.drop)-.02);P.sx+=.16;hand(P,D,-1,y,.3*L,-.1,.12);hand(P,D,1,y,.3*L,-.1,.12);P.sy*=.3;P.gR=P.gL=1;break}
 default:hand(P,D,-1,-.32*L+b,.33*L,.06,-.16);hand(P,D,1,-.32*L+b,.33*L,.06,-.16);P.gR=P.gL=.35;P.sx-=.07;P.sy*=.4}}      // both hands under a load held in front
// a ladder: a hand and the opposite foot stay on their rungs while the body rises past them, then reach for the next pair
function climb(P,D,q){const R=S.RUNG*2,f=x=>x-Math.floor(x),L=(D.a1+D.a2)/.52,G=(D.l1+D.l2)/.78,H=.74;
 const lim=(u,hi,lo,z,lift)=>u<H?[mix(hi,lo,u/H),z]:(u=sm((u-H)/(1-H)),[mix(lo,hi,u),z-lift*Math.sin(u*PI)]);
 const u=f(q.y/R),v=f(u+.5),z=S.LADDER;let h=lim(u,.36*L,-.06*L,z,.1);hand(P,D,-1,h[0],h[1],-.02,-.14);h=lim(v,.36*L,-.06*L,z,.1);hand(P,D,1,h[0],h[1],-.02,-.14);
 const g=(D.l1+D.l2),leg=u=>{const w=lim(u,-g+.44*Math.min(1,G),-g*.985,.2*Math.min(1,G),.1);return ik(D.l1,D.l2,w[0],w[1],1)};
 let k=leg(v);P.tR=k[0];P.kR=k[1];k=leg(u);P.tL=k[0];P.kL=k[1];flat(P);P.sx=.06;P.sy=(u<.5?1:-1)*.04;P.hx=-.22;P.gR=P.gL=1;P.drop=0;
 // with a load on the shoulder the right hand stays on it
 if(q.load==='hod')hand(P,D,-1,-.27*L,.2*L,-.02,-.05);else if(q.load==='shoulder'||q.load==='shoulders')hand(P,D,-1,.06*L,.3*L,.02,-.1)}
// most people rest wherever they stop, so without a seat (a.seat, its height) they sit on the ground, knees up
function ground0(P,D,q){const G=(D.l1+D.l2)/.8,t=q.t+(q.id%89)*.37,h=.13*G;P.drop=h-D.hip;
 const v=(q.id>>>5)%3,leg=z=>ik(D.l1,D.l2,D.an-h,z*G,1);let k=leg(.57);P.tR=k[0];P.kR=k[1];k=leg(v===0?.75:.6);P.tL=k[0];P.kL=k[1];flat(P);
 P.sx=.3+Math.sin(t*1.7)*.008;P.hx=-.2;P.gR=P.gL=-.1;
 // hands round the shins, or one arm behind as a prop
 const ky=h+D.l1*-Math.cos(P.tR),kz=D.l1*-Math.sin(P.tR),sy=h+(D.sh-D.hip)*Math.cos(.3),sz=(D.sh-D.hip)*Math.sin(.3),put=s=>{hand(P,D,s,ky-.06*G-sy,kz+.1*G-sz,.05,-.1);if(s<0)P.aR-=P.sx;else P.aL-=P.sx};
 put(-1);if(v===0){P.aL=.62;P.eL=-.08;P.oL=.12;P.yL=0}else put(1);
 if(q.talk){const g=Math.max(0,Math.sin(t*1.1));P.aR-=g*.35;P.eR-=g*.7}}
function sit(P,D,q){if(!q.seat)return ground0(P,D,q);const top=Math.min(q.seat,D.hip),t=q.t+(q.id%89)*.37;P.drop=top-D.hip;
 // shins upright: the knee is where the shin puts it, the thigh runs to it; short legs dangle
 const up=Math.asin(cl((D.kn-top)/D.l1,-.45,.5));P.tR=P.tL=-(PI/2+up);P.kR=P.kL=PI/2+up;P.fR=P.fL=0;
 if((q.id>>>5)%3===0){P.kR-=.22;P.kL+=.12;P.fR=.22;P.fL=.1}                                                  // one foot out
 const y=-(D.sh-D.hip)+.06;P.gR=P.gL=-.25;P.sx=.07+Math.sin(t*1.7)*.008;hand(P,D,-1,y,.26,.12,-.06);hand(P,D,1,y,.26,.12,-.06);
 if(q.talk){const g=Math.max(0,Math.sin(t*1.1));P.aL-=g*.35;P.eL-=g*.7}}
function work(P,D,q){const b=q.beat,w=sm((b+1)/2),L=(D.a1+D.a2)/.52;let y;P.gL=1;P.gR=.9;
 switch(q.work){
 case'pick':squat(P,D,mix(.12,.6,w),.16);P.sx=mix(-.12,.5,w);y=mix(.4,-.3,w)*L;hand(P,D,1,y,mix(.2,.44,w)*L,.24,-.15);hand(P,D,-1,y-.08*L,mix(.24,.4,w)*L,.42,-.15);P.hx=-P.sx*.5;break;
 case'axe':squat(P,D,.35,.2);P.sx=mix(.02,.26,w);P.sy=mix(.62,-.3,w);y=mix(.12,-.2,w)*L;hand(P,D,1,y,mix(.26,.46,w)*L,.2,-.12);hand(P,D,-1,y-.06*L,mix(.3,.42,w)*L,.5,-.12);P.hy=-P.sy*.35;P.hx=-.1;break;
 case'reap':squat(P,D,.85,.24);P.sx=.78;P.sy=b*.32;hand(P,D,1,-.42*L,.24*L,.35+b*.25,.1);hand(P,D,-1,-.4*L,.3*L,.2,-.1);P.hx=-.45;break;
 case'knead':squat(P,D,.16,.12);P.sx=mix(.12,.32,w);hand(P,D,1,mix(-.28,-.34,w)*L,mix(.26,.42,w)*L,.18,-.1);hand(P,D,-1,mix(-.3,-.33,w)*L,mix(.27,.4,w)*L,.18,-.1);P.hx=.06;P.gR=P.gL=.3;break;
 case'saw':squat(P,D,.3,.2);P.sx=.18+w*.12;y=mix(.02,-.32,w)*L;hand(P,D,1,y,.38*L,.2,-.12);hand(P,D,-1,y-.05*L,.37*L,.32,-.12);break;
 case'tamp':squat(P,D,mix(.7,1.05,w),.2);P.sx=.62;hand(P,D,1,mix(-.2,-.44,w)*L,.3*L,.25,-.1);hand(P,D,-1,-.4*L,.28*L,.1,0);P.hx=-.3;break;
 // the brick goes where the wall is: high courses are reached for, low ones are crouched to
 case'place':{const lo=cl((.75-q.u)/.6,0,1);squat(P,D,lo*1.25+.08,.12);P.sx=lo*.55+.05;const ty=q.u-(D.sh+P.drop)*(1-lo*.12);hand(P,D,1,cl(ty,-.48,.44)*L+Math.sin(q.t*6.2)*.015,.4*L,.12,-.12);hand(P,D,-1,-.3*L,.26*L,.34,-.1);P.hx=cl(-ty*.5,-.35,.25);P.gL=.5;P.gR=.6;break}
 // mallet: the left hand strikes, the right one steadies the stone
 default:squat(P,D,.2,.16);P.sx=mix(.16,.27,w);hand(P,D,1,mix(.1,-.27,w)*L,mix(.24,.4,w)*L,.2,-.08);hand(P,D,-1,-.33*L,.38*L,.3,-.1);P.hx=.12;P.gR=.35}}
S.solve=(q,D,P)=>{for(const k of KEYS)P[k]=0;
 if(q.k==='climb')climb(P,D,q);
 else if(q.k==='sit')sit(P,D,q);
 else if(q.k==='work')work(P,D,q);
 else if(q.k==='up'){idle(P,D,q);P.aR=P.aL=-2.55;P.oR=P.oL=.12;P.eR=P.eL=-.3;P.yR=P.yL=0;P.hx=-.25;P.sx=-.06}
 else{if(q.k==='walk')walk(P,D,q);else idle(P,D,q);if(q.load)loadArms(P,D,q)}
 // a staff, spear, hoe or lantern pole is planted beside the right foot (its place is fixed when the figure is built), so that hand stays on it
 if(q.hold&&q.k!=='climb'){P.aR=-.5;P.eR=-1.15;P.oR=0;P.yR=0;P.gR=1;if(q.k==='sit')P.aR=-.85}
 return P};
// ---- skinned figures
S.measure=C=>{const b=C.b,g=C.root.parent?C.root.parent.scale.x||1:1,k=C.root.scale.x*g,at=(n)=>{let y=0,x=0;for(let o=b[n];o&&o!==C.root;o=o.parent){const r=o===b.C_Hips&&C.cpY!=null?C.cpY:o.position.y;y+=r;x+=o.position.x}return[x*k,y*k]},len=n=>b[n].position.length()*k;
 const sh=at('L_UpperArm'),hip=at('L_UpperLeg');return{sh:sh[1],sx:sh[0],hip:hip[1],kn:at('L_LowerLeg')[1],an:at('L_Foot')[1],a1:len('L_LowerArm'),a2:len('L_Hand')+.05*k,l1:len('L_LowerLeg'),l2:len('L_Foot'),k}};
let V=null;
function arm(up,lo,sw,out,el,yaw,s){const th=-s*1.3+s*out;up.quaternion.setFromAxisAngle(V.y,-s*yaw).multiply(V.q.setFromAxisAngle(V.x,sw)).multiply(V.r.setFromAxisAngle(V.z,th));lo.quaternion.setFromAxisAngle(V.a.set(Math.cos(th),-Math.sin(th),0),el)}
const FING=['Index','Middle','Ring','Little'];
function grip(C,c,s,g){if(Math.abs(g-c[s])<.02)return;c[s]=g;const L=c['f'+s]||(c['f'+s]=FING.map(f=>[1,2,3].map(i=>C.b[s+'_'+f+i])));for(const f of L)for(let i=0;i<3;i++)if(f[i])f[i].rotation.z=(s==='L'?-1:1)*(.32+i*.1+g*(i?.95:.75))}
S.apply=(C,a,dt)=>{const b=C.b;if(!V)V={x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1),a:new THREE.Vector3,q:new THREE.Quaternion,r:new THREE.Quaternion};
 if(!C.cp){C.cpY=b.C_Hips.position.y;C.cp={P:S.blank(),F:S.blank(),q:{},key:'',f:1,D:null,g:0,R:0,L:0}}
 const c=C.cp,gs=C.root.parent?C.root.parent.scale.x||1:1;if(!c.D||c.g!==gs){c.g=gs;c.D=S.measure(C)}
 const q=S.state(a,c.q),D=c.D,P=c.P;q.hold=C.hold?1:0;const key=S.keyOf(q);
 if(key!==c.key){if(c.key){for(const k of KEYS)c.F[k]=P[k];c.f=0}c.key=key}
 S.solve(q,D,P);if(c.f<1){c.f=Math.min(1,c.f+(dt||.016)/S.FADE);const e=sm(c.f);for(const k of KEYS)P[k]=mix(c.F[k],P[k],e)}
 arm(b.R_UpperArm,b.R_LowerArm,P.aR,P.oR,P.eR,P.yR,-1);arm(b.L_UpperArm,b.L_LowerArm,P.aL,P.oL,P.eL,P.yL,1);
 b.R_UpperLeg.rotation.x=P.tR;b.L_UpperLeg.rotation.x=P.tL;b.R_LowerLeg.rotation.x=P.kR;b.L_LowerLeg.rotation.x=P.kL;if(b.R_Foot){b.R_Foot.rotation.x=P.fR;b.L_Foot.rotation.x=P.fL}
 grip(C,c,'R',P.gR);grip(C,c,'L',P.gL);
 b.C_Hips.rotation.set(0,P.hy,0);b.C_Hips.position.y=C.cpY+P.drop/D.k;
 const st=(C.stoop||0)*(q.k==='sit'||q.k==='climb'?.5:1);b.C_Spine.rotation.set(st+P.sx*.55,P.sy*.5,P.sz);if(b.C_Chest)b.C_Chest.rotation.set(P.sx*.45,P.sy*.5,0);
 // pose() moves the whole group for the old figure (a hop while walking, .36 m down to sit); this one keeps its feet on the ground instead
 if(a.g)C.root.position.y=(a.y-a.g.position.y)/gs;
 return P};
return S})();
if(typeof window!=='undefined')window.__charpose=CPOSE;
if(typeof module!=='undefined')module.exports=CPOSE;
