# oort-engine changelog

## 0.1.0 (26 Nov 2026): E0 + E1
- Fixed-step clock (0.1 s), time scale, 32-step catch-up cap, headless run / runUntil / runSliced, exact save and load.
- Named seeded RNG streams; rng.legacy is bit-identical to the live rnd().
- Scheduler with dawn, hour (with `at`), tick, season and frame phases and `order`; sliced jobs.
- Event bus with immediate emit and end-of-step post.
- Perf timers per system, renderer stats, quality tier pick, F3 overlay.
- 13 Node tests. Adoption: ADOPT-E0-E1.md.

## 0.2.0 (26 Nov 2026): E2
- `pre` phase: first in every step, before dawn and hour systems (copy clock time into game globals).
- Extension points: `OORT.filter`/`OORT.apply` (value chains) and `OORT.handle`/`OORT.first` (first answer wins), ordered and replaceable by name.
- 4 new tests (17 in all). Adoption: ADOPT-E2.md with adopt/e2-wiring.js and adopt/e2-build-patch.py.

## 0.3.0 (26 Nov 2026): E4
- `OORT.save`: one versioned save format. Sections registered per system with `version`, `order` and step-by-step `migrate`; the clock and named RNG streams are saved by the engine.
- Codec keeps plain data (typed arrays as base64, Set, Map, NaN), saves refs to listed objects by index, and drops view objects (meshes, materials, DOM). `decodeInto` merges and keeps object identity.
- Gzip with CompressionStream, base64 in localStorage, small uncompressed meta per slot for boot and the away summary. Slots: auto1 to auto3 (rotating), manual, import. Export and import as a .oort file.
- `bootResume()` decides at boot (?new, ?resume=slot, a pending resume, else the newest save). `restore()` pauses the clock while loading. Autosave as a background job after each dawn and on tab hide.
- `clock.paused`. A save asked for during another save waits its turn instead of returning the other slot.
- 8 new tests (25 in all). Adoption: ADOPT-E4.md with adopt/e4-game.js, adopt/e4-build-patch.py and adopt/e4-tsave.js.
