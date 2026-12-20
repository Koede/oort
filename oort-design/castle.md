> Decision (Forest, 3 Dec 2026; confirmed 20 Dec 2026, issue #137 closed): the full Queen and court stay. They are not in the town from the start. They appear as the castle emerges while the city grows (castle, Great Hall, plaza), and this reverses the earlier "distant crown only" idea. Nothing in this design is cut.

# Design: The Castle on the Hill (Crown Works)

Version 1.0, 26 Nov 2026. Specialist: castle design thread (Sonnet). Requested by Forest. Every number marked TG is a tuning guess. Plain words, no day numbers: stages open from city state, never from a date.

Reads with: Organic City Layout (section 16.2b foundational buildings, 16.4 affinities), World and Terrain spec, Simulation Core Spec v1.2 (section 10A), Procedural Architecture Kit, Buildings and the Great Bazaar, Footpaths, Lore: History and Factions, Festivals.

## 0. Summary

- A **different castle every game**. A seed, drawn when the Court first needs room, shapes the wall, the towers, the palace style, the garden and the order the inner buildings appear. Forest's rule: organic, never the same twice.
- It is built **only when the city is big enough to need a governing class**: the Court arrives at 300 people (Simulation Core 10A; the Queen herself walks in earlier, at about 48, unpaid, see layer A), and the castle grows as the Crown Chest, tithes, wardens and the Steward can carry it. It replaces the single "Court" row of layout section 16.2b.
- It stands on the **Crown shelf** (flat ground at 40 m) and its shoulders, beside the Great Diviner Tower, which stays outside and independent.
- **Stables are outside the curtain wall**, near a gate, downwind of the palace, with a short horse path to the knights' quarters (Forest, 26 Nov 2026).
- A full castle holds about 66 residents, costs about 33,600 dr in pieces and about 890 dr a day in wages. Both ramp with the Crown's real income. Nothing is ever fired and the city never stalls for it.
- Budget: at most 40 draw calls and 250,000 near triangles for the whole castle, under 8 percent of the 2.5 M frame.

## 1. Where it stands and how it fits the city

**Site.** The Crown massif (centre, z -140 to -230) has a flat shelf ring at 40 m, named in the layout as the Crown Court, Court-station only. The Great Diviner Tower sits on its axis at (0, -185). Starfall Grotto and its spring lie below at (12, -168). The castle takes the shelf's south, east and west shoulders. The North Ridge wall (66 m) is its backdrop and stays unbuildable.

**(Superseded 2026-11-27, Forest: the castle stands on the summit plateau and the Tower is INSIDE the walls, in its own close with a Seers' Gate; see modules/castle.ADOPT.md.)** Original text: **The Tower stays outside.** Lore keeps the Seers independent of the Court, so no wall swallows the Tower. A **Seers' Gate** in the wall faces the Tower forecourt. Never inside the wall, and the wall never blocks view corridors V1 and V2 (sea approach and plaza to the Tower).

**Reserve then survey.** When the layout's Court eligibility is near (population 240, TG) the Crown shelf plus a 20 m margin becomes **royal ground**: no other plots. At the survey (stage C1) the seed draws the plan from the ground and the footpaths as they are then, so the city's shape changes the castle's.

**Footpaths decide the gates.** The footpath rules stay in charge (Footpaths and Wayfinding page).

| Rule | Value (TG) |
| --- | --- |
| Main gate | Sits where the most-worn path crosses the wall line. The seed picks only among the top 2 crossings |
| Crucial paved paths | A wall never cuts a tier 2 or higher path. It bends or gets a gate at the crossing |
| Paths inside the wall | Become courtyard routes and stay walkable by their users |
| Wear in the ward | Paths in the castle wear and pave by the same rules. Builders pave the gate road to tier 4 (flagstone), the Queen's walk to tier 5 |
| Wall as terrain | The wall adds to the nav cost field as a barrier with gate cells as links. Rebuilt by the bake step, never by the mesh |

**Horse and cart road (finding for the world thread).** The access spine to the Crown tower is 234 m with 5 cliff cells crossed, so it includes stairs and ladder links. Horses and carts do not climb stairs (ANI-33 stays at the Cliff Gate yard). The knights and the stable need a **carriage ramp**: a bake-time route from the Cliff Gate yard to the south gate of the castle, grade 15 percent at most, switchbacks allowed, no stair marks. A new nav layer `horse` uses cells with grade at or under 15 percent and no stair link. The bake fails if the Crown shelf is not reachable by `horse`. It is the one terrain change this spec needs.

**Wind.** The sea wind blows uphill from the south. The main gate and the palace front face south and the sea. Smell goes north with the wind, so the palace must never be north of the stables (section 6).

## 2. When it comes: the trigger (emergent)

There is no day number. Two layers:

**Layer A, the Court arrives and the Pale Lodge (stage C0).** This is the old Court row, kept, and now the first step of the castle.

| Eligible when (all, TG) | Why |
| --- | --- |
| Population 300 or more | Simulation Core 10A: the Court arrives at 300 people and the Queen's stipend (120 dr a day) starts |
| Three villas and a working market | The old Court row |
| A Wardens' hall and the Steward's Office running | Order and bread are already someone's job |
| Crown Chest holds 12 days of Court payroll (about 2,160 dr) | The Chest can carry the stipend and the officers |
| Crown road at tier 3 to the Crown shelf | The Court can climb |

C0 arrives the way every foundational building does: the normal 16.2b chance per new building (6 percent plus 5 percent times n, pity cap 16), and the state eligibility above. **Two arrivals (settled 20 Dec 2026).** The live game stages the Queen in two steps. Queen Ysmeine herself walks in early, at about 48 people (the hamlet's civic roll in `hamlet.js`, which shifts it by up to 2 per world), with a small escort and no payroll, and ground is broken for the Great Diviner Tower. The Court proper arrives at 300 people: the stipend (120 dr a day) and officer wages start (`ecCourt` in `econ.js`), the Pale Lodge is rolled, and the Queen's household and escort walk up through the Cliff Gate and camp in a pavilion on the shelf until the Lodge has a roof. So "the Court arrives at 300" means the Court and its payroll, not the Queen's first appearance.

**Layer B, the Crown Works.** When the Lodge stands, a standing project **Crown Works** is entered in the Steward's ledger. It is not rolled by chance. Each stage (section 5) has a **gate** read from city state. A stage opens at the next dawn after its gate holds plus a short seeded pause (1 to 4 days). The gates read:

- population, and the Crown Chest's net income over the last 10 days minus current Court payroll (call it **surplus**),
- wardens' count, masons and quarry stone stock, Steward in office,
- the Court's own state (officers housed, royals arrived),
- the Chest never goes below its Reserve because of the Works.

**Replace in layout 16.2b.** The single Court row becomes:

| Foundational building | Eligible when (state, TG) | Unlocks | What residents get |
| --- | --- | --- | --- |
| Pale Lodge (Court house, castle stage C0) | Layer A table above | Crown road, tithe and laws, Crown Chest funds, the Court's festivals, the Crown Works project | Queen and court officers arrive; Court jobs |
| Crown Works (castle stages C1 to C8) | Lodge stands, then each stage's own gate | The castle, one part at a time | Knights, guards, stable hands, gardeners, royal household; tolls, patrols, royal events |
| Great Diviner Tower | Tower Fund full, **Lodge stands**, enough people | Unchanged | Unchanged |

The 16.4 line "Court needs quarters" keeps Crown shelf only. Stables keep their existing line (outside the walls, flank or rear, 30 to 60 m from a gate, downwind).

## 3. What the castle contains

E = essential (a castle needs it, and every seed gets it). R = recommended (high chance). O = optional (the seed decides). Kit modules are from the architecture page; new ones are marked NEW.

| Part | Class | Notes | Kit modules |
| --- | --- | --- | --- |
| Curtain walls and ramparts (wall walk, merlons, arrow slits) | E | Follow the shelf contour; wall 9 to 11 m high, 2.4 m thick, walk 1.6 m | `wall`, `parapet`, `bracket`, NEW `crenel`, NEW `loop`, NEW `battered_base` (uses `plinth`) |
| Towers | E | 6 to 11, round, square or D-shaped | `turret`, `drum`, `spire`, `dome` |
| Main gatehouse with portcullis | E | Passage, murder holes, toll window, leaves and portcullis animate | `arch`, `vault`, `wall_arch`, NEW `portcullis` |
| Courtyard and wards | E | 1 to 3 wards | `terrace` |
| Palace: great hall plus royal apartments | E | One of 4 styles (section 4) | `gable`, `hip`, `pilaster`, `balcony`, `frame` |
| Kitchens and larder | E | Beside the hall, smoke stacks | `stack`, `leanto` |
| Well and cistern | E | Water is a siege line and a garden line | existing well and cistern recipes |
| Knights' quarters and barracks (with armoury) | E | Near the main gate | `frame`, `gable`, `stair` |
| Royal housing for other royalty | E when a royal arrives | Lodgings in the palace wing, or a separate Dower House by seed | as palace |
| Garden | E | One of 4 types, section 4 | `canopy`, `terrace` plus plant instances |
| Stables (outside the wall) | E | Section 6 | `leanto`, `gable` |
| Treasury strongroom | R, always in the palace | Holds the Crown Chest as a visible chest and barred door | `vault` |
| Chapel or Starfall shrine | R, 70 percent (100 for the Devout seed) | Court shrine at Starfall Grotto fits | `drum`, `dome` |
| Seers' Gate and petition hall (open hall for tells and petitions) | R | Public face of the Court, quest hub | `arch`, `gable` |
| Dungeon and cellars | O, 60 percent | Sub-level behind the barracks. Cellars always, a cell block sometimes | `vault` |
| Postern and secret tunnel to the Starfall Grotto | O, 40 percent | "Hidden interior" destination (World spec). Found by a quest | `arch`, `stair` |
| Tiltyard | O, 35 percent | Festival jousts (Ice Queen's Court). Flat strip outside the wall | none (ground marks, rails) |
| Ice-house | O, 45 percent | Frost country custom. Stores bread and fish in hot months, adds a small mood buff | `vault` |
| Mews and falconry | O, 30 percent | Birds on the wing add life (ANI birds) | `canopy` |
| Glasshouse (orangery) | O, 25 percent | Needs an artificer in town | `frame` plus glass |
| Bell turret or clock | O, 25 percent | Needs an artificer. Rings the Court's hours | `turret`, `mechanism` |
| Comet balcony or observatory terrace | O, 30 percent | Starfall watching with the seers | `balcony`, `terrace` |
| Queen's Terrace over the sea | O, 50 percent | Set piece, sea view V1 | `terrace`, `balcony` |
| Banner mast | R | Flag shows when the Queen is in residence | none |

Further ideas: a **sally port** from the wall to the stable yard (a gate class, free), a **granary store** inside the walls that adds a small bread reserve (Steward may draw on it in famine), a **dower house** for a dowager, a **gate chapel** that doubles as a wedding place for festival quests.

## 4. Seeded variation: organic, different every game

**Streams.** `castleSeed = hash(gameSeed, "castle")`, split into streams `shape`, `towers`, `gates`, `palace`, `garden`, `order`, `names`. The plan is drawn once, at the survey (C1), from the then-current ground and paths, and saved in the game save as a small JSON (about 4 KB). Tests pin the game seed (20261126) so the castle is reproducible.

**Temperament** (the `order` stream picks 1 of 4; it weights everything else):

| Temperament | Wards and walls | Towers | Palace and garden | Order of inner parts |
| --- | --- | --- | --- | --- |
| Martial | 2 to 3 wards, tall wall | 8 to 11 | Plain hall, small garden | Walls, barracks, armoury first |
| Courtly | 1 to 2 wards | 6 to 8 | Large palace, large garden, glass | Hall and garden early, walls kept modest |
| Devout | 1 to 2 wards | 6 to 9 | Chapel dome, cloister | Shrine and chapel early |
| Frugal | 1 ward | 6 to 7 | Small keep, kitchen garden | Only essentials, optional parts rare |

**Wall shape.** Sample 24 rays from the shelf centre, take the contour of the highest flat ground (grade 22 percent or less, height at least 36 m) on each ray, then smooth and simplify. Classes by shape: **Crown** (round), **Tongue** (long along the ridge), **Spur** (triangular on a promontory), **Terraced** (stepped wards, an inner ward above an outer ward). Perimeter 280 to 420 m (TG). The wall is never a rectangle and never two games the same, because the contour comes from the heightmap and the seed changes the ray jitter and smoothing.

**Towers.** Count = round(perimeter divided by 38) plus a jitter of -1 to +2, clamped 6 to 11. Corners first (turn angle over 25 degrees), then each gate, then gap fill spaced 22 to 46 m with 4 m jitter. Shapes: round 60 percent, square 25, D-shaped 15, shifted by temperament (Martial likes square). Heights 14 to 20 m, never the same height twice in a row, no more than 2 same-shape towers in a row. Each tower gets a roof from a seeded pool (cone, flat parapet, dome, hip).

**Gates.** 1 main gatehouse (south, at the worn path), 0 to 1 Seers' Gate, 0 to 1 sally port to the stables, 0 to 1 postern. 1 to 3 total plus the postern.

**Palace style** (the `palace` stream, with temperament weights):

| Style | Look | Notes |
| --- | --- | --- |
| Hall and wings | Long great hall with two wings, a forecourt | Most common, 40 percent |
| Courtyard palace | Four ranges around a cloister garden | The Courtly and Devout favourite |
| Tower palace | Tall donjon keep with an attached hall | The Martial favourite |
| Terrace palace | Stepped halls following the slope, sea views | Needs a wide shelf (Tongue or Spur) |

Parameters: axis angle within 15 degrees of the ground's fall line, wing lengths 12 to 26 m, roof (hip or gable), dome chance 20 percent, 0 to 3 spires, balcony count 0 to 4, finial of the brass sun-ring. Colours: pale ashlar with blue-grey slate (the Pale Court look), cloth from the court cloth texture. Palace cost scales with the style (Tower palace least, Courtyard most).

**Garden** (the `garden` stream), set on the sheltered, sea-view side, never on the stable side:

| Type | Description |
| --- | --- |
| Terrace garden | Stepped beds, hedges, Pale Court Rose (PLT-20, blooms Brightwater to Greenledge) |
| Cloister garden | Courtyard inside the palace with a well-head, clipped Oort Ash (PLT-24) |
| Knot and orchard | Formal beds plus fruit trees, bees |
| Wild garden | Meadow grass, oaks, a pool, paths worn by the Queen |

Water comes first by hand (gardeners and porters carry it from the Starfall spring), then by an artificer lift. Manure from the stables enriches the beds (a small yield and bloom bonus, section 6).

**Inner buildings and order.** The seeded **order** is a dependency graph (the stages below) walked with weighted draws from whichever stages are open, so the order varies. The pool of optional parts (section 3) is drawn once at the survey: 0 to 6 parts depending on temperament and shelf size. State nudges the weights: a warden incident raises barracks, a festival raises hall and garden, a Torrent raises wall and cistern.

**Never the same twice test.** Across 30 seeds at least 25 differ in (shape class, palace style, garden type, order hash), and perimeter has a coefficient of variation of at least 0.15. A re-roll rule keeps two towers from matching within 24 m, as the architecture page does.

## 5. How it is built, progressively and emergently

The castle is a standing project of many small sites, built by the same builders and masons as everything else, with tiny bricks over many days and scaffolds visible (the existing scaffold kit and the arch centering stages). Walls rise in **lifts** and in **runs** between towers, each run its own small site, so the hill shows survey pegs and rope lines, then foundations, then rising course after course.

| Stage | Opens when (state, TG) | What is built | Pieces (TG) |
| --- | --- | --- | --- |
| C0 Pale Lodge | Section 2 layer A | Pavilion, then the Lodge (a fortified manor), palisade, well | 3,000 |
| C1 Survey and first ring | Population 360, at least 40 builders in town, surplus at least 1.5 times current Court payroll | Survey pegs and rope lines (the plan is drawn), main gatehouse, a low first wall around the Lodge yard | 6,000 |
| C2 Wall runs and towers | Population 450, 8 wardens, masons and dressed stone stock 120, Steward in office | Curtain wall, ramparts, towers, in runs. The seed sets which runs go first (gate outward, hill side first or sea side first) | 18,000 |
| C3 Hall and kitchens | Population 500, Hearth Fund healthy, wall at 60 percent | Great hall, kitchens, cistern | 11,000 |
| C4 Quarters | Population 550, surplus covers the knights' wages | Barracks, armoury, knights' quarters, then the **stable yard outside** with farrier | 11,000 |
| C5 Palace wings and royal lodgings | Population 650, hall roofed | Apartments, treasury, royal lodgings, chapel. Royals arrive when the lodgings are roofed | 14,000 |
| C6 Garden and courtyard works | Population 700, a cistern, gardeners housed | Garden of the seeded type, paving, fountain | 6,000 |
| C7 Optional parts | Each when surplus allows | 0 to 6 parts from section 3, one small site every few days, in the seeded order | 6,000 total |

**Piece scale (checked with the architecture thread).** At brick scale (0.5 x 0.25 m, two faces) a wall costs about 16 pieces per square metre, which would make a 300 m wall 10 m high about 48,000 pieces. So curtain walls, towers and gatehouses are built in **ashlar blocks of 1.0 x 0.5 m** (4 pieces per square metre, the rubble core drawn as unplaced fill and not counted): about 12,000 for walls and about 6,000 for towers, which matches C2. Hall, palace, kitchens, barracks, chapel and housing stay at brick scale (a 30 x 12 m hall 9 m high is about 12,000). Time: at 75 pieces per builder-day the castle is about 1,000 builder-days, so the 130 game day figure below holds only with about 30 builders (25 percent share). The economy thread must confirm the builder count in `econ_sim.py`; with fewer builders the castle simply takes longer. Module notes: `crenel`, `loop` and `portcullis` are instanced or animated fixtures, `battered_base` is `plinth` plus a batter parameter on `wall`, the gatehouse is a variant of the existing `gate` massing (Caravan Gate, 9.8), a tower massing is a variant of `drum` and `turret`. Each wall run is one small site.

**Update from the architecture recipes (section 9A of the architecture page, which wins on counts):** only the outer wall face is laid (single skin), buildings use 8 pieces per square metre, giving C2 about 19,400, C3 about 12,200, C4 about 12,650, C5 12,400 to 19,400 by palace style, C6 3,700 to 6,000 by garden, total 75,000 to 85,000 and 34,700 to 38,900 dr. About 1,300 to 1,430 builder-days: 130 game days needs 40 to 44 builders at the 25 percent cap (about 175 to 190 days at 30). The economy simulator (econ/CASTLE.md) finds the castle does not stall other builds, finishes in about 100 to 130 days, and says to use a Crown Chest share of 0.20 to 0.35 with the 25 percent builder cap, since labour is the limiter, not coin.

Total about 75,000 pieces, about 33,600 dr at 0.46 dr a piece (the Bazaar page's rate). All gates are state, never dates. A stage that opens early may run alongside its neighbour, so stages overlap.

**Pace and fairness.**

- The Crown Works draws only from the Crown Chest works line: a Chest share of 0.20 to 0.35 of surplus each day (default 0.30; labour, not coin, is the limiter), never below the Chest's Reserve, never ahead of Court payroll.
- At most 2 castle sites open at a time (site cap is 12), and the Works takes at most 25 percent of the builders. The Steward's dawn labour rule is unchanged: bread and harvest come first and crews are pulled off the castle first. The Court resents it, which is a quest hook.
- At TG numbers the whole castle takes about 130 game days of surplus. The economy thread should confirm that with `econ_sim.py`.
- Damage and Torrents never destroy parts. A flood closes a path, it does not undo a wall.

**Builder gate and logging (Forest's pace check).** The castle needs about 1,300 to 1,430 builder-days, so stage C1 also waits for at least 40 builders in town (130 days at the 25 percent cap; about 175 to 190 days with 30). The game code logs the builder count at C1 in the live build, because the economy simulator pools labour.

## 6. Stables outside the walls

Forest: royalty does not want to smell the horses, but the knights need them close.

**Site rule.** The stable yard is a separate small plot outside the curtain wall, scored by:

| Test (TG) | Rule |
| --- | --- |
| Distance | 30 to 60 m from a gate (the main gate or the sally port) |
| Downwind | Not north of the palace along the wind. The yard sits on the flank or rear arc, within 70 degrees of "downwind from the palace" |
| Flat | A pad of 40 by 25 m, gentle slope |
| Views | Not in corridors V1 or V2 |
| Road | On or beside the carriage ramp, so carts reach it with hay |
| Link | A short, graded path to the knights' quarters, at most 40 m, a **sally port** when it passes through the wall |

**What it holds.** Stables for 6 to 16 horses (about 4 riding palfreys, 2 to 6 destriers, 2 to 4 cart and pack horses; the Queen's riding horses use the pale Hill Horse model), a hay loft, a farrier's forge, a muck yard, a tack room and a water trough.

**Flows (through the footpath and economy rules).**

| Flow | Who and how |
| --- | --- |
| Hay and straw | Carted from the meadow and farms by cart horses on the carriage ramp. Hay is a bought good (the Crown pays, farmers sell). A hay shortage lowers the horse count and delays patrols, never starves them |
| Manure | Stable hands muck out each morning. A dung cart carries it to the castle garden and to farm plots. The garden gets a bloom bonus and a plot a small yield bonus (TG: plus 3 percent per cart) |
| Farrier | Works at the stable forge once a blacksmith exists in town. Before then a smith visits. Iron comes from the Blacksmith page |
| Horse paths | Horses walk any route with grade 15 percent or less and no stairs (nav layer `horse`). Each hoofprint seeds wear at weight 3 (TG), a cart horse 4, so the carriage ramp and the stable road show tier 1 early and are paved by builders as crucial once the stable is busy. Horses never use stairs |
| Wear and mud | Horse paths turn muddy in Dimwater (the nav cost rises). Builders pave them to tier 3 (cobble) first |

## 7. Who lives and works there, and the cost

Roles at full size (counts and wages are TG; wages are from the economy bands, in dr a day). Queen's stipend stays at 120 dr.

| Role | Count | Wage | Daily total |
| --- | --- | --- | --- |
| Queen Ysmeine (stipend) | 1 | 120 | 120 |
| Other royals (heir, dowager, cousins) | 2 to 6, default 4 | 50 | 200 |
| Chancellor, Herald, Chamberlain | 3 | 20 | 60 |
| Marshal (knights' captain) | 1 | 16 | 16 |
| Knights | 10 | 14 | 140 |
| Squires | 6 | 8 | 48 |
| Men-at-arms (castle guard) | 12 | 8 (warden band) | 96 |
| Stable master | 1 | 12 | 12 |
| Grooms and stable hands | 6 | 6 | 36 |
| Farrier | 1 | 10 | 10 |
| Kitchen (master cook, cooks) | 6 | about 8 | 48 |
| Servants, pages, maids | 8 | 6 | 48 |
| Gardeners (head 10, four at 7) | 5 | | 38 |
| Chaplain or ritualist, armourer | 2 | about 10 | 21 |
| **Total** | **about 66** | | **about 890** |

How it is paid.

- Everything is a Crown Chest transfer (10A). The Court is Station 5 and pays no tithe. Knights count as Station 3, men-at-arms as Hands, and they pay the tithe of that Station.
- Crown income is the readings share, tithes, dues and tolls. At TG numbers readings give about 2.1 dr a head a day to the Crown. The full roster needs about 890 dr, which the Crown covers at around 700 people, or less with tithes and tolls. The economy thread checks this.
- **Posts fill as income allows** (payroll may take at most 55 percent of Crown income). The first knights, grooms and cooks arrive first; unfilled posts wait. Nothing is ever dismissed, and a lean year keeps the roster flat. Gentle failure: the Chest's alms and IOU floor already applies.
- Knights and guards live in the castle and eat at the kitchens (bread from the bakery till, so the hamlet does not starve). Stable and garden staff live in the castle or in nearby houses by seed.
- Tolls: a Cliff Gate toll of 1 dr a cart (TG) goes to the Crown Chest once the main gate stands. Tolls are the Crown's new income valve; they never charge the player.

## 8. Effects on the city

| Area | Effect |
| --- | --- |
| Guard patrols | Men-at-arms patrol the Crown road, the plaza and the Cliff Gate by day with the wardens. Patrols follow the paths as people do. Night lanterns on the Crown road |
| Security | A **Crown Watch** score reduces theft and brawl events in the city; wardens still own the caves and the gorge rail |
| Order and mood | A small mood gain on the road below the castle (a city with a Court feels ordered). A small pressure from the tithe after a Torrent, as the Brass Fish Company already complains |
| Royal events | Royal progress (the Queen walks down the stair with an escort, crowds part, markets cheer), tournaments at the tiltyard, Sun-Ring Day, the garden opening, the Ice Queen's Court festival (F05) hosted in the hall |
| Quests | Petition to the Queen; the Steward against the Court over crews; a knight's errand (carry a message to the frost country); the stolen sun-ring crown; the missing stable horse; a rose for the Queen; the secret postern; a prisoner in the cells |
| Economy | Jobs for builders, masons and carters, a standing buyer of hay, bread, cloth, iron and roses |
| Lore | The Queen's lines ("a crown does not keep the cold out") get a place: the ice-house and the high terrace |

## 9. Player access

| Area | Access |
| --- | --- |
| Gate road, outer ward, petition hall | Public from dawn to dusk. The gate guards bark and greet the player |
| Chapel and the garden | Public on Garden Days (a festival), otherwise by favour |
| Stable yard | Public. Hay and horses can be fetched and visited |
| Inner ward, great hall, barracks, armoury | Restricted. Opened by a **Crown Pass** from a chain quest (+3 favour), an invitation to a feast, or a supply contract (the player delivers stone, hay or bread) |
| Royal apartments | Cutscene and quest only |
| Cells, tunnel and postern | Quest only, via the hidden-interior rule (World spec, discovery by a short quest plus brass key) |
| Night | Gates close at the late bell. A guard politely turns the player away or escorts them out. No fines. Gentle failure |
| Climbing the wall | Not allowed. Ramparts have a public stretch by the main gate once the wall is done, for the view |

The castle is both a destination and a skyline landmark visible from the plaza and the sea.

## 10. Crowd and performance budget

Budget: castle **at most 40 draw calls and 250,000 triangles near** (under 8 percent of the 2.5 M frame, inside the 1 M building share), and 66 people.

| Piece | Near LOD0 (TG) | Note |
| --- | --- | --- |
| Curtain wall | 30,000 | Merged by course into the 32 m chunk, shared |
| Towers | 24,000 | 8 at 3,000 (recipes: procedural-architecture.md section 9A) |
| Gatehouses | 12,000 | 2 at 6,000 |
| Palace | 40,000 | Style dependent |
| Keep or tower palace | 18,000 | Tower palace only (replaces part of the palace) |
| Barracks, kitchens, armoury, chapel, housing | 25,000 | 5 to 8 buildings, 3,000 to 5,000 each |
| Garden | 25,000 | Instanced plants |
| Stables | 6,000 | Outside the wall |
| Total full castle | about 175,000 to 190,000 | Under the cap |

- **LOD.** LOD0 within 60 m; LOD1 about 25 percent (45,000) to 150 m; LOD2 a single merged silhouette of about 8,000 triangles with arrow slits dropped, so the castle reads on the skyline.
- **Draw calls.** The wall and towers bake into 10 to 14 chunks (one structural call each) plus glass and emissive (about 10), plus instanced crenels and loops (1), roof tiles (1), banners (1), garden plants (3). About 35.
- **Instancing.** Crenels, loops, merlons, battlement caps, doors, windows, banners, garden plants, barrels, hay bales. Pieces are loose only on the 2 active castle sites.
- **People.** The 66 residents use the standard LOD tiers (full detail only near the player, shell and far crowd beyond). Interiors load on entry (hall, chapel). The castle adds no look-only crowd extras, only real townsfolk.
- **Mobile tier.** LOD0 at 25 m, towers drop to LOD1, garden plants instance at half density.

## 11. Minimal build order for the code and modeling threads

| Step | Work | Owner | Notes |
| --- | --- | --- | --- |
| 1 | `castle.json` schema and the seeded generator (wall polygon, towers, gates, palace style, garden, order graph), headless, with the tests in section 12 | Game code | No visuals yet; output a debug 2D overlay |
| 2 | Royal ground reserve, nav `horse` layer, carriage ramp in the bake, wall barrier and gate links | World and game code | The bake fails if the Crown shelf is not reachable by `horse` |
| 3 | Trigger and gates: Pale Lodge row in 16.2b, Crown Works project, Court arrival event | Game code | Uses the sim core and the Steward ledger |
| 4 | New kit modules: `crenel`, `loop`, `battered_base`, `portcullis` (and a gatehouse massing, a tower massing) | Architecture and modeling | Reuse `wall`, `turret`, `parapet`, `arch`, `drum`, `dome`, `spire` |
| 5 | Recipes: curtain run, 3 tower shapes, gatehouse, 4 palace styles, hall, barracks, kitchens, chapel, 4 garden types | Architecture | Data recipes in the live piece format, with stage fields |
| 6 | Castle stages C1 and C2 live (survey pegs, first ring, wall runs, towers) | Game code | First thing the player sees on the hill |
| 7 | C3 to C5, stable yard, hay and manure flows, farrier | Game code and economy | Roster fills with income |
| 8 | Garden, optional parts, royals, events, quests | Game code and narrative | |
| 9 | Performance pass, LOD2 silhouette, bake of the castle chunk | Game code | |

## 12. Tests

- Same seed, same plan (byte-identical JSON); 30 seeds give 25 or more distinct plans.
- Wall polygon is closed, never crosses a tier 2 or higher path, never blocks V1 or V2.
- Every gate is reachable by `walk` and the main gate by `horse`; the Crown shelf is reachable by `horse`.
- Stable yard passes all tests of section 6 on 30 seeds (never north of the palace, 30 to 60 m from a gate).
- Gates: no stage opens before its state holds (feed a table of synthetic states); the Chest never drops under the Reserve because of the Works.
- Roster: payroll never exceeds 55 percent of Crown income; no one is dismissed.
- Budget: the final castle is at most 40 draw calls and 250,000 near triangles in the stress scene.

## 13. Decisions and open questions

1. **Two layers or one.** Recommend two: Court arrives at 300 (as the economy already says), the walled castle grows after (stage gates 360 and up). Alternative: nothing until population 450 and the whole Court in a manor.
2. **Tower outside the walls** with a Seers' Gate (recommended). Alternative: enclose it.
3. **Garden public on Garden Days** (recommended).
4. **Carriage ramp**: the world thread must add it to the bake (needed for horses, carts and the stable). Check Crown-shelf grade and size on the real heightmap.
5. **Payroll cap and posts fill by income** needs a check with the econ simulator.

## Change log

- 26 Nov 2026: v1.0 drafted. Incorporates Forest's notes on stables (outside the wall, near a gate, short link to knights) and on organic, per-game castles built only when a governing class is needed.
