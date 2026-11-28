# adopt group: tolls (modules/tolls.js) plus midpoint prices for one playtest. Thread "Adopt tolls and midpoint prices", 27 Nov 2026.
# Runs inside build.py via exec (rep, s available). tolls.js is inlined just before OORT.init (after econ.js, fiscal.js, caravans.js, court.js, villages exist).
# Money moves only through econ pay(): TOLLS.sale and TOLLS.crossing call it, nothing writes a purse. Save section 'tolls' (order 53) and dawn 'tolls' (order 53) register themselves in tolls.js.
# Helper names live in IIFEs; the only global added is TOLLS (const, from tolls.js).
_TL_DIR='/mnt/project-files/oort-game/modules/'
_TL_JS=open(_TL_DIR+'tolls.js',encoding='utf8').read()
_TL_BLOCK=("\n// ---------- adopt group: tolls (tolls.js) ----------\n"+_TL_JS+"\n"+r"""(function(){try{
  const T=window.TOLLS||TOLLS;if(!T)return;
  // econ.js state is lexical, so hand TOLLS its purses and pay() here (every coin move still goes through econ pay())
  T.ENV.pay=(f,t,td,why)=>pay(f,t,td,why,0);T.ENV.chest=()=>EC&&EC.chest;T.ENV.player=()=>EC&&EC.player;T.ENV.seed=()=>WORLD_SEED;
  // court level follows the Court's mode (court.js emits court.tidewrack {mode} whenever it applies one); start from the current mode
  if(typeof COURT!=='undefined'&&COURT.mode)T.courtMode(COURT.mode());
  if(window.OORT&&OORT.sub)OORT.sub('court.tidewrack',e=>{try{if(e&&e.mode)T.courtMode(e.mode)}catch(_){}});
  // villagers: each village purse pays the road toll once a dawn through crossing() (pay() inside, caps at what the purse holds, waives the rest, never blocks)
  if(window.OORT&&OORT.on)OORT.on('dawn','tolls.villages',()=>{try{if(typeof VIL==='undefined'||!VIL.list||typeof EC==='undefined'||!EC||!EC.shops)return;
    for(const v of VIL.list){const p=EC.shops['VIL-'+v.id];if(p)T.crossing(p,'road.'+v.id)}}catch(_){}},{order:54});
  window.TOLLS=T;  // lexical const is not a window property; expose it for the console and qa/tolls-adopt.js
}catch(e){console.warn('tolls adopt',e)}})();
""")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",_TL_BLOCK+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
# market fee: NPC shop spending and the player's own buys both go through TOLLS.sale (same pay() move, then the seller's fee to the Crown Chest)
rep("if(s>DR)pay(a,pick(shops),s)","if(s>DR)TOLLS.sale(a,pick(shops),s,'')")
rep("pay(EC.player,EC.shops[S.id],p,g);INV[g]=(INV[g]||0)+1;","TOLLS.sale(EC.player,EC.shops[S.id],p,g,S.id);INV[g]=(INV[g]||0)+1;")
# ledger line
rep("bread ${fmtC(EC.P.loaf*DR)}.`+(EC.led.length","bread ${fmtC(EC.P.loaf*DR)}.`+(typeof TOLLS!=='undefined'?' '+TOLLS.ledgerLine():'')+(EC.led.length")
# midpoint prices for ONE playtest (revert: set _TL_MID=False). Code vs spec: plank 0.5 vs 4 -> 2.25, stone 0.3 vs 2 -> 1.15 (dr per unit).
_TL_MID=True
if _TL_MID:
    rep("const BASEP={loaf:1,brick:.3,beam:.5,rough:.6,oil:3};","const BASEP={loaf:1,brick:1.15,beam:2.25,rough:.6,oil:3};")  # playtest midpoint (was brick .3, beam .5; spec 2 and 4)
    rep("cut_stone:2,cypress_plank:4,","cut_stone:1.15,cypress_plank:2.25,")                       # caravans.js BASE, same midpoints (spec values were 2 and 4)
    rep("BASE={loaf:1,ashlar:.3,","BASE={loaf:1,ashlar:1.15,")
    rep("P:{loaf:1,brick:.3,beam:.5}","P:{loaf:1,brick:1.15,beam:2.25}")  # EC.P start values, so the playtest starts at the midpoint instead of drifting there
