# adopt group: uwopen (modules/uwopen.js). The Hanging Streets, batch 5: air and light. Open bays and airwells in galleries, the cover cap,
# the sun check, the breeze score and the gate every new link has to pass (cover, open sky over a lane, sun hours, breeze, view corridors).
# Needs batches 1 to 3 (balcony.py, upperwalk.py, uwlinks.py in the build; uwlinks.py is in HOLD.txt until core adopts it). Named to sort after
# uwlinks.py. With any of them missing it prints a line and changes nothing.
# Wires: one anchor in the uwlinks glue (the head of its clear(g,A,B2) function) so every link pair also asks window.__UWO.allow(g,A,B2);
# UWL.pieces is wrapped so a gallery's open bays lose their lane-side planks and slats (rope instead) and an airwell leaves a catwalk;
# OORT.on('dawn') (order 70, after uwlinks) plans airwells (one per 12 m of continuous gallery), scores the breeze under the decks, sets OORT.air
# and gives the Steward-style hint for a dead lane. Save section 'uwopen' (order 70). Names added to the game closure: UWO (module). Global: window.__UWO.
import os
_uwo_js=os.environ.get('UWO_JS','/mnt/project-files/oort-game/modules/uwopen.js')
_uwo_anchor="function clear(g,A,B2){const own=new Set([A.house,B2.house]);"
if _uwo_anchor not in s:
    print('uwopen: skipped (needs the balcony, upperwalk and uwlinks groups in the build)')
else:
    rep(_uwo_anchor,"function clear(g,A,B2){if(window.__UWO&&!__UWO.allow(g,A,B2))return false;const own=new Set([A.house,B2.house]);")
    rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: uwopen (uwopen.js): the Hanging Streets, batch 5, air and light ----------
"""+open(_uwo_js,encoding='utf8').read()+"""
(function(){
const B=window.__BAL,L=window.__UWL;if(!B||!L||typeof UPW==='undefined'){window.__UWO=null;return}
const C=UWO.CFG,LK=()=>L.links;
let air=new Set(),idx=null,sig='',hintDay=-1e9,rs=[],lastVeto=null;const veto={cover:0,spanopen:0,sun:0,breeze:0,corridor:0,ok:0};
const laneAt=(x,z)=>{if(window.__UWO_LANE)return window.__UWO_LANE(x,z);const i=CI(x),j=CJ(z);return i>=0&&j>=0&&i<GW&&j<GH&&tread[j*GW+i]>C.laneTread};
const say_=m=>{try{if(!fast&&typeof log==='function')log(m)}catch(e){}};
// every deck and span that stands or is being built, as cover rectangles (a balcony deck counts, a link counts less where it is open)
function refresh(){const s=B.list.length+'|'+LK().map(k=>k.id+k.state+(air.has(k.id)?1:0)).join(',');if(s===sig&&idx)return;sig=s;rs=[];
 for(const r of B.list)if(r.state!=='corbels'||r.prog>0)rs.push(UWO.balcRect(r));
 for(const k of LK())if(k.state!=='gone')for(const q of UWO.rects(k,air.has(k.id)))rs.push(q);idx=UWO.index(rs)}
const ctx=()=>{refresh();return{idx,lane:laneAt,lots:lots.filter(Q=>Q.done&&Q.b).map(Q=>({b:Q.b,y:Q.y||0})),corr:window.__UWO_CORR||null}};
function allow(g,A,B2){try{const r=UWO.judge(ctx(),g);if(r.ok){veto.ok++;return true}for(const w of r.why)veto[w]=(veto[w]||0)+1;lastVeto={a:A&&A.id,b:B2&&B2.id,why:r.why,info:r.info};return false}catch(e){console.warn('uwopen allow',e);return true}}
// open bays and airwells: the lane-side planks and slats of a gallery go, a rope takes the slats' place, the frame and handrail stay
{const UW=L.UWL,_p=UW.pieces,COL=UW.COL;
 UW.pieces=function(k,o){const out=_p(k,o);if(k.kind!=='gallery')return out;const cl=UWO.classes(k,air.has(k.id));if(!cl.some(c=>c))return out;
  const f=UWO.frame(k),segs=cl.length,a=k.ea,hw=k.hw||.6,res=[];
  for(const p of out){if(p.sc||(p.st!==1&&p.st!==2)){res.push(p);continue}
   const dx=p.x-a[0],dz=p.z-a[2],u=(dx*f.sx+dz*f.sz)/f.l,v=dx*f.px+dz*f.pz,sg=Math.max(0,Math.min(segs-1,Math.floor(u*segs))),c=cl[sg];
   if(!c){res.push(p);continue}
   if(p.st===1){if(c===1&&v*f.fo<=.05){res.push(p);continue}if(c===2&&Math.abs(v)<=C.airWalk+.08){res.push(p);continue}continue}
   if(p.st===2&&p.sy>.7&&p.sx<.05){continue}// slats
   res.push(p)}
  // a rope along the outer rail over each open run
  const rope=(i0,i1)=>{const u0=i0/segs,u1=(i1+1)/segs,at=u=>{const c=UW.along(k,u);return[c[0]+f.px*f.fo*(hw-.04),c[1]+.3,c[2]+f.pz*f.fo*(hw-.04)]},P=at(u0),Q=at(u1),dx=Q[0]-P[0],dy=Q[1]-P[1],dz=Q[2]-P[2],hl=Math.hypot(dx,dz),l=Math.hypot(hl,dy);
   res.push({st:2,c:COL.rope,x:(P[0]+Q[0])/2,y:(P[1]+Q[1])/2,z:(P[2]+Q[2])/2,sx:.035,sy:.035,sz:l,ry:Math.atan2(dx,dz),rx:-Math.atan2(dy,hl),rz:0});
   // a post at each end of the open run so the rope has something to hang from
   for(const Z of[P,Q])res.push({st:2,c:COL.timber,x:Z[0],y:Z[1]-.15,z:Z[2],sx:.08,sy:.7,sz:.08,ry:0,rx:0,rz:0})};
  let i=0;while(i<segs){if(!cl[i]){i++;continue}let j=i;while(j+1<segs&&cl[j+1])j++;rope(i,j);i=j+1}
  return res}}
// ---------- breeze ----------
function samplePoints(n){refresh();const out=[];const step=Math.max(1,Math.floor(rs.length/n));for(let i=0;i<rs.length;i+=step){const q=rs[i];out.push([(q.ax+q.bx)/2,(q.az+q.bz)/2])}return out}
function scoreBreeze(){const pts=samplePoints(40);if(!pts.length)return{mean:1,worst:1,n:0,at:null};let sum=0,worst=2,wp=null;
 for(const p of pts){const b=UWO.breeze(idx,p[0],p[1]);sum+=b;if(b<worst){worst=b;wp=p}}return{mean:sum/pts.length,worst,n:pts.length,at:wp}}
function breezeAt(x,z){refresh();return UWO.breeze(idx,x,z)}
// ---------- dawn ----------
OORT.on('dawn','uwopen',()=>{try{
  const fin=LK().filter(k=>k.kind==='gallery'&&(k.state==='done'||k.state==='closed'));
  const bw=id=>{for(const r of B.list)if(r.id===id)return r.w||2.4;return 2.4};
  const add=UWO.airPlan(fin,bw,air);if(add.length){for(const id of add)air.add(id);sig='';for(const k of fin)if(add.includes(k.id))L.draw(k,1)}
  const bs=scoreBreeze(),fx=UWO.effects(bs.mean);OORT.air={breeze:+bs.mean.toFixed(3),worst:+bs.worst.toFixed(3),at:bs.at,smoke:fx.smoke,dry:fx.dry,summerMood:fx.summerMood,airwells:air.size,cover:null};
  if(bs.n&&bs.worst<C.hintBreeze&&day-hintDay>=C.hintGap){hintDay=day;say_(`Day ${day}: <b>the Steward</b> says one lane under the walks has gone close and still. The smoke hangs there. Open a gap above it, or let the next bridge go elsewhere.`)}
 }catch(e){console.warn('uwopen dawn',e)}},{order:70});
if(OORT.save&&OORT.save.register)OORT.save.register('uwopen',{version:1,order:70,save:()=>({air:[...air],hintDay}),
 load:d=>{air=new Set(d&&d.air||[]);hintDay=d&&d.hintDay!=null?d.hintDay:-1e9;sig='';for(const k of LK())if(air.has(k.id))L.draw(k,1)},migrate:{0:()=>({v:1,air:[],hintDay:-1e9})}});
window.__UWO={UWO,allow,judge:(g)=>UWO.judge(ctx(),g),ctx,refresh,breezeAt,scoreBreeze,coverAt:(x,z)=>{refresh();return UWO.coverCell(idx,laneAt,x,z)},lane:laneAt,
 get air(){return air},get veto(){return veto},get lastVeto(){return lastVeto},get rects(){refresh();return rs},sunAt:(Q)=>{refresh();return UWO.sunLit(idx,Q.b,Q.y||0)},
 airNow:()=>{const fin=LK().filter(k=>k.kind==='gallery'&&(k.state==='done'||k.state==='closed')),bw=id=>{for(const r of B.list)if(r.id===id)return r.w||2.4;return 2.4},add=UWO.airPlan(fin,bw,air);for(const id of add)air.add(id);sig='';for(const k of fin)if(add.includes(k.id))L.draw(k,1);return add}};
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
