# porters.js: how many site porters, and when to hire one (ADOPT notes)

27 Nov 2026. Forest: visible carriers bring stone and beams to the sites.

**What already exists in base (checked against src/base.html):** a porter's job loop (`jTick`, the `load` and `bring` states) takes a handcart from a yard, walks it to a site, drops it into the site stock, then loiters at the yard. carry.py sizes the cart at 60 stone or 8 beams. Builders' own yard trips are also 60/8 now (crewpace.js). So the haul is already visible; this module adds the hiring and the cap, and crewpace.js adds the crew speed.

**What this module does**
- `PT.short(lots, ST)`: how many deliveries are waiting (a site short of stone while the yard has stone; the same for beams).
- `PT.want(short)`: half a porter per waiting delivery, at least two while anything is waited on, at most ten (`PT.max`).
- `PT.canSpawn(have, want, pop)`: hire only while there are fewer porters than wanted AND the town has fewer than 300 people (`PT.soft`, the performance soft cap).
- `PT.spawn()`: the one side effect. Hires one porter at the mason's yard. Called once a day.

**Test:** `node porters.test.js` (prints "all tests passed").

## Adopt (core build thread only): hook list for src/build.py

1. Inline the module before the foundational roll, like crewpace.js:
```python
rep("\n// foundational roll\n","\n"+open('/mnt/project-files/oort-game/modules/porters.js',encoding='utf8').read()+"\n// foundational roll\n")  # porters: hiring and soft cap
```
2. Call it once a day. Anchor `function dawn(){` occurs once in base:
```python
rep("function dawn(){","function dawn(){if(window.PT)PT.spawn();")  # porters: one hire per day when short
```

Two lines in total, plus the crewpace.js lines from crewpace.ADOPT.md. No save section (porters are ordinary agents; their job is saved with the person).

## Not covered yet
- Porters do not check who is on break. The routines module (routines2.js) already takes porters off the job for lunch and sleep, so a porter who is resting is not counted out of `want`; that can leave a short site waiting a little longer. Tune if the playtest shows it.
- The haul still uses base's own yard choice (`jTick`). Changing the choice rule is a core-thread decision; `PT.pick` is the pure copy of it for tests.
