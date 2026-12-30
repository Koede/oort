// node modules/charpose.test.js : the shared poses (charpose.js, issue #78) checked as numbers, for a grown body, a child and a long-legged elder.
const C=require('./charpose.js');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.error('FAIL',m)}};
const PI=Math.PI,B=C.BODY,scale=(b,k)=>Object.fromEntries(Object.entries(b).map(([q,v])=>[q,v*k]));
const bodies={grown:B,child:scale(B,.63),long:{...B,sh:1.434,hip:.99,kn:.572,a1:.276,a2:.327,l1:.418,l2:.467}};
// the sole-to-hip height of a leg, and the hand in the side plane [up, forward] from the shoulder (arm turned about x only)
const leg=(D,t,k)=>D.l1*Math.cos(t)+D.l2*Math.cos(t+k);
const hand=(D,a,e)=>[-(D.a1*Math.cos(a)+D.a2*Math.cos(a+e)),-(D.a1*Math.sin(a)+D.a2*Math.sin(a+e))];
const base={mv:0,ph:0,t:0,y:0,id:0,load:null,hold:0,old:0,kid:0,talk:0,seat:0,work:null,u:0,beat:0};
const states=[];
for(const load of[null,'hod','shoulder','shoulders','hands','push']){states.push({k:'walk',mv:1,load});states.push({k:'idle',load})}
for(const work of['pick','axe','reap','knead','saw','tamp','place','mallet'])states.push({k:'work',work,u:.9});
states.push({k:'climb'},{k:'climb',load:'hod'},{k:'sit',seat:.5},{k:'sit',seat:0},{k:'up'},{k:'idle',hold:1});
const P=C.blank();
for(const[bn,D]of Object.entries(bodies))for(const s of states){const tag=bn+' '+C.keyOf({...base,...s});let prev=null,jump=0,low=9,high=-9,fin=true,range=true,tpose=false;
 for(let i=0;i<240;i++){const t=i/60;C.solve({...base,...s,id:7,t,ph:t*7,y:t*.6,beat:Math.sin(t*1000/110)},D,P);
  for(const k of C.KEYS){if(!Number.isFinite(P[k]))fin=false;if(prev&&k!=='drop')jump=Math.max(jump,Math.abs(P[k]-prev[k]))}
  if(P.kR<-.01||P.kL<-.01||P.eR>.01||P.eL>.01||P.kR>2.6||P.eR<-2.9||P.eL<-2.9)range=false;
  // an arm straight out sideways is what the old climb and hod poses showed
  for(const[a,o,e]of[[P.aR,P.oR,P.eR],[P.aL,P.oL,P.eL]])if(o>.9&&Math.abs(e)<.5&&Math.abs(a)<1)tpose=true;
  const foot=D.l1+D.l2+P.drop-Math.max(leg(D,P.tR,P.kR),leg(D,P.tL,P.kL));low=Math.min(low,foot);high=Math.max(high,foot);prev={...P}}
 ok(fin,tag+': every angle is a number');ok(range,tag+': knees bend back, elbows bend forward');ok(!tpose,tag+': no arm sticks straight out');
 ok(jump<.75,tag+': no joint jumps between two frames ('+jump.toFixed(2)+' rad)');
 if(s.k==='walk'||s.k==='idle'||s.k==='work')ok(low>-.005&&high<.005,tag+': the lower foot stays on the ground ('+low.toFixed(3)+'..'+high.toFixed(3)+')')}
// walking: the leg that swings forward is the bent one, and opposite arm and leg go together
{let bent=0,straight=0,opp=0;for(let i=0;i<64;i++){const ph=i/64*2*PI;C.solve({...base,k:'walk',mv:1,ph},B,P);const fwd=Math.cos(ph)<0;if(fwd)bent=Math.max(bent,P.kR);else straight=Math.max(straight,P.kR);opp+=P.aR*(P.tR-P.tL)}
 ok(bent>.8&&straight<.1,'walk: the knee bends while the leg comes forward, not while it pushes');ok(opp<0,'walk: the right arm swings against the right leg')}
// climbing: while a hand holds a rung the rung does not move in the world, and it stays on the ladder's plane
{const D=B;let worst=0,reach=0,held=0;let last=null;for(let i=0;i<400;i++){const y=i*.003;C.solve({...base,k:'climb',y},D,P);const h=hand(D,P.aR,P.eR),u=(y/(C.RUNG*2))%1,w=h[0]+y;
  if(u<.72){held++;if(last!=null)worst=Math.max(worst,Math.abs(w-last));last=w;reach=Math.max(reach,Math.abs(h[1]-C.LADDER))}else last=null}
 ok(held>200&&worst<.004,'climb: a hand that holds a rung stays on it ('+worst.toFixed(4)+' m a step)');ok(reach<.02,'climb: hands are at the ladder')}
// sitting: hips on the seat, shins upright, hands above the thighs and not in them
for(const[bn,D]of Object.entries(bodies)){C.solve({...base,k:'sit',seat:.5,id:0},D,P);ok(Math.abs(D.hip+P.drop-Math.min(.5,D.hip))<1e-6,'sit '+bn+': hips at seat height');
 C.solve({...base,k:'sit',seat:.5,id:32},D,P);ok(Math.abs(P.tR+P.kR)<1e-6,'sit '+bn+': shins upright')}
for(const[bn,D]of Object.entries(bodies))for(const id of[0,32,64]){C.solve({...base,k:'sit',id},D,P);const h=D.hip+P.drop,f=t=>h-t;ok(h>.03&&h<.2,'ground '+bn+': hips on the ground');
 ok(Math.abs(f(leg(D,P.tR,P.kR))-D.an)<.01&&Math.abs(f(leg(D,P.tL,P.kL))-D.an)<.01,'ground '+bn+': feet on the ground')}
// a cart is held at the same height by everybody grown, a hod hand is in front of the right shoulder
for(const bn of['grown','long']){const D=bodies[bn];C.solve({...base,k:'walk',mv:1,load:'push',ph:0},D,P);const h=hand(D,P.aR,P.eR)[0]+D.sh+P.drop;ok(h>.6&&h<1.15,'push '+bn+': hands at the cart handles ('+h.toFixed(2)+' m)')}
C.solve({...base,k:'idle',load:'hod'},B,P);{const h=hand(B,P.aR,P.eR);ok(h[1]>.12&&h[0]<0&&P.gR===1,'hod: the right hand is closed in front of the body')}
// state(): the sim flags win in the right order
{const S=a=>C.keyOf(C.state(a)),c={visible:true};ok(S({climb:1,sit:1,mv:1})==='climb','state: climbing wins');ok(S({sit:1,seat:.5})==='sit'&&S({sit:1})==='sit.ground','state: sitting');ok(S({sit:1,mv:1})==='walk','state: walking off a seat');
 ok(S({mv:1,carry:c})==='walk.hands','state: carrying while walking');ok(S({swing:1,job:'farmer',st:'reap'})==='work.reap','state: reaping');ok(S({swing:1})==='work.mallet','state: any other work');ok(S({st:'place',bag:[{y:1}],y:0})==='work.place','state: laying a brick');ok(S({})==='idle','state: idle')}
console.log(bad?bad+' of '+n+' failed':'charpose: '+n+' checks passed');process.exit(bad?1:0);
