// exterior.js - building exterior overhaul for town houses, shops and diviner buildings (Forest, 27 Nov 2026).
// Forest's choices: walls mixed by district (stone near the cliff and temple, whitewash in the market, timber in the cove);
// roofs follow the district (slate gables, terracotta tiles, thatch or boards); brass armillary spheres only on diviner
// towers and domes; windows are dark glass by day and glow warm at night.
//
// It restyles the piece stream that blueprint(L,kind) (base.html) already made, so builders still lay every piece and the
// door, footprint, collider and room contract (enter.js doorOf) do not move. It never calls the game's rnd(): its own
// seeded hash RNG per lot (WORLD_SEED, x, z, kind) gives each building its own look, the same on every reload.
//
// House shapes (Forest, Dec 2026, "more building variety"): each house also rolls a roof form (street-side gable, front-facing
// gable, hip roof or flat roof terrace) and a few details (porch, balcony, bay window, side lean-to, climbing vine; shops get an
// awning, counter and hanging sign). Same footprint, door and collider as before; only about a quarter of houses keep the corner turret.
//
// Pure parts (node-testable): district, palette, shapeOf, restyle, plasterRects, nightColor.
// Glue (wire-exterior.js) wraps blueprint, place and bake, and calls EXTERIOR.night each frame.
(function(root){
'use strict';
const PI=Math.PI,TA=Math.tan(.72),FH=3.5,CH=.25;

// ---------- seeded hash rng ----------
function hash(){let h=2166136261>>>0;for(let i=0;i<arguments.length;i++){let v=arguments[i];if(typeof v==='string'){for(let k=0;k<v.length;k++){h^=v.charCodeAt(k);h=Math.imul(h,16777619)>>>0}}else{v=Math.round(v*10)|0;h^=v&0xffff;h=Math.imul(h,16777619)>>>0;h^=v>>>16;h=Math.imul(h,16777619)>>>0}}return h>>>0}
function rng(seed){let a=seed>>>0;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pickR=(r,a)=>a[r()*a.length|0];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// colour helpers on 0xRRGGBB ints
function mul(c,f){const r=Math.min(255,((c>>16)&255)*f)|0,g=Math.min(255,((c>>8)&255)*f)|0,b=Math.min(255,(c&255)*f)|0;return(r<<16)|(g<<8)|b}
function mix(c1,c2,t){const r=((c1>>16)&255)*(1-t)+((c2>>16)&255)*t,g=((c1>>8)&255)*(1-t)+((c2>>8)&255)*t,b=(c1&255)*(1-t)+(c2&255)*t;return(r<<16)|(g<<8)|b}

// ---------- palettes ----------
const PAL={
 stone:{wall:[0x8a8276,0x938a7d,0x7e776c,0x9c9282,0x857b6d,0x8f8371,0x787166],quoin:0xa39a89,band:0x958c7e,cap:0x9d9484,lintel:0xa9a090,trim:[0x5b4330,0x4e3b2b,0x604a36],chim:0x8e877c,floor:[0x8a8378,0x7f796f,0x948c80],gable:0x5e4a36,batten:0x46372a},
 whitewash:{plaster:[0xf1ead9,0xece2cc,0xf3eee2,0xe8dcc4,0xefe0c8,0xe9e4da,0xf0e4cf],brick:[0xa0583a,0x9a5a40,0xa8654a,0x8f4f36],band:0x5a4430,cap:0xcfc4ad,lintel:0xd4cab6,trim:[0x3f6b5a,0x3d5a7a,0x7a3b32,0x6b7a4a,0x48606e],chim:0x8f4c35,floor:[0x9a9284,0x8f887b,0xa39b8c]},
 timber:{plaster:[0xe6d6b0,0xdcc8a0,0xd9cfb8,0xe2d2ae],frame:[0x4a3828,0x55402c,0x3f3226],brick:[0x7d776c,0x857e72,0x6f695f],band:0x4a3828,cap:0x4a3828,lintel:0x4a3828,trim:[0x4a5a5f,0x5d4a35,0x56605a],chim:0x7d776c,floor:[0x7d776c,0x736d63]}
};
const ROOF={
 slate:{tile:[0x4b5361,0x525a68,0x444b57,0x58606c,0x4e5560],ridge:0x3c4148,lichen:0x7d8460,sy:.08,fascia:0x3a3530},
 terracotta:{tile:[0xb5653e,0xa85a36,0xbf7049,0x9d5333,0xb06240],ridge:0xa04f2e,lichen:0x8a6a3e,sy:.12,fascia:0x5a4430},
 thatch:{tile:[0xa08a5a,0x96804f,0xa99563,0x8c784a],ridge:0x6f5c3a,lichen:0x6e6a48,sy:.3,fascia:0x4a3828},
 boards:{tile:[0x6f6a60,0x7a7468,0x655f55,0x726a5c],ridge:0x4f4a42,lichen:0x5d6448,sy:.1,fascia:0x4a4238}
};
const IRON=0x2e2f33,POT=0x9c5a3c,GLASS_DAY=[.13,.16,.21],WARM=[1,.72,.36];

// ---------- districts ----------
// The sea cliff runs along z ~ 0 (sea to +z), the plaza and market sit around (0,-60), the cove and quay lie below the cliff
// (y < -4, around x 0, z 12 to 22). Boundaries wobble by a seeded few metres so they read as grown, not drawn.
function district(x,z,y,o){o=o||{};const seed=o.seed||0;if(o.force)return{d:o.force,edge:0};
 const jit=(hash(seed,'dj',Math.floor(x/9),Math.floor(z/9))%1000/1000-.5)*10;
 if(y<-4||Math.hypot(x,z-16)<16)return{d:'timber',edge:0};
 const temples=o.temples||[];let dt=1e9;for(const t of temples)dt=Math.min(dt,Math.hypot(x-t.x,z-t.z));
 const sCliff=z-(-24+jit),sTemple=(30+jit*.6)-dt,s=Math.max(sCliff,sTemple);
 if(s>0)return{d:'stone',edge:s<4?1:0};
 return{d:'whitewash',edge:s>-5?1:0}}

// ---------- house shapes ----------
// Which roof form and details a house gets. Its own hash streams, so it never changes with the number of storeys (a raised house
// keeps its shape). ctx.shape = {roof, extras:[...]} forces it (QA and tests).
const TURRET_PCT=25;
function keepTurret(x,z,seed){return hash(seed||0,'turret',x,z)%100<TURRET_PCT}
const ROOF_ODDS={stone:{gable:35,front:25,hip:40},whitewash:{gable:20,front:20,hip:20,terrace:40},timber:{gable:40,front:40,hip:20}};
const EXTRA_ODDS={porch:.35,balcony:.55,bay:.3,leanto:.3,vine:.25};
function shapeOf(L,dist,seed,turret,f,force){
 if(force)return{roof:turret?'gable':force.roof||'gable',extras:(force.extras||[]).slice()};
 const r=rng(hash(seed||0,'shape',L.x,L.z)),odds=ROOF_ODDS[dist];
 let roof='gable',n=r()*100;for(const k in odds){n-=odds[k];if(n<0){roof=k;break}}
 if(turret)roof='gable';
 const roll={};for(const k in EXTRA_ODDS)roll[k]=r()<EXTRA_ODDS[k];
 if(/(Workshop|Scriptorium)$/.test(L.name||'')){roll.shop=true;roll.bay=false}
 if(f<2)roll.balcony=false;
 if(roll.balcony)roll.porch=false;          // the balcony already shelters the door
 if(turret)roll.bay=roll.leanto=false;      // the turret takes the front right corner
 return{roof,extras:Object.keys(roll).filter(k=>roll[k])}}
// the same local frame turned a quarter: u runs front to back, v left to right
function turned(F){return{w:(u,v)=>F.w(v,-u),A:(arr,ph,u,y,v,sx,sy,sz,c,ry,rx,rz,g,h)=>F.A(arr,ph,v,y,-u,sx,sy,sz,c,(ry||0)+PI/2,rx,rz,g,h)}}

// ---------- local frame ----------
function frame(L){const cr=Math.cos(L.rot||0),sr=Math.sin(L.rot||0);
 return{cr,sr,
  w(x,z){return[L.x+x*cr+z*sr,L.z-x*sr+z*cr]},
  loc(p){const dx=p.x-L.x,dz=p.z-L.z;return[dx*cr-dz*sr,dx*sr+dz*cr]},
  A(arr,ph,x,y,z,sx,sy,sz,c,ry,rx,rz,g,h){const p={ph,x:L.x+x*cr+z*sr,y:L.y+y,z:L.z-x*sr+z*cr,sx,sy,sz,c,ry:(ry||0)+(L.rot||0),rx:rx||0,rz:rz||0,g:g||0,h:h||0,ex:1};if(arr)arr.push(p);return p}}}

// angle a mod PI/2 close to 0 ?
const aligned=a=>{const m=((a%(PI/2))+PI/2)%(PI/2);return m<.05||m>PI/2-.05};

// ---------- the restyle ----------
// L: a lot whose L.ps blueprint() just filled (generic kinds only). ctx: {seed, temples, C:{LIME,SLATE,BRASS,INDIGO,AMBER,TIMBER,CYAN}}
function restyle(L,kind,ctx){ctx=ctx||{};const C=ctx.C||{};
 if(!L||!L.ps||!L.ps.length||L.ex)return false;
 if(!/^(hall|dome|tower|great)$/.test(kind))return false;
 if(L.ps[0]&&L.ps[0].st!==undefined)return false;  // temple, castle and other staged streams
 if(L.door)return false;                             // business threads that bring their own door
 const r=rng(hash(ctx.seed||0,'ex',L.x,L.z,kind)),F=frame(L);
 const D=district(L.x,L.z,L.y,ctx),dist=D.d,P=PAL[dist];
 const roofMat=(kind==='hall')?(dist==='stone'?'slate':dist==='whitewash'?'terracotta':(r()<.6?'thatch':'boards')):'dome';
 const RF=ROOF[roofMat]||null;
 L.ex={v:1,district:dist,roofMat,edge:D.edge};L.district=dist;L.roofMat=roofMat;
 const ps=L.ps,round=kind==='tower'||kind==='great';
 // the building's base brick colour (the most common ph 2 colour)
 const cnt={};for(const p of ps)if(p.ph===2&&!p.sc)cnt[p.c]=(cnt[p.c]||0)+1;let lime=0,best=-1;for(const k in cnt)if(cnt[k]>best){best=cnt[k];lime=+k}
 const T=L.wt||4,f=Math.max(1,Math.round((T-.4)/FH));
 let hw=0,hd=0;if(!round){hw=L.shape[1]-.95;hd=L.shape[2]-.95}
 const ridgeY=T+hd*TA;
 // per-building picks
 const plaster=P.plaster?pickR(r,P.plaster):0,trim=pickR(r,P.trim),frameC=P.frame?pickR(r,P.frame):0;
 const mixed=dist==='whitewash'&&D.edge&&f>=2&&r()<.6;  // stone ground floor near the stone district edge
 const plasterOn=dist!=='stone';
 // turret on a hall?
 const turret=kind==='hall'&&ps.some(p=>p.ph===2&&p.oc);
 const tx=hw-.15,tz=hd-.15;
 // flaked plaster patches: clusters on the walls near the ground or corners
 const flakes=[];if(plasterOn&&!round){const n=1+(r()*3|0);for(let k=0;k<n;k++){const side=r()*4|0,u=(r()-.5)*2*(side<2?hw:hd)*.9,y=.5+r()*(r()<.6?1.2:T-1);flakes.push({side,u,y,rad:.35+r()*.5})}}
 const sideOf=(lx,lz)=>Math.abs(Math.abs(lz)-hd)<.45&&Math.abs(lx)<=hw+.3?(lz>0?0:1):Math.abs(Math.abs(lx)-hw)<.45?(lx>0?2:3):-1;
 // window slots, as blueprint() cuts them
 const slots=[];if(!round){const wins=[[0,-(hw-1.5)],[0,hw-1.5],[1,-(hw-1.5)],[1,hw-1.5],[2,0],[3,0]];if(kind==='hall'&&Math.abs(2*hw-8)<.1)wins.push([1,0]);
  for(let fl=0;fl<(kind==='dome'?1:f);fl++)for(const[s,t]of wins)slots.push({s,t,fl,y0:.4+fl*FH})}
 const nearWinBelow=(side,u,ly)=>{for(const w of slots){if(w.s!==side)continue;const sill=w.y0+.95;if(Math.abs(u-w.t)<.42&&ly<sill&&ly>sill-1.3)return true}return false};
 const grime=ly=>1-.2*clamp(1-(ly-.4)/1.6,0,1);
 const shape=kind==='hall'?shapeOf(L,dist,ctx.seed,turret,f,ctx.shape):null,form=shape?shape.roof:null,has=k=>!!shape&&shape.extras.includes(k);
 if(shape){L.ex.shape=shape;if(form==='terrace')L.roofMat=L.ex.roofMat='terrace'}
 const bayS=has('bay')?(hash(ctx.seed||0,'bay',L.x,L.z)&1?1:-1):0,shopS=has('shop')?(hash(ctx.seed||0,'shop',L.x,L.z)&1?1:-1):0;
 const out=[],removed=[];
 for(const p of ps){
  if(p.sc||p.strike){out.push(p);continue}
  const[lx,lz]=F.loc(p),ly=p.y-L.y,lry=(p.ry||0)-(L.rot||0);
  // foundation slabs and plinths: lilac slate becomes paving and rubble
  if(p.ph===0){if(C.SLATE&&C.SLATE.includes(p.c))p.c=pickR(r,P.floor);out.push(p);continue}
  if(p.ph===2&&p.c===lime&&!p.sc){
   const side=p.oc?-1:sideOf(lx,lz),u=side<2?lx:lz;
   const gableB=!round&&ly>T&&kind==='hall';
   if(gableB&&form!=='gable'){removed.push(p);continue}
   let col;
   const stoneHere=dist==='stone'||(mixed&&ly<.4+FH);
   if(stoneHere)col=pickR(r,(P.wall||PAL.stone.wall));
   else col=plaster;
   if(!stoneHere&&!p.in&&!p.oc&&side>=0&&!gableB){
    let flaked=false;for(const fk of flakes)if(fk.side===side&&Math.hypot(u-fk.u,ly-fk.y)<fk.rad)flaked=true;
    if(flaked)col=pickR(r,P.brick);else{p.pl=1;p.in=1}
   }
   if(!stoneHere&&p.oc&&!p.in){p.pl=2;p.in=1}  // round wall: smooth plaster quads, drawn by the bake hook
   if(gableB&&!p.in){p.hid=1;p.in=1}          // gable bricks sit behind the new gable face
   let g=grime(ly);if(side>=0&&nearWinBelow(side,u,ly))g*=.86;
   p.c=mul(col,g);if(p.pl)p.plc=col;
   out.push(p);continue}
  if(p.ph===3){
   if(kind==='hall'&&p.oc){p.c=RF.fascia;out.push(p);continue}  // turret eave ring reads as roof trim
   if(C.INDIGO!==undefined&&p.c===C.INDIGO)p.c=dist==='stone'?P.band:dist==='timber'?frameC:P.band;
   else if(C.BRASS!==undefined&&p.c===C.BRASS&&kind==='hall')p.c=dist==='timber'?frameC:P.cap;
   else if(C.BRASS!==undefined&&p.c===C.BRASS)p.c=dist==='stone'?P.cap:p.c;
   out.push(p);continue}
  if(p.ph===4&&kind==='hall'){
   if(form!=='gable'){removed.push(p);continue}
   const onTurret=turret&&Math.hypot(lx-tx,lz-tz)<1.9&&ly>T-1;
   if(C.BRASS!==undefined&&p.c===C.BRASS){
    if(ly>ridgeY-.2&&ly<ridgeY+.6&&!onTurret){p.c=RF.ridge;if(roofMat==='thatch'){p.sy=.42;p.sz=.62}out.push(p);continue}
    p.c=IRON;out.push(p);continue}  // the turret spike becomes an iron finial
   // roof tiles: colour by roof material with seeded patches (lichen on old slate, sun-bleach on tiles)
   const patch=(hash(ctx.seed||0,'pt',Math.floor(lx/1.3),Math.floor(ly/1.1),L.x)%1000)/1000;
   let c=pickR(r,RF.tile);if(patch>.86)c=mix(c,RF.lichen,.45);else if(patch<.12)c=mul(c,.9);
   const eave=clamp(1-(ly-(T-.3))/1.2,0,1);c=mul(c,1-.08*eave);
   p.c=c;if(!onTurret&&Math.abs(p.rx||0)>.3){p.sy=RF.sy;if(roofMat==='thatch')p.sz*=1.04}
   out.push(p);continue}
  if(p.ph===5&&!p.g&&C.BRASS!==undefined&&p.c===C.BRASS&&kind!=='hall'){out.push(p);continue}
  if(p.ph===5){
   if(kind==='hall'){
    // the turret crystal becomes a weathervane; turret windows stay (glass tracked day/night); the rest is rebuilt below
    if(p.c===0x8fb8e8){removed.push(p);vane(out,F,lx,ly-.6,lz,r,'turret');continue}
    if(turret&&!aligned(lry)&&Math.abs(Math.abs(lry%(PI))-PI/4)<.1&&Math.hypot(lx-tx,lz-tz)<1.8){if(p.g===1&&!p.h){p.xw=1}out.push(p);continue}
    removed.push(p);continue}
   if(p.g===1&&!p.h&&C.AMBER!==undefined&&p.c===C.AMBER)p.xw=1;   // diviner windows keep their shape, glass goes dark by day
   out.push(p);continue}
  out.push(p)}
 // the stream ends with strike pieces; new pieces go before them
 let strikeAt=out.length;while(strikeAt>0&&(out[strikeAt-1].strike||out[strikeAt-1].ph===6))strikeAt--;
 const tail=out.splice(strikeAt);
 const anchors={windows:[],door:null,roof:null,chimney:null,wallTop:L.y+T};
 if(!round){
  const fin=[],wallP=[],roofP=[];
  // windows
  if(kind==='hall'){for(const w of slots){if(bayS&&w.s===0&&w.fl===0&&Math.sign(w.t)===bayS)continue;addWindow(fin,F,w,hw,hd,{dist,trim,P,r,frameC,anchors,L,shut:dist!=='stone'||r()<.5})}
   addDoor(fin,F,hw,hd,{dist,trim,P,RF,r,anchors,L,frameC,kind,noHood:has('porch')||has('balcony'),lantern:bayS?-bayS:shopS?-shopS:0})}
  else{for(const p of out)if(p.xw)anchors.windows.push(winAnchor(L,F,p));const d=F.w(0,hd-.2);anchors.door={x:d[0],y:L.y+.4,z:d[1],nx:Math.sin(L.rot||0),nz:Math.cos(L.rot||0),w:1.3,h:2.4}}
  // rain streaks under sills on plaster walls
  L.ex.streaks=plasterOn?streaks(F,L,slots,hw,hd,r,mixed,plaster):[];
  // district wall dress
  if(dist==='stone'||mixed)quoins(wallP,F,hw,hd,mixed?.4+FH:T,{P:PAL.stone,turret});
  if(dist==='timber')timberFrame(wallP,F,hw,hd,f,slots,{frameC});
  const wallC=dist==='stone'?PAL.stone.gable:plaster;
  if(kind==='hall'){
   const o={RF,roofMat,dist,P,r,turret,anchors,L,frameC,plaster,trim,fin,wallC,seed:ctx.seed||0};
   if(form==='gable')roofDress(roofP,F,hw,hd,T,o);
   else if(form==='front')frontGable(roofP,F,hw,hd,T,o);
   else if(form==='hip')hipRoof(roofP,F,hw,hd,T,o);
   else terrace(roofP,F,hw,hd,T,o);
   extras(fin,F,hw,hd,T,shape,Object.assign({bayS,shopS,dep:L.y-(L.lo!=null?L.lo:L.y)},o));
  }else{
   // dome: diviner sanctuary keeps its drum and armillary
   anchors.roof={kind:'dome',cx:L.x,cy:L.y+T+3,cz:L.z,hw,hd,ry:L.rot||0,eaveY:L.y+T,ridgeY:L.y+(L.hgt||T+6)};
  }
  // insert: wall dress before the first roof tile, roof dress after the last roof piece, fin before the strikes
  let firstRoof=out.findIndex(p=>p.ph===4);if(firstRoof<0)firstRoof=out.length;
  out.splice(firstRoof,0,...wallP);
  let lastRoof=-1;for(let i=0;i<out.length;i++)if(out[i].ph===4)lastRoof=i;
  if(lastRoof<0)lastRoof=out.length-1;
  out.splice(lastRoof+1,0,...roofP);
  out.push(...fin);
  L.ex.box={hw,hd};L.ex.gable=form==='gable'?{hw,hd,T,col:wallC,board:dist==='stone'}:form==='front'?{hw:hd,hd:hw,T,col:wallC,board:dist==='stone',turn:true}:null;
 }else{
  // diviner towers: district walls, original windows (tracked) and armillary stay
  const rr=kind==='great'?4.6:2.8;
  for(const p of out)if(p.xw)anchors.windows.push(winAnchor(L,F,p));
  const d=F.w(0,rr);anchors.door={x:d[0],y:L.y+.4,z:d[1],nx:Math.sin(L.rot||0),nz:Math.cos(L.rot||0),w:1.3,h:2.4};
  anchors.roof={kind:'dome',cx:L.x,cy:L.y+T+rr*.6,cz:L.z,hw:rr,hd:rr,ry:L.rot||0,eaveY:L.y+T,ridgeY:L.y+(L.hgt||T+rr)};
 }
 out.push(...tail);
 L.ps=out;L.anchors=anchors;
 return true}

// ---------- windows ----------
// wall frame: side 0 front (+z), 1 back (-z), 2 right (+x), 3 left (-x); u runs along the wall, n out of it
function wallPut(arr,F,ph,side,hw,hd,u,n,y,su,sy,sn,c,extra){
 let x,z,ry;if(side===0){x=u;z=hd-.005+n;ry=0}else if(side===1){x=u;z=-(hd-.005+n);ry=0}else if(side===2){x=hw-.005+n;z=u;ry=PI/2}else{x=-(hw-.005+n);z=u;ry=PI/2}
 const p=F.A(arr,ph,x,y,z,su,sy,sn,c,ry,extra&&extra.rx||0,extra&&extra.rz||0,extra&&extra.g||0,extra&&extra.h||0);if(extra&&extra.xw)p.xw=1;return p}
function addWindow(fin,F,w,hw,hd,o){const{dist,trim,P,r}=o,s=w.s,t=w.t,y0=w.y0,lintel=dist==='timber'?o.frameC:P.lintel;
 const glass=wallPut(fin,F,5,s,hw,hd,t,-.07,y0+1.75,.94,1.44,.05,0xffb85c,{g:1,xw:1});
 glass.lit=r()<.8;
 wallPut(fin,F,5,s,hw,hd,t,-.03,y0+1.75,.06,1.44,.06,lintel);                 // mullion
 wallPut(fin,F,5,s,hw,hd,t,-.03,y0+2.02,.94,.06,.06,lintel);                  // transom
 wallPut(fin,F,5,s,hw,hd,t,.05,y0+2.57,1.32,.17,.14,lintel);                  // lintel
 wallPut(fin,F,5,s,hw,hd,t,.07,y0+.93,1.24,.1,.2,lintel);                     // sill
 if(o.shut){for(const k of[-1,1]){wallPut(fin,F,5,s,hw,hd,t+k*.78,.035,y0+1.76,.5,1.44,.05,trim);
   for(const yy of[1.3,2.2])wallPut(fin,F,5,s,hw,hd,t+k*.78,.065,y0+yy,.46,.07,.02,mul(trim,.75))}}
 const L=o.L,[cx,cz]=[glass.x,glass.z],nrm=[[0,1],[0,-1],[1,0],[-1,0]][s],cr=Math.cos(L.rot||0),sr=Math.sin(L.rot||0);
 const nx=nrm[0]*cr+nrm[1]*sr,nz=-nrm[0]*sr+nrm[1]*cr;
 const a={x:cx,y:L.y+y0+1.03,z:cz,nx,nz,w:.94,h:1.44,shutters:!!o.shut,shutterU:.78,glass:-1};o.anchors.windows.push(a);glass.anc=a}
function winAnchor(L,F,p){const dx=p.x-L.x,dz=p.z-L.z,n=Math.hypot(dx,dz)||1,nx=Math.sin(p.ry||0),nz=Math.cos(p.ry||0),s=nx*dx+nz*dz<0?-1:1;const a={x:p.x,y:p.y-.68,z:p.z,nx:nx*s,nz:nz*s,w:.86,h:1.36,shutters:false,glass:-1};p.anc=a;return a}
function streaks(F,L,slots,hw,hd,r,mixed,plaster){const out=[];for(const w of slots){if(mixed&&w.fl===0)continue;const n=2+(r()*2|0);
  for(let k=0;k<n;k++){const u=w.t+(r()-.5)*.7,len=.5+r()*.8,wd=.12+r()*.2,yt=w.y0+.88;let x,z,ry;
   if(w.s===0){x=u;z=hd+.012;ry=0}else if(w.s===1){x=u;z=-hd-.012;ry=PI}else if(w.s===2){x=hw+.012;z=u;ry=PI/2}else{x=-hw-.012;z=u;ry=-PI/2}
   const p=F.w(x,z),gt=grimeY(yt)*.9,gb=grimeY(yt-len);out.push({x:p[0],y:L.y+yt-len/2,z:p[1],w:wd,h:len,ry:ry+(L.rot||0),c:mul(plaster,gt),sh:gb/gt})}}return out}
function grimeY(ly){return 1-.2*clamp(1-(ly-.4)/1.6,0,1)}
// ---------- door ----------
function addDoor(fin,F,hw,hd,o){const{dist,trim,P,RF,r}=o,doorC=dist==='stone'?0x5b4330:trim,sur=dist==='timber'?o.frameC:P.lintel;
 wallPut(fin,F,5,0,hw,hd,0,-.1,1.66,1.3,2.46,.1,mul(doorC,.95));                // leaf
 for(const yy of[.95,2.2])wallPut(fin,F,5,0,hw,hd,0,-.04,yy,1.18,.1,.03,mul(doorC,.7)); // ledges
 for(let k=-2;k<=2;k++)if(k)wallPut(fin,F,5,0,hw,hd,k*.26,-.045,1.66,.02,2.4,.02,mul(doorC,.8)); // plank joints
 wallPut(fin,F,5,0,hw,hd,.42,-.02,1.55,.08,.08,.06,IRON);                      // latch
 for(const k of[-1,1])wallPut(fin,F,5,0,hw,hd,k*.8,.04,1.66,.24,2.6,.2,sur);   // jambs
 wallPut(fin,F,5,0,hw,hd,0,.06,3.03,1.92,.28,.26,sur);                        // lintel
 wallPut(fin,F,5,0,hw,hd,0,.3,.36,1.9,.14,.62,dist==='timber'?0x7d776c:0xa39b8c); // step
 if(o.kind==='hall'&&dist!=='stone'&&!o.noHood){                                         // a small lean-to hood on brackets
  wallPut(fin,F,5,0,hw,hd,0,.42,3.5,2.1,.08,.86,RF.tile[0],{rx:.32});
  for(const k of[-1,1])wallPut(fin,F,5,0,hw,hd,k*.9,.25,3.25,.1,.5,.42,o.frameC||0x5a4430)}
 const rs=r()<.5?-1:1,side=o.lantern||rs;                                       // one lantern, on a seeded side (away from a bay or shop front)
 wallPut(fin,F,5,0,hw,hd,side*1.2,.25,2.55,.06,.06,.5,IRON);
 wallPut(fin,F,5,0,hw,hd,side*1.2,.48,2.28,.26,.36,.26,0xffb85c,{g:1,h:1});
 wallPut(fin,F,5,0,hw,hd,side*1.2,.48,2.49,.32,.06,.32,IRON);
 const L=o.L,d=F.w(0,hd-.2);o.anchors.door={x:d[0],y:L.y+.4,z:d[1],nx:Math.sin(L.rot||0),nz:Math.cos(L.rot||0),w:1.3,h:2.46}}
// ---------- roof forms that replace the plain side gable ----------
function tileColour(o,u,y,T){const patch=(hash(o.seed,'pt',Math.floor(u/1.3),Math.floor(y/1.1),o.L.x)%1000)/1000;
 let c=pickR(o.r,o.RF.tile);if(patch>.86)c=mix(c,o.RF.lichen,.45);else if(patch<.12)c=mul(c,.9);return mul(c,1-.08*clamp(1-(y-(T-.3))/1.2,0,1))}
// one roof slope facing +v (s=1) or -v (s=-1): the eave runs along u at v=s*(cross+.4). half(d) is the half length of the row d metres in from the eave.
function slope(arr,F,s,cross,run,half,T,o){const a=.72,sl=run/Math.cos(a),m=Math.ceil(sl/.55),yE=T-.4*TA,sy=o.RF.sy;
 for(let j=0;j<m;j++){const s0=(j+.5)*sl/m,d=s0*Math.cos(a),y=yE+s0*Math.sin(a)+.1,h=half(d);
  for(let u=-h-(j%2)*.25;u<h-.04;u+=.5){const u0=Math.max(u,-h),u1=Math.min(u+.5,h);if(u1-u0<.08)continue;
   F.A(arr,4,(u0+u1)/2,y,s*(cross+.4-d),u1-u0+.02,sy,sl/m*1.18*(o.roofMat==='thatch'?1.04:1),tileColour(o,u0,y,T),0,s*a)}}}
// ridge along the depth, so the gable (with a small attic window) faces the street
function frontGable(arr,F,hw,hd,T,o){const G=turned(F),along=hd,cross=hw,yE=T-.4*TA;
 for(const e of[-1,1])for(let c=0;c<20;c++){const half=cross-(CH*c+CH)/TA-.15;if(half<.25)break;
  for(let v=-half-(c%2)*.25;v<half-.04;v+=.5){const a=Math.max(v,-half),b=Math.min(v+.5,half);if(b-a<.06)continue;
   const p=G.A(arr,2,e*(along-.2),T+CH/2+CH*c,(a+b)/2,.19,CH-.03,b-a-.03,o.wallC);p.hid=1;p.in=1}}
 for(const s of[1,-1])slope(arr,G,s,cross,cross+.4,()=>along+.5,T,o);
 for(let i=0;i<Math.ceil(2*along+1);i++){const u=-along-.5+i+.5;G.A(arr,4,u,T+cross*TA+.3,0,1.02,.22,.26,o.RF.ridge)}
 roofDress(arr,G,along,cross,T,o);
 o.anchors.roof.ry+=PI/2;o.L.hgt=Math.max(o.L.hgt||0,T+cross*TA+2);
 if(cross*TA>1.9){const y=T+.95,sur=o.dist==='timber'?o.frameC:o.P.lintel;
  wallPut(o.fin,F,5,0,hw,hd,0,.1,y,.6,.7,.05,0xffb85c,{g:1,xw:1});
  wallPut(o.fin,F,5,0,hw,hd,0,.13,y,.05,.7,.05,sur);
  for(const dy of[-.42,.42])wallPut(o.fin,F,5,0,hw,hd,0,.12,y+dy,.84,.1,.14,sur)}}
// four slopes; a square house gets a pyramid
function hipRoof(arr,F,hw,hd,T,o){const G=turned(F),a=.72,yE=T-.4*TA,run=hd+.4,ridge=T+hd*TA+.3,rh=Math.max(0,hw-hd);
 for(const s of[1,-1])slope(arr,F,s,hd,run,d=>hw+.4-d,T,o);
 for(const s of[1,-1])slope(arr,G,s,hw,run,d=>Math.max(0,hd+.4-d),T,o);
 for(let d=.15;d<run;d+=.36)for(const sx of[-1,1])for(const sz of[-1,1])F.A(arr,4,sx*(hw+.4-d),yE+d*TA+.2,sz*(hd+.4-d),.24,.14,.44,o.RF.ridge,sx*sz*PI/4);
 F.A(arr,4,0,ridge,0,2*rh+.5,.22,.3,o.RF.ridge);
 const fasc=o.dist==='whitewash'?o.trim:o.RF.fascia;
 for(const s of[1,-1]){F.A(arr,4,0,yE-.04,s*(hd+.42),2*hw+.9,.22,.06,fasc);F.A(arr,4,s*(hw+.42),yE-.04,0,.06,.22,2*hd+.9,fasc)}
 const side=o.r()<.5?-1:1,cx=side*Math.max(.5,hw-1.8),cz=-hd*.45,top=ridge+.6+o.r()*.4;
 chimney(arr,F,cx,cz,T-.2,top,o);
 vane(o.fin,F,rh>.3?-side*rh:0,ridge+.05,0,o.r,'ridge');
 o.anchors.roof={kind:'hip',cx:o.L.x,cy:o.L.y+(T+ridge)/2,cz:o.L.z,hw:hw+.5,hd:hd+.4,rh,ry:o.L.rot||0,eaveY:o.L.y+yE,ridgeY:o.L.y+ridge};
 o.L.hgt=ridge+1.6}
function chimney(arr,F,x,z,base,top,o){const c=o.dist==='stone'?PAL.stone.chim:o.dist==='timber'?PAL.timber.chim:o.P.chim;
 F.A(arr,2,x,(base+top)/2,z,.72,top-base,.58,c);F.A(arr,4,x,top+.04,z,.9,.08,.76,o.dist==='stone'?PAL.stone.cap:0x8a8378);F.A(arr,4,x,top+.26,z,.17,.36,.17,POT);
 const w=F.w(x,z);o.anchors.chimney={x:w[0],y:o.L.y+top+.45,z:w[1]}}
// flat roof: parapet, a rooftop room at the back, a vine pergola and potted shrubs
function terrace(arr,F,hw,hd,T,o){const{r,trim}=o,wall=o.wallC,cap=o.dist==='stone'?PAL.stone.cap:PAL.whitewash.cap,wood=0x6a4e34;
 for(let x=-hw;x<hw-.01;x+=1)F.A(arr,4,x+.5,T+.18,0,1.01,.2,2*hd,pickR(r,[0xb08a68,0xa88262,0xb89270]));
 for(const s of[1,-1]){for(let x=-hw;x<hw-.01;x+=1){F.A(arr,4,x+.5,T+.55,s*(hd-.14),1.01,.72,.28,wall);F.A(arr,4,x+.5,T+.96,s*(hd-.14),1.02,.12,.4,cap)}
  for(let z=-hd+.28;z<hd-.29;z+=(2*hd-.56)/5){const l=(2*hd-.56)/5;F.A(arr,4,s*(hw-.14),T+.55,z+l/2,.28,.72,l+.01,wall);F.A(arr,4,s*(hw-.14),T+.96,z+l/2,.4,.12,l+.02,cap)}}
 const side=r()<.5?-1:1,px=side*(hw-1.45),pz=-hd+1.35;                        // rooftop room
 for(let k=0;k<5;k++)F.A(arr,4,px,T+.41+k*.42,pz,2.3,.42,2.1,wall);
 F.A(arr,4,px,T+2.37,pz,2.55,.14,2.35,cap);
 F.A(arr,4,px-side*.3,T+1.05,pz+1.07,.8,1.7,.06,trim);
 F.A(arr,4,px+side*.6,T+1.45,pz+1.07,.46,.56,.05,0xffb85c,0,0,0,1).xw=1;
 chimney(arr,F,px+side*.65,pz-.6,T+2.3,T+3,o);
 const gx=-side*(hw-1.55),gz=hd-1.45;                                          // pergola
 for(const x of[-1.15,1.15])for(const z of[-1,1])F.A(arr,4,gx+x,T+1.3,gz+z,.12,2.2,.12,wood);
 for(const z of[-1,1])F.A(arr,4,gx,T+2.45,gz+z,2.7,.14,.12,wood);
 for(let k=0;k<6;k++)F.A(arr,4,gx-1.15+k*.46,T+2.56,gz,.08,.08,2.4,wood);
 for(let k=0;k<22;k++)F.A(arr,4,gx-1.2+r()*2.4,T+2.6+r()*.12,gz-1+r()*2,.3+r()*.2,.12,.3+r()*.2,pickR(r,LEAF),r()*3);
 F.A(arr,4,gx,T+.55,gz-.5,1.3,.1,.45,wood);for(const x of[-.55,.55])F.A(arr,4,gx+x,T+.36,gz-.5,.1,.32,.4,wood);
 for(const[x,z]of[[-side*(hw-.65),-hd+.7],[side*(hw-.65),hd-.65],[side*.5,hd-.65]]){F.A(arr,4,x,T+.42,z,.45,.45,.45,POT);F.A(arr,4,x,T+.92,z,.62,.6,.62,pickR(r,LEAF),.78)}
 o.anchors.roof={kind:'flat',cx:o.L.x,cy:o.L.y+T+.2,cz:o.L.z,hw,hd,ry:o.L.rot||0,eaveY:o.L.y+T+.2,ridgeY:o.L.y+T+.3};
 o.L.hgt=T+3.6}
const LEAF=[0x4f7a3a,0x5d8a42,0x416b35,0x6d8f3f],AWNING=[0xa8403a,0x2f6a78,0x8a6a2a,0x56688f,0x5f7a45];
// ---------- details ----------
function extras(fin,F,hw,hd,T,shape,o){const{dist,trim,P,RF,r,bayS,shopS,dep}=o,wood=dist==='timber'?o.frameC:0x5a4430,front=(t,n,y,su,sy,sn,c,extra)=>wallPut(fin,F,5,0,hw,hd,t,n,y,su,sy,sn,c,extra);
 for(const k of shape.extras){
  if(k==='porch'){for(const s of[-1,1]){front(s*1.02,.62,1.7-dep/2,.14,2.7+dep,.14,wood);front(s*.54,.4,3.42,1.3,.09,1.0,RF.tile[1],{rz:-s*.46})}
   front(0,.62,3.02,2.3,.14,.14,wood);front(0,.4,3.74,.14,.12,1.04,RF.ridge)}
  else if(k==='balcony'){const y=.4+FH;front(0,.38,y,2.5,.14,.76,0x8a6a47);
   for(const t of[-1.05,0,1.05])front(t,.2,y-.24,.12,.36,.4,wood);
   for(let t=-1.2;t<=1.21;t+=.3)front(t,.72,y+.52,.07,.9,.07,wood);
   for(const s of[-1,1]){front(s*1.22,.38,y+1,.09,.09,.76,wood);front(s*1.22,.38,y+.52,.07,.9,.07,wood)}
   front(0,.72,y+1,2.53,.09,.09,wood);
   front(0,.02,y+1.1,.96,2.0,.07,trim);front(0,.07,y+1.55,.5,.7,.03,0xffb85c,{g:1,xw:1});front(0,.05,y+2.2,1.24,.16,.14,dist==='timber'?o.frameC:P.lintel)}
  else if(k==='bay'){const t=bayS*(hw-1.5),base=dist==='stone'?PAL.stone.wall[1]:o.plaster;
   front(t,.24,.82,1.62,.86,.5,base);front(t,.26,1.29,1.74,.1,.58,wood);
   const g=front(t,.46,1.95,1.34,1.22,.05,0xffb85c,{g:1,xw:1});g.lit=r()<.8;
   for(const s of[-1,1]){front(t+s*.7,.24,1.95,.05,1.22,.4,0xffb85c,{g:1,xw:1});front(t+s*.74,.46,1.95,.11,1.24,.11,wood)}
   front(t,.49,1.95,.06,1.22,.04,wood);front(t,.49,2.2,1.4,.06,.04,wood);front(t,.25,2.62,1.66,.14,.56,wood);
   front(t,.3,2.84,1.84,.1,.76,RF.tile[0],{rx:.38})}
  else if(k==='shop'){const t=shopS*(hw-1.5),c=AWNING[hash(o.seed,'awn',o.L.x,o.L.z)%AWNING.length];
   for(let i=0;i<6;i++)front(t-.75+i*.3,.47,2.92,.3,.07,1.0,i%2?0xeae0c8:c,{rx:.36});
   front(t,.26,1.24,1.5,.1,.52,0x8a6a47);for(const s of[-1,1])front(t+s*.62,.14,.98,.09,.44,.24,wood);
   for(let i=0;i<4;i++)front(t-.54+i*.36,.3,1.42+(i%2)*.03,.24,.24+(i%2)*.06,.24,pickR(r,[0xc98a4a,0x9c5a3c,0x6f8a9a,0xd8c48a,0x7a8a4a]));
   const s=-shopS*(hw-.35);front(s,.5,3.3,.06,.06,1.0,IRON);for(const n of[.62,.92])front(s,n,3.14,.03,.26,.03,IRON);
   front(s,.77,2.82,.07,.5,.66,0x9c7a52);front(s,.77,2.82,.09,.24,.34,c)}
  else if(k==='leanto'){const s=hash(o.seed,'lean',o.L.x,o.L.z)&1?1:-1,side=(z,n,y,su,sy,sn,c,extra)=>F.A(fin,5,s*(hw+n),y,z,sn,sy,su,c,0,0,extra&&extra.rz||0);
   for(const z of[-1.5,1.3])side(z,.95,1.2-dep/2,.13,2.3+dep,.13,wood);
   for(let i=0;i<6;i++)side(-1.6+i*.58,.56,2.52,.57,.09,1.24,mul(RF.tile[i%RF.tile.length],.96),{rz:-s*.4});
   for(let row=0;row<3;row++)for(let i=0;i<6-row;i++)side(-1.35+i*.27+row*.13,.42,.55+row*.23,.24,.22,.6,row%2?0x7a5a38:0x8a6a44);
   for(const[z,h]of[[.65,.8],[1.1,.66]]){side(z,.4,.4+h/2,.4,h,.4,0x6f4e30);side(z,.4,.4+h*.75,.43,.06,.43,IRON)}
   if(dep>.1)side(-.1,.55,.3-dep/2,3.1,dep+.2,1.1,PAL.stone.wall[2])}
  else if(k==='vine'){let s=hash(o.seed,'vine',o.L.x,o.L.z)&1?1:-1;if(shape.extras.includes('leanto'))s=hash(o.seed,'lean',o.L.x,o.L.z)&1?-1:1;
   const side=s>0?2:3,base=-hd+.45,top=Math.min(T-.3,2.6+r()*2.4);
   for(let y=.45;y<top;y+=.16){const spread=.2+.55*(1-(y-.4)/top);for(let i=0;i<2;i++)wallPut(fin,F,5,side,hw,hd,base+(r()-.3)*spread*1.6,.05+r()*.05,y+r()*.12,.18+r()*.2,.14+r()*.16,.1,pickR(r,LEAF))}}}}
// ---------- stone quoins ----------
function quoins(arr,F,hw,hd,top,o){const c=o.P.quoin;
 for(const cx of[-1,1])for(const cz of[-1,1]){if(o.turret&&cx>0&&cz>0)continue;
  for(let k=0;.4+k*.5+.5<=top+.01;k++){const y=.4+k*.5+.25,a=k%2,sx=a?.78:.42,sz=a?.42:.78;
   F.A(arr,2,cx*(hw-sx/2+.05),y,cz*(hd-sz/2+.05),sx,.46,sz,mul(c,.94+.12*((k*7+cx*3+cz)%5)/5))}}}
// ---------- timber frame (cove houses) ----------
function timberFrame(arr,F,hw,hd,f,slots,o){const c=o.frameC;
 for(let side=0;side<4;side++){const half=side<2?hw:hd,open=[];for(const w of slots)if(w.s===side)open.push([w.t-1.1,w.t+1.1,w.fl]);if(side===0)open.push([-1,1,0]);
  for(let fl=0;fl<f;fl++){const y0=.4+fl*FH;
   wallPut(arr,F,3,side,hw,hd,0,.06,y0+.1,2*half,.2,.12,c);                               // sill rail
   wallPut(arr,F,3,side,hw,hd,0,.06,y0+3.05,2*half,.2,.12,c);                             // head rail
   const ps=[];for(let u=-half;u<=half+.01;u+=1.25)ps.push(Math.max(-half+.1,Math.min(half-.1,u)));
   for(const u of ps){if(open.some(q=>(q[2]===fl||q[2]===undefined)&&u>q[0]&&u<q[1]))continue;wallPut(arr,F,3,side,hw,hd,u,.07,y0+1.6,.2,2.9,.12,c)}
   for(const k of[-1,1]){const u0=k*(half-.1),u1=k*(half-1.3);if(open.some(q=>q[2]===fl&&Math.min(u0,u1)<q[1]&&Math.max(u0,u1)>q[0]))continue;
    const du=u1-u0,len=Math.hypot(du,2.6);wallPut(arr,F,3,side,hw,hd,(u0+u1)/2,.08,y0+1.6,len,.16,.1,c,{rz:Math.atan2(2.6,du)*(side===1||side===2?-1:1)})}}}}
// ---------- roof dress: fascia, barge boards, chimney, dormer, weathervane, gable boards ----------
function roofDress(arr,F,hw,hd,T,o){const{RF,roofMat,dist,P,r,turret,anchors,L}=o,a=.72,sl=(hd+.4)/Math.cos(a),yE=T-.4*TA,ridge=T+hd*TA+.3;
 const fasc=dist==='whitewash'?o.trim:RF.fascia;
 for(const s of[1,-1])F.A(arr,4,0,yE-.04,s*(hd+.42),2*hw+1.1,.24,.06,fasc);
 for(const sx of[-1,1])for(const s of[1,-1]){const s0=sl/2;F.A(arr,4,sx*(hw+.53),yE+s0*Math.sin(a)+.02,s*(hd+.4-s0*Math.cos(a)),.07,.3,sl+.06,fasc,0,s*a)}
 // gable faces: tie beam on whitewash, king post and struts on timber, vertical battens on stone boards
 for(const sx of[-1,1]){const xf=sx*(hw+.03);
  if(dist==='stone'){for(let z=-hd+.3;z<hd-.2;z+=.36){const h=(hd-Math.abs(z))*TA-.08;if(h<.15)continue;F.A(arr,4,xf+sx*.02,T+h/2,z,.04,h,.06,PAL.stone.batten)}}
  else{F.A(arr,4,xf+sx*.03,T+.08,0,.12,.2,2*hd,o.frameC||0x5a4430);
   if(dist==='timber'){const H=hd*TA;F.A(arr,4,xf+sx*.03,T+H/2,0,.12,H-.1,.18,o.frameC);for(const k of[-1,1])F.A(arr,4,xf+sx*.03,T+H*.35,k*hd*.35,.1,.14,Math.hypot(hd*.7,H*.6),o.frameC,0,Math.atan2(H*.6,hd*.7)*k)}
   else{const yv=T+hd*TA*.52;F.A(arr,4,xf+sx*.04,yv,0,.05,.5,.5,o.frameC||0x5a4430);F.A(arr,4,xf+sx*.06,yv,0,.03,.36,.36,0x2a2a30);for(const k of[-1,0,1])F.A(arr,4,xf+sx*.08,yv+k*.11,0,.03,.04,.36,o.frameC||0x5a4430)}}}             // small vent
 // chimney on the back slope
 let side=r()<.5?-1:1;if(turret&&side>0)side=-1;
 const cxl=side*(hw-1.1),czl=-hd*.42,top=ridge+.8+r()*.4,base=T-.2,ch=dist==='stone'?PAL.stone.chim:dist==='timber'?PAL.timber.chim:P.chim;
 F.A(arr,2,cxl,(base+top)/2,czl,.72,top-base,.58,ch);
 F.A(arr,2,cxl,top-.22,czl,.84,.12,.7,mul(ch,.85));
 F.A(arr,4,cxl,top+.04,czl,.9,.08,.76,dist==='stone'?PAL.stone.cap:0x8a8378);
 const pots=1+(r()<.5?1:0);for(let k=0;k<pots;k++)F.A(arr,4,cxl+(pots>1?(k?.18:-.18):0),top+.26,czl,.17,.36,.17,POT);
 {const w=F.w(cxl,czl);anchors.chimney={x:w[0],y:L.y+top+.45,z:w[1]}}
 // dormer above the door on wide houses
 if(Math.abs(2*hw-8)<.1&&r()<.6){const zf=hd*.42,yb=T+(hd-zf)*TA+.1,dh=1.2,dd=dh/TA+.2,wc=dist==='stone'?PAL.stone.wall[0]:(o.plaster||0xe9e1d0);
  F.A(arr,4,0,yb+dh/2-.15,zf-dd/2,1.5,dh+.3,dd,wc);
  F.A(arr,4,0,yb+.62,zf+.01,.8,.66,.05,0xffb85c,0,0,0,1).xw=1;
  F.A(arr,4,0,yb+.25,zf+.05,1.0,.08,.14,dist==='timber'?o.frameC:P.lintel);
  F.A(arr,4,0,yb+.62,zf+.02,.05,.66,.05,dist==='timber'?o.frameC:P.lintel);
  for(const k of[-1,1])F.A(arr,4,k*.43,yb+dh+.12,zf-dd/2+.05,.98,RF.sy,dd+.35,RF.tile[1],0,0,-k*.6);
  F.A(arr,4,0,yb+dh+.4,zf-dd/2+.05,.12,.1,dd+.35,RF.ridge);
  const g=F.w(0,zf+.03);anchors.windows.push({x:g[0],y:L.y+yb+.29,z:g[1],nx:Math.sin(L.rot||0),nz:Math.cos(L.rot||0),w:.8,h:.66,shutters:false,dormer:true})}
 // weathervane on the ridge (houses and shops never get an armillary)
 if(!turret)vane(o.fin,F,-side*(hw-1.3),ridge+.05,0,r,'ridge');
 anchors.roof={kind:'gable',cx:L.x,cy:L.y+(T+ridge)/2,cz:L.z,hw:hw+.5,hd:hd+.4,ry:L.rot||0,eaveY:L.y+yE,ridgeY:L.y+ridge}}
function vane(arr,F,x,y,z,r,where){const yaw=r()*2*PI;
 F.A(arr,5,x,y+.45,z,.05,.9,.05,IRON);
 F.A(arr,5,x,y+.62,z,.42,.03,.03,IRON);F.A(arr,5,x,y+.62,z,.03,.03,.42,IRON);
 F.A(arr,5,x,y+.86,z,.72,.05,.04,IRON,yaw);
 const fx=Math.cos(yaw),fz=-Math.sin(yaw);
 F.A(arr,5,x-fx*.32,y+.86,z-fz*.32,.2,.2,.02,IRON,yaw,0,PI/4);
 F.A(arr,5,x+fx*.36,y+.86,z+fz*.36,.12,.12,.04,IRON,yaw,0,PI/4)}

// ---------- plaster: merge outer wall bricks into smooth rectangles (one quad per run) ----------
// pieces: bricks flagged pl=1 (flat walls) or pl=2 (round walls). Returns quads {x,y,z,w,h,ry,c,sh} in world coords.
function plasterRects(L,pieces){const out=[],faces={},rings={},ext=L.ex&&L.ex.box;
 for(const p of pieces){if(!p.pl)continue;
  const tx=p.sx<p.sz,w=tx?p.sz:p.sx,t=tx?p.sx:p.sz,o=p.oc||[L.x,L.z];let ry=(p.ry||0)+(tx?PI/2:0),nx=Math.sin(ry),nz=Math.cos(ry);
  if(nx*(p.x-o[0])+nz*(p.z-o[1])<0){nx=-nx;nz=-nz;ry+=PI}
  const fx=p.x+nx*(t/2+.012),fz=p.z+nz*(t/2+.012);
  if(p.pl===2){const rf=Math.hypot(fx-o[0],fz-o[1]),an=Math.atan2(fx-o[0],fz-o[1]),ha=(w/2+.02)/(Math.hypot(p.x-o[0],p.z-o[1])||rf)+.004,key=Math.round(o[0]*10)+','+Math.round(o[1]*10)+','+Math.round(p.y*8);
   (rings[key]||(rings[key]={cx:o[0],cz:o[1],r:rf,y:p.y,c:p.plc||p.c,iv:[]})).iv.push([an-ha,an+ha]);continue}
  const d=Math.round((nx*fx+nz*fz)*20),key=Math.round(nx*50)+','+Math.round(nz*50)+','+d;
  const u=fx*nz-fz*nx;  // along-wall coordinate (tangent (nz,-nx))
  (faces[key]||(faces[key]={nx,nz,ry,d:nx*fx+nz*fz,rows:{}}));const yk=Math.round(p.y*8);
  const f=faces[key];(f.rows[yk]||(f.rows[yk]={y:p.y,h:p.sy,iv:[],c:p.plc||p.c})).iv.push([u-w/2,u+w/2])}
 for(const key in faces){const f=faces[key],ys=Object.keys(f.rows).map(Number).sort((a,b)=>a-b);let open=[];
  for(const yk of ys){const row=f.rows[yk];row.iv.sort((a,b)=>a[0]-b[0]);const m=[];for(const iv of row.iv){const l=m[m.length-1];if(l&&iv[0]<=l[1]+.06)l[1]=Math.max(l[1],iv[1]);else m.push([iv[0],iv[1]])}
   const band=row.y-L.y<2?0:1,next=[];
   for(const iv of m){const prev=open.find(q=>Math.abs(q.u0-iv[0])<.03&&Math.abs(q.u1-iv[1])<.03&&q.band===band&&Math.abs(q.y1-(row.y-CH/2))<.05);
    if(prev){prev.y1=row.y+CH/2;next.push(prev)}else{const q={u0:iv[0],u1:iv[1],y0:row.y-CH/2,y1:row.y+CH/2,band,c:row.c};next.push(q)}}
   for(const q of open)if(!next.includes(q))emit(q);open=next}
  for(const q of open)emit(q);
  function emit(q){if(ext){const cr=Math.cos(L.rot||0),sr=Math.sin(L.rot||0),lz=Math.abs(f.nx*sr+f.nz*cr),half=(lz>.7?ext.hw:ext.hd)+.005,uc=L.x*f.nz-L.z*f.nx;if(q.u0<uc-half+.42)q.u0=uc-half;if(q.u1>uc+half-.42)q.u1=uc+half}
   const um=(q.u0+q.u1)/2,x=f.nx*f.d+f.nz*um,z=f.nz*f.d-f.nx*um,gt=1-.2*clamp(1-(q.y1-L.y-.4)/1.6,0,1),gb=1-.2*clamp(1-(q.y0-L.y-.4)/1.6,0,1);
   out.push({x,y:(q.y0+q.y1)/2,z,w:q.u1-q.u0+.035,h:q.y1-q.y0+.006,ry:f.ry,c:mul(q.c,gt),sh:gb/gt,flat:1})}}
 // round walls: one smooth arc per run of a course (angles normalised to 0..2PI, merged)
 for(const key in rings){const g=rings[key],iv=g.iv.map(a=>{let a0=((a[0]%(2*PI))+2*PI)%(2*PI);return[a0,a0+(a[1]-a[0])]}).sort((a,b)=>a[0]-b[0]),m=[];
  for(const a of iv){const l=m[m.length-1];if(l&&a[0]<=l[1]+.035)l[1]=Math.max(l[1],a[1]);else m.push([a[0],a[1]])}
  const gt=1-.2*clamp(1-(g.y+CH/2-L.y-.4)/1.6,0,1),gb=1-.2*clamp(1-(g.y-CH/2-L.y-.4)/1.6,0,1);
  for(const a of m)out.push({arc:1,cx:g.cx,cz:g.cz,r:g.r+.01,y:g.y,h:CH+.006,a0:a[0],a1:a[1],c:mul(g.c,gt),sh:gb/gt})}
 return out}

// ---------- windows by day and night ----------
// G's material colour is (.3 + .7*night) (base.html). Returns the instance colour [r,g,b] that shows dark glass by day
// and warm light at night (lit windows only), after that scaling.
function nightColor(night,lit,j){const k=.3+.7*night,t=clamp((night-.15)/.5,0,1),wl=lit?t:0;j=j||0;
 const r=GLASS_DAY[0]*(1+j)*(1-wl)+WARM[0]*wl,g=GLASS_DAY[1]*(1+j)*(1-wl)+WARM[1]*wl,b=GLASS_DAY[2]*(1+j)*(1-wl)+WARM[2]*wl;return[r/k,g/k,b/k]}


// ---------- special buildings: the smithy and the Steel Shed (smith2.js) ----------
// Same footprint, door side, stage values (userData.s) and handles (g.wheel, g.glow) as smith2's box groups, so the
// glue can swap sxSmithyGroup / sxShedGroup. One merged vertex-coloured mesh per stage.
function kit(THREE){const st={},m4=new THREE.Matrix4,q=new THREE.Quaternion,e=new THREE.Euler,v=new THREE.Vector3,sc=new THREE.Vector3,n3=new THREE.Matrix3,col=new THREE.Color,box=new THREE.BoxGeometry(1,1,1),tri=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0,.5,0,0,-.5,0,0,0,1,0],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,-1,0,0,-1,0,0,-1],3));g.setIndex([0,1,2,3,4,5]);return g})();
 function add(geo,s,x,y,z,sx,sy,sz,c,ry,rx,rz){const S=st[s]||(st[s]={P:[],N:[],C:[],I:[],n:0});e.set(rx||0,ry||0,rz||0,'YXZ');q.setFromEuler(e);m4.compose(v.set(x,y,z),q,sc.set(sx,sy,sz));n3.getNormalMatrix(m4);col.set(c);
  const pa=geo.attributes.position,na=geo.attributes.normal;for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m4);S.P.push(v.x,v.y,v.z);v.fromBufferAttribute(na,i).applyMatrix3(n3).normalize();S.N.push(v.x,v.y,v.z);S.C.push(col.r,col.g,col.b)}
  const ix=geo.index;for(let i=0;i<ix.count;i++)S.I.push(ix.getX(i)+S.n);S.n+=pa.count}
 return{box:(s,...a)=>add(box,s,...a),tri:(s,...a)=>add(tri,s,...a),
  group(){const g=new THREE.Group(),mat=new THREE.MeshLambertMaterial({vertexColors:true});for(const k of Object.keys(st)){const S=st[k],geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(S.P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(S.N,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(S.C,3));geo.setIndex(S.I);const m=new THREE.Mesh(geo,mat);m.userData.s=+k;g.add(m)}return g}}}
// ashlar wall from x0..x1 along x (or z when alongZ), height h, at offset o; returns nothing
function ashlar(K,s,r,alongZ,a0,a1,o,h,th,pal,gaps){for(let y=0,row=0;y<h-.01;y+=.42,row++){let t=a0+(row%2?-.3:0);const yh=Math.min(.42,h-y);
  while(t<a1-.01){const len=.55+r()*.5,b0=Math.max(t,a0),b1=Math.min(t+len,a1);t+=len;if(b1-b0<.05)continue;if(gaps&&gaps.some(g=>b1>g[0]&&b0<g[1]&&y<g[2]))continue;
   const c=mul(pickR(r,pal),(1-.16*clamp(1-y/1.4,0,1))*(.94+r()*.1)),m=(b0+b1)/2,w=b1-b0-.03;
   if(alongZ)K.box(s,o,y+yh/2,m,th,yh-.03,w,c);else K.box(s,m,y+yh/2,o,w,yh-.03,th,c)}}}
function slateRoof(K,s,r,hx,hz,y0,pitch,pal,ridgeC,thick){const sl=(hz+.35)/Math.cos(pitch),m=Math.ceil(sl/.4);
 for(const sd of[1,-1])for(let j=0;j<m;j++){const s0=(j+.5)*sl/m,y=y0+s0*Math.sin(pitch)+.06,z=sd*(hz+.35-s0*Math.cos(pitch));for(let x=-hx-.4+(j%2?.2:0);x<hx+.4;x+=.42)K.box(s,Math.min(x+.21,hx+.4-.01)-.0,y,z,.42,thick,sl/m*1.15,mul(pickR(r,pal),.93+r()*.12),0,sd*pitch)}
 K.box(s,0,y0+(hz+.35)*Math.tan(pitch)+.12,0,2*hx+.9,.16,.26,ridgeC)}
function smithyGroup(THREE,seed){const K=kit(THREE),r=rng(hash(seed||0,'smithy')),SP=PAL.stone.wall,pitch=.62,yW=3,hx=3.75,hz=3.45;
 ashlar(K,.2,r,false,-3.75,3.75,-3.2,yW,.32,SP);                       // back wall
 ashlar(K,.3,r,true,-3.35,3.35,-3.6,yW,.32,SP);                        // left wall
 ashlar(K,.4,r,true,-3.35,-.8,3.6,yW,.32,SP);                          // right wall (half: the open forge front)
 for(const[x,z]of[[-3.6,-3.2],[3.6,-3.2],[-3.6,3.25]])for(let y=0,k=0;y<yW;y+=.42,k++)K.box(.4,x,y+.21,z,k%2?.62:.4,.4,k%2?.4:.62,mul(PAL.stone.quoin,.95+.08*(k%3)/3));
 for(const x of[-1.2,1.2,3.5])K.box(.5,x,yW/2,3.25,.26,yW,.26,0x4a3828);         // timber posts across the open front
 K.box(.5,0,yW+.12,3.25,7.6,.26,.3,0x4a3828);K.box(.5,3.6,yW+.12,0,.3,.26,6.8,0x4a3828);  // front and side plates
 K.box(.55,0,yW+.12,-3.2,7.6,.24,.34,0x4a3828);
 for(const sx of[-1,1])K.tri(.55,sx*3.62,yW+.24,0,6.9,hz*Math.tan(pitch)-.05,1,sx<0?0x7a7064:0x7a7064,sx*PI/2);  // gable faces
 for(const sx of[-1,1])for(let z=-3.1;z<3.2;z+=.34){const h=(hz-Math.abs(z))*Math.tan(pitch)-.1;if(h>.15)K.box(.55,sx*3.66,yW+.24+h/2,z,.04,h,.05,0x46372a)}
 slateRoof(K,.6,r,hx,hz,yW+.24-.35*Math.tan(pitch),pitch,ROOF.slate.tile,ROOF.slate.ridge,.08);
 for(const sd of[1,-1])K.box(.6,0,yW+.24-.35*Math.tan(pitch)-.02,sd*(hz+.37),2*hx+.9,.22,.06,0x3a3530);
 const cx=-2.2,cz=-2.1,ct=yW+hz*Math.tan(pitch)+1.4;                   // the forge chimney: a broad stone stack
 for(let y=.0,k=0;y<ct;y+=.42,k++)K.box(.65,cx,y+.21,cz-.9,1.15,.4,.9,mul(pickR(r,SP),.9+.1*(k%2)));
 K.box(.65,cx,ct+.06,cz-.9,1.3,.12,1.05,0x8a8378);K.box(.65,cx,ct+.3,cz-.9,.3,.36,.3,POT);
 K.box(.66,cx,1.0,cz-.35,1.5,.9,.4,mul(SP[2],.8));K.box(.66,cx,1.6,cz-.3,1.7,.14,.5,0x5b5249); // forge hood and mantle
 K.box(.75,2.6,.55,1.6,1.1,.14,1.1,0x77706a);                         // grindstone frame base (wheel is separate)
 K.box(.85,-.6,.4,1.8,1.9,.6,.9,0x55606b);K.box(.85,-.6,.75,1.8,1.7,.06,.7,0x2a3a50);  // quench trough with water
 K.box(.95,3,.4,-2.2,1.4,.8,.9,0x5a3b26);                             // workbench
 const g=K.group();
 const sign=new THREE.Group(),SK=kit(THREE);SK.box(.95,0,0,0,.08,1.4,.08,IRON);SK.box(.95,.5,.65,0,1.1,.06,.06,IRON);SK.box(.95,1,.28,0,.72,.52,.06,0x9c7a52);SK.box(.95,1,.28,.035,.5,.3,.02,0x3a3c42);
 const sg=SK.group();sg.children.forEach(o=>sign.add(o));sign.position.set(3.7,2.2,3.4);sign.userData.s=.95;g.add(sign);
 const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.14,16),new THREE.MeshLambertMaterial({color:0x8d8f94}));wheel.rotation.z=1.57;wheel.position.set(2.6,1.25,1.6);wheel.userData.s=.75;g.add(wheel);g.wheel=wheel;return g}
function shedGroup(THREE,seed){const K=kit(THREE),r=rng(hash(seed||0,'shed')),BR=PAL.whitewash.brick,pitch=.55,yW=2.75;
 K.box(0,0,.1,0,5,.2,5,0x6d6458);
 ashlar(K,.3,r,false,-2.45,2.45,-2.3,yW,.3,BR);ashlar(K,.45,r,true,-2.15,2.15,-2.3,yW,.3,BR);ashlar(K,.6,r,true,-2.15,2.15,2.3,yW,.3,BR,[[-.7,.7,2.2]]);
 K.box(.7,0,2.6,2.3,4.7,.3,.32,0x4a3828);                             // front lintel beam over the open door
 for(const[x,z]of[[-2.3,-2.3],[2.3,-2.3],[-2.3,2.3],[2.3,2.3]])for(let y=0,k=0;y<yW;y+=.42,k++)K.box(.7,x,y+.21,z,.42,.4,.42,mul(PAL.stone.quoin,.92+.08*(k%2)));
 for(const sx of[-1,1])K.tri(.8,sx*2.47,yW,0,4.9,2.6*Math.tan(pitch),1,mul(BR[0],.95),sx*PI/2);
 slateRoof(K,.85,r,2.55,2.45,yW-.35*Math.tan(pitch),pitch,ROOF.terracotta.tile,ROOF.terracotta.ridge,.1);
 for(let y=0,k=0;y<yW+2.4;y+=.42,k++)K.box(.9,1.4,y+.21,-1.4,.75,.4,.75,mul(pickR(r,BR),.9+.1*(k%2)));K.box(.9,1.4,yW+2.5,-1.4,.9,.1,.9,0x8a8378);
 K.box(.95,-.4,.7,-.9,2,1.2,1.4,0x4a4540);                             // cementation chest
 const g=K.group();g.glow=new THREE.Mesh(new THREE.BoxGeometry(1.2,.5,.1),new THREE.MeshBasicMaterial({color:0xff6a1a}));g.glow.position.set(-.4,.9,-.15);g.add(g.glow);return g}

const EXTERIOR={district,shapeOf,keepTurret,restyle,plasterRects,nightColor,smithyGroup,shedGroup,PAL,ROOF,hash,rng,mul,mix,version:1};
if(typeof module!=='undefined'&&module.exports)module.exports=EXTERIOR;else root.EXTERIOR=EXTERIOR;
})(typeof window!=='undefined'?window:this);
