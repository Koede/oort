# adopt group: econtune (issues #25 and #68 balance pass, 3 Dec 2026). Runs inside build.py via exec (rep, s available).
# Sorts after econc.py and economy.py, and edits the lines they leave behind. Writes only this file.
# What it does:
#  1. Festival pilgrims. econc.py read OORT.festival.visitors as a head count, but festivals.js sets it as a 0.5 to 1.5 multiplier,
#     so a festival added under one pilgrim. The bonus is now festK x pop x visitors x crowd (snow x0.7), capped at festCap x pop.
#  2. Difficulty presets move the economy. QO.diff (Gentle, Standard, Hard) was saved but read by nothing. Each preset now scales
#     the two income valves (reading fees, pilgrims) and the Crown's relief line. Every preset keeps every rescue (no game over).
#  3. A quiet start. While the town is under quietPop people, festival pilgrims stay away entirely (the first hour stays slow).
# Coin still moves only through mint() and pay(); ecSum() stays conserved. No day-number triggers. No Math.random.
# Tunables live in window.__EBAL.cfg so headless soaks can sweep them without a rebuild (econ-soak.js in the PR notes).
_EBAL_JS = r"""
// ---------- adopt group: econtune (adopt/econtune.py): festival pilgrims, difficulty presets, quiet start (issues #25, #68) ----------
(function(){
 const B={cfg:{
  festK:.15,        // festival pilgrims per person per unit of festival pull (visitors x crowd); a 1.3 fair in a town of 100 adds about 20
  festCap:.5,       // never more festival pilgrims than half the town
  festSnow:.7,      // a snowed-in festival draws fewer from the valley
  quietPop:20,      // below this many people no festival crowds come (the first hour is quiet and slow)
  diff:{Gentle:{valve:1,relief:3},Standard:{valve:.9,relief:2.5},Hard:{valve:.8,relief:2}} // valve: reading fees and pilgrims; relief: days of payroll the Crown mints up to
 },_d:null};
 B.diff=function(){if(B._d)return B._d;try{if(typeof QO!=='undefined'&&QO&&B.cfg.diff[QO.diff])return QO.diff}catch(e){}return'Gentle'};
 B.setDiff=function(v){B._d=B.cfg.diff[v]?v:null;try{if(typeof QO!=='undefined'&&QO&&B.cfg.diff[v])QO.diff=v}catch(e){}return B.diff()};
 B.P=()=>B.cfg.diff[B.diff()]||B.cfg.diff.Gentle;
 B.valve=()=>B.P().valve;
 B.relief=()=>B.P().relief;
 B.fest=function(pop,env){const c=B.cfg;if(!env||!env.open||pop<c.quietPop)return 0;
  return Math.min(c.festCap*pop,Math.max(0,c.festK*pop*(+env.visitors||0)*(+env.crowd||1)*(env.snow?c.festSnow:1)))};
 window.__EBAL=B})();
"""
# 1 and 3: the festival bonus inside __ECP.count (written by econc.py)
rep("const fest=env.open?Math.min(.5*pop,Math.max(0,env.visitors*env.crowd*.5)):0;",
    "const fest=__EBAL.fest(pop,env);")
# 2: difficulty scales the pilgrim count (base and festival) ...
rep("const n=Math.max(0,Math.round(base*sea*wx*wob+fest));",
    "const n=Math.max(0,Math.round((base*sea*wx*wob+fest)*__EBAL.valve()));")
# ... the reading fees from the lowlands ...
rep("fee=Math.round(EC_FEE*pop*flowF()*DR);mint(EC.chest,",
    "fee=Math.round(EC_FEE*pop*flowF()*DR*__EBAL.valve());mint(EC.chest,")
# ... and how low the Chest may fall before the Crown mints relief (still always minted: never lose)
rep("if(EC.chest.v<3*pr)mint(EC.chest,Math.min(3*pr-EC.chest.v,ecSum()*.01),'Relief minted by the Crown');",
    "{const rl=__EBAL.relief()*pr;if(EC.chest.v<rl)mint(EC.chest,Math.min(rl-EC.chest.v,ecSum()*.01),'Relief minted by the Crown')}")
rep("function ecTick(){",_EBAL_JS+"\nfunction ecTick(){")
