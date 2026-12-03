# Soak and round-trip tests (on demand)

Scripts: `qa/soak.js` (seeded long run with a scripted drought and raids) and `qa/roundtrip.js` (every save section must round-trip).

## Baseline (3 Dec 2026, build with shortage and building types)
- Short soak: 2 seeds, 60 days, all checks pass.
- Reduced soak: 5 seeds, 365 days, in the cloud (`SOAK_SEEDS=5 SOAK_DAYS=365 SOAK_JOBS=4 node qa/soak.js`). Result: see the baseline file written to `qa/results/`.
- Round trip: 64 of 75 save sections pass; 11 fail (`node qa/roundtrip.js`). Owned by the core thread.

## Full run (on demand, not in the publish path)
    cd qa && SOAK_SEEDS=20 SOAK_DAYS=1000 SOAK_JOBS=4 OORT_HTML=../kingdom-of-oort.html node soak.js
- About 2.5 s per game day per seed at population 33, so about 8 hours at 4 jobs on a 4-core box.
- Run it only when the owner asks; it is too slow for publish.sh.
