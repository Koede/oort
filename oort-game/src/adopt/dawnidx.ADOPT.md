# ADOPT note: dawnidx (GitHub issue #26, dawn lag at 600 people), 3 Dec 2026

Adoption file: `src/adopt/dawnidx.py`. It runs inside `build.py` through `exec`, with `rep()` against the built page.

## What it changes

- `blocked(x, z)` (the collider test used by the walkers' wander aim, avoid, settle and the clear-walk check) now looks only at the colliders in the 4 m grid cell under the point, instead of scanning the whole `blk` list.
- The grid is rebuilt lazily, only after `blk` changes. `blk.push` and `blk.splice` are wrapped on that array instance to mark it dirty, and a length change also forces a rebuild.
- Same answer as before. The grid only chooses which colliders to test. The original test (`off`, level `lv`, bounds with the 0.35 m margin) runs unchanged at query time, so flipping `off` or `lv` needs no rebuild.

## Why

Profile of one game day with 150 buildings and 600 people (`qa/dawn/contprobe.js`, baseline build): `blocked` plus the walker code it is inlined into took most of the sim time. A* was about 3 %. About 170 colliders exist at that size, and every walker asks `blocked` several times per step, so each query scanned all of them.

## Measured (headless Chromium, SwiftShader off, this container; compare ratios, not absolute ms)

| | baseline | with dawnidx |
|---|---|---|
| first game day, mean sim step | 84.2 ms | 16.1 ms |
| first game day, p99 | 188.8 ms | 68.4 ms |
| first game day, max | 239 ms | 149 ms |
| steps over 16 ms, first day | 3250 of 3382 | 790 of 3435 |
| working hours (day 0.28 to 0.94), mean per bin | 40 to 90 ms | 9 to 18 ms |
| second game day, mean | 3.4 ms | 3.5 ms (unchanged, few walkers move) |

Equivalence: `EQ=1` in `contprobe.js` compares the new `blocked` with the original scan on 40,000 points (half random, half on collider edges, 12,326 hits): 0 mismatches.

## Not changed

- A* budget (`PQ`), wander logic, settle and avoid are untouched. No collider is added, removed or moved.
- Remaining cost on the first day is per-walker steering (`settle`, `avoid`, `wnNear`), and it grows with crowd density. In the probe, all 600 people wait in about 9 one-metre cells at the Diviners' Gate (mean distance 2.3 m from their centre), so each walker looks at about 580 neighbours every step. A subset prefilter (only neighbours inside 0.9 R, same order) was tested and is exact, but gave no gain in that state, so it is not included. Lowering that cost needs a behaviour choice: spread arrivals on the plaza, or cap the neighbour list per walker. Both change how crowds move.

## Tests

- `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js`: all checks pass (the build needs the licensed `pack.json`, which is not in the repo).
- Probe: `OORT_HTML=<built page with EV hook> NB=150 NA=600 DAYS=2 EQ=1 node qa/dawn/contprobe.js`. Make the EV hook with `python3 qa/dawn/evhook.py kingdom-of-oort.html dawn-ev.html`.
