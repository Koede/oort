# adopt group: upperwalk (Hanging Streets Batch 2, layered path grid; 3 Dec 2026). Runs inside build.py via exec (rep, s available).
# Writes only this file plus modules/upperwalk.js. Every rep anchor matches exactly once in the built page (build.py asserts it).
# Named so it sorts AFTER pathing.py and people.py: the astar, route and moveA anchors below are the text those groups leave.
# Names added to the game closure: UPW (module), UW_N, UW_P, UW_H, UW_ET, UW_EC, UW_EN, UW_GI, UW_GJ, UW_CLS, UW_TY, UW_TL (var, so ground() may
# read them before the glue runs), uwCls, uwRoute, uwOut, uwSync, uwPC, uwClimbStart, uwClimb, uwOnP, uwActs, uwStub*. See modules/upperwalk.ADOPT.md.
# Dormant until a deck exists: with UW_N===0 every inserted branch is one integer test and the game behaves exactly as before.
_UW_JS=open(__import__('os').environ.get('UPW_JS','/mnt/project-files/oort-game/modules/upperwalk.js'),encoding='utf8').read()
_UW_CAP=4096
_UW_GLUE=r"""
// ---------- adopt group: upperwalk glue ----------
var UW_N=0,UW_P=null,UW_H=null,UW_ET=null,UW_EC=null,UW_EN=null,UW_GI=null,UW_GJ=null,UW_CLS=2,UW_TY=null,UW_TL=0,uwPC=null,uwOnP=false,uwActs=[],uwVer=-1,uwStubOn=false;
{const S=UPW.init({NC,GW,cell:(x,z)=>CJ(z)*GW+CI(x),wx,wz});UW_P=S.P;UW_H=S.H;UW_ET=S.ET;UW_EC=S.EC;UW_EN=S.EN;UW_GI=S.GI;UW_GJ=S.GJ}
// mover class (design table): 0 walker, 1 porter or anyone carrying a load (stairs only, 0.6), 2 Floor only (cart, mount), 3 builder (all, scaffold)
function uwCls(a){if(a.uwFloor||a.cart||a.mounted||a.mount)return 2;if(a.job==='builder')return 3;if(a.job==='porter'||(a.carry&&a.carry.visible))return 1;return 0}
// rebuild the graph after any change; refresh the ladder prompts for the player
// Batch 1 (modules/balcony.js, window.__BAL): every finished balcony joins the graph as a deck, keyed 'bal:<id>'; a balcony that is gone or unfinished leaves it.
// Newer balcony.js calls UPW.balcony itself with the record id: then this bridge skips that record. Checked every 30 calls (the list only changes when a builder finishes a rail). Gates (r.gate) are left to the link batch.
var uwBalK=0,uwBalSig='';
function uwBal(){const B=window.__BAL;if(!B||(uwBalK++%30))return;let sig='';const L=B.list||[];for(const r of L)if(r.state==='done')sig+=r.id+'@'+r.y+',';if(sig===uwBalSig)return;uwBalSig=sig;
 const want=new Set();for(const r of L)if(r.state==='done'){if(UPW.decks.has(String(r.id)))continue;const id='bal:'+r.id;want.add(id);if(!UPW.decks.has(id))UPW.balcony({id,x:r.x,z:r.z,nx:r.nx,nz:r.nz,y:r.y,level:r.level,house:r.house,w:r.w,d:r.d})}
 for(const id of Array.from(UPW.decks.keys()))if(id.startsWith('bal:')&&!want.has(id))UPW.remove(id)}
function uwSync(){uwBal();if(UPW.st.dirty)UPW.build();UW_N=UPW.st.N;if(uwVer!==UPW.st.ver){uwVer=UPW.st.ver;
  for(const o of uwActs){const i=acts.indexOf(o);if(i>=0)acts.splice(i,1)}uwActs=[];
  for(const L of UPW.st.ladders){const FL=['the street','the gallery','the second gallery','the third gallery','the fourth gallery','the top gallery'],lo=L.footLevel?(L.level-L.footLevel>1?FL[L.footLevel]:'the gallery below'):'the street',hi=L.level>1?FL[L.level]||'the upper gallery':'the gallery';
   uwActs.push({x:L.foot[0],z:L.foot[1],y:L.foot[2],dy:1.6,r:1.7,lab:'Climb the ladder to '+hi,fn:()=>{uwClimbStart(L,1)}},
    {x:L.land[0],z:L.land[1],y:L.land[2],dy:1.6,r:1.5,lab:'Climb down the ladder to '+lo,fn:()=>{uwClimbStart(L,0)}})}
  for(const o of uwActs)acts.push(o)}
 return UW_N}
// layered route: the start layer comes from a.lyr (set by moveA as the walker reaches points), the goal layer from ty (a deck height) when given
function uwRoute(a,tx,tz,ty){UW_CLS=uwCls(a);let s=null,t=null;UW_TY=null;UW_TL=0;
 if(a.lyr){const k=UPW.nearest(a.x,a.z,a.y,a.lyr,3);if(k>=0)s=NC+k;else a.lyr=0}
 if(ty!=null){const k=UPW.nearest(tx,tz,ty,0,3);if(k>=0){t=NC+k;UW_TY=ty;UW_TL=UPW.st.L[k]}}
 let p;if(s!=null&&s===t)p=[[tx,tz,ty,1,UW_TL,0]];else p=astar(a.x,a.z,tx,tz,s,t);
 UW_CLS=2;UW_TY=null;UW_TL=0;return p}
// goal on an upper layer: every way up passes a connector foot, so the Floor heuristic aims at the feet (min over the 6 feet nearest the goal of
// |cell to foot| + |foot to goal|). Without it the search floods the Floor under the deck until the stair's detour is paid for (7000-cap misses).
var UW_HP=new Float32Array(18),UW_HN=0;
function uwHeur(t){const k=t-NC,gi=UW_GI[k],gj=UW_GJ[k],S=UPW.st,c=S.portCells,L=[];for(const p of c){const pi=p%GW,pj=(p/GW)|0;L.push([pi,pj,Math.hypot(pi-gi,pj-gj)])}
 L.sort((a,b)=>a[2]-b[2]);UW_HN=Math.min(6,L.length);for(let q=0;q<UW_HN;q++){UW_HP[q*3]=L[q][0];UW_HP[q*3+1]=L[q][1];UW_HP[q*3+2]=L[q][2]}return UW_HN>0}
function uwHf(i,j){let m=1e9;for(let q=0;q<UW_HN;q++){const di=i-UW_HP[q*3],dj=j-UW_HP[q*3+1],v=Math.sqrt(di*di+dj*dj)+UW_HP[q*3+2];if(v<m)m=v}return .76*m}
function uwOut(s,e,tx,tz,found){const ch=[];let c=e;while(c>=0&&c!==s){ch.push(c);c=cameF[c]}ch.reverse();return UPW.emit(s,ch,tx,tz,UW_TY,UW_TL,found,UW_CLS)}
// the player on a ladder: E at the foot or the top (the beat-tap key) climbs; walking does the stairs
function uwClimbStart(L,up){uwPC={L,up,ph:0,t:0,x0:PL.x,z0:PL.z,y0:PL.y};PL.vy=0}
function uwClimb(dt){const P=uwPC,L=P.L,lx=L.foot[0],lz=L.foot[1],y0=P.up?L.foot[2]:L.top[2],y1=P.up?L.top[2]:L.foot[2];
 if(P.ph===0){P.t=Math.min(1,P.t+dt/.25);PL.x=P.x0+(lx-P.x0)*P.t;PL.z=P.z0+(lz-P.z0)*P.t;PL.y=P.y0+(y0-P.y0)*P.t;if(P.t>=1){P.ph=1;P.t=0}}
 else if(P.ph===1){const v=1.6*dt,d=y1-PL.y;if(Math.abs(d)<=v){PL.y=y1;P.ph=2;P.t=0;P.x0=PL.x;P.z0=PL.z}else PL.y+=Math.sign(d)*v;bobT+=dt*4}
 else{const tx=P.up?L.land[0]:lx,tz=P.up?L.land[1]:lz;P.t=Math.min(1,P.t+dt/.3);PL.x=P.x0+(tx-P.x0)*P.t;PL.z=P.z0+(tz-P.z0)*P.t;if(P.t>=1){PL.vy=0;uwPC=null}}
 cam.position.set(PL.x,PL.y+1.68+Math.sin(bobT)*(QO.rm?0:.03),PL.z);cam.rotation.set(pitch,yaw,0)}
// ---- stub (Batch 1 is not in yet): ?uwstub in the URL or window.OORT_UWSTUB builds a small test street on the Green with fake balconies,
// a gallery, a plank bridge, a stair, two ladders and a second-tier deck, plus plain plank meshes so it can be seen. Never on by default.
function uwStubWanted(){try{return!!(window.OORT_UWSTUB||/[?&]uwstub\b/.test(location.search))}catch(e){return false}}
var uwSO=[0,0];
// the stub street is laid out round (0,-66) in design coordinates and moved to the nearest open, level patch of walkable Floor (no solid cell, under 1.2 m of fall)
function uwStubSite(){const fits=(cx,cz)=>{let lo=1e9,hi=-1e9;for(let x=cx-9;x<=cx+9;x+=2)for(let z=cz-17;z<=cz+17;z+=2){if(solid[CJ(z)*GW+CI(x)])return false;const y=hAt(x,z);if(y<-.5)return false;lo=Math.min(lo,y);hi=Math.max(hi,y)}return hi-lo<1.2};
 const C=[];for(let x=-120;x<=120;x+=6)for(let z=-200;z<=-24;z+=6)C.push([x,z,Math.hypot(x,z+66)]);C.sort((a,b)=>a[2]-b[2]||a[0]-b[0]||a[1]-b[1]);for(const c of C)if(fits(c[0],c[1]))return[c[0],c[1]+66];return[0,0]}
function uwStubBuild(at){if(uwStubOn)return;uwStubOn=true;const w=window.OORT_UWSTUB;uwSO=at||(Array.isArray(w)?w:uwStubSite());const ox=uwSO[0],oz=uwSO[1];let base=-1e9;for(let x=-6;x<=6;x+=1.5)for(let z=-80;z<=-52;z+=2)base=Math.max(base,hAt(x+ox,z+oz));
 const y1=base+UPW.cfg.lv[1],y2=base+UPW.cfg.lv[2],h=(x,z)=>hAt(x+ox,z+oz);
 // design coordinates below; O() moves a deck or connector spec to the chosen site
 const O=o=>{if(o.pts)o.pts=o.pts.map(p=>[p[0]+ox,p[1]+oz,p[2]]);if(o.x!=null){o.x+=ox;o.z+=oz}return o},B=o=>UPW.balcony(O(o)),D=o=>UPW.deck(O(o)),K=o=>UPW.connector(O(o));
 // west row: three balconies on one frontage (x=-3, facing east) merged into a gallery run; east row: one balcony with a ladder, one alone with a ladder
 B({id:'stub:W1',x:-3,z:-70,nx:1,nz:0,y:y1,level:1,house:'stub-w1'});B({id:'stub:W2',x:-3,z:-64,nx:1,nz:0,y:y1,level:1,house:'stub-w2'});B({id:'stub:W3',x:-3,z:-58,nx:1,nz:0,y:y1,level:1,house:'stub-w3'});
 D({id:'stub:Wgal',level:1,kind:'gallery',hw:.6,pts:[[-2.4,-72,y1],[-2.4,-56,y1]]});
 B({id:'stub:E1',x:3,z:-66,nx:-1,nz:0,y:y1,level:1,house:'stub-e1',w:4});
 UPW.link('stub:Wgal','stub:E1',{id:'stub:bridge',kind:'plank'});
 B({id:'stub:E2',x:3,z:-57,nx:-1,nz:0,y:y1,level:1,house:'stub-e2'});
 K({id:'stub:stairS',kind:'stair',level:1,pts:[[-2.4,-78,h(-2.4,-78)],[-2.4,-72,y1]]});
 K({id:'stub:ladE1',kind:'ladder',level:1,pts:[[3.4,-63.6,h(3.4,-63.6)],[3.4,-63.6,y1]]});
 K({id:'stub:ladE2',kind:'ladder',level:1,pts:[[3.4,-55.4,h(3.4,-55.4)],[3.4,-55.4,y1]]});
 D({id:'stub:W2up',level:2,kind:'balcony',hw:.6,pts:[[-2.4,-62,y2],[-2.4,-57,y2]]});
 K({id:'stub:lad12',kind:'ladder',level:2,footLevel:1,pts:[[-1.7,-61.6,y1],[-1.7,-61.6,y2]]});
 uwStubDraw(base)}
function uwStubDraw(base){const G=new THREE.Group();G.name='uwstub';const wood=new THREE.MeshStandardMaterial({color:0x8a6a48,roughness:.9}),dark=new THREE.MeshStandardMaterial({color:0x5b4632,roughness:.95});
 const box=(w,hh,d,x,y,z,ry,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m||wood);o.position.set(x,y,z);o.rotation.y=ry||0;G.add(o);return o};
 for(const d of UPW.decks.values())for(let i=1;i<d.pts.length;i++){const a=d.pts[i-1],b=d.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,my=(a[2]+b[2])/2;
  // slatted planks with gaps (lattice deck), two rails, posts down to the ground every 3 m
  const n=Math.max(2,Math.round(l/.32));for(let k=0;k<n;k++){const u=(k+.5)/n;box(d.hw*2,.07,.26,a[0]+(b[0]-a[0])*u,a[2]+(b[2]-a[2])*u-.035,a[1]+(b[1]-a[1])*u,ry)}
  for(const sd of[-1,1]){const ox=Math.cos(ry)*d.hw*sd,oz=-Math.sin(ry)*d.hw*sd;box(.06,.06,l,mx+ox,my+1,mz+oz,ry,dark);box(.04,.04,l,mx+ox,my+.5,mz+oz,ry,dark)}
  const np=Math.max(1,Math.round(l/3));for(let k=0;k<=np;k++){const u=k/np,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u,y=a[2]+(b[2]-a[2])*u;
   for(const sd of[-1,1]){const ox=Math.cos(ry)*d.hw*sd,oz=-Math.sin(ry)*d.hw*sd,g=hAt(x+ox,z+oz);box(.12,y-g,.12,x+ox,(y+g)/2-.07,z+oz,0,dark);box(.07,1.05,.07,x+ox,y+.5,z+oz,0,dark)}}}
 for(const c of UPW.conns.values()){const a=c.pts[0],b=c.pts[c.pts.length-1];
  if(c.kind==='stair'){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(b[0]-a[0],b[1]-a[1]),n=Math.max(4,Math.round((b[2]-a[2])/.2));
   for(let k=0;k<n;k++){const u=(k+.5)/n,y=a[2]+(b[2]-a[2])*(k+1)/n;box(1.1,.08,l/n+.05,a[0]+(b[0]-a[0])*u,y-.04,a[1]+(b[1]-a[1])*u,ry);const g=hAt(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u);if(k%3===1)for(const sd of[-1,1])box(.1,y-g,.1,a[0]+(b[0]-a[0])*u+Math.cos(ry)*.55*sd,(y+g)/2,a[1]+(b[1]-a[1])*u-Math.sin(ry)*.55*sd,0,dark)}
   for(const sd of[-1,1])box(.05,.05,Math.hypot(l,b[2]-a[2]),(a[0]+b[0])/2+Math.cos(ry)*.55*sd,(a[2]+b[2])/2+.95,(a[1]+b[1])/2-Math.sin(ry)*.55*sd,ry,dark).rotation.x=-Math.atan2(b[2]-a[2],l)}
  else{const hgt=b[2]-a[2]+1;for(const sd of[-.22,.22])box(.06,hgt,.06,a[0],a[2]+hgt/2,a[1]+sd,0,dark);for(let y=a[2]+.3;y<b[2]+.9;y+=.3)box(.05,.04,.5,a[0],y,a[1],0,wood)}}
 scene.add(G);return G}
window.__uw={UPW,route:(a,x,z,y)=>route(a,x,z,y),moveA:(a,dt)=>moveA(a,dt),ground:(x,z,y,u)=>ground(x,z,y,u),astar:(a,b,c,d,e,f)=>astar(a,b,c,d,e,f),sync:()=>uwSync(),stub:at=>uwStubBuild(at),
 cls:a=>uwCls(a),get PL(){return PL},get acts(){return acts},get cur(){return cur},get climbing(){return uwPC},get onDeck(){return uwOnP},interact:()=>interact(),player:d=>player(d),get agents(){return agents},hAt:(x,z)=>hAt(x,z),get N(){return UW_N},cell:(x,z)=>CJ(z)*GW+CI(x),NC,get cameF(){return cameF},setYaw:(v,pt)=>{yaw=v;pitch=pt||0},so:(x,z)=>[x+uwSO[0],z+uwSO[1]],get PATHW(){return PATHW},get yaw(){return yaw}};
"""
_UW_BLOCK="// ---------- adopt group: upperwalk (upperwalk.js) ----------\n"+_UW_JS+_UW_GLUE
# 0. the search arrays hold Floor cells and upper nodes: NC + cap states
rep("gS=new Float32Array(NC),cameF=new Int32Array(NC),stamp=new Int32Array(NC)","gS=new Float32Array(NC+%d),cameF=new Int32Array(NC+%d),stamp=new Int32Array(NC+%d)"%(_UW_CAP,_UW_CAP,_UW_CAP))
# 1. module and glue in front of route() (after pathq's astar); route takes an optional deck height ty for a goal on the Overwalk.
#    Direct astar() callers (siting, wear seeding, quest trail) keep UW_CLS 2, so they never route through the upper layers.
rep("function route(a,tx,tz){RB=(((a.npcSeed||7)>>>3)%1000/1000-.5)*.16;const p=astar(a.x,a.z,tx,tz);RB=0;PATHW.dual(p);return p}",
 _UW_BLOCK+"function route(a,tx,tz,ty){RB=(((a.npcSeed||7)>>>3)%1000/1000-.5)*.16;let p;if(uwSync()){p=uwRoute(a,tx,tz,ty)}else p=astar(a.x,a.z,tx,tz);RB=0;PATHW.dual(UW_N?p.filter(q=>!(q.length>4&&q[4])):p);return p}")
# 2. pathq astar: optional start and goal states, goal heuristic for an upper node, and the upper expansion (portals on Floor cells, deck and connector
#    edges on upper nodes). Same heap, same budget, same 7000 cap; Floor costs untouched.
rep("function astar(sx,sz,tx,tz){const s=CJ(sz)*GW+CI(sx),t=CJ(tz)*GW+CI(tx);if(s===t)return[[tx,tz]];stampN++;\n const ti=t%GW,tj=(t/GW)|0,hn=PQH_N,hf=PQH_F,CAP=hn.length-8;let hl=0;const pwk=PATHW.cfg.kappa,pwm=PATHW.mu,pwt=PATHW.cfg.turn;",
 "function astar(sx,sz,tx,tz,us,ut){const s=us!=null?us:CJ(sz)*GW+CI(sx),t=ut!=null?ut:CJ(tz)*GW+CI(tx);if(s===t)return[[tx,tz]];stampN++;\n const ti=t<NC?t%GW:UW_GI[t-NC],tj=t<NC?(t/GW)|0:UW_GJ[t-NC],hn=PQH_N,hf=PQH_F,CAP=hn.length-8;let hl=0;const pwk=PATHW.cfg.kappa,pwm=PATHW.mu,pwt=PATHW.cfg.turn;"
 "const uwQ=UW_CLS,uwHo=t>=NC&&uwQ!==2&&uwHeur(t),uwX=c=>{const g=gS[c];for(let e=c<NC?UW_P[c]:UW_H[c-NC];e>=0;e=UW_EN[e]){const k=UW_EC[e*4+uwQ];if(k>=1e8)continue;const n=UW_ET[e],ng=g+k;"
 "if(stamp[n]!==stampN||ng<gS[n]){stamp[n]=stampN;gS[n]=ng;cameF[n]=c;if(hl<CAP){const ei=(n<NC?n%GW:UW_GI[n-NC])-ti,ej=(n<NC?(n/GW)|0:UW_GJ[n-NC])-tj,f=ng+(uwHo&&n<NC?uwHf(n%GW,(n/GW)|0):.76*Math.sqrt(ei*ei+ej*ej));"
 "let q=hl++;while(q>0){const p=(q-1)>>1;if(hf[p]<=f)break;hn[q]=hn[p];hf[q]=hf[p];q=p}hn[q]=n;hf[q]=f}}}};")
rep("if(c===t){found=true;break}if(++ex>7000)break;\n  const j=(c/GW)|0,i=c-j*GW,g=gS[c]",
 "if(c===t){found=true;break}if(++ex>7000)break;\n  if(UW_N&&uwQ!==2&&(c>=NC||UW_P[c]>=0)){uwX(c);if(c>=NC)continue}\n  const j=(c/GW)|0,i=c-j*GW,g=gS[c]")
rep("if(hl<CAP){const ei=ni-ti,ej=nj-tj,f=ng+.76*Math.sqrt(ei*ei+ej*ej);","if(hl<CAP){const ei=ni-ti,ej=nj-tj,f=ng+(uwHo?uwHf(ni,nj):.76*Math.sqrt(ei*ei+ej*ej));")
# the pathing group's turn cost reads the parent cell; a parent that is an upper node has no grid direction (garbage would make the cost negative)
rep("pc=cameF[c];let pdx=0,pdz=0,pnn=1;if(pc>=0&&pc!==c){","pc=cameF[c];let pdx=0,pdz=0,pnn=1;if(pc>=0&&pc<NC&&pc!==c){")
rep("if(!found){const out=[];let c=bn;while(c>=0&&c!==s){out.push([wx(c%GW),wz((c/GW)|0)]);c=cameF[c]}out.reverse();out.push([tx,tz]);return out}",
 "if(!found&&UW_N&&uwQ!==2)return uwOut(s,bn,tx,tz,0);if(found&&UW_N&&uwQ!==2)return uwOut(s,t,tx,tz,1);\n if(!found){const out=[];let c=bn;while(c>=0&&c!==s){out.push([wx(c%GW),wz((c/GW)|0)]);c=cameF[c]}out.reverse();out.push([tx,tz]);return out}")
# 3. moveA: a.lyr follows the points (w[4]); stairs walk (never the ladder pose), at w[3] of walking speed with height rising evenly;
#    ladders climb at w[3] of the walker's speed; a walker on a deck handed a plain Floor point by other code is re-routed down a connector
#    instead of stepping off the edge; nobody settles (side-steps) on a deck.
rep("function moveA(a,dt){a.climb=0;if(a.path.length){const w=a.path[0],tx=w[0],tz=w[1],dx=tx-a.x,dz=tz-a.z,l=Math.hypot(dx,dz);",
 "function moveA(a,dt){a.climb=0;if(a.path.length){const w=a.path[0],tx=w[0],tz=w[1],dx=tx-a.x,dz=tz-a.z,l=Math.hypot(dx,dz);"
 "if(w.length>4)a.lyr=w[4];else if(w.length===2&&a.lyr){if(UW_N&&!a.uwR){a.uwR=1;const g=a.path[a.path.length-1];a.path=route(a,g[0],g[1],g.length>4?g[2]:null);a.uwR=0;a.mv=0;return}a.lyr=0}")
rep("if(Math.abs(dy)>.05&&Math.abs(dy)>l*.6){const s=1.7*dt*(hungry?.7:1);",
 "if(Math.abs(dy)>.05&&w[5]!==1&&w[5]!==3&&Math.abs(dy)>l*.6){const s=(w[3]?a.sp*w[3]:1.7)*dt*(hungry?.7:1);")
rep("const s=Math.min(a.sp,2)*dt;a.y+=clamp(dy,-s,s);","const s=Math.min(a.sp,2)*(w[3]||1)*dt*(w.length>5&&l>.01?l/Math.hypot(l,dy):1);a.y+=w.length>5&&l>s?dy*s/l:clamp(dy,-s,s);")
# the gardeners' route wrapper (modules/gardeners.js) keeps its two arguments; pass the deck height through
rep("return _route(a,tx,tz);\n","return _route(a,tx,tz,ty);\n")
rep("route=function(a,tx,tz){if(!CELLS","route=function(a,tx,tz,ty){if(!CELLS")
rep("try{return _route(a,tx,tz)}finally{","try{return _route(a,tx,tz,ty)}finally{")
rep("}else{a.mv=0;if(!a.rt&&a.y>-2){const o=wnNear(a)","}else{a.mv=0;if(!a.rt&&!a.lyr&&a.y>-2){const o=wnNear(a)")
# 4. ground(): deck and stair surfaces join the collector, so the player stands on them and walkers snap to them
rep("if(typeof wtFloor==='function'){const wb=wtFloor(x,z);if(wb!=null)t(wb)}return b}","if(typeof wtFloor==='function'){const wb=wtFloor(x,z);if(wb!=null)t(wb)}if(UW_N)UPW.ground(x,z,t);return b}")
# 5. player: ladder climb state, deck colliders ignored above the Floor's buildings, no Floor wear from the Overwalk, prompts by layer
rep("function player(dt){","function player(dt){if(uwStubWanted()&&!uwStubOn&&started)uwStubBuild();uwSync();uwOnP=!!(UW_N&&UPW.on(PL.x,PL.z,PL.y));if(uwPC){uwClimb(dt);return}")
# anchor on the collider test only: other groups wrap the rest of this line (the balcony group's __BAL check, for one)
rep("!((PL.y>-2||HLV===-1)&&blocked(x,z))","!((PL.y>-2||HLV===-1)&&!(UW_N&&UPW.on(x,z,g))&&blocked(x,z))")
rep("if(l>.1&&on){bobT+=dt*s*1.5;if(PL.y>-2)walk(PL.x,PL.z,dt*s*.25)}","if(l>.1&&on){bobT+=dt*s*1.5;if(PL.y>-2&&!(UW_N&&UPW.on(PL.x,PL.z,PL.y)))walk(PL.x,PL.z,dt*s*.25)}")
rep("if(d<nd&&Math.abs(a.y-PL.y)<4&&","if(d<nd&&Math.abs(a.y-PL.y)<(UW_N?2.2:4)&&")
rep("(a.y!=null?Math.abs(PL.y-a.y)<(a.dy||4):PL.y>-2)","(a.y!=null?Math.abs(PL.y-a.y)<(a.dy||(uwOnP?2.2:4)):PL.y>-2&&!uwOnP)")
