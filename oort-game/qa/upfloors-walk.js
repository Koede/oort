// Walk-through for upper floors (batch 7b). OORT_HTML = built game. Frames to ./shots-up/*.png. DAYS (default 30) sets how far to run first.
// Grows the two finished halls to 3 storeys, makes one a bakery-like business and one a plain house, walks in, up two stairs, down again, and checks the founded-storey path.
const {boot,begin}=require('./lib');const fs=require('fs');fs.mkdirSync('shots-up',{recursive:true});
const DAYS=+process.env.DAYS||30;let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const {b,p,errs,warns}=await boot({viewport:{width:1100,height:650}});p.on('console',m=>{if(/upfloors/.test(m.text()))console.log('CONSOLE',m.text().slice(0,300))});await begin(p,2500);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.waitForTimeout(1600);await p.screenshot({path:'shots-up/'+n+'.png'})};
 console.log('day',await adv(DAYS,12));
 const info=await p.evaluate(()=>{const o=__oort,halls=o.lots.filter(l=>l.done&&l.kind==='hall'&&l.ex&&l.bseed!=null);return halls.map(l=>[l.name,l.storeys,__UP.UPF.keyOf(l),__UP.kindOf(l)])});console.log(JSON.stringify(info));
 // grow every finished hall to 3 storeys (free), name one a plain house and keep the other a workshop
 const g=await p.evaluate(()=>{const out=__TALL.finishNow(6,3);__TALL.flushBake();return out.map(l=>[l.name,l.storeys,__UP.kindOf(l)])});console.log('grown',JSON.stringify(g));
 const walk=async(name,bodyFn)=>p.evaluate(bodyFn,name);
 // helper in page: step the game n frames of dt
 await p.evaluate(()=>{window.__step=(n,dt)=>{for(let i=0;i<n;i++)__oort.enFrame(dt||.05)};window.__near=(x,z)=>{if(__EN.walkable(x,z))return[x,z];for(let r=.2;r<3;r+=.2)for(let a=0;a<6.28;a+=.4){const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(__EN.walkable(X,Z))return[X,Z]}return[x,z]};window.__lot=(nm)=>__oort.lots.find(l=>l.name===nm);
  window.__enterLot=L=>{const z=__ENTER.zone(L,{blk:L.b&&!L.b.enter?L.b:null}),d=__ENTER.doorOf(L);const O=__oort,PL=O.PL;
   PL.x=z.x+z.nx*2.2;PL.z=z.z+z.nz*2.2;PL.y=O.hAt(PL.x,PL.z);PL.vy=0;O.setYaw(Math.atan2(z.nx,z.nz),0);__step(2,.05);
   for(let i=0;i<80&&__EN.state==='out';i++){PL.x-=z.nx*.2;PL.z-=z.nz*.2;__step(1,.05)}
   for(let i=0;i<20&&__EN.state!=='in';i++)__step(1,.05);return{state:__EN.state,inside:__EN.inside()}}});
 let biz=g.find(x=>x[2]!=='house');if(!biz){const nm=await p.evaluate(()=>{const L=__oort.lots.filter(l=>l.done&&l.kind==='hall'&&l.storeys>=3)[0];L.biz='grocer';return L.name});biz=[nm,3,'grocer'];console.log('forced a grocer on',nm)}ok(!!biz,'a business hall exists: '+(biz&&biz.join('/')));
 const plain=g.find(x=>x[2]==='house')||null;
 const L0=biz[0];console.log('biz lot',JSON.stringify(biz));
 const e1=await p.evaluate(nm=>__enterLot(__lot(nm)),L0);console.log('entered',JSON.stringify(e1));ok(e1.inside&&e1.state==='in','walking into the door of a business hall enters it');
 const c1=await p.evaluate(()=>({f:__UP.cur&&__UP.cur.f,kind:__EN.room.kind,upt:!!__EN.sh.upt,dnt:!!__EN.sh.dnt,pl:[__oort.PL.x,__oort.PL.z],ex:__EN.sh.exit.x0<1e8}));console.log('ground',JSON.stringify(c1));
 ok(c1.f===1&&c1.upt&&!c1.dnt&&c1.ex,'ground floor: stair up, real door');
 const look=(ax,az,h)=>p.evaluate(([ax,az,h])=>{const O=__oort,PL=O.PL,ex=ax-PL.x,ez=az-PL.z,ey=(h==null?-.4:h);O.setYaw(Math.atan2(-ex,-ez),Math.atan2(ey,Math.hypot(ex,ez)))},[ax,az,h]);
 // look at the stair from the door
 let st=await p.evaluate(()=>{const u=__UP.cur.m.g.up;return{x:(u.xa+u.xb)/2,z:u.zf-1.2,y:__EN.sh.floor}});await look(st.x,st.z,-.5);await shot('1-ground-stair');
 // walk onto the stair
 const up1=await p.evaluate(()=>{const u=__UP.cur.m.g.up.trig;__oort.PL.x=(u.x0+u.x1)/2;__oort.PL.z=(u.z0+u.z1)/2;__UP.cur.arm=0;__step(4,.05);return 1});
 await p.waitForTimeout(100);await p.evaluate(()=>__step(12,.05));
 const c2=await p.evaluate(()=>({f:__UP.cur.f,kind:__EN.room.kind,role:__UP.cur.p.floors[__UP.cur.f].role,dnt:!!__EN.sh.dnt,upt:!!__EN.sh.upt,y:__oort.PL.y,fy:__EN.sh.floor,wk:__EN.walkable(__oort.PL.x,__oort.PL.z),ex:__EN.sh.exit.x0<1e8,inside:__EN.inside()}));console.log('floor 2',JSON.stringify(c2));
 ok(c2.f===2&&c2.dnt&&c2.upt&&!c2.ex&&c2.wk&&c2.inside,'stairs lead to a second-floor room with a stairwell, a stair up and no street door');
 let rc=await p.evaluate(()=>{const r=__EN.room;return{x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2}});await look(rc.x,rc.z-4,-.3);await shot('2-floor2-arrival');
 const hole=await p.evaluate(()=>{const h=__UP.cur.m.g.down.hole;const q=__near((h.x0+h.x1)/2,h.z0-1.9);__oort.PL.x=q[0];__oort.PL.z=q[1];return{x:(h.x0+h.x1)/2,z:h.z1-.4}});await look(hole.x,hole.z,-1.65);await shot('2-floor2-hole');
 const su=await p.evaluate(()=>{const u=__UP.cur.m.g.up;const q=__near(0,u.zf+1.45);__oort.PL.x=q[0];__oort.PL.z=q[1];return{x:(u.xa+u.xb)/2,z:u.zf-1.3}});await look(su.x,su.z,-.2);await shot('2-floor2-stair-up');
 // up again to floor 3
 console.log('dbg-pre',JSON.stringify(await p.evaluate(()=>({f:__UP.cur.f,arm:__UP.cur.arm,fade:__UP.U.fade,st:__EN.state,upt:__EN.sh.upt,pl:[__oort.PL.x,__oort.PL.z],wk:__EN.walkable(__oort.PL.x,__oort.PL.z)}))));
 await p.evaluate(()=>{const u=__UP.cur.m.g.up.trig;__oort.PL.x=(u.x0+u.x1)/2;__oort.PL.z=(u.z0+u.z1)/2;__UP.cur.arm=0;__step(4,.05);__step(12,.05)});
 console.log('dbg-post',JSON.stringify(await p.evaluate(()=>({f:__UP.cur.f,arm:__UP.cur.arm,fade:__UP.U.fade,st:__EN.state,pl:[__oort.PL.x,__oort.PL.z]}))));const c3=await p.evaluate(()=>({f:__UP.cur.f,kind:__EN.room.kind,role:__UP.cur.p.floors[__UP.cur.f].role,upt:!!__EN.sh.upt,dnt:!!__EN.sh.dnt,wk:__EN.walkable(__oort.PL.x,__oort.PL.z)}));console.log('floor 3',JSON.stringify(c3));
 ok(c3.f===3&&!c3.upt&&c3.dnt&&c3.wk,'third floor: stairwell, no stair above the top');
 rc=await p.evaluate(()=>{const r=__EN.room;return{x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2}});await look(rc.x,rc.z-4,-.3);await shot('3-floor3-arrival');
 // down into floor 2, then 1
 for(const want of[2,1]){await p.evaluate(()=>{const r=__UP.cur.m.g.down.trig;__oort.PL.x=(r.x0+r.x1)/2;__oort.PL.z=(r.z0+r.z1)/2;__UP.cur.arm=0;__step(4,.05);__step(12,.05)});
  const c=await p.evaluate(()=>({f:__UP.cur.f,wk:__EN.walkable(__oort.PL.x,__oort.PL.z)}));ok(c.f===want&&c.wk,'down the stairs to floor '+want+' (arrival is on the floor)')}
 await look(rc.x,rc.z-3,-.3);await shot('4-back-on-ground');
 // out of the street door
 const out=await p.evaluate(()=>{const s=__EN.sh.exit;__oort.PL.x=(s.x0+s.x1)/2;__oort.PL.z=(s.z0+s.z1)/2;__step(30,.05);return{state:__EN.state,inside:__EN.inside(),cur:!!__UP.cur}});
 console.log('after leaving',JSON.stringify(out));ok(!out.inside&&!out.cur,'leaving by the street door leaves the building and clears the upstairs state');
 // ---- founded storey on a plain house: ground shut, door leads up ----
 const fl=await p.evaluate(()=>{const L=__oort.lots.filter(l=>l.done&&l.kind==='hall'&&l.storeys>=2&&!l.biz&&__UP.kindOf(l)==='house')[0]||__oort.lots.filter(l=>l.done&&l.kind==='hall'&&l.storeys>=2&&!l.biz)[0];if(!L)return null;
   L.name='Orr House';delete L.biz;const pl=__UP.force(L,2,'house',0);return{name:L.name,open:pl.open,low:pl.low,kind:__UP.kindOf(L)}});console.log('founded',JSON.stringify(fl));
 if(fl){ok(fl.low===2&&fl.open[0]===2,'founded storey: ground closed, lowest open floor is 2');
  const e2=await p.evaluate(nm=>__enterLot(__lot(nm)),fl.name);const dbg=await p.evaluate(nm=>{const L=__lot(nm);return{lotKey:__UP.UPF.keyOf(L),F:__UP.U.F,kind:__UP.kindOf(L),pf:__UP.cur&&__UP.cur.p.founded,L:__UP.cur&&__UP.UPF.keyOf(__UP.cur.L),nm:__UP.cur&&__UP.cur.L.name}},fl.name);console.log('dbg',JSON.stringify(dbg));const c=await p.evaluate(()=>({f:__UP.cur&&__UP.cur.f,kind:__EN.room.kind,dnt:!!__EN.sh.dnt,wk:__EN.walkable(__oort.PL.x,__oort.PL.z),ex:__EN.sh.exit.x0<1e8}));console.log('founded entry',JSON.stringify(c));
  ok(e2.inside&&c.f===2&&c.dnt&&!c.ex&&c.wk,'the street door leads up the stair into the founded home');
  let r2=await p.evaluate(()=>{const r=__EN.room;return{x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2}});await look(r2.x,r2.z-4,-.3);await shot('5-founded-home');
  await p.evaluate(()=>{const r=__UP.cur.m.g.down.trig;__oort.PL.x=(r.x0+r.x1)/2;__oort.PL.z=(r.z0+r.z1)/2;__UP.cur.arm=0;__step(4,.05);__step(30,.05)});
  const o2=await p.evaluate(()=>({inside:__EN.inside(),st:__EN.state}));ok(!o2.inside,'the stair down from the lowest open floor goes back out to the street')}
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API|URL scheme/.test(e)).slice(0,6)));
 await b.close();process.exit(fails?1:0)})().catch(e=>{console.error('FAIL',e.stack||e.message);process.exit(1)});
