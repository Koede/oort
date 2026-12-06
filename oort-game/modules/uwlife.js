// uwlife.js - The Hanging Streets, batch 6: life and art on the Overwalk (design: "The Hanging Streets: Oort's vertical city", "Life up there").
// An overlay: it never edits a balcony or link mesh. For every FINISHED balcony it plans a seeded set of small props from the balcony record
// (socket, deck size, house wealth tier, trade): carved and painted fascia, flower planters, washing lines, dried herbs and fish, lanterns on iron arms,
// wind chimes, a bird cage, a seer's vane and bell, painted glyph plaques, deck furniture, cats on the rail, neighbours chatting, and balcony counters
// with an awning at dawn. Finished plank bridges get lantern masts with bunting. Everything is DECOR: no sim state, no saves, no agents.
// Rules: no day numbers (it reads the clock hour, month, weather and festival only), seeded per balcony (world seed + balcony id), cats are seeded and stay put,
// no shadow maps, instanced (8 InstancedMesh draw calls in all), only props within RADIUS of the camera are drawn.
// Pure part (plan, planLink, vis, pose) is node-testable; visuals() and frame() need THREE. Notes: uwlife.ADOPT.md.
const UWLIFE=(function(){
'use strict';
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const C={
 RADIUS:75,ANIM_R:45,MOVE_R:18,HZ:24,               // draw radius round the camera, radius for sway, camera move that forces a rebuild, matrix rewrites per second
 CAP:{box:3000,cyl:900,cone:900,sph:1000,lamp:700,hbox:2600,hcyl:1000,flag:2600},
 H:1.02,                                            // rail height of batch 1
 // chances by household wealth tier 0..2 (the same tier interiors use)
 P:{laundry:[.85,.5,.2],planter:[.3,.7,.95],lanternA:[.25,.6,1],lanternB:[.05,.3,.9],oldBunting:[.06,.12,.2],ribbons:[.1,.3,.45],chimes:[.12,.4,.6],cage:[0,.22,.4],
    vane:[0,.12,.38],plaque:[.08,.3,.6],cat:[.1,.16,.22],chat:[.2,.3,.4],vendor:[.04,.1,.12],herbs:[.35,.3,.2],fish:[.4,.12,0],rug:[0,.1,.5],table:[.05,.35,.7]},
 SHOP:{bakery:[5.2,9.8],grocer:[7.5,13.5],fishmonger:[5.8,11.5],tavern:[16.5,22.5]},
 SHUT:{stone:[0x47607e,0x55707a,0x6a5a7a],whitewash:[0x5f8fb8,0x3f6f8f,0x7a9ab0],timber:[0x8a3b2e,0x6b4a2e,0x4f6a4a]},
 WASH:[0xe8e2d2,0xd9cfb8,0x6f8fb0,0xc9a35a,0xa8553a,0x8aa27a,0x3f4f7a,0xcfd8e4],
 BLOOM:[[0xf0b6c6,0xf2d36a,0xcfe4f4,0xffffff],[0xd8453a,0xb05ac0,0xf2b43a,0xff8a5a],[0xd8902a,0xb4552a,0xd9c06a,0x9a3a3a],[0x3f6a4a,0x4f7a52,0x2f5a3a,0x5a8a5a]], // spring summer autumn winter
 ROBE:[0x3f4f7a,0x6a4a7a,0x8a5a3a,0xb09a6a,0x4f6a4a,0x7a3f34,0xcfc8b8,0x5f8fb8],HAIR:[0x2a2018,0x5a3a22,0x8a6a3a,0xc9b48a,0x8a8a8a,0x3a2a3a],
 FEST:[0xd0503c,0xffb84c,0x4a78c8,0x8fc85a,0xcfc8b8,0xb05ac0],FADED:[0xc9b48a,0x8aa0b8,0xb88a7a,0x9aa88a],
 CAT:[0xc98a4a,0x7a7a80,0x2a2a2e,0xe8e2d2,0xa8845a],
 TERRA:0xb86a44,WOOD:0x6b4a30,IRON:0x34343a,BRASS:0xc9a24c,VERD:0x6aa090,GLASS:0xa8c8e8
};
const S={seed:20261126,cache:new Map(),vis:[],camAt:null,dirty:true,acc:0,t:0,stats:{items:0,drawn:0,balc:0},wind:{x:.8,z:.6}};
// ---------- seeded hash ----------
function hstr(s){s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function hsh(a,b,c){let x=Math.imul(a|0,0x9e3779b1)^Math.imul((b|0)+0x7f4a7c15,0x85ebca6b)^Math.imul((c|0)+1013904223,0xc2b2ae35);x=Math.imul(x^(x>>>15),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return((x^(x>>>16))>>>0)/4294967296}
const seasonIx=m=>m===11||m<2?3:m<5?0:m<8?1:2;                       // spring 0, summer 1, autumn 2, winter 3
const bloomStage=m=>m<2?0:m===2?.3:m===3?.6:m===4?.9:m<8?1:m===8?.8:m===9?.4:0;
const isDark=h=>h<6.5||h>=18.5;
function mix(c,k){const r=c>>16&255,g=c>>8&255,b=c&255,f=v=>clamp(Math.round(v*k),0,255);return(f(r)<<16)|(f(g)<<8)|f(b)}
// ---------- the clock, weather and festival as the props need them ----------
function ctxOf(o){o=o||{};const month=o.month!=null?o.month:4,rain=o.rain||0,hour=o.hour!=null?o.hour:12,gust=o.gust||0;
 return{month,hour,rain,snow:o.snow||0,gust,season:seasonIx(month),temp:o.temp!=null?o.temp:8+10*Math.sin((month-2)*PI/6),fest:o.fest||null,
  wind:clamp(.3+gust*1.2+rain*.3+(o.wind||0),0,1.6),lit:isDark(hour)||rain>.5||(o.lit||0),cam:o.cam||null}}
// ---------- plan: the props of one finished balcony ----------
// r: balcony record (x,z,nx,nz,tx,tz,w,d,u,y,look,id). o: {tier 0..2, kind (bakery, tavern, ...), dist (stone|whitewash|timber)}
function plan(r,o){o=o||{};const out=[],tier=clamp(o.tier==null?1:o.tier,0,2),w=r.w,d=r.d,ud=-(r.u||0),ry=Math.atan2(r.nx,r.nz),key=hstr(r.id||r.house||'x'),sd=S.seed,
 R=k=>hsh(sd,key,k),H=C.H,dist=o.dist||'whitewash',pal=C.SHUT[dist]||C.SHUT.whitewash,paint=pal[(r.look||0)%pal.length],paint2=pal[((r.look||0)+1)%pal.length],P=C.P;
 const W3=(u,v,h)=>[r.x+r.tx*u+r.nx*v,r.y+h,r.z+r.tz*u+r.nz*v];
 const add=(t,u,v,h,sx,sy,sz,c,x)=>{const p=W3(u,v,h),it={t,x:p[0],y:p[1],z:p[2],ry,rx:0,rz:0,sx,sy,sz,c};if(x)Object.assign(it,x);out.push(it);return it};
 const seg=(t,a,b,th,c,x)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],hl=Math.hypot(dx,dz),l=Math.hypot(hl,dy)||1e-6,it={t,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,z:(a[2]+b[2])/2,ry:Math.atan2(dx,dz),rx:-Math.atan2(dy,hl),rz:0,sx:th,sy:th,sz:l,c};if(x)Object.assign(it,x);out.push(it);return it};
 // free floor: the lane from the door stays clear; props stand in the two ends
 const gl=ud-.65,gr=ud+.65,fl=[-w/2+.2,Math.min(gl,w/2-.2)],fr=[Math.max(gr,-w/2+.2),w/2-.2],ivs=[fl,fr].filter(v=>v[1]-v[0]>=.42);
 const pick=(k)=>ivs.length?ivs[ivs.length===1?0:(R(k)<.5?0:1)]:null;
 const inIv=(iv,k,m)=>iv[0]+(m||.12)+(iv[1]-iv[0]-2*(m||.12))*R(k);
 const post=s=>s*(w/2-.05);                                            // end rail posts at u = +-(w/2-.05), front at v = d-.06
 // --- carved and painted fascia: a painted band on the edge beam, diamonds (comet blue and ochre) on richer houses, gilded finials
 if(tier>=1){add('box',0,d+.005,-.13,w+.06,.14,.025,paint2);
  if(tier===2||R(1)<.5){const n=Math.max(3,Math.floor(w/.42));for(let i=0;i<n;i++)add('box',-w/2+(i+.5)*w/n,d+.02,-.13,.12,.12,.03,i%2?0xd9b45a:0x6f9ad8,{rz:PI/4})}}
 if(tier===2)for(const s of[-1,1]){add('cone',post(s),d-.06,H+.12,.1,.18,.1,C.BRASS);add('sph',post(s),d-.06,H+.25,.09,.09,.09,C.BRASS)}
 // --- planters hung on the outside of the front rail; blooms grow with the season (bl) and trail on richer houses
 {const n=Math.max(2,Math.round(w/.75));for(let i=0;i<n;i++){if(R(10+i)>=P.planter[tier])continue;const u=-w/2+(i+.5)*w/n,a=R(30+i);
   add('box',u,d+.1,H-.2,.55,.2,.22,tier?C.TERRA:C.WOOD);
   for(let j=-1;j<=1;j++)add('box',u+j*.17,d+.1,H-.03,.14,.2,.16,0xffffff,{bl:[R(40+i*3+j+1),i],by:.2});
   if(tier>=1&&a<.55)for(const s of[-.2,.2])add('hbox',u+s,d+.2,H-.3,.03,.5,.03,0x4f7a52,{an:1,amp:.1,ph:R(50+i)*6.28,vine:1})}}
 // --- washing line outside the rail: two iron stakes, a rope, shirts, sheets, trousers; out in the morning, in before dusk, never in rain or hard frost
 if(R(60)<P.laundry[tier]){const h0=6.3+R(61)*2.4,h1=15.8+R(62)*2.7,y0=H+.4,v0=d+.3;
  for(const s of[-1,1])seg('cyl',W3(post(s),d-.06,H-.02),W3(post(s),v0,y0-r.y+r.y),.03,C.IRON);
  const a=W3(post(-1),v0,y0),b=W3(post(1),v0,y0);seg('box',a,b,.012,0xcfc8b8,{win:[h0,h1],dry:1,cold:1});
  const n=Math.max(3,Math.floor(w/.5));for(let i=0;i<n;i++){const u=-w/2+.2+(w-.4)*(i+.15+R(63+i)*.7)/n,k=R(80+i),c=C.WASH[Math.floor(R(90+i)*C.WASH.length)],ex={win:[h0,h1],dry:1,cold:1,an:2,amp:.14,ph:R(100+i)*6.28};
   if(k<.4)add('hbox',u,v0,y0,.34,.5,.012,c,ex);                                   // shirt
   else if(k<.62){add('hbox',u-.07,v0,y0,.12,.62,.012,c,ex);add('hbox',u+.07,v0,y0,.12,.62,.012,c,Object.assign({},ex,{ph:ex.ph+.6}))}  // trousers
   else if(k<.82)add('hbox',u,v0,y0,.55,.55,.012,c,ex);                            // sheet
   else add('hbox',u,v0,y0,.22,.26,.012,c,ex)}}                                    // kerchief
 // --- dried herbs and, in poorer houses, strings of fish, hung from the rail
 if(R(110)<P.herbs[tier]){const k=1+Math.floor(R(111)*3);for(let i=0;i<k;i++){const u=-w/2+.35+(w-.7)*R(112+i);add('hbox',u,d+.02,H-.02,.02,.1,.02,0x7a6a4a,{an:1,amp:.08,ph:R(115+i)*6.28});add('hbox',u,d+.02,H-.12,.07,.24,.07,i%2?0x6f8a4a:0x8a7a4a,{an:1,amp:.1,ph:R(118+i)*6.28})}}
 if(R(120)<P.fish[tier]){const u=-w/2+.4+(w-.8)*R(121);for(let i=0;i<4;i++)add('hbox',u+(i-1.5)*.1,d+.03,H-.04-i%2*.06,.04,.22,.015,0xb8c4cc,{an:1,amp:.12,ph:R(122+i)*6.28})}
 // --- lanterns on iron arms at the end posts: lit from dusk, in rain and at night
 for(let s=-1;s<=1;s+=2){if(R(130+s)>=(s<0?P.lanternA:P.lanternB)[tier])continue;const a=W3(post(s),d-.06,H),b=W3(post(s),d+.22,H+.5);seg('box',a,[a[0],a[1]+.5,a[2]],.03,C.IRON);seg('box',[a[0],a[1]+.5,a[2]],b,.03,C.IRON);
  const L=add('hbox',post(s),d+.22,H+.5-.02,.02,.1,.02,C.IRON,{an:6,amp:.05,ph:R(132+s)*6.28});L.sy=.1;
  add('hcyl',post(s),d+.22,H+.4,.17,.26,.17,0xffc868,{an:6,amp:.05,ph:R(132+s)*6.28,lamp:1,t:'lamp'});
  add('cone',post(s),d+.22,H+.4,.2,.07,.2,C.IRON,{an:6,amp:.05,ph:R(132+s)*6.28,hang:1,t:'hcyl'})}
 // --- bunting on the front: a household that never took it down, and everyone's on festival days (fest)
 {const old=R(140)<P.oldBunting[tier],cols=C.FADED;const mk=(fest)=>{const a=W3(post(-1),d+.12,H+.18),b=W3(post(1),d+.12,H+.18),n=Math.max(4,Math.floor(w/.3)),sag=.2;let pv=a;
   for(let i=1;i<=n;i++){const u=i/n,p=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-sag*Math.sin(PI*u),a[2]+(b[2]-a[2])*u];seg('box',pv,p,.012,0x8a7a5a,fest?{fest:1}:{});pv=p;
    if(i<n)add('flag',0,0,0,.22,.3,1,fest?C.FEST[(i+key)%C.FEST.length]:cols[(i+key)%cols.length],{x:p[0],y:p[1],z:p[2],ry:ry,an:2,amp:.2,ph:i*1.3,...(fest?{fest:1}:{})})}};
  mk(1);if(old)mk(0)}
 // --- prayer ribbons: long ones in comet blue, white and ochre, fluttering from the rail
 if(R(150)<P.ribbons[tier]){const n=3+Math.floor(R(151)*3);for(let i=0;i<n;i++){const u=-w/2+.3+(w-.6)*(i+R(152+i)*.6)/n;add('hbox',u,d+.07,H+.03,.05,.7+R(160+i)*.5,.01,[0x6f9ad8,0xe8e2d2,0xd9b45a,0x6f9ad8][i%4],{an:2,amp:.28,ph:R(165+i)*6.28})}}
 // --- wind chimes under an iron arm from the wall, tuned (the tubes) to the district: brass, verdigris, pale glass
 if(R(170)<P.chimes[tier]){const iv=pick(171);if(iv){const u=inIv(iv,172,.3),a=W3(u,.06,2.3),b=W3(u,.55,2.3);seg('box',a,b,.03,C.IRON);
   const tone=tier===2?[C.GLASS,C.BRASS,C.VERD][Math.floor(R(173)*3)]:tier?C.VERD:C.BRASS;add('hbox',u,.55,2.3,.02,.1,.02,C.IRON,{an:3,amp:.06,ph:R(174)*6.28});
   add('hcyl',u,.55,2.2,.16,.025,.16,C.WOOD,{an:3,amp:.06,ph:R(174)*6.28});
   for(let i=0;i<5;i++){const a2=i/5*6.28,len=.2+(i*37%5)*.07;add('hcyl',u+Math.cos(a2)*.06*r.tx*0+0,.55,2.17,.02,len,.02,tone,{x:r.x+r.tx*(u+Math.cos(a2)*.06)+r.nx*(.55+Math.sin(a2)*.06),y:r.y+2.17,z:r.z+r.tz*(u+Math.cos(a2)*.06)+r.nz*(.55+Math.sin(a2)*.06),an:3,amp:.1,ph:R(175)*6.28+i*1.1})}}}
 // --- a bird cage on a bracket from the wall
 if(R(180)<P.cage[tier]){const iv=pick(181);if(iv){const u=inIv(iv,182,.3),a=W3(u,.06,2.05),b=W3(u,.5,2.05);seg('box',a,b,.03,C.IRON);
   const ex={an:1,amp:.04,ph:R(183)*6.28};add('hbox',u,.5,2.04,.015,.12,.015,C.IRON,ex);add('hcyl',u,.5,1.92,.26,.3,.26,0x9c8a5a,ex);add('sph',u,.5,1.9,.2,.1,.2,0x9c8a5a,{...ex,an:0,dome:1});add('sph',u,.5,1.72,.06,.06,.06,0xf2d36a)}}
 // --- a seer's mast on an end post: a vane that turns with the wind and a bronze bell
 if(R(190)<P.vane[tier]){const s=R(191)<.5?-1:1;const a=W3(post(s),d-.06,H),b=W3(post(s),d-.06,2.9);seg('cyl',a,b,.04,C.IRON);
   add('hbox',post(s),d-.06,2.85,.5,.12,.015,0x6f9ad8,{vane:1,an:7});add('hbox',post(s),d-.06,2.85,.1,.16,.015,C.BRASS,{vane:1,an:7,tail:1});
   add('sph',post(s),d-.06,2.9,.07,.07,.07,C.BRASS);
   add('hcyl',post(s),d+.14,2.5,.1,.13,.1,C.BRASS,{an:3,amp:.12,ph:R(192)*6.28,t:'hcyl'})}
 // --- painted plaque with the open eye glyph beside the door (diviner houses): room needed
 if(R(200)<P.plaque[tier]){const sg=R(201)<.5?-1:1,u=ud+sg*1.55;if(Math.abs(u)<w/2-.3){add('box',u,.05,1.65,.34,.34,.03,0xe8e2d2);add('box',u,.07,1.65,.2,.2,.03,paint,{rz:PI/4});add('sph',u,.1,1.65,.08,.08,.04,0xf2d36a)}}
 // --- floor: pots at the corners, crates and a barrel (poor), a stool or chair with a pot (middle), a rug, table and chairs brought out in the evening (rich)
 const iv=pick(210);if(iv){const kind=R(211);
  if(tier===0){add('box',iv[0]+.28,.35,.17,.34,.34,.34,0x8a6a47);if(kind<.5)add('cyl',iv[0]+.7<iv[1]?iv[0]+.7:iv[0]+.28,.4,.22,.4,.44,.4,0x7a5a3a);else add('cyl',iv[0]+.3,.8,.07,.45,.14,.45,0x9a8a6a)}
  else{const u=inIv(iv,212,.2);add('cyl',u,.35,.2,.34,.4,.34,0x8a6a47);add('box',u,.35,.42,.38,.04,.38,0x7a5a3a)}
  if(iv[1]-iv[0]>.9&&R(213)<(tier===0?.5:.8)){const u=iv[1]-.2;add('cyl',u,d-.3,.11,.24,.22,.24,C.TERRA);add('sph',u,d-.3,.28,.3,.2,.3,R(214)<.5?0x4f7a52:0x7a9a5a)}}
 if(R(220)<P.rug[tier]){add('box',0,d*.5+.1,.015,Math.min(1.5,w*.5),.02,.6,mix(0xa04a3c,.8+R(221)*.4));add('box',0,d*.5+.1,.025,Math.min(1.5,w*.5)-.16,.02,.44,0xd9b45a)}
 if(R(230)<P.table[tier]){const iv2=pick(231);if(iv2&&iv2[1]-iv2[0]>.8){const u=(iv2[0]+iv2[1])/2,ex={win:[16.8,23.4],dry:1,cold:1};
   add('cyl',u,d*.5,.35,.42,.04,.42,C.WOOD,ex);add('cyl',u,d*.5,.17,.06,.34,.06,C.WOOD,ex);add('cyl',u,d*.5,.4,.08,.08,.08,0xe8e2d2,ex);
   for(const s of[-1,1]){add('box',u+s*.45,d*.5,.2,.28,.4,.28,0x8a6a47,ex);add('box',u+s*.45,d*.5+.0,.44,.3,.04,.3,0x9a7a55,ex)}}}
 // --- a cat on the rail: seeded, asleep in the sun, indoors at night and in rain; the household's colour
 if(R(240)<P.cat[tier]){const u=post(R(241)<.5?-1:1)*.55,c=C.CAT[Math.floor(R(242)*C.CAT.length)],ex={win:[8.5,17.8],dry:1,an:4,ph:R(243)*6.28},ay=ry+(R(244)-.5)*1.2;
   add('sph',u,d-.06,H+.13,.26,.14,.15,c,{...ex,ry:ay});add('sph',u+.14*Math.cos(0),d-.06,H+.17,.11,.11,.11,c,{...ex,an:0,ry:ay,x:r.x+r.tx*u+r.nx*(d-.06)+Math.cos(ay)*.14,z:r.z+r.tz*u+r.nz*(d-.06)-Math.sin(ay)*.14,win:ex.win});
   add('box',u,d-.06,H+.12,.3,.04,.04,c,{...ex,an:0,ry:ay+2.6,x:r.x+r.tx*u+r.nx*(d-.06)-Math.cos(ay)*.2,z:r.z+r.tz*u+r.nz*(d-.06)+Math.sin(ay)*.2})}
 // --- neighbours chatting: two (rich: three) people in a morning, noon or evening window, a gesturing arm each
 if(R(250)<P.chat[tier]){const slot=Math.floor(R(251)*3),s0=[7.4+R(252)*1.4,12+R(253)*1.2,17.3+R(254)*2.4][slot],len=1.2+R(255)*1.0,np=tier===2&&R(256)<.5?3:2,iv3=pick(257);
   if(iv3&&iv3[1]-iv3[0]>.95){const mid=(iv3[0]+iv3[1])/2,ex={win:[s0,s0+len],dry:.45,cold:1};
    for(let i=0;i<np;i++){const u=mid+(i-(np-1)/2)*.62,face=i%2?-1:1,rb=C.ROBE[Math.floor(R(258+i)*C.ROBE.length)],hair=C.HAIR[Math.floor(R(262+i)*C.HAIR.length)],hgt=1.55+R(266+i)*.22,yw=ry+(i===0?PI/2:-PI/2)*(np===2?1:(i===1?0:1)),
      e2={...ex,ry:yw,ph:R(270+i)*6.28};
     add('cone',u,d*.55,hgt*.37,.46,hgt*.74,.34,rb,{...e2,an:5,fig:1});add('sph',u,d*.55,hgt-.09,.2,.22,.2,0xd9b08a,{...e2,an:5,fig:1});add('sph',u,d*.55,hgt-.05,.23,.17,.23,hair,{...e2,an:5,fig:1});
     add('hbox',u+face*.0,d*.55,hgt*.78,.08,.42,.08,mix(rb,.85),{...e2,an:8,arm:i,x:r.x+r.tx*(u+(i%2?-.2:.2))+r.nx*d*.55,z:r.z+r.tz*(u+(i%2?-.2:.2))+r.nz*d*.55})}}}
 // --- a balcony counter at dawn (bakers, fishmongers, grocers, taverns in the evening; now and then anyone): an awning, goods, the seller behind it
 {const win=C.SHOP[o.kind],any=!win&&R(280)<P.vendor[tier];if(win||any){const hw=win||[7.2+R(281)*2,11.5+R(282)*2],ex={win:hw,dry:1},cw=Math.min(w*.62,1.7),gc=o.kind==='fishmonger'?0xb8c4cc:o.kind==='grocer'?0xc8382c:0xd9a24c,aw=[0xc8382c,0xe8e2d2];
   add('box',0,d+.24,H+.02,cw,.05,.5,0x9a7a55,ex);for(const s of[-1,1]){seg('cyl',W3(s*(cw/2-.04),d+.42,H+.03),W3(s*(cw/2-.04),d+.42,2.2),.04,C.WOOD,ex);seg('box',W3(s*(cw/2-.04),d+.05,H-.05),W3(s*(cw/2-.04),d+.42,H+.03),.035,C.WOOD,ex)}
   for(let i=0;i<8;i++)add('box',-cw/2+(i+.5)*cw/8,d+.2,2.2,cw/8+.005,.03,.8,aw[i%2],{...ex,rx:.28,tilt:1});
   const n=Math.max(3,Math.floor(cw/.3));for(let i=0;i<n;i++)add('sph',-cw/2+.2+(cw-.4)*i/Math.max(1,n-1),d+.24,H+.1,.15,.08,.1,mix(gc,.85+R(283+i)*.3),ex);
   add('cone',0,d-.45,.75,.5,1.5,.36,[0xe8e2d2,0xd9cfb8,0x8a5a3a][Math.floor(R(290)*3)],{...ex,an:5,fig:1,ph:R(291)*6.28,ry:ry+PI});add('sph',0,d-.45,1.55,.2,.22,.2,0xd9b08a,{...ex,an:5,fig:1,ph:R(291)*6.28});add('sph',0,d-.45,1.6,.23,.14,.23,C.HAIR[Math.floor(R(292)*C.HAIR.length)],{...ex,an:5,fig:1,ph:R(291)*6.28});
   add('hbox',0,d+.1,H+.2,.07,.26,.02,0xe8e2d2,{...ex,an:1,amp:.06,ph:R(293)*6.28})}}   // a hanging price slate
 return out}
// ---------- plan for a finished plank bridge: lantern masts and a bunting line along each side of the span ----------
// l: link record ({id, kind, state, ea:[x,y,z], eb:[x,y,z], hw}); a mast either side of each end, a line between them with bunting, a lantern midway
function planLink(l,o){o=o||{};if(!l||l.state!=='done'||l.kind!=='plank')return[];const out=[],a=l.ea,b=l.eb,key=hstr(l.id||'k'),R=k=>hsh(S.seed,key,k),len=Math.hypot(b[0]-a[0],b[2]-a[2]);
 if(len<2.4||R(1)>=(o.chance!=null?o.chance:.7))return out;
 const dx=(b[0]-a[0])/len,dz=(b[2]-a[2])/len,px=-dz,pz=dx,hw=(l.hw||.5)+.2,MH=2.1;
 const seg=(t,p,q,th,c,x)=>{const ddx=q[0]-p[0],ddy=q[1]-p[1],ddz=q[2]-p[2],hl=Math.hypot(ddx,ddz),L=Math.hypot(hl,ddy)||1e-6,it={t,x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,z:(p[2]+q[2])/2,ry:Math.atan2(ddx,ddz),rx:-Math.atan2(ddy,hl),rz:0,sx:th,sy:th,sz:L,c};if(x)Object.assign(it,x);out.push(it)};
 for(const s of[-1,1]){const A=[a[0]+px*s*hw,a[1],a[2]+pz*s*hw],B=[b[0]+px*s*hw,b[1],b[2]+pz*s*hw],At=[A[0],A[1]+MH,A[2]],Bt=[B[0],B[1]+MH,B[2]];
  seg('cyl',A,At,.05,C.IRON);seg('cyl',B,Bt,.05,C.IRON);out.push({t:'sph',x:At[0],y:At[1]+.04,z:At[2],ry:0,rx:0,rz:0,sx:.09,sy:.09,sz:.09,c:C.BRASS},{t:'sph',x:Bt[0],y:Bt[1]+.04,z:Bt[2],ry:0,rx:0,rz:0,sx:.09,sy:.09,sz:.09,c:C.BRASS});
  const n=Math.max(4,Math.round(len/.8)),sag=Math.min(.45,.06*len+.1),pts=[];for(let i=0;i<=n;i++){const u=i/n;pts.push([At[0]+(Bt[0]-At[0])*u,At[1]+(Bt[1]-At[1])*u-sag*Math.sin(PI*u),At[2]+(Bt[2]-At[2])*u])}
  for(let i=0;i<n;i++)seg('box',pts[i],pts[i+1],.012,0x8a7a5a);
  for(let i=1;i<n;i++){const p=pts[i],lamp=(i%3===0),ph=R(10+i+s*20)*6.28;
   if(lamp){out.push({t:'hbox',x:p[0],y:p[1],z:p[2],ry:0,rx:0,rz:0,sx:.015,sy:.14,sz:.015,c:C.IRON,an:6,amp:.05,ph},{t:'lamp',x:p[0],y:p[1]-.12,z:p[2],ry:0,rx:0,rz:0,sx:.17,sy:.26,sz:.17,c:0xffc868,an:6,amp:.05,ph,lamp:1})}
   else out.push({t:'flag',x:p[0],y:p[1],z:p[2],ry:Math.atan2(px,pz),rx:0,rz:0,sx:.22,sy:.3,sz:1,c:C.FEST[(i+key)%C.FEST.length],an:2,amp:.2,ph:i*1.3,fest:R(5)<.5?1:0})}}
 return out}
// ---------- vis: how much of a prop shows now (0..1, so props grow in and out rather than pop) ----------
function ramp(x){return x<=0?0:x>=1?1:x*x*(3-2*x)}
function vis(it,cx){let k=1;
 if(it.win){let h=cx.hour,a=it.win[0],b=it.win[1];if(b>24){if(h<a-12)h+=24}k=Math.min(ramp((h-a)/.4),ramp((b-h)/.4))}
 if(it.dry){const lim=it.dry===1?.2:it.dry;if(cx.rain>lim||cx.snow>.2)return 0}
 if(it.cold&&cx.temp<-1)return 0;
 if(it.fest&&!cx.fest)return 0;
 if(it.bl){const st=bloomStage(cx.month);k*=cx.season===3?.5:st;if(k<.04)return 0}
 return k}
// ---------- pose: where the prop is this frame (sway about the top pivot, flutter, breathe, gesture, vane) ----------
const P={x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,sw:0};
function pose(it,k,t,cx){const wd=S.wind,wnd=cx.wind,ph=it.ph||0;P.x=it.x;P.y=it.y;P.z=it.z;P.rx=it.rx;P.ry=it.ry;P.rz=it.rz;P.sx=it.sx;P.sy=it.sy;P.sz=it.sz;P.sw=0;
 const sc=it.bl?1:k;if(!it.bl&&k<1){P.sx*=sc;P.sy*=sc;P.sz*=sc}
 if(it.bl){const f=.6+.4*it.bl[0];P.sy=it.sy*(k>0?k:0)*f*(cx.season===3?.5:1);P.y=it.y+P.sy*.5-it.sy*.5+0}
 switch(it.an){
  case 1:case 2:case 3:case 6:{const A=it.amp||.1,f=it.an===3?3.1:it.an===2?2.4+wnd*1.6:it.an===6?1.3:1.1,
    th=A*(.3+wnd)*Math.sin(t*f+ph)+(it.an===2?.12*wnd+.05*Math.sin(t*f*1.7+ph*2):.05*wnd),th2=A*.5*(.3+wnd)*Math.sin(t*f*.8+ph*1.9);
    P.sw=1;P.rx=-(th*wd.z+th2*wd.x);P.rz=th*wd.x-th2*wd.z;break}
  case 4:{const b=Math.sin(t*1.5+ph);P.sy=it.sy*(1+.05*b);P.sx=it.sx*(1-.015*b);break}
  case 5:{P.y=it.y+Math.abs(Math.sin(t*1.9+ph))*.015;P.ry=it.ry+.18*Math.sin(t*.8+ph);break}
  case 8:{const sw=Math.sin(t*2.2+ph*1.4)*.7+Math.sin(t*5.1+ph)*.15;P.sw=1;P.rx=-.5+sw*.5*(it.arm%2?-1:1);P.rz=0;break}
  case 7:{const yaw=Math.atan2(wd.x,wd.z)+Math.sin(t*.5+ph)*.15;P.ry=it.tail?yaw+PI:yaw;break}}
 return P}
// ---------- visuals (browser, or a stubbed THREE in the tests) ----------
const V={ready:0,m:{},mat:{},tmp:null};
function visuals(THREE,scene){if(V.ready)return;V.ready=1;const T=THREE;V.T=T;
 const box=new T.BoxGeometry(1,1,1),hbox=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,8),cone=new T.CylinderGeometry(.3,.5,1,8),sph=new T.SphereGeometry(.5,8,6),
  hcyl=new T.CylinderGeometry(.5,.5,1,6),lamp=new T.CylinderGeometry(.5,.42,1,6),flag=new T.BufferGeometry();
 hbox.translate(0,-.5,0);hcyl.translate(0,-.5,0);lamp.translate(0,-.5,0);
 flag.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,-1,0],3));flag.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));
 V.tmp={m:new T.Matrix4(),q:new T.Quaternion(),e:new T.Euler(0,0,0,'YXZ'),e2:new T.Euler(0,0,0,'ZXY'),p:new T.Vector3(),s:new T.Vector3(),c:new T.Color()};
 const mk=(name,geo,mat)=>{const im=new T.InstancedMesh(geo,mat,C.CAP[name]);im.frustumCulled=false;im.name='uwlife.'+name;
  if(im.instanceMatrix&&im.instanceMatrix.setUsage&&T.DynamicDrawUsage)im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.setColorAt&&im.setColorAt(0,V.tmp.c.setHex(0xffffff));im.count=0;scene.add(im);V.m[name]=im;return im};
 const lam=()=>new T.MeshLambertMaterial({color:0xffffff}),dbl=()=>new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide||2});
 V.mat.lamp=new T.MeshBasicMaterial({color:0xffffff});
 mk('box',box,lam());mk('cyl',cyl,lam());mk('cone',cone,lam());mk('sph',sph,lam());mk('lamp',lamp,V.mat.lamp);mk('hbox',hbox,dbl());mk('hcyl',hcyl,lam());mk('flag',flag,dbl())}
function put(im,k,p,c){const t=V.tmp;if(p.sw)t.e2.set(p.rx,p.ry,p.rz,'ZXY'),t.q.setFromEuler(t.e2);else t.e.set(p.rx,p.ry,p.rz,'YXZ'),t.q.setFromEuler(t.e);
 t.p.set(p.x,p.y,p.z);t.s.set(p.sx,p.sy,p.sz);t.m.compose(t.p,t.q,t.s);im.setMatrixAt(k,t.m);im.setColorAt&&im.setColorAt(k,t.c.setHex(c))}
function colorOf(it,cx){if(it.bl){const pal=C.BLOOM[cx.season];return pal[Math.floor(it.bl[0]*pal.length)%pal.length]}return it.c}
// ---------- frame: rebuild the visible list when dirty or the camera moved, then write matrices ----------
// bal: list of balcony records (finished ones are dressed), links: link records or null, info(r) -> {tier,kind,dist}
function planFor(r,info){const sig=r.id+'|'+(r.look||0)+'|'+r.w+'|'+r.u;let e=S.cache.get(r.id);if(e&&e.sig===sig)return e.items;const items=plan(r,info?info(r):{});S.cache.set(r.id,{sig,items});return items}
function planForLink(l){const sig=l.id+'|'+l.state;let e=S.cache.get('L'+l.id);if(e&&e.sig===sig)return e.items;const items=planLink(l);S.cache.set('L'+l.id,{sig,items});return items}
function rebuild(cx,bal,links,info){const cam=cx.cam,R2=C.RADIUS*C.RADIUS,vis_=[];let nb=0;
 const take=items=>{for(const it of items){const k=vis(it,cx);if(k>.03)vis_.push({it,k})}};
 for(const r of bal||[]){if(r.state!=='done')continue;if(cam){const dx=r.x-cam.x,dz=r.z-cam.z;if(dx*dx+dz*dz>R2)continue}nb++;take(planFor(r,info))}
 for(const l of links||[]){if(l.state!=='done'||!l.ea||!l.eb)continue;if(cam){const dx=l.ea[0]-cam.x,dz=l.ea[2]-cam.z;if(dx*dx+dz*dz>R2)continue}take(planForLink(l))}
 S.vis=vis_;S.stats.balc=nb;S.stats.items=vis_.length}
function write(cx){const cnt={},cam=cx.cam,AR=C.ANIM_R*C.ANIM_R;for(const k in V.m)cnt[k]=0;
 for(const e of S.vis){const it=e.it,im=V.m[it.t];if(!im)continue;const n=cnt[it.t];if(n>=C.CAP[it.t])continue;
  let p;if(it.an&&(!cam||(it.x-cam.x)*(it.x-cam.x)+(it.z-cam.z)*(it.z-cam.z)<AR))p=pose(it,e.k,S.t,cx);
  else{P.x=it.x;P.y=it.y;P.z=it.z;P.rx=it.rx;P.ry=it.ry;P.rz=it.rz;P.sx=it.sx*(it.bl?1:e.k);P.sy=it.sy*(it.bl?e.k*(cx.season===3?.5:1):e.k);P.sz=it.sz*(it.bl?1:e.k);P.sw=0;p=P}
  if(it.bl&&p===P&&false)p=P;put(im,n,p,colorOf(it,cx));cnt[it.t]=n+1}
 for(const k in V.m){const im=V.m[k];im.count=cnt[k];im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.visible=cnt[k]>0}
 S.stats.drawn=Object.values(cnt).reduce((a,b)=>a+b,0)}
function lampLight(cx){V.mat.lamp&&V.mat.lamp.color.setHex(cx.lit?0xffc868:0x7a6a52)}
function frame(dt,cx,bal,links,info){if(!V.ready)return;const now=(typeof performance!=='undefined'?performance.now():Date.now())/1000,c=cx.cam;S.t=now;   // real time: the animation must not freeze when the game clock is paused
 let re=false;if(c&&(!S.camAt||Math.hypot(c.x-S.camAt.x,c.z-S.camAt.z)>C.MOVE_R))S.dirty=true;
 if(S.dirty){S.dirty=false;S.camAt=c?{x:c.x,z:c.z}:null;rebuild(cx,bal,links,info);re=true}
 lampLight(cx);if(re||now-(S.last||0)>=1/C.HZ){S.last=now;write(cx)}}
function dirty(){S.dirty=true}
function setSeed(s){S.seed=typeof s==='number'?s:hstr(s);const a=hsh(S.seed,7,3)*6.28;S.wind={x:Math.cos(a),z:Math.sin(a)};S.cache.clear();S.dirty=true}
return{C,S,V,hsh,hstr,ctxOf,plan,planLink,vis,pose,visuals,frame,rebuild,write,dirty,setSeed,bloomStage,seasonIx}})();
if(typeof module!=='undefined')module.exports=UWLIFE;
