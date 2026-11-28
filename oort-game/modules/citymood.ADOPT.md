# Adopting citymood.js (for the core thread, "Build Quiet House and core features")

Files: `modules/citymood.js` (pure, sound-free) and `modules/citymood.test.js` (27 checks, passing under node). Written 27 Nov 2026. Neither touches `build.py` or `src/`.

## Inline
Inline before the audio module, after setbacks.js and festivals.js (it reads their state only through snap). The file wires itself when `OORT` exists: it sets `OORT.cityMood` (read-only value) and `OORT.cityMoodApi`.

## Core: two small hooks
1. Set the snapshot reader once after the world is seeded:
   `CMOOD.ENV.snap = () => ({ foodDays, payroll, chest, built10, festivalOpen, deathsRecent, raidOn, omen, stalls })`
   - `foodDays`: days of food in the granary (the number the ledger already shows).
   - `payroll`, `chest`: daily wages and Chest coins (same numbers as the setbacks snap).
   - `built10`: true once 10 buildings are finished.
   - `festivalOpen`: `OORT.festival && OORT.festival.open`.
   - `deathsRecent`: deaths in the last ten game days (count from setbacks memorials).
   - `raidOn`: a raid is under way (setbacks state).
   - `omen`: `'torrent_warning' | 'frost' | 'none'` (from the Gauge and divine state).
   - `stalls`: market stall count.
   Missing fields fall back to calm, so nothing breaks if a field is not ready.
2. Call `CMOOD.update(dt)` once per frame with real seconds. It is cheap (one exp and a few adds).

## What it gives
- `OORT.cityMood.cue`: `'grief' | 'strain' | 'feast' | 'hearth' | 'steady'`. Priority in that order. A new cue holds six seconds before it switches, so it never flickers.
- `OORT.cityMood.v`: smoothed scalars `hope, strain, grief, feast, famine` (0..1, about 18 s to reach a new level).
- `OORT.cityMood.music`: `{strain, grief, feast, hope, tonal}` where tonal is `minor` in grief, `major` at feasts, else `modal`. For the music resolver's layer weights (spec section 5.3).
- `OORT.cityMood.ambience`: `{crowd, birds, bells, wind}`. Birds thin in grief and strain. The dusk bell is `muffled` after deaths.

## For the audio thread (not built yet)
The spec's state vector (section 5.1) has no city mood field. Add `cityMood: OORT.cityMood.cue` there, and use `music` and `ambience` as the mix inputs. Audio must read these, never decide them. No cue IDs are assigned here; the audio thread maps the five cue names to its cue table.

## Design rules kept
- No randomness at all: mood is a function of the town's state now, so the same town feels the same way every time.
- No day-number triggers (a famine is "under four days of food", not a particular day).
- Smoothing means a single bad day moves the music a little; a long famine moves it fully.
