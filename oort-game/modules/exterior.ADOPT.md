# ADOPT: building exteriors (modules/exterior.js + modules/wire-exterior.js)

For the "Build Quiet House and core features" thread. Nothing in `src/` or `build.py` was edited.

## How to adopt (one step)
Inline `modules/exterior.js` and then `modules/wire-exterior.js`, in that order, just before the LAST
`// ---------- seed the city ----------` marker (the same place as the other modules). Both must come AFTER `smith2.js`
(the wire swaps `sxSmithyGroup` / `sxShedGroup`, if present). In build.py terms:

```python
_ex=open('/mnt/project-files/oort-game/modules/exterior.js').read()+'\n'+open('/mnt/project-files/oort-game/modules/wire-exterior.js').read()+'\n'
_m='// ---------- seed the city ----------';_i=s.rindex(_m);s=s[:_i]+_ex+s[_i:]
```

The wire reassigns `blueprint`, `place`, `bake` (function declarations) and, only for the length of one call, `put` and
`sculpt`. It registers `OORT.on('frame','exterior',...)`. New top-level names: `EXW EXN EXD EXn GTRI exTrack exCtx exAdd exNight`
(none clash in the 27 Nov build). `EXTERIOR` is set on `window`.

## Checked
- `node modules/exterior.test.js`: 3,121 checks over 168 buildings (4 kinds x 3 districts x 14 seeds and rotations) using the
  real `blueprint()` lifted from `src/base.html`: door matches `enter.js doorOf` for every rotation, footprint, `rad`, collider
  `L.b` and foundation count unchanged, deterministic, no stray pieces, no armillary on houses, one glass per window slot,
  chimney above the ridge, roof follows the district, plaster covers the walls, smooth arcs on round walls, day and night glass.
- `node qa/check.js` on a build with the module inlined: compile, smoke, both saves resume. All pass.
- Screenshots: `oort-game/shots/exteriors-before-after.png` (day and night).

## What it does (Forest's choices, 27 Nov)
- **Districts** (`EXTERIOR.district`): stone within about 24 m of the sea cliff (z > -24, seeded wobble) and within 30 m of the
  Temple; timber in the cove (y < -4 or near the quay); whitewash everywhere else (the market). Houses near the stone edge
  can have a stone ground floor under a whitewashed upper floor. Stored as `L.district`, roof as `L.roofMat`.
- **Walls**: stone gets warm ashlar with corner quoins; whitewash gets smooth limewash (outer bricks merged into large plaster
  quads at bake, with a few flaked patches showing brick); timber gets ochre plaster with a dark frame (posts, rails, braces).
  Grime darkens the base; rain streaks run under the window sills.
- **Roofs** (houses and shops): slate (stone), terracotta (whitewash), thatch or boards (timber), with patchy lichen and
  sun-bleach, fascia and barge boards, filled gables (plaster with a tie beam and vent, boarded on stone houses, framed on
  timber houses), a stone or brick chimney with pots, a dormer on wide houses, and an iron weathervane. No brass ridge.
- **Armillary spheres**: only on diviner towers and domes. House turrets lose their crystal and get a weathervane.
- **Windows**: mullioned sash with lintel, sill and (mostly) shutters. Glass is dark by day and glows warm from dusk; about
  1 in 5 windows stays dark at night. Diviner windows keep their pointed shape but follow the same day and night rule.
- **Doors**: plank door with ledges and latch, jambs, lintel, a stone step, a hood on brackets (not on stone houses), one lantern.
- **Smithy and Steel Shed** (smith2.js): stone-and-slate smithy with an open timber front and a broad forge chimney; brick Steel
  Shed with quoins and a tile roof. Same footprint, stage values and `g.wheel` / `g.glow` handles.

## Contracts kept
- Door position and facing, footprint (`L.shape`, `L.rad`, `L.b`) and window openings are unchanged, so `enter.js` and the
  interiors thread are unaffected. Lots with their own `L.door`, the temple and castle streams (pieces with `st`) are skipped.
- `L.anchors` for the season dressing thread (`modules/dressing.js`): `{door:{x,y,z,nx,nz,w,h}, windows:[{x,y,z,nx,nz,w,h,
  shutters,shutterU,glass,dormer?}], roof:{kind:'gable'|'dome',cx,cy,cz,hw,hd,ry,eaveY,ridgeY}, chimney:{x,y,z}|null, wallTop}`,
  world coordinates; `glass` is the window's instance index in `G` once placed (-1 before).
- Build cost: about 10 to 30% more pieces per house (frames, shutters, chimney). Baked mesh, measured over 8 halls each:
  7,916 triangles before; 8,349 stone, 8,516 whitewash, 9,033 timber after (+5 to +14%). Still one draw call per building.

## Debug
`window.__EX`: `W` (tracked glass), `n` (lots restyled), `setHour(h)`, `night`, `make(kind,x,z,rot)` (instant building),
`force='stone'|'whitewash'|'timber'` (district for the next make), `disabled=true` (kill switch for new lots).

## House shapes (Dec 2026)
Halls also roll a roof form (side gable, street-facing gable, hip, or flat terrace in the whitewash market) and details (porch, balcony,
bay window, side lean-to, climbing vine; Workshops and Scriptoria get an awning, counter and hanging sign). `EXTERIOR.shapeOf` picks them
from their own hash streams, so a house keeps its shape when it is raised a storey. Only a quarter of houses keep the corner turret
(`L.noTur`, set by wire-exterior.js before blueprint()). Footprint, door and collider are unchanged.
To preview one in the console: `__EX.shape={roof:'hip',extras:['porch']};__EX.make('hall',x,z,0)` (set `__EX.shape=null` after).
