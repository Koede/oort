// ---------- ceremonies: a building-complete ceremony scaled by how much the building matters (Forest, 27 Nov 2026: "scaled by importance") ----------
// Tiers:  quiet = houses, sheds, farms and the like: one plain line in the log, nothing else.
//         civic = shops, halls, mill, quay, archive, wardens, shrine: a log line and one soft chime.
//         grand = temples and the castle (towers, gatehouse, walls count as civic): bells, a crowd that gathers at the door, a banner, and a log card.
// No day numbers are read. Every visible choice (crowd size, colours, who stands where) comes from hash(WORLD_SEED, stable lot id).
// Cheap: crowd = two InstancedMesh (bodies, heads) for 45 s, banner = one cloth mesh and two poles, both made once and reused; nothing runs when idle.
// Reduced motion (Settings 'rm'): the crowd and banner appear and vanish with no bob, no sway and no fade; bells and the log are unchanged.
// Light HUD: only the grand tier raises the on-screen card; civic goes to the log only.
// Hooks only (no build.py or src/ edits). Subscribes to 'lot.done' / 'lot.built' if the core emits them, and also polls lots[] (cheap, 4 times a second)
// for a lot that turned `done` since the last look, so it works before the core wires the event. Adoption: ceremonies.ADOPT.md.
// Node-testable: require('./ceremonies.js') gives CER.
const CER=(function(){
const PI=Math.PI;
const hsh=(...a)=>{let x=0x9e3779b1;for(const n of a){x=Math.imul((x^(n|0))>>>0,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16}return(x>>>0)/4294967296};
const hs=s=>{let h=2166136261;for(let i=0;i<String(s).length;i++){h^=String(s).charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const S={seed:20261126,rm:()=>false,seen:new WeakSet(),seenIds:new Set(),primed:false,cards:[],live:null,out:[],count:{quiet:0,civic:0,grand:0}};
const DEF={crowdSecs:45,bannerSecs:90,crowdTemple:8,crowdCastle:18,crowdCivic:0,maxCrowd:24,ring:5.5,fadeSecs:2.5,bannerDelay:.6};
// ---- classify ----
const GRAND=/(temple|castle|keep|citadel|cathedral)/i,CIVIC=/(hall|bazaar|market|mill|windmill|quay|pier|dock|archive|ward|shrine|stillpool|pool|tower|gate|bakery|smith|tavern|inn|shop|store|granary|sawpit|stable|school|court|library|workshop|forge|foundational)/i;
function tierOf(L){if(!L)return'quiet';
 const key=[L.kind,L.found,L.name,L.castle?'castle':'',L.temple?'temple':''].filter(Boolean).join(' ');
 if(L.castle||/^castle/.test(L.kind||'')&&!/wall|gate|tower/.test(String(L.kind)))return'grand';
 if(/temple|rising water/i.test(key))return'grand';
 if(L.found&&!/pool|shrine/i.test(String(L.found)))return'civic';
 if(GRAND.test(key)&&!/tower|gate|wall/i.test(key))return'grand';
 if(CIVIC.test(key))return'civic';
 return'quiet'}
function labelOf(L){return L.name||(L.kind&&String(L.kind).replace(/[_-]/g,' '))||'a building'}
// ---- geometry: where the door is, which way it faces ----
function doorOf(L){const A=L.anchors&&L.anchors.door;if(A&&A.x!=null)return{x:A.x,z:A.z,nx:A.nx,nz:A.nz,y:A.y!=null?A.y:L.y||0};
 const r=L.rot||0,hd=(L.shape&&L.shape[2])||4,nx=Math.sin(r),nz=Math.cos(r);return{x:(L.x||0)+nx*(hd-.2),z:(L.z||0)+nz*(hd-.2),nx,nz,y:L.y||0}}
// crowd places: a loose ring in front of the door, seeded by lot id; never inside the building (all on the outward side, 1.0 pi arc)
function crowdPlaces(L,n,seed){const d=doorOf(L),id=lotId(L),out=[],base=Math.atan2(d.nz,d.nx);
 for(let i=0;i<n;i++){const t=n===1?0:(i/(n-1)-.5),a=base+t*PI*.95+(hsh(seed,id,i,1)-.5)*.18,r=DEF.ring+1.2*hsh(seed,id,i,2)+(i%2)*.9;
  out.push({x:d.x+Math.cos(a)*r,z:d.z+Math.sin(a)*r,y:d.y,face:Math.atan2(d.z-(d.z+Math.sin(a)*r),d.x-(d.x+Math.cos(a)*r)),ph:hsh(seed,id,i,3)*PI*2,h:.9+.14*hsh(seed,id,i,4),col:hsh(seed,id,i,5)})}
 return out}
const lotId=L=>L.id!=null?hs(L.id):((Math.round((L.x||0)*10)*73856093)^(Math.round((L.z||0)*10)*19349663))>>>0;
// ---- the plan for one ceremony (pure: no scene, no audio; the game plugs those in below) ----
function plan(L,tier,seed){seed=seed==null?S.seed:seed;tier=tier||tierOf(L);const name=labelOf(L),id=lotId(L),big=!!L.castle||/castle|keep/i.test(String(L.kind)+' '+String(L.name||'')),p={tier,name,lot:L,log:'',card:null,bells:[],crowd:[],banner:null};
 if(tier==='quiet'){p.log=`${name} is finished.`;return p}
 if(tier==='civic'){p.log=`${name} is finished.`;p.bells=[[659,.5,.07,0]];return p}
 // grand: a peal. temples ring a seeded run of 5 to 8 strokes, the castle 9 to 12; a little rise-and-fall melody on the root
 const strokes=big?9+Math.floor(hsh(seed,id,11)*4):5+Math.floor(hsh(seed,id,11)*4),root=big?392:523.25,gap=.75;
 const run=[0,4,2,4,7,4,2,0];
 for(let i=0;i<strokes;i++){const f=root*Math.pow(2,run[i%run.length]/12);p.bells.push([+f.toFixed(2),1.1,.17,+(i*gap+hsh(seed,id,20+i)*.08).toFixed(3)])}
 p.crowd=crowdPlaces(L,Math.min(DEF.maxCrowd,big?DEF.crowdCastle:DEF.crowdTemple),seed);
 const hue=[[.62,.18,.2],[.2,.35,.6],[.72,.55,.18],[.25,.45,.3]][Math.floor(hsh(seed,id,30)*4)];
 p.banner={color:hue.map(v=>v*.5+.5*.85),w:big?2.2:1.7,h:big?2.8:2.1,at:doorOf(L),secs:DEF.bannerSecs};
 p.log=`${name} is finished. The builders ring the bell and the town gathers at the door.`;
 p.card=`<b>${big?'The castle stands':'New in town'}:</b> ${name}. The bells are ringing.`;
 return p}
// ---- running a plan: effects the game plugs in (defaults only record, so the module runs headless) ----
const E={log:t=>S.out.push(['log',t]),say:(t,secs)=>S.out.push(['say',t,secs]),tone:(f,d,v,dl)=>S.out.push(['tone',f]),pull:null,visuals:null,
 emit:null,hud:()=>true};
function run(L,opts){opts=opts||{};const tier=opts.tier||tierOf(L),p=plan(L,tier);S.count[tier]++;
 try{E.log(p.log)}catch(e){}
 for(const b of p.bells)try{E.tone(b[0],b[1],b[2],b[3])}catch(e){}
 if(p.card&&E.hud())try{E.say(p.card,7)}catch(e){}
 if(p.card)S.cards.push({name:p.name,tier,at:opts.t||0});if(S.cards.length>60)S.cards.shift();
 if(p.crowd.length){if(E.pull)try{E.pull(p.crowd,DEF.crowdSecs,L)}catch(e){}
  S.live={p,t:0,bt:-DEF.bannerDelay,crowdOn:true};if(E.visuals)try{E.visuals(p)}catch(e){}}
 if(E.emit)try{E.emit('ceremony',{lot:L,tier,name:p.name})}catch(e){}
 return p}
// a lot that is done: ceremonies run once per lot, never for lots that were already standing when the game (or a save) loaded
function notify(L){if(!L||S.seen.has(L))return null;S.seen.add(L);if(S.primed===false)return null;return run(L)}
function prime(lots){for(const L of lots||[])if(L&&L.done)S.seen.add(L);S.primed=true}
// look over lots for ones that have turned done since the last look
function scan(lots){if(!S.primed){prime(lots);return[]}const r=[];for(const L of lots||[])if(L&&L.done&&!S.seen.has(L)){const p=notify(L);if(p)r.push(p)}return r}
// the ceremony state advanced by dt seconds; returns {crowd:0..1, banner:0..1, bob, live}
function step(dt){const l=S.live;if(!l)return{crowd:0,banner:0,live:false};l.t+=dt;l.bt+=dt;
 const fade=S.rm()?0:DEF.fadeSecs,env=(t,len)=>t<0?0:t>len?0:fade?Math.min(1,t/fade,(len-t)/fade):1;
 const c=env(l.t,DEF.crowdSecs),b=env(l.bt,DEF.bannerSecs);
 if(l.t>DEF.crowdSecs&&l.bt>DEF.bannerSecs){S.live=null;return{crowd:0,banner:0,live:false}}
 return{crowd:l.t>DEF.crowdSecs?0:(S.rm()&&l.t>=0?1:c),banner:l.bt>DEF.bannerSecs?0:(S.rm()&&l.bt>=0?1:b),live:true,t:l.t,bt:l.bt}}
// ---- save: the card list is cosmetic history; the seen set is rebuilt from lots[] on load, so nobody is "ceremonied" twice ----
function saveState(){return{cards:S.cards.slice(-30),count:Object.assign({},S.count)}}
function loadState(d){if(!d)return;S.cards=Array.isArray(d.cards)?d.cards.slice(-60):[];if(d.count)for(const k of['quiet','civic','grand'])if(d.count[k]>0)S.count[k]=d.count[k]|0}
return{S,E,DEF,tierOf,labelOf,doorOf,crowdPlaces,plan,run,notify,scan,prime,step,saveState,loadState,hsh,lotId}})();
if(typeof module!=='undefined')module.exports=CER;
// ---- game wiring (browser only, when inlined in the game closure) ----
if(typeof OORT!=='undefined'&&typeof THREE!=='undefined'&&typeof scene!=='undefined'&&typeof lots!=='undefined'){(function(){
 CER.S.seed=typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126;
 CER.S.rm=()=>{try{return !!(OORT.settings&&OORT.settings.get().rm)}catch(e){return false}};
 CER.E.log=t=>{try{log(`Day ${day}: ${t}`)}catch(e){}};
 CER.E.say=(t,secs)=>{try{say('',t,secs)}catch(e){}};
 CER.E.tone=(f,d,v,dl)=>{try{tone(f,d,v,dl)}catch(e){}};
 CER.E.emit=(k,d)=>{try{if(OORT.emit)OORT.emit(k,d)}catch(e){}};
 // crowd + banner visuals, built on first use
 let V=null;const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),P3=new THREE.Vector3(),S3=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),C3=new THREE.Color();
 const mk=()=>{const N=CER.DEF.maxCrowd,bodyG=new THREE.CylinderGeometry(.22,.3,1,7),headG=new THREE.SphereGeometry(.17,8,6);
  const bm=new THREE.MeshLambertMaterial({color:0xffffff}),hm=new THREE.MeshLambertMaterial({color:0xe0b894});
  const bodies=new THREE.InstancedMesh(bodyG,bm,N),heads=new THREE.InstancedMesh(headG,hm,N);
  bodies.setColorAt(0,C3.setRGB(1,1,1));bodies.count=0;heads.count=0;bodies.frustumCulled=heads.frustumCulled=false;bodies.visible=heads.visible=false;
  const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1,1,6,1),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true})),
   pole=new THREE.InstancedMesh(new THREE.CylinderGeometry(.06,.06,1,5),new THREE.MeshLambertMaterial({color:0x4a3a2a}),2);
  cloth.visible=false;pole.visible=false;pole.count=0;cloth.frustumCulled=pole.frustumCulled=false;
  scene.add(bodies,heads,cloth,pole);return V={bodies,heads,cloth,pole,pl:null,ban:null}};
 // when a ceremony starts, remember where the crowd and banner go
 CER.E.visuals=p=>{mk();V.pl=p.crowd;V.ban=p.banner};
 OORT.on('frame','ceremonies',dt=>{
  if(!CER.S.live){if(V&&V.bodies.visible){V.bodies.visible=V.heads.visible=V.cloth.visible=V.pole.visible=false}return}
  const st=CER.step(dt);if(!V)return;const rm=CER.S.rm(),t=st.t||0,nowT=performance.now()/1000;
  const pl=V.pl||[];V.bodies.visible=V.heads.visible=st.crowd>0;V.bodies.count=V.heads.count=st.crowd>0?pl.length:0;
  for(let i=0;i<pl.length;i++){const a=pl[i],bob=rm?0:Math.max(0,Math.sin(nowT*5.5+a.ph))*.07*st.crowd,h=a.h*1.25*st.crowd+.001;
   Q.setFromAxisAngle(UP,a.face);P3.set(a.x,a.y+h/2+bob,a.z);S3.set(1,h,1);M4.compose(P3,Q,S3);V.bodies.setMatrixAt(i,M4);
   C3.setHSL(a.col,.35,.38);V.bodies.setColorAt(i,C3);
   P3.set(a.x,a.y+h+.17+bob,a.z);S3.set(1,1,1);M4.compose(P3,Q,S3);V.heads.setMatrixAt(i,M4)}
  V.bodies.instanceMatrix.needsUpdate=V.heads.instanceMatrix.needsUpdate=true;if(V.bodies.instanceColor)V.bodies.instanceColor.needsUpdate=true;
  const b=V.ban;V.cloth.visible=V.pole.visible=!!b&&st.banner>0;
  if(b&&st.banner>0){const d=b.at,sx=-d.nz,sz=d.nx,off=2.6,px=d.x+d.nx*3.2,pz=d.z+d.nz*3.2,pole=b.h+1,sway=rm?0:Math.sin(nowT*1.7)*.12;
   for(let k=0;k<2;k++){const s=k?1:-1;P3.set(px+sx*off*s,d.y+pole/2*st.banner,pz+sz*off*s);S3.set(1,pole*st.banner,1);Q.identity();M4.compose(P3,Q,S3);V.pole.setMatrixAt(k,M4)}
   V.pole.count=2;V.pole.instanceMatrix.needsUpdate=true;
   const cw=off*1.2;V.cloth.position.set(px,d.y+pole-b.h/2-.2,pz);V.cloth.scale.set(cw,b.h*st.banner,1);V.cloth.rotation.set(sway*.3,Math.atan2(d.nx,d.nz),0);
   V.cloth.material.color.setRGB(b.color[0],b.color[1],b.color[2]);V.cloth.material.opacity=Math.min(.55,st.banner*.8)}},{order:85});
 // polling covers cores that do not emit lot.done yet; the sub covers the ones that do (CER.notify is idempotent)
 let acc=0;OORT.on('frame','ceremonies-scan',dt=>{acc+=dt;if(acc<.25)return;acc=0;CER.scan(lots)},{order:86});
 for(const ev of['lot.done','lot.built'])if(OORT.sub)OORT.sub(ev,d=>{const L=d&&d.lot?d.lot:d;if(L&&L.done!==false)CER.notify(L)});
 if(OORT.sub)OORT.sub('save.resumed',()=>CER.prime(lots));
 OORT.sub&&OORT.sub('world.seeded',()=>CER.prime(lots));
 OORT.ceremonies=CER;
 if(OORT.save&&OORT.save.register)OORT.save.register('ceremonies',{version:1,order:66,save:()=>CER.saveState(),load:d=>CER.loadState(d)});
})()}
