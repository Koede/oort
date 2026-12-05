# adopt group: zsimport (rules proved in the top-down simulator, ported to the game; 4 Dec 2026). Runs inside build.py via exec (rep, s available).
# Named z* so it runs after pathing.py (pq astar cost line) and wornpath.py (WPinc, route). Prefix SIMP. QA handle: window.__SIMP.
#  1. Fields are for farm work only. A mask of the wheat plots (fence 10.4 x 8.4 m) adds a heavy cost to every non-farmer route through a field cell
#     (they go round when any way exists), and no footstep wears a field cell (tread, lvA and the rut edges all skip it).
#  2. Spurs. A finished building whose door is more than 5 m (and less than 45 m) from the nearest worn path gets a short spur laid from its
#     door to that path along the game's own A* route, as real worn-path edges. Once per building, found at each dawn (3 a dawn at most). No day numbers.
_SIMP = r"""
// ---------- adopt group: zsimport (fields for farm work only; door spurs) ----------
var SIMPFM=null,SIMPn=-1,SIMPfarm=false;const SIMPP=25;
function SIMPfld(){const P=typeof plots!=='undefined'?plots:null;if(!SIMPFM)SIMPFM=new Uint8Array(NC);if(!P||P.length===SIMPn)return;SIMPn=P.length;SIMPFM.fill(0);
 for(const p of P)for(let j=CJ(p.z-4.8);j<=CJ(p.z+4.8);j++)for(let i=CI(p.x-5.6);i<=CI(p.x+5.6);i++)if(Math.abs(wx(i)-p.x)<=5.6&&Math.abs(wz(j)-p.z)<=4.8)SIMPFM[j*GW+i]=1}
const SIMPs={spurs:0,skipped:0,len:0};
function SIMPdoor(L){const r=(L.rad||5)+2;return[L.x+Math.sin(L.rot||0)*r,L.z+Math.cos(L.rot||0)*r]}
function SIMPspur(L){const d=SIMPdoor(L);if(solid[CJ(d[1])*GW+CI(d[0])]&1)return 0;let best=-1,bd=1e9;
 for(let c=0;c<NC;c++){if(tread[c]<6||(solid[c]&1)||SIMPFM[c])continue;const dd=Math.hypot(wx(c%GW)-d[0],wz((c/GW)|0)-d[1]);if(dd<bd){bd=dd;best=c}}
 if(best<0||bd<=5||bd>45)return 0;const tx=wx(best%GW),tz=wz((best/GW)|0),p=astar(d[0],d[1],tx,tz).filter(q=>q.length<3);let px=d[0],pz=d[1],n=0;
 for(const q of p){const cells=window.__wornpath.line(px,pz,q[0],q[1],8);for(const c of cells)if(lvA[c]===1&&typeof dab==='function'){dab(c,1);n++}px=q[0];pz=q[1]}
 SIMPs.len+=bd;return 1}
function SIMPdawn(){if(typeof lots==='undefined'||!window.__wornpath)return;SIMPfld();let n=0;
 for(const L of lots){if(n>=3)break;if(!L.done||L.spur||L.castle)continue;L.spur=1;n++;if(SIMPspur(L))SIMPs.spurs++;else SIMPs.skipped++}}
OORT.on('dawn','simport',()=>{try{SIMPdawn()}catch(e){console.warn('[SIMP] dawn',e)}},{order:71});
window.__SIMP={get mask(){SIMPfld();return SIMPFM},S:SIMPs,spurNow:SIMPdawn,door:SIMPdoor};
"""
rep("function WPinc(a,b,amt,cart){if(solid[a]&1||solid[b]&1||", _SIMP + "function WPinc(a,b,amt,cart){if(solid[a]&1||solid[b]&1||(SIMPFM&&(SIMPFM[a]||SIMPFM[b]))||")
# route: farmers alone may cross fields (the flag is reset after the call, so every other astar caller keeps to the rules too)
rep("WPtau=WPtauOf(a,tx,tz);let p;", "WPtau=WPtauOf(a,tx,tz);SIMPfld();SIMPfarm=a.job==='farmer';let p;")
rep("RB=0;WPtau=-1;PATHW.dual(", "RB=0;WPtau=-1;SIMPfarm=false;PATHW.dual(")
rep("+((pdx|pdz)&&dh<=2.3?pwt*(1-(pdx*DX[d]+pdz*DZ[d])*pnn*PW_ND[d]):0);", "+((pdx|pdz)&&dh<=2.3?pwt*(1-(pdx*DX[d]+pdz*DZ[d])*pnn*PW_ND[d]):0)+(SIMPFM&&SIMPFM[n]&&!SIMPfarm?SIMPP*L:0);")
# no wear on fields: the festival wear gate is the outermost wrapper of walk, so it takes the check
rep("walk=function(x,z,amt){const U=OORT.festival;if(!U||!U.open||z>-1.5)return _walk(x,z,amt);", "walk=function(x,z,amt){if(SIMPFM&&SIMPFM[CJ(z)*GW+CI(x)])return;const U=OORT.festival;if(!U||!U.open||z>-1.5)return _walk(x,z,amt);")
# 3. Walk limits (Forest's card, 4 Dec: strict sim rules). Townsfolk routines keep their work slots; every free slot goes home, except the
#    evening social walk (hours 18 to 21, plaza or tavern) and festivals. Browse, market, temple, library, cave-mouth and path walks become
#    time at home; lunch is taken at the place of the morning's work; prayer is said at home. Hunger, rain and torrent interrupts run first, as before.
_SIMP_RT = r"""function resolve(P,W){const r=SIMPresolve(P,W);if(W.festival||!r)return r;const h=W.hour,a=r.act,l=r.loc,ev=h>=18&&h<=21;
 const home=(act,lab)=>({act:act,loc:'H',label:lab,why:r.why,tpl:r.tpl});
 if(a==='work'||a==='sleep'||a==='wake'||a==='festival')return r;
 if(r.why==='hunger')return r;
 if(a==='social')return ev&&(l==='N'||l==='Z')?r:home('rest','At home for the evening');
 if(a==='meal'){if(l==='H'||l==='B')return r;const pr=rowAt(P,r.tpl,h-1);return pr&&pr.act==='work'?{act:'meal',loc:pr.loc,label:'Lunch at work',why:r.why,tpl:r.tpl}:home('meal','Lunch at home')}
 if(a==='pray')return home('pray','Prayer at home');
 if(a==='browse'||a==='market'||a==='idle'||a==='walk'&&l!=='H'||a==='rest'&&l!=='H')return home('rest','At home');
 return r}
function SIMPresolve(P,W){"""
rep("function resolve(P,W){const hour=W.hour,why=[];let tpl=P.tpl,base;", _SIMP_RT + "const hour=W.hour,why=[];let tpl=P.tpl,base;")
# 4. Castle gates about a fifth lower (Forest's card, 4 Dec). Same state gates, smaller numbers; no day numbers.
for _a,_b in [("n(S.pop>=300,'population 300')","n(S.pop>=240,'population 240')"),
 ("need(S.pop>=360,'population 360');need(S.builders>=40,'40 builders')","need(S.pop>=290,'population 290');need(S.builders>=32,'32 builders')"),
 ("need(S.pop>=450,'population 450')","need(S.pop>=360,'population 360')"),("need(S.pop>=500,'population 500')","need(S.pop>=400,'population 400')"),
 ("need(S.pop>=550,'population 550')","need(S.pop>=440,'population 440')"),("need(S.pop>=650,'population 650')","need(S.pop>=520,'population 520')"),
 ("need(S.pop>=700,'population 700')","need(S.pop>=560,'population 560')")]:
    rep(_a,_b)
