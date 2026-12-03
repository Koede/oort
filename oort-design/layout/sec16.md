## 16. Growth algorithm: the city lays itself out

Forest's intent: the game starts with only the essentials, and everything else grows in the spaces between them, led by footpaths, need and terrain, never by a fixed plan. The prototype `growth-sim.py` in this folder runs a simplified version of the algorithm below on the prototype terrain and measures it. Where a number comes from that prototype it says so. All other numbers are TG.

### 16.1 The opening hamlet

The game starts as a small hamlet with one builder. The live game (v10) starts with 65 buildings and 71 townsfolk, so this is a change to its opening state. The game-code thread needs to remove the pre-built town and seed the hamlet.

| Essential | Where | Why there | Standing on day 1 |
| --- | --- | --- | --- |
| Player's house | (10, -16), shelf | Already built, beside the Swallow | Yes |
| The Swallow (well and gauge) | (22, -24) | Water. The first seer reads the river here | Gauge pillar and a stone kerb |
| Mason's yard | (-46, -30), shelf | Stone work. Heaps on the path | Open yard and a shed |
| Stone ledge | (-100, -44), West Spur headland | A small surface outcrop 60 m from the yard, hand-quarried until the real quarry opens | Marker only, rough stone stock |
| Clay oven (bakery) | (30, -42) | Bread, the first need | Oven under a lean-to |
| First field | (92, -30), East Meadow | Wheat. One plot of eight | Ploughed plot |
| Two hovels | beside the path between the house and the yard | Beds for workers | Two small hovels |
| The Green | (0, -66), future Bazaar site | An open common with a cairn. Nothing built inside r 27 | Reserved ground only |
| Promenade gate | (0, 4) | The way in from the sea | A path end |

People on day 1 (11, TG): the one builder, one mason, one quarrier, two farmers, one baker, one porter, one junior seer at the gauge, Selvari the guide, the player, and one child of the farmers.

Starting stock (TG): 150 dressed stone, 40 beams, 30 bread. That is enough for the first two buildings, so the builder is never idle but is slow. Everything else comes from the yards.

The first paths are only the lines between these essentials: house to Swallow, house to yard, house to oven, house to field, house to gate. Nothing else exists.

### 16.2 Timeline: hamlet, village, town

The pace comes from one builder doing one site at a time. A small model (builder-days per building: hovel 8, house 12, workshop and shop 14, villa 22, tower 30; efficiency 0.75; one site per two builders plus one) gives these days. They are TG and move with the tuning table.

| Stage | Finished buildings | Population | Builders | Game day (model) | What unlocks |
| --- | --- | --- | --- | --- | --- |
| Hamlet | 1 to 8 | 11 to 40 | 1, then 2 at the third building (day 41), 3 at the seventh (day 76) | day 10 first building, day 76 for 8 | Sawpit (6 buildings). Hovels, houses, workshops only |
| Village | 9 to 40 | 40 to 250 | 3 to 6 | day 184 for 40 | The Green becomes the Bazaar site (14 buildings, day 110, the circle is laid in stages). Windmill (14). Real quarry (26). Hollow of Echoes shrine path (34). Shops and villas appear |
| Town | 41 to 150 | 250 to 2,000 | 6 to 10 | day 329 for 100, day 434 for 150 | Lantern Niche (48). Seer towers (70). Crown road and Crown Court (80). Great Diviner Tower (120 buildings and Tower Fund full). Aqueduct stage 1 (section 13.2) |

Builder arrival rule: a new builder arrives when the number of finished buildings reaches 3, 7, 12, 20, 30, 45, 65, 90 and 120, and a bed is free. The mason can take an apprentice, which is the story of the second builder. The steward still moves labour between trades.

Gates for the large unlocks (all TG): the Bazaar circle needs 14 finished buildings, 120 people, four trades with a workshop and a made road from the Green to the oven. The Great Diviner Tower needs 120 buildings, 1,000 people, the Tower Fund and the Crown road at tier 3.

Pace check: day 434 is about 58 real hours at normal speed (480 s a day). The hamlet, day 76, is about 10 hours. Forest wants it "a little slow", but this needs a decision on speed presets (see 16.10).

### 16.3 The algorithm

The layout is made by four loops that already exist plus two new rules. No loop knows the final shape.

1. **Seed anchors.** The essentials in 16.1 are placed. Each anchor reserves ground (the plaza r 27, others r 3 to 6) and is a destination.
2. **Desire and wear.** Every person makes trips between a home, a workplace, the oven, the Swallow and the Green. Trips use the slope-aware A* (section 9) and add tread to every cell they cross. Tread at 6 or more is a visible path (tier 1). This is the footpath design already in the game.
3. **Need makes a building** (16.4). Each dawn the steward compares needs to the buildings standing and opens a site for the largest unmet need. The need picks the building type and the Station.
4. **Site choice** (16.5). The site is chosen along the frontage of paths that are already worn, never on open ground and never on a path.
5. **Pioneer paths.** About one dawn in three, a new desire line is drawn out to open ground that is close to the edge of town (within 45 m of a building, on gentle slope, not on a path) and scored by what the next building wants there. This makes new frontage so the town keeps spreading. Without it the prototype stalled once the old paths were full.
6. **Wear shapes the next round.** Paths that many people use are cheaper, so traffic gathers into trunks, and streets thicken where people walk. Quiet spurs fade (tread decay). This feeds back into step 4.

Pseudocode for one site (steps 3 to 4):

```text
need  = argmax over needs of (demand - supply) weighted by stage mix
type  = building type for need and Station (16.4)
best  = none
repeat 260 times:
    cell   = random path cell with tread >= 6
    tang   = path tangent at cell (from the blurred tread gradient)
    side   = random left or right
    size   = type size x lognormal(sigma 0.2) for width and depth
    setback= by density at that spot (16.5)
    pos    = cell + normal * (setback + depth/2)
    yaw    = facing the path + normal(0, 7 degrees)
    reject if: sea, steep (section 10), within 5 m of water edge, on or touching a path,
               on occupied ground, closer than the gap to a neighbour,
               tall type inside a view corridor, pad height spread over 3.2 m,
               or frontage run without a passage (16.6)
    score  = 2.0*affinity(type,pos) + 1.0*neighbours(<=5)/5 + 1.5*flatness + 0.6*random
keep the best; if none, try a house with more tries; else wait a day and add a pioneer path
after building: spur from its door to the hub (wear 6) and to its workplace (wear 3)
every 9th building: a shortcut path between two neighbours (makes loops)
```

### 16.4 Which building goes where (need and Station)

| Need signal | Opens | Station | Where it wants to be (affinity) |
| --- | --- | --- | --- |
| Workers have no bed | Hovel (4 beds) | 1 Hands | Close to the yards and the ledge or quarry (within about 55 m) |
| Trades without a home near work | House | 2 Trades | Between yards and the Green, moderate frontage |
| A workshop trade has no workshop (sawyer, miller, mason) | Workshop | 2 Trades | Beside its yard, on the supply path |
| Population above what the nearest oven and well supply | Oven, cistern, well | 2 | Near the Swallow and existing paths |
| Money and footfall are high (10A) | Shop, inn | 3 Keepers | On the Bazaar ring and the Green roads, within about 45 m |
| Keepers want a better house and views | Villa | 3 Keepers | On higher ground facing the sea, within about 140 m of the Crown |
| Seers or Archive need a tower | Tower | 4 Tower and Guild | On convex ground (spur crests), never in a view corridor |
| Court needs quarters | Court house | 5 Court | Crown shelf only |

Stage mix (what the dice favour): hamlet is hovels 50 percent, houses 30, workshops 20. Village adds shops 12 and villas 9. Town adds towers 6 and more villas. Players see the mix change as the city matures.

### 16.5 Lots: size, setback, density

| Rule | Value (TG) | Why |
| --- | --- | --- |
| Lot size | type size times lognormal(0, 0.2) on width and depth | Variety without outliers. Measured plot area spread: coefficient of variation 0.43 in the prototype |
| Density gradient | `density = exp(-distance_to_Green / 110 m)` | Dense core, loose edge. Prototype: core is 4.1 times denser than the edge |
| Setback from the path edge | 1.5 m in the core, up to 5 m at the edge, plus up to 1.5 m of random | Tight streets in the middle, gardens at the edge |
| Gap to a neighbour | 1.5 m in the core, 3.5 m at the edge | Walls nearly touch in the core |
| Facing | door toward the path, yaw jitter ±7 degrees | No two doors line up |
| Corner plots | +15 percent size, prefer shops and inns | Corners are natural market spots |
| Depth along a frontage | at most 3 plots in a row within ±8 degrees yaw and ±10 percent width | Breaks up rows |
| Slope | plot rules in section 10 | Houses climb by contour rows |

### 16.6 Infill without clogging

- **Paths first.** A plot may never cover or touch a cell at tread 6 or more, and keeps a 1.5 m apron. Worn ground at tread 3 to 5 (a desire line not yet a path) also blocks a plot, so infill never cuts off a short cut.
- **Passages.** After a frontage run of 24 m without a gap, the next plot on that run must leave a 2 m passage. This keeps through-routes between streets.
- **Courtyards.** In any enclosed block over 900 m² (TG), the middle 20 percent stays free for a yard, well or garden. Builders put a well there when the block closes.
- **Gaps fill last.** Small gaps (under 40 m²) become yards, steps or stalls, not buildings.
- **Corridors.** The view corridors (section 11) are a hard no for tall types and a height cap for others. Prototype: no towers in the axis wedge.
- **Reserved ground.** Plaza, ring road, player's garden, yards, apron of the Swallow.
- **Second layer.** Aqueducts and decks follow the same path-first rule (section 13.3).

### 16.7 Keeping it varied: no grid

- **Terrain does the first job.** Slope cost bends paths, spurs and gorge force turns, and ledges break rows.
- **Noise.** A cost jitter of about 0.15 on every path cell and ±7 degrees on yaw. Lot sizes are lognormal.
- **Quarter personality.** Each district gets seeded parameters of ±20 percent on setback, density, height cap and plot size. The scholars' quarter is spacious, the shelf is tight and low.
- **Local rules per district.** The district table (section 7) sets which types are welcome, the height cap and a colour accent.
- **Rules against grids.** No two adjacent plots within 3 degrees of yaw. No more than 4 buildings on one line within 2 m. Paths longer than 60 m with under 10 degrees of total bend are bent by a waypoint in the A* cost (except the grand axis, which is switchbacked).
- **Landmarks.** Wells, trees, shrines and stone cairns are seeded at path junctions so each street has a feature.
- **Determinism.** Every random choice uses a named seeded stream per lot, so the same seed makes the same city.

### 16.8 How we judge "organic": metrics

Measured on 5 seeds in the prototype (150 buildings requested; the prototype placed 68 to 110, see 16.10). The grid baseline places the same sizes on a 24 m grid with straight streets.

| Metric | What it measures | Organic (prototype) | Grid baseline | Pass band (TG) |
| --- | --- | --- | --- | --- |
| Heading entropy of paths | Spread of path directions, 0 to 1 | 0.88 | 0.24 | at least 0.70 |
| Yaw dispersion of buildings | How varied building angles are, 0 to 1 | 0.81 | 0.00 | at least 0.60 |
| Longest straight run | Longest path run bending under 10 degrees | about 61 m | 296 m | at most 80 m (axis excepted) |
| Longest collinear row | Most buildings on one line, same yaw | 2.2 | 13 | at most 4 |
| Path sinuosity | Path length over straight distance between anchors | 1.74 | 1.00 | 1.15 to 1.9 |
| Plot area spread | Coefficient of variation of plot area | 0.43 | 0.32 | 0.30 to 0.60 |
| Neighbour gap spread | Coefficient of variation of nearest-neighbour distance | 0.15 | 0.20 | 0.10 to 0.30 |
| Density ratio | Buildings per area within 40 m of the Green over 90 to 150 m out | 4.1 | 2.4 | at least 2.5 |
| Frontage | Buildings with a door within 14 m of a path | 100 percent | 100 percent | 100 percent |
| Blocked paths | Buildings on a path cell | about 2 per run | 0 | 0 (the prototype has a small bug, see 16.10) |
| Corridor intrusions | Tall buildings inside a view corridor | 0 | not tested | 0 |

Notes on honesty: path turn rate (degrees per 10 m) was 40 against 0 for the grid, but the prototype's 2 m grid makes its paths jagged, so this number is inflated. In the game, measure turning on smoothed polylines sampled every 4 m, and treat the pass band as relative to the grid baseline (at least 15 degrees per 10 m, TG). Block shape irregularity (how un-square the blocks between paths are) did not tell the layouts apart in the prototype because cliffs and sea cut the grid blocks too. It stays as an informational number, not a pass test. Heading entropy, yaw dispersion, longest straight and longest row separated the two layouts cleanly.

Two further checks that need no maths: the squint test (blur the top-down screenshot, there should be no repeating pattern) and the orientation rose (a polar histogram of building angles should be near circular, not four spikes).

### 16.9 Tests and screenshots to prove it works

Automated (headless Node and Playwright, using the game's own simulation):

1. **Metrics harness.** Run seeds 1 to 20 to day 450 at fast speed. Assert the pass bands in 16.8 for each seed at 40, 100 and 150 buildings. Fail the build if any band breaks. Record the metrics in a table.
2. **Determinism.** The same seed twice gives the same building list and tread map hash.
3. **Opening state.** Day 1 has exactly the essentials in 16.1, 11 people, one builder, nothing inside r 27 of the Green.
4. **Builder timeline.** The first building finishes by about day 10, the second builder arrives at the third finished building, the third at the seventh. Compare to the table in 16.2 with a 25 percent tolerance.
5. **Path safety.** Zero plots on a tier 1 path, every door reaches the Green, no dead-end path longer than 40 m.
6. **View corridors.** Zero tall buildings in V1 to V5 at every checkpoint.
7. **Anchor unlocks.** Each unlock fires at its building count and not before.
8. **Performance.** Frame time stays inside the budget in 12.3 at 150 buildings.

Screenshots (same cameras every run, three seeds each, saved in `/mnt/project-files/oort-design/layout/shots/`):

- Top-down at 1, 8, 40, 100 and 150 buildings, with a path tread overlay on and off.
- Side by side with the grid baseline at 150 buildings.
- Heat maps: tread, density, and plot area, and an orientation rose.
- Ground-level walk shots from six fixed points: the gate, the Swallow, the Green, a village lane, a hillside stair, the gorge bridge.
- Skyline from the sea (V1) and from the Green (V2) at 40 and 150 buildings.
- A day-1 shot of the hamlet to show the starting state.
- A timelapse GIF from day 1 to day 450 at fixed camera.
- The worst seed of the 20 (lowest score), so we see failure modes, not just wins.

Human review: Forest looks at the top-down at 40 and 150 buildings and the walk shots and says yes or no. The metrics are a guard rail, not a taste test.

### 16.10 Prototype findings and open points

What the prototype showed: a hamlet of 8 and a village of 40 look organic and clustered; a 150-building town does not yet fill the hill. The prototype stopped at 68 to 110 buildings because its pioneer paths do not reach the steeper slopes. Needs fixing in the real version: let pioneer paths climb by contour (switchback target points), allow plots at up to 25 percent slope (section 10), and raise the number of tries when a district is nearly full. Two prototype faults to avoid: anchor roads wear far too dark and wide (cap tread at 60 and widen by tier instead), and a few spur paths ended on a building edge (end every spur at the door, outside the footprint).

Decisions for Forest:

- **Pacing.** At normal speed, day 76 (eight buildings) is about 10 real hours and day 434 about 58. Do you want a speed preset such as Slow (as designed), Brisk (3 times builder work) and a longer opening that stays slow, or just the existing Build slider?
- **Opening state.** Is the Bazaar site best shown as an open green with a cairn, or should it have a small well and a few stalls from day 1?
- **Stone before the quarry.** I added a hand-quarried ledge at the West Spur headland so the mason has stone from day 1. Is that right, or should the first stone come only from a stock heap?

### 16.11 Additions to the build order (section 14)

| Rank | Item | Effort | Depends on |
| --- | --- | --- | --- |
| 2a | Opening hamlet state (16.1), remove the pre-built town, builder arrival rule (16.2) | M | 1 |
| 5a | Growth algorithm: need-driven site choice, pioneer paths, lot rules, infill rules (16.3 to 16.7) | L | 2, 3, 5 |
| 5b | Metrics harness and screenshot suite (16.8, 16.9) | M | 5a |
| 5c | Unlock gates: Bazaar, quarry, shrines, towers, Crown (16.2) | S | 2a |

