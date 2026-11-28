# crewpace.js: crew speed and carrier loads (ADOPT notes)

27 Nov 2026. Forest: builders need stone and beams brought by visible carriers, so supply chains matter, and bigger crews finish faster.

**What it does**
- **Crew speed.** Each builder's placing time is divided by `CP.mul(n)`, where n is the number of builders working that site (not resting, not airborne). One builder is 1.0, each extra adds 15%, capped at four (a full crew of four is 1.45). `CP.on=false` restores the old pace.
- **Carrier loads.** A builder's trip to the yard is sized by `CP.load`: a handcart holds 60 stone or 8 beams (the porter sizes in carry.js), never more than the site needs or the yard holds. Before, a builder fetched 96 stone or 12 beams in one go, with no visible limit.

**Test (no browser needed):** `node crewpace.test.js` (prints "all tests passed").

## Adopt (core build thread only): two reps in src/build.py

Inline the module the same way as wire-r1.js (it must sit before the game's first use, so put it at the foundational-roll anchor), and apply the two reps. In src/build.py, after the existing wire-r1 line:

```python
rep("\n// foundational roll\n","\n"+open('/mnt/project-files/oort-game/modules/crewpace.js',encoding='utf8').read()+"\n// foundational roll\n")  # crewpace module
rep("a.t=(p.ph===2?.36:p.ph===4?.45:1)/(mul*", "a.t=(p.ph===2?.36:p.ph===4?.45:1)/(window.__CPM?window.__CPM(a.lot):1)/(mul*")  # crewpace: crew speed
rep("n=Math.min(k==='ashlar'?96:12,ST[k]|0,L[q])", "n=window.CP?CP.load(k,L[q],ST[k]):Math.min(k==='ashlar'?96:12,ST[k]|0,L[q])")  # crewpace: handcart loads
```

**Note on the first rep:** it divides the placing time by the crew factor, so the speed-up is per builder and per piece. Run `qa/carry-test.js` (40 game days, seeds 1-4) before and after to measure the effect; expect buildings finished to rise with a full crew and stone trips to fall. If the pace is too fast, lower `CP.perExtra` in this module, not in build.py.

## Not covered yet (say so if asked)
- Porters do not haul to sites yet. The carrier load is a builder trip (the existing `fetch` state), so the visible handcart comes from carry.js, not a new porter route. A porter-to-site job is the next step; it needs a new state in `jTick` and is the core thread's call.
- Save format unchanged (no new fields).
