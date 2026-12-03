# adopt group: simfix (GitHub issues #6, #7, #17, #26; 3 Dec 2026). Runs inside build.py via exec (rep, s available).
# Writes only this file. Every rep anchor must match exactly once in the built page; build.py asserts that.
#
# #6 routine ids after a resume: routines.js resyncs S.ids to max(rtid)+1 on save.resumed (was lazy: only on the first new person).
rep("window.__RT=RT}", "window.__RT=RT;if(typeof OORT!=='undefined'&&OORT.sub)OORT.sub('save.resumed',()=>RT.resync())}")
# QA hooks (read-only getters on window.__oort; the game itself never reads them): smithy state, path budget, arrivals, for qa/probes
rep("window.__oort={PG:", "window.__oort={get SX(){return SX},get PQ(){return PQ},hmArrive:()=>hmArrive(),PG:")
# Guard: wsChip (sim-side sparks) ran before the first frame had created WS (wsTick makes it), so a sim step with paving could throw. Found by the smithy probe.
rep("function wsChip(x,y,z,col,n,up){if(QO&&QO.low)return;", "function wsChip(x,y,z,col,n,up){if(!WS||QO&&QO.low)return;")
