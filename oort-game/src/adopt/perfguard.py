# adopt group: perfguard (modules/perfguard.js). Soft population/lot cap plus automatic detail scaling. See modules/perfguard.ADOPT.md.
# Runs inside build.py via exec (rep, s available). The module is wrapped in an IIFE here so none of its helper names (PG, pgStep ...) become globals.
# Only global added: window.OORT_PG (pgstep exposed as OORT_PG.step). No money moves, so nothing goes through pay().
_PGJ=open('/mnt/project-files/oort-game/modules/perfguard.js',encoding='utf8').read()
assert _PGJ.count("window.OORT_PG={PG,")==1
_PGJ=_PGJ.replace("window.OORT_PG={PG,","window.OORT_PG={PG,step:pgStep,")
_PGB="\n// ---------- adopt group: perfguard (perfguard.js) ----------\n(function(){try{\n"+_PGJ+"\n}catch(e){console.warn('perfguard adopt',e)}})();\n"
# 1. inline just before the LAST city-seed marker (startLot is called by seeding)
_m='// ---------- seed the city ----------';_i=s.rindex(_m);s=s[:_i]+_PGB+s[_i:]
# 2. dawn arrivals: the 320 ceilings become the guard's cap (people are never removed), and each arrival passes the seeded gate
rep("&&pop<320&&","&&pop<(window.OORT_PG?OORT_PG.popCap():320)&&")
rep("agents.length<Math.min(320,b);k--)hmArrive()}","agents.length<Math.min(window.OORT_PG?OORT_PG.popCap():320,b);k--)if(!window.OORT_PG||OORT_PG.arrive(k))hmArrive()}")
# 3. new free-standing lots thin out past the soft cap; fixed sites (at given) and the foundational lodge roll always go through
rep("function startLot(quiet,kind,at){","function startLot(quiet,kind,at){if(!at&&window.OORT_PG&&!(window.FOUND&&FOUND.busy)&&!OORT_PG.lotOK())return null;")
# 4. detail scaling steps once per frame, after lodTick (OORT.on frame events carry no dt)
rep("lodTick();qrTick();","lodTick();if(window.OORT_PG)OORT_PG.step(dt);qrTick();")
# 5. QA handle
rep("window.__oort={","window.__oort={PG:(window.OORT_PG&&OORT_PG.PG),")
