# Carrying: handoff notes (partial, 26 Nov 2026)

Status: `modules/carry.js` is a first draft, untested, not adopted. No ADOPT note or patch yet.

## How carrying works today (src/base.html)
- One box per worker: `a.carry=part(GB,0xe9e1d0,g,0,1.1,.42,.5,.24,.3)` (line 439), held in front at chest height. `a.carry.visible` means "hands full". pose() raises both arms when it is true (line 652), pack.js uses it for the `carry` clip, and dlg.js uses it for the hod bark.
- Start: `carry=(a,c)=>{a.carry.material=lam(c);a.carry.visible=true}` (line 506). End: `a.carry.visible=false` at each drop site.
- Stock already leaves ST at pickup and arrives at the drop, so nothing teleports. Only the per-trip amounts are unrealistic.
- Per-trip amounts today:
  - builder fetch: 96 ashlar or 12 beams (line 501)
  - builder bag from the site pile, set by `take()` (line 490): 20 bricks (ph2), 12 (ph4), 4 beams (sc or ph5)
  - porter: 240 ashlar or 24 beams (line 518)
  - quarrier: 8 rough blocks (1 rough = 48 bricks)
  - cutter: 1 log
  - farmer: 6 sacks
  - baker: up to 30 flour
- The modules also call `carry(a,colour)` and set `a.carry.visible=false` when they drop:
  - grain.js lines 161-179: farmer `gnStore(6)`, miller, baker, quarrier, mason wheel
  - ore.js lines 171-172: miner basket `OC.BASKET`
- Pacing risk: real limits cut throughput a lot. Rough stone at 1 to 2 blocks a trip is 4 to 8 times less, and porter bricks fall from 240 to 12. This needs a game-run comparison with `__oort.sim` (baseline against capped) and retuning. One option is to shorten cut times. Another is a porter handcart: the `HANDCART.glb` model is in the shareable kit.

## carry.js draft design
- `CY.hold(a,kindOrColour,n,colour)` and `CY.drop(a)`. A colour-to-kind map (LIME is brick, TIMBER is beam, 0x6b4a2e is log, 0xd9b25a is sack, SLATE is stone) lets the existing `carry(a,c)` call sites keep working: replace the body of `carry` with `CY.hold(a,c,a.n)`.
- The old box stays visible but is scaled to 0.001, so pose(), pack.js and dlg.js keep working.
- Visuals: one InstancedMesh per kind (beam, log, brick hod, stone, sack, bread tray, fish creel, ore, bar, tool), with vertex colours times instanceColor. They are drawn only within 34 m. Matrices come from `g.position`, `g.quaternion` and `g.scale`, times a slot offset in the carrier's frame (shoulders at x ±0.3, y about 1.5).
- `CY.pose(a)` runs after pose() and sets a shoulder-hold arm pose: one arm up, or both for 2 beams or 2 sacks.
- `CY.tick()` must be called each frame from frame().
- `CY.cap(kind)` gives capacities, real or legacy. The draft numbers are beam 2, log 1, bricks 12 in a hod, stone 2, sack 2, bread 8, fish 10, ore 6, bar 4, tool 2. They are guesses and should go to Forest on a decision card.
- Untested: geometry offsets, and the call sites in frame() and pose() that still need wiring.
