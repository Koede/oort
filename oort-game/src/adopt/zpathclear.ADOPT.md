# zpathclear: buildings keep off existing paths (Forest, 4 Dec 2026)

One adopt file, `src/adopt/zpathclear.py` (two reps in `startLot`, name sorts last). Probe: `qa/path-overlap.js` (counts footprint cells with tread >= 3 at the moment each lot is created).

- Self-sited lots (findSite): any footprint cell (radius + 0.6 m) with tread >= 3 rejects the site; up to 12 retries from the same `growth` stream, then no lot this time. Sites still sit beside paths (the site search scores nearness to worn ground); they just no longer cover them.
- Caller-sited lots (Seers' Lodge, civic halls, temple, anything passing `at`): nudged outward in a spiral (up to 14 m) to the nearest level, free, path-free spot; if none exists the original spot is kept so story buildings are never lost.
- Not touched: castle lots, the Great Tower, redevelopment lots (they replace what stood there), piers and bridges (they are meant to join paths).
- Threshold 3 = the first faint trail; the old check was 6 (worn).
- Layouts only change where a lot would have covered a path, so most seeds keep their layout.
