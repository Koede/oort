// ---------- feel.js: small feedback that makes walking and watching the town feel alive (Forest: light steering, quiet and slow) ----------
//  1. Footstep dust: soft puffs behind you on worn paths and the trodden earth near buildings (none on grass), more when sprinting.
//  2. Sprint: the view widens a few degrees while you run and eases back (off with the reduce-motion setting).
//  3. A building is finished: a brass toast names it (the chronicle log is hidden by the calm HUD), and amber motes rise from it
//     if you are near enough to see. Driven by the lot's done flag, never by a day number.
// Look only: no sim state, no saves, no colliders. One shared sprite pool of 14 (so at most 14 extra draw calls, usually 0 to 3).
// Inlined in the game closure. Reads: THREE, scene, cam, PL, lots, lvA, tread, CI, CJ, GW, hAt, started, QO, $, gcTown (optional).
const FX={pool:[],step:0,lx:0,lz:0,fov0:0,seen:null,toastT:0,q:[]};
function fxInit(){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
 const tx=new THREE.CanvasTexture(c);
 for(let i=0;i<14;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:0}));s.visible=false;s.life=0;scene.add(s);FX.pool.push(s)}
 FX.fov0=cam.fov;FX.lx=PL.x;FX.lz=PL.z;
 const st=document.createElement('style');st.textContent='#fxt{position:fixed;z-index:3;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translate(-50%,-8px);background:var(--panel);border:1px solid rgba(199,154,75,.55);border-radius:4px;padding:7px 16px;font-family:var(--display);letter-spacing:.1em;font-size:14px;color:var(--brass);opacity:0;transition:opacity .6s,transform .6s;pointer-events:none;text-align:center;max-width:86vw}#fxt.on{opacity:1;transform:translate(-50%,0)}#fxt small{display:block;font-family:var(--body);letter-spacing:0;color:var(--stone);font-size:13px;margin-top:1px}';document.head.appendChild(st);
 const t=document.createElement('div');t.id='fxt';t.setAttribute('role','status');document.body.appendChild(t);FX.el=t;return true}
function fxPuff(x,y,z,col,size,life,rise){let s=null;for(const p of FX.pool)if(!p.visible){s=p;break}if(!s)return;s.position.set(x,y,z);s.material.color.setHex(col);s.s0=size;s.life=s.L=life;s.rise=rise;s.visible=true;s.material.opacity=0}
function fxToast(title,sub){FX.q.push([title,sub])}
function fxTick(dt){
 if(typeof started!=='undefined'&&!started)return;
 // sprite pool
 for(const s of FX.pool)if(s.visible){s.life-=dt;if(s.life<=0){s.visible=false;continue}const k=1-s.life/s.L;s.position.y+=s.rise*dt;const sc=s.s0*(.5+1.3*k);s.scale.set(sc,sc,1);s.material.opacity=.55*Math.sin(Math.min(1,k*4)*1.5708)*(1-k)}
 // 1 and 2: how fast the player is really moving over the ground
 const dx=PL.x-FX.lx,dz=PL.z-FX.lz,d=Math.hypot(dx,dz),v=dt>0?d/dt:0;FX.lx=PL.x;FX.lz=PL.z;
 const out=PL.y>-2&&Math.abs(PL.y-hAt(PL.x,PL.z))<.25;
 if(out&&v>1&&v<30){FX.step+=d;const stride=v>9?1.5:1.15;if(FX.step>stride){FX.step=0;const c=CJ(PL.z)*GW+CI(PL.x),dusty=lvA[c]>0&&lvA[c]<3||tread[c]>3||(typeof gcTown==='function'&&typeof GV!=='undefined'&&GV.town.length&&gcTown(PL.x,PL.z)>.45);
   if(dusty&&PL.z<-2.5)fxPuff(PL.x-dx/d*.25,hAt(PL.x,PL.z)+.1,PL.z-dz/d*.25,0xCFC5AE,v>9?.75:.45,v>9?.9:.7,.35)}}
 const rm=typeof QO!=='undefined'&&QO&&QO.rm,want=FX.fov0+(!rm&&v>9&&v<30?4.5:0);if(Math.abs(cam.fov-want)>.02){cam.fov+=(want-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix()}
 // 3: buildings that have just been finished
 if(!FX.seen){FX.seen=new Set(lots.filter(l=>l.done))}
 else for(const L of lots)if(L.done&&!FX.seen.has(L)){FX.seen.add(L);fxToast(L.name||'A new building','is finished');const near=Math.hypot(L.x-PL.x,L.z-PL.z)<90;if(near){const y=hAt(L.x,L.z);for(let k=0;k<9;k++){const a=k*.7;fxPuff(L.x+Math.cos(a)*(2+k*.3),y+2+k*.9,L.z+Math.sin(a)*(2+k*.3),0xFFB85C,.9,2.2+k*.12,1.1)}}}
 // toast queue, one at a time
 if(FX.toastT>0){FX.toastT-=dt;if(FX.toastT<=.6)FX.el.classList.remove('on')}
 else if(FX.q.length){const[t,s]=FX.q.shift();FX.el.textContent=t;if(s){const sm=document.createElement('small');sm.textContent=s;FX.el.appendChild(sm)}FX.el.classList.add('on');FX.toastT=4.6}}
window.__feel={FX,toast:fxToast,puff:fxPuff};
