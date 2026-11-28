// ---------- QoL first cut (QoL ship list v1.0 items 2 and 3; every number is a tuning guess) ----------
// Sprint x1.8 (not while talking), click-to-walk along the walkers' route, and time controls Pause, x1, x2, x4, x8, x16
// with automatic drops to x1 for conversations and big moments. Pause stops the simulation only; you can still look and walk.
var QL={route:null,ri:0,stopA:null,mark:null,auto:{talk:1,event:1,torrent:1,warn:1},torrent:0};
// world direction to the player's local stick (inverse of the move transform in player())
function qlSteer(){const R=QL.route;if(!R)return null;while(QL.ri<R.length-1&&Math.hypot(R[QL.ri][0]-PL.x,R[QL.ri][1]-PL.z)<1.1)QL.ri++;
 const[tx,tz]=R[QL.ri],last=QL.ri>=R.length-1,a=QL.stopA,d=Math.hypot(tx-PL.x,tz-PL.z);
 if(a&&Math.hypot(a.x-PL.x,a.z-PL.z)<1.15||last&&d<.5){qlStop();return null}
 // give up if something the route doesn't know about (a wall, a crowd) holds us for 1.5 s
 const now=performance.now();if(!QL.lp||Math.hypot(QL.lp[0]-PL.x,QL.lp[1]-PL.z)>.4)QL.lp=[PL.x,PL.z,now];else if(now-QL.lp[2]>1500){qlStop();return null}
 const dx=(tx-PL.x)/d,dz=(tz-PL.z)/d,sn=Math.sin(yaw),cs=Math.cos(yaw);return[cs*dx-sn*dz,-sn*dx-cs*dz]}
function qlStop(){QL.route=null;QL.lp=null;QL.stopA=null;if(QL.mark)QL.mark.visible=false}
// the ground point under the cursor (or the crosshair while the mouse is captured): march the ray until it meets the terrain
const _qlR=new THREE.Raycaster(),_qlV=new THREE.Vector2();
function qlClick(cx,cy){const lock=document.pointerLockElement===cv;_qlV.set(lock?0:cx/innerWidth*2-1,lock?0:-(cy/innerHeight)*2+1);_qlR.setFromCamera(_qlV,cam);
 const o=_qlR.ray.origin,d=_qlR.ray.direction;let hit=null;for(let t=1;t<160;t+=.5){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(y<=hAt(x,z)+.05){hit=[x,z];break}}if(!hit)return;
 let A=null,bd=1.6;for(const a of agents){const q=Math.hypot(a.x-hit[0],a.z-hit[1]);if(q<bd){bd=q;A=a}}
 const P=PL.y>-2?astar(PL.x,PL.z,hit[0],hit[1]):[];QL.route=P.length?P:[hit];if(!P.length||Math.hypot(P[P.length-1][0]-hit[0],P[P.length-1][1]-hit[1])>1.5)QL.route.push(hit);QL.ri=0;QL.stopA=A;
 if(!QL.mark){QL.mark=new THREE.Mesh(new THREE.RingGeometry(.35,.5,24),new THREE.MeshBasicMaterial({color:0xf1d27a,transparent:true,opacity:.8,depthWrite:false}));QL.mark.rotation.x=-PI/2;scene.add(QL.mark)}
 QL.mark.position.set(hit[0],hAt(hit[0],hit[1])+.06,hit[1]);QL.mark.visible=true}
// time: index 0 is pause
function qlSpeed(i){spI=Math.max(0,Math.min(SPD.length-1,i));$('spd').textContent=spI?'Time ×'+SPD[spI]:'Paused';$('spd').classList.toggle('on',!spI)}
function qlDrop(kind,why){if(!started||spI<=1||!QL.auto[kind])return;qlSpeed(1);if(why)log(`Time slows to ×1: ${why}.`)}
function qlInit(){let t0=0,mv=0,wasLock=false;
 cv.addEventListener('mousedown',e=>{t0=performance.now();mv=0;wasLock=document.pointerLockElement===cv});
 addEventListener('mousemove',e=>{mv+=Math.abs(e.movementX)+Math.abs(e.movementY)});
 addEventListener('mouseup',e=>{if(started&&e.button===0&&(wasLock||!cv.requestPointerLock)&&performance.now()-t0<300&&mv<10)qlClick(e.clientX,e.clientY)});
 addEventListener('keydown',e=>{if(!started)return;if(e.code==='KeyP'||e.code==='Pause')qlSpeed(spI?0:1);if(e.code==='Minus'||e.code==='NumpadSubtract')qlSpeed(spI-1);if(e.code==='Equal'||e.code==='NumpadAdd')qlSpeed(spI+1)});
 addEventListener('keydown',e=>{if(!started)return;if(e.code==='KeyO')qsOpen();if(e.code==='KeyL')qlLedger();if(e.code==='KeyN'){QL.needs=!QL.needs;ndDraw()}if(e.code==='KeyJ'&&QA.length){QL.pin=QA[(QA.indexOf(QL.pin)+1)%QA.length];qHud()}if(e.code==='Escape'&&$('qp'))$('qp').hidden=true});
 qsLoad();qlSpeed(1);const st=document.createElement('style');st.textContent='@keyframes ndp{50%{transform:scale(1.08);background:rgba(232,180,74,.25)}}';document.head.appendChild(st)}
// ---------- omen forecast (item 4): tomorrow's flow from the same river the seers read; right 9 days in 10, never changes the river ----------
const qlFl=(c,t)=>clamp(.5+.33*Math.sin(t*1.9+c.ph)+.22*Math.sin(t*.63+c.ph*2)+.08*Math.sin(t*6.1+c.ph),.03,1);
function qlForecast(){const c=CAVES.find(c=>c.n===omen.n)||CAVES[0];let s=step(qlFl(c,Math.floor(T)+1.3));const h=((WORLD_SEED^(day*2654435761))>>>0)%20;if(h<2)s=Math.max(0,Math.min(3,s+(h?1:-1)));
 return` Tomorrow the seers expect ${STEP[s]}.`+(s===3?' A Torrent: builders at full haste, the fords run high, and big things tend to happen.':'')}
// ---------- every slowdown names its cause (item 9, gentle failure) ----------
function qlWhy(){const r=qlWhy0();if(r&&r!==QL.why)qlDrop('warn',r.slice(3).toLowerCase());QL.why=r;return r}
function qlWhy0(){if(!started||!lots.seeded)return'';const pop=agents.length,b=8+EF.bl()*(4+Math.min(3,EF.bl()/10|0));
 if(ST.bread<pop*.7)return' · Slowed: bread is short, so nobody new will settle';if(pop>=Math.min(160,b))return' · Waiting for homes: every bed is taken until the next house is finished';
 if(EC&&!ecCanFund())return' · Slowed: the Hearth Fund is too low to start new building';if(ST.ashlar+ST.rough*48<1000)return' · Slowed: dressed stone is short';return''}
// ---------- settings (items 8 and 10): saved in this browser, never touch the seed or the simulation ----------
var QO={diff:'Gentle',hints:1,text:100,rm:0,low:0,money:'coins',preset:'Standard'};
const QS_PRESET={Relaxed:{diff:'Gentle',hints:1,auto:{talk:1,event:1,torrent:1,warn:1}},Standard:{diff:'Gentle',hints:1,auto:{talk:1,event:1,torrent:1,warn:1}},'Hands-on':{diff:'Standard',hints:0,auto:{talk:0,event:1,torrent:0,warn:1}}};
function qsLoad(){try{const o=JSON.parse(localStorage.getItem('oort.settings')||'null');if(o){Object.assign(QO,o);if(o.auto)Object.assign(QL.auto,o.auto)}}catch(e){}qsApply()}
function qsSave(){try{localStorage.setItem('oort.settings',JSON.stringify(Object.assign({},QO,{auto:QL.auto})))}catch(e){}}
function qsApply(){const z=QO.text/100;for(const id of['hud','bot','ctl','keys','qp'])if($(id))$(id).style.zoom=z;R.setPixelRatio(QO.low?1:Math.min(devicePixelRatio||1,1.75));R.setSize(innerWidth,innerHeight)}
function qlPanel(html){let p=$('qp');if(!p){p=document.createElement('div');p.id='qp';p.className='pin';p.style.cssText='left:50%;top:50%;transform:translate(-50%,-50%);max-width:min(560px,92vw);max-height:80vh;overflow:auto;z-index:5;font-size:14px;line-height:1.45';document.body.appendChild(p);p.style.zoom=QO.text/100}
 if(html==null||p.dataset.k===html.slice(0,24)&&!p.hidden){p.hidden=true;p.dataset.k='';return}p.innerHTML=html+'<div style="margin-top:10px;opacity:.7">Esc or the same key closes this.</div>';p.hidden=false;p.dataset.k=html.slice(0,24);if(document.pointerLockElement)document.exitPointerLock()}
function qsHtml(){const opt=(k,v)=>`<button data-k="${k}" data-v="${v}" style="margin:2px;${String(QO[k])===String(v)?'outline:2px solid #c79a4b':''}">${v}</button>`,tog=(lab,k,o)=>`<label style="display:block"><input type="checkbox" data-t="${k}" ${(o||QO)[k]?'checked':''}> ${lab}</label>`;
 return`<h3 style="margin:0 0 6px">Settings</h3><div>Preset: ${['Relaxed','Standard','Hands-on'].map(v=>opt('preset',v)).join('')}</div>
 <div>Difficulty: ${['Gentle','Standard','Hard'].map(v=>opt('diff',v)).join('')}<br><span style="opacity:.75">Gentle: nothing you build is ever lost and nobody leaves while there is food. (Bad events are not in the game yet, so for now the three play the same.)</span></div>
 <div>Text size: ${[90,100,125,150,200,250].map(v=>opt('text',v)).join('')}</div><div>Money: ${['coins','drips'].map(v=>opt('money',v)).join('')}</div>
 ${tog('Hints','hints')}${tog('Reduced motion (no head bob)','rm')}${tog('Low-spec mode (sharper frame rate, fewer particles)','low')}
 <div style="margin-top:6px">Slow time to ×1 automatically for:</div>${tog('conversations','talk',QL.auto)}${tog('big town events','event',QL.auto)}${tog('the first Torrent','torrent',QL.auto)}${tog('new warnings','warn',QL.auto)}`}
function qsOpen(){qlPanel(qsHtml());const p=$('qp');p.onclick=e=>{const t=e.target;if(t.dataset.k){const k=t.dataset.k,v=t.dataset.v;if(k==='preset'){const P=QS_PRESET[v];Object.assign(QO,{diff:P.diff,hints:P.hints,preset:v});Object.assign(QL.auto,P.auto)}else QO[k]=k==='text'?+v:v;qsSave();qsApply();p.innerHTML='';qlPanel(qsHtml());qsOpen()}};
 p.onchange=e=>{const k=e.target.dataset.t;if(!k)return;if(k in QL.auto)QL.auto[k]=e.target.checked?1:0;else QO[k]=e.target.checked?1:0;qsSave();qsApply()}}
// ---------- ledger, basic (item 11): every line is a real transfer ----------
function qlLedger(){if(!EC)return qlPanel('<h3>Ledger</h3>Money is not running in this world.');const P=EC.pl||[],td=P.filter(e=>e.d===day),inn=td.filter(e=>e.v>0),out=td.filter(e=>e.v<0),l=EC.last||{};
 const row=e=>`<div>${e.v>0?'+':'−'} ${fmtC(Math.abs(e.v))} · ${e.why} (${e.who})</div>`;
 qlPanel(`<h3 style="margin:0 0 6px">Ledger, day ${day}</h3><div><b>Your purse:</b> ${fmtC(EC.player.v)}</div><div style="margin-top:6px"><b>Today in</b> (${fmtC(inn.reduce((s,e)=>s+e.v,0))})</div>${inn.map(row).join('')||'<div style="opacity:.7">nothing yet</div>'}
 <div style="margin-top:6px"><b>Today out</b> (${fmtC(-out.reduce((s,e)=>s+e.v,0))})</div>${out.map(row).join('')||'<div style="opacity:.7">nothing yet</div>'}
 <div style="margin-top:6px"><b>Earlier</b></div>${P.filter(e=>e.d!==day).slice(-8).reverse().map(e=>`<div style="opacity:.8">Day ${e.d}: ${e.v>0?'+':'−'} ${fmtC(Math.abs(e.v))} · ${e.why}</div>`).join('')||'<div style="opacity:.7">none</div>'}
 <div style="margin-top:8px"><b>The town</b> (read only): Crown Chest ${fmtC(EC.chest.v)} · Hearth Fund ${fmtC(EC.hearth.v)} · Tower Fund ${fmtC(EC.tower.v)}. Last payday the town paid ${fmtC(l.wages||0)} in wages${l.owed?` and still owes ${fmtC(l.owed)}`:''}.</div>`)}
// low-spec suggestion: under 30 fps for 20 s
var QF={t:0,n:0,said:0};function qlFps(dt){if(QO.low||QF.said||!started)return;QF.t+=dt;QF.n++;if(QF.t>=20){if(QF.n/QF.t<30){QF.said=1;log('The game is running slowly here. Low-spec mode in Settings (O) may help.')}QF.t=QF.n=0}}
// ---------- needs overlay (item 7, key N): Water, Food, Bricks, Workers; green, amber under 1.5 days of cover, red under 0.75 ----------
// Each state has a word and a mark (✓ ! ✕), never colour alone. It reads the town's numbers and computes no simulation.
var ND={use:[],ash:0,seen:{}};
function ndDawn(){if(!ND)return;ND.use.push(ND.ash);ND.ash=0;if(ND.use.length>3)ND.use.shift()}
function ndRows(){const pop=Math.max(1,agents.length),use=Math.max(60,ND.use.length?ND.use.reduce((s,v)=>s+v,0)/ND.use.length:0),sites=lots.filter(l=>l.active&&!l.done);
 const short=sites.filter(l=>l.builders.length<Math.min(l.crew,2)).length,idle=agents.filter(a=>a.cls==='worker'&&!a.job&&!a.lot).length;
 const lvl=c=>c<.75?2:c<1.5?1:0;
 return[['Water','💧',0,'The Murmur supplies everyone. Wells and aqueducts come later.'],
  ['Food','🍞',lvl(ST.bread/pop),`${(ST.bread/pop).toFixed(1)} days of bread for ${pop} people (${ST.bread|0} loaves).`],
  ['Bricks','🧱',lvl(ST.ashlar/use),`${(ST.ashlar/use).toFixed(1)} days of dressed stone at about ${use|0} a day (${ST.ashlar|0} in the yard).`],
  ['Workers','⚒',short&&!idle?(sites.some(l=>!l.builders.length)?2:1):0,`${sites.length} sites rising, ${short} short of builders, ${idle} builders free.`]]}
function ndDraw(){let e=$('needs');if(!QL.needs){if(e)e.hidden=true;return}
 if(!e){e=document.createElement('div');e.id='needs';e.className='pin';e.style.cssText='top:calc(58px + env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));font-size:13.5px;line-height:1.5;min-width:210px';document.body.appendChild(e);e.style.zoom=QO.text/100}
 e.hidden=false;const W=['ok','low','short'],M=['✓','!','✕'],C=['#7fc98a','#e8b44a','#e2614f'];
 e.innerHTML='<b>Needs</b> <span style="opacity:.6">(N)</span>'+ndRows().map(([n,ic,l,t])=>{const first=l===1&&!ND.seen[n];if(l)ND.seen[n]=1;return`<div title="${t}" style="cursor:help${first?';animation:ndp 1s 2':''}"><span style="display:inline-block;width:1.4em">${ic}</span>${n}: <b style="color:${C[l]}">${M[l]} ${W[l]}</b></div>`}).join('')}
// ---------- quest next step, pins and the waypoint trail (items 5 and 6) ----------
// The quest line says what to do next in plain words, with the wait when the city has to catch up. The pinned quest
// draws light motes along the walkers' route for the next 40 m, re-routed every second, and a compass tick when off-screen.
function qlTarget(id){const st=QSTEPS[id][QS[id].s];if(!st)return null;if(st[0]==='act'){const p=st[2]();return p&&{x:p[0],z:p[1],y:p===CAVE?CAVE[2]:null,lab:st[1]}}
 if(st[0]==='talk'){const a=agents.find(a=>a.name===st[2]);return a?{x:a.x,z:a.z,a,lab:st[1]}:null}return null}
function qlNote(id){const st=QSTEPS[id][QS[id].s];if(!st)return'';if(st[0]==='talk'&&!agents.some(a=>a.name===st[2]))return` <span style="opacity:.75">(${st[2].split(' ')[0]} has not come to Oort yet; they arrive as the town grows, likely within a few days)</span>`;
 if(st[0]==='act'&&/site|building|house going up/i.test(st[1])&&!lots.some(l=>l.active&&!l.done&&l.kind!=='great'))return' <span style="opacity:.75">(waiting for the next site to open, usually within a day)</span>';
 const t=qlTarget(id);if(!t)return'';const d=Math.hypot(t.x-PL.x,t.z-PL.z),ang=Math.atan2(t.x-PL.x,-(t.z-PL.z)),dir=['north','north-east','east','south-east','south','south-west','west','north-west'][((Math.round(ang/(PI/4))%8)+8)%8];
 return d<4?' <span style="opacity:.75">(here)</span>':` <span style="opacity:.75">(${Math.round(d)} m ${dir})</span>`}
var QTR={pts:null,t:0,m:null,arrow:null};
function trTick(dt){if(!started)return;const id=QL.pin&&QA.includes(QL.pin)?QL.pin:QA[0];const t=id&&qlTarget(id);if(!QTR.m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(60),3));
  QTR.m=new THREE.Points(g,new THREE.PointsMaterial({color:0x7fe8ff,size:.22,map:(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(160,240,255,.7)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)})(),transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));QTR.m.frustumCulled=false;scene.add(QTR.m);
  QTR.arrow=document.createElement('div');QTR.arrow.style.cssText='position:fixed;left:50%;top:50%;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:16px solid #bff4ff;opacity:.85;pointer-events:none;z-index:3';document.body.appendChild(QTR.arrow)}
 const far=t?Math.hypot(t.x-PL.x,t.z-PL.z):0,on=t&&far>3&&PL.y>-2&&t.y==null;QTR.m.visible=!!on;
 if(on&&(QTR.t-=dt)<=0){QTR.t=1;QTR.pts=astar(PL.x,PL.z,t.x,t.z);if(!QTR.pts.length)QTR.pts=[[t.x,t.z]]}
 if(on&&QTR.pts){const p=QTR.m.geometry.attributes.position.array,ph=nowT/400;let k=0,acc=0,px=PL.x,pz=PL.z;
  for(const[x,z]of QTR.pts){const sx=x-px,sz=z-pz,l=Math.hypot(sx,sz);for(let s=2-(acc%2);s<=l&&k<20;s+=2){if(acc+s<2.5)continue;const u=s/l,X=px+sx*u,Z=pz+sz*u;p[k*3]=X;p[k*3+1]=hAt(X,Z)+.35+.12*Math.sin(ph+k*.7);p[k*3+2]=Z;k++}acc+=l;px=x;pz=z;if(k>=20)break}
  for(let i=k;i<20;i++)p[i*3+1]=-999;QTR.m.geometry.attributes.position.needsUpdate=true}
 // compass tick: shown when the target is behind or to the side
 if(!t||far<3){QTR.arrow.style.display='none';return}const v=new THREE.Vector3(t.x,(t.y!=null?t.y:hAt(t.x,t.z))+1.5,t.z).project(cam),vis=v.z<1&&Math.abs(v.x)<.9&&Math.abs(v.y)<.9;
 if(vis){QTR.arrow.style.display='none';return}let ax=v.x,ay=v.y;if(v.z>1){ax=-ax;ay=-ay}const a=Math.atan2(ax,ay),R=Math.min(innerWidth,innerHeight)*.38;
 QTR.arrow.style.display='block';QTR.arrow.style.transform=`translate(${Math.sin(a)*R-9}px,${-Math.cos(a)*R-8}px) rotate(${a}rad)`}
// ---------- draw-call budget (QA P0: under 400 calls) ----------
// People far from the camera are drawn as one instanced figure each (one draw call for all of them); the house's furniture
// is hidden while you are outside and away from the door. Neither changes the simulation.
var LOD={m:null,n:0,hi:null,hv:-1};const LODC={worker:0x8a6a47,seer:0x2b3b84,merchant:0x2f8f8a,artisan:0xb25a3a,scholar:0x6e2a24,common:0x9a8f80,ruler:0x51346a,warden:0x3a3c42,queen:0xd9b25a,guide:0x55d8f0};
function lodTick(){if(!started)return;if(!LOD.m){const g=new THREE.CylinderGeometry(.2,.27,1.62,7);g.translate(0,.81,0);LOD.m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial(),400);LOD.m.frustumCulled=false;scene.add(LOD.m);LOD.c=new THREE.Color;LOD.o=new THREE.Object3D}
 const cx=cam.position.x,cz=cam.position.z,R1=QO.low?20:32,R2=QO.low?120:220;let n=0;
 for(const a of agents){const d=Math.hypot(a.x-cx,a.z-cz),far=d>R1;if(a.g.visible===far)a.g.visible=!far;if(!far||d>R2||n>=400)continue;
  LOD.o.position.copy(a.g.position);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++}
 LOD.m.count=n;LOD.m.instanceMatrix.needsUpdate=true;if(LOD.m.instanceColor)LOD.m.instanceColor.needsUpdate=true;
 // the house interior
 if(typeof home==='undefined'||!home||!home.group)return;if(!LOD.hi){LOD.hi=[];const sk=new Set();for(const n of['roof','ceiling']){const g=home.group.getObjectByName(n);if(g)g.traverse(o=>sk.add(o))}const v=new THREE.Vector3();
  home.group.updateMatrixWorld(true);home.group.traverse(o=>{if(!(o.isMesh||o.isSprite)||sk.has(o)||!o.geometry)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const s=o.geometry.boundingSphere;v.copy(s.center).applyMatrix4(o.matrixWorld);
   if(s.radius*o.matrixWorld.getMaxScaleOnAxis()<1.6&&home.inside(v.x,v.z))LOD.hi.push(o)})}
 const ds=home.doorstep,show=home.inside(PL.x,PL.z)||ds&&Math.hypot(PL.x-ds.x,PL.z-ds.z)<6?1:0;if(show!==LOD.hv){LOD.hv=show;for(const o of LOD.hi){if(!show){o.userData.lv=o.visible;o.visible=false}else o.visible=o.userData.lv!==false}}}
// ---------- away summary and offline catch-up (QoL item 1, on engine E4 save and resume) ----------
// After a resume, the town catches up on the time you were away (real time at x1, capped at 8 game days), then a card of at
// most six lines says what was built, who came, what happened, which needs are short, and where you left off.
function awResumed(meta){if(!meta||!meta.savedAt)return;const away=(Date.now()-meta.savedAt)/1000,days=Math.min(8,away/DAY);
 const b0=built,p0=agents.length,names=new Set(agents.map(a=>a.name)),bz0=BZ.open,sm0=SM.arrived,d0=day;
 const done=()=>{fast=false;OORT.clock.paused=false;hud();if(days<1&&away<3*86400)return;
  const L=[],nb=built-b0,np=agents.length-p0,newN=agents.filter(a=>!names.has(a.name)).slice(0,3).map(a=>a.name);
  L.push(nb>0?`${nb} new building${nb>1?'s':''} finished.`:'No new buildings finished.');
  L.push(np>0?`${np} newcomer${np>1?'s':''} settled${newN.length?', among them '+newN.join(', '):''}.`:'Nobody new arrived.');
  const ev=[];if(!bz0&&BZ.open)ev.push('the Market Ring opened');if(!sm0&&SM.arrived)ev.push('Nasir Anvilbridge set up his forge');if(ev.length)L.push('Meanwhile '+ev.join(' and ')+'.');
  const red=ndRows().filter(r=>r[2]===2).map(r=>r[0].toLowerCase());if(red.length)L.push('Short now: '+red.join(', ')+'.');
  const q=QA[0]&&QD.find(x=>x.id===QA[0]),st=q&&QSTEPS[q.id][QS[q.id].s];L.push(q&&st?`You were on ${q.title}: ${st[1].toLowerCase()}.`:`You left off on day ${meta.day}, near ${PL.y<-2?'the caves':'the '+(Math.hypot(PL.x-11.5,PL.z+3.6)<15?'house':'town')}.`);
  qlPanel(`<h3 style="margin:0 0 6px">While you were away (${days>=1?Math.floor(days)+' day'+(days>=2?'s':''):'a short while'}, now day ${day})</h3>`+L.slice(0,6).map(l=>`<div>${l}</div>`).join(''))};
 if(days*DAY<5)return done();log(`Catching up on the ${days>=1?Math.floor(days)+" days":"time"} you were away…`);fast=true;OORT.clock.paused=true;
 const it=OORT.clock.runSliced(days*DAY,{step:1,perSlice:240});const go=()=>{const t=performance.now();let r;do{r=it.next()}while(!r.done&&performance.now()-t<40);if(r.done)done();else setTimeout(go,0)};go()}
