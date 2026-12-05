# adopt group: routines3 (dynamic daily plans for the main game's townsfolk: market days, payday, evenings, lunch, rest-day outings, errands, neighbour steps).
# Runs inside build.py via exec (rep, s available). One anchor: the end of routines2's wiring block. Prefix: R3, __RT3 only. No save data, no rnd(), no Math.random.
_R3_JS=open(__import__('os').environ.get('OORT_R3_MOD','/mnt/project-files/oort-game/modules/routines3.js'),encoding='utf8').read()
rep("window.__RT2=R2}","window.__RT2=R2}\n// ---------- adopt group: routines3 (modules/routines3.js) ----------\n"+_R3_JS)
