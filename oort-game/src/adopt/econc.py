# adopt group: econc (issues #24 and #25, 3 Dec 2026). Runs inside build.py via exec (rep, s available).
# Writes only this file. Helpers sit in one IIFE exposed as window.__ECP. Randomness is FNV hash of WORLD_SEED + stable keys
# (day, visitor index), never Math.random. Coin still moves only through mint() and pay(), so ecSum() stays conserved.
# Needs: econ.js (EC, payday, mint), festivals.js (OORT.festival), weather.js (OORT.weather), omen/step from the build.
# Depends on adopt/economy.py only through the ledger line (no overlap with its anchors). Touches no price table.
_ECP_JS = r"""
// ---------- adopt group: econc (adopt/econc.py): pilgrims react to weather, season and festivals (issue #25) ----------
(function(){
 const SEASON_OF=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'];
 const SEASON_MUL={spring:1,summer:.9,autumn:1.1,winter:.6};
 const hash=(...p)=>{let x=(2166136261^((typeof WORLD_SEED!=='undefined'?WORLD_SEED:1)|0))>>>0;const t=p.join('|');for(let i=0;i<t.length;i++){x^=t.charCodeAt(i);x=Math.imul(x,16777619)>>>0}
  x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;x=Math.imul(x,3266489917)>>>0;x^=x>>>16;return(x>>>0)/4294967296};
 const P={why:'',n:0,base:0,cur:null};
 // the sky and the calendar today: weather from OORT.weather, season from the festival calendar, festival from OORT.festival
 P.env=function(){const W=(typeof OORT!=='undefined'&&OORT.weather)||{},F=(typeof OORT!=='undefined'&&OORT.festival)||{};
  const mo=W.month==null?4:W.month|0,season=F.season||SEASON_OF[mo%12]||'spring';
  return{season,snow:!!W.snow,rain:+W.rain||0,open:!!F.open,visitors:+F.visitors||0,crowd:+F.crowd||1,festName:(F.cur&&F.cur.name)||'',mode:F.mode||''}};
 // how many pilgrims come today: the same base as before (omen and built size), then season, weather and festival; a seeded 10 percent wobble per day
 P.count=function(pop){const env=P.env();
  const om=(typeof omen!=='undefined'&&typeof step==='function')?step(omen.f):1,omenMul=om===0?.8:om===3?.7:1;
  const b=typeof built==='number'?built:0,base=.15*pop*omenMul*(1+Math.min(30,.08*b)/40);
  const sea=SEASON_MUL[env.season]||1,wx=env.snow?.45:env.rain>.6?.7:env.rain>.2?.9:1;
  const fest=env.open&&env.mode!=='quiet'?Math.min(.5*pop,Math.max(0,.15*pop*env.visitors*env.crowd)):0;   // festival visit is a multiplier (0.5 to 1.4), not a head count: a gathering adds about one extra day's pilgrims
  const wob=.9+.2*hash('pil',day,'n');
  const n=Math.max(0,Math.round(base*sea*wx*wob+fest));
  const why=[];if(wx<1)why.push(env.snow?'snow kept some away':'rain kept some away');if(sea<1)why.push('winter is quiet');if(sea>1)why.push('the '+env.season+' pilgrimage');if(fest>0)why.push('the '+(env.festName||'festival')+' drew extra visitors');
  P.why=why.join(', ');P.n=n;P.base=+base.toFixed(1);P.cur=env;return n};
 // what each pilgrim spends at a stall: 70 to 130 percent of the usual 15 drip, less in snow; the stall is picked by hash too
 P.spend=function(i){const env=P.env();return(.7+.6*hash('pil',day,'s',i))*(env.snow?.8:1)};
 P.shop=function(i,k){return k>0?Math.min(k-1,Math.floor(hash('pil',day,'shop',i)*k)):0};
 P.line=function(){return P.why};
 window.__ECP=P})();
"""
# pilgrims: count and spending come from __ECP (seeded, weather and festival aware) instead of a plain count and Math.random
rep("const pil=Math.round(.15*pop*(step(omen.f)===0?.8:step(omen.f)===3?.7:1)*(1+Math.min(30,.08*built)/40));",
    "const pil=__ECP.count(pop);")
rep("for(let i=0;i<pil;i++)mint(pick(shops),15*DR*(.7+Math.random()*.6),'');EC.pil=pil;",
    "for(let i=0;i<pil&&shops.length;i++)mint(shops[__ECP.shop(i,shops.length)],15*DR*__ECP.spend(i),'');EC.pil=pil;EC.pilWhy=__ECP.line();")
rep("EC.last={wages,fees,tithe,rent,alms,pil};","EC.last={wages,fees,tithe,rent,alms,pil,pilWhy:EC.pilWhy};")
rep("${l.pil||0} pilgrims. Bricks","${l.pil||0} pilgrims${l.pilWhy?' ('+l.pilWhy+')':''}. Bricks")
# the helper block sits right before the day tick (ecTick), after payday
rep("function ecTick(){",_ECP_JS+"\nfunction ecTick(){")

# issue #24 (cypress plank and cut stone prices) is NOT changed here: adopt/tolls.py already sets the playtest midpoints
# (beam 2.25, brick 1.15) per Forest's 27 Nov QoL decision. Spec 4 and 2 vs midpoint is a decision for Forest (decision card).
