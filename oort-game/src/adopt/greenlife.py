# adopt group: greenlife (issues #167 and #168). ONE module, string replacements on the built page. See greenlife.ADOPT.md.
#
# Part 1, #168 Selvari: one canonical look at every distance and after travel. Cause: hiPose (chars.js) swaps the near figure
# hiElf() in for the far elf() when the player is inside 40 m, and its child-visibility loop also hides the private pack figure
# (pk.w) while "near", so with the pack the guide flipped between the pack model (black dress, pink hair) and the procedural
# elf (blue skin, white and gold dress). Fix: with the pack present hiPose leaves the guide alone; and the two procedural fallbacks
# (hiElf near, elf() far, used when there is no pack, or before it has loaded) are recoloured to the canon look so even a swap
# between them does not change who she is.
# Part 2, #167 the plaza (the Green) is dressed for a quiet, slow first hour: seeded benches round the basin, planters, a
# notice post, a crate and barrel corner, four lamp posts (glow at night), and a flock of pigeons that peck, hop and scatter
# when you come close. Nothing is gated on a day number; nothing blocks the three approach spokes; the Market Ring still pays out as before.

_a = s.index("function hiElf(){")
_b = s.index("\nfunction ", _a + 10)
_h = s[_a:_b]
for _o, _n in [("skin:[.62,.78,1.5],hair:0x2a3796,iris:0xe4f6ff", "skin:[1.12,1.0,.96],hair:0xd68ab8,iris:0x8a5ad0"),
               ("cols:{torso:0xf1ead8,uarm:0xf1ead8,larm:0xf1ead8,uleg:0x1b2250,lleg:0x3d2c20,foot:0x33241a}", "cols:{torso:0x15131c,uarm:0x15131c,larm:0xeed8cc,uleg:0x15131c,lleg:0xeed8cc,foot:0x15131c}"),
               ("IN=0x1f2a6e,CR=0xf1ead8,GD=0xc79a4b;", "IN=0x15131c,CR=0x241f2c,GD=0xc79a4b;"),
               ("0x4fb8d8", "0xd68ab8"), ("0x2a7fc0", "0x9a4a90"), ("0x9fe0ee", "0xf0b8dc"), ("0xd8cdb4", "0x3a3342")]:
    assert _o in _h, _o
    _h = _h.replace(_o, _n)
s = s[:_a] + _h + s[_b:]

_a = s.index("function elf(){")
_b = s.index("function queen(){", _a)
_h = s[_a:_b]
for _o, _n in [("sk=0x6a4484,sk2=0x7c569c,coat=0xf4efe6,hair=0x16131f", "sk=0xeed8cc,sk2=0xf5e4da,coat=0x24202c,hair=0xd68ab8"),
               ("0xf2eee4", "0x1c1a24"), ("0xf7f7f2", "0xeed8cc"), ("0x8fd8e8", "0xf0b8dc"), ("0x9fe0ee", "0xf0b8dc")]:
    assert _o in _h, _o
    _h = _h.replace(_o, _n)
s = s[:_a] + _h + s[_b:]

rep("function hiPose(a,dt){if(hiF!==nowT){",
    "function hiPose(a,dt){if(a.cls==='guide'&&typeof PK!=='undefined'&&PK.ok)return;/* greenlife: the pack Selvari is canon at every distance, no near/far swap */if(hiF!==nowT){")

GL = r'''
// ---------- greenlife: the Green dressing and pigeons (issue #167) ----------
(function(){
const GL={built:0,grp:null,birds:[],lamps:[]},C0={x:0,z:-66},R=()=>OORT.rng('greenlife')(),RB=()=>OORT.rng('greenbirds')();
const rr=(a,b)=>a+(b-a)*R(),pk=arr=>arr[Math.floor(R()*arr.length)%arr.length];
// benches only on the quarters between the three approach spokes (south 0, east and west +-pi/2), so footpaths are never boxed in
function glBuild(){
  const S=sculpt(),Bd=(...q)=>S.add(...q),mk=[];
  const STONE=[0xdcd2bd,0xe2d9c6,0xcfc6b0],WOOD=[0x8a6a47,0x7c5e3e,0x94724c],FL=[0xe8a0b8,0xf2d06a,0xf4efe4,0xb48ad8,0xe07a5a];
  const ground=(x,z)=>hAt(x,z),place=(r,an)=>[C0.x+Math.sin(an)*r,C0.z+Math.cos(an)*r];
  // benches round the basin: 4 to 6, on the diagonals and the north, each turned to face the basin
  const spots=[Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4,Math.PI,Math.PI*.5+.55,-Math.PI*.5-.55];
  const nB=4+Math.floor(R()*3),want=spots.filter(()=>true).sort(()=>R()-.5).slice(0,nB);
  for(const an0 of want){const an=an0+rr(-.12,.12),[x,z]=place(8.4,an),y=ground(x,z),ry=an+Math.PI;
    const cs=Math.cos(ry),sn=Math.sin(ry),P=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs],w=pk(WOOD),st=pk(STONE);
    for(const u of[-.7,.7]){const[px,pz]=P(u,0);Bd(GB,st,px,y+.22,pz,.14,.44,.46,ry)}
    {const[px,pz]=P(0,0);Bd(GB,w,px,y+.47,pz,1.7,.07,.5,ry)}
    {const[px,pz]=P(0,-.23);Bd(GB,w,px,y+.78,pz,1.7,.3,.05,ry,-.1)}
    mk.push([x,z,.75])}
  // planters: stone boxes with soil and flowers, behind the benches
  const pAn=[Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4,Math.PI,Math.PI*.5+.5,-Math.PI*.5-.5].sort(()=>R()-.5).slice(0,5+Math.floor(R()*3));
  for(const an0 of pAn){const an=an0+rr(-.1,.1),[x,z]=place(12.4+rr(-.5,.5),an),y=ground(x,z),ry=an;
    Bd(GB,pk(STONE),x,y+.28,z,1.25,.56,1.25,ry);Bd(GB,0x4a3424,x,y+.58,z,1.05,.06,1.05,ry);
    const cs=Math.cos(ry),sn=Math.sin(ry),n=5+Math.floor(R()*4),c1=pk(FL);
    for(let k=0;k<n;k++){const u=rr(-.42,.42),v=rr(-.42,.42);Bd(GS,k%3?c1:pk(FL),x+u*cs+v*sn,y+.72+R()*.14,z-u*sn+v*cs,.13,.12,.13)}
    for(let k=0;k<3;k++){const u=rr(-.4,.4),v=rr(-.4,.4);Bd(GS,0x5d8a46,x+u*cs+v*sn,y+.66,z-u*sn+v*cs,.2,.1,.2)}
    mk.push([x,z,.9])}
  // a notice post on the north-east or north-west quarter, clear of the spokes and the travel spot
  {const sd=R()<.5?-1:1,[x,z]=place(14,sd*2.0),y=ground(x,z);
    Bd(GB,0x6b4a2e,x,y+1.2,z,.16,2.4,.16);Bd(GB,0x8a6a47,x,y+1.85,z,1.1,.7,.07,sd*.4);Bd(GB,0xf1e6c8,x,y+1.85,z+.045,.9,.52,.02,sd*.4);Bd(GB,0xc79a4b,x,y+2.3,z,.9,.06,.1,sd*.4);mk.push([x,z,.5])}
  // a corner of crates, sacks and barrels (the Steward's store, waiting for the market)
  {const an=-Math.PI*.5-.9,[x,z]=place(15.5,an),y=ground(x,z),ry=rr(0,3);
    for(const[u,v,h,w]of[[0,0,.55,.8],[.9,.1,.5,.7],[.35,.1,.45,.6]])Bd(GB,pk([0x9a7a52,0x8a6a47]),x+u,y+(u===.35?.55+.22:h/2),z+v,w,h,w,ry+u);
    for(let k=0;k<3;k++)Bd(GU,0x7a5236,x-1.1+k*.15,y+.45,z+.9-k*.3,.55,.9,.55);Bd(GS,0xc9b88a,x+1.5,y+.28,z+.6,.55,.5,.5);Bd(GS,0xb8a578,x+1.9,y+.22,z+.9,.45,.38,.42);mk.push([x,z,1.4])}
  // lamp posts, four on the diagonals, with a night glow
  for(const an of[Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4]){const[x,z]=place(16.5,an+rr(-.06,.06)),y=ground(x,z);
    Bd(GU,0x2b2a3d,x,y+1.45,z,.12,2.9,.12);Bd(GU,0x2b2a3d,x,y+.12,z,.28,.24,.28);Bd(GB,0xc79a4b,x,y+2.92,z,.34,.05,.34);Bd(GB,0xffb85c,x,y+3.12,z,.22,.32,.22);Bd(GK,0x2b2a3d,x,y+3.38,z,.3,.22,.3);
    GL.lamps.push([x,y+3.1,z])}
  const m=S.mesh(scene);GL.grp=m;
  for(const[x,z,r]of mk)try{mark(x,z,r,1)}catch(e){}
  for(const[x,y,z]of GL.lamps)try{halo(HN,x,y,z,0xffb85c)}catch(e){}
}
// pigeons: seeded animals. Peck, hop, scatter when you come within 3.5 m, come back after a while. Roost (hidden) at night.
const GB_COL=[0x8a8fa0,0x9a9ab0,0x77798c,0xb4b0b8];
function glBird(k){const S=sculpt(),Bd=(...q)=>S.add(...q),c=GB_COL[k%GB_COL.length];
  Bd(GS,c,0,.16,0,.1,.09,.17);Bd(GS,0x4a5a7a,0,.2,.07,.075,.06,.09);Bd(GS,c,0,.27,.1,.05,.05,.05);Bd(GK,0xd8a050,0,.27,.15,.014,.04,.014,0,1.57);
  Bd(GS,0x5a5e70,0,.17,-.14,.04,.03,.09);Bd(GB,0x8a4a5a,-.025,.04,0,.012,.08,.012);Bd(GB,0x8a4a5a,.025,.04,0,.012,.08,.012);
  const g=new THREE.Group;S.mesh(g);scene.add(g);return g}
function glBirds(){const n=5+Math.floor(RB()*4);
  for(let k=0;k<n;k++){const an=RB()*6.28,r=6.5+RB()*5.5,g=glBird(k);
    const b={g,x:C0.x+Math.sin(an)*r,z:C0.z+Math.cos(an)*r,tx:0,tz:0,yaw:RB()*6.28,st:'peck',t:RB()*3,fly:0,y:0,k,home:r};b.tx=b.x;b.tz=b.z;GL.birds.push(b)}}
let lastT=0;
function glTick(){
  const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000||.016);lastT=now;
  if(!GL.built){if(typeof hAt!=='function'||typeof scene==='undefined'||typeof sculpt!=='function')return;GL.built=1;try{glBuild();glBirds()}catch(e){console.warn('[greenlife] build failed',e);return}}
  const dark=typeof night==='number'&&night>.55;
  for(const b of GL.birds){const g=b.g,dx=PL.x-b.x,dz=PL.z-b.z,d=Math.hypot(dx,dz);
    g.visible=!dark;if(dark)continue;
    if(b.st!=='fly'&&d<3.5&&!(PL.y>6)){b.st='fly';b.fly=0;b.ang=Math.atan2(-dx,-dz)+(b.k%2?.5:-.5);b.t=0}
    if(b.st==='fly'){b.fly+=dt;b.x+=Math.sin(b.ang)*5*dt;b.z+=Math.cos(b.ang)*5*dt;b.y=Math.min(6,b.fly*5);b.yaw=b.ang;
      if(b.fly>3.5){b.y=-50;b.st='away';b.t=14+b.k*3}}
    else if(b.st==='away'){b.t-=dt;if(b.t<0&&d>9){const an=(b.k*2.4+performance.now()*1e-5)%6.28;b.x=C0.x+Math.sin(an)*b.home;b.z=C0.z+Math.cos(an)*b.home;b.tx=b.x;b.tz=b.z;b.y=0;b.st='peck';b.t=1}}
    else if(b.st==='peck'){b.t-=dt;if(b.t<0){if(RB()<.3){b.st='hop';b.t=.5;const an=RB()*6.28,s=.6+RB()*1.4;b.tx=b.x+Math.sin(an)*s;b.tz=b.z+Math.cos(an)*s;
        if(Math.hypot(b.tx-C0.x,b.tz-C0.z)<5.2||Math.hypot(b.tx-C0.x,b.tz-C0.z)>13.5){b.tx=b.x;b.tz=b.z}}else b.t=.8+RB()*2.2}}
    else if(b.st==='hop'){const k=Math.min(1,dt*3);b.x+=(b.tx-b.x)*k;b.z+=(b.tz-b.z)*k;b.yaw=Math.atan2(b.tx-b.x,b.tz-b.z)||b.yaw;b.t-=dt;if(b.t<0){b.st='peck';b.t=.6+RB()*1.5}}
    const y=b.st==='fly'?hAt(b.x,b.z)+b.y:b.st==='away'?-50:hAt(b.x,b.z),bob=b.st==='peck'?Math.max(0,Math.sin(now*.012+b.k*2))*.6:0;
    g.position.set(b.x,y,b.z);g.rotation.set(bob*.5,b.yaw,0)}
}
OORT.on('frame','greenlife',glTick);
window.__GL=GL;
})();
'''
rep("OORT.on('frame','seasons',szFrame);", "OORT.on('frame','seasons',szFrame);" + GL)
