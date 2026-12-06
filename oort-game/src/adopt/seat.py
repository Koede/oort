# adopt group: seat (issue #46 builder re-seat). Runs AFTER people.py and pathing.py (sorted order). Only string replacements on the built page.
# No rnd(), no Math.random, no save data. New names are prefixed wkS. Builders pick a door spot that is free (walkable and nobody within
# 1 m, nobody else heading there), and when the last waypoint stays blocked, or they stand overlapped while waiting, they take the NEXT
# seeded post key instead of dropping the path where they stand. Emergent rules kept: no jitter, spots spread round the workplace.
_SEAT_JS = r"""
// ---- #46 re-seat: free door spot, next key on block ----
const WKS={tries:6,gap:1.0,wait:1.5,max:5,st:{seats:0,reseats:0,gaveup:0}};
function wkSFree(a,x,z){for(const q of agents){if(q===a||q.y<-2)continue;if(Math.hypot(q.x-x,q.z-z)<WKS.gap)return false;if(q.wkT&&q.lot===a.lot&&Math.hypot(q.wkT[0]-x,q.wkT[1]-z)<WKS.gap)return false}return true}
function wkSeat(a,x,z,R,k0){const L=a.lot;let first=null;
 for(let t=0;t<WKS.tries;t++){const key=(k0||0)+t,p=PATHW.post(a,x,z,.6,R,key+1,wnOK);if(!first)first=p;if(wnOK(p[0],p[1])&&wkSFree(a,p[0],p[1])){a.wkK=key;a.wkT=p;return p}}
 a.wkT=first;return first}
function wkReseat(a){if(a.job||!a.lot||a.air||a.on||!a.wkT||(a.wkN|0)>=WKS.max||a.path.length!==1||Math.hypot(a.path[0][0]-a.wkT[0],a.path[0][1]-a.wkT[1])>.05)return false;const L=a.lot;
 a.wkN=(a.wkN|0)+1;const p=wkSeat(a,L.sx,L.sz+1.2,1.6+.3*Math.max(0,L.builders.length-3)+.5*a.wkN,(a.wkK|0)+1);WKS.st.reseats++;a.path=[p];PATHW.resetBlock(a);return true}
function wkIdle(a,dt){if(a.job||!a.lot||a.air||a.on||a.st==='rest'&&false)return;if(a.st!=='back'&&a.st!=='rest'&&a.st!=='idle')return;
 a.wkW=(a.wkW||0)+dt;if(a.wkW<WKS.wait)return;a.wkW=0;
 for(const q of agents){if(q===a||q.y<-2||q.path.length||Math.hypot(q.x-a.x,q.z-a.z)>WKS.gap)continue;if((a.wid||0)>(q.wid||0)){wkReseat(a);return}}}
"""
rep("function wkPt(a,x,z,R){return PATHW.post(a,x,z,.6,R,0,wnOK)}", _SEAT_JS+"function wkPt(a,x,z,R){a.wkN=0;return wkSeat(a,x,z,R+.3*Math.max(0,(a.lot?a.lot.builders.length:0)-3),0)}")
rep("function pwBlk(a){if(a.path.length===1&&a.pwB>1.2){a.path.shift();",
    "function pwBlk(a){if(a.path.length===1&&a.pwB>1.2){if(wkReseat(a))return;a.path.shift();")
rep("function bTick(a,dt){if(a.path.length)return;let L=a.lot;", "function bTick(a,dt){if(a.path.length)return;let L=a.lot;wkIdle(a,dt);if(a.path.length)return;")
