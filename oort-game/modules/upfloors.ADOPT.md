# upfloors: rooms upstairs in shops and inns, and the rare founded storey (Hanging Streets batch 7b)

Forest, 3 Dec 2026: "Rooms only for shops and inns" for the extra storeys of grown houses (PR #104 ships the exterior only), and "some of the upper floors are also houses of their own, but it's rare. Some of the second floors are shops that start there, with floors beneath them that are empty."

Files: `modules/upfloors.js` (pure rules and room data, `UPF`), `modules/upfloors.i2.js` (two room programs spliced into interiors2.js), `src/adopt/upfloors.py` (glue, one IIFE), `modules/upfloors.test.js` (49,204 checks over 3,456 room variants), `qa/upfloors-walk.js` (enter, climb, descend, founded entry) and `qa/upfloors-rooms.js` (frames of every room kind, env BIZ and HOUR), `qa/upfloors-save.js` (save and load roundtrip) and `qa/upfloors-soak.js` (day soak). Hero frames in `shots-upfloors-2026-12-03/`. Needs `src/adopt/tall.py` (PR #104) for `L.storeys` and the Overwalk and balcony modules only for the balcony door move below. Without tall.py only the Inn (which already has an upper floor) gets rooms.

## What the player sees
- A business hall is any generic hall or pseudo lot whose room kind (`ENTER.kindOf`) is not house, cottage, villa, shack, quiet, temple or seer: bakery, grocer, fishmonger, smithy, workshop (mason), scriptorium or hall (office), granary, stable, and the Inn (tavern). Plain homes keep unoccupied, closed upper storeys exactly as before.
- Inside a business hall of two or more storeys the ground room has a timber stair climbing along a side wall (not the west wall when a balcony door is there). Walking into the foot of the stair fades to the next floor; each upper room has a stairwell in the middle of the street-door wall (the door is walled in), with a rail, and a stair up when another floor exists. Walking into the stairwell goes back down. The ground room's own door is the only way outside.
- Room kinds: inn = `guest` rooms (2 or 3 beds by size, bedside table, chest, washing bucket, lamp, rich pieces in a rich inn) on every upper storey, about half with a still guest standing in them (seeded copy of someone nearby, never a seated or child agent). Shops = `store` (sacks, barrels, crates, shelves, a ladder), `house` (living quarters) or, for a workshop or scriptorium, a workroom of its own kind, picked per floor by a seeded hash; two floors in a row are never the same room kind.
- Rare founded storey: once the town has 30 people (state, not a day number), each lot with a plain-home ground floor rolls once for each new storey from the second up: 4.5 percent a household's own home (`house`), 3.5 percent a shop that starts there (grocer, scriptorium, workshop, fishmonger or bakery). At most one per lot. The rooms below are empty and closed; the street door opens straight onto the stair and the player lands in the founded floor (storeys above it are extra rooms of the same household or shop); the stairwell on the lowest open floor leads back out to the street. The roll is a seeded hash of world seed, lot position and storey, so the same world gives the same lots. A log line announces it.
- The balcony door (`L.upDoor`, balcony.py) moves from the ground room to the floor-2 room for any lot that has a room on floor 2 (the existing west-wall stair door, now where the deck actually is). Lots without a floor-2 room keep it as before.
- Never in the first hour: nothing is founded below 30 people, and storeys only exist once tall.py grows them (18, 30, 55, 90 people).

## How it works
Same pocket room as before, one at a time. Stairs are the door's own trick: fade (0.28 s out, 0.28 s in), dispose the current room, build the next in the same pocket, put the player at the stair, fade back. `ENTER.shell` and `ENTER.layout` build each floor; `UPF.shellEdit` walls the street door in (upper floors), cuts the floor round the stairwell and adds steps, rails and shaft walls, or adds the stair body (ground and middle floors); `UPF.finish` clears furniture off the stair and its foot, adds the stair body as a block and drops the blocks whose removal reconnects the floor (66 pieces over 3,456 rooms), so every stair foot and stairwell is reachable (checked by flood fill in the test). Floors have their own seed (`baseSeed ^ f * 0x9E3779B1`); the ground keeps the lot's seed.

## Wiring (adopt)
`upfloors.py` does five `rep`s and one inlined block:
1. `interiors2.js`: the two programs before `const INT=` (kinds `guest` and `store`, palettes, tier 1; `INT.resolve` is wrapped so upper rooms take the business tier and story of the lot).
2. `enter.js` roomFor: `up` is false for lots whose floor 2 has a room (see balcony door above).
3. `wire-enter.js` build hook (`build:({room,shell,layout})=>{` also matches after bakeoven.py): `window.__UP.prep()` returns the layout of the floor to enter, editing `room` and `shell` in place so doEnter's own teleport and onEnter use them.
4. `onExit` calls `__UP.exit()`, and the end of `enFrame` calls `__UP.frame(dt)`.
5. Glue IIFE before `OORT.init`: dawn hook `upfloors` (order 70, rolls founded storeys), save section `upfloors` (order 72) holding `{F:{lotKey:{f,kind,shop}}, R:{lotKey:storeysRolled}}`. Old saves load unchanged (migrate gives empty sets); the roundtrip test passes.
Debug: `window.__UP` (`planOf(L)`, `make(L,f)`, `force(L,f,kind,shop)`, `rollAll()`, `cur`, `U`).

## What it needs from the tall-house module (PR #104)
- `L.storeys` (1 to 5) on every hall, kept in step with the height after a load (it is). The module also reads `L.wt` as a fallback.
- `L.done`, `L.tallUp` (no rooms or founding roll on a lot with a storey going up) and `L.noTall`.
- tall.js never grows lots with their own `door` (the Inn, workshop, market, shrine pseudo lots). The Inn already has a modelled upper floor so it gets guest rooms with no tall growth; if tall ever grows other door lots, `UPF.storeysOf` follows `L.storeys`.
- Nothing visible outside marks a founded storey (no lamp or sign yet). If tall wants a hook: `window.__UP.U.F[key]` has `{f,kind,shop}` per lot, key = `Math.round(x*10)+','+Math.round(z*10)` (the same key tall.js uses). A hanging sign on the founded storey is the obvious next touch.
- No pay() is involved: founding is a fact about who lives there, not a build. If Forest wants founded shops to trade, the shop rooms are already furnished as grocer, scriptorium, workshop, fishmonger or bakery with no keeper economy behind them.

## Not done
- No people upstairs except the still inn guests (and the keeper in a founded home or shop); nobody walks the stairs.
- The licensed pack models cannot load in this sandbox, so every upper room was reviewed with box stand-ins for furniture; the walls, stairs, stairwell, lighting and layout are real.
- Stairs only exist in the room swap; the outside does not show a stair for floors above the ground.
