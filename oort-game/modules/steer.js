// ---------- steer.js: the Founder's Stake, the player's light steering of where the town grows (Forest, 26 Nov) ----------
// Forest chose "light steering" and that the daily choice is "where the town grows". This is that choice, made by walking:
//   Stand somewhere outdoors and press G (or the Stake button). A brass-capped stake with an indigo pennant goes into the ground.
//   - Each dawn while it stands, one townsperson walks out to it from the nearest finished building, so a footpath starts to wear in.
//   - Plots near the stake score higher when the town next looks for a building site (strong within about 25 m, gone by 60 m).
//   - It is a nudge, never an order: the town still needs stone, coin, a worn path and buildable ground, and the omen still pulls.
//   - When two buildings have broken ground near it the stake is spent: it becomes a small boundary stone and you get a new stake.
//   - G beside the stake pulls it up. One stake at a time.
// Nothing here is triggered by a day number: the dawn walk is the same kind of per-dawn event as the game's own pioneer trails,
// and everything else follows from where the player stood and what the town then did.
// No src edits: findSite is wrapped, so the bonus rides on the bias term the omen already uses.
// Inlined in the game closure. Reads: THREE, scene, PL, lots, hAt, solid, CI, CJ, GW, astar, walk, day, started, findSite, $,
// fxToast (optional, from feel.js), svMod (optional, engine E4 save). Shareable-build safe (original geometry).
const SK={s:null,g:null,stones:[],day0:-1,n:0};
function skBonus(x,z){const s=SK.s;if(!s)return 0;const d=Math.hypot(x-s.x,z-s.z);return d>60?0:2.4*Math.exp(-d/22)}
function skMesh(){const g=new THREE.Group,tim=new THREE.MeshLambertMaterial({color:0x8A6A47}),br=new THREE.MeshLambertMaterial({color:0xC79A4B}),ind=new THREE.MeshLambertMaterial({color:0x3346A8,emissive:0x141C4A,side:THREE.DoubleSide});
 const post=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,2.3,7),tim);post.position.y=1.15;g.add(post);
 const cap=new THREE.Mesh(new THREE.ConeGeometry(.09,.2,7),br);cap.position.y=2.4;g.add(cap);const ring=new THREE.Mesh(new THREE.TorusGeometry(.085,.02,5,10),br);ring.rotation.x=Math.PI/2;ring.position.y=2.22;g.add(ring);
 // pennant: a tapering strip of 8 segments that the tick ripples
 const N=8,P=new Float32Array((N+1)*2*3),I=[];for(let k=0;k<N;k++)I.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2);const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(P,3));pg.setIndex(I);const NR=new Float32Array(P.length);for(let k=1;k<NR.length;k+=3)NR[k]=1;pg.setAttribute('normal',new THREE.BufferAttribute(NR,3));
 const pen=new THREE.Mesh(pg,ind);pen.position.y=2.12;pen.frustumCulled=false;g.add(pen);g.pen=pen;g.N=N;
 // three pegs and a cord ring on the ground: the surveyed spot
 for(let k=0;k<3;k++){const a=k*2.094+.4,p=new THREE.Mesh(new THREE.CylinderGeometry(.03,.02,.35,5),tim);p.position.set(Math.cos(a)*.9,.14,Math.sin(a)*.9);p.rotation.z=.25*Math.cos(a);p.rotation.x=-.25*Math.sin(a);g.add(p)}
 scene.add(g);return g}
function skStone(x,z){const m=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,.55,6),new THREE.MeshLambertMaterial({color:0xE9E1D0,flatShading:true}));m.position.set(x,hAt(x,z)+.25,z);const b=new THREE.Mesh(new THREE.TorusGeometry(.17,.025,5,8),new THREE.MeshLambertMaterial({color:0xC79A4B}));b.rotation.x=Math.PI/2;b.position.y=.2;m.add(b);scene.add(m);return m}
function skPlace(x,z,quiet){SK.s={x,z,used:0,seen:lots.length,d:typeof day==='number'?day:0};if(!SK.g)SK.g=skMesh();SK.g.visible=true;SK.g.position.set(x,hAt(x,z),z);SK.g.rotation.y=(x*7.3+z*3.1)%6.28;
 if(!quiet)skSay('Stake planted','The town will lean this way')}
function skPull(quiet){if(!SK.s)return;SK.s=null;if(SK.g)SK.g.visible=false;if(!quiet)skSay('Stake pulled up','')}
function skSay(a,b){if(typeof fxToast==='function')fxToast(a,b);else if(typeof log==='function')log(a+(b?'. '+b+'.':'.'))}
// the player's action: plant, move or pull up
function skUse(){if(typeof started!=='undefined'&&!started)return;const x=PL.x,z=PL.z;
 if(SK.s&&Math.hypot(x-SK.s.x,z-SK.s.z)<3)return skPull();
 if(PL.y<-2||Math.abs(PL.y-hAt(x,z))>.6)return skSay('No stake here','Stand on open ground outdoors');
 if(z>-6||z<-222||Math.abs(x)>160)return skSay('No stake here','Too close to the edge of the land');
 const c=CJ(z)*GW+CI(x);if(solid[c])return skSay('No stake here','Something already stands on this ground');
 const g=Math.abs(hAt(x+3,z)-hAt(x-3,z))+Math.abs(hAt(x,z+3)-hAt(x,z-3));if(g>2.6)return skSay('No stake here','The ground is too steep to build on');
 skPlace(x,z)}
function skInit(){
 // ride on the omen's bias term (findSite scores bias*.01), so the stake and the omen add up instead of fighting
 if(typeof findSite==='function'){const f0=findSite;findSite=function(rad,bias){return f0(rad,(x,z)=>(bias?bias(x,z):0)+skBonus(x,z)*100)}}
 addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||''))skUse()});
 const ctl=$('ctl');if(ctl){const b=document.createElement('button');b.id='skb';b.textContent='Stake';b.title="Plant the Founder's Stake where you stand: the town will lean that way (G)";b.onclick=()=>{skUse();b.blur()};ctl.appendChild(b)}
 try{if(typeof svMod==='function')svMod('stake',95,()=>({s:SK.s,st:SK.stones.map(m=>[m.position.x,m.position.z]),n:SK.n}),v=>{if(!v)return;SK.n=v.n||0;for(const p of v.st||[])SK.stones.push(skStone(p[0],p[1]));if(v.s){skPlace(v.s.x,v.s.z,1);SK.s.used=v.s.used||0;SK.s.seen=lots.length}})}catch(e){console.warn('steer: save hook not registered',e)}
 return true}
function skTick(dt){const s=SK.s;if(!s||!SK.g)return;
 // pennant ripple
 const pen=SK.g.pen,P=pen.geometry.attributes.position,N=SK.g.N,t=performance.now()/1000;for(let k=0;k<=N;k++){const u=k/N,w=.2*(1-u*.75),x=.05+u*1.15,zz=Math.sin(t*3.1-u*5)*.09*u+Math.sin(t*1.7-u*2.3)*.05*u,y=-u*.1+Math.sin(t*2.3-u*4)*.03*u;P.setXYZ(k*2,x,y+w,zz);P.setXYZ(k*2+1,x,y-w,zz)}P.needsUpdate=true;
 // each dawn while the stake stands, someone walks out to it, so a path begins (the same mechanism as the game's pioneer trails)
 if(typeof day==='number'&&day!==s.d){s.d=day;let L=null,bd=1e9;for(const l of lots)if(l.done){const d=Math.hypot(l.x-s.x,l.z-s.z);if(d<bd){bd=d;L=l}}
  if(L&&bd>6&&bd<140&&typeof astar==='function'&&typeof walk==='function'){const fx=L.x+Math.sin(L.rot||0)*((L.rad||5)+2),fz=L.z+Math.cos(L.rot||0)*((L.rad||5)+2);try{const p=astar(fx,fz,s.x,s.z);for(let k=0;k<2;k++)for(const q of p)walk(q[0],q[1],6)}catch(e){}}}
 // new lots near the stake use it up
 if(lots.length>s.seen){for(let i=s.seen;i<lots.length;i++){const l=lots[i];if(Math.hypot(l.x-s.x,l.z-s.z)<32){s.used++;skSay('Ground is broken by your stake',s.used>=2?'The stake is spent. You have a new one':'')}}s.seen=lots.length;
  if(s.used>=2){SK.stones.push(skStone(s.x,s.z));SK.n++;skPull(1)}}}
window.__steer={SK,use:skUse,place:skPlace,bonus:skBonus,tick:skTick};
