// econ-fix.js (A3, 27 Nov 2026). Stops the bread stockpile (6,432 loaves on day 51 with 44 people in the audit build).
// Cause: the bay cap hmFull() checks `J==='baker'&&s==='go'`, but a baker's states are tomill / tobake / bake and never 'go',
// so the cap never fired. One baker bakes 60 loaves a cycle, the mill makes flour on its own, the town eats one loaf a head, and the
// loaves pile up (about +130 a day from day 2). Farmers stop at wheat+flour>40+pop*2, but the baker eats that flour faster than they reap it.
// Fix: the baker checks the cap at the one point where it can wait without losing anything, the mill door (state tomill), and also in
// any idle state. No flour is taken while the racks hold EF.days days of bread. Wraps hmFull only; needs no edit to src/.
// Inline just before the `// ---------- seed the city ----------` marker (last occurrence), like grain.js. Safe with or without grain.js
// (grain.js gnBaker has its own 5 day cap; this one agrees with it).
var EF={days:6,min:60};                                    // racks hold this many days of bread; never fewer than `min` loaves
hmFull=(f=>function(a){
 if(a.job==='baker'&&a.st!=='tobake'&&a.st!=='bake')return ST.bread>=Math.max(EF.min,agents.length*EF.days);
 return f(a)})(hmFull);

// ---- housing credit (A3, needs the two one-line core edits in econ-fix.ADOPT.md) ----
// Arrivals were capped at 8 + 4 per FINISHED building. One big civic site (the Seers' Lodge) holds every builder for 15 days, so pop sat at
// the cap with "waiting for homes" even though roofs were going up. A site that is at least EF.half built now counts as a home.
// Headless 51-day run, seed 20261126: pop 40-44 -> 48, no stall over 4 days. Builders are still the limit, which keeps the slow organic pace.
EF.half=.5;
EF.bl=function(){let n=built;for(const L of lots)if(L.active&&!L.done&&L.ps&&L.ps.length&&L.n/L.ps.length>=EF.half)n++;return n};
