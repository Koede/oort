# adopt group: temple (Temple of the Rising Water dressed with private-pack pieces).
# No temple, shrine or church model exists in the private pack or its zips, so the procedural temple (modules/temple.js)
# stays the body. Once the temple lot is done, its steps get private-pack pieces: two rune stones flanking the approach,
# two lamps, and the chapel sign on the path side. Everything is placed relative to L.sx/L.sz (the step foot) and L.rot.
# Missing pack or missing pieces: nothing is placed (procedural fallback). Names are prefixed TD; hook is one line in pkTick.
rep("function pkTick(dt){if(!PK.ok||!PKL.ready)return;",
"""// ---- adopt group: temple dressing (private pack only) ----
var TD={done:new Set(),busy:0,t:0};
function tdTick(dt){if(!PK.ok||!PKL.ready)return;TD.t+=dt;if(TD.t<.5)return;TD.t=0;if(TD.busy)return;
 for(const L of lots){if(L.kind!=='temple'||!L.done||TD.done.has(L))continue;TD.done.add(L);tdDress(L)}}
async function tdDress(L){TD.busy++;try{
 const sd=[Math.cos(L.rot),-Math.sin(L.rot)],f=[Math.sin(L.rot),Math.cos(L.rot)],S=[L.sx,L.sz];
 const P=(a,b)=>[S[0]+sd[0]*a+f[0]*b,S[1]+sd[1]*a+f[1]*b];
 const put=async(id,h,ax,a,b,ry)=>{const w=await pkGet(id);if(!w)return;pkSize(w,h,ax);const q=P(a,b);pkAt(w,q[0],q[1],ry==null?L.rot:ry)};
 await put('forest.SM_RuneStone_02',1.8,'y',-2.6,.8);
 await put('forest.SM_RuneStone_03',1.8,'y',2.6,.8);
 await put('decor.lamp.1',1.1,'y',-1.4,1.2);
 await put('decor.lamp.1',1.1,'y',1.4,1.2);
 await put('slavic.EA03_Prop_Sign_Chapel_01',2.4,'max',5.4,-.5,L.rot+Math.PI/2);
}catch(e){window.__tdErr=String(e&&e.stack||e)}finally{TD.busy--}}
function pkTick(dt){if(!PK.ok||!PKL.ready)return;tdTick(dt);""")
# debug only, for qa/shots.js: force the temple lot to start (not reachable in normal play)
rep("function pkTick(dt){if(!PK.ok||!PKL.ready)return;tdTick(dt);",
"window.__tdDbg=function(){return{done:TD.done.size,busy:TD.busy,t:TD.t,err:window.__tdErr||null,ok:PK.ok,ready:PKL.ready}};\nwindow.__tdForce=function(){try{return startLot(true,'temple')}catch(e){return String(e)}};\nfunction pkTick(dt){if(!PK.ok||!PKL.ready)return;tdTick(dt);")
