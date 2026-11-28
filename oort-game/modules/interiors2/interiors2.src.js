// interiors2.js: lived-in, seeded room layouts with Forest's pack furniture (private build). No THREE, no DOM, no day numbers.
// Replaces interiors.js for every enterable room (ENTER pocket rooms and the Quiet House). Same entry points as interiors.js,
// so enter.js takes it as its INTERIORS: furnish(room,opt), kinds, kindFor(lot), seedOf(id,x,z), catalogue.
//
// furnish(room,{wallT}) -> {kind,tier,story,items,blocks,reach,dropped,palette,lights}
//   room = {kind,x0,x1,z0,z1,y,door:{side:'N'|'S'|'E'|'W',c,w},seed, tier?,story?,windows?,keep?}   (world metres, y = floor)
//     tier 0 poor (Slavic set), 1 middling (Slavic with a few merchant pieces), 2 rich (merchant set). Forest, 27 Nov: mix by wealth.
//     story: who lives or works here (fisher, hunter, farmer, laundry, scholar, carpenter, family); seeded when absent.
//     windows: [{wall:'back'|'left'|'right',c,w}] in the room's own frame (door wall = front); default is enter.js's pattern.
//     keep: world rects {x0,x1,z0,z1} that are already occupied (hearth, hatch...).
//   items: {key,id,a,x,y,z,ry,s,h,w,d,role,top,wall,light,fb}
//     id: pack id for pkThing2 ('@Name' = merchant set part, else a node id); a: asset; s: uniform scale; ry: final turn (facing fix included).
//     role 'f' furniture (has a collider in blocks), 'r' rug, 's' small floor thing, 't' tabletop/shelf thing, 'w' wall-hung, 'light' a point light.
//     light items: {key:'light',x,y,z,light:{color,i,d}} (no model).
//     fb: {id:'proc.box',w,d,h} a box of the piece's size, for when the pack lacks the id.
//   blocks: colliders of 'f' items, {x0,x1,z0,z1} world.
//   palette: {wall,floor,beam,trim} colours for the room shell.
const INTERIORS2=(function(){
const PI=Math.PI,HP=PI/2;
/*@@CAT@@*/
function rng(s){s=(s>>>0)||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function hash(str,seed){let h=2166136261^(seed|0);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const seedOf=(id,x,z)=>hash(String(id==null?'':id)+'|'+Math.round(x||0)+'|'+Math.round(z||0),0);
// ---------- kinds ----------
const KINDS=['house','cottage','villa','shack','bakery','smithy','tavern','fishmonger','grocer','seer','mason','office','granary','stable','temple','quiet'];
const ALIAS={home:'house',hall:'office',petition:'office',scriptorium:'office',baker:'bakery',bread:'bakery',forge:'smithy',smith:'smithy',blacksmith:'smithy',fish:'fishmonger',
 market:'grocer',grocery:'grocer',inn:'tavern',alehouse:'tavern',sawyer:'mason',carpenter:'mason',quarry:'mason',workshop:'mason',chapel:'temple',sanctuary:'temple',shrine:'temple',
 barracks:'house',shanty:'shack',hut:'shack',hovel:'shack',cove:'shack',mill:'granary',windmill:'granary',miller:'granary',tower:'seer',observatory:'seer',diviner:'seer',dream:'seer',
 stables:'stable',farm:'cottage',cabin:'cottage'};
function kindFor(lot){const t=String(lot&&(lot.type||lot.biz||lot.kind||lot.job)||'').toLowerCase();if(!t)return null;
 for(const k of KINDS)if(t.includes(k))return k;for(const k of Object.keys(ALIAS))if(t.includes(k))return ALIAS[k];return null}
const kindOf=k=>KINDS.indexOf(k)>=0?k:ALIAS[k]||'house';
const TIER={shack:0,cottage:0,house:1,villa:2,quiet:1,bakery:2,smithy:2,tavern:2,fishmonger:2,grocer:2,seer:2,mason:1,office:2,granary:1,stable:0,temple:2};
const STORIES=['fisher','hunter','farmer','laundry','scholar','carpenter','family'];
// shell colours by kind and tier (walls, floor, beams, trim)
const PAL={
 shack:{wall:0x7d6a52,floor:0x5b4b38,beam:0x3e3123,trim:0x5a4a38},cottage:{wall:0xd9cdb2,floor:0x6e5236,beam:0x45362a,trim:0x7a6650},
 house:{wall:0xe4d9c0,floor:0x7a5a3a,beam:0x4a3a28,trim:0x8a7660},villa:{wall:0xf0e9d8,floor:0x8a6440,beam:0x5a4430,trim:0x6e4e34},
 bakery:{wall:0xeadcc0,floor:0x9a6448,beam:0x4e3c2a,trim:0x8a6a50},smithy:{wall:0x8e8a84,floor:0x5c5853,beam:0x2e2620,trim:0x4a4440},
 tavern:{wall:0x9a7a56,floor:0x5c4129,beam:0x3a2a1c,trim:0x6a4e34},fishmonger:{wall:0xc9cfc8,floor:0x6a6860,beam:0x44403a,trim:0x5a6470},
 grocer:{wall:0xe2d6b8,floor:0x7a5c3c,beam:0x4a3a28,trim:0x6e7a4a},seer:{wall:0x5a5470,floor:0x3e3448,beam:0x2a2236,trim:0x8a7aa8},
 mason:{wall:0xb8b0a2,floor:0x6e6a62,beam:0x4a3e30,trim:0x7a7062},office:{wall:0xe8e0cc,floor:0x7a5a3a,beam:0x4a3a28,trim:0x6a5038},
 granary:{wall:0xc8b48c,floor:0x7a6446,beam:0x4a3a28,trim:0x7a6650},stable:{wall:0x9a8466,floor:0x6a5a3c,beam:0x3e3123,trim:0x5a4a38},
 temple:{wall:0xece6da,floor:0x8e8a82,beam:0x5a5048,trim:0xa89a6a},quiet:{wall:0xd6cab0,floor:0x6a5038,beam:0x403226,trim:0x7a6650}};
// ---------- geometry helpers (local frame: door on the +v wall) ----------
const hit=(a,b,p)=>a.x0-p<b.x1&&a.x1+p>b.x0&&a.z0-p<b.z1&&a.z1+p>b.z0;
const q=ry=>Math.abs(Math.sin(ry))>.5;
const rectOf=(u,v,w,d,ry)=>{const Q=q(ry),hw=(Q?d:w)/2,hd=(Q?w:d)/2;return{x0:u-hw,x1:u+hw,z0:v-hd,z1:v+hd}};
// a front-frame rect [x0,x1,z0,z1] turned by ry (multiples of a quarter turn): x'=x cos+z sin, z'=-x sin+z cos
function turnRect(x0,x1,z0,z1,ry){const c=Math.round(Math.cos(ry)),s=Math.round(Math.sin(ry)),P=[[x0,z0],[x0,z1],[x1,z0],[x1,z1]].map(([x,z])=>[x*c+z*s,-x*s+z*c]);
 return{x0:Math.min(...P.map(p=>p[0])),x1:Math.max(...P.map(p=>p[0])),z0:Math.min(...P.map(p=>p[1])),z1:Math.max(...P.map(p=>p[1]))}}
// ---------- the layout context ----------
function Ctx(room,opt){
 const kind=kindOf(room.kind||'house'),side=(room.door&&room.door.side)||'S',wallT=opt.wallT==null?.4:opt.wallT;
 const cx=(room.x0+room.x1)/2,cz=(room.z0+room.z1)/2,ew=side==='E'||side==='W';
 const Wi=(ew?room.z1-room.z0:room.x1-room.x0)-2*wallT,Di=(ew?room.x1-room.x0:room.z1-room.z0)-2*wallT,U=Wi/2,V=Di/2;
 const dcw=room.door?room.door.c:(ew?cz:cx),dc=side==='S'?dcw-cx:side==='N'?-(dcw-cx):side==='E'?-(dcw-cz):dcw-cz,dw=(room.door&&room.door.w)||1.4;
 const ext=(room.resolve||INT.resolve||(()=>null))(room)||{};
 const tier=room.tier!=null?room.tier:ext.tier!=null?ext.tier:TIER[kind];
 const R=rng(hash(kind+'|'+(room.seed|0),7));
 const story=room.story||ext.story||STORIES[(hash('story',room.seed|0)%STORIES.length)];
 const C={kind,tier,story,R,U,V,Wi,Di,dc,dw,items:[],solids:[],smalls:[],reserved:[],hung:[],tags:{},lights:0,y:room.y||0,
  pick:a=>a[R()*a.length|0],chance:p=>R()<p,n:(a,b)=>a+(R()*(b-a+1)|0)};
 // door apron and the corridor to the middle stay clear of furniture (rugs may lie there)
 const aw=dw/2+.45;C.apron={x0:dc-aw,x1:dc+aw,z0:V-1.5,z1:V};C.reserved.push(C.apron);
 C.reserved.push({x0:dc-.5,x1:dc+.5,z0:V-2.3,z1:V,path:1}); // the first steps in stay open; the flood check keeps the rest reachable
 // windows (enter.js shell): two on the back wall at 0.28 of the outer width from each end, one in the middle of each side wall
 const OW=Wi+2*wallT;C.windows=room.windows||[{wall:'back',c:-OW/2+OW*.28,w:.8},{wall:'back',c:OW/2-OW*.28,w:.8},{wall:'left',c:0,w:.8},{wall:'right',c:0,w:.8}];
 // occupied rects given in world space
 C.toLocal=(x,z)=>{const dx=x-cx,dz=z-cz;return side==='S'?[dx,dz]:side==='N'?[-dx,-dz]:side==='E'?[-dz,dx]:[dz,-dx]};
 for(const k of room.keep||[]){const a=C.toLocal(k.x0,k.z0),b=C.toLocal(k.x1,k.z1);C.solids.push({x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),z0:Math.min(a[1],b[1]),z1:Math.max(a[1],b[1]),keep:1})}
 C.toWorld=(u,v)=>side==='S'?[cx+u,cz+v]:side==='N'?[cx-u,cz-v]:side==='E'?[cx+v,cz-u]:[cx-v,cz+u];
 C.turn=side==='S'?0:side==='N'?PI:side==='E'?HP:-HP;
 C.inside=r=>r.x0>=-U-.001&&r.x1<=U+.001&&r.z0>=-V-.001&&r.z1<=V+.001;
 C.freeSolid=(r,pad,ignoreRes)=>C.inside(r)&&!C.solids.some(o=>hit(r,o,pad==null?.04:pad))&&(ignoreRes||!C.reserved.some(o=>hit(r,o,0)))&&!C.smalls.some(o=>hit(r,o,.02));
 C.freeSmall=r=>C.inside(r)&&!C.solids.some(o=>hit(r,o,.02))&&!C.smalls.some(o=>hit(r,o,.03))&&!C.reserved.some(o=>hit(r,o,0));
 return C}
// make an item (local) from a catalogue key
function mk(C,key,u,v,ry,y,extra){const e=CAT[key];if(!e)throw new Error('interiors2: unknown key '+key);
 const it={key,id:e.id,a:e.a,u,v,ry,y:y==null?C.y:y,s:e.s,h:e.h,w:e.w,d:e.d,role:e.r,fb:{id:'proc.box',w:e.w,d:e.d,h:e.h}};if(extra)Object.assign(it,extra);return it}
function addSolid(C,it,opt){const r=rectOf(it.u,it.v,it.w,it.d,it.ry);it.rect=r;C.items.push(it);
 if(it.role==='f'){C.solids.push(Object.assign({it},r))}else if(it.role==='s')C.smalls.push(Object.assign({it},r));
 if(opt&&opt.tag)(C.tags[opt.tag]||(C.tags[opt.tag]=[])).push(it);
 if(opt&&opt.clear){const g=opt.clear,c=Math.round(Math.cos(it.ry)),s=Math.round(Math.sin(it.ry)),hw=(q(it.ry)?it.d:it.w)/2,hd=(q(it.ry)?it.w:it.d)/2; // a clear strip in front of the piece
  const fx=s,fz=c,cr=fx?{x0:fx>0?r.x1:r.x0-g,x1:fx>0?r.x1+g:r.x0,z0:r.z0,z1:r.z1}:{x0:r.x0,x1:r.x1,z0:fz>0?r.z1:r.z0-g,z1:fz>0?r.z1+g:r.z0};cr.front=it;C.reserved.push(cr);it.clearRect=cr}
 if(opt&&opt.opt)it.opt=1;return it}
const WALLRY={back:0,left:HP,right:-HP,front:PI};
// on a wall: the piece's back to the wall, front into the room. pref 'mid' | 'end' | 'any'. avoidWin: tall pieces keep off window spans.
function onWall(C,key,o){o=o||{};const e=CAT[key],walls=(o.walls||['back','left','right']).slice();
 for(let i=walls.length-1;i>0;i--){const j=C.R()*(i+1)|0;[walls[i],walls[j]]=[walls[j],walls[i]]}
 const tall=e.h>1.15||o.avoidWin;
 for(const pass of[0,1])for(const wl of walls){const ry=WALLRY[wl],along=wl==='back'||wl==='front'?U2(C):V2(C),len=e.w,half=len/2;
  for(let n=0;n<16;n++){let t;const span=Math.max(0,2*along-len);
   if(o.pref==='mid')t=-span/2*(n/16)*(n%2?1:-1)+(C.R()-.5)*.3;else if(o.pref==='end')t=(n%2?1:-1)*(span/2-C.R()*.4);else t=(C.R()-.5)*span;
   t=Math.max(-span/2,Math.min(span/2,t));
   let u,v;if(wl==='back'){u=t;v=-C.V+e.d/2}else if(wl==='front'){u=t;v=C.V-e.d/2}else if(wl==='left'){v=t;u=-C.U+e.d/2}else{v=t;u=C.U-e.d/2}
   const it=mk(C,key,u,v,ry,null,{wall:wl,along:t}),r=rectOf(u,v,e.w,e.d,ry);
   if(!C.freeSolid(r,o.pad))continue;
   if(o.clear){const c=Math.round(Math.cos(ry)),s=Math.round(Math.sin(ry)),g=o.clear,cr=s?{x0:s>0?r.x1:r.x0-g,x1:s>0?r.x1+g:r.x0,z0:r.z0,z1:r.z1}:{x0:r.x0,x1:r.x1,z0:c>0?r.z1:r.z0-g,z1:c>0?r.z1+g:r.z0};
    if(!C.inside(cr)||C.solids.some(b=>hit(cr,b,0)))continue}
   if(tall&&pass===0&&winHit(C,wl,t-half,t+half))continue;
   if(tall&&C.hung.some(h=>h.wall===wl&&h.a0<t+half&&h.a1>t-half))continue;
   addSolid(C,it,o);if(tall)C.hung.push({wall:wl,a0:t-half,a1:t+half,tall:1});return it}}
 return null}
const U2=C=>C.U,V2=C=>C.V;
function winHit(C,wl,a0,a1){return C.windows.some(w=>w.wall===wl&&w.c-w.w/2-.1<a1&&w.c+w.w/2+.1>a0)}
// in a corner: back against one wall, side against the other
function inCorner(C,key,o){o=o||{};const e=CAT[key],cs=[[-1,-1],[1,-1],[-1,1],[1,1]].filter(([a,b])=>b<0||o.front);
 for(let i=cs.length-1;i>0;i--){const j=C.R()*(i+1)|0;[cs[i],cs[j]]=[cs[j],cs[i]]}
 for(const[sx,sz]of cs)for(const wl of C.R()<.5?['bz','sx']:['sx','bz']){const ry=wl==='bz'?(sz<0?0:PI):(sx<0?HP:-HP),Q=q(ry),fw=Q?e.d:e.w,fd=Q?e.w:e.d,u=sx*(C.U-fw/2),v=sz*(C.V-fd/2),r=rectOf(u,v,e.w,e.d,ry);
  if(!C.freeSolid(r,o.pad))continue;const wall=wl==='bz'?(sz<0?'back':'front'):(sx<0?'left':'right');
  if(e.h>1.15){const along=wall==='back'||wall==='front'?u:v;if(winHit(C,wall,along-e.w/2,along+e.w/2)&&!o.anyWin)continue}
  const it=mk(C,key,u,v,ry,null,{wall});addSolid(C,it,o);return it}
 return null}
// free standing in the open floor (work pieces, round tables)
function inOpen(C,key,o){o=o||{};const e=CAT[key];for(let n=0;n<40;n++){const ry=o.ry!=null?o.ry:(C.R()<.5?0:HP)+(o.flip&&C.R()<.5?PI:0),Q=q(ry),fw=Q?e.d:e.w,fd=Q?e.w:e.d,m=o.margin==null?.8:o.margin;
  const u=(C.R()-.5)*Math.max(0,2*C.U-fw-2*m)+(o.du||0),v=(o.back?-C.V*.35:0)+(C.R()-.5)*Math.max(0,2*C.V-fd-2*m)*(o.back?.5:1),r=rectOf(u,v,e.w,e.d,ry),ring={x0:r.x0-(o.ring||0),x1:r.x1+(o.ring||0),z0:r.z0-(o.ring||0),z1:r.z1+(o.ring||0)};
  if(!C.freeSolid(r,o.pad)||hit(ring,C.apron,0)||C.solids.some(x=>hit(ring,x,0))||!C.inside(ring))continue;const it=mk(C,key,u,v,ry);addSolid(C,it,o);return it}
 return null}
// a table with seats round it and a spread on top
function tableSet(C,tkey,seatKeys,o){o=o||{};const t=inOpen(C,tkey,{ring:o.bench?.7:.55,margin:o.margin==null?.75:o.margin,tag:o.tag||'table',ry:o.ry,du:o.du,back:o.back});if(!t)return null;
 const tr=t.rect,n=C.n(o.seats[0],o.seats[1]),long=(tr.x1-tr.x0)>(tr.z1-tr.z0),cu=(tr.x0+tr.x1)/2,cv=(tr.z0+tr.z1)/2;
 const spots=[];
 if(o.bench){const bk=o.bench,e=CAT[bk];if(long){for(const sz of[-1,1])spots.push({k:bk,u:cu,v:sz*((tr.z1-tr.z0)/2+e.w/2+.12)+cv,ry:HP})}else for(const sx of[-1,1])spots.push({k:bk,u:sx*((tr.x1-tr.x0)/2+e.w/2+.12)+cu,v:cv,ry:0})}
 else{const L=long?(tr.x1-tr.x0):(tr.z1-tr.z0),per=L>1.6?2:1;
  for(const sd of[-1,1])for(let i=0;i<per;i++){const off=per===1?0:(i?.42:-.42)*L/1.8;if(long)spots.push({u:cu+off,v:cv+sd*((tr.z1-tr.z0)/2+.32)});else spots.push({u:cu+sd*((tr.x1-tr.x0)/2+.32),v:cv+off})}
  if(long){spots.push({u:tr.x0-.32,v:cv},{u:tr.x1+.32,v:cv})}else spots.push({u:cu,v:tr.z0-.32},{u:cu,v:tr.z1+.32})}
 let placed=0;for(const sp of spots){if(placed>=n)break;const k=sp.k||C.pick(seatKeys),ry=sp.ry!=null?sp.ry:Math.atan2(cu-sp.u,cv-sp.v)+(C.R()-.5)*.25,e=CAT[k],r=rectOf(sp.u,sp.v,e.w,e.d,Math.round(ry/HP)*HP);
  if(!C.freeSolid(r,.03,true)||C.reserved.some(x=>x.path&&hit(r,x,0))||hit(r,C.apron,0))continue;addSolid(C,mk(C,k,sp.u,sp.v,ry),{opt:1,tag:'seat'});placed++}
 if(o.tops)onTop(C,t,o.tops,o.nTop||[2,5]);
 if(o.cloth&&C.chance(.6))onTop(C,t,['pillow'],[0,0]);
 return t}
// small things on a piece's surfaces. level: 'top' (highest), 'shelves' (every level but the floor board), or an index
function onTop(C,it,keys,cnt,level){const e=CAT[it.key];if(!e||!e.sf.length)return 0;let lv=level==null||level==='top'?[e.sf.length-1]:level==='shelves'?e.sf.map((_,i)=>i).filter(i=>e.sf[i][0]>.25):[level];
 lv=lv.filter(i=>e.sf[i]);if(!lv.length)return 0;const n=C.n(cnt[0],cnt[1]);let got=0;it.on=it.on||[];
 for(let k=0;k<n*3&&got<n;k++){const li=lv[k%lv.length],s=e.sf[li],rr=turnRect(s[1],s[2],s[3],s[4],it.ry),key=C.pick(keys),te=CAT[key],rad=Math.max(te.w,te.d)/2;
  if(rr.x1-rr.x0<2*rad+.02||rr.z1-rr.z0<2*rad+.02)continue;
  const u=it.u+rr.x0+rad+C.R()*(rr.x1-rr.x0-2*rad),v=it.v+rr.z0+rad+C.R()*(rr.z1-rr.z0-2*rad),me={x0:u-rad,x1:u+rad,z0:v-rad,z1:v+rad,y:s[0]};
  if(it.on.some(o=>o.y===me.y&&hit(o,me,.02)))continue;it.on.push(me);
  const ry=/^book_|scroll|breadboard|cutboard|loaf|fish|fillet|lute|pillow/.test(key)?it.ry+(C.R()-.5)*.5:C.R()*PI*2;
  C.items.push(mk(C,key,u,v,ry,it.y+s[0],{top:1,on:it.key,role:'t'}));got++}
 return got}
// small floor clutter next to a piece (or anywhere along walls when it is null)
function near(C,it,keys,cnt,o){o=o||{};const n=C.n(cnt[0],cnt[1]);let got=0;
 for(let k=0;k<n*8&&got<n;k++){const key=C.pick(keys),e=CAT[key];let u,v,ry=C.R()*PI*2;
  if(it){const r=it.rect,side=C.R()*4|0,t=C.R();const g=.06+Math.max(e.w,e.d)/2;
   if(side===0){u=r.x0-g;v=r.z0+t*(r.z1-r.z0)}else if(side===1){u=r.x1+g;v=r.z0+t*(r.z1-r.z0)}else if(side===2){v=r.z0-g;u=r.x0+t*(r.x1-r.x0)}else{v=r.z1+g;u=r.x0+t*(r.x1-r.x0)}}
  else{const wl=C.pick(['back','left','right','front']),rad=Math.max(e.w,e.d)/2+.04;if(wl==='back'){v=-C.V+rad;u=(C.R()-.5)*2*(C.U-rad)}else if(wl==='front'){v=C.V-rad;u=(C.R()-.5)*2*(C.U-rad)}else{u=(wl==='left'?-1:1)*(C.U-rad);v=(C.R()-.5)*2*(C.V-rad)}
   if(/besom|ladder/.test(key))ry=WALLRY[wl]}
  const r=rectOf(u,v,e.w,e.d,Math.round(ry/HP)*HP),rr={x0:u-Math.max(e.w,e.d)/2,x1:u+Math.max(e.w,e.d)/2,z0:v-Math.max(e.w,e.d)/2,z1:v+Math.max(e.w,e.d)/2};
  if(e.r==='f'?!C.freeSolid(r):!C.freeSmall(rr))continue;
  if(e.r==='f')ry=Math.round(ry/HP)*HP;const ni=mk(C,key,u,v,ry);if(e.r==='f')addSolid(C,ni,{opt:1});else{C.items.push(ni);C.smalls.push(Object.assign({it:ni},rr));ni.rect=rr}got++}
 return got}
// a rug: flat, may lie on the path; under a table set or in front of a hearth/bed
function rug(C,key,u,v,ry){const e=CAT[key],r=rectOf(u,v,e.w,e.d,ry);if(!C.inside(r))return null;if(C.items.some(i=>i.role==='r'&&i.rect&&hit(i.rect,r,0)))return null;const it=mk(C,key,u,v,ry,C.y+.005);it.rect=r;C.items.push(it);return it}
// wall-hung things (hanger with laundry, trophy, plate rack, ladder, spears): mounted at height y0 (bottom), never over a window or a tall piece
function hang(C,key,o){o=o||{};const e=CAT[key],walls=o.walls||['back','left','right','front'];
 for(let n=0;n<30;n++){const wl=C.pick(walls),along=wl==='back'||wl==='front'?C.U:C.V,half=e.w/2;if(2*along<e.w+.2)continue;let t=(C.R()-.5)*(2*along-e.w-.2);
  if(wl==='front'&&Math.abs(t-C.dc)<C.dw/2+half+.2)continue;if(winHit(C,wl,t-half,t+half))continue;if(C.hung.some(h=>h.wall===wl&&h.a0<t+half+.05&&h.a1>t-half-.05))continue;
  const ry=WALLRY[wl],dd=e.d/2+.02;let u,v;if(wl==='back'){u=t;v=-C.V+dd}else if(wl==='front'){u=t;v=C.V-dd}else if(wl==='left'){v=t;u=-C.U+dd}else{v=t;u=C.U-dd}
  // the floor under a hung thing must be free of furniture taller than its bottom
  const y0=o.y==null?1.0:o.y,r=rectOf(u,v,e.w,e.d,ry);if(C.solids.some(b=>hit(r,b,0)&&(b.it?b.it.h:3)>y0-.05))continue;
  if(key==='ladder'&&!C.freeSolid(r))continue;
  const it=mk(C,key,u,v,ry,C.y+y0,{wall:wl,hung:1});if(key==='ladder'){addSolid(C,it,{opt:1})}else{it.rect=r;C.items.push(it)}C.hung.push({wall:wl,a0:t-half,a1:t+half});return it}
 return null}
function light(C,u,v,y,color,i,d){if(C.lights>=3)return null;C.lights++;const it={key:'light',u,v,y:C.y+y,ry:0,role:'light',light:{color,i,d}};C.items.push(it);return it}
// light at a hearth's mouth (the front of the piece)
function hearthLight(C,it,y,color,i){const c=Math.round(Math.cos(it.ry)),s=Math.round(Math.sin(it.ry)),f=(q(it.ry)?it.w:it.d)/2+.3;return light(C,it.u+s*f,it.v+c*f,y,color||0xff8a3a,i||1.1,6.5)}
// ---------- programs: what each room holds (tier and story change the pieces, the seed changes counts and places) ----------
const T0=C=>C.tier===0,T2=C=>C.tier>=2;
const MUGS=C=>T2(C)?['mug_d','cup_m','mug_s2']:['mug_s','mug_s2','mug_s3','cup_s'];
const BOWLS=['bowl_s','bowl_s2','bowl_metal'],APPLES=['apple_a','apple_b','apple_c'],BOOKS=['book_2','book_3','book_4','book_5','book_6','book_7','book_8','book_9','book_flat'];
const JARS=C=>T2(C)?['jar_m','bottle_m1','bottle_m2','vase_m2','jug_2','jug_3']:['bottle_s','jug_1','jug_2','cup_s','bowl_s2','kettle'];
function bedroom(C,beds){const bedKey=T2(C)?(C.chance(.6)&&C.Wi>5.5?C.pick(['bed_m3','bed_m4']):C.pick(['bed_m1','bed_m2'])):C.tier===1&&C.chance(.3)?'bed_m1':'bed_s';
 const out=[];for(let i=0;i<beds;i++){const k=i===0?bedKey:(T2(C)?C.pick(['bed_m1','bed_m2']):'bed_s');const b=inCorner(C,k,{tag:'bed',clear:.5})||onWall(C,k,{walls:['back','left','right'],tag:'bed',clear:.5});
  if(b){out.push(b);if(C.chance(.75))onTop(C,b,['pillow'],[1,1]);// a rug or a hide by the bed
   const side=(q(b.ry)?b.rect.z1-b.rect.z0:b.rect.x1-b.rect.x0)>1.5?0:1;if(C.chance(.55))rug(C,C.pick(['skin_a','skin_b']),(b.rect.x0+b.rect.x1)/2+(q(b.ry)?0:(b.u<0?1:-1)*.9),(b.rect.z0+b.rect.z1)/2+(q(b.ry)?(b.v<0?1:-1)*.9:0),b.ry+HP*side)}}
 return out}
function hearth(C){// the home's fire: the big clay stove when there is room, else a cooking range (rich) or a cauldron by a firewood rack (poor)
 if(C.Wi>=5.4&&C.Di>=4.6&&!T2(C)){const s=inCorner(C,'oven_s',{tag:'hearth',clear:.7,anyWin:1})||onWall(C,'oven_s',{walls:['back','left','right'],tag:'hearth',clear:.7,avoidWin:0});
  if(s){hearthLight(C,s,.7);near(C,s,['soup','kettle','firewood','basket_s4'],[1,2]);return s}}
 if(T2(C)){const s=onWall(C,'range_m',{walls:['back','left','right'],tag:'hearth',clear:.6});if(s){onTop(C,s,['pan_m','kettle','potsoup_m','pan'],[1,3]);hearthLight(C,s,.55,0xff9a50,.8);return s}}
 const f=onWall(C,'firewood',{walls:['back','left','right'],tag:'hearth',clear:.5});if(f){near(C,f,['soup','cauldron','kettle'],[1,2]);hearthLight(C,f,.4,0xff8a3a,.8)}return f}
function laundry(C,big){if(big&&C.Wi*C.Di>30&&C.chance(.7)&&!C.items.some(i=>i.key==='sheetstand'))onWall(C,'sheetstand',{walls:['left','right','back'],opt:1});hang(C,'hanger',{y:.95});if(C.chance(.6))near(C,null,['basket_s1','basket_s2'],[1,1])}
function storyBits(C){switch(C.story){
 case'fisher':onWall(C,'spearrack',{walls:['left','right','front'],opt:1})||hang(C,'spears',{y:.15});near(C,null,['bucket_m2','basket_s2'],[1,2]);return['fish_1','fish_2','fillet'];
 case'hunter':hang(C,'trophy',{y:1.45});rug(C,C.pick(['skin_a','skin_b']),(C.R()-.5)*C.U,(C.R()-.5)*C.V*.6,C.R()<.5?0:HP);if(C.chance(.5))onWall(C,'sheetstand',{walls:['left','right'],opt:1});return['bowl_s','mug_s'];
 case'farmer':near(C,null,['vegbasket','sack_s','bale','basket_s4'],[2,3]);near(C,null,['pick'],[0,1]);return['corn','carrot','apple_a','apple_b'];
 case'laundry':laundry(C,true);hang(C,'hanger',{y:.95});near(C,null,['bucket_m2','basket_s1','bucket_m1'],[1,2]);return['cup_s','bowl_s'];
 case'scholar':(T2(C)?onWall(C,'bookshelf_m',{walls:['left','right','back'],opt:1}):onWall(C,'shelf_sc',{walls:['left','right','back'],opt:1,tag:'bshelf'}));
  for(const b of C.tags.bshelf||[])onTop(C,b,BOOKS,[3,6],'shelves');return['book_flat','scroll','candle','book_3','book_5'];
 case'carpenter':onWall(C,'sawhorse',{walls:['left','right'],opt:1});hang(C,'ladder',{y:0,walls:['left','right','back']});return['saw','hammer'];
 default:near(C,null,['basket_s1','bucket_m1','sack_s'],[1,2]);return['apple_a','apple_c','bowl_s2','spoon']}}
const P={};
P.shack=C=>{bedroom(C,1);const t=tableSet(C,C.chance(.5)?'table_s2':'crate_s1',['stool_s'],{seats:[1,2],margin:.6,tops:MUGS(C).concat(BOWLS)});
 if(!t)near(C,null,['crate_s1'],[1,1]);const f=onWall(C,'firewood',{walls:['back','left','right'],clear:.4});if(f){near(C,f,['cauldron','soup'],[1,1]);hearthLight(C,f,.35,0xff7a30,.7)}
 near(C,null,['barrel_s','sack_s','basket_s2','bucket_m1'],[2,3]);hang(C,'hanger',{y:.95});const sb=storyBits(C);if(C.items.find(i=>i.key==='crate_s1'))onTop(C,C.items.find(i=>i.key==='crate_s1'),sb.concat(MUGS(C)),[1,3]);
 near(C,null,['besom'],[0,1]);light(C,0,0,2.0,0xffcf8a,.45,7)};
P.cottage=C=>{bedroom(C,C.Wi*C.Di>34?2:1);hearth(C);const sb=storyBits(C);
 tableSet(C,'table_s2',['chair_s','stool_s'],{seats:[1,3],tops:MUGS(C).concat(BOWLS,sb,['breadboard','candle']),nTop:[3,5]});
 const ch=onWall(C,'chest_s',{walls:['back','left','right','front'],opt:1});if(ch)onTop(C,ch,['pillow','basket_s3','book_flat'],[0,2]);
 const sh=onWall(C,'shelf_sc',{walls:['left','right','back'],opt:1});if(sh)onTop(C,sh,JARS(C).concat(BOWLS),[3,6],'shelves');
 hang(C,'platerack',{y:1.15});laundry(C,false);near(C,null,['besom','bucket_m1','basket_s4'],[1,2])};
P.house=C=>{bedroom(C,C.Wi*C.Di>40?2:1);hearth(C);const sb=storyBits(C);
 const t=tableSet(C,C.Wi>=6.5&&C.chance(.6)?'table_s':'table_s2',['chair_s','chair_s','stool_s'],{seats:[2,4],tops:MUGS(C).concat(BOWLS,sb,['breadboard','candle','jug_1','loaf_1']),nTop:[4,7],bench:C.chance(.35)?'bench_fur':null});
 if(t&&C.chance(.7))rug(C,C.pick(['skin_a','skin_b']),t.u,t.v,t.ry+HP);
 const sh=onWall(C,C.chance(.5)?'shelf_s':'shelf_sc',{walls:['left','right','back'],opt:1,clear:.4});if(sh)onTop(C,sh,JARS(C).concat(BOWLS,BOOKS.slice(0,3)),[4,8],'shelves');
 const ch=onWall(C,C.chance(.3)?'chest_m':'chest_s',{walls:['left','right','front','back'],opt:1});if(ch)onTop(C,ch,['pillow','book_flat','basket_s3','candle'],[1,2]);
 if(C.chance(.5))onWall(C,'bench_s',{walls:['left','right','front'],opt:1,tag:'bench'});for(const b of C.tags.bench||[])onTop(C,b,['pillow','lute','basket_s3'],[0,1]);
 hang(C,'platerack',{y:1.15});laundry(C,C.story!=='laundry');near(C,null,['besom','bucket_m1','basket_s4','sack_s'],[1,3]);if(C.story!=='hunter'&&C.chance(.35))hang(C,'trophy',{y:1.45})};
P.villa=C=>{bedroom(C,C.Wi*C.Di>45?2:1);hearth(C);const sb=storyBits(C);
 const t=tableSet(C,C.chance(.7)?'table_m':'table_round',['chair_m','chair_m1'],{seats:[3,6],tops:['mug_d','cup_m','jug_2','bottle_2','loaf_3','fish_1','candle','vase_m2','food'].concat(sb),nTop:[5,8]});
 if(t)rug(C,C.pick(['skin_a','skin_b']),t.u,t.v,t.ry);
 const w=onWall(C,'wardrobe_m',{walls:['left','right','back'],clear:.6});if(w)onTop(C,w,['basket_s3','smallsack'],[0,1]);
 const b=onWall(C,'bookshelf_m',{walls:['left','right','back'],clear:.5,opt:1});if(b)onTop(C,b,['candle','vase_m2','book_flat','crystal'],[1,2]);
 const s=onWall(C,'counter',{walls:['left','right','back','front'],clear:.5,opt:1});if(s)onTop(C,s,['jar_m','bottle_m1','vase_m2','purse','candle','jug_3','book_5'],[3,5]);
 const ch=onWall(C,'chest_m',{walls:['left','right','front'],opt:1});if(ch)onTop(C,ch,['pillow','lute_2','book_flat'],[0,2]);
 if(C.Wi*C.Di>38)onWall(C,'throne',{walls:['back','left','right'],opt:1});
 const l=inCorner(C,C.pick(['lamp_m1','lamp_m2']),{opt:1,anyWin:1});if(l)light(C,l.u,l.v,1.8,0xffd08a,.6,6);
 near(C,null,['vase_m1','vase_m3','plant','pot_m2'],[1,3]);hang(C,'hanger',{y:.95});if(C.chance(.5))hang(C,'trophy',{y:1.5})};
P.quiet=C=>{// the Quiet House (Hesper Lowe's home, diviners visit): a lived-in seer's cottage
 const QT={seats:[2,3],tops:['crystal','candle','mug_s','scroll','book_flat','bowl_s','cup_s','apple_a'],nTop:[4,6],margin:.5};
 let t=tableSet(C,'table_round',['chair_s','stool_s'],QT)||tableSet(C,'table_s2',['chair_s','stool_s'],Object.assign({},QT,{margin:.35,seats:[1,2]}));
 if(!t){t=onWall(C,'table_s2',{walls:['left','right','back','front'],clear:.5,tag:'table'});if(t){onTop(C,t,QT.tops,QT.nTop);near(C,t,['stool_s','chair_s'],[1,1])}}
 if(t)rug(C,'skin_b',t.u,t.v,0);const sh=onWall(C,'shelf_sc',{walls:['left','right','back','front'],opt:1});if(sh)onTop(C,sh,BOOKS.concat(['candle','jar_m','bottle_s','bowl_s2']),[4,7],'shelves');
 const ch=onWall(C,'chest_s',{walls:['left','right','back','front'],opt:1});if(ch)onTop(C,ch,['pillow','book_flat','basket_s3'],[1,2]);
 hang(C,'hanger',{y:.95});near(C,null,['basket_s1','besom','bucket_m1','basket_s4'],[2,3]);light(C,0,0,1.9,0xffcf8a,.35,6)};
// ----- shops and workplaces -----
function counterAt(C,keys,o){// the shop counter: across the room between door and back wall, facing the door
 const k=C.pick(keys),e=CAT[k];for(let n=0;n<20;n++){const v=-C.V*.3+(C.R()-.5)*C.V*.3,u=(C.R()-.5)*Math.max(0,2*C.U-e.w-1.6)+(C.R()<.5?-1:1)*.9,r=rectOf(u,v,e.w,e.d,PI);
  if(!C.freeSolid(r)||!C.inside({x0:r.x0-.9,x1:r.x1+.9,z0:r.z0-.8,z1:r.z1+.8}))continue;const it=mk(C,k,u,v,PI);addSolid(C,it,Object.assign({tag:'counter'},o));
  // keep a way round its ends and a strip behind for the keeper
  C.reserved.push({x0:r.x0,x1:r.x1,z0:r.z0-.7,z1:r.z0,keeper:1});return it}
 return onWall(C,k,{walls:['left','right'],tag:'counter',clear:.7})}
P.bakery=C=>{const ov=onWall(C,'oven_s',{walls:['back'],pref:'mid',tag:'oven',clear:.8,avoidWin:0})||inCorner(C,'oven_s',{tag:'oven',clear:.8,anyWin:1})||onWall(C,'range_m',{walls:['back','left','right'],tag:'oven',clear:.7});
 if(ov){hearthLight(C,ov,.75,0xff7a2a,1.3);near(C,ov,['firewood','basket_s4'],[1,1])}
 const ct=counterAt(C,['table_m','table_m1']);if(ct)onTop(C,ct,['loaf_1','loaf_3','roll_1','roll_2','roll_3','sweet_1','sweet_2','breadboard','basket_s3','purse'],[6,10]);
 const wk=onWall(C,'table_m3',{walls:['left','right'],clear:.6,tag:'work'});if(wk)onTop(C,wk,['flourbowl','flourbowl','cutboard','loaf_1','bowl_s','roll_1','spoon','smallsack'],[4,6]);
 const sh=onWall(C,'shelf_m',{walls:['left','right','back'],clear:.4,opt:1});if(sh)onTop(C,sh,['loaf_1','loaf_3','roll_2','sweet_1','basket_s3','jar_m'],[5,8],'shelves');
 near(C,null,['sack_m','sack_m1','bag_m','sack_s'],[3,5]);near(C,null,['barrel_m4','bucket_m2'],[1,2]);near(C,null,['besom'],[1,1]);hang(C,'hanger',{y:.95})};
P.smithy=C=>{const fg=onWall(C,'forge_m',{walls:['back'],pref:'mid',tag:'forge',clear:.8,avoidWin:0})||inCorner(C,'forge_m',{tag:'forge',clear:.8,anyWin:1});
 if(fg){hearthLight(C,fg,.6,0xff6a1a,1.6);const c=Math.round(Math.cos(fg.ry)),s=Math.round(Math.sin(fg.ry));rug(C,'coals_m',fg.u+s*1.1,fg.v+c*1.1,0)}
 const an=inOpen(C,C.chance(.7)?'anvil':'anvil_b',{ring:.45,tag:'anvil',back:1,margin:1.0});if(an){onTop(C,an,['hammer'],[1,1]);near(C,an,['bucket_m2','barrel_m4'],[1,1])}
 onWall(C,'weaprack_m',{walls:['left','right'],clear:.5,opt:1});for(let i=C.n(1,2);i>0;i--)hang(C,'sword',{y:.5,walls:['left','right','back']});onWall(C,'armorstand_m',{walls:['left','right','front'],opt:1});
 const gs=onWall(C,'grindstone',{walls:['left','right','front'],clear:.5,opt:1});
 const wb=onWall(C,'table_m1',{walls:['left','right','back'],clear:.6,tag:'bench'});if(wb)onTop(C,wb,['hammer','saw','pan_m','mug_d','bottle_m1','scroll'],[3,5]);
 near(C,null,['orebarrel','barrel_m1','supplies_m','box_m'],[2,3]);near(C,null,['toolbasket','bucket_m1','smallsack'],[1,2]);hang(C,'hanger',{y:.95,walls:['front','left','right']})};
P.tavern=C=>{const poor=T0(C);
 // the bar: a counter (rich) or planks on barrels (poor) along the back, kegs and a shelf of bottles behind
 const bar=poor?onWall(C,'table_s',{walls:['back','left','right'],clear:.9,tag:'bar'}):onWall(C,'counter',{walls:['back'],pref:'mid',clear:.9,tag:'bar'})||onWall(C,'counter',{walls:['left','right'],clear:.9,tag:'bar'});
 if(bar){onTop(C,bar,MUGS(C).concat(['jug_1','bottle_1','bottle_2','bottle_s','purse']),[4,7]);near(C,bar,poor?['barrel_s']:['barrel_m','barrel_m1'],[2,3])}
 const sh=onWall(C,poor?'shelf_sc':'shelf_m',{walls:['back','left','right'],clear:.5,opt:1});if(sh)onTop(C,sh,MUGS(C).concat(['jug_2','jug_3','bottle_1','bottle_2','bottle_m1','jar_m']),[5,9],'shelves');
 const nt=C.Wi*C.Di>40?3:2;for(let i=0;i<nt;i++){const tk=poor?(C.chance(.5)?'table_s2':'table_s'):C.pick(['table_m','table_round','table_m1']);
  tableSet(C,tk,poor?['stool_s','chair_s']:['chair_m','chair_m1','stool_m'],{seats:[2,4],tops:MUGS(C).concat(['fish_1','fish_2','loaf_1','bowl_s','jug_2','candle','food','spoon']),nTop:[3,6],margin:.7,bench:poor&&tk==='table_s'?'bench_s':null})}
 const h=hearth(C);if(C.chance(.6))hang(C,'trophy',{y:1.5});const lt=near(C,null,['lute','lute_2'],[0,1]);
 near(C,null,poor?['barrel_s','crate_s1','sack_s']:['barrel_m','crate_s2','boxes_m'],[1,3]);hang(C,'hanger',{y:.95});light(C,0,-C.V*.3,2.0,0xffc070,.5,8)};
P.fishmonger=C=>{const ct=counterAt(C,['table_m1','table_m3']);if(ct)onTop(C,ct,['fish_1','fish_2','fillet','fillet','cutboard','purse','fish_1'],[5,8]);
 onWall(C,'spearrack',{walls:['left','right','back'],opt:1});hang(C,'spears',{y:.15});
 const bk=onWall(C,'table_m',{walls:['back','left','right'],clear:.6,opt:1});if(bk)onTop(C,bk,['fillet','fish_2','bowl_metal','cutboard','pan_m','bucket_m2'].filter(k=>CAT[k].r==='t'),[3,5]);
 const sh=onWall(C,'shelf_m',{walls:['left','right','back'],clear:.4,opt:1});if(sh)onTop(C,sh,['jar_m','bottle_m1','smallsack','bowl_metal','basket_s3'],[4,7],'shelves');near(C,null,['stool_m'],[1,1]);
 near(C,null,['barrel_s','barrel_m4','crate_s1','crate_s3'],[3,4]);near(C,null,['bucket_m2','basket_s2','basket_s1'],[2,3]);hang(C,'hanger',{y:.95});light(C,0,0,2.0,0xfff0d0,.4,7)};
P.grocer=C=>{const ct=counterAt(C,['table_m','table_m1']);if(ct)onTop(C,ct,APPLES.concat(['carrot','corn','loaf_1','basket_s3','purse','jar_m']),[6,10]);
 const s1=onWall(C,'shelf_m',{walls:['left','right','back'],clear:.4,opt:1});if(s1)onTop(C,s1,['jar_m','bottle_m1','jug_2','basket_s3','smallsack','vase_m2'],[5,8],'shelves');
 near(C,null,['vegbasket','vegbasket','basket_s1','basket_s2'],[3,4]);near(C,null,['crate_s1','crate_s3','barrel_m1'],[2,3]);near(C,null,['sack_m','sack_m1','bag_m','bale'],[2,4]);
 const c2=onWall(C,'crate_s2',{walls:['left','right','front'],opt:1});if(c2)onTop(C,c2,APPLES.concat(['corn','carrot']),[3,5])};
P.seer=C=>{const t=tableSet(C,'table_round',['chair_m','chair_m1'],{seats:[2,2],tops:['crystal','candle','scroll','book_flat','potions'],nTop:[3,4]});
 if(t)rug(C,C.pick(['skin_a','skin_b']),t.u,t.v,0);
 for(let i=0;i<2;i++){const b=onWall(C,'bookshelf_m',{walls:['left','right','back'],clear:.5,opt:1});if(b)onTop(C,b,['candle','crystal','flask'],[0,1])}
 const pt=onWall(C,'potiontable',{walls:['back','left','right'],clear:.6,opt:1});if(pt)onTop(C,pt,['potions','flask','bottle_1','bottle_2','jar_m','candle','scroll','book_5'],[4,6]);
 onWall(C,'obelisk',{walls:['back','left','right'],opt:1});const l=inCorner(C,'lamp_m2',{opt:1,anyWin:1});if(l)light(C,l.u,l.v,1.8,0xb0a0ff,.6,6);
 near(C,null,['vase_m3','pot_m2','idol'],[1,2]);light(C,0,0,2.1,0xd8c8ff,.4,7)};
P.mason=C=>{const sw=inOpen(C,'sawhorse',{ring:.4,back:1,margin:.9});const wb=onWall(C,'table_m3',{walls:['back','left','right'],clear:.6,tag:'bench'});
 if(wb)onTop(C,wb,['hammer','saw','scroll','mug_s','book_flat'],[3,4]);onWall(C,'grindstone',{walls:['left','right'],opt:1});hang(C,'ladder',{y:0,walls:['left','right','back']});
 near(C,null,['crate_s2','crate_s3','boxes_m','orebarrel'],[2,3]);near(C,null,['toolbasket','bucket_m1','sack_s'],[1,3]);near(C,null,['pick'],[1,1]);hang(C,'hanger',{y:.95});
 const t=tableSet(C,'table_s2',['stool_s','chair_s'],{seats:[1,2],tops:['scroll','mug_s','candle','book_flat','bowl_s'],nTop:[2,4],margin:.6});const f=onWall(C,'firewood',{walls:['left','right','back'],opt:1});light(C,0,0,2.0,0xfff0d0,.4,7)};
P.office=C=>{const t=tableSet(C,'table_m',['chair_m','chair_m1'],{seats:[2,3],tops:['scroll','book_flat','candle','mug_d','purse','book_3','book_7'],nTop:[4,6]});
 if(t)rug(C,C.pick(['skin_a','skin_b']),t.u,t.v,t.ry);
 for(let i=0;i<2;i++){const s=onWall(C,i?'shelf_m':'cupboard_m',{walls:['left','right','back'],clear:.5,opt:1});if(s)onTop(C,s,BOOKS.concat(['scroll','jar_m']),[4,8],'shelves')}
 const ch=onWall(C,'chest_m',{walls:['left','right','front'],opt:1});if(ch)onTop(C,ch,['book_flat','purse'],[1,2]);const l=inCorner(C,'lamp_m1',{opt:1,anyWin:1});if(l)light(C,l.u,l.v,1.8,0xffd08a,.6,6);
 hang(C,'hanger',{y:.95})};
P.granary=C=>{if(C.story==='mill'||C.chance(.4)){const g=inOpen(C,'grindstone',{ring:.5,back:1,margin:1.0});if(g)near(C,g,['flourbowl','sack_m'].filter(k=>CAT[k].r!=='t'),[1,2])}
 near(C,null,['sack_m','sack_m1','sack_s','bag_m','bale'],[6,10]);near(C,null,['barrel_s','crate_s2','crate_s3'],[2,3]);hang(C,'ladder',{y:0,walls:['left','right','back']});
 const t=onWall(C,'table_s2',{walls:['left','right','front'],opt:1});if(t)onTop(C,t,['flourbowl','scroll','mug_s','bowl_s2'],[2,3]);near(C,null,['besom','basket_s4'],[1,2])};
// a piece at a fixed spot (local frame) when the floor there is free
function at(C,key,u,v,ry,o){o=o||{};const e=CAT[key],r=rectOf(u,v,e.w,e.d,ry);if(!C.freeSolid(r,o.pad==null?.02:o.pad,o.ignoreRes))return null;const it=mk(C,key,u,v,ry);
 if(e.r==='f')return addSolid(C,it,o);if(!C.freeSmall(r))return null;it.rect=r;C.items.push(it);C.smalls.push(Object.assign({it},r));return it}
// a small floor thing set down even on a reserved strip (cushions before an altar): never on furniture
function lay(C,key,u,v,ry){const e=CAT[key],r=rectOf(u,v,e.w,e.d,ry);if(!C.inside(r)||C.solids.some(o=>hit(r,o,.02))||C.smalls.some(o=>hit(r,o,.02)))return null;
 const it=mk(C,key,u,v,ry);it.rect=r;C.items.push(it);C.smalls.push(Object.assign({it},r));return it}
// stable: plank stalls along the back wall, each with a feed trough and loose hay; a hay stack, feed sacks and grain, and a tack corner
// (saddle on its stand, tack chest with a lantern, harness hooks, pitchfork and the ladder to the loft)
P.stable=C=>{const dv=CAT.stalldiv,sw=1.85,n=Math.max(0,Math.min(4,Math.floor((C.Wi-.4)/sw)));
 if(C.Di>=4.2&&n>=1){const u0=-n*sw/2+(C.R()-.5)*Math.max(0,C.Wi-.4-n*sw)*.8,v=-C.V+dv.d/2+.02;
  for(let i=0;i<=n;i++)at(C,'stalldiv',u0+i*sw,v,0,{tag:'stall'});
  for(let i=0;i<n;i++){const cu=u0+(i+.5)*sw,tr=at(C,'trough',cu+(C.R()-.5)*.4,-C.V+CAT.trough.d/2+.03,0,{tag:'trough'});
   if(tr&&C.chance(.5))onTop(C,tr,['apple_a','apple_b','carrot'].filter(k=>CAT[k]),[1,2],0);
   const hb=C.n(1,2);for(let k=0;k<hb;k++)at(C,'bale',cu+(C.R()-.5)*1.1,-C.V+dv.d*(.55+C.R()*.35),C.R()*PI);
   if(C.chance(.45))at(C,C.pick(['bucket_m1','bucket_m2']),cu+(C.R()<.5?-.6:.6),-C.V+.35,C.R()*PI)}}
 // hay stack: two or three big bales against a wall, one more on top
 const hay=[];for(let k=C.n(2,3);k-->0;){const ok=near(C,hay.length?hay[hay.length-1]:null,['bale_l'],[1,1]);const b=C.items[C.items.length-1];if(ok&&b.key==='bale_l')hay.push(b)}
 if(hay.length)onTop(C,hay[0],['bale'],[1,1]);
 // feed: sacks and a grain barrel
 near(C,null,['sack_m1','sack_m','sack_s'],[2,3]);near(C,null,['barrel_s','crate_s1'],[1,2]);
 // tack corner: saddle on the sawhorse (a pad on top), the tack chest with a lantern
 const sh=onWall(C,'sawhorse',{walls:['left','right'],opt:1,tag:'saddle'});if(sh)onTop(C,sh,['pillow'],[1,1]);
 const ch=onWall(C,'chest_s',{walls:['left','right','back'],opt:1});if(ch){onTop(C,ch,['lantern'],[1,1]);light(C,ch.u,ch.v,1.3,0xffc070,.6,6.5)}
 else light(C,0,0,2.2,0xffc070,.5,7);
 hang(C,'hanger',{y:.95,walls:['left','right']});hang(C,'pitchfork',{y:0});hang(C,'ladder',{y:0,walls:['left','right','back']});
 near(C,null,['besom','bucket_m2','basket_s2'],[1,2])};
// temple: the altar on the back wall (statuette, candles and offerings of bread, fruit and incense), urns or obelisks either side,
// kneeling cushions before it, pews in rows facing it either side of an aisle from the door, a votive table and lamps
P.temple=C=>{const al=onWall(C,'counter',{walls:['back'],pref:'mid',clear:1.3,tag:'altar',avoidWin:0})||onWall(C,'potiontable',{walls:['back'],pref:'mid',clear:1.0,tag:'altar'});
 if(al){onTop(C,al,['idol_t'],[1,1]);onTop(C,al,['candle','candle','loaf_1','roll_2','apple_a','flask','vase_m2','bowl_metal'],[4,7]);
  for(const sd of[-1,1]){const k=C.tier>=2&&C.chance(.5)?'obelisk':'urn',e=CAT[k];at(C,k,al.u+sd*(al.w/2+e.w/2+.2),-C.V+e.d/2+.04,0,{opt:1})}
  const cv=al.rect.z1+.5;for(const sd of[-1,1])if(C.chance(.85))lay(C,'cushion',al.u+sd*.4,cv,(C.R()-.5)*.3);
  light(C,al.u,al.v+.4,1.5,0xffd090,.7,6.5)}
 // pews: benches turned to face the altar, from the aisle outward, leaving a walk along each side wall
 const pew=C.tier>=1?'bench_s':'bench_fur',b=CAT[pew],len=b.d,dep=b.w,ah=.65,side=.8;
 for(let v=(al?al.rect.z1+1.45:-C.V+1.6)+dep/2;v<=C.V-1.7;v+=dep+.85)for(const sd of[-1,1]){let u=C.dc+sd*(ah+len/2);
  for(let k=0;k<3&&Math.abs(u)+len/2<=C.U-side;k++,u+=sd*(len+.02))at(C,pew,u,v,HP,{opt:1,tag:'pew'})}
 // votive table with candles on a side wall, lamps in the back corners
 const vt=onWall(C,'table_s2',{walls:['left','right'],opt:1});if(vt)onTop(C,vt,['candle','candle','flask','vase_m2','loaf_3'],[2,4]);
 for(let i=0;i<2;i++){const l=inCorner(C,'lamp_m1',{opt:1,anyWin:1});if(l)light(C,l.u,l.v,1.8,0xffe0a0,.5,7)}
 near(C,null,['vase_m1','vase_m3','plant'],[2,3])};
// ---------- lived-in fill (Forest, 27 Nov: "lived-in"): top up surfaces and floor until the room reads as used ----------
const HOMEF={t:['mug_s','mug_s2','cup_s','bowl_s','bowl_s2','apple_a','apple_b','candle','book_flat','bottle_s','spoon','jug_2'],f:['basket_s1','basket_s4','bucket_m1','sack_s','besom','basket_s2'],w:['hanger','platerack']};
const FILL={house:HOMEF,cottage:HOMEF,shack:{t:HOMEF.t,f:['basket_s2','bucket_m1','sack_s','crate_s1','smallsack'],w:['hanger']},villa:{t:['mug_d','cup_m','candle','book_3','book_flat','vase_m2','jug_3','bottle_m1','purse'],f:['vase_m1','vase_m3','pot_m2','plant','chest_m'],w:['hanger','trophy']},
 quiet:{t:['candle','book_flat','cup_s','bowl_s2','scroll','crystal','apple_c'],f:['basket_s1','basket_s4','bucket_m1','besom'],w:['hanger','platerack']},
 bakery:{t:['loaf_1','loaf_3','roll_1','roll_2','roll_3','sweet_1','sweet_2','flourbowl'],f:['sack_m','sack_s','bag_m','basket_s4','sack_m1'],w:['hanger']},
 smithy:{t:['hammer','mug_d','bottle_m1','saw','pan_m'],f:['box_m','supplies_m','bucket_m1','toolbasket','orebarrel','smallsack'],w:['sword']},
 tavern:{t:['mug_s','mug_s2','mug_d','jug_1','jug_2','bottle_1','bottle_2','food','fish_2','candle'],f:['barrel_m','crate_s2','sack_s','barrel_s'],w:['hanger','trophy']},
 fishmonger:{t:['fish_1','fish_2','fillet','cutboard','bowl_metal'],f:['barrel_s','crate_s1','crate_s3','bucket_m2','basket_s2','basket_s1'],w:['spears','hanger']},
 grocer:{t:['apple_a','apple_b','apple_c','carrot','corn','jar_m'],f:['vegbasket','basket_s1','sack_m','crate_s3','basket_s4','bale'],w:['hanger']},
 seer:{t:['candle','crystal','scroll','book_flat','potions','flask','book_7'],f:['vase_m3','pot_m2','idol'],w:['hanger']},
 mason:{t:['hammer','saw','scroll','mug_s'],f:['crate_s2','toolbasket','bucket_m1','box_m','stump','crate_s3'],w:['ladder','hanger']},
 office:{t:['book_flat','scroll','candle','book_2','book_8','purse'],f:['vase_m1','pot_m2','chest_m'],w:['hanger']},
 granary:{t:['flourbowl','scroll'],f:['sack_m','sack_m1','sack_s','bag_m','bale'],w:['ladder']},stable:{t:['bowl_s','lantern'],f:['bale','bucket_m2','sack_s','basket_s2','sack_m'],w:['hanger','pitchfork']},
 temple:{t:['candle','vase_m2','bowl_metal','flask'],f:['vase_m1','vase_m3','plant','cushion'],w:[]}};
function fill(C){const F=FILL[C.kind]||HOMEF,area=C.Wi*C.Di,target=Math.round(area*(C.kind==='temple'?.5:1.05)),count=()=>C.items.filter(i=>i.role!=='light'&&i.role!=='r').length;
 for(let n=0;n<40&&count()<target;n++){const a=C.R();
  if(a<.45){const hosts=C.items.filter(i=>i.role==='f'&&CAT[i.key].sf.length&&!/bed_|chair|stool|bench|oven|forge|range|anvil|grindstone|sawhorse|firewood|sheetstand|lamp|throne|wardrobe|weaprack|armorstand|spearrack|idol|obelisk|stump/.test(i.key));
   if(hosts.length){const h=C.pick(hosts);onTop(C,h,F.t,[1,2],/shelf|cupboard|bookshelf/.test(h.key)?'shelves':'top');continue}}
  if(a<.88||!F.w.length){const an=C.items.filter(i=>i.role==='f'&&i.wall&&i.rect);near(C,an.length&&C.R()<.6?C.pick(an):null,F.f,[1,1])}else hang(C,C.pick(F.w),{y:C.pick(F.w)==='ladder'?0:.95})}}
// ---------- walkability (same flood as interiors.js, 0.2 m grid, 0.28 m body) ----------
function reach(C){const g=.2,nx=Math.ceil(2*C.U/g),nz=Math.ceil(2*C.V/g),bl=new Uint8Array(nx*nz),pad=.28;
 for(const b of C.solids){for(let i=Math.max(0,((b.x0-pad+C.U)/g)|0);i<=Math.min(nx-1,((b.x1+pad+C.U)/g)|0);i++)for(let j=Math.max(0,((b.z0-pad+C.V)/g)|0);j<=Math.min(nz-1,((b.z1+pad+C.V)/g)|0);j++){const x=-C.U+(i+.5)*g,z=-C.V+(j+.5)*g;if(x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad)bl[j*nx+i]=1}}
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=-C.U+(i+.5)*g,z=-C.V+(j+.5)*g;if(x<-C.U+.22||x>C.U-.22||z<-C.V+.22)bl[j*nx+i]=1}
 let si=Math.min(nx-1,Math.max(0,((C.dc+C.U)/g)|0)),sj=nz-1;while(sj>0&&bl[sj*nx+si])sj--;
 let free=0;for(let k=0;k<bl.length;k++)if(!bl[k])free++;if(!free||bl[sj*nx+si])return{r:0,seen:null,nx,nz,g};
 const seen=new Uint8Array(nx*nz),st=[sj*nx+si];seen[st[0]]=1;let n=0;
 while(st.length){const c=st.pop();n++;const i=c%nx,j=c/nx|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const A=i+a,B=j+b;if(A<0||B<0||A>=nx||B>=nz)continue;const k=B*nx+A;if(!seen[k]&&!bl[k]){seen[k]=1;st.push(k)}}}
 return{r:n/free,seen,nx,nz,g}}
// can the player stand in front of this piece? (any reached cell within 0.75 m of its rect)
function usable(C,F,r){if(!F.seen)return false;const g=F.g;for(let i=0;i<F.nx;i++)for(let j=0;j<F.nz;j++){if(!F.seen[j*F.nx+i])continue;const x=-C.U+(i+.5)*g,z=-C.V+(j+.5)*g;
  if(x>r.x0-.75&&x<r.x1+.75&&z>r.z0-.75&&z<r.z1+.75)return true}return false}
function dropItem(C,it){const i=C.items.indexOf(it);if(i>=0)C.items.splice(i,1);const s=C.solids.findIndex(b=>b.it===it);if(s>=0)C.solids.splice(s,1);
 for(let k=C.items.length-1;k>=0;k--){const o=C.items[k];if(o.top&&o.on===it.key&&it.rect&&o.u>=it.rect.x0-.01&&o.u<=it.rect.x1+.01&&o.v>=it.rect.z0-.01&&o.v<=it.rect.z1+.01)C.items.splice(k,1)}}
// ---------- furnish ----------
const memo=new Map();
function furnish(room,opt){opt=opt||{};const key=[room.kind,room.seed,room.x0,room.x1,room.z0,room.z1,room.y,room.door&&room.door.side,room.door&&room.door.c,room.tier,room.story,opt.wallT].join('|');
 if(!room.keep&&!room.windows&&memo.has(key))return memo.get(key);
 const C=Ctx(room,opt),out={kind:C.kind,tier:C.tier,story:C.story,items:[],blocks:[],reach:1,dropped:0,palette:Object.assign({},PAL[C.kind]||PAL.house)};
 if(C.Wi<2||C.Di<2){out.tooSmall=1;return out}
 out.palette=paletteFor(C.kind,C.tier);
 (P[C.kind]||P.house)(C);fill(C);
 // walkability: drop optional pieces (last placed first, then any) until 92 percent of the floor is reachable from the door and every piece with a front can be used
 let F=reach(C);
 for(let round=0;round<3;round++){
 for(let n=0;n<14&&F.r<.92;n++){// drop the piece whose removal opens the most floor; optional pieces and seats go first
  let best=null,bv=-1;for(const it of C.items){if(it.role!=='f')continue;const i=C.solids.findIndex(b=>b.it===it);if(i<0)continue;const sv=C.solids.splice(i,1)[0],r=reach(C).r;C.solids.splice(i,0,sv);
   const v=r+(it.opt?.02:0)+(/chair|stool|bench/.test(it.key)?.01:0);if(v>bv){bv=v;best=it}}
  if(!best)break;dropItem(C,best);out.dropped++;F=reach(C)}
 let gone=0;for(const it of C.items.slice())if(it.role==='f'&&!usable(C,F,it.rect)){dropItem(C,it);out.dropped++;gone++;F=reach(C)}
 if(!gone&&F.r>=.92)break}
 out.reach=F.r;
 // to world
 for(const it of C.items){const[x,z]=C.toWorld(it.u,it.v),o={key:it.key,x,y:it.y,z,ry:it.ry+C.turn+(it.key==='light'?0:CAT[it.key].f),role:it.role};
  if(it.key==='light'){o.light=it.light;o.low=1;out.items.push(o);continue}
  Object.assign(o,{id:it.id,a:it.a,s:it.s,h:it.h,w:it.w,d:it.d,fb:it.fb,ax:'y'});if(it.top)o.top=1;if(it.on)o.on=it.on;if(it.wall)o.wall=it.wall;if(it.hung)o.hung=1;if(it.role!=='f')o.low=1;out.items.push(o);
  if(it.role==='f'&&it.rect){const a=C.toWorld(it.rect.x0,it.rect.z0),b=C.toWorld(it.rect.x1,it.rect.z1);out.blocks.push({x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),z0:Math.min(a[1],b[1]),z1:Math.max(a[1],b[1])})}}
 out.lights=out.items.filter(i=>i.key==='light');
 if(!room.keep&&!room.windows){memo.set(key,out);if(memo.size>24)memo.delete(memo.keys().next().value)}
 return out}
// enter.js reads catalogue[key].low to tell furniture (colliders) from small things
const catalogue={};for(const k in CAT)catalogue[k]=Object.assign({low:CAT[k].r!=='f'},CAT[k],{pk:[CAT[k].id,CAT[k].w,CAT[k].d,CAT[k].h]});catalogue.light={low:1,r:'light'};
const asList=res=>res.items.filter(i=>i.id).map(i=>[i.id,i.h,'y',i.x,i.y,i.z,i.ry]);
// the assets a build must ship for these rooms
const assets=()=>Array.from(new Set(Object.values(CAT).map(e=>e.a)));
// shell colours for a kind and tier (poor homes take the cottage palette)
const paletteFor=(kind,tier)=>{const k=kindOf(kind||'house'),t=tier==null?TIER[k]:tier;return Object.assign({},t===0&&/house|cottage/.test(k)?PAL.cottage:PAL[k]||PAL.house)};
const INT={furnish,paletteFor,kinds:KINDS,kindFor,seedOf,catalogue,asList,assets,CAT,programs:P,palette:PAL,STORIES,TIER,resolve:null};
return INT})();
if(typeof module!=='undefined')module.exports=INTERIORS2;
