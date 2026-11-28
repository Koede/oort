// ---------- working resource sites: tools in hand, work you can watch, chips and dust, work sounds, tally boards ----------
// Everything here reads the simulation (agent states, ST stock, EC tills); it never changes it.
let WS=null;
const WSJ={quarrier:'pick',mason:'mallet',cutter:'axe',sawyer:'saw',farmer:'sickle',baker:'peel',smith:'mallet',paver:'pick'};
function wsTool(kind){const g=new THREE.Group(),wood=new THREE.MeshLambertMaterial({color:0x6b4a2e}),iron=new THREE.MeshLambertMaterial({color:0x5d6068});
 const h=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,kind==='saw'?.18:.62,5),wood);h.position.y=kind==='saw'?0:-.22;g.add(h);let m;
 if(kind==='pick'){m=new THREE.Mesh(new THREE.BoxGeometry(.42,.05,.05),iron);m.position.y=-.5}
 else if(kind==='mallet'){m=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.1),wood);m.position.y=-.5}
 else if(kind==='axe'){m=new THREE.Mesh(new THREE.BoxGeometry(.04,.14,.18),iron);m.position.set(0,-.48,.08)}
 else if(kind==='saw'){m=new THREE.Mesh(new THREE.BoxGeometry(.02,.7,.13),new THREE.MeshLambertMaterial({color:0x9aa0aa}));m.position.y=-.42}
 else if(kind==='sickle'){m=new THREE.Mesh(new THREE.TorusGeometry(.12,.012,4,10,PI*1.2),iron);m.position.set(0,-.55,.08)}
 else{m=new THREE.Mesh(new THREE.BoxGeometry(.2,.02,.22),wood);m.position.y=-.55}
 g.add(m);g.head=m;g.keep=1;g.visible=false;return g}
function wsBoard(x,z,title){const c=document.createElement('canvas');c.width=512;c.height=256;const tx=new THREE.CanvasTexture(c),s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,color:0xd8d8d8,transparent:true}));
 const y=hAt(x,z);s.position.set(x,y+2.7,z);s.scale.set(3.2,1.6,1);scene.add(s);put(H,x,y+1,z,.14,2,.14,TIMBER);return{s,c,tx,title,x,z,txt:''}}
function wsDraw(b,lines){const t=lines.join('|');if(t===b.txt)return;b.txt=t;const g=b.c.getContext('2d');g.clearRect(0,0,512,256);g.fillStyle='rgba(58,40,24,.92)';g.fillRect(6,6,500,244);g.strokeStyle='#c79a4b';g.lineWidth=5;g.strokeRect(10,10,492,236);
 g.fillStyle='#f3e3bf';g.font='700 40px Georgia,serif';g.textAlign='center';g.fillText(b.title,256,54);g.font='26px Georgia,serif';lines.forEach((l,i)=>g.fillText(l,256,100+i*40));b.tx.needsUpdate=true}
function wsInit(){WS={tools:new Map,fall:[],chips:[],hit:new Map,today:{rough:0,brick:0,log:0,beam:0,bread:0},day:day,blocks:new Map,bt:0};
 const N=360,geo=new THREE.BufferGeometry();WS.pp=new Float32Array(N*3).fill(-999);WS.pc=new Float32Array(N*3);geo.setAttribute('position',new THREE.BufferAttribute(WS.pp,3));geo.setAttribute('color',new THREE.BufferAttribute(WS.pc,3));
 WS.pts=new THREE.Points(geo,new THREE.PointsMaterial({size:.07,vertexColors:true}));WS.pts.frustumCulled=false;scene.add(WS.pts);WS.N=N;WS.pi=0;WS.pv=new Float32Array(N*4);
 WS.bm=[new THREE.MeshLambertMaterial({color:SLATE[0]}),new THREE.MeshLambertMaterial({color:LIME[0]}),new THREE.MeshLambertMaterial({color:0x8a6a47})];
 WS.saw=new THREE.Mesh(new THREE.BoxGeometry(.02,.8,.3),new THREE.MeshLambertMaterial({color:0x9aa0aa}));WS.sy=hAt(SP.x,SP.z);WS.saw.position.set(SP.x+.6,WS.sy+1.9,SP.z-2);scene.add(WS.saw);
 WS.plank=new THREE.Mesh(new THREE.BoxGeometry(1,.14,.36),WS.bm[2]);WS.plank.position.set(SP.x,WS.sy+1.72,SP.z-2);WS.plank.visible=false;scene.add(WS.plank);
 WS.boards=[wsBoard(QW.x+6,QW.z+4,'The Quarry'),wsBoard(MY.x+7.5,MY.z+3,"The Mason's Yard"),wsBoard(SP.x+7,SP.z+3,'The Sawpit'),wsBoard(BK.x+4.5,BK.z+5,'The Daily Loaf')]}
function wsChip(x,y,z,col,n,up){if(QO&&QO.low)return;if(Math.hypot(x-PL.x,z-PL.z)>45)return;const c=new THREE.Color(col);for(let k=0;k<n;k++){const i=WS.pi=(WS.pi+1)%WS.N;WS.pp[i*3]=x;WS.pp[i*3+1]=y;WS.pp[i*3+2]=z;
 const v=WS.pv;v[i*4]=(Math.random()-.5)*2.2;v[i*4+1]=(up||1.6)+Math.random()*1.8;v[i*4+2]=(Math.random()-.5)*2.2;v[i*4+3]=.6+Math.random()*.7;const s=.8+Math.random()*.35;WS.pc[i*3]=c.r*s;WS.pc[i*3+1]=c.g*s;WS.pc[i*3+2]=c.b*s}}
function wsSound(x,z,kind,tr){if(!AC)return;const q=1+(tr|0)*.18;const d=Math.hypot(x-PL.x,z-PL.z);if(d>26||Math.abs(PL.y)>20&&PL.y<-2)return;const v=.07*(1-d/26);
 if(kind==='pick')tone((1700+Math.random()*300)*q,.07,v);else if(kind==='mallet'){tone(520+Math.random()*60,.09,v);tone(1350,.05,v*.5)}else if(kind==='axe')tone((190+Math.random()*30)*q,.13,v*1.3);else if(kind==='saw')tone(120+Math.random()*25,.18,v*.6);else if(kind==='sickle')tone(2600,.04,v*.4)}
function wsBlock(a,mat,x,y,z,s){let b=WS.blocks.get(a);if(!b){b=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat);scene.add(b);WS.blocks.set(a,b)}b.material=mat;b.visible=true;b.position.set(x,y,z);b.scale.set(s[0],s[1],s[2]);return b}
function wsTick(dt){if(!WS){if(!lots.seeded||!agents.length)return;wsInit()}if(WS.day!==day){WS.day=day;for(const k in WS.today)WS.today[k]=0}const t=nowT/1000;
 for(const a of agents){const kind=WSJ[a.job];if(!kind)continue;const near=Math.hypot(a.x-PL.x,a.z-PL.z)<60,st=a.st,prev=a.wsSt;a.wsSt=st;
  // finished work counted for the tally boards
  if(prev!==st){if(a.job==='mason'&&prev==='work')WS.today.brick+=48;if(a.job==='sawyer'&&prev==='work')WS.today.beam+=16;if(a.job==='quarrier'&&prev==='haul')WS.today.rough+=8;if(a.job==='cutter'&&prev==='haul')WS.today.log++;
   if(a.job==='cutter'&&prev==='chop'&&a.tree)WS.fall.push({tr:a.tree,t:0,dir:a.face||0})}
  let T=WS.tools.get(a);if(!near){if(T)T.visible=false;const b=WS.blocks.get(a);if(b)b.visible=false;continue}
  if(!T){T=wsTool(kind);WS.tools.set(a,T)}const hi=a.hi&&a.hi.on,par=hi?a.hi.b.L_Hand:(a.ra.lo||a.ra);if(T.parent!==par){par.add(T);if(hi){T.scale.setScalar(1/Math.max(.01,a.hi.root.scale.x*(a.g.scale.x||1)));T.rotation.set(0,0,PI/2)}else{T.scale.setScalar(1);T.rotation.set(0,0,0);T.position.set(0,-.35,0)}}
  if(T.tier!==(a.tier|0)){T.tier=a.tier|0;if(kind!=='mallet'&&kind!=='peel')T.head.material.color.setHex(TCOL[T.tier])}const working=a.swing&&!a.mv;T.visible=working||(!a.mv&&st==='work');
  // the work in progress: a block on the banker turns from rough to dressed; a block grows at the quarry face
  if(a.job==='mason'&&st==='work'){const p=1-clamp(a.t/7,0,1),x=MY.x-1.6+a.k*3.2;wsBlock(a,WS.bm[p<.55?0:1],x,1.42+(1-p)*.04,MY.z-2,[.6-p*.12,.24-p*.05,.4-p*.1])}
  else if(a.job==='quarrier'&&st==='cut'){const p=1-clamp(a.t/12,0,1),fx=a.x-Math.sin(1.6)*.9,fz=a.z-Math.cos(1.6)*.9;wsBlock(a,WS.bm[0],fx,hAt(fx,fz)+.15*p,fz,[.5*p+.05,.3*p+.05,.4*p+.05])}
  else{const b=WS.blocks.get(a);if(b)b.visible=false}
  // a hit on each down-swing throws chips and makes the tool's sound
  if(working){const s=Math.sin(nowT/110+a.ph),was=WS.hit.get(a)||0;WS.hit.set(a,s);if(s>.93&&was<=.93){const hp=T.head.getWorldPosition(new THREE.Vector3());
   const col=kind==='pick'?SLATE[1]:kind==='mallet'?LIME[2]:kind==='axe'?0xc8a46e:kind==='saw'?0xe0c48e:kind==='sickle'?0xd9b25a:0xe9d6a8;wsChip(hp.x,hp.y,hp.z,col,kind==='saw'?3:6);wsSound(a.x,a.z,kind,a.tier);
   if(kind==='axe'&&a.tree&&st==='chop'){a.tree.shk=1}}}}
 // the sawpit: the saw strokes while a sawyer works, and the beam slides out of the log as the cut runs
 const sw=agents.find(a=>a.job==='sawyer'&&a.st==='work'&&!a.mv);if(sw){WS.saw.position.y=WS.sy+1.9+Math.sin(t*9)*.22;if(Math.sin(t*9)>.97)wsChip(SP.x+.6,WS.sy+1.4,SP.z-2,0xe0c48e,4,.6);WS.plank.visible=true;const p=1-clamp(sw.t/9,0,1);WS.plank.position.x=SP.x-2.2+p*2.6;WS.plank.scale.x=.4+p*2.2}else{WS.plank.visible=false;WS.saw.position.y=WS.sy+1.9}
 // felled trees topple before they become stumps
 for(let i=WS.fall.length-1;i>=0;i--){const F=WS.fall[i],tr=F.tr;F.t+=dt;const k=Math.min(1,F.t/1.6),ang=k*k*PI/2*.96;
  if(F.t<2.4){_e.set(ang,F.dir+PI,0,'YXZ');_q.setFromEuler(_e);_m.compose(_p.set(tr.x,tr.y,tr.z),_q,_s.set(tr.s,tr.h,tr.s));TR.setMatrixAt(tr.i,_m);if(tr.i<TR.d0)TR.d0=tr.i;if(k>=1&&!F.thud){F.thud=1;wsChip(tr.x+Math.sin(F.dir+PI)*3,tr.y+.3,tr.z+Math.cos(F.dir+PI)*3,0x6b8a4a,18,1);wsSound(tr.x,tr.z,'axe')}}
  else{setTree(tr,.06);WS.fall.splice(i,1)}}
 for(const a of agents)if(a.job==='cutter'&&a.tree&&a.tree.shk>0&&a.st==='chop'){const tr=a.tree;tr.shk=Math.max(0,tr.shk-dt*4);_e.set(Math.sin(t*40)*.03*tr.shk,tr.ry,0,'YXZ');_q.setFromEuler(_e);_m.compose(_p.set(tr.x,tr.y,tr.z),_q,_s.set(tr.s,tr.h,tr.s));TR.setMatrixAt(tr.i,_m);if(tr.i<TR.d0)TR.d0=tr.i}
 // particles: simple ballistic chips that settle and fade
 const P=WS.pp,V=WS.pv;for(let i=0;i<WS.N;i++){if(V[i*4+3]<=0){if(P[i*3+1]>-900)P[i*3+1]=-999;continue}V[i*4+3]-=dt;V[i*4+1]-=9*dt;P[i*3]+=V[i*4]*dt;P[i*3+1]+=V[i*4+1]*dt;P[i*3+2]+=V[i*4+2]*dt;const g=hAt(P[i*3],P[i*3+2]);if(P[i*3+1]<g+.03&&g>-50){P[i*3+1]=g+.03;V[i*4]*=.4;V[i*4+2]*=.4;V[i*4+1]=0}}
 WS.pts.geometry.attributes.position.needsUpdate=true;WS.pts.geometry.attributes.color.needsUpdate=true;
 // tally boards, redrawn every second when the player is near
 WS.bt-=dt;if(WS.bt<=0){WS.bt=1;const n=j=>agents.filter(a=>a.job===j&&(a.swing||a.st==='work'||a.st==='cut')).length,all=j=>agents.filter(a=>a.job===j).length,f=v=>Math.round(v).toLocaleString('en'),tl=k=>EC?'Till: '+fmtC(EC.till[k].v):'';
  const L=[[`${n('quarrier')} of ${all('quarrier')} quarriers at the face`,`Rough blocks cut today: ${f(WS.today.rough)}`,`Waiting at the yard: ${f(ST.rough)}`,SM.arrived?`Iron picks: ${agents.filter(a=>a.job==='quarrier'&&a.tier).length} of ${all('quarrier')} · `+tl('quarry'):tl('quarry')],
   [`${n('mason')} of ${all('mason')} masons dressing stone`,`Bricks dressed today: ${f(WS.today.brick)}`,`Bricks stacked: ${f(ST.ashlar)}`,tl('yard')],
   [`${n('cutter')} cutters, ${n('sawyer')} of ${all('sawyer')} sawyers at work`,`Logs today ${f(WS.today.log)}, beams today ${f(WS.today.beam)}`,`Logs ${f(ST.log)}, beams stacked ${f(ST.beam)}`,tl('sawpit')],
   [`Wheat ${f(ST.wheat)}, flour ${f(ST.flour)}`,`Loaves on the racks: ${f(ST.bread)}`,EC?`A loaf costs ${fmtC(EC.P.loaf*DR)}`:'',tl('bakery')]];
  WS.boards.forEach((b,i)=>{if(Math.hypot(b.x-PL.x,b.z-PL.z)<50)wsDraw(b,L[i])})}smVis(dt);hmStacks();riverTick()}
