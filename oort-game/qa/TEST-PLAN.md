# Kingdom of Oort: QA test plan (v1, 26 Nov 2026)

Owner: QA and performance specialist thread. Source of truth: Simulation Core Spec v1.2 section 13 (https://app.notion.com/p/424cdca3772a81f69fa9f7cf9e60e590), Quality and Playtest Notes (https://app.notion.com/p/424cdca3772a817bb3fac70cc0087fa2), section 1 rule 10 (every build ships with a smoke test).

## Priorities

- **P0**: blocks release. Boot, no page errors, conservation, no NaN, draw-call budget, dialogue not broken.
- **P1**: must fix before a playtest. Economy bands, performance budgets beyond draw calls, feel checks.
- **P2**: needs a hook or feature that does not exist yet. Recorded as SKIP with the reason.

## How to run

From `oort-game/qa/` (needs Playwright's Chromium, pre-installed in cloud sessions; three.js r128 is served locally from `../test/three.min.js`):

| Script | What it checks | Time (SwiftShader) | Output |
|---|---|---|---|
| `node smoke.js` | Boot, dialogue, Selvari, 30 game days of invariants, walking, teleports, home | ~1 min | `results/smoke.json` |
| `GROW_DAYS=40 node perf.js` | Draw calls, triangles, geometry and heap per view; after growth | ~2 min | `results/perf.json` |
| `WRITE_BASELINE=1 node perf.js` | Saves the frame-time baseline used by the regression check | ~2 min | `results/perf-baseline.json` |
| `node econ.js` (`DAYS=120`, or `FULL=1` for 400) | S17 to S25 economy tests | ~1 min (120 days) | `results/econ.json` |
| `node probe.js` | Quick diagnostics, not a test | seconds | stdout |

Options: `OORT_HTML=/path/to/build.html` tests any build (for example a live download). `SMOKE_DAYS=` sets smoke length. Every run exits non-zero if a check fails.

## Pass criteria and budgets

| Metric | Budget | Source |
|---|---|---|
| Draw calls | under 400 | Spec 10.8, S16 |
| Triangles on screen | under 2.5 M | Spec 10.8 |
| GPU geometry | under 400 MB (proxy: geometry count under 2,500) | Spec 10.8 |
| Boot to playable | 5 s on target laptop (test limit 30 s on SwiftShader) | Rule 1, SM-01 |
| Sim step p99 | under 2 ms; no step over 20 ms (bake hitch) | Spec 10.8 (sim on main thread 1 ms) |
| Median frame time | within 25 % of baseline (regression only; SwiftShader is not the laptop number) | QA |
| Coin | conserved every game hour | Spec 13.3 |
| Frame time 60 fps / worst 1 % 45 fps | on the laptop, S16 | Manual on target hardware |

Frame time from SwiftShader is a CPU rasteriser number. Use it for regressions only. The absolute 60 fps check needs a real GPU and stays manual (S16).

## Scenario status (economy, spec 13.2)

| ID | Status | Latest result (120 days, seed as game default) |
|---|---|---|
| S17 conservation | Automated, P0 | PASS, 2,880 hourly checks, 0 violations |
| S18 money baseline | Automated, P1 | Bread PASS, wage index PASS, coin per head FAIL (ambiguous: see finding F6), Chest PASS only after day 6 |
| S19 readings collapse | P2 skip | Needs a hook to scale fees and pilgrims |
| S20 poor and hungry | P2 skip | Needs harvest multiplier; Daily Loaf Grant not built |
| S21 wage-price shock | Automated, P1 | PASS |
| S22 Slow Day | P2 skip | L17 not built |
| S23 mobility | Automated, P1 | FAIL on small population (finding F7) |
| S24 demand and paths | P2 skip | Not built |
| S25 home upgrade debt | P2 skip | Not built |

Smoke-level items not covered by spec: SM-01 to SM-18 in `smoke.js`. Manual items: SM-09 (tour text, until code thread rewrites it) and SM-16 (all 13 home items and pool reading; needs a scripted house API).

## Manual checks (not automated yet)

- S16 performance on the target laptop: 5-minute walk, 60 fps median, 45 fps worst 1 %.
- Ten-minute smoke test from Quality notes section 4 (spawn, meet Selvari, watch a site, find a shortage, walk home, flow change bell).
- Quality checklist section 5 (no placeholder text, camera clipping on ladders and doors, mesh bake hitch, audio, accessibility).
- Subtitles, remapping and reduced motion: not in the build yet (Quality notes section 2).

## Known limits of the harness

- Smoke and economy runs are single seed, natural flow. S4 to S6 (forced flow) need a flow hook.
- The test pages read internal state (`window.__oort`). If the code thread renames these, update `lib.js` first.
- `SM-08` (Selvari) is flaky when another named person is still in conversation (`exO` open). Harness issue, not a game bug, unless it reproduces by hand.
- Economy runs take about one minute per 120 days; use `DAYS=` to shorten.

## Change log

- v1 (26 Nov 2026): first plan and first run. Scripts in `qa/`. Results in `qa/results/`.
