# fishing.js: adoption note

Module: `oort-game/modules/fishing.js` (one file, global style like `smith.js` and `bazaar.js`, inlined inside the game closure).
Design it covers: Fishing v1.1 sections 2 to 5 and 8 (cove shoals, Quay boats, fishermen stand-ins).
The sea leviathan (Hillback, Living World v1.7 section 7A) was removed on 27 Nov 2026 by Forest's request; see section 12.
Every number is a tuning guess. Build.py and the main game file are not touched; wiring is for the Fable thread.

## 1. Build inline

Add `open('modules/fishing.js').read()` to the `talk` rep in `build.py`, in the same list as `smith.js` and `bazaar.js`
(it needs `scene`, `THREE`, `day`, `dayF`, `PL`, `tone`, `log`, `fast`, `OORT` from the closure). The file defines
`FI`, `FI_*` and `fi*` names only.

## 2. Wire (one line each, next to the other adopt lines in `oort-engine/adopt/e2-wiring.js`)

```js
OORT.sub('world.seeded', () => FI.init());                 // builds meshes once the scene exists
OORT.on('dawn', 'fishing', () => FI.dawn(), { order: 40 }); // after the core dawn (order 30)
OORT.on('frame', 'fishing', dt => FI.frame(dt));           // real seconds, not sim-scaled
```

Set the seed before `init` (`FI.seed = <the world seed>`), so the schools follow the world seed.

## 3. Feed the game state (the wiring thread maps the names)

Each frame or hour, call `FI.setContext({...})`. The module's defaults are clear, Steady, month 5, wind 0.2.

| Key | Values |
| --- | --- |
| `wx` | `clear`, `haze`, `mist`, `overcast`, `rain`, `downpour` (lower case) |
| `flow` | `Still`, `Steady`, `Swift`, `Torrent` |
| `monthIdx` | 0 to 11, Stillwane first |
| `wind` | 0 to 1 |
| `omenSea` | true for one day when the Omen Library sets the sea omen (the module clears it after the roll) |

The game's weather and flow variable names are not read in this module. Map them in the wiring step.

## 4. Quay and save

- `FI.setQuay(true)` when the Fishers' Quay (FM11, foundational) completes. Until then the sea shows shoals only,
  but no boats, pad, pier or fishers.
- Save (engine E4): `FI.save()` returns `{fish:{v,C,quay,total}}`. An old save's `lev` block is ignored on load. Restore with
  `FI.load(data)`. Register it as the `fish` section;

## 5. Events (posted with `OORT.post`)

- `fish.landed` `{day, fe, zone:'C', trips}` once a day when boats land. The economy thread sells it (no coin moves here).
- Sounds use `tone(f, d, v, t0)`. The crash is scheduled late by `distance / 343`.

## 6. What the module does on its own

- Stock: the cove stock regrows (r 0.08 a day, logistic) against a seasonal carrying level, and never falls below 30 percent.
  Fishers stop taking boats out under 40 percent, so the stock settles between roughly 0.5 and 0.8 instead of sitting on the floor.
- Trips: up to three boats (one cove boat, two skiffs) go out at 05:30 to 06:00 when the Quay stands, the wind is 0.7 or under,
  and the weather is not a downpour and the flow is not Torrent. Each trip is about 4.5 game hours.
- Shoals: 2 to 14 schools in the cove box (x -28 to 28, z 24 to 53 (0 to 45 m seaward of the cliff edge at z about 8), 1.5 to 5 m under the sea at y -12). Schools scatter when the
  player comes within 9 m, or a moving boat within 8 m.

## 7. Cost (for the living-world budget)

- Shoal fish: one instanced mesh, at most 200 instances (about 12 per school, 14 schools at most). CPU swim, not the shader swim.
- Quay: pad, pier and posts, 3 draw calls (only when the Quay stands).
- Boats: 3 groups, about 6 meshes, shown only when the Quay stands.
- Fishers: 3 instanced meshes (body, head, hat), up to 24 figures.
- Glint: 1 points object. Sparkle is strongest at dawn and dusk and off at night.

## 8. Decisions taken in this module (Forest or the owning thread to confirm)

1. **Effort rule.** Fishers stop taking boats out under 40 percent of the cove's carrying level. Without this the stock sat on the 30 percent floor for three years in the smoke test (not in the spec).
2. **Crew are drawn stand-ins.** Spec 4 and 5 say crew are real townsfolk. The module draws figures and holds the crew count; the wiring replaces the stand-ins once real agents hold these jobs.
4. **Axis.** The sea is taken to lie towards +z from the promenade edge (0, 4), and the cove box is at +z too. If the world's sea is on another axis, change `FI_BOX`, `FI_MOOR` and the arc centre in `fiLevStart` / `fiLevStep`.
5. **Yield.** With three boats the mean landing is about 220 fe a day (spec: about 130 for a city of 300 with one boat). These are tuning guesses for the simulator to check.

## 9. Not in this module (next steps)

- Cooking and selling fish (dishes, the Fish Desk, the price index): the economy thread consumes `fish.landed`.
- The river (Z-R, Fishing Stage, Weir, Silver Carp, Shoal Sign).
- Boat Shed and lugger; the player's rod; the Fisher's Notebook; Codex and barks.
- Shader swim, the cove depth mask, the Cove Stair and Cliff Hoist.
- Any personal-use model. The shareable build is procedural only.

## 10. Tests run (Node, headless, stub THREE)

- Syntax check: passes.
- 1,095 dawns (three game years): no exceptions, no NaN, cove stock between 0.49 and 0.78 of its level, about 220 fe a day when boats run.
- 150 game days of frames (21,600 frames): 25 sightings, 8 breaches, 24 gone (one still running at the end). Real durations 69 to 107 s.
  Breach share 8 of 25 (spec about 35 percent). Start hours fall in the listed windows.
- Save round trip shape checked (`lev`, `fish`).

## QA pass, 26 Nov 2026 (pipeline audit thread)

- `FI.seed` now defaults to `WORLD_SEED` in `FI.init` (without the wiring line every game had the same sea), and the save keeps `levLast` so the 36-hour gap between sightings survives a resume.
- **Blocker for adoption: the sea level.** The module draws at y = -12 (terrain spec v1.2), but today's game sea plane is at y = -64 and there is no cove notch. Adopt the visuals only after the terrain bake moves the sea, or set `FI_SEA` and `FI_PAD_Y` to the live values.
- `src/wire-fishing.js` and `src/found.js` (build thread) now wire the context and the Quay. Found.js makes the Quay eligible at pop 40; fishing.md says pop 100.

## 11. Fish model swap (private build, 27 Nov 2026)

- The module now takes an optional fish model: `FI.setFishGeometry(geo)`. Pass a BufferGeometry in the model's own space (no
  transform; apply the world matrix first). `FI.setFishGeometry(null)` goes back to the drawn fish. Returns true on a swap.
- `fiFishFit` centres the model, puts the long axis on z with the nose at +z and scales it to `FI_FISH_LEN` (1.3 m, the same
  length as the drawn fish). Vertex colours are used when the model has them. The school count and the 200 capacity are kept.
- The module names no model and reads no pack file, so the shareable build stays procedural.
- **Core thread (src/wire-fishing.js, `fiPack`):** replace the fish block with the call below. The module already does the
  fit, so the wire's own resize can go.

```js
const f=await pkGet('animal.fish');let m=null;if(f)f.traverse(o=>{if(o.isMesh&&!m)m=o});
if(m){m.updateWorldMatrix(true,false);const g=m.geometry.clone();g.applyMatrix4(m.matrixWorld);FI.setFishGeometry(g)}
```

- Test: `node modules/fishing.test.js` (headless, stub THREE, 21 checks: fit, nose orientation, swap, fallback, no colours).
  Not checked: how the fish look on screen. Look at a dawn shot in the private build before calling it done.

## 12. Sea leviathan removed (27 Nov 2026)

- Forest asked for the sea leviathan (Hillback) to be removed. Deleted from fishing.js: the model, the sighting roll and
  schedule, the breach and spray, the wake and splash rings, the leviathan sounds, the `leviathan.*` and `sky.gulls.hush`
  events, the save `lev` block and the QA sighting hook. Shoals, Quay boats, fishers, glint and the fish model are unchanged.
- `modules/leviathan.js`, `leviathan.test.js` and `leviathan.ADOPT.md` are removed. `modules/no-leviathan.test.js` checks that nothing
  in the game references it.
- Core thread (`src/wire-fishing.js`): remove the `FI.levRoot` line in the frame hook and the `creature.sea_leviathan` block in
  `fiPack`. Rebuild the game files after that.
