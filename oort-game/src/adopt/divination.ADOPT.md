# ADOPT: divination (issues #19, #43)

Group file: `src/adopt/divination.py`. One rep, no module edited, no build.py edit.

## #43 Omen text in the divining pool, no back-to-back repeats (done)
- The home pool (HOUSE_13) now opens with today's Murmur omen verse: `A verse rises through the water: "<title>". <verse>`, from `FIN1.pool.extra(day)` (finish1.js). The rep sits in the `poolExtra()` hook in base.html, so the pool text is `verse + town line`. Nothing else changes.
- Checked headless: `node modules/test-divine.js`, `test-divine2.js`, `test-divine3.js` all pass. A 5000-day roll over the real `divine.js` gives 0 back-to-back omen repeats and all 16 omens for each of the four flow steps (Still, Steady, Swift, Torrent).
- Build: `OORT_ADOPT=<dir with divination.py> python3 build.py` then `node qa/check.js` → all checks passed.

## #19 Divination effects wired into the sim (partly done)
Already wired by `src/wire-r1.js` (build.py lines 218 to 222), so the issue's "no callers" note is out of date:
- `DIV.weather()` → `r1Weather` tilts `WX.C.WET` and the storm weight at each dawn.
- `DIV.harvestMul()` → farmer haul `6 * harvestMul` in grain (`__r1H6`).
- `DIV.buildMul()` → town step multiplier (`__r1BM`).
- `DIV.workMul()` → builders' pace (`wire-divine2.js`).

Still unwired (needs Forest's answer, see the decision card):
- `DIV.gateOpen(ci)`: the Murmur mouth and gorge rail during a Torrent. Not wired.
- `DIV.scaffoldAccident()`: Torrent crew accident. Not wired.
