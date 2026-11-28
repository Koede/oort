// ---------- Tidewrack: the cove shantytown and dock (Design: oort-design/shantytown.md v0.1) ----------
// Global-closure style like fishing.js. Needs scene, THREE (and optionally day, dayF, OORT, log, fast) from the game closure.
// Procedural boxes only, so the shareable build needs nothing else. Pack skins: set SHANTY.skin[kind] = fn(group, shack) in the private build.
// Growth is state driven (SHANTY.setContext), seeded (SHANTY.seed), and never reads a day number as a trigger.
// Content rules (section 6 of the design): the Red Lantern is only implied. Patrons are adult figures who walk to a closed door.
// No nudity, no sexual content, no coercion, no minors near it. Young characters are barred by SHANTY.canEnter().
const TW_SEA=-12, TW_Y=-10.4;
const TW_PAD={x0:-7,x1:7,z0:12,z1:22};            // Quay pad: kept clear with a 3 m strip
const TW_PLOTS=(()=>{const a=[];                  // 10 west (x -30..-9), 8 east (x 9..27); lane z by row
  for(let i=0;i<10;i++)a.push({id:'W'+i,x:-10.5-i*2.1,z:i%2?11.2:15.4,side:-1,row:i%2});
  for(let i=0;i<8;i++)a.push({id:'E'+i,x:14.5+i*2.2,z:i%2?11.2:15.4,side:1,row:i%2});
  return a})();
const TW_TYPES={S1:{n:'Lean-to',home:1,w:2.6,d:2.4},S2:{n:'Stilt shack',home:1,w:3.2,d:3},S3:{n:'Net and rope shack',w:3,d:2.6,shop:'rope'},
  S4:{n:"Smugglers' store",w:3.4,d:3,shop:'smuggler'},S5:{n:"Fence's stall",w:2.8,d:2.4,shop:'fence'},S6:{n:'Tavern shed',w:3.8,d:3.2,shop:'tavern'},
  S7:{n:"Ferryman's shed",w:2.6,d:2.4,shop:'ferry'},S8:{n:'Curio table',w:2.4,d:2,shop:'curio'},S9:{n:"Traveller's wagon-boat",w:3.6,d:2.4,shop:'traveller'},
  S10:{n:'The Red Lantern',w:5,d:4,lantern:1},S11:{n:'Charm-seller',w:2.4,d:2.2,shop:'charm'}};
const TW_COL=[0x6b5a46,0x7a6650,0x5c4d3c,0x8a7458,0x4f5a5c,0x6a6256];
const TW_CAN=[0x9c4d3a,0x3f5f6b,0xb89a52,0x6b7f5a];

const SHANTY={inited:0,seed:0,plots:{},shacks:[],lanternBuilt:0,landings:0,figs:[],built:0,sinceLantern:0,lastRoll:null,
  ctx:{pop:0,quay:0,trade:0,tithe:0,wardenLax:0,stairTier:0,courtMode:'fee'},skin:{},raids:0,fee:0,leak:0};

function twRng(name){let s=(2166136261^(SHANTY.seed|0))>>>0;for(let i=0;i<name.length;i++){s^=name.charCodeAt(i);s=Math.imul(s,16777619)>>>0}
  return function(){s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const twStreams={};
function twR(name){return twStreams[name]||(twStreams[name]=twRng(name))}
const twClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function twPost(t,p){if(typeof OORT!=='undefined'&&OORT.post){try{OORT.post(t,p)}catch(e){}}}
function twLog(s){if(typeof log==='function'&&!(typeof fast!=='undefined'&&fast)){try{log(s)}catch(e){}}}

// ---- state: pressure and the dawn roll ----
SHANTY.setContext=function(c){Object.assign(SHANTY.ctx,c||{})};
SHANTY.pressure=function(){const c=SHANTY.ctx;
  return twClamp(.3*Math.min(1,c.pop/200)+.25*(c.quay?1:0)+.2*Math.min(1,c.trade)+.15*Math.min(1,c.tithe)+.1*Math.min(1,c.wardenLax),0,1)};
SHANTY.canEnter=function(person){return !(person&&(person.age<18||person.minor))};   // the Lantern door check
SHANTY.freePlots=function(){return TW_PLOTS.filter(p=>!SHANTY.plots[p.id])};
function twScore(p){let s=0;const dx=Math.abs(p.x),near=1-Math.min(1,(dx-8)/22);s+=near*2;
  for(const k of SHANTY.shacks){const d=Math.hypot(k.x-p.x,k.z-p.z);if(d<4.5)s+=1.2}
  s+=twR('shanty.plots.jit')()*1.5;return s}
function twPickType(){const have={},R=twR('shanty.type');
  for(const k of SHANTY.shacks)have[k.t]=(have[k.t]||0)+1;
  const w={S1:3,S2:2,S3:2,S4:1.2,S5:1,S6:1,S7:have.S7?0:1.4,S8:1,S9:1,S11:.8};
  for(const t in w)if(have[t])w[t]/=1+have[t]*.6;
  if(!SHANTY.shacks.length)return 'S1';
  let tot=0;for(const t in w)tot+=w[t];let r=R()*tot;for(const t in w){r-=w[t];if(r<=0)return t}return 'S1'}
function twLanternEligible(){return !SHANTY.lanternBuilt&&SHANTY.ctx.pop>=150&&SHANTY.shacks.length>=6&&SHANTY.landings>=10}

SHANTY.addShack=function(type,plot){const p=plot||SHANTY.freePlots().sort((a,b)=>twScore(b)-twScore(a))[0];
  if(!p)return null;const T=TW_TYPES[type],R=twR('shanty.look.'+p.id);
  const k={id:p.id,t:type,x:p.x,z:p.z,side:p.side,w:T.w,d:T.d,col:TW_COL[Math.floor(R()*TW_COL.length)],can:TW_CAN[Math.floor(R()*TW_CAN.length)],
    stage:0,doneDawns:3,shop:T.shop||null,home:!!T.home,lantern:!!T.lantern,name:T.n};
  SHANTY.plots[p.id]=k;SHANTY.shacks.push(k);SHANTY.built++;if(T.lantern)SHANTY.lanternBuilt=1;
  if(SHANTY.inited)twMesh(k);twPost('shanty.started',{id:k.id,type:type,name:k.name});return k};

// the dawn roll. Call from OORT.on('dawn'). Returns what happened (for tests).
SHANTY.dawn=function(){const c=SHANTY.ctx,P=SHANTY.pressure(),out={P:P,built:null};SHANTY.dawns++;
  for(const k of SHANTY.shacks)if(k.stage<k.doneDawns){k.stage++;if(k.stage>=k.doneDawns){twPost('shanty.built',{id:k.id,type:k.t,name:k.name});
    if(k.lantern)twLog('A red lantern is lit at the end of the west boardwalk.')}twRefresh(k)}
  SHANTY.fee=c.courtMode==='fee'?SHANTY.shacks.filter(k=>k.stage>=k.doneDawns&&!k.home).length:0;
  SHANTY.leak=Math.round(c.tithe*.04*P*100)/100;
  if(SHANTY.raidDays>0){SHANTY.raidDays--;out.raid=1;return out}
  if(SHANTY.freePlots().length===0)return out;
  if(c.pop<60&&!SHANTY.shacks.length)return out;
  if(!c.quay&&SHANTY.shacks.length>=1)return out;                    // before the Quay: only the net-mender's lean-to
  SHANTY.sinceLantern++;
  const R=twR('shanty.dawn'),roll=R(),p=twClamp(P*P*.45,0,.35);
  const stall=SHANTY.sinceStall>=10&&P>=.5;SHANTY.sinceStall=(SHANTY.sinceStall||0)+1;
  out.roll=roll;out.p=p;
  if(twLanternEligible()){const forced=SHANTY.shacks.length>=14;
    if(forced||R()<.12){const k=SHANTY.addShack('S10',TW_PLOTS.find(q=>q.id==='W9'&&!SHANTY.plots[q.id])||null);
      if(k){out.built=k.t;SHANTY.sinceStall=0;SHANTY.lastRoll=out;return out}}}
  if(roll<p||stall){const k=SHANTY.addShack(twPickType());if(k){out.built=k.t;SHANTY.sinceStall=0}}
  SHANTY.lastRoll=out;return out};

SHANTY.landed=function(){SHANTY.landings++};                           // call from the fish.landed hook
SHANTY.raid=function(days){SHANTY.raidDays=days||3;SHANTY.raids++;twPost('shanty.raid',{days:SHANTY.raidDays})};

// ---- meshes (procedural) ----
let twG=null;
// boxes are collected per group and merged into ONE vertex-coloured mesh (draw-call budget: one mesh per shack, not 15)
function twBox(g,x,y,z,w,h,d,col,ry){const geo=new THREE.BoxGeometry(w,h,d).toNonIndexed();
  const m=new THREE.Matrix4().makeRotationY(ry||0);m.setPosition(x,y,z);geo.applyMatrix4(m);
  const n=geo.attributes.position.count,c=new THREE.Color(col),a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}
  geo.setAttribute('color',new THREE.BufferAttribute(a,3));
  (g.userData.parts||(g.userData.parts=[])).push(geo);return geo}
function twFlush(g){const P=g.userData.parts;if(!P||!P.length)return;let n=0;for(const q of P)n+=q.attributes.position.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  for(const q of P){pos.set(q.attributes.position.array,o*3);nor.set(q.attributes.normal.array,o*3);col.set(q.attributes.color.array,o*3);uv.set(q.attributes.uv.array,o*2);o+=q.attributes.position.count;q.dispose()}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));twT();
  g.add(new THREE.Mesh(geo,twMat));g.userData.parts=null}
// ---- look helpers used by twMesh (rebuilt 27 Nov after an edit collision; the plank texture hook twT is a no-op until restored) ----
function twShade(c,f){const o=new THREE.Color(c);o.r=Math.min(1,o.r*f);o.g=Math.min(1,o.g*f);o.b=Math.min(1,o.b*f);return o.getHex()}
function twMute(c,a){const o=new THREE.Color(c),g=(o.r+o.g+o.b)/3;o.r+=(g-o.r)*a;o.g+=(g-o.g)*a;o.b+=(g-o.b)*a;return o.getHex()}
let twMat=null,twTex=null;
// small procedural plank texture (greyscale grain and plank seams, tinted by vertex colours); skipped when there is no document (node tests)
function twT(){if(twMat)return;
  if(typeof document!=='undefined'){try{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),R=twRng('plank');
    x.fillStyle='#d8d8d8';x.fillRect(0,0,64,64);
    for(let i=0;i<4;i++){x.fillStyle='rgba(0,0,0,'+(.04+R()*.07)+')';x.fillRect(0,i*16,64,16*(R()>.5?1:.7))}      // plank bands
    x.fillStyle='rgba(0,0,0,.45)';for(let i=0;i<4;i++)x.fillRect(0,i*16,64,1.5);                                   // seams
    for(let i=0;i<60;i++){x.fillStyle='rgba(0,0,0,'+(.03+R()*.08)+')';x.fillRect(R()*64,R()*64,6+R()*22,1)}         // grain
    for(let i=0;i<3;i++){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(R()*60,(i*16)+3+R()*8,1.5,2)}                    // nail heads
    twTex=new THREE.CanvasTexture(c);twTex.wrapS=twTex.wrapT=THREE.RepeatWrapping;if(THREE.sRGBEncoding)twTex.encoding=THREE.sRGBEncoding}catch(e){twTex=null}}
  twMat=new THREE.MeshLambertMaterial({vertexColors:true,map:twTex||null})}
// q: list of [w,h,d,x,y,z,colour,rx,ry,rz] boxes merged into one vertex-coloured geometry
function twMerge(q){const parts=[];for(const b of q){const geo=new THREE.BoxGeometry(b[0],b[1],b[2]).toNonIndexed();
    const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(b[7]||0,b[8]||0,b[9]||0));m.setPosition(b[3],b[4],b[5]);geo.applyMatrix4(m);
    const n=geo.attributes.position.count,c=new THREE.Color(b[6]),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}
    geo.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push(geo)}
  let n=0;for(const p of parts)n+=p.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  for(const p of parts){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);col.set(p.attributes.color.array,o*3);uv.set(p.attributes.uv.array,o*2);o+=p.attributes.position.count;p.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
function twMesh(k){if(!twG)return;twT();const g=new THREE.Group();g.position.set(k.x,TW_Y,k.z);g.userData.id=k.id;
  const T=TW_TYPES[k.t],w=k.w,d=k.d,wall=k.col,R=twRng('mesh'+k.id),r=(a,b)=>a+(b-a)*R(),q=[],B=(...a)=>q.push(a);
  const h=T.lantern?3.4:2.2+r(-.15,.25),lean=r(-.035,.035);
  for(let x=-w/2-.2;x<w/2+.2;x+=.32)B(.3,.08,d+.4,x+.16,-.05,0,twShade(0x5a4a3a,r(.8,1.15)),0,0,r(-.02,.02));      // deck planks
  for(const sx of[-1,1])for(const sz of[-1,1])B(.2,2.7,.2,sx*(w/2)+r(-.05,.05),-1.35,sz*(d/2),0x3b2f26,r(-.05,.05),0,r(-.05,.05));  // stilts
  for(const sz of[-1,1])B(Math.hypot(w,2.2),.1,.08,0,-1.3,sz*(d/2),0x34291f,0,0,(sz>0?1:-1)*Math.atan2(2.2,w));   // cross braces
  for(const[fz,len,nx]of[[d/2,w,0],[-d/2,w,0],[w/2,d,1],[-w/2,d,1]])for(let t=-len/2;t<len/2-.01;t+=.3){const c=twShade(wall,r(.78,1.15)),bh=h+r(-.12,.05);
    if(nx)B(.06,bh,.29,fz,bh/2,t+.15,c,0,0,lean);else B(.29,bh,.06,t+.15,bh/2,fz,c,0,0,lean)}
  B(w-.1,h-.1,d-.1,0,h/2,0,twShade(wall,.6));                                      // core, behind the boards
  const pit=.26*(k.side>0?1:-1),rl=d+.7,rc=twMute(k.can,.4);
  for(let x=-w/2-.3;x<w/2+.3;x+=.5)B(.5,.08,rl/Math.cos(.26),x+.25,h+.32,0,twShade(rc,r(.82,1.1)),pit,0,0);   // lean-to roof boards
  for(let n=0;n<2+R()*3;n++)B(r(.5,1),.04,r(.5,1),r(-w/2,w/2),h+.4+r(-.05,.05),r(-d/3,d/3),twMute(TW_CAN[(R()*TW_CAN.length)|0],.3),pit,r(0,3),0);  // patches
  B(.75,1.55,.08,0,.85,d/2+.05,0x2b2018);                                         // door
  B(.6,.45,.05,w/4+.1,1.45,d/2+.06,0x1f1a16);B(.3,.5,.04,w/4-.25,1.45,d/2+.09,twShade(wall,.7),0,.4,0);   // window and a hanging shutter
  if(R()<.7)B(.5,.45,.5,-w/2+.35,.22,d/2+.45,0x7a5a3a,0,r(0,1),0);                // crate
  if(k.shop)B(w*.7,.1,.6,0,.95,d/2+.7,0x7a5a3a);                                   // counter board
  if(T.lantern)B(w*.6,1.2,d*.6,0,h+1.1,0,wall);
  const m=new THREE.Mesh(twMerge(q),twMat);g.add(m);
  if(R()<.6){const bl=new THREE.Mesh(new THREE.CylinderGeometry(.24,.22,.6,8),new THREE.MeshLambertMaterial({color:0x6b4a2e}));bl.position.set(w/2-.2,.3,d/2+.4);g.add(bl)}
  if(T.lantern){                                                                    // the Red Lantern: tall house, curtained door, one red lantern on a pole
    twBox(g,w/2+.6,1.4,d/2,.1,2.8,.1,0x3b2f26);
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),new THREE.MeshBasicMaterial({color:0xd8362b}));
    lamp.position.set(w/2+.6,2.7,d/2);g.add(lamp);k.lamp=lamp;
    twBox(g,0,.95,d/2+.06,.8,1.6,.04,0x6e1f2a);                                     // curtain
    const L=new THREE.PointLight(0xd8362b,.0,12);L.position.set(w/2+.6,2.7,d/2);g.add(L);k.light=L;
  }else if(!T.home){const lamp=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),new THREE.MeshBasicMaterial({color:0xffc86a}));
    lamp.position.set(-w/2-.1,2,d/2);g.add(lamp);k.lamp=lamp}
  twFlush(g);
  if(SHANTY.skin[k.t])try{SHANTY.skin[k.t](g,k)}catch(e){}
  g.rotation.y=k.side>0?0:0;g.visible=false;k.g=g;twG.add(g);twRefresh(k)}
function twRefresh(k){if(k.g)k.g.visible=k.stage>0;if(k.g)k.g.scale.y=Math.max(.35,Math.min(1,k.stage/Math.max(1,k.doneDawns)))}
function twBoardwalk(){for(const s of[-1,1]){const x0=s<0?-30:12.6,x1=s<0?-8:31;
  twBox(twG,(x0+x1)/2,TW_Y-.1,13,x1-x0,.12,1.6,0x6a5640);
  for(let x=x0+1;x<x1;x+=3)twBox(twG,x,TW_Y-1.5,13,.14,2.8,.14,0x3b2f26);
  twBox(twG,(x0+x1)/2,TW_Y+.55,12.2,x1-x0,.06,.06,0x3b2f26);
  for(let x=x0+2;x<x1;x+=6){const l=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xffc86a}));l.position.set(x,TW_Y+1.1,12.2);twG.add(l);twBox(twG,x,TW_Y+.5,12.2,.08,1.2,.08,0x3b2f26)}}twFlush(twG)}

SHANTY.init=function(){if(SHANTY.inited||typeof scene==='undefined')return;
  twG=new THREE.Group();twG.name='tidewrack';scene.add(twG);twBoardwalk();SHANTY.inited=1;
  for(const k of SHANTY.shacks)twMesh(k)};

// ---- patrons: adult figures walking to the lantern's deck at night, then away. Implied only. ----
SHANTY.frame=function(dt,hour){if(!SHANTY.inited||!SHANTY.lanternBuilt)return;
  const lan=SHANTY.shacks.find(k=>k.lantern);if(!lan||lan.stage<lan.doneDawns)return;
  const night=hour>=19||hour<3;
  if(lan.lamp){lan.lamp.visible=true;if(lan.light)lan.light.intensity=night?.9:0}
  const R=twR('shanty.patrons.frame');
  if(night&&SHANTY.figs.length<4&&R()<dt*.15){const f=new THREE.Group();
    twBox(f,0,.9,0,.5,1.4,.35,[0x2d3340,0x4a3a2a,0x3a4a3a][Math.floor(R()*3)]);twBox(f,0,1.8,0,.3,.3,.3,0xd9b89a);twFlush(f);
    f.position.set(-9,TW_Y+.05,13);f.userData={t:0,dir:1,wait:3+R()*4};twG.add(f);SHANTY.figs.push(f)}
  for(const f of SHANTY.figs.slice()){const u=f.userData,tx=lan.x+lan.w/2+.9,sp=1.3*dt;
    if(u.dir===1){if(f.position.x>tx){f.position.x-=sp}else{u.wait-=dt;f.visible=u.wait>1;if(u.wait<=0){u.dir=-1;f.visible=true}}}
    else{f.position.x+=sp;if(f.position.x>-8.5){twG.remove(f);SHANTY.figs.splice(SHANTY.figs.indexOf(f),1)}}}};

// ---- shadow stalls: goods per shack kind, rebuilt each dawn from a seeded stream. Prices are a share of the official price. No tithe. ----
const SHANTY_GOODS={rope:[['rope coil',.8],['fishing line',.75],['net',.7]],smuggler:[['foreign tea',.85],['pepper',.8],['unsealed cloth',.75],['spirits',.8]],
  fence:[['second-hand tools',.7],['salvaged fittings',.7],['odd curio',.9]],tavern:[['fish stew',.9],['rough cider',.8]],ferry:[['ferry ride',1]],
  curio:[['shell charm',.9],['river map',.85],['sea glass',.8]],traveller:[['seed packet',.85],['rare recipe',.9],['seasonal rarity',.9]],charm:[['omen charm',.9]]};
SHANTY.stock=function(k){if(!k||!k.shop||k.stage<k.doneDawns)return[];const G=SHANTY_GOODS[k.shop]||[],R=twRng('shanty.stock.'+k.id+'.'+(SHANTY.dawns|0));
  const n=Math.min(G.length,1+Math.floor(R()*Math.min(3,G.length)+.5)),pick=G.slice().sort(()=>R()-.5).slice(0,n);
  return pick.map(g=>({good:g[0],mult:Math.round((g[1]-.1+R()*.2)*100)/100,qty:1+Math.floor(R()*5)}))};
SHANTY.travellerStay=function(k){const R=twRng('shanty.stay.'+k.id+'.'+(k.arrived|0));return 3+Math.floor(R()*4)};  // days a traveller's wagon-boat stays (3..6), then leaves
SHANTY.dawns=0;

// ---- dialogue and quest data (wire into dlg.js and qst.js; no sexual content, nobody coerced, no minors) ----
const SHANTY_DLG={
  madam:{id:'TW-02',name:'Madam Ysolde Marrow',lines:{
    first:"You look lost, dear. The Quay is that way, the stair is behind you, and everything between is mine to mind. What can I do for you?",
    wardens:"Sergeant Hale takes his tea here every sixth day. He sees a great many things from my window. He remembers very few of them.",
    rumour:"Five drips, and it is true. I do not sell the other kind.",
    decline:"I run a house for people with long evenings. I do not run a confessional. Ask the seers.",
    leave:"Mind the third plank. It has opinions."},
    choices:['rumour','wardens','quests','leave']},
  quests:[
    {id:'Q-TW1',name:'A Quiet Word',gate:'lantern built',text:'The madam wants a rumour checked at the Market Ring: a stallkeeper is shorting coin. Bring back a name.',reward:{dr:40,favour:1}},
    {id:'Q-TW2',name:'Protection Money',gate:'6 shacks',text:'A crew from upriver is leaning on the shacks for "protection". Talk them down, pay them off, or fetch the wardens.',choices:['talk','pay','wardens']},
    {id:'Q-TW3',name:'Looking the Other Way',gate:'courtMode fee',text:'Speak to the Steward so the wardens keep not seeing the Lantern. Lie, tell the truth, or ask for a licence.',choices:['lie','truth','licence']},
    {id:'Q-TW4',name:'The Boat in the Fog',gate:'quay and 10 landings',text:"Corvin's cargo includes a seer's lost book. Return it to the Seers or sell it to the Fence."},
    {id:'Q-TW5',name:'Lamp Oil',gate:'a lean-to lost to weather',text:'A storm took a lean-to. Bring planks and lamp oil.',reward:{rumourPerDay:1}}],
  folk:[{id:'TW-01',name:'Pell Ottersby',job:'ferryman'},{id:'TW-03',name:'Dunmow the Fence',job:'fence'},{id:'TW-04',name:'Old Sprat',job:'net-mender'},
        {id:'TW-05',name:'Corvin Tallow',job:'smuggler skipper'},{id:'TW-06',name:'Sister Wen',job:'charm-seller'},{id:'TW-07',name:'Tick',job:'message-runner',age:15,minor:1}]};
SHANTY.dlg=SHANTY_DLG;

// ---- save and load (engine E4 section 'shanty') ----
SHANTY.save=function(){return{v:1,shacks:SHANTY.shacks.map(k=>({id:k.id,t:k.t,stage:k.stage,col:k.col,can:k.can})),lanternBuilt:SHANTY.lanternBuilt,
  landings:SHANTY.landings,sinceLantern:SHANTY.sinceLantern,sinceStall:SHANTY.sinceStall||0,raids:SHANTY.raids,raidDays:SHANTY.raidDays||0}};
SHANTY.load=function(d){if(!d)return;SHANTY.shacks=[];SHANTY.plots={};SHANTY.built=0;
  for(const s of d.shacks||[]){const p=TW_PLOTS.find(q=>q.id===s.id);if(!p)continue;const k=SHANTY.addShack(s.t,p);if(k){k.stage=s.stage;k.col=s.col;k.can=s.can;twRefresh(k)}}
  SHANTY.lanternBuilt=d.lanternBuilt|0;SHANTY.landings=d.landings|0;SHANTY.sinceLantern=d.sinceLantern|0;SHANTY.sinceStall=d.sinceStall|0;
  SHANTY.raids=d.raids|0;SHANTY.raidDays=d.raidDays|0};
if(typeof module!=='undefined')module.exports={SHANTY,TW_PLOTS,TW_PAD,twRng};
