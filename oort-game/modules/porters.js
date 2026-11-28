// ---------- site porters: how many haul stone and beams from the yards to the sites, and when a new one is hired (27 Nov, Forest: visible carriers bring materials to sites) ----------
// The haul itself already runs in base (jTick, porter 'load' then 'bring'): a porter takes a handcart from a yard (carry.py sizes it 60 stone or 8 beams),
// walks it to a site, drops it into the site stock, then loiters at the yard. This module only decides how many porters there should be and hires them.
// Pure helpers: they read numbers and return numbers. PT.spawn is the one function with a side effect (it hires one porter at the mason's yard).
var PT={on:true,perSite:.5,min:2,max:10,soft:300};
// sites waiting on a delivery: a site needs stone when it has rough room and the yard has stock, the same for beams
PT.short=function(lots,ST){let n=0;for(const L of lots)if(L.active&&!L.done){if(L.rs>=1&&ST.ashlar>=1)n++;if(L.rb>=1&&ST.beam>=1)n++}return n};
// the porters the haul needs: half a porter per waiting delivery, at least two while anything is waited on, at most PT.max
PT.want=function(short){if(!PT.on||short<=0)return 0;return Math.min(PT.max,Math.max(PT.min,Math.ceil(short*PT.perSite)))};
// hire one more only when the haul is short of porters and the town is under the soft people cap
PT.canSpawn=function(have,want,pop){return PT.on&&have<want&&pop<PT.soft};
// the same choice base makes for a porter: the site with the biggest need relative to what it already holds (r is a random source in [0,1))
PT.pick=function(lots,ST,r){let b=null,bu=0;for(const L of lots)if(L.active&&!L.done)for(const k of['ashlar','beam']){if(L[k==='ashlar'?'rs':'rb']<1||ST[k]<1)continue;const u=(.5+(r?r():.5))/(1+(k==='ashlar'?L.st:L.bm*3));if(u>bu){bu=u;b=[L,k]}}return b};
// called once a day from base's dawn: hires one porter at the mason's yard when the haul is short of hands
PT.spawn=function(){try{const porters=agents.filter(a=>a.job==='porter').length,short=PT.short(lots,ST),want=PT.want(short);
 if(!PT.canSpawn(porters,want,agents.length))return 0;const a=builder(MY.x,MY.z+4);a.job='porter';a.title='Porter';if(!fast)log(`Day ${day}: ${a.name} is hired to cart stone and beams to the sites.`);return 1}catch(e){return 0}};
