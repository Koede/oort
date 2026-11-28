// interiors.js - seeded prop layouts for enterable rooms (houses, shops, workplaces).
// No THREE, no DOM, no day numbers. Inline in the game closure (declares `const INTERIORS`; under node it is module.exports).
// INTERIORS.furnish(room,{private:bool}) -> {items,blocks,reach,kind}
//   room = {kind,x0,x1,z0,z1,y,door:{side:'N'|'S'|'E'|'W',c,w},seed}   (world metres, y = floor height)
//   items  = [{id,x,y,z,ry,h,ax,w,d,src:'cc0'|'pack'|'proc',cast}]  ready for pkQuietSet-style placement ([id,h,ax,x,y,z,ry])
//   blocks = [{x0,x1,z0,z1}] colliders (furniture bodies only, never rugs or tabletop things)
// The shareable build passes private:false and gets only CC0 ids (oort-assets/cc0) plus 'proc.*' ids the core draws as boxes.
// The private build passes private:true and gets pack ids (merchant '@Name', decor.*, prop.*); every pack id falls back to a CC0 or proc id.
const INTERIORS=(function(){
const PI=Math.PI;
function rng(s){s=(s>>>0)||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function hash(str,seed){let h=2166136261^seed;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
// ---- catalogue: key -> {cc0:[id,w,d,h], pk:[id,w,d,h] (optional), tall, low (rugs/tabletop: no collider)} sizes in metres (footprint w x d, height h)
const C={
 table:{cc0:['furn.table_medium',1.2,.8,.76],pk:['@Table2',.71,1.74,.76]},
 tablelong:{cc0:['furn.table_medium_long',1.8,.8,.76],pk:['@Table2',.71,1.74,.76]},
 tablesmall:{cc0:['furn.table_small',.7,.7,.7]},
 chair:{cc0:['furn.chair_A_wood',.45,.45,.9],pk:['@Chair2',.46,.52,1.0]},
 stool:{cc0:['furn.chair_stool_wood',.4,.4,.5],pk:['@Stool',.56,.6,.39]},
 cabinet:{cc0:['furn.cabinet_small',.9,.45,1.1]},
 bed:{cc0:['proc.bed',1.0,2.0,.6],pk:['prop.bed',1.0,2.0,.9]},
 chest:{cc0:['prop.crate_A_big',.7,.5,.5],pk:['prop.chest.basic',.8,.5,.6]},
 barrel:{cc0:['prop.barrel',.85,.85,.89],pk:['@Barrel2',.57,.57,.68]},
 sack:{cc0:['prop.sack',.5,.4,.5],pk:['@Sack1',.36,.33,.46]},
 crate:{cc0:['prop.crate_A_small',.55,.55,.55]},
 crates:{cc0:['prop.crate_B_big',.8,.8,.8]},
 shelfbooks:{cc0:['furn.book_set',.5,.3,.3],low:1},
 lampfl:{cc0:['furn.lamp_standing',.35,.35,1.5],pk:['decor.lamp.1',.3,.3,1.5]},
 lampt:{cc0:['furn.lamp_table',.25,.25,.4],low:1,top:1},
 rug:{cc0:['furn.rug_oval_A',1.8,1.2,.02],low:1,flat:1},
 bucket:{cc0:['prop.bucket_empty',.42,.42,.38],low:1},
 pot:{cc0:['rest.pot_A',.5,.4,.3],low:1,top:1},
 bowl:{cc0:['rest.bowl',.25,.25,.1],low:1,top:1},
 plate:{cc0:['rest.plate',.25,.25,.03],low:1,top:1},
 board:{cc0:['rest.cuttingboard',.4,.25,.04],pk:['decor.cutting_board.1',.4,.25,.04],low:1,top:1},
 jar:{cc0:['rest.jar_A_large',.3,.3,.4],pk:['decor.jug.1',.2,.2,.3],low:1,top:1},
 bottle:{cc0:['rest.jar_B_medium',.2,.2,.3],pk:['decor.bottle.1',.1,.1,.28],low:1,top:1},
 mug:{cc0:['rest.bowl',.12,.12,.12],pk:['decor.mug.1',.12,.12,.12],low:1,top:1},
 books:{cc0:['furn.book_set',.3,.2,.2],pk:['decor.book.2',.22,.16,.22],low:1,top:1},
 scroll:{cc0:['furn.book_set',.3,.2,.2],pk:['decor.roll.1',.16,.1,.16],low:1,top:1},
 crystal:{cc0:['furn.lamp_table',.25,.25,.3],pk:['decor.crystal_ball.1',.2,.2,.2],low:1,top:1},
 lute:{cc0:['furn.book_set',.3,.2,.2],pk:['decor.lute.1',.25,.1,.7],low:1,top:1},
 bread:{cc0:['rest.crate_buns',.5,.4,.3],pk:['decor.loaf.1',.3,.2,.1],low:1,top:1},
 fish:{cc0:['rest.plate',.25,.25,.05],pk:['decor.cooked_fish.1',.3,.15,.05],low:1,top:1},
 cheese:{cc0:['rest.crate_cheese',.5,.4,.3],low:1,top:1},
 crateveg:{cc0:['rest.crate_carrots',.5,.4,.3],low:1},
 cratepot:{cc0:['rest.crate_potatoes',.5,.4,.3],low:1},
 cratebuns:{cc0:['rest.crate_buns',.5,.4,.3],low:1},
 crateham:{cc0:['rest.crate_ham',.5,.4,.3],low:1},
 weaprack:{cc0:['prop.weaponrack',.9,.35,1.4],pk:['prop.armor_rack',.8,.5,1.8]},
 ladder:{cc0:['prop.ladder',.5,.1,2.4]},
 lumber:{cc0:['prop.resource_lumber',.9,.5,.5]},
 stone:{cc0:['prop.resource_stone',.9,.6,.5]},
 anvil:{cc0:['prop.crate_long_empty',.7,.35,.55]},
 cart:{cc0:['prop.wheelbarrow',.6,1.2,.7]},
 pallet:{cc0:['prop.pallet',1,1,.15],low:1,flat:1}
};
// ---- programs per kind. Each step: [key, where, count[min,max], opts]
//  where: 'wall' (against a wall, facing in), 'corner', 'centre' (own table set), 'wallhi' (against wall, prefers the far wall from the door)
//  'set' = table with chairs and a tabletop spread. tops: keys scattered on the last table.
const P={
 house:[['bed','corner',[1,1]],['chest','wall',[0,1]],['cabinet','wall',[1,2]],['set','centre',[1,1],{chairs:[2,4],tops:['plate','mug','bowl','books','jar'],rug:1}],['lampfl','corner',[0,1]],['barrel','wall',[0,1]],['sack','wall',[0,2]],['bucket','wall',[0,1]]],
 cottage:[['bed','corner',[1,2]],['cabinet','wall',[1,1]],['set','centre',[1,1],{chairs:[1,3],tops:['plate','mug','bowl'],rug:0}],['chest','wall',[1,1]],['bucket','wall',[0,1]],['sack','wall',[1,2]]],
 villa:[['bed','corner',[2,2]],['chest','wall',[1,2]],['cabinet','wall',[2,3]],['set','centre',[1,2],{chairs:[4,6],tops:['plate','mug','jar','bottle','books','crystal'],rug:1}],['lampfl','corner',[1,2]],['shelfbooks','wall',[1,2]]],
 bakery:[['cratebuns','wall',[2,3]],['cabinet','wall',[1,1]],['set','centre',[1,1],{chairs:[0,1],tops:['bread','board','bread','bowl'],rug:0,long:1}],['sack','wall',[3,5]],['barrel','wall',[1,2]],['bucket','wall',[1,1]]],
 smithy:[['anvil','centre',[1,1]],['weaprack','wall',[1,2]],['barrel','wall',[1,2]],['crates','wall',[1,1]],['lumber','wall',[1,1]],['bucket','wall',[1,2]],['set','centre',[1,1],{chairs:[0,0],tops:['mug','bottle'],rug:0}]],
 fishmonger:[['barrel','wall',[2,3]],['crate','wall',[2,3]],['set','centre',[1,1],{chairs:[0,0],tops:['fish','fish','board','plate','bucket'],rug:0,long:1}],['bucket','wall',[1,2]],['cabinet','wall',[0,1]]],
 grocer:[['crateveg','wall',[2,3]],['cratepot','wall',[1,2]],['cratebuns','wall',[1,1]],['cheese','wall',[1,1]],['set','centre',[1,1],{chairs:[0,1],tops:['jar','jar','bowl','board'],rug:0,long:1}],['sack','wall',[2,4]],['barrel','wall',[1,2]]],
 tavern:[['barrel','wall',[3,5]],['set','centre',[2,4],{chairs:[2,4],tops:['mug','mug','plate','bottle','bowl'],rug:0}],['crateham','wall',[1,1]],['lampfl','corner',[1,2]],['cabinet','wall',[1,2]],['lute','wall',[0,1]]],
 seer:[['set','centre',[1,1],{chairs:[2,2],tops:['crystal','scroll','books','lampt'],rug:1}],['shelfbooks','wall',[2,3]],['cabinet','wall',[1,2]],['lampfl','corner',[1,2]],['chest','wall',[0,1]]],
 mason:[['stone','wall',[1,2]],['lumber','wall',[1,1]],['crates','wall',[1,1]],['set','centre',[1,1],{chairs:[1,2],tops:['scroll','books','mug'],rug:0}],['bucket','wall',[1,2]],['cart','wall',[0,1]]],
 office:[['set','centre',[1,2],{chairs:[2,3],tops:['scroll','books','mug','crystal'],rug:1}],['shelfbooks','wall',[2,4]],['cabinet','wall',[1,2]],['chest','wall',[1,1]],['lampfl','corner',[1,1]]],
 granary:[['sack','wall',[5,9]],['crates','wall',[2,3]],['barrel','wall',[2,3]],['cart','wall',[0,1]],['ladder','wall',[0,1]]],
 stable:[['crates','wall',[2,3]],['sack','wall',[2,3]],['barrel','wall',[1,2]],['bucket','wall',[2,3]],['ladder','wall',[0,1]]],
 temple:[['lampfl','corner',[2,4]],['stool','wall',[3,6]],['chest','wall',[1,1]],['bucket','wall',[0,1]]]
};
const ALIAS={quiet:'house',home:'house',hall:'office',petition:'office',baker:'bakery',forge:'smithy',fish:'fishmonger',market:'grocer',inn:'tavern',tavernroom:'tavern',sawyer:'mason',quarry:'mason',workshop:'mason',chapel:'temple',barracks:'house'};
const kindOf=k=>P[k]?k:(ALIAS[k]&&P[ALIAS[k]]?ALIAS[k]:'house');
function ent(key,priv){const e=C[key];if(!e)throw new Error('interiors: unknown key '+key);const p=priv&&e.pk?e.pk:e.cc0;return{key,id:p[0],w:p[1],d:p[2],h:p[3],src:priv&&e.pk?(p[0][0]==='@'||/^(decor|prop)\./.test(p[0])?'pack':'cc0'):(p[0].startsWith('proc.')?'proc':'cc0'),low:!!e.low,flat:!!e.flat,top:!!e.top,fb:{id:e.cc0[0],w:e.cc0[1],d:e.cc0[2],h:e.cc0[3]}}}
const hit=(a,b,pad)=>a.x0-pad<b.x1&&a.x1+pad>b.x0&&a.z0-pad<b.z1&&a.z1+pad>b.z0;
// ---------- core layout ----------
function furnish(room,opt){
 opt=opt||{};const priv=!!opt.private,kind=kindOf(room.kind||'house'),R=rng(hash(kind,room.seed|0));
 const X0=room.x0,X1=room.x1,Z0=room.z0,Z1=room.z1,Y=room.y||0,W=X1-X0,D=Z1-Z0,wallT=opt.wallT==null?.4:opt.wallT; // wallT: wall thickness already inside the box
 const ix0=X0+wallT,ix1=X1-wallT,iz0=Z0+wallT,iz1=Z1-wallT;
 const dr=room.door||{side:'S',c:(X0+X1)/2,w:1.4};
 // door apron: 1.3 m deep, door width + 0.8
 const aw=(dr.w||1.4)/2+.4,ad=1.4;
 const apron=dr.side==='S'?{x0:dr.c-aw,x1:dr.c+aw,z0:iz1-ad,z1:iz1}:dr.side==='N'?{x0:dr.c-aw,x1:dr.c+aw,z0:iz0,z1:iz0+ad}:dr.side==='E'?{x0:ix1-ad,x1:ix1,z0:dr.c-aw,z1:dr.c+aw}:{x0:ix0,x1:ix0+ad,z0:dr.c-aw,z1:dr.c+aw};
 const items=[],blocks=[],bodies=[apron];const tables=[];
 const out={kind,items,blocks,room:{x0:ix0,x1:ix1,z0:iz0,z1:iz1},apron,reach:1,dropped:0};
 if(ix1-ix0<1.8||iz1-iz0<1.8){out.tooSmall=1;return out}
 const area=(ix1-ix0)*(iz1-iz0),budget=Math.max(3,Math.round(area*.55)); // props budget scales with floor area
 function emit(e,x,z,ry,y,extra){const q=Math.abs(Math.sin(ry))>.5?1:0,cw=q?e.d:e.w,cd=q?e.w:e.d;const it={id:e.id,key:e.key,x,y:y==null?Y:y,z,ry,h:e.h,ax:'y',w:e.w,d:e.d,src:e.src,fb:e.fb};if(extra)Object.assign(it,extra);items.push(it);
  if(!e.low){const b={x0:x-cw/2,x1:x+cw/2,z0:z-cd/2,z1:z+cd/2};bodies.push(b);blocks.push(b)}return it}
 const free=(b)=>b.x0>=ix0-.001&&b.x1<=ix1+.001&&b.z0>=iz0-.001&&b.z1<=iz1+.001&&!bodies.some(o=>hit(b,o,.08));
 // wall placement: walls ordered far-from-door first for 'wallhi' preference; random start along the wall
 const walls=[['N',iz0],['S',iz1],['W',ix0],['E',ix1]];
 const ryOf={N:0,S:PI,W:PI/2,E:-PI/2};
 function tryWall(e,side){ // returns placed item or null
  const ry=ryOf[side],q=side==='W'||side==='E',cw=q?e.d:e.w,cd=q?e.w:e.d;
  for(let n=0;n<14;n++){
   let x,z;
   if(side==='N'){x=ix0+cw/2+R()*Math.max(0,(ix1-ix0)-cw);z=iz0+cd/2}
   else if(side==='S'){x=ix0+cw/2+R()*Math.max(0,(ix1-ix0)-cw);z=iz1-cd/2}
   else if(side==='W'){z=iz0+cw/2+R()*Math.max(0,(iz1-iz0)-cw);x=ix0+cd/2}
   else{z=iz0+cw/2+R()*Math.max(0,(iz1-iz0)-cw);x=ix1-cd/2}
   const b={x0:x-cw/2,x1:x+cw/2,z0:z-cd/2,z1:z+cd/2};
   if(free(b))return emit(e,x,z,ry)}
  return null}
 function tryCorner(e){const cs=[[0,0],[1,0],[0,1],[1,1]];for(let i=cs.length-1;i>0;i--){const j=R()*(i+1)|0;[cs[i],cs[j]]=[cs[j],cs[i]]}
  for(const[cx,cz]of cs){const ry=cz?(cx?PI:PI):0;const sideRy=cz===0?0:PI; // face along the long axis away from the corner wall
   for(const turn of[0,1]){const q=turn,cw=q?e.d:e.w,cd=q?e.w:e.d,x=cx?ix1-cw/2:ix0+cw/2,z=cz?iz1-cd/2:iz0+cd/2,b={x0:x-cw/2,x1:x+cw/2,z0:z-cd/2,z1:z+cd/2};
    if(free(b)){const r=q?(cx?-PI/2:PI/2):sideRy;return emit(e,x,z,r)}}}
  return null}
 // far-from-door wall order
 const wallOrder=()=>{const o=walls.slice();const far={N:1,S:-1,E:0,W:0};const sc=o.map((s,i)=>[(s[0]===dr.side?-5:0)+R(),i]);sc.sort((a,b)=>(b[0]-a[0])||(a[1]-b[1]));return sc.map(p=>o[p[1]])};
 // table sets in the open middle
 function placeSet(step,e0){const o=step[3]||{};const tk=o.long&&W>3.5?'tablelong':'table',t=ent(tk,priv);let placed=null;
  for(let n=0;n<30&&!placed;n++){const horiz=(ix1-ix0)>=(iz1-iz0)?R()<.7:R()<.3,longZ=t.d>t.w,rot=horiz?(longZ?PI/2:0):(longZ?0:PI/2),qq=rot>0&&Math.abs(Math.sin(rot))>.5?1:0,cw=qq?t.d:t.w,cd=qq?t.w:t.d;
   const mx=1.0,mz=1.0;if((ix1-ix0)<cw+2*mx*(o.chairs&&o.chairs[1]?1:.3)||(iz1-iz0)<cd+2*mz*(o.chairs&&o.chairs[1]?1:.3)){if(n>10)break}
   const x=ix0+cw/2+.9+R()*Math.max(0,(ix1-ix0)-cw-1.8),z=iz0+cd/2+.9+R()*Math.max(0,(iz1-iz0)-cd-1.8);
   const pad={x0:x-cw/2-.5,x1:x+cw/2+.5,z0:z-cd/2-.5,z1:z+cd/2+.5}; // chair ring
   if(free({x0:x-cw/2,x1:x+cw/2,z0:z-cd/2,z1:z+cd/2})&&!hit(pad,apron,0)){
    // rug first (flat, no collider) if it fits
    if(o.rug&&(ix1-ix0)>2.8&&(iz1-iz0)>2.4){const r=ent('rug',priv);emit(r,x,z,horiz?0:PI/2,Y+.01)}
    const ti=emit(t,x,z,rot);placed=ti;tables.push({x,z,cw,cd,top:Y+t.h,horiz});
    const nc=o.chairs?o.chairs[0]+(R()*(o.chairs[1]-o.chairs[0]+1)|0):0,seats=horiz?[[0,-1],[0,1],[-1,0],[1,0]]:[[-1,0],[1,0],[0,-1],[0,1]];
    for(let i=0;i<nc&&i<seats.length;i++){const[sx,sz]=seats[i];const ck=R()<.25?'stool':'chair',c=ent(ck,priv);
     const cx=x+sx*(cw/2+.3),cz=z+sz*(cd/2+.3);const cb={x0:cx-.22,x1:cx+.22,z0:cz-.22,z1:cz+.22};
     if(!free(cb))continue;emit(c,cx,cz,Math.atan2(-sx,-sz))}
    // tabletop things
    const tops=o.tops||[],nt=Math.min(tops.length,2+(R()*3|0));for(let i=0;i<nt;i++){const k=tops[R()*tops.length|0],e=ent(k,priv);
     const ox=(R()-.5)*(cw-.4),oz=(R()-.5)*(cd-.3);items.push({id:e.id,key:e.key,x:x+ox,y:Y+t.h,z:z+oz,ry:R()*PI*2,h:e.h,ax:'y',w:e.w,d:e.d,src:e.src,fb:e.fb,top:1})}
    break}}
  return placed}
 let used=0;
 for(const step of P[kind]){const[key,where,cnt]=step;const n=cnt[0]+(R()*(cnt[1]-cnt[0]+1)|0);
  for(let i=0;i<n;i++){if(used>=budget&&cnt[0]===0)break;
   if(where==='centre'){if(key==='set'){if(placeSet(step))used+=3}else{const e=ent(key,priv),cx=(ix0+ix1)/2+(R()-.5)*(ix1-ix0)*.3,cz=(iz0+iz1)/2+(R()-.5)*(iz1-iz0)*.3,q=R()<.5,b={x0:cx-(q?e.d:e.w)/2,x1:cx+(q?e.d:e.w)/2,z0:cz-(q?e.w:e.d)/2,z1:cz+(q?e.w:e.d)/2};if(free(b)){emit(e,cx,cz,q?PI/2:0);used++}}}
   else if(where==='corner'){if(tryCorner(ent(key,priv)))used++}
   else{const e=ent(key,priv);let ok=0;for(const[s]of wallOrder()){if(tryWall(e,s)){ok=1;break}}if(ok)used++}}}
 // ---------- walkability: 0.25 m grid flood from the apron; drop last-placed collider items until >= 92 percent of free cells are reachable
 function flood(){const g=.25,nx=Math.ceil((ix1-ix0)/g),nz=Math.ceil((iz1-iz0)/g),blk=new Uint8Array(nx*nz);
  for(const b of blocks){const pad=.3; // body radius
   for(let i=Math.max(0,((b.x0-pad-ix0)/g)|0);i<=Math.min(nx-1,((b.x1+pad-ix0)/g)|0);i++)for(let j=Math.max(0,((b.z0-pad-iz0)/g)|0);j<=Math.min(nz-1,((b.z1+pad-iz0)/g)|0);j++){const cx=ix0+(i+.5)*g,cz=iz0+(j+.5)*g;if(cx>b.x0-pad&&cx<b.x1+pad&&cz>b.z0-pad&&cz<b.z1+pad)blk[j*nx+i]=1}}
  let si=((apron.x0+apron.x1)/2-ix0)/g|0,sj=((apron.z0+apron.z1)/2-iz0)/g|0;si=Math.min(nx-1,Math.max(0,si));sj=Math.min(nz-1,Math.max(0,sj));
  let freeN=0;for(let k=0;k<blk.length;k++)if(!blk[k])freeN++;
  if(blk[sj*nx+si])return 0;const seen=new Uint8Array(nx*nz),st=[sj*nx+si];seen[st[0]]=1;let n=0;
  while(st.length){const c=st.pop();n++;const i=c%nx,j=c/nx|0;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=nz)continue;const k=b*nx+a;if(!seen[k]&&!blk[k]){seen[k]=1;st.push(k)}}}
  return freeN?n/freeN:1}
 let r=flood();
 while(r<.92&&blocks.length){ // remove the most recently placed collider item (and its tabletop things if it was a table)
  const b=blocks.pop();let idx=-1;for(let i=items.length-1;i>=0;i--){const it=items[i];if(!it.top&&it.key&&C[it.key]&&!C[it.key].low&&it.x>=b.x0-.01&&it.x<=b.x1+.01&&it.z>=b.z0-.01&&it.z<=b.z1+.01){idx=i;break}}
  if(idx<0)break;const was=items.splice(idx,1)[0];out.dropped++;
  if(/^table/.test(was.key)){tables.pop();for(let i=items.length-1;i>=0;i--)if(items[i].top&&Math.abs(items[i].x-was.x)<1&&Math.abs(items[i].z-was.z)<1)items.splice(i,1)}
  r=flood()}
 out.reach=r;out.tables=tables;
 // private build: any pack id the loader cannot find should swap to it.fb (shareable id); loader decides. nothing else to do here.
 return out}
// the placement list in pkQuietSet form: [id,h,axis,x,y,z,ry]
const asList=(res)=>res.items.map(i=>[i.id,i.h,i.ax,i.x,i.y,i.z,i.ry]);
// stable seed for a building (never a day number): hash of its lot id or position
const seedOf=(id,x,z)=>hash(String(id==null?'':id)+'|'+Math.round(x||0)+'|'+Math.round(z||0),0);
// the kind for a lot: from the building type the layout code names, else house
function kindFor(lot){const t=(lot&&(lot.type||lot.kind||lot.job)||'').toString().toLowerCase();for(const k of Object.keys(P))if(t.includes(k))return k;for(const k of Object.keys(ALIAS))if(t.includes(k))return ALIAS[k];return 'house'}
return{furnish,asList,seedOf,kindFor,kinds:Object.keys(P),catalogue:C,programs:P}})();
if(typeof module!=='undefined')module.exports=INTERIORS;
