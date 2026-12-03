> Version 1.0, 26 Nov 2026. Design only, no game code. Written for the game code thread, the engine thread (plan steps E6 and E7) and the simulation. Every number marked TG is a tuning guess and belongs in the TUNING table of the Simulation Core Spec. Effort: S is under a day, M is two to four days, L is a week or more.

Reads with: Design: Footpaths and Wayfinding (sections A, 4, 8), Design: Simulation Core Spec (8, 10.4, 10.6), Design: Engine Plan (E6, E7, section 7 budgets), Design: Organic City Layout and Terrain, NPC Builder notes (LOD table, atlas).

## 0. Summary and build order

Every person you see is a real townsperson with a job, a home and a wallet. There are no filler extras. That is only affordable if cost per person falls fast with distance and attention. The design has four layers, each cheap on its own:

1. **Routes** come from shared flow fields (one per destination), never from per-person search. A step is a table lookup.
2. **Bodies** avoid each other only when near the camera. Far away, people follow the field and the jam rules shape the crowd statistically.
3. **Capacity** is a rule on places, not on people: stairs, bridges, doors and plaza zones each have a flow limit, a queue and an admission counter. Jams come from those limits and nothing else.
4. **Drawing** uses four tiers. A few full skinned heroes, hundreds of instanced mid figures, thousands of far instanced figures, and nothing for people nobody can see.

Target: 3,000 real townsfolk on screen-eligible duty, stretch 5,000 (TG). Everything below is sized for 3,000 and checked at 5,000.

| Rank | Item | Effort | Why this place |
| --- | --- | --- | --- |
| 1 | 2. Spatial hash, density grid, tick tiers | M | Everything else reads them. Also fixes the linear `blocked()` scan (engine E6). |
| 2 | 9. Debug views | S | Cannot tune what you cannot see. Build the density and tier views first. |
| 3 | 3. Hierarchical flow fields | L | Lands with engine E7. Must precede 500 walkers (footpaths item 8). |
| 4 | 4. Local avoidance (near tier) | M | Makes plaza crowds look right. Small once the hash exists. |
| 5 | 5. Stairs, bridges, ladders as capacity edges | M | Source of the honest jams. |
| 6 | 8. Instanced mid and far tiers | L | Largest render win. Needs 12 body archetypes. |
| 7 | 6. Queues at shops and the bazaar | M | Needs shop door anchors from the shops thread. |
| 8 | 7. Jam cost into footpaths | S | Reads the density grid. One new term and one new job type. |
| 9 | 8b. Automaton and wagon traffic | M | Needs cart-class field and bays. |
| 10 | 10. Worker move of the whole crowd sim | L | Engine E7, later. Design here is already worker-safe. |

## 1. Hard limits this design works inside

| Limit | Value | Source |
| --- | --- | --- |
| World | 400 by 320 m, 2 m cells, 200 by 160 = 32,000 cells | Layout, Engine Plan |
| Sim step | 0.1 s real at adoption, 0.25 s after render interpolation | Engine Plan |
| Agent tick (spec) | 4 Hz base | Sim Core Spec |
| Main-thread sim budget | 2.0 ms at x1, 4.0 ms at x24 | Engine Plan section 7 |
| Crowd render CPU | 1.5 ms per frame | Engine Plan section 7 |
| Three.js | r128: `InstancedMesh` yes, `BatchedMesh` no, custom shader via `onBeforeCompile` | Engine Plan |
| Plaza | 40 m across in the current build, layout page says radius 27 m (TG) | Brief, Layout |

Open point: the brief says a 40 m plaza and the layout page says radius 27 m, so 54 m across. Numbers below use 40 m across (area 1,257 m2) because it is the tighter case, and give the 54 m figure beside it.

## 2. Agent tiers, spatial hash and density grid

### 2.1 Four simulation and render tiers

Tier is set by camera distance and view, recomputed twice a second per agent (spread over frames so no spike). Hysteresis of 10 percent on each boundary stops flicker.

| Tier | Where | Cap (TG) | Sim update | Avoidance | Draw |
| --- | --- | --- | --- | --- | --- |
| S0 Hero | within 12 m, in front of the camera, or talking to the player | 24 | 10 Hz | Full | Unique skinned person from the NPC builder (LOD0 or LOD1) |
| S1 Mid | 12 to 60 m, inside the frustum plus 10 m margin | 600 | 10 Hz moving, 2 Hz idle | Full | Instanced, baked skeleton animation, 12 body archetypes, about 3,000 triangles |
| S2 Far | 60 to 220 m, inside the frustum | 2,000 | 2 Hz | Lane offset only | Instanced, baked vertex animation, about 500 triangles |
| S3 Unseen | outside the frustum margin or beyond 220 m | no cap | 0.25 Hz | None | Nothing |

Rules.

- **Hard routes are the same in every tier.** S3 people walk the same flow fields; they just advance by elapsed distance. Wear deposits use the same distance rule (footpaths A6), so a path forms identically whether anyone was watching.
- **Promotion is free.** A person promoted to S0 or S1 is placed at the exact position the sim says, on the field's next step, with the pose chosen from their current state (walk, queue idle, work). No teleport and no pose pop, see the cross-fade in 8.4.
- **If a cap is hit**, the farthest agent of that tier demotes first. The plaza case (section 3.5) is built so the mid cap is not the limit in a normal view.
- Update cost is tiered on purpose: 3,000 agents at the table rates is about 24 hero and mid updates per frame at 10 Hz plus about 1,000 agent updates a second from S2 and S3 together. At 2 microseconds each (field lookup, hash move, deposit counter) that is under 0.3 ms per frame (TG, measure in test P1).

### 2.2 Spatial hash

- 4 m cells (finer than the engine's 8 m blocker hash, coarser than the 2 m walk grid), so a 1.5 m neighbour query touches 4 cells at most.
- Struct of arrays, no objects per agent: `x[]`, `z[]`, `vx[]`, `vz[]`, `tier[]`, `radius[]`. Cell lists are one `Int32Array` with counting sort rebuilt for moving tiers each sim step (about 1,000 moving S0 and S1 and the near edge of S2 at most). S2 and S3 insert only when their cell changes.
- Replaces the linear `blocked()` scan and the interact search (engine E6). Static blockers (buildings, props) live in the same hash with a type bit.
- Worker-safe: all arrays are typed arrays, so the later worker move (engine E7) passes them as transferable buffers.

### 2.3 Density grid (the one number everything reads)

A `Uint8Array` of people per 4 m cell (16 m2) over the walkable area, rebuilt from the hash each sim step. A second `Uint16` per cell holds the 10 s moving average of speed ratio (speed over free speed). Cost: one pass over agents, no neighbour reads. This grid drives jam detection (section 7), admission control (3.5, 6.3), the heat view (9) and the footpath jam term.

Density in people per m2 for a cell is count divided by 16 (a 4 m cell is coarse; the plaza zone counters in 3.5 are the real caps and use zone area).

## 3. Movement, flow fields and the plaza

### 3.1 Flow fields

The footpaths page already commits to flow fields per shared destination, rebuilt at dawn in the worker. This section sets sizes and the missing piece, homes.

- One field is a `Uint16Array` of cost-to-go over 32,000 cells (64 KB) plus a derived `Uint8Array` best-neighbour index (32 KB). An agent reads the 8 neighbours' cost-to-go and steps to the lowest; the cached index makes it one read when the agent is not on a decision cell.
- Build with Dijkstra over a bucket queue (costs are small integers after scaling by 16). About 1 to 2 ms per field in plain JS at 32,000 cells (TG, test P2), so 200 fields is a 0.2 to 0.4 s job, sliced at 1 ms per frame by the engine job queue (about 7 s of wall time, done during the dawn lull).
- **Which destinations get fields.** About 150 to 250 shared places: 60 shops, work sites, yards, plaza spokes and gates, cave mouths, temple, tavern, quarry, kiln. LRU cap 256 fields (16 MB at most). A field is built on first use and kept while any agent targets it.
- **Homes do not get fields.** A thousand houses would cost 100 MB. A trip to a home uses the field of the nearest district portal (about 40 portals: stair feet, bridge ends, gates, spoke mouths) and then a short A* of 40 cells or fewer on the existing 256-route LRU cache. Trips from home go to a shared field directly, because the agent is already in it.
- **Cost layers** in a field: ground cost by tier (footpaths item 1), slope cost (layout section 9), attraction (footpaths A4), wet or night modifiers, and a **class mask**: person, cart (no stairs, slope 0.15 or less, width 2.5 m or more), and automaton. A field is built per (destination, class). Cart and automaton fields are built only for sites that ship goods, so the count stays low.
- **Rebuild trigger.** Dawn for all fields, plus a single field rebuilt on demand when a site is finished or a bridge opens that touches its basin (not the whole set). A built or demolished building marks the affected fields dirty and the job queue refreshes them in order of use.

### 3.2 Jam bias without rebuilding fields

Rebuilding fields for live jams would cost the whole budget. Instead:

- Fields store only the slow cost (hourly mean jam from the density grid is folded in at the dawn and noon rebuild).
- Live jams act at **decision cells**: a cell where the two best neighbour costs are within 15 percent (TG). There the agent adds a live penalty `0.25 × min(1, density / 1.0)` to the candidate that has the higher density and takes the better one. The footpaths page says a cell with more than 6 walkers adds up to 25 percent; this is the same idea, measured in people per m2 instead of a count.
- Each agent has a fixed personal bias (up to plus or minus 8 percent, footpaths A4), so a stream splits instead of flipping as a block.

### 3.3 Reservations and speed

- Free walking speed 1.35 m/s adult, 1.1 elder, 1.0 child with a minder (TG). Cost-weighted speed as footpaths item 1: top tier is 27 percent faster than grass.
- Speed falls with density: `v = vFree × clamp(1.15 − 0.85 × density, 0.15, 1)` (TG, Fruin-style fit). At 1.0 per m2 speed is about 30 percent of free, which reads as shuffling.
- Heavy loads slow by 20 percent, wagons see 8.2.

### 3.4 Slopes, stairs and bridges as edges

Section 5. Short version: stairs, ramps, ladders and bridges are edges with a width and a flow limit, and the flow field cost of an edge includes its expected wait.

### 3.5 The 40 m plaza: density limits

Plaza area 1,257 m2 at 40 m across (2,290 m2 at radius 27). Minus the fountain, water-rite pool, stalls and the ring of benches (taken as 25 percent), walkable area is about 940 m2 (1,720 m2 for 54 m).

Levels follow Fruin pedestrian levels of service (real, widely used), then game rules on top.

| Level | People per m2 | m2 per person | People in 940 m2 | Look and rules |
| --- | --- | --- | --- | --- |
| A, free | under 0.31 | over 3.2 | under 290 | Everyone picks their own line. Quiet day. |
| B, normal busy | 0.31 to 0.43 | 2.3 to 3.2 | 290 to 400 | Normal market. No queues in open ground. |
| C, **soft cap** | 0.43 to 0.72 | 1.4 to 2.3 | 400 to 680 | Default admission limit: 0.6 per m2, about 560 people (1,030 at 54 m). Stalls start to cluster. |
| D, **festival cap** | 0.72 to 1.08 | 0.9 to 1.4 | 680 to 1,000 | Only on festival, flow rite or storm shelter. Speed about 40 percent. Mid cap becomes the real limit, so far-side people demote to S2. |
| E, jam | 1.08 to 2.2 | 0.45 to 0.9 | 1,000 to 2,000 | Shuffling, no overtaking. **Hard wall at 1.6 per m2** (about 1,500): nobody is admitted. |
| F | over 2.2 | under 0.45 | not reachable | Geometrically capped by body width (0.5 m shoulders, 0.25 m radius). Never allow. |

- **Admission is a counter.** Each plaza zone (split into 8 sectors of about 118 m2, TG) has a live headcount from the density grid. Above the soft cap, an agent whose goal is inside the zone and who is not already past the zone edge waits at the nearest spoke mouth for a free slot (up to 30 s, TG), or picks another shop that sells the same goods (shops may overlap goods, decided) or gives up and tells the sim "crowded" for the shop's footfall record. The wait is visible at spoke mouths as a thick, slow flow, which is the honest look.
- **Through traffic is always admitted.** Anyone crossing the plaza to get somewhere else is exempt from the soft cap, so a full plaza never blocks a district. They are admitted up to the hard wall.
- **Render check.** At the soft cap, about 560 people stand within 40 m of a camera on the rim. The mid tier cap of 600 holds them. Festival crowds above 600 demote the farthest, which is invisible from the rim (they are over 30 m away).
- A full plaza is also a route cost: sector headcount over the soft cap adds 10 percent to field cost for through trips next rebuild, pushing them to the ring road (r 32 to 34 in the layout).

## 4. Local avoidance (S0 and S1 only)

Cheap and good enough for the camera. S2 does not run this and S3 never does.

1. **Neighbours.** Query the 4 m hash for the 3 by 3 cells around the agent, keep the nearest 6 within 2.5 m (TG).
2. **Steering** is a small velocity-obstacle style step in the ORCA family, simplified: each neighbour with a closing velocity adds a half-plane the agent must stay out of. Resolve with one clipped projection, no iterative solver. Cost is about 3 to 6 microseconds per agent with 6 neighbours (TG, test P3), so 600 agents is about 3 ms per second of sim, trivially under the 2.0 ms budget at 10 Hz.
3. **Body size.** Radius 0.25 m adult, 0.2 m child. Personal comfort radius 0.5 m, relaxed to 0.3 m at density 0.8 per m2 and above so crowds can compress.
4. **Preferred velocity** comes from the flow field. Avoidance only deflects, so the field remains the single source of truth for where people go.
5. **Lanes.** Opposing flows on narrow ways form lanes from the right-hand bias: a lateral preferred offset of 0.3 m to the agent's right (TG) on any way under 3 m wide. This is cheap and gives believable lanes without the solver doing work.
6. **Anti-deadlock.** If an agent's speed is under 0.1 m/s for 6 s and its neighbours are the same, it takes a 1.5 m sidestep or waits at random for 1 to 3 s. After 20 s, it swaps to another route for this trip. Logged in the debug view as a stuck count.
7. **S2 lane offset.** Far people do not avoid each other. They carry a fixed lateral offset in a band of plus or minus 0.6 m across the path from their id, so streams look like streams and do not overlap into one line.
8. **Player.** The player is a regular neighbour. People ahead of the player get a 0.7 m clearance bias, so they step aside instead of being walked through.

## 5. Stairs, ramps, ladders and bridges

The footpaths page defines widths in cells (2 m). A stair is often 1 to 2 m wide, so this section defines them in metres. Proposed amendment: footpaths item 8 uses metres, below.

| Edge | Free speed | Capacity per metre of width (TG) | Both ways? | Notes |
| --- | --- | --- | --- | --- |
| Ramp, slope 0.15 to 0.35 | 1.1 m/s | 1.2 people/s | Yes, by lanes | Matches footpaths item 3. |
| Stairs, slope 0.35 to 0.6 | 0.7 m/s | 0.8 people/s | Yes if 2.4 m or wider | Real stair flow is lower than flat. |
| Switchback | 0.7 m/s | 0.8 people/s | Per leg | Landings (every 10 steps) are queueing spaces of 1.5 by 1.5 m. |
| Ladder | 0.4 m/s | 0.25 people/s total | No | One climber per rung span (3 m), see 5.2. |
| Footbridge | 1.2 m/s | 1.0 people/s | Yes if 2.0 m or wider | Cap in people per metre of length: 1.0 per m2, over that entry waits. |

### 5.1 Width classes

| Width | Rule |
| --- | --- |
| Under 1.5 m | One direction at a time, in 10 s windows (footpaths item 8). The side with the longer queue gets the next window. Child with a minder counts as 2 people. |
| 1.5 m to 2.4 m | Two narrow lanes, passing allowed only at landings. Capacity per metre is cut by 25 percent. |
| 2.4 m and wider | Free both ways, lane bias. |

### 5.2 Mechanism

- Each edge has a **ticket counter**: the number of people on it, and `capacity × width` seats. An agent entering the edge takes a seat; leaving frees one. The agent waits at the foot (queue slots, section 6) if there are no seats.
- Expected wait is added to the edge's cost when the field is built at dawn, using the previous day's mean queue (hourly). Heavy stairs cost more than a longer ramp, so people choose the ramp, which spreads the load.
- **Spill rule from footpaths:** more than 8 waiting and an alternative within 20 percent cost, then spill. Same rule, evaluated at the decision cell.
- Wagons and automatons never use stairs or ladders (class mask). A route with no cart-class path makes the goods trip use a carrier on foot (a porter, wage 8 drip) or fail the trip with a visible tag.
- Rule for bridges and the cliff stair, per the decision that bridges may cross the stair: a bridge deck is its own edge with its own ticket counter, and its piers are blockers in the hash.
- Climbing animation uses the same bake tier clips as walking (8.3). Stairs add a vertical offset from the stair profile, not a different clip.

### 5.3 Overflow looks

When an edge is full, people queue at the foot in a loose line that follows the edge, 0.7 m apart (idle with small shifts). The queue length is the edge's jam signal, used in section 7.

## 6. Queues at shops and the bazaar

### 6.1 Shop door queues

- Each shop has one **service point** (counter or door) and a **queue spine**: a polyline from the service point going outward along the nearest free path edge, up to 8 slots (footpaths spill rule), 0.7 m apart. The shops thread supplies the anchor; the spine is found at build time by a short walk outward over free cells and cached per shop.
- A customer at the front takes service time `T = 6 to 15 s` for a quick buy, up to 30 s for a custom order (TG). A shop with 2 clerks serves 2 at a time. Throughput of a one-clerk shop is therefore 4 to 10 customers a minute, which is plausible for a stall.
- **Patience** in seconds: 60 s for a quick buy, 120 s for a planned errand (TG). Past it, the customer leaves unserved and records a lost sale in the shop's footfall (economy loop, footpaths item 7).
- Queue slots are in the hash as soft blockers of radius 0.25 m, so passers-by walk around the queue, not through it. No queue enters a path narrower than 1.5 m; if free width after the queue would drop below 1.2 m, the spine ends earlier and the rest wait in a loose bunch.
- Slots release by shuffling forward when the front leaves. The visible shuffle is a 0.5 s move per slot, and uses the walk clip at 40 percent.

### 6.2 Bazaar browsing

The bazaar is not a queue. It is a field of browse points:

- Each stall owns 4 to 8 **browse points** on the customer side, 1.2 m apart. A browser takes a point, idles with a small turn animation for 8 to 40 s (TG), then moves on or buys.
- At most 6 browsers at a stall (TG). The rest take another stall in the same cluster or walk past.
- Stall clusters are the footfall driver in the heat view, since browsing agents add to cell density and the jam term.

### 6.3 Admission control, summarised

| Place | Counter | Cap (TG) | When full |
| --- | --- | --- | --- |
| Plaza sector | density grid | 0.6 per m2 | Wait at spoke mouth up to 30 s, then pick another place |
| Shop queue | slots | 8 | Spill to alternative shop (same goods allowed) |
| Stair edge | seats | by table in 5 | Queue at the foot, then spill rule |
| Work site | site slots | by spec | Site admission rule in the sim spec |
| Gate | seats | 1.2 people/s per metre | Queue on the approach |

### 6.4 Deadlocks

A queue chain can form a circle (people waiting for a place that is waiting for them). Detect: an agent waiting over 45 s whose waited-for place has only waiters. Break by letting the oldest waiter take a 3 s priority pass (go through without a seat). Logged in the debug view and in test T9.

## 7. Jam cost into footpath design

This is the link to the footpaths page. Three parts: measure, feed back, and avoid runaway.

### 7.1 Measure

Per 4 m cell, per game hour, accumulate `jamSeconds` for each agent step where the agent's speed ratio is under 0.5 or local density is at least 0.7 per m2 (TG). Stored as a `Uint16` hourly buffer like the tread deposit, added once an hour. A **jam hour** for a segment is an hour where the share of its cells with `jamSeconds` above 300 (TG) is at least 30 percent.

Proposed amendment to the footpaths page: the heat-view jam rule says "more than 6 walkers within 3 m for 10 s". Six people in a 3 m circle (28 m2) is about 0.2 per m2, which is free flow on the Fruin scale. Replace with: speed ratio under 0.5, or density at least 0.7 per m2, sustained 10 s. The routing jam cost (cell with more than 6 walkers adds up to 25 percent) stays in spirit, just measured by density as in 3.2.

### 7.2 Feed back (all inputs are slow and capped)

1. **Routing.** The hourly mean jam is folded into the next field rebuild as a cost bump of up to 25 percent. Live jams use the decision-cell bias in 3.2.
2. **Crucial score.** Add a term to the footpaths crucial score:

```
crucial += 10 × min(1, jamHoursYesterday / 3)      // a path that jams is a path people need
```

   A jammed segment is therefore more likely to be paved first, which lifts ground cost and speed.
3. **Widen job.** New job type, proposed for footpaths item 5 and B2: a **widen** job is queued when a paved or tier 3 segment has at least 3 jam hours a day for 3 dawns and a free edge cell on one side. It adds one cell of width (2 m) using the same paving materials and rate, and counts under the same cap of 1 builder per 15 workers. Hint text in the heat view: "Widen: Market Steps, 4 jam hours".
4. **Stair duplicates.** A stair edge with seat use above 90 percent for 3 hours a day twice running proposes a second parallel stair or a ramp (footpaths item 3 and 5). Same cap on suggestions, 10 day hide after a refusal.
5. **Shortcut hints.** The jam list in the heat view (top 5) feeds the shortcut offers in footpaths item 5: pairs whose detour is 25 percent or more longer and whose detour passes a jam.

### 7.3 Damp the loops

New loops for the spec's stability table:

| Loop | Damper |
| --- | --- |
| Jam, more paving, faster path, more traffic, more jam | The 40 percent attraction cap (footpaths A5), the 25 percent jam cost cap, and the widen job that raises capacity, so the loop ends. |
| Jam, spill to alternative, alternative jams | Personal bias plus the 20 percent spill window, so streams split instead of flip. |
| Jam seeds wear | **Jammed steps deposit at 0.5 weight.** Shuffling in place should not pave a plaza. |

## 8. Rendering: instancing, baked animation and LOD

### 8.1 What exists

The NPC builder produces unique people: a genome per person, a body retarget by bone, one shared atlas and material set, and LOD0 to LOD2. LOD0 and LOD1 are well over 3,000 triangles because the VRoid bases are high mesh, and the old approach cost about 30 draw calls a person. That is fine for 24 heroes and impossible for 3,000.

### 8.2 Body archetypes (the key trick)

Per-person unique skeletons cannot share baked animation. So below hero tier, people are drawn from **12 body archetypes** (TG): height short, medium, tall; build slim, average, broad; plus elder stoop and child. Each real person maps to the nearest archetype by genome. Everything that makes people look different stays per instance:

- skin, hair colour, garment colours and pattern index (the 19 atlas masks), hat and prop slot, as instance attributes (about 24 bytes per instance);
- height scale (plus or minus 4 percent) so the same archetype is never one clone;
- face detail only in S0 and S1 near; far is silhouette and colour.

Promotion from S1 to S0 swaps the instance for the person's unique build, matched in size within 4 percent by the archetype choice, so the swap is not visible with the 0.25 s cross-fade (8.4).

### 8.3 Animation baking

| Tier | Method | Why |
| --- | --- | --- |
| S1 Mid | **Bone matrix texture**: bake each clip at 24 fps into a texture of 3 rows per bone per frame; skin in the vertex shader. Per instance: clip index, time offset, speed scale. | Small (40 bones × 3 rows × all frames). Blends two clips for turns and starts. Shared across all archetypes of the same skeleton. |
| S2 Far | **Vertex animation texture (VAT)**: bake positions per vertex per frame for a 500 triangle mesh, 12 archetypes. | Cheapest vertex shader, no bone work. Only walk, idle and work clips. |

Sizes (TG): 40 bones × 3 rows × 192 frames (8 clips of 24) is about 23,000 RGBA16F texels, tiny. A VAT for 400 vertices × 96 frames (4 clips of 24) is 38,400 texels per archetype, 12 archetypes about 460,000 texels, under 4 MB at half float. Both are one-time bakes at startup or stored in the build (deterministic).

Clips to bake: idle (3 variants), walk, brisk walk, carry (barrow, sack, crate), climb (stairs), ladder, queue idle, browse turn, sit, work hammer, work carry, talk. The sit, work and talk clips are S1 only, S2 loops walk, idle and work only. Three.js r128 does this with `InstancedMesh` and an `onBeforeCompile` patch; no `BatchedMesh` needed.

### 8.4 Draw calls, triangles and crossfades

| Item | Count | Cost |
| --- | --- | --- |
| S0 heroes | 24 | about 24 × 5 calls with the shared atlas (TG, with the NPC builder at LOD0 or LOD1) |
| S1 `InstancedMesh` | 12 archetypes × 1 (+ 1 shadow pass for the nearest 200) | 12 to 24 calls, about 600 × 3,000 = 1.8 M triangles at cap |
| S2 `InstancedMesh` | 12 archetypes × 1 | 12 calls, about 2,000 × 500 = 1.0 M triangles at cap |
| Wagons, automatons | see 8b | 4 to 8 calls |
| **Crowd total** | | about 90 to 130 calls, about 3 to 3.5 M triangles at full caps (TG) |

- S1 shadows only for the nearest 200 instances, S2 never. Outlines only on S0 and the nearest 60 S1 (the toon outline shell costs a second draw).
- **Cross-fade** at tier boundaries uses a screen-door dither over 0.25 s (alpha-hash), not alpha blending, so instancing and sorting stay cheap.
- **Budget:** crowd CPU 1.5 ms (engine section 7), split: tier update 0.2 ms, S0 pose 0.8 ms, instance buffer writes 0.5 ms. Instance buffers use partial `updateRange` uploads, written only for agents whose tier is S1 or S2 and who moved.
- Frustum culling is done by us per tier before writing the instance buffer, not by three on the `InstancedMesh`.
- **Unique look budget.** There are 3,000 real people and 12 archetypes. With colour, pattern and hat variation (about 19 patterns × 8 palettes × 6 hats) the combinations far exceed 3,000, so no two nearby people read as clones. TG: test by counting identical neighbour pairs within 20 m (test V3).

## 8b. Automaton and wagon traffic

Numbers are TG. Counts cap at 60 wagons and 150 automatons across the city, since both exist to move goods between sites.

| Property | Wagon | Automaton hauler |
| --- | --- | --- |
| Footprint | 1.2 by 3.2 m (1 or 2 draft animals if the Bible has them) | 0.7 by 0.9 m |
| Speed | 1.4 m/s empty, 1.0 loaded, 0.7 on a ramp | 1.0 m/s, constant |
| Route class | cart (no stairs, slope 0.15 or less, 2.5 m wide or more) | automaton (ramps allowed to 0.35, 1.0 m wide, no ladders) |
| Wear weight | 3 (footpaths A2) | 1.5 |
| Draw | `InstancedMesh`, rigid parts, wheel spin by uniform | One `InstancedMesh`, VAT of a 4 frame clip |
| Tier | S0 to S2 like people, no S1 baked clips | Same |

- **Lanes and priority.** Right-hand travel. A loaded wagon has priority over pedestrians going the same way; pedestrians within 2 m ahead are asked to step aside by the avoidance (a velocity obstacle with a larger radius, 0.9 m). In plazas wagons slow to 0.6 m/s and use the ring road (r 32 to 34) rather than cross the middle.
- **Crossing.** At a junction, wagon vs wagon: the one with the longer wait goes first. Wagon vs crowd: the wagon waits when the crowd ahead is above 0.8 per m2 (it will not push).
- **Bays.** Each yard and site has 1 to 3 loading bays. A wagon uses a bay for 20 to 40 s (TG). Others queue in a lane (spine of length 3.5 m per wagon) up to 3, then park on the nearest free path edge, never on stairs.
- **Jam role.** Wagons count in the density grid as 4 people each, so they push jam cost and the widen job. They also deposit at weight 3.
- **Failure.** No cart class path, the trip tags "no wagon road" and the steward may queue a ramp or bridge job (footpaths items 3 and 5).
- **Automatons** do not tire, sleep or take wages. They are scripted to repeat a leg. They take the same flow fields as people, class automaton. Treat them as real agents in the hash and the tiers.

## 9. Debug views

One overlay panel, off by default, toggled by a key (suggested F3 on top of the engine's E0 overlay). Layers are independent so they can combine:

| Layer | Shows | Source |
| --- | --- | --- |
| Density | Colour per 4 m cell, Fruin scale A to F | Density grid |
| Speed ratio | Cell colour by mean speed ratio, red under 0.5 | Density grid |
| Jams | Pulsing ring per jam, top 5 list with click to jump | Section 7 |
| Tiers | Agent dot colours: S0 white, S1 green, S2 blue, S3 grey | Tier array |
| Flow arrows | Arrows of a chosen destination's field, pick by clicking a shop or site | Fields |
| Field cost | Contour lines of cost-to-go for one destination | Fields |
| Queues | Queue spines, slot dots, wait times | Section 6 |
| Edges | Stairs, ramps, ladders and bridges: seats used, queue length, throughput per minute | Section 5 |
| Wagons | Cart-class lanes, bays, wagon wait reasons | Section 8b |
| Neighbours | Selected agent's neighbour set and velocity obstacles | Section 4 |
| Agent inspector | Click a person: goal, field id, tier, state, wait reason, last tick, seed deposited today | All |
| Budgets | Bars per system against the engine's section 7 budget, with p50 and p99 over 5 s | Engine E0 |
| Seed and tread | Reuse footpaths item 4 (hidden seed too) | Tread texture |

Rules: every layer is one draw (a data texture or a point sprite batch), the panel costs nothing when off, and a **record 60 s** button dumps the density, jam and budget series to JSON for the test harness.

## 10. Test plan

All headless tests run in Node with the sim modules (no Three.js), deterministic seeds, and a fixed step. They are named so the game thread can add them to the existing `qa/` and `test/` folders.

### 10.1 Correctness

| Test | Setup | Pass |
| --- | --- | --- |
| T1 Field vs A* | 200 random start and goal pairs on the real heightmap | Path cost within 5 percent of A*. Fields never route through solid cells. |
| T2 Determinism | Same seed, 2 hours of game time, 3,000 agents, twice | Identical positions hash and identical tread buffers. |
| T3 No overlap | 600 S1 agents in the plaza at the soft cap for 5 minutes | Fewer than 0.5 percent of agent-steps with centres closer than 0.35 m. |
| T4 Conservation | Count agents at start and end, all tiers | Equal. No agent lost on tier change. |
| T5 Tier changes | Fly a camera across the city at 20 m/s | No agent teleports more than 0.15 m at promotion. Tier counts respect caps. |
| T6 Stair capacity | 400 agents queue for one 1.2 m stair, one-way | Throughput within 15 percent of 0.8 per s per metre. |
| T7 Opposing flows | 80 agents each way on a 1.2 m stair | Windows alternate, no deadlock, all pass within 6 minutes. |
| T8 Opposing flows, wide | 200 each way on a 3 m path | Two lanes form, speed ratio above 0.6. |
| T9 Queue deadlock | Ring of 6 shops with circular waits | Broken by the priority pass within 60 s. |
| T10 Shop queue | One clerk, arrivals at 2 per minute for 30 min | Mean wait and patience loss match a standard queue result within 20 percent. |
| T11 Plaza admission | 3,000 agents all heading to the plaza | Headcount never exceeds the hard wall. Through traffic is always admitted. Wait at spoke mouths under 30 s median. |
| T12 Wagon vs crowd | Wagon through the plaza at 0.6 per m2 | Wagon never within 0.9 m of a pedestrian, crowd does not block it more than 30 s. |
| T13 Jam feeds footpaths | Narrow stair with heavy demand for 5 dawns | Jam hours register, widen job or second stair is proposed, tread does not rise from jam shuffling (weight 0.5). |
| T14 Save and load | Save at noon with 3,000 agents and 40 queued, load | Resume with the same queue order and same tier. |

### 10.2 Performance, on the reference machine

The reference machine is a mid laptop: 4 cores, integrated or mid discrete GPU, 1080p (TG; Forest to confirm).

| Test | Setup | Pass (TG) |
| --- | --- | --- |
| P1 Sim soak | 3,000 agents, 8 game hours at x1 | Main-thread sim mean under 2.0 ms, p99 under 4.0 ms (engine section 7). At x24, under 4.0 ms mean. |
| P2 Field build | Full dawn rebuild, 200 fields | Under 0.5 s total CPU, no frame over 16.7 ms because of it (time-sliced at 1 ms). |
| P3 Avoidance | 600 S1 agents, 6 neighbours | Under 0.6 ms per frame. |
| P4 Plaza stress | 560 in the plaza, camera on the rim | 60 fps, crowd CPU under 1.5 ms, GPU under 12 ms, crowd draw calls under 130. |
| P5 Festival | 1,000 in the plaza, camera on the rim | 45 fps or better, mid cap hit, demotion invisible (visual check). |
| P6 5,000 stretch | 5,000 agents spread across the city | Sim p99 under 6 ms at x1. If it fails, the mid cap and S2 rates are the knobs. |
| P7 Memory | 3,000 agents, 256 fields, all textures | Under 160 MB crowd-related JS and GPU memory (TG). |
| P8 Draw load | Whole-city flyover | Triangle count under 4 M for crowd, draw calls under 130. |

### 10.3 Visual (a person looks, a script records)

| Test | Pass |
| --- | --- |
| V1 Tier cross-fade | Record a 60 s pass at S0, S1 boundary, no visible pop, no double bodies. |
| V2 Archetype swap | Hero to mid swap on 20 sample people: height within 4 percent, outfit colours match. |
| V3 Clones | In any 20 m radius view, fewer than 3 identical-looking pairs among nearby S1 people. |
| V4 Stair and queue read | Stairs and queue animations read as such at 30 m. |

### 10.4 Tuning runs

Run 10 seeds of each of: normal day, payday (17:00 route cluster), market day, flow festival (all in the plaza), storm (indoor rush). Record peak density per zone, jam hours per segment, stair seat use and mean queue wait. Compare with the caps in 3.5 and 5. The TUNING table gets every number marked TG.

## 11. Effort and ranked build order (restated)

| Rank | Work | Effort | Depends on |
| --- | --- | --- | --- |
| 1 | Spatial hash, density grid, tier selection | M | Engine E6 |
| 2 | Debug layers: density, tiers, budgets, agent inspector | S | 1 |
| 3 | Flow fields, hierarchical homes, job-sliced rebuild | L | Engine E1, E7 |
| 4 | Local avoidance for S0 and S1 | M | 1 |
| 5 | Edges with seats and queues (stairs, ramps, ladders, bridges) | M | 3 |
| 6 | Body archetypes, bone texture mid tier, VAT far tier | L | NPC builder |
| 7 | Shop queues and bazaar browse points | M | Shops thread anchors |
| 8 | Jam into footpaths: measure, score term, widen job | S | 1, footpaths B |
| 9 | Wagons and automatons | M | 3, 5 |
| 10 | Worker move | L | Engine E7 |

First deliverable for the game thread: items 1 and 2 (the hash, density grid and debug view). Together they remove the linear `blocked()` scan and give the numbers every later step tunes against.

## 12. Open questions for Forest

- Is the target population 3,000 on screen-eligible duty (this page's assumption), or more?
- Plaza size: 40 m across (this page) or radius 27 m (layout page)? Both are given in 3.5.
- Should a festival really let the plaza reach 1.0 per m2, with the mid cap demoting far-side people? Or keep the soft cap on all days?
- Do you want automaton haulers to share the wagon road class, or have their own narrow lanes (this page: own, narrower)?

## 13. Proposed edits to other pages (not made here)

- **Footpaths and Wayfinding:** item 8 stair widths in metres, not cells (section 5.1); jam rule in item 4 as speed ratio or density (7.1); jam term in the crucial score (7.2); widen job in B2 (7.2); jammed steps deposit at 0.5 weight (7.3).
- **Simulation Core Spec:** add a section for the density grid, tier caps, seats and queue counters; add TUNING keys: TIER_S0_CAP, TIER_S1_CAP, TIER_S2_CAP, HASH_CELL, PLAZA_SOFT_CAP, PLAZA_HARD_CAP, STAIR_FLOW, STAIR_FLOW_FLAT, QUEUE_SLOTS, PATIENCE_QUICK, JAM_DENSITY, JAM_SPEED_RATIO, JAM_BIAS_MAX, WAGON_CAP, AUTOMATON_CAP.
- **Engine Plan:** E6 gets the 4 m hash and density grid; E7 gets the field sizes and the class mask; a new crowd budget line for tier update and instance writes.
- **NPC Builder:** a baking script for the 12 archetypes and the bone matrix and vertex animation textures, deterministic, with a viewer check.
