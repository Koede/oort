# ADOPT: seat (issue #46 builder clumping and re-seat), group file src/adopt/seat.py

Runs after people.py and pathing.py (sorted order). String replacements only; no rnd(), no Math.random, no save data (so seeded streams stay as they were). New names: WKS, wkSFree, wkSeat, wkReseat, wkIdle, and a.wkK/wkT/wkN/wkW on builders.

## What it does
- `wkPt` (door spot, from people.py) now picks a FREE spot: walkable, no person within 1 m, and no other builder of the lot already heading there. It tries up to 6 seeded post keys in order (`PATHW.post`, key 1..6). The ring grows by 0.3 m per builder above 3 on the lot, so a crowded door has room.
- Re-seat on block: when the last waypoint (the door spot) stays blocked for 1.2 s (pathing.py's `pwB`), the builder takes the NEXT post key on a wider ring instead of dropping the path where it stands (max 5 re-seats per arrival). Carry and fetch routes are untouched (the guard needs the last waypoint to be the builder's own door spot).
- Idle overlap: a waiting builder (`back`, `rest`, `idle`) standing within 1 m of a person who has no path, for 1.5 s, and with the larger wid, re-seats. Lower wid stays put, so only one of a pair moves.
- Emergent rules kept: no jitter, spots spread round the workplace, nothing random.

## The wid note
The coordinator's hand-off said no person gets `a.wid`. In the current source they do (`wid=++WNID`, and `npcSeed` too, verified in a built page), so `PATHW.post` already varied per builder. The earlier probe showed no clump because it counted off-duty builders standing at home or in plazas (state `back`, 10 to 70 m from the lot).

## Probe (qa/clump.js, run 4 seeds with qa/clump-run.sh <html>)
Counts ON-SITE builders only (within 8 m of own lot door), every 2 s of game time over 24,000 steps, after hmArrive to 90 people and converting 14 masons and quarriers to builders (a stress crew; the organic game has about 2 to 4 builders). Close pair = under 1.0 m; pile = 3 or more within 1.2 m.

| | close pairs per sample | builder samples in a pile |
|---|---|---|
| before (no seat.py), 4 seeds | 1.18, 1.11, 2.02, 0.94 (mean 1.31) | 31%, 21%, 31%, 34% (mean 29%) |
| after, 4 seeds | 0.17, 0.52, 0.99, 0.15 (mean 0.46) | 2%, 6%, 22%, 2% (mean 8%) |

Seed 33 keeps a pile because 27 builders crowd one lot, far above any crew of 4 to 7. The sim itself is not bit-identical between builds (re-seat changes who walks where), so read it as a mean over seeds, not a paired test.

## Visual review
qa/seat-orbit.js: 21 frames (3 radii, 2 heights, about 20 s of game time) at the busiest site at 10:00 plus one dusk frame. Frames in /mnt/project-files/oort-plan/seat-2026-12-03/. Verdict: builders carrying stone and standing round the scaffold, no stacked bodies in the frames viewed (8 of 22 opened, the contact sheet), dusk frame clean. Not done: a before orbit set, and the hero frames were opened as a contact sheet rather than one by one.

## Knobs
`WKS` (in the built page): tries 6, gap 1.0 m, wait 1.5 s, max 5. To undo: delete seat.py.
