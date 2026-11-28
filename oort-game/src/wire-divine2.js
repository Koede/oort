// ---- wire-divine2.js: binds divine2.js (Tower desk, Ripple Tome, price, tithe, levy, work pace) to the live game ----
// Inlined straight after modules/divine2.js. Everything is wrapped in try/catch: a missing game symbol drops that one hook, never the page.
// No existing file is edited. Wrappers: goodPrice, payday. One inline hook: the builders' pace (see wire-divine2.ADOPT.md, rep W2-pace).
(function(){
 const guard=(name,f)=>{try{f()}catch(e){if(typeof console!=='undefined')console.error('wire-divine2: '+name+' skipped',e)}};
 const near=(L,lx,lz)=>{const cr=Math.cos(L.rot||0),sr=Math.sin(L.rot||0);return{x:L.x+lx*cr+lz*sr,z:L.z-lx*sr+lz*cr}};
 // ---- 1. Tower desk: the Great Diviner Tower's door (ground level, the tower is a solid shell with no interior) ----
 // Great Tower (lot kind 'great', (0,-196), r 4.6, door local +z) once built; until then the Seers' Lodge door (lot kind 'tower', r 2.8). Hidden if neither stands.
 guard('desk',()=>{
  Object.defineProperty(DIV,'DESK_POS',{configurable:true,enumerable:true,get(){
   try{
    const g=lots.find(l=>l.kind==='great'&&l.done),t=g||lots.find(l=>l.kind==='tower'&&l.done&&/Seers/.test(l.name||''));
    if(!t)return null;
    const r=t.kind==='great'?4.6:2.8,p=near(t,0,r+.9);
    return{x:p.x,z:p.z,y:hAt(p.x,p.z),r:2.4}}catch(e){return null}},set(v){}});
 });
 // ---- 2. Ripple Tome: the loft writing desk in the Town Hall home (house-local (2.7,3.3,3.25)), east end so it does not shadow HOUSE_04 ----
 guard('tome',()=>{
  Object.defineProperty(DIV,'TOME_POS',{configurable:true,enumerable:true,get(){
   try{
    const h=home,gp=h.group.position,ry=h.group.rotation.y,s=h.slots.find(q=>q.name==='loft.desk');if(!s)return null;
    const lx=s.x+.75,lz=s.z-.5,c=Math.cos(ry),sn=Math.sin(ry);
    return{x:gp.x+lx*c+lz*sn,z:gp.z-lx*sn+lz*c,y:gp.y+s.y,r:1.2}}catch(e){return null}},set(v){}});
 });
 // ---- 3. Shop prices: DIV.price on the bakery loaf and on lamp oil (wrapper on goodPrice, which both the shop talk and buy() use) ----
 guard('price',()=>{
  const gp0=goodPrice;
  goodPrice=function(S,i,g){let p=gp0(S,i,g);
   try{
    if(S.id==='SHP-01'&&/bread|loaf/i.test(g))p*=DIV.price('bread');
    // the shop already prices oil at 5 on a Torrent day, so the divine lift (x1.2 for 3 days from the Torrent) only adds on the days around it
    else if(/oil/i.test(g)&&step(omen.f)!==3)p*=DIV.price('oil');
   }catch(e){}
   return Math.round(p)};
 });
 // the steward's chalk-board line, once at dawn when it has something to say (priceBoard().line)
 guard('board',()=>{OORT.on('dawn','divine2-board',()=>{try{const b=DIV.priceBoard();if(b&&b.line&&typeof log==='function')log(`Day ${day}: ${b.line}`)}catch(e){}},{order:37})});
 // ---- 4. Market tithe (Slow Day x0.9) and Torrent levy: wrapper on payday ----
 guard('payday',()=>{
  const pd0=payday;
  payday=function(){
   let t0=null,m=1;
   try{m=DIV.marketTithe();if(m!==1){t0=TITHE.slice();for(let i=0;i<TITHE.length;i++)TITHE[i]=t0[i]*m}}catch(e){t0=null}
   try{pd0.apply(this,arguments)}finally{if(t0)for(let i=0;i<TITHE.length;i++)TITHE[i]=t0[i]}
   try{
    const lv=DIV.levy();
    if(lv&&EC){let tot=0;for(const a of agents){if(a.kid||a.cls==='common'||a.cls==='guide'||(a.stn||1)<lv.minStation)continue;tot+=pay(a,EC.chest,lv.perHead*DR,'')}
     if(tot>0&&EC.last)EC.last.tithe=(EC.last.tithe||0)+tot;
     if(tot>0&&!fast&&typeof log==='function')log(`Day ${day}: the Torrent levy brings the Crown ${fmtC(tot)} from the higher stations.`)}
   }catch(e){}};
 });
 // ---- 5. Builders' pace: DIV.workMul (0.75 untold Torrent, 0.8125 with the public bell, 0.875 told to Workers). Used by the inline rep W2-pace. ----

 window.__divine=DIV;DIV.__goodPrice=(S,i,g)=>goodPrice(S,i,g); // debug handles for the console and the headless tests
 window.__divWM=()=>{try{const v=DIV.workMul();return v>0?v:1}catch(e){return 1}};
})();
