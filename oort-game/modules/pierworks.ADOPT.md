# pierworks: adoption note (the pier grows, raised by its own crew; 27 Nov 2026)

Forest: "the pier will grow as well, add more builders for the pier." One original procedural module (safe for the shareable build). Files: `modules/pierworks.js`, `modules/pierworks.py` (build hook), `modules/pierworks.test.js` (headless, 24 checks), screenshots `shots/pier-building.png` and `shots/pier-grown.png`. build.py and src/ untouched. tidewrack2.js untouched (the mill and shanty thread edits it).

## Two lines for src/build.py (core thread)
1. After the last hook, just before the final `open('kingdom-of-oort.html','w')` (needs fishing, tidewrack2/shanty, routines, gardeners already inlined):
```python
exec(open('/mnt/project-files/oort-game/modules/pierworks.py',encoding='utf8').read())  # pier grows, pier crew
```
2. Walkable decks: right after the existing waterguard `wgFloor` ground hook add
```python
rep("const wgb=wgFloor(x,z);if(wgb!=null)t(wgb)}","const wgb=wgFloor(x,z);if(wgb!=null)t(wgb)}if(typeof pwGround==='function'){const pwb=pwGround(x,z);if(pwb!=null)t(pwb)}")
```
`pwGround(x,z)` returns the deck height (-11) only on finished decks, else null.

## What it does
- **Seeded plan** (WORLD_SEED): the main pier extends south from its current end (z 34) in 3 to 5 m stretches up to a cap (Forest chose 50 m, z 72), with up to 3 finger jetties per side (west fingers only beyond z 30 so the three fishing moorings stay free), and a T-head with crane post and lanterns at the tip. Every seed gives a different pier.
- **Growth by demand, never a day number:** a piece unlocks when `people/8 + shacks*0.7 + boats*1.2 + quay 3` passes its seeded threshold (5 + 4.5 per piece, jittered). Each piece costs beams (2.4 per m2 of deck, taken from ST.beam when work starts; the crew waits for timber if the stack is short) and crew-hours (0.45 per m2).
- **Pier crew:** dedicated builders (`a.pier`, job `pierwright`, title "Pier builder"), spawned at the foot of the Cove Stair when the first piece is under way, one more per 3 pieces finished (crewMax 4). They arrive 06:30, work 07:00 to 17:00 (not in the Torrent), sit on the quay 17:00 to 19:00 and go home (parked out of sight) at 19:00. They swing the mallet (worksite.js `WSJ.pierwright='mallet'`, so chips and sounds come free) at the work front while you watch: piles first, then stringers, then planks laid root to tip, then bollards, lantern posts, crates and barrels.
- **Valid shoreline only:** every piece must sit inside the cove water box, clear of the Quay pad and its 3 m strip, the fishing moorings, and (checked live) the ferry skiff, shanty dinghies, the hulk and any fishing boat under way. A boat in the way holds the piece back until it moves. A piece that can never stand (shore or mooring) is skipped.
- **Fishing boat trips are re-aimed** around decks after each dawn plan (`FI.dawn` is wrapped), so no boat sails through the pier.
- Events: `pier.grown {id,k,built,end}` and `pier.skipped`. `PW.berths()` lists free spots beside finished fingers for later moored boats.
- Save section `pierworks` (order 63): built pieces with progress and crew names; the plan itself is re-made from the seed.

## Tuning (all `PW.cfg`)
`maxZ` pier cap (72 = 50 m past the pad edge, Forest's choice), `fingerMax`, `crewMax` 4, `crewPer` 3, `thr0` 5 and `step` 4.5 (growth pace), `beamPerM2`, `hoursPerM2`, `h0` and `h1` work hours, `on:false` freezes everything.

## Checked
- `node oort-game/modules/pierworks.test.js`: 66 seeded plans all on valid water with no overlaps, determinism, demand and crew sizing, beams spent, night parking, Torrent halt, boat in the way, trip re-aim, save and load.
- Real build (scratch copy of build.py with the one exec line, headless Chromium): no page errors; crew arrives, swings at the front, the pier gained 7 pieces and a T-head with lanterns (screenshots above).

## Side effects to know
- Pier crew count as `cls==='worker'`, so `ecMaxLots` (one extra lot per 15 workers) counts them: at most +4 builders. They have a job, so `bldN()` (house builders) does not.
- Crew spawn on the pad and are hidden at night; they do not walk the Cove Stair (astar ignores ground on z>0, same gap as covestair).
- Forest decided: 50 m cap, crew up to 4.
