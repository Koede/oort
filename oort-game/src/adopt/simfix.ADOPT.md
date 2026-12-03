# ADOPT note: simfix (issues #6, #7, #17, #26), 3 Dec 2026

Adoption file: `src/adopt/simfix.py`. It runs inside `build.py` through `exec`, with `rep()` against the built page.

## What it changes

- **#6 routine ids after a resume.** `routines.js` now resyncs `S.ids` to `max(rtid) + 1` on `save.resumed`. Before, it was lazy (only on the first new person), so `S.ids` read 0 after a resume. Probe: 0 on the baseline, 16 with the fix (16 people, max rtid 15).
- **#7 smithy after a resume.** No change in this file yet (see the result in the PR).
- **#17 dead code and wrong names.** Already fixed in the live build: `ore.js` no longer has a comment that swallows the fallback roll (the roll is handed to `FOUND`), and `festivals.js` checks `FI.quay` (not `FISH.quay`). Checked in the built page; no edit.
- **#26 dawn path-finding spike.** Not fixed here. The path budget (`PQ.cap`, `pqGate`) is already wired into `simStep`. Capping each route to the step's remaining budget did not help (600 people: step max 332 ms vs 282 ms baseline, mean 31.7 ms vs 29.2 ms, peak spend held at 6001 expansions), so the spike is not the path search. Needs a profile of the step at 600 people.
- **QA hooks** (read-only): `window.__oort.SX`, `window.__oort.PQ`, `window.__oort.hmArrive`. The game never reads them; the probes in qa/ use them.
- **wsChip guard.** `wsChip` returns when the sparks object `WS` does not exist yet (it is created by the first frame). A sim step run before the first frame could throw while paving.

## Tests

- Build: `OORT_ADOPT=./adopt python3 build.py` in a copy of `src/` (stub `pack.json`, which is licensed and not in the repo).
- Probes: resume round trip (`save.snapshot` → `save.write('import')` → `resumeNext` → reload) for ids and smithy state.
