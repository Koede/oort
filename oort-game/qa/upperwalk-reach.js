// Hanging Streets Batch 2 (layered path grid): in-game checks on the stub test street (?uwstub / window.OORT_UWSTUB).
//   OORT_HTML=<built page with adopt/upperwalk.py> node qa/upperwalk-reach.js
// 1. dormant: before any deck exists, routes are the same as the plain Floor A* (no upper points)
// 2. a walker reaches EVERY upper node from the Floor by walking (moveA), standing at its height on its layer, and walks back down
// 3. mover rules: porters never take a ladder, carts and mounts never leave the Floor, builders use all; layer choice by cost
// 4. connector speeds: stair 0.7 and ladder 0.4 of walking for a walker, porter 0.6 on stairs
// 5. the player: walks up the stair onto the gallery, crosses the bridge, E climbs a ladder; prompts and talk work on the deck, not through it
const {boot,begin,Rec,save}=require('./lib');
(async()=>{const R=new Rec();const {b,p,errs}=await boot();await begin(p,1200);
 const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;
 // ---------- 1. dormant ----------
 const d0=await p.evaluate(()=>{const U=__uw,pairs=[[0,-84,0,-40],[-46,-30,30,-42],[10,-16,-46,-30],[0,4,0,-66],[92,-30,30,-42]],out=[];
  for(const[a,b,c,d]of pairs){const ag={x:a,z:b,y:U.hAt(a,b),path:[],sp:1.4,npcSeed:7};const r=U.route(ag,c,d);out.push(JSON.stringify(r))}return{N:U.N,out}});
 R.check('UW1','P0','dormant: no upper nodes, Floor routes only',d0.N===0&&d0.out.every(s=>!JSON.parse(s).some(q=>q.length>2)),`N=${d0.N}`);
 // ---------- build the stub ----------
 const st=await p.evaluate(()=>{__uw.stub();__uw.sync();return Object.assign(__uw.UPW.stats(),{site:__uw.so(0,0)})});
 R.check('UW2','P0','stub street builds (decks, connectors, ladders, no overflow)',st.nodes>10&&st.ladders===3&&st.over===0,JSON.stringify(st));
 // far-away routes are unchanged by the stub (Floor costs untouched; the stub is on the Green)
 const d1=await p.evaluate(()=>{const U=__uw,pairs=[[-46,-30,30,-42],[10,-16,-46,-30],[92,-30,30,-42]],out=[];
  for(const[a,b,c,d]of pairs){const ag={x:a,z:b,y:U.hAt(a,b),path:[],sp:1.4,npcSeed:7};out.push(JSON.stringify(U.route(ag,c,d)))}return out});
 R.check('UW3','P0','routes away from the decks are identical with and without the layer',JSON.stringify(d1)===JSON.stringify([d0.out[1],d0.out[2],d0.out[4]]));
 // ---------- 2. reach every node by walking ----------
 const reach=await p.evaluate(()=>{const U=__uw,S=U.UPW.st,res=[];const home=U.so(0,-84);
  // one trip at a time with time passing between trips: the footpath traffic of the pathing group fades as it does in play (no saturation from 56 trips in one instant)
  const sim=(a,max)=>{let n=0;while(a.path.length&&n<max){U.moveA(a,.1);n++}U.PATHW.tick(120);return n};
  for(let k=0;k<S.N;k++){const X=S.X[k],Z=S.Z[k],Y=S.Y[k],L=S.L[k];
   const a={x:home[0],z:home[1],y:U.hAt(home[0],home[1]),path:[],sp:1.4,npcSeed:11+k,wid:900000+k};
   a.path=U.route(a,X,Z,Y);const n=sim(a,6000);const up={k,L,ok:!a.path.length&&Math.hypot(a.x-X,a.z-Z)<.35&&Math.abs(a.y-Y)<.15&&a.lyr===L,steps:n,at:[+a.x.toFixed(2),+a.z.toFixed(2),+a.y.toFixed(2)],want:[+X.toFixed(2),+Z.toFixed(2),+Y.toFixed(2)],lyr:a.lyr};
   a.path=U.route(a,home[0],home[1]);sim(a,6000);up.back=!a.path.length&&Math.hypot(a.x-home[0],a.z-home[1])<.6&&!a.lyr&&Math.abs(a.y-U.hAt(a.x,a.z))<.3;res.push(up)}
  return res});
 const bad=reach.filter(r=>!r.ok),badB=reach.filter(r=>!r.back);
 R.check('UW4','P0',`a walker reaches every upper node by walking (${reach.length} nodes, layers 1 and 2)`,reach.length&&!bad.length&&reach.some(r=>r.L===2),bad.slice(0,3).map(r=>JSON.stringify(r)).join(' | '));
 R.check('UW5','P0','and walks back down to the Floor from every node',!badB.length,badB.slice(0,3).map(r=>JSON.stringify(r)).join(' | '));
 // ---------- 3. mover rules ----------
 const mv=await p.evaluate(()=>{const U=__uw,S=U.UPW.st,f=(o,x,z,y)=>{const h0=U.so(0,-84),a=Object.assign({x:h0[0],z:h0[1],y:U.hAt(h0[0],h0[1]),path:[],sp:1.4,npcSeed:5},o);return U.route(a,x,z,y)};
  const kinds=p=>p.filter(q=>q.length>5).map(q=>q[5]),ups=p=>p.some(q=>q.length>4&&q[4]>0);
  const e2=U.UPW.nearest(...U.so(3-.6,-57),null,1,2),gal=U.UPW.nearest(...U.so(-2.4,-64),null,1,2),top=U.UPW.nearest(...U.so(-2.4,-59),null,2,2),at=k=>[S.X[k],S.Z[k],S.Y[k]];
  return{e2walker:kinds(f({},...at(e2))),e2porter:f({job:'porter'},...at(e2)),galPorter:kinds(f({job:'porter'},...at(gal))),galCart:f({uwFloor:1},...at(gal)),
   topWalker:kinds(f({},...at(top))),topPorter:ups(f({job:'porter'},...at(top)))&&f({job:'porter'},...at(top)).slice(-1)[0].length>2,topBuilder:kinds(f({job:'builder'},...at(top))),
   cls:[U.cls({}),U.cls({job:'porter'}),U.cls({carry:{visible:true}}),U.cls({uwFloor:1}),U.cls({mounted:1}),U.cls({job:'builder'})],
   // layer choice by cost: Floor to Floor along the lane stays on the Floor (cheaper), and a walker on the gallery going to the far balcony crosses the bridge
   lane:ups(f({},...U.so(0,-40))),bridge:(()=>{const k=U.UPW.nearest(...U.so(-2.4,-66),null,1,2),a={x:S.X[k],z:S.Z[k],y:S.Y[k],lyr:1,path:[],sp:1.4,npcSeed:5},e1=U.UPW.nearest(...U.so(2.4,-66),null,1,2);const r=U.route(a,S.X[e1],S.Z[e1],S.Y[e1]);return{all:r.every(q=>q.length>4&&q[4]===1),n:r.length}})()}});
 R.check('UW6','P0','walker reaches the ladder-only balcony by ladder',mv.e2walker.includes(2),JSON.stringify(mv.e2walker));
 R.check('UW7','P0','porter never takes a ladder (ladder-only balcony stays out of reach, no ladder point)',!mv.e2porter.some(q=>q.length>5&&q[5]===2)&&!mv.e2porter.some(q=>q.length>4&&q[4]>0),JSON.stringify(mv.e2porter.slice(-3)));
 R.check('UW8','P0','porter climbs to the gallery by the stair only',mv.galPorter.includes(1)&&!mv.galPorter.includes(2),JSON.stringify(mv.galPorter));
 R.check('UW9','P0','carts and mounts stay on the Floor',!mv.galCart.some(q=>q.length>2),JSON.stringify(mv.galCart.slice(-2)));
 R.check('UW10','P0','second tier: walker by stair then ladder, porter cannot, builder can',mv.topWalker.includes(1)&&mv.topWalker.includes(2)&&!mv.topPorter&&mv.topBuilder.includes(2),JSON.stringify(mv));
 R.check('UW11','P1','mover classes from agent fields (walker, porter, carrying, cart, mount, builder)',JSON.stringify(mv.cls)==='[0,1,1,2,2,3]',JSON.stringify(mv.cls));
 R.check('UW12','P1','layer by cost: Floor-to-Floor along the lane stays on the Floor; gallery to far balcony crosses the bridge on the deck',!mv.lane&&mv.bridge.all,JSON.stringify({lane:mv.lane,bridge:mv.bridge}));
 // ---------- 4. speeds on connectors ----------
 const sp=await p.evaluate(()=>{const U=__uw,S=U.UPW.st,C=U.UPW.st.cl;const run=(o,ci,up)=>{const c=C[ci],f=c.pts[0],t=c.pts[c.pts.length-1];
   const a=Object.assign({x:f[0],z:f[1],y:f[2],path:[],sp:1.4,npcSeed:3},o);const q=U.UPW.cfg.spd[U.cls(a)][c.k];
   a.path=[[t[0],t[1],t[2],q,c.level,c.k]];let n=0;while(a.path.length&&n<5000){U.moveA(a,.05);n++}
   const len=c.pts.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-c.pts[i][0],p[1]-c.pts[i][1],p[2]-c.pts[i][2]),0);return{t:n*.05,len,v:len/(n*.05),climb:c.k}};
  const si=C.findIndex(c=>c.kind==='stair'),li=C.findIndex(c=>c.kind==='ladder');return{stairW:run({},si),stairP:run({job:'porter'},si),ladW:run({},li)}});
 const near=(v,w)=>Math.abs(v-w)/w<.12;
 R.check('UW13','P0','stair speed: walker 0.7, porter 0.6 of walking (1.4 m/s)',near(sp.stairW.v,1.4*.7)&&near(sp.stairP.v,1.4*.6),JSON.stringify(sp));
 R.check('UW14','P0','ladder speed: walker 0.4 of walking',near(sp.ladW.v,1.4*.4),JSON.stringify(sp.ladW));
 // ---------- 5. the player ----------
 const pl=await p.evaluate(async()=>{const U=__uw,K=__oort.keys,PL=U.PL,S=U.UPW.st,step=(n,dt=1/30)=>{for(let i=0;i<n;i++)U.player(dt)};const out={};
  const g=U.UPW.nearest(...U.so(-2.4,-66),null,1,2),y1=S.Y[g];
  // stand at the stair foot, face up the stair (+z: yaw PI), hold W
  [PL.x,PL.z]=U.so(-2.4,-79.5);PL.y=U.hAt(PL.x,PL.z);PL.vy=0;window.__uwYaw=0;
  return{y1,start:[PL.x,PL.z,PL.y]}});
 // the player's yaw is a closure variable: steer it with the real mouse-free path, by setting it through the game's own setter if any; else use KeyW only (yaw starts 0 = north)
 await p.evaluate(()=>{__uw.setYaw(Math.PI)});
 const pl2=await p.evaluate(()=>{const U=__uw,K=__oort.keys,PL=U.PL;K.KeyW=1;let maxY=-99;for(let i=0;i<240;i++){U.player(1/30);maxY=Math.max(maxY,PL.y)}K.KeyW=0;return{at:[PL.x,PL.z,PL.y],maxY,onDeck:U.onDeck}});
 R.check('UW15','P0','player walks up the stair onto the gallery (W held, no jump)',Math.abs(pl2.maxY-pl.y1)<.2&&pl2.onDeck,JSON.stringify({pl,pl2}));
 // on the gallery: no Floor wear under the deck while walking, and the deck holds (walking off the side is refused: no drop of 3.4 m)
 const pl3=await p.evaluate(()=>{const U=__uw,K=__oort.keys,PL=U.PL;const y=PL.y;K.KeyD=1;for(let i=0;i<120;i++)U.player(1/30);K.KeyD=0;return{y0:y,y:PL.y,x:PL.x}});
 R.check('UW16','P0','the deck edge holds the player (strafing off the side does not drop to the lane)',Math.abs(pl3.y-pl3.y0)<.2,JSON.stringify(pl3));
 // ladder by E: go to the foot of the east ladder on the Floor, face it, the prompt shows, E climbs, the player ends on the balcony
 const lad=await p.evaluate(async()=>{const U=__uw,PL=U.PL,L=U.UPW.st.ladders.find(l=>l.id==='stub:ladE2');PL.x=L.foot[0]+1.0;PL.z=L.foot[1];PL.y=U.hAt(PL.x,PL.z);PL.vy=0;
  try{__uw.setYaw(Math.PI/2)}catch(e){}return{foot:L.foot,top:L.top,land:L.land}});
 await p.waitForTimeout(400);
 const lab=await p.evaluate(()=>__uw.cur&&__uw.cur.lab);
 await p.evaluate(()=>{const c=__uw.cur;if(c&&/ladder/.test(c.lab))__uw.interact();else{const a=__uw.acts.find(a=>/Climb the ladder/.test(a.lab||'')&&Math.hypot(a.x-__uw.PL.x,a.z-__uw.PL.z)<2);a&&a.fn()}});
 await p.evaluate(()=>{for(let i=0;i<300&&__uw.climbing;i++)__uw.player(1/30)});
 const lad2=await p.evaluate(()=>({at:[__uw.PL.x,__uw.PL.z,__uw.PL.y],climbing:!!__uw.climbing,on:__uw.onDeck}));
 R.check('UW17','P0','E at a ladder foot climbs onto the balcony',!lad2.climbing&&Math.abs(lad2.at[2]-lad.land[2])<.25&&Math.hypot(lad2.at[0]-lad.land[0],lad2.at[1]-lad.land[1])<.5,JSON.stringify({lab,lad,lad2}));
 R.check('UW18','P1','the ladder prompt names the climb (hover label on the Floor)',/Climb the ladder/.test(lab||''),String(lab));
 // talk on the deck: a townsperson standing on the balcony is the E target from the balcony, and not from the Floor right under it
 const talk=await p.evaluate(async()=>{const U=__uw,PL=U.PL,S=U.UPW.st,a=U.agents.find(q=>q.name&&!q.child)||U.agents[0];const k=U.UPW.nearest(...U.so(-2.4,-69),null,1,2);
  const keep={x:a.x,z:a.z,y:a.y,path:a.path,lyr:a.lyr};a.path=[];a.x=S.X[k];a.z=S.Z[k]+.2;a.y=S.Y[k];a.lyr=1;a.air=1;window.__uwT={a,keep,k};
  PL.x=S.X[k];PL.z=S.Z[k]+2.2;PL.y=S.Y[k];PL.vy=0;U.setYaw(0);return{name:a.name,k}});
 await p.waitForTimeout(500);const tDeck=await p.evaluate(()=>{const a=window.__uwT.a;a.x=__uw.UPW.st.X[window.__uwT.k];a.z=__uw.UPW.st.Z[window.__uwT.k]+.2;a.y=__uw.UPW.st.Y[window.__uwT.k];return __uw.cur&&__uw.cur.lab});
 await p.evaluate(()=>{const PL=__uw.PL,k=window.__uwT.k;PL.y=__uw.hAt(PL.x,PL.z);PL.vy=0});await p.waitForTimeout(500);
 const tFloor=await p.evaluate(()=>{const r=__uw.cur&&__uw.cur.lab;const T=window.__uwT;Object.assign(T.a,T.keep);T.a.air=0;return r});
 R.check('UW19','P0','talk works on the balcony (same E as on the Floor)',new RegExp('Talk to '+talk.name).test(tDeck||''),String(tDeck));
 R.check('UW20','P0','and the person above is not a talk target through the deck from the lane below',!new RegExp('Talk to '+talk.name).test(tFloor||''),String(tFloor));
 // ---------- 6. Batch 1 balconies join the graph ----------
 const bal=await p.evaluate(()=>{const B=window.__BAL;if(!B)return null;try{B.finishNow(3)}catch(e){return{err:e.message}}for(let i=0;i<61;i++)__uw.sync();
  const done=(B.list||[]).filter(r=>r.state==='done'),ids=done.map(r=>'bal:'+r.id);const S=__uw.UPW.st;
  const ok=ids.every(id=>__uw.UPW.decks.has(id)),r=done[0],k=r?__uw.UPW.nearest(r.x+r.nx*.6,r.z+r.nz*.6,r.y,1,1.5):-1;return{done:done.length,ok,node:k,y:k>=0?S.Y[k]:null,ry:r&&r.y}});
 if(bal===null)R.skip('UW22','P0','finished Batch 1 balconies become Overwalk decks','no balcony module in this build');
 else R.check('UW22','P0','finished Batch 1 balconies become Overwalk decks (node at the deck height in front of the facade)',bal.done>0&&bal.ok&&bal.node>=0&&Math.abs(bal.y-bal.ry)<.01,JSON.stringify(bal));
 const e=errs.filter(x=>!IGN.test(x));R.check('UW21','P0','no page errors',!e.length,e.slice(0,3).join(' | '));
 const sm=R.summary();save('upperwalk-reach.json',{summary:sm,rows:R.rows,reach});console.log(`${sm.pass} of ${sm.total} passed`);await b.close();process.exit(sm.fail?1:0)})();
