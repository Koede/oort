# adopt group: carts (modules/carts.js). Fast travel by cart between stops the player has seen. Forest 27 Nov: no teleport.
# Runs in build.py via exec (rep, s available). Inlined just before the LAST "seed the city" marker, so after econ, caravans, fishing (FI), toasts and cause.
# Keys: T is the time-speed key (setSpd), so the picker opens on C (cfg.openCode). The gamepad Y is the ledger in pads.js, so the pad open is OFF (cfg.padOpen=null);
# keyboard, mouse and touch-free. Save section 'carts' (order 84) and the frame hook 'carts' (order 85) are registered by the module itself.
# Money: only through econ pay() (player purse to the Crown Chest). The clock moves through OORT.clock.setT (days), never a day number read.
# All helper names stay inside the module IIFE; this block adds only an IIFE of its own and uses no new top-level names beyond CARTS.
_CA_DIR='/mnt/project-files/oort-game/modules/'
_CA_JS=open(_CA_DIR+'carts.js',encoding='utf8').read()
def _ca_sub(a,b):
    global _CA_JS
    assert _CA_JS.count(a)==1,('carts anchor',a,_CA_JS.count(a))
    _CA_JS=_CA_JS.replace(a,b)
# 1. key remap: T -> configurable code (default KeyC); not while inside a building
_ca_sub(" maxRideM:2200 "," openCode:'KeyC',            // T is the time-speed key in the game; C is free\n padOpen:null,                  // gamepad button to open (Y is the ledger in pads.js, so off); set a button index to enable\n maxRideM:2200 ")
_ca_sub("if(e.code==='KeyT'&&!S.riding&&","if(e.code===cfg.openCode&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!S.riding&&!(G.__EN&&G.__EN.state&&G.__EN.state!=='out')&&")
# 2. pad: open edge only when cfg.padOpen is a button index
_ca_sub("const st={up:on(12)||ay<-.6,down:on(13)||ay>.6,a:on(0),b:on(1),y:on(3)};","const st={up:on(12)||ay<-.6,down:on(13)||ay>.6,a:on(0),b:on(1),y:cfg.padOpen!=null&&on(cfg.padOpen)};")
_CA_BLOCK=("\n// ---------- adopt group: carts (carts.js) ----------\n"+_CA_JS+"""
(function(){try{
  const _q=[{id:'q-plaza',name:'the Market Plaza',x:0,z:-60},{id:'q-greenledge',name:'Greenledge',x:11.5,z:-3.6},{id:'q-castle',name:'the Castle Shelf',x:SHELF.cx,z:SHELF.cz+SHELF.az+6}];
  Object.assign(CARTS.ENV,{
    seed:()=>WORLD_SEED,
    quarters:()=>_q,
    quay:()=>(typeof FI!=='undefined'&&FI.quay)?{x:0,z:16}:null,
    villages:()=>(typeof VIL!=='undefined'&&VIL.markers)?VIL.markers():[],
    caravanAt:st=>{try{const c=CAR.S().cur;return !!c&&c.arrived&&((st.kind==='quay'&&c.kind==='ship')||(st.kind!=='quay'&&c.kind!=='ship'&&st.id==='q-plaza'))}catch(e){return false}},
    playerXZ:()=>({x:PL.x,z:PL.z}),
    place:(x,z)=>{PL.x=x;PL.z=z;PL.y=hAt(x,z)+.4;PL.vy=0},
    advance:m=>{OORT.clock.setT(OORT.clock.T+m/1440)},
    groundY:(x,z)=>hAt(x,z),
    THREE:THREE,scene:scene
  });
}catch(e){console.warn('carts adopt',e)}})();
""")
_ca_i=s.rindex("// ---------- seed the city ----------")
s=s[:_ca_i]+_CA_BLOCK+s[_ca_i:]
