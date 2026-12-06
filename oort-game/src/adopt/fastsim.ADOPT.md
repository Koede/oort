# ADOPT note: fastsim (debug fast-forward), 3 Dec 2026

Files: `src/adopt/fastsim.py`, `modules/fastsim.js`, `qa/fastsim.js`. Nothing in `src/` outside adopt changes.

## Debug only

The adopt file does nothing unless the build runs with `OORT_DEBUG=1`. Without it the built page is byte-identical to a build without the file (checked: 7,581,846 bytes both ways, no `__FF` anywhere). Build the debug page:

    OORT_DEBUG=1 OORT_ADOPT=./adopt python3 build.py      # then keep the output as debug.html; never publish it as the player build

## What it adds (debug build)

- A seventh speed step on the T key: the cycle is pause, x1, x2, x4, x8, x16, FAST. FAST is adaptive: the multiplier (game seconds per real second) rises 12 percent a frame while the engine's sim cost per frame is under 70 percent of the budget, and backs off 15 percent (50 percent when twice over) above 115 percent. Budget 30 ms, cap x4000, both set by URL: `?ffbudget=30&ffmax=4000`.
- `?ff=1` is the default in the debug page: it presses Begin by itself and switches to FAST after 1.2 s. `?ff=0` leaves normal speed, `?begin=0` keeps the title screen.
- No automatic slowdown to x1 while FAST is on (qlDrop is skipped), and the settings speed cap is lifted.
- HUD top right: multiplier, days per second, sim ms per frame against the budget, page errors, last error, and the last five checkpoint lines.
- Checkpoint line every N game days (`?ffevery=5`, observer only, no game trigger): day, pop, built lots, Crown Chest dr, town coin dr, shacks, docks (boardwalk extensions), page errors, mean sim step ms, multiplier, days per second. Also in `window.__FF.log` and the console as `[FF] ...`.

## Headless runner

    OORT_HTML=/path/to/debug.html node qa/fastsim.js --days 300 --every 10 --seed 1001 [--json out.json] [--stop-on-error]

No per-day rendering, the sim stepped with `__oort.sim(.12)` in wall-clock slices. Prints the same status fields per checkpoint plus days per second. Refuses a build without `window.__FF`. Exit 1 on page errors with `--stop-on-error`, a stall, or a missed day target.

## Hooks (reps in fastsim.py)

`const SPD=[0,1,2,4,8,16]` gets a 32 entry; `qlSpeed` calls `__FF.speed` and shows `FAST x<mult>`; `qlDrop` and the settings cap skip FAST; the frame line `OORT.clock.scale=SPD[spI];OORT.frame(dt);` gets `__FF.pre(dt)` and `__FF.post(dt)` around the engine step. If core changes those lines, update the anchors.
