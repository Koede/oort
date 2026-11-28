# Kingdom of Oort: engine plan v1.2

26 Nov 2026 (v1.1 adds the game code thread's five notes: headless run, build-speed slider, staged RNG adoption, dawn and payday order. v1.2 adds section 12, which reconciles E5 to E7 with the crowds and traffic spec and the world and terrain spec). Owner: the game engine thread. Reads with HANDOFF.md (this folder), "Review: Game Architecture" and "Design: Simulation Core Spec" v1.2 in the Game Bible. This plan changes no live code. The game code thread owns `base.html`, the build and the live artifact; the engine thread delivers separate files that the game adopts one small step at a time.

## 1. Where we start

- One closure in `base.html` (707 lines) plus 9 injected files. `build.py` glues them with 40 exact-string patches (`rep()`), which is the most fragile part today: every new system hooks in by patching `dawn()`, `sim()`, `frame()` or `hud()` text.
- Loop: `frame()` splits real time into variable `sim(d)` steps of up to 0.12 s, so the sim is not deterministic across frame rates or speeds (x1, x6, x24).
- One global RNG `rnd()` for world, blueprints and sim; `Math.random` in terrain, trail dabs and bake colours.
- Render cost dominates (sim step about 0.1 ms; about 600 draw calls and 1M triangles for the seed town). Fixed pools (windows, halos, banners) fill silently at roughly 200 to 400 buildings. No save.
- The world is small and bounded (400 by 320 m on a 2 m grid, per the layout design). So "streaming" here means **render residency and LOD by distance**, not loading terrain from a server. Every chunk's data stays in memory; only its GPU detail level changes.

## 2. Engine rules

1. **Sim never imports Three.js.** Engine sim modules take plain data and return plain data, so they run in Node tests and later in a Web Worker.
2. **Fixed steps, deterministic.** Same seed plus same inputs gives the same town at any frame rate or speed.
3. **Named RNG streams only.** Visual noise uses its own stream and never touches sim streams.
4. **No silent caps.** Every pool grows or warns once.
5. **Hooks, not patches.** New systems register with the scheduler and event bus instead of `rep()`-patching game text.
6. **Budgets are measured.** Every system reports its ms per frame; the debug overlay shows them against the budget table (section 7).
7. **Small steps.** Each migration step ships on its own and keeps the game playable.

## 3. Packaging

Engine source lives in `/mnt/project-files/oort-engine/` as plain ES modules, one file per module, with Node tests in `oort-engine/test/`. It is bundled by esbuild (or a 30-line concatenating script if esbuild is unavailable) into one IIFE file, `oort-engine/dist/oort-engine.js`, that defines a single global `OORT`. The game's `build.py` inlines it with one `rep()` before the game script, the same way `oort-npc.js` is inlined today. No import maps, no extra published files, so publishing stays exactly as now.

Three.js is passed in (`OORT.init({ THREE, renderer, scene, camera })`), never imported, so the later upgrade from r128 is one change in one place. Nothing in the engine uses an r129+ API until that upgrade.

Each delivery bumps `OORT.version` and adds a line to `oort-engine/CHANGELOG.md`.

## 4. Module map

| Module | Job | Sim or view |
| --- | --- | --- |
| `core/clock.js` | Fixed-step accumulator, time scale, catch-up cap, interpolation alpha, game hour, dawn and season boundaries | sim |
| `core/rng.js` | Named seeded streams (`rng('blueprint.lot17')`), state get and set for saves | sim |
| `core/events.js` | Event bus: immediate `emit`, deferred `post` flushed at end of tick, typed catalogue | both |
| `core/scheduler.js` | Ordered systems per phase (dawn, hour, tick, frame) and a time-budgeted job queue for slow work (flow fields, bakes, sleep) | both |
| `core/store.js` | Entity tables: struct-of-arrays with generational ids for agents; small object tables for lots, buildings, workplaces | sim |
| `world/grid.js` | 2 m cell helpers, typed grids (tread, tier, solid, height), 8 m spatial hash for agents and blockers | sim |
| `world/route.js` | A* with node budget and LRU cache; flow fields per destination (spec 10.4) | sim |
| `render/pool.js` | Growable InstancedMesh pools with handles, swap-remove, dirty-range uploads, warning on growth | view |
| `render/chunks.js` | 32 m chunks; bake finished buildings into chunk geometry; LOD0, LOD1, LOD2 (spec 10.3); residency by distance; dispose | view |
| `render/crowd.js` | Hero, mid and far tiers for people (spec 10.6); hero slot hands off to `chars.js` `hiPose` | view |
| `render/cull.js` | Per-chunk frustum and distance culling, light budget (fixed set of real lights moved to the nearest lamps) | view |
| `assets/assets.js` | Asset registry: embedded JSON and binary blobs by id, lazy decode, promise cache, memory accounting; later GLB and KTX2 | view |
| `save/save.js` | The one save format (section 6): participants, versioned migrate, local storage, export and import file, dawn autosave | sim |
| `perf/perf.js` | Per-system timers, renderer.info sampling, quality tiers chosen from a start-up sample, F3 overlay | view |
| `worker/host.js` | Later: runs the sim in a Blob-URL worker and posts snapshots as transferable buffers | both |

## 5. Public interfaces (the contract)

These are the only names the game calls. Everything else is private to the engine and can change.

```js
// boot
OORT.init({ THREE, renderer, scene, camera, worldSeed, debug })

// clock and loop
OORT.clock = {
  TICK,                    // real seconds per sim step: 0.1 at adoption, 0.25 once render interpolation exists
  scale,                   // 1, 6 or 24 (the T key); multiplies steps per frame, never step length
                           // The build-speed slider (1 to 6) is NOT clock.scale: it stays an agent-level work multiplier in the game.
  advance(realDt),         // runs whole steps through the scheduler; returns steps run; caps at 32 and drops the backlog
  run(seconds, { step }),  // headless fast path: whole steps, no rendering, no 32-step cap; for seeding prewarm,
                           // the 8-day offline catch-up and every test. step defaults to TICK (bit-identical to advance);
                           // a coarser step (e.g. 0.25) is faster but is not bit-identical to a live run.
  alpha,                   // 0..1 between last two steps, for interpolation
  T, day, dayF, hour,      // game time (one day = 480 real s)
}

// scheduler: systems run in registration order within a phase
OORT.on('tick'|'hour'|'dawn'|'season'|'frame', name, fn, { order, at })
// Lower order runs first; ties keep registration order. 'hour' systems may pass at: 17 to run only at that hour.
// Within one step: time advances, then dawn systems (if the step crossed a day boundary), then hour systems
// (if it crossed an hour), then tick systems. This matches today's sim(), which moves T before running dawn().
// Today's dawn order maps to: smDawn (order 10), pvDawn (20), core dawn: bread, regrowth, steward, hmArrive (30..60).
// Payday: OORT.on('hour', 'payday', ecPay, { at: 17 }) runs once a day at dayF 0.708, after that hour's production ticks.
// Dawn fires at the day boundary (dayF 0) as in the live game; clock.dawnAt can move it to 05:00 later (spec 3.3).
OORT.job(name, fn, { budgetMs })   // fn is a generator; yields between slices; runs in frame slack

// events
OORT.emit(type, payload)   // immediate
OORT.post(type, payload)   // after the current tick
OORT.sub(type, fn) -> unsub
// catalogue v1: lot.started, lot.piece, lot.done, building.baked, agent.hired, agent.left,
// path.tier, flow.step, day.dawn, coin.paid, quest.*, save.done, pool.grew

// randomness
OORT.rng(name) -> () => [0,1)       // stable per name for this world seed
OORT.rng.legacy(seed)               // bit-identical to today's rnd() (mulberry32), so E1 can ship with no layout change
OORT.rngInt(name, n)

// entities
OORT.agents  // SoA table: id, x, z, y, heading, cls, job, task, lot, carry, npcSeed ... (spec 10.1, grows as adopted)
OORT.ids.alloc(kind) / free(id) / alive(id)

// rendering
OORT.pool(name, geometry, material, { initial, grow }) -> { add(matrix, color) -> h, set(h, ...), remove(h) }
OORT.chunks.addBuilding(lotId, { kind, x, z, rot, seed, pieces })   // pieces only needed for LOD0
OORT.chunks.update(cameraPos)       // residency, LOD swaps, cross-fades
OORT.crowd.update(cameraPos, agents)

// saving
OORT.save.register(key, { version, save: () => data, load: data => void, migrate: { [fromVersion]: fn } })
OORT.save.now() / OORT.save.load(blobOrString) / OORT.save.export() / OORT.save.import(file)

// performance
OORT.perf.time(name, fn) / OORT.perf.overlay(true) / OORT.perf.tier  // 'low' | 'mid' | 'high'
```

## 6. Save format (one format, versioned)

- Envelope: `{ magic: 'OORT', fmt: 1, game: <build version>, seed, savedAt, sections: { <key>: { v, data } } }`.
- Typed arrays (tread, tier, agent columns) are stored as `{ t: 'u8'|'f32'|..., b64 }`, gzip-compressed with `CompressionStream` when available.
- Each system owns one section through `save.register`: `clock`, `rng`, `stores`, `econ`, `agents`, `lots`, `paths`, `trees`, `house`, `player`, `guide`, `quests`, `dialogue`.
- Lots save `kind, x, z, rot, y, seed, placed, startDay, doneDay, builders`, never geometry: the blueprint is regenerated from its seed (needs migration step E4). Agents save `npcSeed` (HANDOFF item 6) and re-route on load.
- Load order: migrate each section to its current version, then load sections in registration order, then rebuild views.
- Storage: the artifact's per-viewer storage capability if the page declares it, else localStorage, plus export and import of a `.oort` file so a save is never lost. Autosave at dawn; keep the last 3.
- Test: save on day 25, reload, run to day 50; state hash equals a run that never saved (spec S9).

## 7. Frame budgets

Targets from spec 10.8 and the review, measured on a mid-range laptop at 60 fps (16.7 ms). Phone tier in brackets.

| Item | Budget |
| --- | --- |
| Sim on the main thread (before the worker) | 2.0 ms at x1, 4.0 ms at x24 |
| Sim apply and interpolation (after the worker) | 1.0 ms |
| Chunk and LOD management, job slices | 1.5 ms |
| Crowd update (pose for hero tier only) | 1.5 ms |
| Terrain and texture uploads (dirty rectangles only) | 0.5 ms |
| HUD and DOM | 0.3 ms |
| Draw calls | under 400 (150) |
| Triangles | under 2.5M (300k) |
| Real lights | 8 fixed, never toggled visible |
| Geometry GPU memory | under 400 MB (150 MB) |
| Scale target | 2,000 people, 150 fused buildings, 8 active sites, Great Tower |

## 8. Migration steps for the game thread

Each step is a separate delivery from the engine thread plus a small adoption change in `base.html`. Each ships alone and is checked by the existing `test/t.js` screenshots and a new determinism test.

| Step | Engine delivers | Game adopts | Fixes |
| --- | --- | --- | --- |
| E0 | `dist/oort-engine.js` with `init`, `perf`, overlay | One `rep()` in `build.py`; F3 overlay | Measuring before changing |
| E1 | `clock`, `rng`, `scheduler` | `frame()` calls `OORT.clock.advance(dt)`; `sim()` becomes a tick system at fixed 0.1 s; prewarm and offline catch-up use `clock.run`; `rnd()` first becomes `OORT.rng.legacy(20261126)` (same layout), then splits into streams (`world`, `sim`, `blueprint.<lot>`, `fx`), which changes the seeded layout | Determinism; the speed setting no longer changes outcomes |
| E2 | `events`, phase hooks | `econ.js`, `smith.js`, `paths.js`, `worksite.js` register `dawn`/`hour`/`tick` systems; about 15 `rep()` patches in `build.py` go away | Fragile build |
| E3 | `render/pool.js`, light budget | Windows, halos, banners and lanterns move to growable pools; lights by intensity | Silent caps, shader-recompile stutter |
| E4 | `save` | Per-lot seeds, ids instead of mesh refs in saved data, sections for each system, dawn autosave, export and import | Save and load |
| E5 | `render/chunks.js` | `complete()` hands the lot to `chunks.addBuilding` instead of its own baked mesh; meshes disposed, `L.ps` dropped | Draw calls and leaks at scale |
| E6 | `world/grid.js` spatial hash, `render/crowd.js` | `blocked()` and the interact search use the hash; `pose()` only for hero and mid tiers | Thousands of people |
| E7 | `world/route.js` flow fields, `worker/host.js` | Fixed destinations read flow fields; later the sim moves to the worker; sleep runs as a job | Path cost, sleep freeze |
| E8 | Three.js upgrade notes and light retune table | `base.html` becomes ES modules bundled by the same build; BatchedMesh for LOD1 | Old renderer |

E0 to E2 are small and remove most of the integration risk; E5 and E6 are what make thousands of buildings and people possible.

## 9. Risks

- **Two threads, one game.** The game thread is mid-way through layout and bazaar work. Mitigation: the engine thread never edits `oort-game/`; it delivers into `oort-engine/` and sends an adoption note per step. Adoption happens at a milestone boundary the game thread chooses.
- **String patches break when `base.html` changes.** Mitigation: E2 replaces them with registered hooks; until then each engine step needs at most one or two `rep()` lines.
- **Determinism leaks.** Any `Math.random`, frame-time dependence or object-key iteration in the sim breaks saves. Mitigation: a Node test runs 10 days twice and compares state hashes; debug builds warn if `Math.random` is called during a tick.
- **Step size change alters feel.** A fixed 0.1 s step is close to today's 0.12 s maximum, so walking and laying speeds stay the same; moving to 0.25 s waits for render interpolation.
- **r128 has no BatchedMesh.** Chunks use merged BufferGeometry per chunk per LOD, which r128 supports; BatchedMesh is an upgrade after E8.
- **Headless tests cannot measure frame rate** (software GPU). Counts (draw calls, triangles, ms of script) are exact; real frame rates need Forest's machine, so each perf step names one thing for Forest to check by eye.
- **File size.** The page is 3.1 MB, mostly `pack.json`. The asset registry decodes lazily after the first frame, so start-up time does not grow with content.
- **Usage.** One engine module per delivery, tested in Node, no subagents.

## 10. Adoption timing

The game code thread adopts E0 and E1 together at its next milestone boundary, after the river and organic plot growth work lands, because splitting `rnd()` into streams changes the seeded world layout. The engine thread builds E0 and E1 now and holds them until that thread says it is ready.

## 11. First delivery

E0 and E1 together: `core/clock.js`, `core/rng.js`, `core/scheduler.js`, `core/events.js`, `perf/perf.js`, the bundle script, Node tests (determinism at x1, x6 and x24 gives identical state; catch-up cap; boundary order dawn before hour before tick), and a one-page adoption note listing the exact `build.py` and `base.html` changes.

## 12. E5 to E7 reconciled with the crowd and world specs (v1.2)

Sources: `/mnt/project-files/oort-design/crowds-and-traffic.md` v1.0 and `/mnt/project-files/oort-world/world-and-terrain-spec.md` v1.0. Where those specs are more specific, they win, and the engine adopts them as below. Section 5 names stay; this section fixes their sizes.

**One grid, one chunk index.** The engine uses the world spec's frame: x -200 to 200, z -300 to 20, 2 m cells, index `i = iz*201 + ix` over 201 by 161 (32,361). The crowds spec counts 200 by 160 cells, so fields are sized to 32,361 to match the terrain index. Chunks are 32 m (16 by 16 cells, a 13 by 11 grid, 143 chunks). `world/grid.js` owns `cellOf`, `chunkOf` and the bounds, and `OORT.terrain`, nav, paths, plots, flow fields and building chunks all use it. Today's 170 by 115 game grid moves to this frame when the terrain work lands. That is the game code thread's step, and E5 to E7 assume it is done.

**Spatial hash and density grid (E6).** This replaces the 8 m hash in section 4.
- One 4 m hash (100 by 80 cells) for agents and static blockers, with a type bit. It is struct of arrays, cell lists are one `Int32Array` from a counting sort, and it is rebuilt each step for moving S0 and S1 agents. S2 and S3 agents are reinserted only when their cell changes. `blocked()` and the interact search read it.
- A density grid on the same 4 m cells: `Uint8` people per cell plus `Uint16` 10 s mean speed ratio. Wagons count as 4 people.
- The 8 m size is kept only for the nav cluster grid in `world/route.js`: component ids and portals for long A*.

**Crowd tiers (E6, render/crowd.js).** These replace the three tiers in section 4 with the crowd spec's four.

| Tier | Distance | Cap | Sim rate at TICK 0.1 s | Draw |
| --- | --- | --- | --- | --- |
| S0 hero | under 12 m, or in front, or talking | 24 | every step (10 Hz) | NPC builder skinned person, `hiPose` |
| S1 mid | 12 to 60 m, in frustum plus 10 m | 600 | every step moving, every 5th idle | InstancedMesh, bone-matrix texture, 12 archetypes |
| S2 far | 60 to 220 m, in frustum | 2,000 | every 5th step (2 Hz) | InstancedMesh, vertex animation texture |
| S3 unseen | outside | none | every 40th step (0.25 Hz), moved by elapsed distance | nothing |

Agents are staggered by `id % k`, so a 2 Hz tier costs the same on every step. Tier assignment runs twice a second in slices with 10 percent hysteresis. When TICK moves to 0.25 s, S0 and S1 run every step at 4 Hz and the renderer interpolates. Path wear uses the same distance rule in every tier, so trails form the same way whether anyone is watching. The scale target rises from 2,000 to **3,000 townsfolk**, with a 5,000 stretch check.

**Flow fields (E7).** These replace the Float32 fields of spec 10.4.
- A field is a `Uint16` cost-to-go (64 KB) plus a `Uint8` best-neighbour index (32 KB), keyed by (destination, class). Classes are person, cart and automaton.
- Fields are built by bucket-queue Dijkstra on integer costs (scaled by 16), as `OORT.job` slices of 1 ms. Fields are built on first use and kept in an LRU of 256 (at most 25 MB).
- Rebuilds happen at dawn and noon, which fold in the hourly jam mean, and per dirty field when a site finishes or a bridge or link opens.
- Homes get no field. A trip home follows the nearest district portal's field, then a short A* of 40 cells or fewer through the 256-route cache.
- Live jams never rebuild fields. They bias the choice only at decision cells, where the two best neighbours are within 15 percent, using the density grid.
- Off-mesh links (stair, ladder, bridge, ford, door) are records `{a, b, kind, cost, open}` read by Dijkstra. Stair and bridge costs include the expected wait.
- E7 splits in two. **E7a** is flow fields on the main thread, which the crowd spec needs before 500 walkers. **E7b** moves the sim to the worker later. All arrays are typed, so they transfer as they are.

**Chunk bake and residency (E5, render/chunks.js).**
- Terrain and buildings share the 32 m chunk ids, one residency state machine (`unloaded`, `queued`, `building`, `resident`, `disposing`) and one frustum test per chunk.
- LOD thresholds stay separate per layer:
  - Terrain: 110 and 220 m, from the world spec.
  - Buildings: brick LOD0 under 60 m (built on demand inside 80 m, dropped past 120 m), shell LOD1 to 250 m, merged chunk LOD2 beyond, from sim spec 10.3. Brick detail at 110 m would blow the triangle budget.
  - Both use 10 percent hysteresis.
- A chunk with an active site or a pad edit is pinned at terrain LOD0.
- Chunk builds and edit rebuilds go through the job queue, ordered by camera distance then heading. Edits come first.

**Access-spine validator.**
- The bake validator (world 12.2: every key place in the main component, cliff share, grades and seams) runs in Node.
- The engine supplies the shared pieces: `OORT.nav.components()` (flood fill over nav bits and open links) and the same integer cost function the flow fields use. A route the validator accepts is then one the sim can walk, rather than a Python `access-spine.py` result that could disagree.
- At runtime in debug builds, every nav edit (a plot reserved, a building finished, a link closed at Torrent) re-floods the touched 8 m clusters. It warns if a key place or an active job site has left the main component. In tests that fails the run.

**Budgets reconciled (replaces the section 7 rows they touch).** Combined, the three specs ask for more triangles than the section 7 budget allowed.

| Item | Laptop | Note |
| --- | --- | --- |
| Draw calls | under 400 | terrain at most 60, crowd at most 130, building chunks at most 150, trees, rocks, water, sky and HUD about 60 |
| Triangles | under 2.5M | crowd about 2.0M at full caps with 1,500-triangle mid figures past 30 m, terrain 31k, buildings 0.4M |
| Main-thread sim | 2.0 ms at x1, 4.0 ms at x24, at 3,000 agents | crowd P1 |
| Crowd CPU | 1.5 ms | tier update 0.2, S0 pose 0.8, instance writes 0.5 |
| Terrain CPU | 0.3 ms | chunk visibility and queue, no per-frame allocation |
| Job slices | 2 ms during load, 1.5 ms after | chunk builds, flow fields and bakes share one queue |
| Field memory | at most 25 MB | 256 fields |

**Decided 26 Nov (by the coordinator, open to Forest's override): keep 2.5M.** Mid (S1) figures use 3,000 triangles under 30 m and a cheaper 1,500-triangle body from 30 to 60 m. This leaves headroom for weaker machines and for art and architecture detail. Worst case: 200 near S1 at 3,000 tris plus 400 at 1,500 tris is 1.2M, S2 is 1.0M, and S0 heroes add about 0.2M, about 2.4M in all. The NPC builder's archetype bake must produce both S1 bodies. The cheaper body swaps at 30 m with the same 0.25 s dither and 10 percent hysteresis.
