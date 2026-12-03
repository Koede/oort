Draft v2.0, 26 Nov 2026 (Town Hall revision, section 0). Design only, no game code. Every number marked TG is a tuning guess. Built on the player's house module (oort-house.js), House interactions (HOUSE_01 to HOUSE_13), Item Catalogue v1.0, Shop Inventory Lists, and Currency and Barter v1.0.

## 0. v2.0: the house is the Town Hall

Forest (26 Nov 2026): "i want my house to be the town hall instead, with my living quarters incorporated in the upstairs loft". This section overrides anything below that says otherwise. Sections 2 to 9 and 11 now apply to the **loft quarters** in full and to the hall as noted in 0.5. Sections 10 and 12 to 14 are patched where they conflict. All numbers TG.

### 0.1 Concept and ownership

The limestone house at (10, -16) beside the Swallow is the town's hall and the player's home. The player is Keeper of the Hall by Crown charter. The ground floor is public and civic. The loft is private. Nothing about the site changes (layout spec keeps the house coordinates), so the town literally grows around its hall.

Decided here, flagged for Forest in 0.9: the Hall is player-held, with **no rent and no tithe** (the player is off the Station ladder, spec 10A.3 and 10A.8). Two ledgers keep the costs straight:

- **Civic stages (H1 to H3)** and the hall's running costs are paid by the Crown works budget (10A.6, civic buildings). The player does not pay.
- **The Keeper's wings** (the 8 extensions in section 10, plus all finishes and orders) stay personal and keep the decided payment terms: deposit, stage payments, Hearth Debt up to 200 dr (10A.11), soft gate, via Selvari.

Running cost: a Clerk at 8 dr a day (Station 3) once a Steward has arrived, plus about 2 dr a day for lamp oil and wood, from the Crown works budget. H3 adds 2 clerks and a herald, about 30 dr a day in all (TG, check against the econ simulator).

### 0.2 Layout and footprint

Starting house is unchanged outside: 12 x 10 m, verdigris cupola. Inside it becomes two levels.

| Level | Contents |
| --- | --- |
| Ground (public) | Hall floor with hearth (HOUSE_02), council table (HOUSE_06), Archive shelf (HOUSE_05, now the Town Archive), star-chart rug, lantern, door, basket (HOUSE_11), ledger lectern, petition board, Steward desk (when the Steward arrives). The Pool Room (divining pool HOUSE_13 and wash bowl) is on the east side behind a curtain, player and Selvari only. The old bedroom space becomes the Records Room (Steward desk and clerk). |
| Loft (private) | A mezzanine over the north half of the hall, about 12 x 5 m, reached by an enclosed stair at the hearth end (HALL_05). Holds bed (HOUSE_03), wardrobe (HOUSE_08), the player's writing desk (HOUSE_04), window seat (HOUSE_07) and a small brazier. The cupola sits above it, and the Observatory ladder (socket C) now rises from the loft ceiling. |

One-time module change, not player movement: HOUSE_03, 04, 07 and 08 move to the loft, HOUSE_12 stays with the pool. The "interactables never move" rule still holds for the player. IDs HOUSE_01 to HOUSE_13 do not change.

Footprint by stage (area at about 12.9 dr per m2, from the Moot House CU01 rate; the economy thread should reprice with the building pricing rule):

| Stage | Name | Adds | Footprint | Capacity | Cost, Crown works |
| --- | --- | --- | --- | --- | --- |
| H0 | Hall House | Start state | 12 x 10 | 8 seated or standing | none |
| H1 | Moot Hall | A bay built forward toward the path, new arched front door, Steward desk and clerk, moot floor | 12 x 16 | 30 | about 950 dr |
| H2 | Civic Hall | Upper gallery over the bay (public, separate from the loft), vault window onto the Crown Chest, paved forecourt 14 x 14 | 12 x 16 plus forecourt | 60, plus gallery 20 | about 1,350 dr |
| H3 | Great Hall | Two flanking side halls (Readings Desk, Chancery), herald lectern, festival floor opening onto the forecourt | about 22 x 16 plus forecourt | 100 | about 1,600 dr |

Reserved plot: the hamlet reserves a forecourt strip in front of the door from the start (like the plaza reserve), growing to about 36 x 30 m by H3. Path mouths on three sides of the forecourt must never be blocked. The hall grows forward to the footpath it faces, and the loft, wings and garden stay behind it, so sockets in section 10.1 are untouched. If a neighbour already stands on the forecourt strip, the stage waits and the planner picks another reserved lot, never demolishing a house.

### 0.3 Stages from emergent growth (no day numbers)

Each stage is a normal civic job that the Steward admits at dawn, drawn from the Crown works budget through site admission control like any other build. The trigger is a condition on city state:

- **H1 Moot Hall:** the Steward has arrived and open petitions have outgrown the board's 3 slots, or a Steward's Review has more attendees than the table seats.
- **H2 Civic Hall:** two or more faction chests exist and a festival or class tension event has had to stand in the forecourt.
- **H3 Great Hall:** the Court has arrived (herald, Chancellor) and river readings are being sold to the lowlands.
- A stall guard applies as in the layout spec: an idle hall trigger is retried, never skipped. The Moot House (CU01, buildings catalogue) stays a separate, later building the planner offers when the hall's gallery overflows. Until then the hall hosts town meetings.

### 0.4 What the player can do on each floor

| Place | Action | HALL id | Notes |
| --- | --- | --- | --- |
| Hall | Read the ledger | HALL_01 | Read-only: Crown Chest, Hearth Fund, Tower Fund, Granary Reserve, Water Fund, same data as the L key. The player cannot move coin out of the Chest. Does not pause time |
| Hall | Read the petition board | HALL_02 | Townsfolk needs from the needs overlay (spec 6.2). Take a job (feeds the quest journal) or forward to the Steward |
| Hall | Sit at the council table | HOUSE_06 | The Steward's Review every 7 days is held here: wage percent, cover numbers, one petition the player may table per Review. Host a meal for four stays |
| Hall | Speak to the Steward | HALL_04 | Dawn reassignment is announced here, the job queue card is read here, home commissions start here as well as with Selvari |
| Hall | Ring the hall bell | HALL_06 | The existing tell-the-town rule, spoken from the hall step (Court tell fee stays 25 dr) |
| Hall | Read the Archive | HOUSE_05 | Unchanged |
| Hall | Open or close the hall | HOUSE_01 and HALL_07 | The door opens to the town from dawn to dusk by itself. The player can close it, which pauses petitions and visits (gentle, nothing is lost). The loft stair is always private |
| Hall | Civic dressing | edit mode | See 0.5 |
| Hall, H2 and up | Vault window, forecourt festival floor, Readings Desk | HALL_09 to HALL_12 | Festival venue for festivals.json. On a Torrent warning the hall opens as a shelter for the lower path |
| Loft | Everything personal | HOUSE_03, 04, 07, 08, edit mode, Selvari | Sleep, write, wardrobe, window seat, full customization (sections 2 to 9), Study, Guest room and Observatory loft |

Hall prompts are new text for the lore thread to write in the Writers' Style Guide voice.

### 0.5 Customization in the hall

- **Loft:** sections 2 to 9 as written. Visitors who go up (Selvari, friends at Known or better) trigger the section 9 reactions.
- **Hall:** the player may re-skin walls, floor, banner, sigil, lamp style and hangings, and swap council chairs and benches for variants. No loose personal clutter on the ground floor (civic dressing only, 20 items). The clearance rule widens to 1.2 m from the door to every civic interactable.
- Edit mode is refused in the hall while a meeting or Review is in session. Selvari waits on the forecourt bench, and her menu stays closed during a meeting (HSEL says so).
- Hall finishes cost the same as section 11 finishes. The Keeper pays, so a hall re-skin never draws on the Crown Chest.
- Section 9 visitors now also include any townsperson in the hall on business, with a 1-day cooldown per NPC. Hall lines use HALL_xx and read tags from the hall, not the loft.

### 0.6 The Keeper's wings, remapped

| Extension | Now sits | Note |
| --- | --- | --- |
| Terrace | Forecourt side ledge (socket L) | Also the speaking terrace for festival days |
| Cellar | Under the hall (socket D) | Personal house store as before. The Crown vault window is separate (H2) |
| Kitchen | Beside the hearth (socket W) | Also serves hall feasts, cooks for festival tables |
| Study | Loft dormer on the north side (socket N, loft level) | Personal |
| Guest room | Loft east end (socket E1, loft level) | Personal |
| Shrine | East of the Pool Room (socket E2) | |
| Workshop | Garden behind the hall (socket G) | |
| Observatory loft | Cupola, ladder from the loft ceiling (socket C) | Needs Terrace, Study built, Seers Trusted, as before |

The ladder in 10.2 is unchanged. Rank 1 ("3 in-game days lived in, 10 loose items placed") counts loft items only.

### 0.7 Conflicts checked

- **Organic layout:** house coordinates kept. New: forecourt reserve and the hall as a growth anchor (no new district rules). Builders for hall stages come from the normal pool, so a big hall stage slows house building, the same trade-off as the aqueduct.
- **Economy:** no rent, no tithe for the player. Hall stages are civic works. Spec 10A.8 rent for NPC homes is untouched. Check: Crown works budget at hamlet start is small (about 600 dr in the econ report), so H1 waits behind essentials, which is the intended pace.
- **QoL list:** fast travel gets Home as a destination, the forecourt. The Home key goes to the loft door. The away recap shows hall lines ("Review held, 3 petitions waiting"). The 8 game day offline cap stands. The hall cannot be demolished. Gentle failure: the hall never closes on its own. Map and ledger do not pause time (decided). The L ledger and the lectern show the same numbers.
- **Decided items kept:** interactables re-skin only, no furniture crafting, soft-gate coin for the wings, Selvari does the customization, small hamlet start.
- **Moot House CU01:** now a later second venue, not the first.

### 0.8 NPC routing and footpaths

- The hall is a key place. At the hamlet start the crucial-path rule already treats house to Swallow, yard, oven, field and gate as the first links, so the hall door becomes the hub of the earliest paths and they pave first (tread tiers as in the footpath spec).
- Daily schedule slots: the Steward and clerk work 09:00 to 16:00 at the Steward desk. Petitioners walk in during open hours. Every 7th day the Review sends one representative per faction (cap by stage capacity) along free routes, so wear on the hall paths peaks on Review days, capped at the 40 percent path attraction of the sim spec.
- Real townsfolk only, no look-only crowd extras (decided). If the hall is full, the rest stand in the forecourt. Interior LOD: render the current level only. Entering the loft hides the ground floor.
- The loft is a gated region of the navigation data. Only Selvari and invited friends enter. Flow fields for everyone else stop at the stair.
- A night rule: the public leaves at dusk, the door closes, the hall lamps dim. Torrent warnings override it (shelter).
- Players may flag "pave soon" or "keep wild" on the hall approach like any other path. The forecourt is never wild: its three mouths are paved to tier 3 at H2.

Budgets: the 150 draw call cap is per frame and counts the current level only. Hall shell baked to 3 calls. Interior about 40 calls at H0 and 70 at H3 (TG), loft 30, never rendered together. Triangles: loft 12,000, hall stages 14,000, 22,000, 34,000. Save adds a `hall` object (stage, petitions, civic dressing) and bumps `v` to 2 with a migration.

### 0.9 Open questions for Forest

1. Rent: none (confirmed by Forest as default, 26 Nov).
2. Moot House CU01 stays a later second venue (confirmed default).
3. The player attends and tables one petition per Review (confirmed default).
4. The hall door is public by day, loft stair private (confirmed default).

### 0.10 Build order for the game code thread

| Rank | Step | Effort |
| --- | --- | --- |
| 1 | Module: loft mezzanine and stair, move HOUSE_03, 04, 07, 08 up, level-aware `inside()`, cutaway and colliders, Records Room | L |
| 2 | Hall interactables: ledger lectern, petition board, council table Review hook, hall bell, door open hours (HALL_01 to HALL_07) | M |
| 3 | Navigation gate for the loft, key-place and schedule slots for Steward and clerk, forecourt reserve in the layout code | M |
| 4 | Customization split: loft full, hall civic dressing, edit-mode refusal during a meeting, save v2 and migration | M |
| 5 | Steward's Review event at the table and petition flow from the needs overlay | M |
| 6 | H1 stage job, triggers from state, Crown works payment | L |
| 7 | H2 and H3 stages, vault window, Readings Desk, shelter rule, festival venue hookup | L |
| 8 | Selvari forecourt bench, meeting-closed line, hall reactions HALL lines | S |
| 9 | Remap the 8 wings to the new sockets (section 0.6) | M |

Steps 1 to 5 of the old build order (layout table, finish API, banners) still come first for the loft. Step 1 above can run in parallel with old rank 1.

## 1. Principle

The limestone house stays the house, and from v2.0 it is the Town Hall with the player's quarters in the loft (section 0). The player dresses it, they do not rebuild it. The 12 x 10 m starting footprint, three rooms (hall, bedroom, bath), the verdigris cupola and the divining pool are fixed. Later the player can add rooms and wings through upgrades (section 10). Everything else is a slot the player can change. Customization is slow and earned, matches the town's tiny-bricks-over-days feel, and never blocks the 13 existing interactions.

## 2. What can be customized

| Area | Options | Fixed |
| --- | --- | --- |
| Furniture | Move, rotate, swap or remove "loose" pieces: table, 4 chairs, armchairs, side table, dresser, bench, chest, desk, desk chair, towel bench, planters, jars | The 13 interactables are re-skinned only (decided 26 Nov). Each can be swapped for a variant of the same kind, but not moved or deleted |
| Walls | Interior finish per room: limestone, whitewash, pale plaster, blue-wash (dyeworks), timber panelling | Structure, openings, door |
| Floors | Per room: flagstone, cypress boards, herringbone brick, river-pebble mosaic (bath only) | Floor height |
| Rugs and hangings | Rugs, tapestries, banners | The comet-eye tapestry slots stay as default hangings and can be swapped |
| Roof and verdigris | Roof tile (clay, slate, glazed blue), verdigris tint on cupola and trim (3 steps: fresh, aged, deep) | Roof shape, cupola |
| Banners and sigils | Door banner and one interior banner. Sigil from a list: comet-eye (default), flow marks (Still, Steady, Swift, Torrent), class marks, faction marks once Kin rank | No free-text or custom images (keeps art quality and avoids moderation) |
| Lighting | Lamp style (tallow, brass, cave lamp), lamp colour warm or cool (2 presets), hearth fuel, porch lanterns on or off, a "dim at night" toggle | Light count cap (section 7) |
| Divining pool | Rim stone (limestone, basalt, celestial-flecked), gem plate set (4 colours matching the flows), spout (brass, bronze tongue). The pool behaviour and 4 flow steps never change | Position, water logic |
| Garden and terrace | Front garden beds, olive trees, bench, woodpile, water barrel, stepping stones, a rooftop or ledge terrace (unlock) with 2 seats and a telescope mount | Cliff edge, doorstep |
| Exterior | Plinth colour band, shutter colour, door colour, window box plants, porch hood trim | Walls and footprint |

Rule of thumb: swap and recolour is cheap and always allowed. The 13 interactables stay where they are, and loose furniture must never block them (section 5).

## 3. How items are earned and bought

Everything uses the existing economy. No new currency. Home items are Item Catalogue entries plus a few new home-only IDs (prefix HM-) that follow the same tier scheme.

| Source | What it gives | Rule |
| --- | --- | --- |
| Shops (Shop Inventory) | Crocks and jugs (Pottle's Crocks), lamps (Brightbrass, Pim's Lantern Stall), candles (Candlewick), cloth for rugs and banners (Quickthread, Fenwick's Vats), glass panes and bottles (Nym's Glasshouse) | Coin price follows tier: T1 1 to 5 dr, T2 10 to 20 dr, T3 40 to 80 dr, T4 200 dr, T5 1 ring or more |
| Barter | Swap a catalogue item for a home item within one tier | Needs Known contact. Court and Seer trade is coin-only at T4 and up |
| Crafting by artisans | Out of scope for now (decided 26 Nov): the player does not craft furniture. Artisans sell finished pieces in shops | Revisit after the first release |
| Favour | Top favour rank (Sworn) unlocks one faction item per faction: sigil, banner, a wall piece | Not buyable with coin |
| Quests and discoveries | Rare finds from house rare lines (the cloak, the next-spring reading), festivals, and town milestones | One-time unique items, cannot be sold |
| Town growth | New finishes unlock as the town builds the matching trade: dyeworks gives blue-wash, glassblower gives panes, brassfounder gives brass fittings | Ties home to the ever-building city |

Tiers (TG): starter set free (what the house has now). T1 and T2 items fill most of the first 2 hours. T3 items arrive after the first few in-game weeks. T4 and T5 are late game goals. Selling back: 50 percent of price (TG). Placed items go to the house strongbox if removed, never lost.

Storage: a "house store" of 200 item stacks (TG), separate from the 30-slot purse.

## 4. Edit mode and UI

Entry: press the Home key or use a new interactable, the "Plans table" in the hall (adds HOUSE_14, prompt "Rearrange the house"). Selvari opens edit mode from her menu (section 11), and the Home key or the Plans table are the quiet routes. Edit mode works only inside the house or on its terrace, and not during a divining vision or while an NPC is talking.

Edit mode:
- The roof cuts away (setCutaway) and the camera lifts to a three-quarter view. The player can still walk, but they freeze while holding an item.
- Left panel: category tabs (Furniture, Walls, Floors, Hangings, Lights, Garden, Exterior) with an item list and a counter for the budget bars (section 7).
- Hover shows a ghost. Click picks up, scroll or Q/E rotates, click places. Green ghost means valid, red means invalid, with a one-line reason.
- Surface finishes use a paint-bucket tool: pick a swatch, click a room or wall.
- Buttons: Undo and Redo (20 steps, TG), Store (put item away), Reset room, Done. A "Revert" restores the state from when edit mode opened.
- Controller and keyboard: all actions reachable without the mouse (section 8).
- A "Visit view" button toggles a normal first-person walk-through for a preview before leaving edit mode.

Voice: item names and prompts follow the Writers' Style Guide (short, concrete, dry). New lines go in House interactions.

## 5. Placement rules and snap grid

The town has no grid, but the interior needs a small one for tidy results. This grid is for furniture only. It is a piece-sizing aid, not a layout grid.

- Snap grid: 0.25 m position steps, 15 degree rotation steps (TG). Hold a modifier for free placement at 0.05 m steps.
- Slots: each item has a type: floor, wall (centre height 1.4 m, TG), table-top, ceiling hook, window sill. Items snap to the nearest matching surface.
- Footprint check: no overlap with walls, other floor items, doors, windows or the pool basin. Wall items cannot cover openings.
- Walkable clearance: every interactable's "stand" point must stay connected to the door by a path at least 0.8 m wide (TG). A flood-fill on the 0.25 m grid checks this. If a placement would block it, the ghost turns red.
- Stacking: only items marked stackable (jars, books, plates) go on table-tops, up to 4 per surface (TG).
- Locked anchors: the 13 interactables (bed, hearth, pool, door, wardrobe and the rest) and the windows. They can be re-skinned but never moved.
- Colliders: placed items add simple box colliders to the existing blk list.
- Per room limit: 40 loose items (TG).

## 6. Save format

Small JSON, autosaved when edit mode closes and on a 60 second timer if something changed. Fits the autosave and away summary feature in the QoL design.

```
{
 "v": 1,
 "finish": { "hall": {"wall":"whitewash","floor":"flag"}, "bed": {...}, "bath": {...} },
 "roof": { "tile":"glazed", "verdigris":2 },
 "ext": { "plinth":"blue", "shutter":"cedar", "door":"oak" },
 "pool": { "rim":"basalt", "plates":"flow", "spout":"brass" },
 "light": { "style":"brass", "tone":"warm", "porch":1 },
 "sigil": { "door":"comet", "inner":"swift" },
 "items": [ { "id":"HM-T2-014", "x":3.25, "z":-1.5, "ry":90, "y":0, "on":null } ],
 "store": { "HM-T2-014": 2 },
 "unlocked": ["blue-wash","glazed"]
}
```

Notes: positions are in house-local metres with 0.25 snap so they compress well. Item IDs reference the catalogue, not meshes. Size target: under 8 KB for a full house (TG, about 100 items). A "v" field with a migration function keeps old saves valid. A load that finds an unknown ID replaces it with a placeholder crate and logs it, it never fails.

## 7. Performance limits (tuning guesses)

The house is built from many separate meshes with a procedural painted-texture set and has no merging or instancing today. Customization adds items, so budgets apply.

| Budget | Limit (TG) |
| --- | --- |
| Draw calls, house and garden together | 150 at most, aim for 100 |
| Triangles, house | 150,000 |
| Dynamic lights | 6 shadowless point lights in view, with the rest baked as emissive glow sprites |
| Shadow casters | The sun and the hearth only |
| Texture memory | Reuse the existing painted texture set. Each new finish is a tint or one new 512 px tile. Maximum 24 distinct textures |
| Loose items | 40 per room, 100 total |

Methods:
- Repeated pieces (chairs, plates, candles, jars, books, planters) use InstancedMesh grouped by item type.
- When edit mode closes, static items in a room are merged into one mesh per material. Interactables stay separate.
- Finishes change materials, not geometry, so a re-skin costs no extra draw calls.
- Far LOD: from outside the house, only the exterior shell, roof, banner and garden render. Interior items turn off.
- The edit-mode budget bars show draw calls and lights used, and the Done button refuses only if the hard cap is exceeded.

## 8. Accessibility

- Every edit action has a keyboard and controller route. Pick up, move by one grid step, rotate, place, store are all key commands.
- Text size scales with the game's text setting. High-contrast ghost colours: valid and invalid are distinguished by icon and outline pattern as well as green and red.
- Colour swatches carry names, so colour-blind players can choose by label.
- Reduced motion option: no camera lift animation, instant cutaway.
- Every piece has a short spoken-style caption in the sounds-as-text layer, matching the existing house captions.
- Screen-reader order for the item list is by category then tier, and the clearance check reads out its reason ("The bed would block the wardrobe").
- Auto-fix: a "Make it fit" button nudges an invalid item to the nearest valid spot.
- No timed actions in edit mode, and no loss of progress if the player leaves mid-edit (the autosave holds the last valid state).

## 9. NPC reactions and visitors

The home is a social surface. Reactions are lines in the existing style, triggered by home state. Keep them rare so they feel like notice, not nagging.

- Tags: the home computes a small set of tags from its state, for example tidy, crowded, scholarly (many books and charts), warm (hearth lit, rugs), grand (T4 and T5 items), faction-sigil (which faction), humble (T1 only).
- Visitors: an NPC who steps inside (a friend of Known rank or better, the Queen's herald at Trusted) may stop at one object and speak a line from a table keyed by tag and NPC class. Cooldown 1 in-game day per NPC (TG).
- Examples (draft voice): Seer on a ripple chart: "Someone hung the four flows straight. That is rarer than gold." Warden on the lamp: "That lamp would pass inspection." Child on a cave lamp: "It glows like it knows something."
- Gifts: a visitor may leave a small item on the table (a loaf, a charm) when the home matches their class.
- Favour: a faction sigil in the home gives that faction +1 favour once. A rival sigil in view of a faction NPC adds a dry remark, never a penalty.
- Exterior: neighbours and passers-by on the path may comment on the banner, roof colour and garden. A new roof colour adds a one-time line from the next three villagers who pass.
- Construction crews comment on the home during the wait for a new item (reuse construction-chatter).
- All lines go into a new "Home reactions" section of House interactions, with IDs HOME_01 and up.

## 10. House upgrades and extensions

The three rooms are the starting house. Upgrades add rooms and wings. Each one is a real building job done by town crews over days, in the same brick-by-brick style as the rest of Oort. All numbers are TG, built on the 10A.5 prices (brick 0.3 dr, plank 4 dr, log 2.3 dr, rough stone 0.6 dr), the 10A.4 wage bands (builder and mason 9 dr a day, porter 6 dr a day, Journeyman) and the Item Catalogue tiers.

### 10.1 Attachment sockets

The module gets a fixed set of sockets on the existing walls. A wing can only attach at its socket, and the doorway opens when the wing is finished. Positions are TG until the Layout table (rank 1) confirms clear wall.

| Socket | Where | Used by |
| --- | --- | --- |
| N | Back wall of the hall, behind the Archive side | Study |
| W | West wall of the hall, beside the hearth so it shares the flue | Kitchen |
| E1 | East wall of the bedroom, near the front corner (clear of the seat window) | Guest room |
| E2 | East wall of the bath, south of the fountain pillar | Shrine |
| G | Garden, beside the doorstep, linked by a covered stepping-stone path | Workshop |
| D | Under the hall, reached by a trapdoor and stair from the hearth end | Cellar |
| L | Front garden ledge at the cliff edge, stair from the doorstep | Terrace |
| C | The cupola, reached by a ladder from the bedroom ceiling | Observatory loft |

Wing size is about 4 to 5 m by 4 to 5 m (TG). The town plot reserved for the house grows from the 12 x 10 m footprint to about 24 x 22 m (TG), so the town's organic siting never puts a neighbour on a socket. If the plot is already crowded, the upgrade shows a "No room on this side" note and stays locked.

### 10.2 The ladder

Home rank is how many extensions are built, plus the unlock gates. It never goes down.

| Rank | Name | Needs | Opens |
| --- | --- | --- | --- |
| 0 | The House | Start | Hall, bedroom, bath |
| 1 | Settled | 3 in-game days lived in, house tidy (at least 10 loose items placed) | Terrace, Cellar |
| 2 | Furnished | 1 extension built | Study, Kitchen, Guest room |
| 3 | Esteemed | 3 extensions built | Shrine, Workshop |
| 4 | Grand | 5 extensions built | Observatory loft |

Coin is a deposit and stage payments, not a gate. A commission starts with a deposit of half its wage cost, and stage payments follow as work completes. If coin runs short, the balance becomes a Hearth Debt to the Crown at 0 percent, up to 200 dr (10A.11). At the cap, work pauses at the next stage boundary and keeps its progress. Nothing is taken back. The real gates are the unlock conditions, materials and crew time. Only one job runs at a time. The home ends with 8 extensions, so it is a long-term goal, not a quick unlock.

### 10.3 The rooms

Costs are materials at the 10A.5 prices (bricks at 0.3 dr, planks at 4 dr, logs at 2.3 dr) plus crew wages at the 10A.4 bands (builder 9 dr, mason 9 dr, porter 6 dr a day). A player who delivers the materials from their own stock pays only the wage. Crew is builders plus porters, as in Balance Sheet section 4.

| Upgrade | Gate beyond rank | Materials | Crew and days | Coin if bought, dr (TG) | What it gives |
| --- | --- | --- | --- | --- | --- |
| Terrace (ledge deck) | None | 150 bricks, 30 planks, 4 logs | 3 builders and 1 porter, 2 days | about 240 dr | Two seats, telescope mount, night sky view, a place for visitors. A flat-roofed wing later gains a roof deck for +40 bricks |
| Cellar | Mason's Yard contact (Known) | 400 bricks, 16 planks, 6 logs. The dig returns 120 rough stones to the player | 4 builders and 2 porters, 4 days | about 390 dr, about 320 dr after selling the stone | House store grows from 200 to 400 stacks, cool pantry (food lasts longer), listening well to the cave river that shows the flow step in sound |
| Study | Scholars: Known. Read the Archive in the house once | 700 bricks, 20 planks, 3 logs, 2 river glass panes | 4 builders and 2 porters, 4 days | about 490 dr, plus 2 river glass panes (not priced in 10A.5) | Scriptorium desk, copying (turns an omen tablet into an Archive copy DT-011), a wall for ripple charts, a quiet quest log |
| Kitchen | Bakers or Spicers: Known | 650 bricks, 18 planks, 4 logs, 1 brass lamp, clay oven (60 bricks included) | 4 builders and 2 porters, 4 days | about 470 dr, plus a brass lamp (not priced in 10A.5) | Bake and cook from catalogue food (ration packs, spiced bread), meal buffs, host a meal for four (the table set for four in HOUSE_06) |
| Guest room | 3 NPC friends at Known | 650 bricks, 24 planks, 4 logs, 2 beds (T2, about 15 dr each) | 4 builders and 2 porters, 4 days | about 530 dr, including 2 beds (about 40 dr) | Two beds. A friend or visitor can stay a night, which gives a favour point, a long dialogue and a gift |
| Shrine | Seers: Trusted, and one offering made at the Still Pool | 500 bricks, 40 pale limestone, 1 celestial stone (T4), 12 planks, 2 logs | 4 builders, 2 masons and 2 porters, 5 days | about 530 dr priced, plus 25 dr for 40 pale limestone and 1 celestial stone at the rough stone price of 0.6 dr (TG, nearest comparable in 10A.5), so about 555 dr in all | Altar and offering niche (Item Catalogue offerings OF-001 to OF-012), shows the day's flow step, a seer may visit to read with you |
| Workshop | Carpenters or Masons: Known, and one visit to the Sawyers' Fellowship | 350 bricks, 60 planks, 12 logs, 8 cypress beams | 4 builders and 2 porters, 4 days | about 565 dr, plus 8 cypress beams (not priced in 10A.5) | Tool bench and a spot for a visiting artisan (player furniture crafting is out of scope for now), hammer and saw sounds from the garden |
| Observatory loft | Terrace and Study built, Seers: Trusted | 80 bricks, 14 planks, 1 ground lens (T4), 1 star glass (T4) | 4 builders and 1 porter, 3 days | about 206 dr, plus a ground lens and star glass (not priced in 10A.5) | Opens the cupola with the armillary. Sky readings, and the telescope moves from the corner to the loft |

Coin figures are rounded and mean materials plus wages. At a builder's band of 9 dr a day, the priced wings above come to about 20 to 65 days of one builder's pay (TG), which makes upgrades a mid-game goal. The first few come from selling the cellar stone and doing odd work.

### 10.4 How the work happens

- Commission: talk to Selvari (section 11), or use the Plans table (HOUSE_14). It lists unlocked upgrades with cost and gate. The player pays a deposit of half the wage cost up front, then stage payments as work completes. If coin runs short, the balance becomes a Hearth Debt to the Crown at 0 percent, up to 200 dr (10A.11).
- Crew: builders and porters come from the town's labour pool through the steward's dawn reassignment. If the pool is short, the job waits and the steward says so, so home upgrades compete with town growth. The player can speed it by delivering materials from stock.
- Site: the socket wall gets a scaffold and the wing rises course by course, using the same tiny-brick builders, ladders and hods as the town. The wing's interior is blocked until it is done. The rest of the house stays usable.
- Time: days come from the table, scaled by flow pace (Steady 1.05, Swift 1.15, Still 0.90, Torrent 0.75, as in Balance Sheet section 5). A Torrent day can pause outdoor work.
- Stock: the player can drop bricks, planks and logs at the site. Delivered materials are deducted from the coin cost. A site with no bricks for half a day waits, as in the stall rule.
- Done: the crew hands over, a short line plays (new HOME_xx text), and a one-time item such as a key or a lintel is placed. The new doorway opens.
- Failure is gentle: if materials run out mid-job, the site pauses and keeps its progress. Nothing is lost. At the Hearth Debt cap, work pauses at the next stage boundary and keeps its progress. Nothing is taken back.

### 10.5 What each upgrade changes in the module and the budget

| Upgrade | Module change | Added draw calls | Added triangles | Notes |
| --- | --- | --- | --- | --- |
| Any wing (shared) | A `wing(spec)` builder that runs the existing wall, trim and roof code on a footprint, a socket that cuts an arched doorway in the old wall, colliders, `inside()` extended, cutaway includes wing roofs | Wing shell baked to 3 | 8,000 | Built only after the upgrade, so an unbuilt wing costs nothing |
| Terrace | Deck and parapet group, two seat items, telescope mount moved there | 6 | 5,000 | No walls, cheapest |
| Cellar | Separate interior group below floor level, stair and trapdoor, a floor cut in the hall, new collider set | 10 | 9,000 | Hidden when the player is above ground |
| Study | Interior group, desk set reuses the existing desk and Archive props | 16 | 12,000 | One shared light |
| Kitchen | Shares the hearth flue and chimney, oven and prep table props, smoke emitter | 18 | 14,000 | Emitter reuses the hearth smoke |
| Guest room | Beds reuse the bed factory | 14 | 10,000 | |
| Shrine | Altar, niche glow sprite, celestial stone with a faint emissive | 14 | 11,000 | Glow baked as sprite, not a real light |
| Workshop | A detached building with its own colliders, tool bench, covered path | 20 | 13,000 | Detached, so it culls with the garden |
| Observatory | Cupola interior opened, ladder, armillary moved | 8 | 6,000 | Reuses the existing finial mesh |

Budget rules for the full house (all 8 built, TG):
- The cap of 150 draw calls applies to what is rendered in one frame, not the total built. About 260 draw calls exist when everything is built.
- Room-level culling: only the current room and any room whose door is open and in view are rendered. Interiors turn off from outside, as in section 7.
- Wing shells are baked to a merged mesh of outer faces, as the town does for finished buildings.
- Lights: 1 per active room, never more than 6 in view.
- Save grows by about 0.3 KB per wing, so the section 6 target of 8 KB still holds.

New save fields:

```
"rank": 2,
"wings": {
  "study": { "state": "built", "day": 41 },
  "kitchen": { "state": "building", "progress": 0.45, "stock": { "brick": 300, "plank": 10 }, "crew": 5 }
}
```

## 11. Selvari, the home guide

Forest wants house customization and upgrades done by talking to the elf NPC. **Chosen NPC: Selvari Nightbloom**, the Lanternborn guide and companion (Game Bible, Content Bible, selvari.md). She already guides the player at no pay, already has house lines (COMP-05) and builder lines (COMP-15, COMP-16), and has the elf look in the character sheets. If Forest meant another elf, the menu below works with any NPC id.

Money and class follow the Simulation Core Spec v1.2 (section 10A, https://app.notion.com/p/424cdca3772a81f69fa9f7cf9e60e590): drips (dr), shells (10 dr) and rings (100 dr), prices from 10A.5, wages from 10A.4, and the player is not on the Station ladder, so shop access follows favour and coin.

### 11.1 Where to find her

- Home hours: she waits on the garden bench at dawn and dusk (TG), so a visit to the house usually finds her.
- Send for her: ring the star chimes by the door (an existing house extra). She walks the footpath like any agent and arrives within 1 in-game hour (TG). A bark says she has come.
- Companion mode: if she is already walking with the player, Talk works anywhere in the house and garden.
- The menu works only in the house and garden plot, like edit mode. A plain list version of the same menu sits on the Plans table (HOUSE_14) for players who want no conversation or no voice (section 8).

### 11.2 Conversation flow

Selvari opens with a greeting by time of day, then the root menu. Every branch can go Back, and every preview is free.

| Root choice | What happens |
| --- | --- |
| Change how it looks | Pick an area: walls, floors, roof and verdigris, outside, pool, lamps and light, banners and sigils. A swatch row follows. Picking a swatch re-skins the room live with the roof cut away and the camera lifted. Keep it, Try another, or Put it back |
| Rearrange the furniture | Hands off to edit mode (11.4). She steps aside |
| Order something | Lists home items from shops the player can use, grouped by shop (Pottle's Crocks, Brightbrass Forge, Candlewick and Daughters, Quickthread, Nym's Glasshouse). Pick, see the price card, pay |
| Build something | Lists the 8 extensions with state: Locked (with the reason), Available, Building, Built. Pick one for the plan card |
| What would you do? | She suggests one thing from the home's tags and rank, then offers to start it |
| Not now | Goodbye line |

Price card for an order: item, shop, price in dr, the shop's margin (Honest 0, most 8 percent, Greedy 15 percent, as in 10A.5), the favour discount if any (5 percent per rank above Known), and the player's purse. Buttons: Pay or Walk away. The player pays the shop's till, and Selvari takes no cut. A porter delivers the item to the house basket (HOUSE_11) at the next dawn and it lands in the house store. No haggling in this menu. Haggling stays at the shop counter.

Finishes (paint, plaster, boards, tiles) are fitted by a tradesman. The fee is the wage band for the job (a mason's day is 9 dr, a carpenter's 9 dr) times the days: 1 day for one room's walls or floor, 1 day for the roof or outside (TG), plus materials at 10A.5 prices. Pay goes to the Mason's Yard or the Sawpit till. A finish the town cannot yet make (blue-wash before the dyeworks) shows as Locked with the reason.

Plan card for an upgrade: materials at 10A.5 prices, crew and days, total in dr, then the payment terms from 10A.11: a deposit of half the wage cost to start, stage payments at each stage boundary (foundation, walls, roof, three stages, TG), and a Hearth Debt line if coin is short. Buttons: Commission, I will bring the materials, or Sleep on it.

- Bringing materials: delivered bricks, planks and logs are deducted from the bill, as in 10A.11.
- Coin short: the balance becomes a Hearth Debt to the Crown at 0 percent, up to 200 dr (20 shells). At the cap, work pauses at the next stage boundary and keeps all its progress. Nothing is ever taken back. The card shows the debt before the player agrees.
- Order of upgrades: Selvari offers only the rank's unlocked rooms. One job runs at a time and she can hold one more as next in line (TG). A commission goes to the steward, and the crew comes from the labour pool as in 10.4.
- Tier access: she lists only what the player may buy. T3 needs Known favour with the seller's faction, T4 needs Trusted, and Court and Seer shops take coin only at T4 and up (Currency and Barter). A hidden item shows a line saying what is missing.

### 11.3 Previews

- A preview is a live re-skin of the target, nothing is bought until Keep it.
- The roof cuts away (setCutaway) and the camera lifts to three-quarter view. Selvari stands to one side with her lantern lit.
- Tag comments fire on Keep it: crowded, humble, grand and tidy have a line each (11.6).
- Put it back restores the earlier finish at no cost. After Keep it and payment, a change costs a new fee like any other.
- Reduced-motion players get an instant cutaway.

### 11.4 Working with edit mode

- Rearrange hands the player to edit mode (section 4). Selvari moves to a spot clear of the path and stays as a walking-around NPC, not a blocker.
- She comments briefly on a blocked clearance check, using the same reason text as the red ghost.
- When the player presses Done she gives one review line from the home's tags, then closes.
- Everything she can do is also available in edit mode's own panel. She is a door, not a lock.
- During a divining vision, sleep or a Torrent alarm, the menu will not open and she says so.

### 11.5 Data shape

The menu is a node graph in the same format the dialogue engine already reads (dialogue.json), so no new engine is needed. Each node has an id, a line, choices, conditions and effects.

```javascript
{ "id":"HSEL-ROOT", "line":"HSEL-10",
  "choices":[
   {"text":"HSEL-R1","goto":"HSEL-LOOK"},
   {"text":"HSEL-R2","effect":"house.edit(true)"},
   {"text":"HSEL-R3","goto":"HSEL-ORDER"},
   {"text":"HSEL-R4","goto":"HSEL-BUILD","if":"rank>=1"},
   {"text":"HSEL-R5","effect":"house.suggest()"},
   {"text":"HSEL-R6","end":true} ] }
```

Conditions: rank, favour rank per faction, tier access, purse, crew free, socket free. Effects: `house.preview(area,name)`, `house.commit()`, `house.revert()`, `order(itemId)` (calls pay(player, shopTill, td, reason) from 10A.2), `commission(wing)` (deposit, steward request, ledger line). Every payment writes a ledger line, so the player's ledger shows where coin went.

### 11.6 Her lines

Voice follows the Writers' Style Guide and Selvari's page: short, concrete and dry, with river, bread and rope in it, and the same warmth as COMP-05. IDs use HSEL and are ready for the dialogue pages. Braces are filled in by the game.

| id | trigger | line |
| --- | --- | --- |
| HSEL-01 | She arrives after the chimes | You rang. The chimes are louder than they think. |
| HSEL-02 | Greeting, dawn | Early. The bread is not out yet, but the house is, so let us talk walls. |
| HSEL-03 | Greeting, day | Good light for deciding things. What shall we do with the house? |
| HSEL-04 | Greeting, dusk | Lamps first, or last? Tell me what you want changed. |
| HSEL-05 | Greeting, night | Late for plans, but walls do not mind. Go on. |
| HSEL-10 | Root menu | Look, build, move, or order? |
| HSEL-R1 | Player reply | Change how it looks. |
| HSEL-R2 | Player reply | Rearrange the furniture. |
| HSEL-R3 | Player reply | Order something. |
| HSEL-R4 | Player reply | Build something. |
| HSEL-R5 | Player reply | What would you do? |
| HSEL-R6 | Player reply | Not now. |
| HSEL-20 | Walls | Walls first. Stone, whitewash, plaster, or blue from Fenwick's vats. Hold still, I will hold the sample up. |
| HSEL-21 | Floors | Boards are quiet. Flagstone is honest. Pebble is for wet feet. |
| HSEL-22 | Roof | Verdigris takes years to turn properly. We can pretend a few. Fresh, aged, or deep. |
| HSEL-23 | Outside | Shutters, door, plinth. People judge those before they meet you. |
| HSEL-24 | Pool | The pool keeps its manners whatever the rim looks like. Choose a stone it will not mind. |
| HSEL-25 | Lamps | Tallow for honesty, brass for company, a cave lamp for the nervous. |
| HSEL-26 | Banners | A sigil says what you will not. Choose one you can live under. |
| HSEL-30 | Preview starts | Hold on. Look up, the roof is off. |
| HSEL-31 | Preview prompt | Keep it, try another, or put it back? |
| HSEL-32 | Keep it | Done. It looks as if it was always there. |
| HSEL-33 | Put it back | Back as it was. Stone does not hold grudges. |
| HSEL-35 | Keep it, home is crowded | You can still walk to the bed. Just. Sideways. |
| HSEL-36 | Keep it, home is humble | Plain and sturdy. I trust a house with nothing to prove. |
| HSEL-37 | Keep it, home is grand | That is a lot of brass for one hearth. I approve. |
| HSEL-40 | Order starts | I will ask on your behalf. You pay the shop, not me. I take no cut. |
| HSEL-41 | Price card | That is {shop}'s price, with {shop}'s margin. Pay, or walk away? |
| HSEL-42 | Paid | Paid. A porter brings it to the basket at dawn. |
| HSEL-43 | Short of coin, order | You are short by {n}. Come back with it, or ask me for something cheaper. |
| HSEL-44 | Tier locked | That one sits behind a favour you have not earned. {faction} does not sell it to a stranger. |
| HSEL-50 | Build list | These are the wings the house could grow. Locked ones say why. |
| HSEL-51 | Locked upgrade | Not yet. {reason}. |
| HSEL-52 | Plan card | Here is what it takes: bricks, planks, a crew and {days} days. Half the wages first, the rest by stage. |
| HSEL-53 | Bring materials | Bring the bricks yourself and the bill shrinks. Builders like a delivered pile. |
| HSEL-54 | Confirm | Commission it, or sleep on it? |
| HSEL-55 | Commissioned | I will tell the steward. Crews come when the town can spare them, so do not count the days out loud. |
| HSEL-56 | No crew free | The steward has no one free. The job waits, and so do I. |
| HSEL-57 | Stage payment due | Stage payment, {n}. The walls are up to the lintels. |
| HSEL-58 | Debt offered | The Crown will carry you for up to two hundred drips, no interest. Past that the work waits at a stage line, and keeps everything it has built. |
| HSEL-59 | Debt cap reached | The Crown's patience has a bottom. Work stops at the next stage line. Nothing is lost. |
| HSEL-60 | Upgrade finished | Scaffold's down. Go on, walk in first. I want to see your face. |
| HSEL-61 | One job at a time | One job at a time. The masons have only so many elbows. |
| HSEL-62 | Socket taken | The neighbours built on that side. The wall is not wrong, the lot is. |
| HSEL-70 | Suggestion, rank 0 | If it were mine I would start with the terrace. It costs little and you can see the whole city from it. |
| HSEL-71 | Suggestion, later | The study next, I think. A house with shelves and no desk is only a library. |
| HSEL-80 | Edit mode begins | Move what you like. I will stand where I am least in the way. |
| HSEL-81 | Blocked clearance | That would shut off the {item}. Even I would have to climb. |
| HSEL-82 | Edit mode done | Good. I can reach the lamp and the door. That is all a house owes anyone. |
| HSEL-90 | Goodbye | Send for me when you want something changed. The chimes work. |
| HSEL-B1 | Bark, idle in house | I keep wanting to straighten the rug. It is not mine. |
| HSEL-B2 | Bark, near hearth | Your hearth draws well. Mine never did. |
| HSEL-B3 | Bark, new wing | This room still smells of lime. |
| HSEL-B4 | Bark, crew at work | They are two courses up. Do not lean on the wall. |

### 11.7 What this needs in the module and the game

- `house.preview(area,name)`, `house.commit()`, `house.revert()`: the finish API (rank 2) plus a stack that holds the previewed state.
- An `order(itemId)` and `commission(wing)` layer in the game, using pay() and the ledger (10A.2), the house store and the steward request. The module does not touch money.
- Selvari agent: a home behaviour state (bench at dawn and dusk, walk to the door on the chimes) and the HSEL lines, added to selvari.md and dialogue.json as a new section.
- Star chimes hook: the existing chimes extra fires a summon event.
- Cost: one menu graph of about 60 nodes (TG), no draw calls. Selvari's model is already budgeted in the town.

## 12. What the existing house module needs

Findings from reading oort-house.js:

1. The house is a closed procedural build. Furniture is created at fixed coordinates inside the main build function. Nothing is looked up by item ID, and nothing can be moved or removed at runtime.
2. Interactables are created through item(spec), with stand, look and radius fixed at build time. Colliders are built once from walls and a few fixed blocks.
3. Wall and floor finishes are painted procedural textures with no swatch table. Roof tiles and verdigris are fixed materials.
4. There is no merging or instancing, so each extra piece adds draw calls.
5. The API has no save, load or edit hooks.

Changes needed:

| Need | Change | Effort |
| --- | --- | --- |
| Slot data | A `layout` table: each placeable piece gets an ID, type, slot, default pose and a factory. The build function reads poses from it instead of hard-coded numbers | M |
| Placement API | `house.placeable()`, `house.move(id, pose)`, `house.add(itemId, pose)`, `house.remove(id)`, with collider and interactable stand points updated on move | L |
| Finish API | `house.setFinish(area, name)` swapping materials from a swatch table, plus `setRoofTile`, `setVerdigris`, `setSigil`, `setLight` | M |
| Item catalogue | A `HOME_ITEMS` table (ID, name, tier, mesh factory, footprint, slot, tags). Mesh factories reuse the module's box and lathe helpers | M |
| Clearance check | Grid flood-fill on a 0.25 m occupancy grid from the door to each interactable's stand point | S |
| Serialize | `house.save()` returns the section 6 JSON and `house.load(json)` restores it | S |
| Instancing and merge | Instanced groups for repeated types and a `bake()` that merges static items on edit close | M |
| Hooks | New hook `onEdit(state)` for the game, and reaction tags via `house.tags()` | S |
| Selvari menu | Preview, commit and revert hooks, plus the HSEL node graph and her home behaviour (section 11.7) | M |
| Wings | Everything in section 10.5: sockets, `wing(spec)`, room culling, extended `inside()` and cutaway | L |
| Text | Add HOUSE_14 and HOME_xx lines to the TEXT table from the Notion page | S |
| Edit mode UI | Overlay, ghost, panels. This part lives in the game, not the module | L |

The pool, cutaway, door and extras hooks stay as they are. Existing interactions keep working because the IDs HOUSE_01 to HOUSE_13 never change.

## 13. Effort and ranked build order

Effort: S is under a day, M is 1 to 3 days, L is 3 or more days of work (TG).

| Rank | Step | Effort | Why this order |
| --- | --- | --- | --- |
| 1 | Layout table and serialize/load (move hard-coded pose data into slots) | M | Everything depends on it. Gives a save format with no UI |
| 2 | Finish API: wall, floor, roof tile, verdigris, door and shutter colours | M | Biggest visible change for the least risk and no draw call cost |
| 3 | Banners, sigils and lighting presets | S | Cheap personality, reuses the finish code |
| 4 | Edit mode UI with move, rotate, store, clearance check | L | The core of the feature |
| 5 | Shop and barter hook for HM- items, house store, strongbox link | M | Makes it earned instead of free |
| 6 | Instancing and bake, with the budget bars | M | Needed before the item count grows |
| 7 | Pool style and garden items | M | Safe extras after the base works |
| 8 | NPC reactions and visitor tags | M | Needs lines written and the tag function |
| 9 | Faction unlocks and later content (player furniture crafting is out of scope for now) | M | Late content once the loop is proven |
| 10 | Wing builder, sockets, Plans table commissioning and crew flow (section 10) | L | Needs ranks 1, 4 and 5 first. Ships the Terrace, then Cellar |
| 11 | Selvari home menu: node graph, previews, order and commission flow, summon by chimes (section 11) | M | Needs ranks 2, 4 and 5. Gives the finished front door to everything above |
| 12 | Rooms in order: Study, Kitchen, Guest room, Cellar dig, Workshop, Shrine, Observatory | M each | Study and Kitchen first as they reuse existing props. Workshop is last because it has no crafting loop yet |
| 13 | Accessibility pass (key and controller routes, captions, Make it fit) | S to M | Build the basics in from step 4, finish here |

Minimum shippable slice: ranks 1 to 3 (recolour and save, about a week) before any edit UI.

## 14. Decisions and open questions

Decided by Forest, 26 Nov 2026: interactables are re-skinned only. Player furniture crafting is out of scope for now. Extension cost is a deposit, stage payments and a Hearth Debt at 0 percent, up to 200 dr (spec v1.2, 10A.11).

Open:

- Should visitors ever comment negatively, or only warmly or dryly?
- Are 8 extensions the right ceiling? Tune against playtest income, now that money is real.
- Rent: now answered as none in section 0.1, awaiting Forest's confirmation (0.9).
- Is Selvari the right elf? If Forest meant another NPC, swap the id.
- Should neighbours ever be able to block a wing socket, or is the reserved plot (about 24 x 22 m) fixed?

## 15. Change log

- v2.0, 26 Nov 2026: the house becomes the Town Hall, living quarters move to the upstairs loft (section 0): layout, stages H0 to H3, two ledgers, hall functions, routing, wings remapped, build order.
- v1.0, 26 Nov 2026: first draft.
- v1.3, 26 Nov 2026: added section 11, Selvari as the home guide (menu flow, previews, order and commission payment, lines HSEL). Recomputed all coin costs with spec v1.2 (drips, 10A.4 and 10A.5), replaced the soft gate with deposit, stage payments and Hearth Debt.
- v1.2, 26 Nov 2026: decisions recorded. Interactables are re-skinned only, not movable. Player furniture crafting is out of scope for now. Extension cost uses a deposit, stage payments and Hearth Debt (spec v1.2, 10A.11).
- v1.1, 26 Nov 2026: added section 10, house upgrades and extensions (8 rooms, ladder, costs, crews, module and budget effects).
- 26 Nov 2026: Synced to Simulation Core Spec v1.2, section 10A and 10B (money economy).
- 26 Nov 2026: Shrine stones priced at the rough stone rate, 0.6 dr each (TG, nearest comparable in 10A.5).

### 0.11 Town Hall upgrades bought from Selvari (Forest, 26 Nov 2026)

Forest: the Hall can still be upgraded, bought from Selvari (the elf), including a large garden, a proper second floor with living quarters, a tower with the living quarters at the top, and other ideas. These are the Keeper's wings (section 10), paid personally with the same deposit, stage payments and Hearth Debt rules. All numbers TG.

| Upgrade | What you get | Notes |
| --- | --- | --- |
| Great Garden | Walled terrace garden behind the hall: beds, orchard row, pond, pergola, bee skeps, a small greenhouse. Grows herbs and fruit for the Kitchen and feasts | Socket G, replaces the plain Workshop garden |
| Second Floor | A proper full storey over the hall with real rooms: bedchamber, dressing room, study, nursery or guest suite, own stair and landing windows. The loft then becomes an attic store or an observatory floor | Quarters move up one level (level 2); the loft bed stays until the player moves in |
| Quarters Tower | A round or square tower beside the hall, spiral stair, living quarters at the top (bed, wardrobe, desk, window ring), balcony over the cliff | Needs Second Floor; the Observatory ladder joins the tower roof |
| Other ideas | Bell turret (louder bell, HALL_06), Clock face on the gable, Cellar vault and wine room, Banquet hall wing, Library annexe for the Archive, Guard post and gate arch, Hall bath house, Rooftop terrace, Pigeon loft (messages and news), Kennel and stable yard | Planner and Selvari offer them in order as the town grows |

Stage order Selvari offers: Great Garden, Second Floor, Quarters Tower. Choosing a tower and a second floor are both allowed. Moving quarters is a one-time free move (bed, wardrobe, desk, window seat keep their ids).

### 0.12 Build status (26 Nov 2026, private build v5)

Built: loft deck with a stone stair on the hall's east wall (the hearth wall is full), bed and chest, wardrobe, writing desk and window seat under the round gable eye moved up (sleeping still works), level-aware collisions, Records Room with the Steward desk (HALL_04), ledger lectern (HALL_01), petition board (HALL_02), stair note (HALL_05), hall bell (HALL_06), open/close sign (HALL_07) and door hours (open at dawn, shut at dusk). Not built yet: Review event, loft nav gate, H1 to H3 stages, save v2, upgrades above.

### 0.13 Added 26 Nov 2026 (private build v6)

- Roof window over the loft desk (front slope, 1.4 m square, leaded glass, mullions). The telescope moved up beside it.
- The old bedroom is now the Records Room, the secretary's office: nothing of the old bedroom is left (bed, wardrobe, desk, window seat, telescope, stool all gone). It has two filing shelves, a waiting bench, a round table with three chairs, a lamp and the secretary's desk. The secretary is a static figure at the desk while the hall is open (day); HALL_04 speaks to them (petitions and treasury summary). The Steward who arrives later takes over this desk.
- Secret cellar under the hall: examine the star-chart rug three times, it drags aside and shows an iron-ringed hatch. Ladder down to a stone cellar with barrels, bottle rack, an old chart table (lore placeholder). Cellar nav level is lv -1.
- The wash basin moved east so it no longer blocks the bathroom door.

## 0.14 Built 2026-11-26: upgrades, civic stages, Steward's Review (src/hallup.py)
- **Buying from Selvari:** when she is walking with you or waiting, talking to her opens the upgrade menu. Prices (TG): Great Garden 250 dr (2 days), bell turret 120 dr (1 day), proper second floor 600 dr (4 days), Quarters Tower 900 dr (6 days, needs the second floor). A tenth is paid as a deposit; the rest comes out of the purse when the builders finish, even into debt. Scaffolding shows while work is under way. "Something else" falls through to her normal talk.
- **Civic stages (paid by the Hearth Fund, no day triggers):** H1 Moot loggia at 40 people (950 dr), H2 forecourt and gallery at 100 people after H1 (1,350 dr), H3 Readings Desk and Chancery at 300 people after H2 (1,600 dr). Scaffold for 2-3 days, then built.
- **Steward's Review:** every seventh day, using the secretary's desk opens the Review: wages, bread price, treasury, and one matter to table (more stone: 100 dr Chest to quarry till; house sites: 100 dr Chest to Hearth Fund; bread: wages +2 percent; or nothing). Tabled matters appear on the moot roll.
- Save section `hall` (order 47). Debug: `OORT_HALL` (menu, review, tick, apply).
- Placeholders: tower and side-hall texts are short; the moot roll has no real moot event yet.
