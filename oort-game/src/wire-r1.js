// ---------- wire-r1: review R1 fixes H1 (day length) and M2 (divination hooks). Inlined after found.js, before "seed the city". ----------
// Needs the build-time engine rep (clock.setDay, see wire-r1.ADOPT.md). No module is edited; stgApply is wrapped, the rest is read through window handles.
const R1={dayTo:0};
// ---- H1: the Settings day length drives the engine clock. The game DAY and OORT.clock.DAY are the same number again, so grain (dt/DAY),
// smith timers (DAY*.68/3), smith2 (DAY/24/4) and qol catch-up (away/DAY, runSliced(days*DAY)) all stay in GAME time. ----
function r1SyncDay(){try{const d=+DAY;if(d>0&&OORT.clock&&OORT.clock.setDay)OORT.clock.setDay(d)}catch(e){}}
if(typeof stgApply==='function'){const o=stgApply;stgApply=function(){const r=o.apply(this,arguments);r1SyncDay();return r}}
r1SyncDay();
// ---- M2a: DIV.weather(table) tilts weather.js's roll. WX.C.WET (chance a day is wet) and the storm weight are scaled by the ratio of the
// omen-weighted Rain/Storm weight to the neutral one, clamped small. Re-rolled at dawn; every roll stays a pure hash of seed, day and try. ----
const R1W={wet:null,storm:null,rr:1,rs:1};
function r1Weather(){try{if(typeof DIV==='undefined'||typeof WX==='undefined'||!WX.C)return;
 if(!R1W.wet){R1W.wet=WX.C.WET.slice();R1W.storm=WX.C.PEAK[2][2]}
 const m=DIV.mods(0),w=DIV.weather(),b=DIV.weatherWeights(DIV.WX_BASE[m.step||0],null),cl=(v,a,z)=>Math.max(a,Math.min(z,v));
 const rr=cl(b.Rain>0?w.Rain/b.Rain:1,.8,1.25),rs=cl(b.Storm>0?w.Storm/b.Storm:1,.8,1.5);
 if(Math.abs(rr-R1W.rr)<1e-6&&Math.abs(rs-R1W.rs)<1e-6)return;
 R1W.rr=rr;R1W.rs=rs;for(let i=0;i<12;i++)WX.C.WET[i]=R1W.wet[i]*rr;WX.C.PEAK[2][2]=R1W.storm*rs;WX.S.cache.clear()}catch(e){}}
OORT.on('dawn','r1-weather',r1Weather);
// ---- M2b: DIV.harvestMul() on grain yield: a farmer's haul is 6 sacks times the multiplier, the fraction carried to the next haul (no sack lost or made) ----
let R1c=0;
window.__r1H6=()=>{try{const x=6*DIV.harvestMul()*((window.__SETB&&__SETB.mods?__SETB.mods().yield:1)||1)+R1c,n=Math.max(0,Math.floor(x+1e-9));R1c=x-n;return n}catch(e){return 6}};
// ---- M2c: DIV.buildMul() on the town step mul (placing time is divided by it) ----
window.__r1BM=()=>{try{const v=DIV.buildMul();return v>0?v:1}catch(e){return 1}};
