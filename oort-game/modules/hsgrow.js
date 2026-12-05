// hsgrow.js - Hanging Streets growth, ported from the top-down sim (Forest, 5 Dec 2026: "overhaul the mechanics to replicate what we made in the top down sim").
// Pure module (no THREE, no game globals; `const HSG` in the game closure, module.exports under node). It holds four rules and nothing else:
//  1. storeys: a finished house adds ONE storey at a time toward a target of 1 + half the finished houses within 20 m (sim: hangingDawn), up to 5;
//     storey k (3 and up) needs 2 finished neighbours within 20 m that already reach k-1 (the sim's "2+ neighbours reach k-1" rule). No ambition roll, no day number.
//  2. links: houses within 20 m (not 6) are joined at every level both reach; a short span is a plank, a long one a gallery (tuning of uwlinks, in the glue).
//  3. strolls: in a free evening slot a resident visits a linked neighbour's deck or walks a chain of up to four linked decks and back (sim: exMaybe).
//  4. platforms: Forest, 5 Dec: "over time, second floor walkways that get dense enough merge into one platform". A group of decks on one level that
//     are joined by finished links, at least CFG.minDecks of them, every link old enough, gets its lane gaps filled (a morphological closing on a
//     0.6 m grid, minus building footprints) so the group reads as one planked platform with one rail round its edge.
// Every number is a tuning guess in HSG.CFG. Seeded hashes only.
const HSG=(function(){
'use strict';
const CFG={
 neighbourR:20,        // sim: houses within 20 m count as neighbours
 maxStoreys:5,         // decks 1..5 (five storeys carry levels 1 to 5: door decks up to storeys-1 and a loft deck at the eaves)
 support:2,            // storey >= 3 needs this many neighbours within neighbourR that reach storey-1
 minPop:18, popNeed:{2:18,3:22,4:30,5:42},   // the first quiet hour stays quiet; the sim has no population gate, so these are low
 standDays:2, cooldownDays:[1.5,4],           // sim: a seeded 1 in 5 dawns; here a house waits a little after each storey (builders need real time)
 perDawn:2, maxGrowing:2, maxRising:4,
 linkGap:12,           // metres between deck edges a link may span (the game's 6; the sim joins anything within 20 m centre to centre)
 plankMax:4,           // sim: a gap of 4 m or less is a solid plank, longer is a gallery (kept for the report: classify() in uwlinks decides the kind)
 denseR:20, denseN:2,  // sim: level k needs 2 neighbours reaching k-1 within 20 m (balcony.js denseNear and uwlinks dense())
 levelPop:[0,18,22,30,42,55],
 // strolls (sim: exMaybe): free slot, 40 % chance, visit 50 % or stroll up to four decks
 strollChance:.4, visitShare:.5, maxHops:4, stayMin:25, stayMax:70, hourFrom:17.5, hourTo:22,
 // platforms
 mergeLevel:1,         // the second floor walkway: level 1 is the first deck above the ground floor, at +3.4 m
 minDecks:4, mergeR:12, mergeDays:10,   // decks joined by links, every link at least this old (game days); links longer than mergeR do not count
 cell:.6, close:3,     // grid cell (m); closing radius in cells (fills gaps up to 2*close*cell = 3.6 m)
 maxCells:6000
};
function hash(s){s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;return h>>>0}
const h01=s=>hash(s)/4294967296;
// ---------- 1. storeys ----------
// near: [{d,storeys}] of finished houses within neighbourR (the glue builds it). Sim: tg = min(5, 1 + floor(nb / 2)).
const targetOf=nb=>Math.min(CFG.maxStoreys,1+Math.floor(nb/2));
function supported(target,near){if(target<3)return true;let n=0;for(const q of near)if(q.d<=CFG.neighbourR&&q.storeys>=target-1)n++;return n>=CFG.support}
// returns the storey count this house should go up to now (current+1) or 0. Same call shape as TALL.desire so the glue can swap it in.
function desire(L,ctx,base){ctx=ctx||{};if(!base||!L||!L.done||L.kind!=='hall'||L.tallUp||L.door||L.noTall||!L.ex||L.bseed==null)return 0;
 const cur=base.storeysOf(L),tg=cur+1;if(tg>CFG.maxStoreys||cur<1)return 0;
 const pop=ctx.pop||0;if(pop<CFG.minPop||pop<(CFG.popNeed[tg]||0))return 0;
 if(ctx.T!=null){if(L.tallSeen==null||ctx.T-L.tallSeen<CFG.standDays)return 0;if(L.tallWait!=null&&ctx.T<L.tallWait)return 0}
 const near=(ctx.near?ctx.near(L):[]).filter(q=>q.d<=CFG.neighbourR);if(tg>targetOf(near.length))return 0;
 if(!supported(tg,near)){const rise=ctx.backRise?ctx.backRise(L):0;if(!(rise>=1.2*(tg-1)))return 0}   // the hill can carry the back wall, as in tall.js
 return tg}
const waitAfter=(L,seed,target)=>CFG.cooldownDays[0]+h01(seed+'|hsg|wait|'+L.x.toFixed(0)+','+L.z.toFixed(0)+'|'+target)*(CFG.cooldownDays[1]-CFG.cooldownDays[0]);
// ---------- 3. strolls ----------
// adj: Map balconyId -> [{id,level}] over finished links. Returns {kind:'visit'|'stroll', ids:[...]} or null. rnd(k) -> [0,1) seeded by the caller.
function strollPlan(startId,adj,rnd){const nb=adj.get(startId)||[];if(!nb.length||rnd(31)>CFG.strollChance)return null;
 const e=nb[Math.floor(rnd(32)*nb.length)],kind=rnd(33)<CFG.visitShare?'visit':'stroll',ids=[e.id];
 if(kind==='stroll'){let cur=e.id,last=startId;for(let i=0;i<CFG.maxHops;i++){const m=(adj.get(cur)||[]).filter(q=>q.level>=e.level&&q.id!==last&&ids.indexOf(q.id)<0);if(!m.length)break;const q=m[Math.floor(rnd(40+i)*m.length)];last=cur;cur=q.id;ids.push(cur)}}
 return{kind,ids,level:e.level}}
// ---------- 4. platforms ----------
// balcs: [{id,level,x,z,y,state}] done only; links: [{id,a,b,level,state,bornT,len,ea,eb,hw}] done only. Returns groups [{id,level,ids,links,y}].
function groups(balcs,links,T,level){const lv=level==null?CFG.mergeLevel:level,par=new Map();
 const f=a=>{while(par.get(a)!==a){par.set(a,par.get(par.get(a)));a=par.get(a)}return a};
 for(const b of balcs)if(b.level===lv)par.set(b.id,b.id);
 const use=[];for(const k of links){if(k.level!==lv||k.state!=='done'||!par.has(k.a)||!par.has(k.b))continue;if(k.len>CFG.mergeR)continue;
  if(k.bornT!=null&&T-k.bornT<CFG.mergeDays)continue;const ra=f(k.a),rb=f(k.b);if(ra!==rb)par.set(ra,rb);use.push(k)}
 // the sim's pruning: a deck needs at least 2 qualifying spans; leaves are pruned repeatedly, so dense blocks merge and long chains stay separate galleries
 let deg=new Map(),alive=new Set(use);for(let ch=1;ch;){ch=0;deg=new Map();for(const k of alive){deg.set(k.a,(deg.get(k.a)||0)+1);deg.set(k.b,(deg.get(k.b)||0)+1)}for(const k of Array.from(alive))if(deg.get(k.a)<2||deg.get(k.b)<2){alive.delete(k);ch=1}}
 par.forEach((v,id)=>par.set(id,id));for(const k of alive){const ra=f(k.a),rb=f(k.b);if(ra!==rb)par.set(ra,rb)}
 const inb=new Set();for(const k of alive){inb.add(k.a);inb.add(k.b)}
 const by=new Map();for(const b of balcs)if(b.level===lv&&inb.has(b.id)){const r=f(b.id);if(!by.has(r))by.set(r,{ids:[],bs:[],links:[]});const g=by.get(r);g.ids.push(b.id);g.bs.push(b)}
 for(const k of alive){const g=by.get(f(k.a));if(g)g.links.push(k)}
 const out=[];for(const g of by.values()){if(g.ids.length<CFG.minDecks)continue;g.ids.sort();const y=g.bs.reduce((s,b)=>s+b.y,0)/g.bs.length;
  out.push({id:'pf'+lv+':'+g.ids[0],level:lv,ids:g.ids,links:g.links.map(k=>k.id),y,bs:g.bs,ks:g.links})}
 out.sort((a,b)=>a.id<b.id?-1:1);return out}
// the platform footprint as a grid: ctx.onDeck(b,x,z) -> bool for a balcony record, ctx.blocked(x,z) -> bool for a building (footprint plus a little)
function raster(g,ctx){const C=CFG.cell;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 const pad=(CFG.close+2)*C;for(const b of g.bs){x0=Math.min(x0,b.x-4);x1=Math.max(x1,b.x+4);z0=Math.min(z0,b.z-4);z1=Math.max(z1,b.z+4)}
 for(const k of g.ks)for(const p of[k.ea,k.eb]){x0=Math.min(x0,p[0]-2);x1=Math.max(x1,p[0]+2);z0=Math.min(z0,p[2]-2);z1=Math.max(z1,p[2]+2)}
 x0-=pad;z0-=pad;const W=Math.ceil((x1+pad-x0)/C),H=Math.ceil((z1+pad-z0)/C);if(W*H>CFG.maxCells||W<2||H<2)return null;
 const deck=new Uint8Array(W*H),blk=new Uint8Array(W*H);
 const segD=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;let t=((px-ax)*dx+(pz-az)*dz)/l2;t=t<0?0:t>1?1:t;return Math.hypot(px-(ax+dx*t),pz-(az+dz*t))};
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+(i+.5)*C,z=z0+(j+.5)*C;let d=0;
  for(const b of g.bs)if(ctx.onDeck(b,x,z)){d=1;break}
  if(!d)for(const k of g.ks)if(segD(x,z,k.ea[0],k.ea[2],k.eb[0],k.eb[2])<=(k.hw||.5)+.05){d=1;break}
  deck[j*W+i]=d;blk[j*W+i]=ctx.blocked(x,z)?1:0}
 // closing: dilate then erode with a square element, never into a building
 const R=CFG.close,dil=new Uint8Array(W*H),ero=new Uint8Array(W*H);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let v=0;for(let b=-R;b<=R&&!v;b++)for(let a=-R;a<=R;a++){const ii=i+a,jj=j+b;if(ii>=0&&jj>=0&&ii<W&&jj<H&&deck[jj*W+ii]){v=1;break}}dil[j*W+i]=v&&!blk[j*W+i]?1:0}
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let v=dil[j*W+i];if(v)for(let b=-R;b<=R&&v;b++)for(let a=-R;a<=R;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=W||jj>=H||(!dil[jj*W+ii]&&!blk[jj*W+ii])){v=0;break}}ero[j*W+i]=v||deck[j*W+i]?1:0}
 return{x0,z0,W,H,C,solid:ero,deck,blk}}
// fill cells (solid but not already a member deck) as planks; the whole solid set drives the rail
function pieces(g,R,o){o=o||{};const out=[],{x0,z0,W,H,C,solid,deck,blk}=R,y=g.y,G=o.groundY||(()=>0),tint=o.tint||(c=>c);
 const COLP=tint(0x9a7a55),COLF=tint(0x9c7852),COLD=tint(0x5a4030),COLR=tint(0x8a6a47);
 const box=(st,c,x,yy,z,sx,sy,sz,ry)=>out.push({st,c,x,y:yy,z,sx,sy,sz,ry:ry||0,rx:0,rz:0});
 const S=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&solid[j*W+i]===1,B=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&blk[j*W+i]===1,F=(i,j)=>S(i,j)&&!deck[j*W+i];
 // planks: runs of fill cells along x, per row
 for(let j=0;j<H;j++){let i=0;while(i<W){if(!F(i,j)){i++;continue}let k=i;while(k<W&&F(k,j))k++;const n=k-i,len=n*C;
  for(let s=0;s<n;s+=Math.max(1,Math.round(2.4/C))){const m=Math.min(Math.round(2.4/C),n-s);box(1,((i+s+j)&1)?COLP:COLF,x0+(i+s+m/2)*C,y-.025,z0+(j+.5)*C,m*C-.02,.05,C-.03,0)}
  i=k}}
 // joists every 1.2 m across the fill, a beam under every second row run, posts down to the ground at the edge every ~2.4 m
 for(let j=0;j<H;j+=2){let i=0;while(i<W){if(!F(i,j)){i++;continue}let k=i;while(k<W&&F(k,j))k++;box(0,COLD,x0+((i+k)/2)*C,y-.2,z0+(j+.5)*C,(k-i)*C,.14,.12,0);i=k}}
 const pil=new Set();
 // rails: every solid cell side whose neighbour is neither solid nor a building wall
 const side=(i,j,dx,dz)=>{const nx=i+dx,nz=j+dz;if(S(nx,nz)||B(nx,nz))return;
  const cx=x0+(i+.5)*C+dx*C/2,cz=z0+(j+.5)*C+dz*C/2;
  box(2,COLR,cx,y+.95,cz,dz?C:.06,.06,dx?C:.06,0);box(2,COLR,cx,y+.5,cz,dz?C:.04,.04,dx?C:.04,0)
  if(((i*3+j*5+(dx+2)*7)&3)===0){box(2,COLD,cx,y+.5,cz,.09,1.0,.09,0);const kx=Math.round(cx/1.2),kz=Math.round(cz/1.2),key=kx+','+kz;
   if(!pil.has(key)){pil.add(key);const gy=G(cx,cz);if(y-gy>.5&&y-gy<9)box(0,COLD,cx,(y+gy)/2-.1,cz,.2,y-gy-.2,.2,0)}}};
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(S(i,j)){side(i,j,1,0);side(i,j,-1,0);side(i,j,0,1);side(i,j,0,-1)}
 return out}
// walk polylines for UPW.deck: rows and columns of the solid grid every 1.2 m, runs of 2+ cells
function paths(g,R){const out=[],{x0,z0,W,H,C,solid}=R,y=g.y,st=Math.max(1,Math.round(1.2/C));
 const S=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&solid[j*W+i]===1;
 for(let j=0;j<H;j+=st){let i=0;while(i<W){if(!S(i,j)){i++;continue}let k=i;while(k<W&&S(k,j))k++;if(k-i>=2)out.push([[x0+(i+.5)*C,z0+(j+.5)*C,y],[x0+(k-.5)*C,z0+(j+.5)*C,y]]);i=k}}
 for(let i=0;i<W;i+=st){let j=0;while(j<H){if(!S(i,j)){j++;continue}let k=j;while(k<H&&S(i,k))k++;if(k-j>=2)out.push([[x0+(i+.5)*C,z0+(j+.5)*C,y],[x0+(i+.5)*C,z0+(k-.5)*C,y]]);j=k}}
 return out}
const API={CFG,hash,h01,targetOf,supported,desire,waitAfter,strollPlan,groups,raster,pieces,paths};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else if(typeof window!=='undefined')window.HSG_API=API;
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=HSG;
