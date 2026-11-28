# wire-r1: review R1 fixes H1 (day length) and M2 (divination hooks)

No existing file in src/, modules/ or oort-engine/ is edited. One new file (`wire-r1.js`) plus five `rep` lines in `src/build.py`.
Tested headless in a scratch copy (Playwright, no page errors).

## Where the lines go in build.py

1. **Engine clock** (H1). Right after the line that inlines `oort-engine/dist/oort-engine.js` and before `rep("function sim(dt)...`:

```python
rep("c.save = () => ({ v: 1, base, steps, TICK });","c.setDay = (s) => { s = +s; if (!(s > 0) || s === DAY) return; base = T; steps = 0; DAY = s; c.DAY = s; };\n    c.save = () => ({ v: 1, base: T, steps: 0, TICK });")  # wire-r1 H1: mutable day, rebased like step()
```
`DAY` is already a closure variable that `step()` and `load()` read, so `setDay` only rebases (`base=T, steps=0`, the same thing `step()` does when `dt !== TICK`). `save` now stores `base:T, steps:0` so a saved clock does not depend on the day length it was saved under.

2. **The wire file and three hooks.** Last four reps, just before the final `open('kingdom-of-oort.html','w')` (after the divine2 workMul rep):

```python
rep("\n// foundational roll\n","\n"+open('wire-r1.js',encoding='utf8').read()+"\n// foundational roll\n")  # wire-r1: H1 stgApply->setDay, M2 weather tilt
rep("gnStore(6);a.carry.visible=false","gnStore(window.__r1H6?window.__r1H6():6);a.carry.visible=false")  # M2 harvestMul (grain.js farmer haul)
rep("*(window.__divWM?window.__divWM():1)*(hungry?.6:1))","*(window.__divWM?window.__divWM():1)*(window.__r1BM?window.__r1BM():1)*(hungry?.6:1))")  # M2 buildMul (town step mul)
rep("p.grow+dt/230*","p.grow+dt/230*(480/DAY)*")  # bonus: base.html field growth was per real second; now per game day
```
The inline anchor is `// foundational roll` (found.js marker) because `// ---------- seed the city ----------` now matches 3 times. The file must come after settings.js, divine.js and weather.js (it does).

## What it does

- **H1.** `stgApply` is wrapped: after settings sets the game `DAY`, `OORT.clock.setDay(DAY)` makes the engine day the same length. Grain (`dt/DAY`), smith (`DAY*.68/3`), smith2 (`DAY/24/4`) and qol catch-up (`away/DAY`, `runSliced(days*DAY)`) read the same number as the clock, so all stay in game time. Settings calls `stgApply` on first frame, so a stored 960 applies at start.
- **M2 weather.** At every dawn, `WX.C.WET[i]` and the storm weight are scaled by (omen-weighted Rain/Storm weight from `DIV.weather()`) / (neutral weight), clamped to 0.8..1.25 (rain) and 0.8..1.5 (storm), then the plan cache is cleared. Rolls stay a hash of seed, day and try.
- **M2 harvest.** Farmer haul = `6 * DIV.harvestMul()` sacks, the fraction carried to the next haul (no sacks lost on average). Range is +/-5 percent (the DIV cap).
- **M2 build.** `DIV.buildMul()` multiplies the step `mul` (placing time is divided by it), +/-5 percent.
- Not wired (not asked): `DIV.gateOpen`, `DIV.scaffoldAccident`.

## Measured (scratch build, headless)
- Sim seconds per game day change: 240 -> 240.0, 480 -> 480.0, 960 -> 959.9, 1920 -> 1920.0.
- Grain, milled sacks per game day (quern, 3 game days): 7.33 at 240, 480 and 960.
- Page errors: none.
