> 27 Nov 2026: the hoist itself was rebuilt as modules/dockhoist.js (see dockhoist.ADOPT.md). cliffhoist.js now keeps only the stair walkers and a compat CH facade. The hoist sections below are historical.

# cliffhoist: adoption note (river access and stairs thread, 26 Nov 2026)

Files: modules/cliffhoist.js (names ch*, CH, CSW) and modules/cliffhoist.py (build hook). Needs covestair.js (csH). Exec cliffhoist.py right after covestair.py.

## Cliff Hoist (fishing.md LG09)
Timber jetty off the promenade lip (x 9.4..12.6, z -1.4..5, y 0), a winch frame with drum and crank wheel, a platform riding x 9.8..12.2, z 5..7.4 between y 0 and -11, foot landing (x 9.4..12.6, z 7.4..14, y -11) and a catwalk (x 7..9.4, z 10..12) to the Quay pad. Shantytown thread starts its east run at x 12.6 joining the foot landing at z 13.
- While FI.quay is set the hoist hauls by itself: wait 14 s at the top, down, wait 12 s, up carrying three baskets.
- The player rides it: E on the jetty ("Step onto the hoist") or on the landing; the platform is a real walk surface (chGround), 1.5 m/s.
## Daily stair walkers (CSW)
Up to 8 instanced fishers (4 while the Quay stands) walk down the Cove Stair from 5.2 h (descent about 2 h), stay on the pad, and climb back from 17.3 h. Positions come from the game hour, so they stay right at any time speed. CSW.extra=()=>n adds more (Tidewrack folk; the shantytown thread will set it). Figures are 3 instanced meshes.
## Wiring
cliffhoist.py: inlines the module before OORT.init and calls chInit(), chFrame(dt) after qlFps, and chains chGround into ground() after `if(HF)HF(x,z,t);`. Note: covestair.py now chains the same way (it broke when twGround landed on that line; the old pattern "qhGround(x,z,y,t);return b}" no longer matched).
## Tests / shots
qa/cliffhoist-ride.js (walk to jetty, press E, ride to the bottom); shots/cliffhoist/.
## Not done
Hoist does not yet carry the carry-thread baskets for real; the baskets are decoration. NPC fishers are figures, not agents.
