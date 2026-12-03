# ADOPT note: arrive (GitHub issue #26, crowd spread), 3 Dec 2026

Adoption file: `src/adopt/arrive.py`. Runs inside `build.py` through `exec`.

## What it changes

- New arrivals (workers from `hmArrive`, civic commoners, scholars, merchants and artisans from `hmCivic`) no longer all appear at the Diviners' Gate (73,-6). `arSpot()` gives each one a spot on a 1.5 to 9 m ring round (73,-11), skipping colliders and unwalkable cells, with a 12-try fallback to (73,-11).
- The spot comes from an integer hash of the head count, not from `rnd()`, so the town's other random streams are unchanged.
- The queen and the seers still arrive at the gate: they are set pieces.

## Why

With every arrival at one spot, 600 people stood in about nine one-metre cells and each walker checked about 580 neighbours per step (see `dawnidx.ADOPT.md`). Forest chose to spread arrivals.

## Measured (headless, same container, first game day at 600 people, `qa/dawn/contprobe.js`)

| | dawnidx only | with arrive |
|---|---|---|
| mean sim step | 14 to 25 ms (runs vary) | 4.9 ms |
| p99 | 45 to 70 ms | 8 ms |
| max | 108 to 150 ms | 47 ms |
| steps over 16 ms | 600 to 3000 | 3 of 3387 |
| occupied 1 m cells at the gate | about 9 | 112 |
| mean distance from centre | 2.3 m | 5.0 m |

## Visual check

`qa/shots.js` with the gate spots (midday, four orbit views at 14 m, dusk). The crowd spreads over a larger area, with no mesh intersections or floating figures in the frames. A still frame does not show movement; the crowd still looks dense at 600 people (about five per square metre on the ring).

## Not changed

Settlers already arrive through `hmArrive`, so they use the new spot. Pavers and other `builder(73,-6)` callers outside arrivals are unchanged.
