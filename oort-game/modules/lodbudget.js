// lodbudget.js (F2, 27 Nov 2026): keep the draw-call budget when a crowd stands close.
// lodTick turns every townsperson inside R1 metres (32, or 20 in low spec) into a full figure of about 10 meshes and 19 scene
// objects, and everyone beyond into one instanced cylinder. In a crowded plaza that is the whole frame: 100 people inside 32 m
// cost 585 draw calls and 1.7M triangles, 200 cost 1,343 calls and 2.7M (both over the 400 call and 2.5M triangle budgets).
// This makes R1 shrink while the last frame was over budget and grow back when there is room. It never goes above the old value,
// so a quiet street looks exactly as before. Pure view: the sim is untouched.
// Injected anywhere in the main script. ADOPT: in lodTick replace `R1=QO.low?20:32` with `R1=lbR1()` (exact string, once).
const LB={calls:340,tris:2.0e6,r:32,min:9,t:0,ok:0};
function lbR1(){const mx=QO.low?20:32,now=performance.now(),dt=Math.min(.25,Math.max(0,(now-LB.t)/1000));LB.t=now;if(LB.r>mx)LB.r=mx;
 const i=R.info.render,p=Math.max(i.calls/LB.calls,i.triangles/LB.tris);
 if(p>1)LB.r*=Math.exp(-.9*dt*Math.min(2,p));else if(p<.85)LB.r*=Math.exp(.3*dt);
 LB.r=Math.min(mx,Math.max(LB.min,LB.r));return LB.r}
