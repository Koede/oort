# ADOPT: Enterable houses, shops and towers (modules/enter.js)

Inline it after `interiors.js` (declares `const ENTER`; `module.exports` under node). No other globals. I did not touch `build.py` or `src/`. Tests: `node oort-game/modules/enter.test.js` (about 3,900 checks over 336 rooms: door sits on the footprint edge for every rotation, collider strips stay inside the footprint, doorstep never blocked, every room kind and size is walkable door to back wall, exit reachable, deterministic, no licensed id in a shareable layout, full entry and exit flow with fake hooks, build and dispose with a stub THREE).

## How it works (and why)
Town buildings are solid brick masses with a rotated footprint but only axis-aligned colliders, so a room cannot be cut into them. Instead:
1. Walk into a finished building's door (or press E, see mode) and the screen fades (0.35 s).
2. `ENTER.build` makes ONE furnished room, in a pocket at `origin.y` (default -120, far under the terrain), and the player is teleported to its door, facing in.
3. Walk back to the door: fade, the room is disposed (meshes, lights, colliders), and the player stands on the doorstep, facing out.
One room exists at a time. Cost on entry is about 30 shared-geometry boxes plus the furniture; on exit it is removed. Nothing runs per frame while outside except one distance check per finished lot.

**Two facts from base.html that shape the module.** `player()` skips `blocked()` below y=-2, and ground() is the only thing that stops the player at depth. So the room's walls and furniture are enforced by the ground hook (`S.ground` returns a floor only where a 0.3 m body fits), and `blk` colliders are returned too for any above-ground use. The camera looks along (-sin yaw, -cos yaw); heading `h` in this module looks along (sin h, cos h), so `yaw = S.yawOf(h) = h + PI`.

## API
- `ENTER.make({origin:{x,y,z}, mode:'walk'|'key', fade, private, skip(L), INTERIORS, hooks})` returns session `S`.
  - `S.update(dt, PL, vel, lots, keyE)` once per frame (`vel` = player's world velocity this frame, `keyE` true on the E press). Returns `S`.
  - `S.state`: `out | fadeout | fadein | in`. `S.inside()`. `S.leave()` forces an exit (night event, teleport, save).
  - `S.ground(x,z,t)`: ground hook, same shape as `qhGround`. `S.walkable(x,z)`. `S.clamp(pl)`: belt and braces. `S.savePos(pl)`: doorstep while inside, otherwise `pl` (use it when saving, never store the pocket position).
- hooks (all optional): `fade(a)`, `prompt(text|null)`, `sfx('door')`, `teleport(x,y|null,z,h)` (y null: use `hAt`), `build({lot,room,shell,layout})` returns `{dispose()}`, `colliders(list,add)`, `onEnter`, `onExit`.
- `ENTER.build(THREE, shell, items, {place, lights})` returns `{group, lights, dispose()}`. Shares one box geometry and one material per colour (never disposed); `place(item, group)` lets the glue draw furniture with CC0 or pack models (reuse `qiMake` and `qiUp` from wire-interiors.js). Default draws fallback-size boxes, so it works with no glue at all.
- `ENTER.doorOf(L)`, `ENTER.zone(L,{blk})`, `ENTER.outSpot(L)`, `ENTER.collidersFor(L)`, `ENTER.kindOf(L)`, `ENTER.roomFor(L,{origin})`, `ENTER.shell(room)`, `ENTER.layout(room,{private})`.

## Which lots are enterable
Any lot with `done` true, unless `L.noEnter` or `L.own` (set `own` on the Town Hall and the Quiet House, which keep their own interiors) or `skip(L)` says no. The room kind comes from, in order: `L.biz`, `L.interior`, `L.trade`, `L.job` (e.g. 'bakery', 'smithy', 'tavern', 'fishmonger', 'grocer', 'mason', 'stable', 'granary'), then the lot name (House, Hall, Workshop, Scriptorium, Sanctuary, Dream Well, Bathhouse, Observatory, Aviary), then the building kind (hall: house, dome: temple, tower: seer). Business threads only have to set `L.biz`. A lot may carry its own `door:{x,z,nx,nz}` (world metres; nx,nz = unit vector pointing out); otherwise the door is the one blueprint() draws.

## Wiring (core thread)
1. After interiors.js: `const EN=ENTER.make({origin:{x:0,y:-120,z:0},mode:'walk',private:!!PK_OK,hooks:{...}})`.
2. `ground()`: next to `qhGround` call `EN.ground(x,z,t)` (it is a no-op unless a room is open).
3. Frame (before `player(dt)`): `EN.update(dt,PL,{x:(PL.x-lastX)/dt,z:(PL.z-lastZ)/dt},lots,pressedE)`; remember the position each frame. Cheap, but skip it while the Town Hall or Quiet House is the focus.
4. Hooks: `fade` sets a full-screen black div's opacity; `teleport` sets `PL.x,PL.z`, `PL.y=y==null?hAt(x,z):y`, `PL.vy=0`, `yaw=EN.yawOf(h)`, `pitch=0`; `build` calls `ENTER.build(THREE,shell,layout.items,{place:qiPlace2})`, adds the group to `scene` and returns it (it has `dispose()`); `prompt` writes to the context hint (`say`/`#ctx`).
5. Save: use `EN.savePos(PL)` for the player position. On load nothing else is needed (the session always starts outside).
6. Optional but better outside: replace each finished lot's `L.b` with `ENTER.collidersFor(L)` (thin strips that follow the rotated footprint) so the player can reach the door; without it the module moves the doorstep out to the edge of the old AABB (up to about 3 m from the door on rotated halls) and still works.
7. Skip weather rain particles and the day-night sky update while `EN.inside()` if they cost anything; the pocket has its own lights (one lamp, plus a hearth glow for bakery, smithy and tavern).

## Licensing
`private:false` (the default) emits CC0 ids only. In the private build pass `private:true` and `place` swaps in pack ids with the same per-item fallback as wire-interiors.js.

## Notes and open points
- **Bug found in interiors.js (not fixed there):** `furnish()` reports reach 1.0 but in a narrow tavern (6 x 7 m, w5 seed 1 in my test) a row of two tables, chairs and barrels sealed off the north half once real walls were counted. `ENTER.layout` re-floods with a 0.25 m body and the real walls and drops the least useful block until at least 92 percent is reachable (1 item dropped over 336 rooms). Whoever owns interiors.js may want the same check there.
- Windows are `role:'window'` and the doorway panel is `role:'daylight'` (both unlit, fixed colours). A day-night tint is one line in the glue: loop `group.children` and recolour by `userData.role`.
- **Update (keeper and tint):** `ENTER.keeperSpot(room,shell,layout)` (also set as `shell.keeper` on entry, `{x,y,z,h}`, h=0 faces the door) gives a clear standing spot by the back wall for the shopkeeper or resident; in `onEnter`, place the person there (hide their outdoor body, show it again in `onExit`; business owner from `L.biz` or the lot's workers). `ENTER.tint.THREE=THREE` once, then `ENTER.tint(group,hour)` recolours windows and the doorway panel (day pale, dusk amber, night blue); call it in `build`'s result and when the hour changes.
- No second floor yet: halls have 1 to 2 floors outside, one room inside. A stair to a loft room is the obvious next step.
- The entry feel (fade plus own room, walk in versus press E) is a decision card for Forest; `mode` switches between the two.
