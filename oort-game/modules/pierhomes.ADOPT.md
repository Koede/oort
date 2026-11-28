# pierhomes: adoption note (Tidewrack grows onto the pier; 27 Nov 2026)

Forest: the shanty should grow out onto the piers as poor people arrive, with **homes and shops** (decision card), and **"the piers should be built first, then once there is pier space, the buildings are built."**

Files: `modules/pierhomes.js`, `modules/pierhomes.py` (build hook), `modules/pierhomes.test.js` (headless, 19 checks, all pass). No file in src/, shantytown.js, pierworks.js or tidewrack2.js was edited.

## What it does
- **Pier first.** Plots exist only beside *finished* pier pieces (pierworks.js `S.built`, `st===2`): both sides of each main stretch past the pad (one every 4 m), the tip of each finger jetty, both ends of the T-head. No finished pier, no plot.
- **Shore first.** The 18 boardwalk plots in shantytown.js fill first, with their own seeded scoring. Only when they are full do new shacks go to the pier, nearest the Quay first.
- **Need grows the pier.** Once the shore is full, people waiting for a cove bed (wire-overflow.js `OV.want - OV.room - OV.rising()`) add 1.5 each to the pier's demand. More pier unlocks, the crew raises it, and then shacks take the new space. Finished shacks also feed the pier's demand (pierworks already counts shacks).
- **Homes and shops.** Pier shacks use the same seeded type roll as the shore (lean-to, stilt shack, rope, smuggler, fence, tavern, ferry, curio, traveller, charm). Overflow beds count them, because wire-overflow counts every finished S1/S2 shack. The Red Lantern is never built on the pier.
- **Placement.** Each shack stands over the water beside the deck, width along the pier, door facing the deck at deck height (-11). It never overlaps a deck piece (built or still planned, so a future finger is never blocked), a mooring, the pad, a boat, or another shack. Standing pier shacks are added to the pier's obstacles, so no deck is ever laid through one. Cap: `PH.cfg.maxPlots` 16.
- **Getting there.** `PH.doorPoint(k)` is the door spot on the deck. `PH.pathTo(a,k)` is a waypoint list from the Quay pad, onto the pier root, along the pier (and out along a finger), to the door.
- Save: pier shacks ride in the existing `shanty` section as `d.pier` (place and turn included). Old saves load unchanged.

## src/ edits for the core thread
1. **build.py**, on the line after the pierworks.py exec:
   ```python
   exec(open('/mnt/project-files/oort-game/modules/pierhomes.py',encoding='utf8').read())  # Tidewrack grows onto the pier
   ```
   It inserts just before `OORT.init(...)`, after pierworks.js. shantytown.js, wire-shanty.js and wire-overflow.js already sit earlier, which is what it needs.
2. **src/wire-overflow.js** `ovAssign`: beds on the pier must point at the door, not the boardwalk lane. Replace `a.shk=k?{x:k.x,z:13,id:k.id}:null` with
   ```js
   a.shk=k?(k.pier&&window.__PH?Object.assign(__PH.doorPoint(k),{id:k.id,pier:1}):{x:k.x,z:13,id:k.id}):null
   ```
3. **build.py** `homeFor` hook (the `a.shanty&&a.shk` rep): the ±0.7 m x jitter would put pier residents in the water. Use no jitter when `a.shk.pier`:
   ```js
   if(a.shanty&&a.shk)return a.shk.pier?{k:-2,x:a.shk.x,z:a.shk.z}:{k:-2,x:a.shk.x+(hsh(seedOf(),a.rtid,33)-.5)*1.4,z:a.shk.z};
   ```
4. **Walking onto the pier.** astar ignores ground at z>0 (pierworks.ADOPT.md), so the town router cannot reach the pier. Where a resident's path to `a.shk` is planned, use `__PH.pathTo(a,shack)` when `a.shk.pier` and the person is already down on the pad (the same Cove Stair gap the shore shacks have today).
5. **tidewrack2.js** (owned by the mill and shanty thread, listed here so it is not lost): the seeded resident per home shack routes along the z 13 boardwalk lane (`route()`), and `doorOf(k)` reads the row from the plot id. For `k.pier` use `__PH.pathTo` and `__PH.doorPoint(k)` instead. Without it, pier-home residents would walk the boardwalk lane and then straight across the water.

Not needed: no edit to shantytown.js (pierhomes sets each pier shack's position and turn, and re-applies it every frame if `SHANTY.init` rebuilds the mesh) and none to pierworks.js (its context's `boats` and `demand` are wrapped).
Optional, cleaner later: twMesh could read `k.y` and `k.yaw` directly.

## Checked
- `node oort-game/modules/pierhomes.test.js`: no plots before a finished piece; shore fills first; shore full with no finished pier builds nothing; homes and shops go up beside finished stretches at deck height with the door on the deck edge; the Lantern never goes on the pier; 5 seeds with the whole pier finished have no overlaps with decks, moorings or each other, and the cap holds; the bed gap raises pier demand only when the shore is full; shacks are pier obstacles; pathTo ends at the door; save and load round trip; 600 real dawn rolls put shacks only on finished stretches, never ahead of the pier.
- `pierworks.test.js` and `shantytown.test.js` still pass with pierhomes loaded alongside.
- **Not run in the browser.** The visual result, the 0.6 m step between the boardwalk (-10.4) and the pad and pier (-11), and residents actually walking onto the pier are unverified until the core thread builds it.
- Fishing boat trips are re-aimed around decks only (pierworks `fixTrips`), not around pier shacks. A trip could clip a shack at a finger tip. Small follow-up if it shows.

## Tuning (`PH.cfg`)
`maxPlots` 16, `slotEvery` 4 m, `bedDemand` 1.5 per waiting person, `gap` 0.3 m water gap to the deck, `on:false` turns it all off (shore-only behaviour returns).
