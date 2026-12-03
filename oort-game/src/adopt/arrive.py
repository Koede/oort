# adopt group: arrive (GitHub issue #26, crowd spread; Forest chose "Spread arrivals" on 3 Dec 2026). Runs inside build.py via exec (rep, s available).
# Writes only this file. Every rep anchor must match exactly once in the built page; build.py asserts that.
#
# New arrivals (workers, the commoner and civic arrivals, the hungry-town settlers) all spawned at one spot at the Diviners' Gate,
# so 600 people stood in about nine metre cells and every walker checked about 580 neighbours each step (issue #26).
# arSpot() gives each arrival a spot on a 1.5 to 9 m ring round (73,-11), inside the plaza, skipping colliders and unwalkable ground.
# It uses an integer hash of the head count, not rnd(), so the random streams that the rest of the town uses stay as they were.
# The queen and the seers keep the gate spot, since they arrive as set pieces. Hungry-town settlers now come through hmArrive, so they are covered too.
rep("function hmArrive(){const pop=agents.length;", """function arSpot(){const k=agents.length;for(let t=0;t<12;t++){let h=Math.imul(k*12+t+1,2654435761)>>>0;h^=h>>>15;h=Math.imul(h,2246822507)>>>0;const u=(h>>>0)/4294967296;h=Math.imul(h^(h>>>13),3266489917)>>>0;const v=(h>>>0)/4294967296;
 const an=u*Math.PI*2,r=1.5+v*7.5,x=73+Math.cos(an)*r,z=-11+Math.sin(an)*r;if(!blocked(x,z)&&!solid[CJ(z)*GW+CI(x)])return[x,z]}return[73,-11]}
function hmArrive(){const pop=agents.length;""")
rep("else{const j=hmWorker();a=builder(73,-6);", "else{const j=hmWorker();a=builder(...arSpot());")
rep("const sp={scholar:1.9,merchant:2.1,artisan:2.3,common:2.2,ruler:1.6,warden:2}[cls]||2;return addAgent(person(cls),73,-6,{sp})}",
    "const sp={scholar:1.9,merchant:2.1,artisan:2.3,common:2.2,ruler:1.6,warden:2}[cls]||2;return addAgent(person(cls),...arSpot(),{sp})}")
