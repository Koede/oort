# Adopting econ-fix (A3: bread stockpile and housing-limited growth)

27 Nov 2026. One module, `modules/econ-fix/econ-fix.js`, plus two one-line edits for the core thread. Nothing in `src/` or `build.py` was touched by this thread.

## 1. Bread stockpile (module only)

Cause: `hmFull()` (src/hamlet.js:27) stops a baker with `J==='baker'&&s==='go'&&ST.bread>200+pop*12`, but a baker's states are `tomill`, `tobake`, `bake`. It is never `go`, so the cap never fired. One baker bakes 60 loaves a cycle, flour comes on its own, the town eats a loaf a head: about +130 loaves a day from day 2, 6,432 on day 51 (44 people). The farmers' cap (`wheat+flour>40+pop*2`) works, but the baker burns that flour as fast as it comes.

Fix: the module wraps `hmFull` so a baker in any state except `tobake`/`bake` waits while `ST.bread >= max(60, pop*6)`. It waits at the mill door, holding no flour, so nothing is lost. Safe with or without `grain.js` (its `gnBaker` cap is 5 days; this one agrees).

Add to build.py next to the other module lines, just before the last `// ---------- seed the city ----------`:

```python
_m='// ---------- seed the city ----------';_i=s.rindex(_m)
s=s[:_i]+open('modules/econ-fix/econ-fix.js',encoding='utf8').read()+'\n'+s[_i:]
```

Result (seed 20261126, 51 days): bread 6,432 -> 304 (about 6 days of cover), flour holds near 130, wheat near 0, nobody hungry, no page errors.

## 2. Housing credit (module plus two string edits)

Cause: arrivals stop at `8 + 4 x finished buildings` (build.py line 73 and `qlWhy0` in qol.js:38). One big civic site holds every builder (4 builders, crew 4) for 15 days, so pop sat at the cap, "waiting for homes", while roofs were rising. Builders arrive only through the same gate, so the town cannot grow out of it.

Fix: `EF.bl()` = finished buildings + active sites that are at least half built. Replace in **build.py line 73** (the arrival `rep` replacement text):

- `pop<8+built*4` -> `pop<8+EF.bl()*4`
- `b=8+built*(4+Math.min(3,built/10|0))` -> `b=8+EF.bl()*(4+Math.min(3,EF.bl()/10|0))`

and in **qol.js:38** (`qlWhy0`) the same second replacement, so the "Waiting for homes" message uses the same number.

Result: pop 40 to 44 -> 48 on day 51, the stall from day 17 to 24 is gone. Growth is still builder-limited, which keeps the slow organic first hour. `EF.half` (0.5) is the one tuning number; Forest has been asked.

## 3. Tried and dropped

A third concurrent site while beds are full (`ecMaxLots` + 1). No effect: the limit is free builders, not the site cap.

## 4. Tests

`qa/pipelines/run.js <html> 51 20261126` on scratch builds (baseline, bread fix, bread plus housing). No page errors besides the usual file:// pack fetch. The Python simulator in `econ/` does not contain the live game's bug (it caps loaves through the mill rate), so its numbers do not change; see REPORT.md section 8.
