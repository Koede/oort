// ---------- Tidewrack 2: the cove shantytown, finished (modules/tidewrack2.js, 27 Nov 2026) ----------
// Builds on modules/shantytown.js (SHANTY, TW_Y, TW_PLOTS, twMerge, twMat, twT, twRng must already be declared above this file).
// Adds what the design (oort-design/shantytown.md sections 1, 3, 4, 6) asked for and v0.1 left out:
//   * every south-row shack turned to face the boardwalk (their doors faced the sea, so nobody could reach them)
//   * the seven named people (TW-01..07) plus a seeded resident per home shack, with day routines on the boardwalk, and talk dialogue
//   * shadow stalls you can actually buy from (prices 70..90 percent of official, no tithe; coin leaves the economy as a sink so coin stays conserved)
//   * ferry rides, true rumours built from real city state, sea-folk lines from the real wind and the Murmur
//   * boats on the water (ferry skiff, dinghies, the moored hulk shop, Corvin's night boat), net racks, pots, crates, tavern smoke, a lantern line, gulls
//   * the tavern shed as an enterable room (never the Red Lantern: design section 10)
// Procedural only (safe for the shareable build). Private build: set TW2.skin = (kind, group, shack) => {...} to add pack props.
// Everything is seeded from WORLD_SEED through twRng; no day numbers. Content rules of the design (section 6) hold: nobody under 18 near the Lantern.
(function(){
if(typeof SHANTY==='undefined'||typeof scene==='undefined')return;
const TW2={inited:0,t:0,people:{},boats:[],gulls:[],bag:{},sold:{},fx:{},drawn:{},skin:null,lantern:null,ride:0,q:{},favour:0,trust:0,storm:0};window.__TW2=TW2;
const PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),SEA=-12;
const R=n=>twRng('tw2.'+n);
const hour=()=>(typeof dayF==='number'?dayF:.5)*24;
const isNight=()=>typeof night==='number'?night>.5:(hour()>19||hour()<5);
const near=(x,z,d)=>typeof PL!=='undefined'&&Math.hypot(PL.x-x,PL.z-z)<d;
const T2_BASE={'rope coil':8,'fishing line':5,'net':14,'foreign tea':12,'pepper':10,'unsealed cloth':20,'spirits':16,'second-hand tools':25,'salvaged fittings':15,'odd curio':18,
  'fish stew':3,'rough cider':2,'ferry ride':10,'shell charm':4,'river map':15,'sea glass':3,'seed packet':6,'rare recipe':30,'seasonal rarity':22,'omen charm':8};
const rowOf=k=>{const n=+String(k.id).slice(1);return n%2===0?'S':'N'};                  // even plot index = south row (z 15.4); odd = north row (z 11.2)
const doorOf=k=>{const s=rowOf(k)==='S'?-1:1;return{x:k.x,z:k.z+s*(k.d/2+.05),nz:s}};   // door world position and outward normal (toward the boardwalk)
const twY=x=>{const a=Math.abs(x);return a>8.5?TW_Y:a<6.5?-11:TW_Y+(-11-TW_Y)*(8.5-a)/2};
// ---- merged-box mesh helper (uses shantytown.js's look helpers) ----
function merge2(q){const parts=[];for(const b of q){const geo=new THREE.BoxGeometry(b[0],b[1],b[2]).toNonIndexed();
    const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(b[7]||0,b[8]||0,b[9]||0,'YXZ'));m.setPosition(b[3],b[4],b[5]);geo.applyMatrix4(m);
    const n=geo.attributes.position.count,c=new THREE.Color(b[6]),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}
    geo.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push(geo)}
  let n=0;for(const p of parts)n+=p.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  for(const p of parts){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);col.set(p.attributes.color.array,o*3);uv.set(p.attributes.uv.array,o*2);o+=p.attributes.position.count;p.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
function mesh(q){twT();return new THREE.Mesh(merge2(q),twMat)}
// ---- boats: planked hull from merged boxes, pointed at both ends, bow at +z ----
function hull(q,L,B,col,trim){const N=9,dz=L/N;
  for(let i=0;i<N;i++){const z=-L/2+(i+.5)*dz,t=z/(L/2),pr=Math.sqrt(Math.max(0,1-t*t)),pr2=Math.sqrt(Math.max(0,1-Math.pow((z+dz)/(L/2),2))),hw=B/2*(.22+.78*pr),sheer=.22*t*t,ang=Math.atan2((pr2-pr)*B/2*.78,dz);
    q.push([hw*1.6,.07,dz*1.08,0,.08+sheer*.3,z,0x2e2620]);
    for(const s of[-1,1])for(let j=0;j<3;j++)q.push([.06,.17,dz*1.18,s*hw*(.68+.15*j),.14+.16*j+sheer,z,j===2?trim:col,0,-s*ang,s*.3])}
  q.push([.1,.12,L*.96,0,.02,0,0x2a221c]);for(const s of[-1,1])q.push([.1,.55,.14,0,.3,s*L*.47,col,s*.5,0,0]);
  for(let k=-1;k<=1;k++)q.push([B*.86,.05,.26,0,.36,k*L*.22,0x6a5238])}
function boat(L,B,col,trim,o){o=o||{};twT();const g=new THREE.Group(),q=[];hull(q,L,B,col,trim);
  if(o.mast){q.push([.09,3.2,.09,0,1.7,L*.12,0x4a3a28]);q.push([.07,.07,2.2,0,2.4,L*.12+.9,0x4a3a28,0,0,0])}
  if(o.lantern){q.push([.06,1.1,.06,0,.9,L*.46,0x3a2f26])}
  if(o.cabin){q.push([B*.8,.9,L*.32,0,.62,-L*.12,col]);q.push([B*.9,.08,L*.38,0,1.1,-L*.12,0x4a3f36]);q.push([.4,.6,.06,0,.6,-L*.12+L*.16,0x2b2018])}
  for(const s of[-1,1])if(o.oars!==0)q.push([.05,.05,2.0,s*B*.62,.5,-.1,0x7a5a3a,0,s*.9,s*.25]);
  g.add(mesh(q));if(o.lantern){const l=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),new THREE.MeshBasicMaterial({color:0xffc86a}));l.position.set(0,1.5,L*.46);g.add(l);g.userData.lamp=l}
  if(o.sail){const sg=new THREE.PlaneGeometry(1.8,2.6);sg.translate(0,0,0);const s=new THREE.Mesh(sg,new THREE.MeshLambertMaterial({color:0xe6dcc6,side:THREE.DoubleSide}));s.position.set(.05,2.2,L*.12-.9);s.rotation.y=PI/2;g.add(s)}
  return g}
// ---- little prop builders in shack-local coordinates (door +z); each returns boxes for twMerge ----
const TIM=0x5a4430,TIM2=0x4a3a28,ROPE=0xb09a6a;
function crates(q,x,z,n,r){for(let k=0;k<n;k++)q.push([.5,.42,.5,x+(k%2)*.52-.2,.21+Math.floor(k/2)*.43,z+(k%3)*.12,[0x7a5a3a,0x6a4c30,0x8a6a44][(r()*3)|0],0,r()*3,0])}
function barrel(q,x,z){q.push([.46,.62,.46,x,.31,z,0x5e4a36]);q.push([.5,.06,.5,x,.2,z,0x3a3a44]);q.push([.5,.06,.5,x,.45,z,0x3a3a44])}
function pots(q,x,z,r){for(let k=0;k<3;k++)q.push([.42,.34,.42,x+k*.5,.17,z+(r()-.5)*.3,0x8a7a4a,0,r()*3,0])}
function rack(q,x,z,len){for(const s of[-1,1])q.push([.1,2.1,.1,x+s*len/2,1.05,z,TIM2]);q.push([len,.08,.08,x,2.1,z,TIM2]);q.push([len*.92,.9,.03,x,1.6,z,0x6a7a68,0,0,.02]);   // two poles, a bar, a net draped
  for(let k=0;k<5;k++)q.push([.04,.34,.02,x-len/2+.4+k*(len-.8)/4,1.75,z+.06,0xa8b0b4])}                                      // drying fish on a line
function table(q,x,z,w,d){q.push([w,.08,d,x,.8,z,0x7a5a3a]);for(const sx of[-1,1])for(const sz of[-1,1])q.push([.08,.78,.08,x+sx*(w/2-.1),.39,z+sz*(d/2-.1),TIM2])}
function bench(q,x,z,w){q.push([w,.07,.3,x,.46,z,0x6a4c30]);for(const s of[-1,1])q.push([.07,.44,.26,x+s*(w/2-.1),.22,z,TIM2])}
function sign(text,w,h,col){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle=col||'#4a3a28';g.fillRect(0,0,256,96);g.strokeStyle='#c79a4b';g.lineWidth=5;g.strokeRect(4,4,248,88);
  g.fillStyle='#ecd9a8';g.font='bold 30px Georgia,serif';g.textAlign='center';g.textBaseline='middle';const lines=String(text).split('|');lines.forEach((s,i)=>g.fillText(s,128,48+(i-(lines.length-1)/2)*34));
  const t=new THREE.CanvasTexture(c);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide}));return m}
// ---- dress a built shack (a group in world space that mirrors the shack's rotation) ----
function dress(k){if(TW2.drawn[k.id]||!k.g||k.stage<k.doneDawns)return;const south=rowOf(k)==='S',G=new THREE.Group();G.position.set(k.x,TW_Y,k.z);G.rotation.y=south?PI:0;G.userData.k=k;
  const r=twRng('tw2.dress.'+k.id),q=[],w=k.w,d=k.d,sx=r()<.5?-1:1,cx=w/2-.32,pz=d/2+.3;        // porch props sit at the door-side corners (the boardwalk is only 1.6 m wide)
  barrel(q,-sx*cx,pz);if(r()<.65)crates(q,sx*cx,pz,1+((r()*2)|0),r);
  const by=d/2+1.0;                                                                         // backyard (south row only: the north row backs onto the cliff), in local coordinates 'behind' = -z
  if(south){switch(k.t){
   case'S3':rack(q,0,-by,Math.min(2.6,w+.8));pots(q,w/2+.5,-by+.3,r);q.push([.5,.3,.5,-w/2-.5,.15,-by+.2,ROPE,0,.5,0]);break;
   case'S4':crates(q,-w/2,-by,6,r);q.push([1.4,.18,1.0,w/2,.1,-by,0x3a4a52,0,.2,0]);break;
   case'S5':for(let j=0;j<4;j++)q.push([1.2,.07,.22,0,.1+j*.08,-by,0x7a6a54,0,j*.15,0]);q.push([.3,.7,.3,w/2,.35,-by,0x4a4a54]);break;
   case'S6':table(q,-.6,-by,1.5,.7);bench(q,-.6,-by-.65,1.5);bench(q,-.6,-by+.65,1.5);barrel(q,w/2+.4,-by);barrel(q,w/2+.9,-by+.1);break;
   case'S8':table(q,0,-by,1.8,.7);for(let j=0;j<8;j++)q.push([.16,.1,.16,-.7+j*.2,.9,-by+(r()-.5)*.3,[0xf0e8d8,0xe0a8a0,0xb0c8d0,0xd8c890][j%4],0,r()*3,0]);break;
   case'S9':q.push([w*1.1,.12,.9,0,2.1,-by,0xb89a52,.3,0,0]);for(const s2 of[-1,1])q.push([.08,1.5,.08,s2*w*.5,1.3,-by+.05,TIM2]);crates(q,0,-by,2,r);break;
   case'S11':q.push([.06,2.0,.06,0,1.0,-by,TIM2]);q.push([1.4,.05,.05,0,1.95,-by,TIM2]);for(let j=0;j<6;j++)q.push([.1,.22,.05,-.6+j*.24,1.7,-by,[0xd8c890,0x6aa8a0,0xc86a5a][j%3]]);break;
   case'S10':for(let j=0;j<3;j++){q.push([.5,.06,.5,-1.0+j*1.0,.42,-by,0x6a4c30]);q.push([.5,.5,.06,-1.0+j*1.0,.7,-by-.24,0x6a4c30])}break;
   default:if(k.home)q.push([.9,.1,.5,0,.3,-by,0x6a4c30,0,.3,0]);if(r()<.5)pots(q,-.6,-by,r);break}}
  else{if(k.t==='S6')bench(q,0,d/2+.45,Math.min(1.8,w-.6));if(k.t==='S8')for(let j=0;j<6;j++)q.push([.16,.1,.16,-.5+j*.2,.9,d/2+.18,[0xf0e8d8,0xe0a8a0,0xb0c8d0,0xd8c890][j%4],0,r()*3,0]);
   if(k.t==='S7')for(let j=0;j<4;j++)q.push([.9,.06,.3,0,-.1-j*.35,d/2+.5,0x6a5238])}
  G.add(mesh(q));
  if(k.t==='S6'){const s=sign('The Wet|Anchor',1.1,.5);s.position.set(sx*.35,2.55,d/2+.4);G.add(s)}
  if(k.t==='S4'){const s=sign('Salt-Free|Goods',1.0,.46,'#2e3a44');s.position.set(-sx*.35,2.5,d/2+.36);G.add(s)}
  if(k.t==='S10'){const s=sign("Marrow's|Boarding House",1.4,.55,'#3a1f26');s.position.set(0,3.0,d/2+.25);G.add(s)}
  if(k.t==='S3'){const s=sign('Rope & Net',.9,.34);s.position.set(0,2.4,d/2+.36);G.add(s)}
  if(k.t==='S5'){const s=sign('No Questions',1.0,.34,'#3a3a2e');s.position.set(0,2.4,d/2+.36);G.add(s)}
  if(k.t==='S7'){const s=sign("Ferry|1 shell",.9,.46);s.position.set(0,2.45,d/2+.36);G.add(s)}
  if(TW2.skin)try{TW2.skin(k.t,G,k)}catch(e){}
  scene.add(G);TW2.drawn[k.id]=G;
  // the boat that belongs to this shack
  if(k.t==='S7'&&south){const b=boat(4.6,1.6,0x6a4a34,0x9c4d3a,{lantern:1});b.position.set(k.x,SEA+.02,k.z+4.4);b.rotation.y=PI/2;scene.add(b);TW2.boats.push({g:b,ph:r()*6,kind:'ferry',x:k.x,z:k.z+4.4,k})}
  else if(k.t==='S7'){const b=boat(4.6,1.6,0x6a4a34,0x9c4d3a,{lantern:1});const bx=clamp(k.x,-27,27),bz=19.2;b.position.set(Math.abs(bx)<9?(bx<0?-10:10):bx,SEA+.02,bz);b.rotation.y=PI/2;scene.add(b);TW2.boats.push({g:b,ph:r()*6,kind:'ferry',x:b.position.x,z:bz,k})}
  else if(south&&(k.t==='S3'||k.t==='S1')&&r()<.5){const b=boat(3.2,1.2,0x5a4a3a,[0x3f5f6b,0x9c4d3a,0xb89a52][(r()*3)|0],{});b.position.set(k.x+(r()-.5)*1.5,SEA+.02,k.z+3.6);b.rotation.y=PI/2+(r()-.5)*.3;scene.add(b);TW2.boats.push({g:b,ph:r()*6,kind:'dinghy',x:b.position.x,z:b.position.z,k})}
  return G}
// ---- the moored hulk shop, the lantern line, and gulls ----
function hulk(){if(TW2.hulk||SHANTY.shacks.length<8)return;const b=boat(9,3.0,0x4a3f36,0x6a4a34,{cabin:1,mast:1});const west=twRng('tw2.hulk')()<.5?-1:1;b.position.set(west*21.5,SEA+.1,22);b.rotation.y=PI/2+.06;b.rotation.z=.05;scene.add(b);
  const s=sign('The Drowned|Gull',1.5,.6,'#3a2a24');s.position.set(0,2.2,-.4);s.rotation.y=PI/2;b.add(s);TW2.hulk={g:b,ph:1.3,kind:'hulk',x:b.position.x,z:22};TW2.boats.push(TW2.hulk)}
function lanternLine(){if(TW2.ll||!SHANTY.inited)return;const rope=[],bulbs=[];
  for(const[x0,x1]of[[-30,-8],[12.6,31]]){let prev=null;for(let x=x0+2;x<x1;x+=6){if(prev!=null){for(let i=0;i<=6;i++){const u=i/6,xx=prev+(x-prev)*u,yy=TW_Y+1.75-Math.sin(u*PI)*.35;rope.push([(x-prev)/6+.05,.03,.03,xx,yy,12.2,0x3a3226]);if(i%2===1&&i<6)bulbs.push([xx,yy-.16])}}prev=x}}
  const g=new THREE.Group();g.add(mesh(rope));const bm=new THREE.MeshBasicMaterial({color:0xffc86a}),bg=new THREE.SphereGeometry(.09,6,5),im=new THREE.InstancedMesh(bg,bm,bulbs.length||1),m=new THREE.Matrix4();
  bulbs.forEach((b,i)=>{m.setPosition(b[0],b[1],12.2);im.setMatrixAt(i,m)});im.count=bulbs.length;g.add(im);TW2.ll={g,im};scene.add(g)}
function gulls(){if(TW2.gulls.length||!SHANTY.inited)return;const r=R('gulls');
  for(let i=0;i<5;i++){const g=new THREE.Group(),q=[[.34,.2,.5,0,0,0,0xf2f0ea],[.14,.14,.2,0,.14,.3,0xf2f0ea],[.06,.04,.12,0,.12,.46,0xd8a040]],body=mesh(q);g.add(body);
    const wings=[];for(const s of[-1,1]){const w=mesh([[.6,.03,.22,s*.32,0,0,0xe8e6e0]]);w.position.set(0,.08,0);g.add(w);wings.push(w)}
    const x=(r()<.5?-1:1)*(10+r()*18),px=Math.round((x-(-30))/6)*6-30+2;const o={g,wings,home:{x:px,y:TW_Y+1.2,z:12.2},st:'perch',t:r()*20,ph:r()*6,a:0,off:i};g.position.set(o.home.x,o.home.y,o.home.z);scene.add(g);TW2.gulls.push(o)}}
// ---- people ----
const NAMES={W:'TW-01',I:'TW-02',D:'TW-03',S:'TW-04',C:'TW-05',N:'TW-06',T:'TW-07'};
const ROLE={ // type of shack that brings them in, who, how they spend the day
  S1:{id:'TW-04',name:'Old Sprat',job:'net-mender',home:'S1',anim:'mend',shift:[7,18],stay:'door'},
  S7:{id:'TW-01',name:'Pell Ottersby',job:'ferryman',home:'S7',anim:'ferry',shift:[6.5,19.5],stay:'boat'},
  S5:{id:'TW-03',name:'Dunmow the Fence',job:'fence',home:'S5',anim:'stand',shift:[6,11,16,21],stay:'door'},
  S4:{id:'TW-05',name:'Corvin Tallow',job:'smuggler skipper',home:'S4',anim:'stand',shift:[19,29],stay:'door'},
  S11:{id:'TW-06',name:'Sister Wen',job:'charm-seller',home:'S11',anim:'sit',shift:[10,15],stay:'door'},
  S10:{id:'TW-02',name:'Madam Ysolde Marrow',job:'keeper of the Red Lantern',home:'S10',anim:'stand',shift:[15,27],stay:'door'}};
const LINES={
  'TW-01':['Mind the oar, friend. A shell takes you across the cove, and the water is no wetter on the way.','The tide has manners if you let it.'],
  'TW-03':['I buy what you have and I sell what I have. Nobody asked where either came from.','Tools, fittings, odd bits. If it fell off something, it is probably here.'],
  'TW-04':['Seventy years of nets and the knots still surprise me.','Folk say I can read the water. I read my knees. They are never wrong.'],
  'TW-05':['I am only ever here at night. The tide and I have an understanding.','Cargo is cargo. Some of it is even legal.'],
  'TW-06':['Every charm blessed by a seer. A seer who I will not name. Mostly because I forget.','Take a charm. One in twenty is true. I do not know which.'],
  'TW-07':['Messages, quick as you like! Two drips to the Market Ring, one if it is downhill.','Not for me, that one. I run messages, I do not run to the Lantern.']};
const EXTRA_LINES=['The sea takes what it likes. We take back what it leaves.','Quiet today. The gulls have all the news.','My roof leaks in three places and each one has a name.','Do not tell the wardens, but I like it down here better.','The stair is long. The company is short. I will take the company.'];
function seedNum(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mkFigure(id,name,opt){opt=opt||{};const s0=seed,n0=window.npcN;seed=(seedNum('tw2.fig.'+id)^((typeof WORLD_SEED!=='undefined'?WORLD_SEED:1)|0))|0;
  let a;try{a=person(opt.minor?'common':'common')}finally{seed=s0;window.npcN=n0}
  a.name=name;a.x=0;a.z=13;a.y=TW_Y;a.path=[];a.sp=1.5;a.ph=seedNum(id)%97/10;a.mv=0;a.face=PI;a.g.position.set(0,TW_Y,13);a.g.visible=false;if(opt.minor){a.kid=1;a.g.scale.multiplyScalar(.78);a.minor=1;a.age=15}
  scene.add(a.g);return a}
function person2(k,role,id,name,extra){if(TW2.people[id])return TW2.people[id];const a=mkFigure(id,name,{minor:role&&role.minor}),d=doorOf(k),P={a,id,name,role,k,home:{x:d.x,z:d.z+d.nz*.9},st:'in',tx:d.x,tz:d.z,t:0,act:{x:0,z:0,y:TW_Y,r:0,lab:'Talk to '+name,fn(){return talkTo(P)}},extra:!!extra,spot:null};
  P.act.r=0;acts.push(P.act);TW2.people[id]=P;a.x=P.home.x;a.z=P.home.z;return P}
function spawnFolks(){const S=SHANTY.shacks;
  for(const k of S){if(k.stage<k.doneDawns)continue;const role=ROLE[k.t];
    if(role&&!TW2.people[role.id])person2(k,role,role.id,role.name);
    else if(k.home&&k.t!=='S1'&&!TW2.people['X-'+k.id]){const r=twRng('tw2.res.'+k.id),nmx=(function(){const s0=seed;seed=seedNum('tw2.nm.'+k.id)|0;const n=nm();seed=s0;return n})();
      person2(k,{id:'X-'+k.id,name:nmx,job:['hand','net-hand','fisher','carter'][(r()*4)|0],anim:['mend','stand','sit','cast'][(r()*4)|0],shift:[7,17],stay:'door'},'X-'+k.id,nmx,1)}
    else if(k.home&&k.t==='S1'&&TW2.people['TW-04']&&TW2.people['TW-04'].k!==k&&!TW2.people['X-'+k.id]){const r=twRng('tw2.res.'+k.id);const s0=seed;seed=seedNum('tw2.nm.'+k.id)|0;const nmx=nm();seed=s0;
      person2(k,{id:'X-'+k.id,name:nmx,job:'fisher',anim:['mend','stand','sit','cast'][(r()*4)|0],shift:[7,17],stay:'door'},'X-'+k.id,nmx,1)}}
  if(!TW2.people['TW-07']&&S.length>=3&&SHANTY.ctx.quay){const k=S.find(q=>q.home&&q.stage>=q.doneDawns);if(k)person2(k,{id:'TW-07',name:'Tick',job:'message-runner',minor:1,anim:'run',shift:[8,17],stay:'door'},'TW-07','Tick')}}
// where a person wants to be this hour: returns {x,z,mode}
function want(P){const h=hour(),R=P.role,k=P.k,d=doorOf(k),front={x:d.x,z:d.z+d.nz*1.0};let on=false;const sh=R.shift;
  if(sh.length===4)on=(h>=sh[0]&&h<sh[1])||(h>=sh[2]&&h<sh[3]);else if(sh[1]>24)on=h>=sh[0]||h<sh[1]-24;else on=h>=sh[0]&&h<sh[1];
  if(SHANTY.raidDays>0&&R.job!=='ferryman'&&R.anim!=='run')on=false;
  if(!on){if(h>=19&&h<22.5&&!P.role.minor&&SHANTY.shacks.some(q=>q.t==='S6'&&q.stage>=q.doneDawns)&&(P.extra||P.id==='TW-04'||P.id==='TW-01')){const t=SHANTY.shacks.find(q=>q.t==='S6');const td=doorOf(t);return{x:td.x+(P.k.x>td.x?1:-1)*(.6+seedNum(P.id)%5*.35),z:td.z+td.nz*1.0,mode:'sit',face:td.nz>0?PI:0}}return{mode:'in'}}
  if(R.anim==='run'){const stops=[{x:-5,z:13},{x:0,z:1,stair:1},{x:front.x,z:front.z},{x:14,z:13},{x:0,z:1,stair:1}],ph=Math.abs(Math.floor(TW2.t/30)+(seedNum(P.id)%7))%5,tg=stops[ph]||stops[0];return{x:tg.x,z:tg.z,mode:'walk',stair:tg.stair}}
  if(R.anim==='ferry'){const b=TW2.boats.find(q=>q.kind==='ferry'&&q.k===k);if(b)return{x:front.x,z:front.z,mode:'stand',face:d.nz>0?PI:0}}
  const off=R.anim==='mend'?{x:1.0,z:0}:R.anim==='sit'?{x:-1.2,z:0}:{x:0,z:0};
  return{x:front.x+off.x,z:front.z+d.nz*.2,mode:R.anim==='sit'?'sit':R.anim==='mend'?'swing':R.anim==='cast'?'swing':'stand',face:d.nz>0?PI:0}}
// walking along the boardwalk lane z 13: out of the door to the lane, along it, in to the target
const stairPts=()=>{const H=typeof csH==='function'?csH:()=>null,h=(x,z,d)=>{const v=H(x,z);return v==null?d:v};return[[-6,13.4,-11],[-3,19,-11],[-.9,17.6,-11],[-.9,8.6,h(-.9,8.6,-7)],[-1.4,6.4,h(-1,6.4,-7.3)],[-10.6,6.1,h(-10.6,6.1,-3.7)],[-12.5,4.2,h(-12.5,4.2,-3.7)],[-10.6,2.4,h(-10.6,2.4,-3.9)],[-2.4,2.4,h(-2.4,2.4,-.4)],[0,1,0]]};
function route(P,x,z,stair){const a=P.a,pts=[];const lane=13+(seedNum(P.id)%5-2)*.12;
  if(stair||a.y>-9.9&&a.z<9||a.y>-9.9&&a.z<14&&a.x>-14&&a.x<1&&a.y>-9.5){const up=stairPts();if(stair){if(Math.abs(a.z-lane)>.5)pts.push([a.x,lane]);for(const u of up)pts.push(u);}else{for(const u of up.slice().reverse())pts.push(u);pts.push([-6,13.4]);pts.push([x,lane])}pts.push(stair?[x,z,0]:[x,z]);a.path=pts;return}
  if(Math.abs(a.z-lane)>.5)pts.push([a.x,lane]);
  if(Math.abs(x-a.x)>.4)pts.push([x,lane]);pts.push([x,z]);P.a.path=pts.map(p=>[p[0],p[1]])}
function stepP(P,dt){const a=P.a,w=want(P);
  if(w.mode==='in'){a.sit=0;a.swing=0;
    if(P.st!=='in'){const hd={x:P.home.x,z:P.home.z};if(Math.hypot(a.x-hd.x,a.z-hd.z)<.5||!a.g.visible){P.st='in';a.g.visible=false;a.path=[];P.act.r=0}else{if(!a.path.length)route(P,hd.x,hd.z);move(P,dt)}}
    else{a.g.visible=false;P.act.r=0}return}
  if(P.st==='in'){P.st='out';a.g.visible=true;a.x=P.home.x;a.z=P.home.z;a.y=twY(a.x)}
  const dx=w.x-a.x,dz=w.z-a.z;if(Math.hypot(dx,dz)>.6&&!a.path.length)route(P,w.x,w.z,w.stair);
  if(a.path.length){a.sit=0;a.swing=0;move(P,dt)}
  else{a.mv=0;a.sit=w.mode==='sit'?1:0;a.swing=w.mode==='swing'?1:0;if(w.face!=null&&!(a.talk>nowT)){a.face=w.face}}
  P.act.x=a.x;P.act.z=a.z;P.act.y=a.y;P.act.r=a.g.visible&&!P.talkLock?2.4:0}
function move(P,dt){const a=P.a,w=a.path[0];if(!w)return;const dx=w[0]-a.x,dz=w[1]-a.z,l=Math.hypot(dx,dz),s=(P.role.anim==='run'?3.4:1.5)*dt,wy=w[2];a.sp=P.role.anim==='run'?3.4:1.5;
  if(l<=s){a.x=w[0];a.z=w[1];a.path.shift();if(!a.path.length)a.mv=0}else{a.x+=dx/l*s;a.z+=dz/l*s;a.face=Math.atan2(dx,dz);a.mv=1;a.ph+=dt*a.sp*3.2}if(wy!=null)a.y+=(wy-a.y)*Math.min(1,s/Math.max(l,.01));else a.y=twY(a.x)}
// ---- talk and shops ----
const wind=()=>typeof GN!=='undefined'?GN.wind:.3,windWord=w=>w<.1?'dead still':w>.9?'blowing a gale':w<.35?'light':w<.6?'steady':'swift';
function rumour(){const pop=agents.length,r=[];
  if(typeof ST!=='undefined'){if(ST.bread<pop*2)r.push('The bakers are counting loaves one at a time. If you hear of grain, say so loudly.');else if(ST.bread>pop*8)r.push('Bread is piling up in the ovens. Someone will have to make friends with a pig.');
   if(ST.ashlar<80)r.push('The mason\'s yard is down to its last dressed stone. Walls will stop where they stand.');if(ST.beam<20)r.push('The sawpit is empty. Roofs will wait for timber.')}
  if(typeof GN!=='undefined'){const w=GN.wind;if(w<.1)r.push('The windmill has stood still for days. Folk are grinding by hand, and grumbling by mouth.');else if(w>.9)r.push('The mill has furled its sails against the gale. Flour will be late.')}
  if(typeof FI!=='undefined'&&FI.quay)r.push('Quay boats came in heavy this morning. The fishmonger will smile for an hour.');
  if(typeof omen!=='undefined'&&typeof STEP!=='undefined')r.push('The Murmur is '+STEP[step(omen.f)].toLowerCase()+'. The seers pretend to be surprised.');
  if(!r.length)r.push('Nothing. And the quiet is the interesting part.');return r[Math.floor(twRng('tw2.rum.'+(TW2.rumN=(TW2.rumN||0)+1))()*r.length)]}
function price(k,g){const base=T2_BASE[g.good]||10;return Math.max(1,Math.round(base*g.mult))}
function stockOf(k){return SHANTY.stock(k).map(g=>({g,left:g.qty-(TW2.sold[k.id+'|'+SHANTY.dawns+'|'+g.good]||0),p:price(k,g)}))}
const DRP=typeof DR==='number'?DR:10;
function afford(n){return typeof EC!=='undefined'&&EC&&EC.player.v>=n*DRP}
function spend(n,what){const fee=SHANTY.ctx.courtMode==='fee'?Math.round(n*(TW2.q.licence?.2:.1)):0;EC.player.v-=n*DRP;EC.hearth.v+=fee*DRP;EC.sunk+=(n-fee)*DRP;EC.led.push(`Day ${day}: ${what}, off-book at Tidewrack, ${n} dr`);if(EC.led.length>400)EC.led.splice(0,100)}
function buyHtml(k,g,p,F){if(typeof EC==='undefined'||!EC)return'The stallkeeper shrugs. Come back when you have a purse.';
  const key=k.id+'|'+SHANTY.dawns+'|'+g.good;if((g.qty-(TW2.sold[key]||0))<1)return'Sold out. Come back after dawn.';if(!afford(p))return`That is ${p} dr and your purse is short.`;
  spend(p,g.good);TW2.sold[key]=(TW2.sold[key]||0)+1;TW2.bag[g.good]=(TW2.bag[g.good]||0)+1;if(typeof OORT!=='undefined'&&OORT.post)OORT.post('shanty.bought',{good:g.good,price:p,shop:k.shop});
  const gd=g.good;if(gd==='fish stew'||gd==='rough cider')return`Warm, and it comes with talk. <i>${rumour()}</i>`;
  if(gd==='omen charm'){const n=TW2.bag['omen charm'];const t=twRng('tw2.charm.'+n)()<.05;return t?`The charm warms in your hand. <i>${typeof omen!=='undefined'&&typeof STEP!=='undefined'?'The Murmur is '+STEP[step(omen.f)].toLowerCase()+' and means it.':'Something is about to change.'}</i>`:'It does nothing. Loudly. Sister Wen says that is a good sign.'}
  if(gd==='river map')return'A hand-drawn map. The river runs where it always ran, and someone has marked a dry ledge at the cliff foot.';
  if(gd==='sea glass')return'Green and smooth. It makes a good pocket stone.';
  return`Wrapped in oilcloth. You tuck the ${gd} away.`}
function shopNodes(P,k,N){const pre=k.shop;N.sg={f:()=>`<b>${k.name}</b>. Your purse: ${typeof fmtC==='function'&&typeof EC!=='undefined'&&EC?fmtC(EC.player.v):'-'}.`,o:stockOf(k).filter(s=>s.g.good!=='ferry ride').map((s,i)=>[`${s.g.good} · ${s.p} dr${s.left<1?' (sold out)':''}`,'b'+i]).concat([['Back','m']])};
  stockOf(k).filter(s=>s.g.good!=='ferry ride').forEach((s,i)=>{N['b'+i]={f:()=>buyHtml(k,s.g,s.p),o:[['Buy another','b'+i],['Back to the goods','sg'],['Goodbye','bye']]}})}
function graph(P){const k=P.k,L=LINES[P.id]||EXTRA_LINES,r=twRng('tw2.line.'+P.id+'.'+Math.floor(TW2.t/40)),N={},line=()=>L[Math.floor(r()*L.length)];
  const closed=SHANTY.raidDays>0&&P.role.job!=='ferryman';
  if(closed)return{id:'TW:'+P.id,start:'m',nodes:{m:{s:`${P.name} keeps the shutter down. "Wardens are about. Come back when the tide turns."`}}};
  N.m={s:P.id==='TW-02'?SHANTY.dlg.madam.lines.first:line(),o:[]};const o=N.m.o;
  if(k.shop&&P.role.job!=='ferryman'&&stockOf(k).length){o.push(['Look at the goods','sg']);shopNodes(P,k,N)}
  if(P.id==='TW-01'){o.push(['Ride across the cove (1 shell)','ride']);N.ride={f:()=>ferryRide(P),o:[['Goodbye','bye']]}}
  if(P.id==='TW-04'){o.push(['What does the water say?','fore']);N.fore={s:`The wind is ${windWord(wind())} and the Murmur is ${typeof omen!=='undefined'&&typeof STEP!=='undefined'?STEP[step(omen.f)].toLowerCase():'quiet'}. My knees agree. Mostly.`,o:[['Back','m'],['Goodbye','bye']]}}
  if(P.id==='TW-02'){o.push(['A rumour (5 dr)','rum']);N.rum={f:()=>afford(5)?(spend(5,'a rumour'),`"${rumour()}"`):SHANTY.dlg.madam.lines.decline,o:[['Back','m'],['Goodbye','bye']]};
    o.push(['The wardens?','war']);N.war={s:SHANTY.dlg.madam.lines.wardens,o:[['Back','m'],['Goodbye','bye']]}}
  questNodes(P,N,o);
  if(P.id==='TW-03'){const items=Object.keys(TW2.bag).filter(g=>TW2.bag[g]>0&&g!=="seer's book");
    if(items.length){o.push(['Sell something (he pays 60%)','sell']);N.sell={f:()=>'"Show me. I do not ask where it came from."',o:items.slice(0,7).map((g,i)=>[`${g} x${TW2.bag[g]} · ${Math.round((T2_BASE[g]||10)*.6)} dr`,'s'+i]).concat([['Back','m']])};
      items.slice(0,7).forEach((g,i)=>{N['s'+i]={f:()=>{if(!(TW2.bag[g]>0))return'Nothing there.';TW2.bag[g]--;const n=Math.round((T2_BASE[g]||10)*.6);if(typeof EC!=='undefined'&&EC&&typeof pay==='function')pay(EC.hearth,EC.player,n*DRP,'sold to the Fence');return`"Done. ${n} drips, no questions."`},o:[['Sell another','sell'],['Goodbye','bye']]}})}}
  if(P.id==='TW-07')o.push(['The Red Lantern?','nl']),N.nl={s:'Not for me, that one. I run messages.',o:[['Back','m'],['Goodbye','bye']]};
  if(P.extra||P.id==='TW-03'||P.id==='TW-05'||P.id==='TW-06'){o.push(['Any news?','news']);N.news={s:rumour(),o:[['Back','m'],['Goodbye','bye']]}}
  o.push(['Goodbye','bye']);N.bye={s:P.id==='TW-02'?SHANTY.dlg.madam.lines.leave:'Mind the planks.'};return{id:'TW:'+P.id,start:'m',nodes:N}}
const Q=()=>TW2.q;
const payPlayer=(n,why)=>{if(typeof EC!=='undefined'&&EC&&typeof pay==='function')pay(EC.chest,EC.player,n*DRP,why,1)};
const qnote=t=>{if(typeof log==='function')log(t);qHud2()};
function qHud2(){let e=document.getElementById('twq');if(!e){const h=document.getElementById('hud');if(!h)return;e=document.createElement('div');e.id='twq';e.style.cssText='margin-top:6px;color:var(--brass);font-size:13.5px';h.appendChild(e)}
  const L=[];if(Q().q1&&Q().q1.s===1)L.push('A Quiet Word: '+(Q().q1.heard?'return to Madam Marrow':'listen at the Market Ring'));if(Q().q4&&Q().q4.s===1)L.push("The Boat in the Fog: bring the seer's book to a seer");if(Q().q5&&Q().q5.s===1)L.push('Lamp Oil: bring 10 dr of planks and oil to Old Sprat');e.innerHTML=L.join('<br>')}
function questNodes(P,N,o){const q=Q(),done=(id)=>q[id]&&q[id].s===2,open=(id)=>q[id]&&q[id].s===1,mk=(id)=>{q[id]=q[id]||{s:0}};
  if(P.id==='TW-02'){
    if(!q.q1){o.push(['Anything I can do for you?','q1']);N.q1={s:SHANTY_DLG.quests[0].text,o:[['I will listen at the Market Ring.','q1y'],['Not now.','m']]};N.q1y={f:()=>{q.q1={s:1};qnote('Quest: A Quiet Word. Listen at the Market Ring, then return to Madam Marrow.');return'"Ears open, mouth shut. Come back with a name."'}}}
    else if(open('q1')){o.push(['About that name...','q1d']);N.q1d={f:()=>{if(!q.q1.heard)return'"You have not been to the Ring yet, dear."';q.q1.s=2;TW2.favour++;payPlayer(40,'A Quiet Word');qnote('A Quiet Word complete. Reward: 40 drips and a favour.');return'"Ah. A stallkeeper called Orrin, shorting the weights. Here: forty, and a favour."'},o:[['Back','m']]}}
    if(done('q1')&&SHANTY.ctx.courtMode==='fee'&&!q.q3){o.push(['The wardens keep looking away...','q3']);N.q3={s:SHANTY_DLG.quests[2].text,o:[['Lie to the Steward.','q3a'],['Tell the Steward the truth.','q3b'],['Ask for a licence.','q3c']]};
      N.q3a={f:()=>{q.q3={s:2,c:'lie'};qnote('Looking the Other Way: done.');return'You smooth it over. The wardens go on not seeing. Madam Marrow sends tea.'}};
      N.q3b={f:()=>{q.q3={s:2,c:'truth'};SHANTY.raid(2);TW2.trust-=1;qnote('Looking the Other Way: the wardens raid for two days.');return'The Steward nods slowly. By morning there are wardens on the boards and every shutter is down.'}};
      N.q3c={f:()=>{q.q3={s:2,c:'licence'};q.licence=1;qnote('Tidewrack is licensed: stalls pay a larger fee, raids end.');return'A licence is drawn up. Stalls now pay the Crown openly, and nobody raids what is on the roll.'}}}}
  if(P.id==='TW-04'){
    if(SHANTY.shacks.length>=6&&!q.q2){o.push(['Any trouble down here?','q2']);N.q2={s:SHANTY_DLG.quests[1].text,o:[['Talk them down.','q2a'],['Pay them off (30 dr).','q2b'],['Fetch the wardens.','q2c']]};
      N.q2a={f:()=>{q.q2={s:2,c:'talk'};TW2.trust++;qnote('Protection Money: talked down.');return'You talk them down. It takes tea and a fair bit of patience. They leave quietly.'}};
      N.q2b={f:()=>{if(!afford(30))return'You are short of thirty drips.';spend(30,'protection money');q.q2={s:2,c:'pay'};qnote('Protection Money: paid off.');return'They take the coin and go. You are poorer and the boards are quiet.'}};
      N.q2c={f:()=>{q.q2={s:2,c:'wardens'};SHANTY.raid(2);TW2.trust-=1;qnote('Protection Money: wardens come.');return'Wardens march the crew off the boards. For two days every shutter stays down.'}}}
    if(TW2.storm&&!q.q5){o.push(['The storm took a lean-to?','q5']);N.q5={s:SHANTY_DLG.quests[4].text,o:[['I will bring planks and oil (10 dr).','q5y'],['Not now.','m']]};N.q5y={f:()=>{if(!afford(10))return'You are short of ten drips.';spend(10,'planks and lamp oil');q.q5={s:2};TW2.cheapFerry=1;qnote('Lamp Oil complete: ferry rides now cost 2 drips and Sprat tells you a rumour a day.');return'Sprat hammers a roof back on. "Cheap ferry for you now, and a rumour whenever you ask."'}}}
    if(TW2.cheapFerry)o.push(['A rumour, please (free)','q5r']),N.q5r={f:()=>{if(TW2.rumDay===day)return'"One a day. That is the rule."';TW2.rumDay=day;return`"${rumour()}"`},o:[['Back','m']]}}
  if(P.id==='TW-05'){
    if(!q.q4&&SHANTY.ctx.quay&&SHANTY.landings>=10){o.push(['What is in the hold?','q4']);N.q4={s:SHANTY_DLG.quests[3].text,o:[['I will take the book to the Seers.','q4y'],['Sell it to the Fence.','q4n'],['Not now.','m']]};
      N.q4y={f:()=>{q.q4={s:1};TW2.bag["seer's book"]=1;qnote("Quest: The Boat in the Fog. Bring the seer's book to a seer.");return'Corvin hands it over wrapped in oilcloth. "Do not read it on the stair."'}};
      N.q4n={f:()=>{q.q4={s:2,c:'sold'};payPlayer(80,'The Boat in the Fog');qnote('The Boat in the Fog: sold to the Fence for 80 drips.');return'The Fence counts out eighty drips. A seer somewhere sighs.'}}}}}
function talkTo(P){const a=P.a;a.path=[];a.mv=0;return gShow(a,graph(P),'m')}
function ferryRide(P){if(typeof EC==='undefined'||!EC)return'Pell squints at you. "No purse, no oar."';const fp=TW2.cheapFerry?2:10;if(!afford(fp))return`"A shell, friend. ${fp} drips and the oars are yours."`;
  spend(fp,'a ferry ride');const west=PL.x<0,tx=west?18:-18,tz=13.2;TW2.ride={t:1.6,tx,tz,y:TW_Y,from:west?'west':'east'};
  return`"Hold the gunwale." Pell rows you across the cove to the ${west?'east':'west'} run.`}
// ---- tavern shed as an enterable room (never the Red Lantern) ----
function tavernLots(){const out=[];for(const k of SHANTY.shacks){if(k.t!=='S6'||k.stage<k.doneDawns)continue;const d=doorOf(k);
  out.push({id:'TW-'+k.id,eid:'tw-tavern-'+k.id,name:'The Wet Anchor',kind:'hall',biz:'tavern',done:true,x:k.x,z:k.z,y:TW_Y,rot:d.nz>0?0:PI,rad:3,shape:[0,k.w/2+.95,k.d/2+.95],door:{x:d.x,z:d.z,nx:0,nz:d.nz,w:1.2}})}return out}
(window.__ENLOTS||(window.__ENLOTS=[])).push(tavernLots);
// ---- init, dawn, frame ----
function fix(){for(const k of SHANTY.shacks){if(!k.g||k.fix2)continue;k.fix2=1;if(rowOf(k)==='S')k.g.rotation.y=PI}}
function init(){if(TW2.inited||!SHANTY.inited)return;TW2.inited=1;fix();lanternLine();gulls()}
const tick=(dt)=>{dt=Math.max(0,dt||0);if(!SHANTY.inited)return;if(!TW2.inited)init();TW2.t+=dt;fix();
  const d=Math.hypot(PL.x-0,PL.z-14);const far=d>170;
  for(const k of SHANTY.shacks)if(!TW2.drawn[k.id])dress(k);
  hulk();
  if((TW2.sp=(TW2.sp||0)-dt)<=0){TW2.sp=2;spawnFolks()}
  for(const id in TW2.people){const P=TW2.people[id];if(far){P.a.g.visible=false;P.act.r=0;continue}stepP(P,Math.min(dt,.1));pose(P.a,dt)}
  // boats bob; ferry oars work; Corvin's boat comes in at night
  for(const b of TW2.boats){const t=TW2.t+b.ph;b.g.position.y=SEA+.02+Math.sin(t*1.1)*.05+(b.kind==='hulk'?.08:0);b.g.rotation.z=Math.sin(t*.9)*.025+(b.kind==='hulk'?.05:0);if(b.g.userData.lamp)b.g.userData.lamp.visible=isNight()||hour()<6}
  corvin(dt);questTick(dt);warden(dt);
  // lantern line and window lamps at night
  if(TW2.ll)TW2.ll.im.visible=isNight()||hour()<6||hour()>18.5;
  // gulls perch on the line posts, flap off when you come close, and wheel back
  for(const o of TW2.gulls){const g=o.g;if(o.st==='perch'){g.position.set(o.home.x,o.home.y+Math.sin(TW2.t+o.ph)*.01,o.home.z);g.rotation.y=o.ph;for(const w of o.wings)w.rotation.z=.2;
      if(near(o.home.x,o.home.z,4.5)){o.st='fly';o.t=0;o.dx=Math.cos(o.ph)*.8;o.dz=-1}}
    else{o.t+=dt;const u=o.t;g.position.x+=o.dx*dt*3;g.position.z+=o.dz*dt*4;g.position.y+=Math.max(0,1.2-u*.4)*dt*2-u*.0;g.rotation.y=Math.atan2(o.dx,o.dz);const f=Math.sin(u*18)*.9;o.wings[0].rotation.z=f;o.wings[1].rotation.z=-f;
      if(u>7){o.st='perch';g.position.set(o.home.x,o.home.y,o.home.z)}}}
  // tavern chimney smoke
  if(typeof wsChip==='function'&&(TW2.sm=(TW2.sm||0)-dt)<=0){TW2.sm=1.1;for(const k of SHANTY.shacks)if(k.t==='S6'&&k.stage>=k.doneDawns&&near(k.x,k.z,45))wsChip(k.x+.6,TW_Y+3.4,k.z,0xb8b8b8,2,1.2)}
  // ferry ride: a quick fade-less hop (the camera follows the player)
  if(TW2.ride&&TW2.ride.t>0){const R2=TW2.ride;R2.t-=dt;if(R2.t<=0){PL.x=R2.tx;PL.z=R2.tz;PL.y=R2.y+.1;PL.vy=0;TW2.ride=0}}}
function questTick(dt){const q=Q();if(q.q1&&q.q1.s===1&&!q.q1.heard&&typeof BZC!=='undefined'&&near(BZC.x,BZC.z,22)){q.q1.heard=1;qnote('You overhear a stallkeeper boasting about his scales. Return to Madam Marrow.')}
  if(q.q4&&q.q4.s===1&&PL&&agents.some(a=>a.cls==='seer'&&Math.hypot(a.x-PL.x,a.z-PL.z)<3.5)){q.q4={s:2,c:'seers'};delete TW2.bag["seer's book"];payPlayer(60,'The Boat in the Fog');qnote("The Boat in the Fog complete: the Seers thank you. Reward: 60 drips.")}}
// raids: a warden paces the boards while SHANTY.raidDays > 0; shop shutters show a CLOSED board
function warden(dt){const on=SHANTY.raidDays>0;if(on&&!TW2.wd){const a=mkFigure('warden','Warden Hale'),P={a,id:'WD',name:'Warden Hale',role:{anim:'walk'},k:SHANTY.shacks[0]||{x:0,z:13,d:3,id:'W0'}};a.path=[];a.x=-9;a.z=13.1;a.y=TW_Y;a.g.visible=true;TW2.wd=P}
  const P=TW2.wd;if(P){P.a.g.visible=on;if(on){const a=P.a;if(!a.path.length){const nx=a.x<0?24:-24;a.path=[[nx,13.1]]}a.sp=1.3;const w=a.path[0],dx=w[0]-a.x,dz=w[1]-a.z,l=Math.hypot(dx,dz),s=1.3*dt;if(l<=s)a.path.shift();else{a.x+=dx/l*s;a.z+=dz/l*s;a.face=Math.atan2(dx,dz);a.mv=1;a.ph+=dt*4}a.y=twY(a.x);pose(a,dt)}}
  for(const k of SHANTY.shacks){if(!k.shop||k.stage<k.doneDawns)continue;if(on&&!k.closedSign&&TW2.drawn[k.id]){const sg=sign('CLOSED|by order',.8,.4,'#6e1f2a');const d=doorOf(k);sg.position.set(k.x,TW_Y+1.4,k.z+(d.nz>0?k.d/2+.2:-(k.d/2+.2)));sg.rotation.y=d.nz>0?0:PI;scene.add(sg);k.closedSign=sg}
    if(k.closedSign)k.closedSign.visible=on}}
// storms wash a lean-to away; it rebuilds over three dawns (shantytown.js dawn counts the stage back up)
function stormDawn(){const W=typeof OORT!=='undefined'&&OORT.weather;if(!W)return;const stormy=W.name==='storm'||W.rain>.7;if(!stormy)return;
  const ls=SHANTY.shacks.filter(k=>k.t==='S1'&&k.stage>=k.doneDawns);if(!ls.length)return;const r=twRng('tw2.storm.'+SHANTY.dawns);if(r()>.35)return;const k=ls[(r()*ls.length)|0];k.stage=0;if(k.g)k.g.visible=false;const G=TW2.drawn[k.id];if(G){scene.remove(G);delete TW2.drawn[k.id]}TW2.storm=1;if(typeof log==='function')log('A storm washed a lean-to off the Tidewrack boards. The folk will rebuild it.')}
function raidDawn(){const c=SHANTY.ctx;if((TW2.court||c.courtMode)!=='raid'||TW2.q.licence||SHANTY.raidDays>0){TW2.warn=0;return}
  if(TW2.warn){TW2.warn=0;SHANTY.raid(2+((twRng('tw2.raid.len.'+SHANTY.dawns)()*3)|0));if(typeof log==='function')log('Wardens swept the Tidewrack boards at dawn. Shutters are down.');return}
  if(SHANTY.shacks.length>=4&&twRng('tw2.raid.'+SHANTY.dawns)()<.06+.12*SHANTY.pressure()){TW2.warn=1;if(typeof log==='function')log('Madam Marrow: "We know the weather. Wardens are talking about the boards."')}}
let corv=null;
function corvin(dt){const k=SHANTY.shacks.find(q=>q.t==='S4'&&q.stage>=q.doneDawns);if(!k){return}
  if(!corv){const b=boat(5.2,1.9,0x2e3a44,0x6a4a34,{mast:1,lantern:1,sail:1,cabin:0});b.position.set(46,SEA+.02,19.6);b.rotation.y=PI/2;b.visible=false;scene.add(b);corv={g:b,u:0}}
  const h=hour(),here=h>=19.5||h<4.5,tx=30,u0=corv.g.position.x;
  const target=here?tx:46;corv.g.visible=Math.abs(corv.g.position.x-46)>.5||here;
  corv.g.position.x+=clamp(target-u0,-dt*2.2,dt*2.2);corv.g.position.y=SEA+.02+Math.sin(TW2.t*1.2)*.05;corv.g.rotation.z=Math.sin(TW2.t)*.03}
// ---- hooks ----
OORT.on('frame','tidewrack2',tick,{order:48});
OORT.sub('world.seeded',()=>{if(SHANTY.inited)init()});
OORT.on('dawn','tidewrack2',()=>{fix();stormDawn();raidDawn()},{order:47});
OORT.save.register('tidewrack2',{version:1,order:49,save:()=>({bag:TW2.bag,sold:TW2.sold,rumN:TW2.rumN|0,q:TW2.q,favour:TW2.favour,trust:TW2.trust,storm:TW2.storm,cheap:TW2.cheapFerry|0,rumDay:TW2.rumDay|0}),load:d=>{if(!d)return;TW2.bag=d.bag||{};TW2.sold=d.sold||{};TW2.rumN=d.rumN|0;TW2.q=d.q||{};TW2.favour=d.favour|0;TW2.trust=d.trust|0;TW2.storm=d.storm|0;TW2.cheapFerry=d.cheap|0;TW2.rumDay=d.rumDay|0}});
// patch: the Red Lantern's patrons walk the lane at y TW_Y (shantytown.js) and Tick is barred from the lantern door check there
TW2.skin=function(kind,G,k){if(typeof PK==='undefined'||!PK.ok||typeof pkGet!=='function'||typeof pkSize!=='function')return;const south=rowOf(k)==='S',w=k.w,d=k.d,z=south?-(d/2+1.0):d/2+.28,r=twRng('tw2.skin.'+k.id);
  const SACK=['decor.sack.1',.5],BAR=['mining.PP_Barrel_03',.75],CR=['slavic.EA03_Prop_Container_Crate_01a',.55],LAN=['mining.PP_Lantern_02_Yellow_Light_Iron',.55],CART=['mining.PP_Horse_Cart_Used_02',1.6];
  const by={S3:[SACK,SACK],S4:[BAR,CR,CR],S5:[CR,SACK],S6:[BAR,BAR],S7:[LAN],S8:[SACK],S9:south?[CART,SACK]:[SACK],S10:[LAN],S11:[SACK]},L=by[kind]||[SACK];
  L.forEach((it,i)=>{const x=(i-(L.length-1)/2)*Math.min(1.1,w/(L.length+.5))+(south?0:(i%2?.6:-.6));pkGet(it[0]).then(o=>{if(!o||k.removed)return;pkSize(o,it[1]);o.position.set(x,0,z+(it===CART?-.8:0));o.rotation.y=r()*6.28;G.add(o)}).catch(()=>{})})};
TW2.spawn=spawnFolks;TW2.route=route;TW2.move=move;TW2.want=want;TW2.rumour=rumour;TW2.stockOf=stockOf;TW2.doorOf=doorOf;TW2.boat=boat;TW2.talkTo=talkTo;TW2.graph=graph;
if(typeof module!=='undefined')module.exports={TW2};
})();
