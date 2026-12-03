> Version 1.2, 26 Nov 2026. Design only, no game code. Covers the 16 quality-of-life and synergy features Forest approved (items 1 to 16), brought up to date with later decisions, plus 12 new ideas (items 17 to 28, section 8), the first-playable cut line (section 9), and the one-page ship list (qol-ship-list.md). Read with the Simulation Core Spec (SCS, v1.2, money and class economy in section 10A), Accessibility and Localisation, UI style guide, Tutorial and Onboarding, Cutscenes and Camera, Crowds and Traffic, Audio, NPC AI, Blacksmith and Resource Sites, Calendar and Festivals, Town Events and Omen Library. Every number marked TG is a tuning guess and should join the SCS tuning table (SCS section 11). Effort: S is under a day, M is 1 to 3 days, L is a week or more. Payoff: how much it changes how the game feels to play.

## 0. Summary and ranked build order

**What changed since v1.1.**
- **The start is a hamlet with one builder.** There is little to queue, pin or overlay early, so first-playable items must work with 1 builder and 1 site, and tutorial hints introduce each tool just before it is useful. The build queue (4) stays late.
- **Money is real** (drip, shell 10 dr, ring 100 dr; spec v1.2 section 10A). The needs overlay gains a Money tab, the ledger (item 20) is new, and every price follows the Currency format rules (Accessibility section 12).
- **Construction material stacks sit at sites** (Blacksmith 2.4, 7). The Bricks tab, the queue's "why not started" reasons and the chain view (item 21) read stack counts.
- **The UI kit fixed screens and keys:** Needs overlay N (SC-04), Ledger L (SC-03), Journal J (SC-07), Build queue B (SC-08), Map and fast travel (SC-14), Away summary (SC-15). Panels read the snapshot only, max two deep, Esc closes the top panel else Pause. Number keys 1 to 4 travel but 1 to 9 choose dialogue, so travel keys are off in conversations and shops.
- **The tutorial owns first-run teaching:** triggered hints, drafted next-step strings (Tutorial 6.3), and the returning-player recap, which is the away card (item 15).
- **Cutscene spec owns the fast-travel ride shot** (Cutscenes 2.6) and the Steady and Fade comfort options.
- **Crowds spec** adds door queues, a jam measure and a density grid, used by items 22 and 26.
- **Audio spec** supplies cues; section 10 lists them.

Most of these features are views or controls on state the simulation already keeps (footpath tread, the flow forecast, the steward's cover numbers, the dawn save). That keeps them cheap and keeps the simulation deterministic. Three need new simulation state: the build queue and blueprints (4), building synergies (12 to 14) and gentle failure (11). Fast travel (1) is the only feature that adds a new moving thing to the world.

Ranked build order, best payoff for effort first:

| Rank | Feature | Effort | Payoff | Why here |
| --- | --- | --- | --- | --- |
| 1 | 15. Autosave, resume, while-you-were-away | M | Very high | A game about coming back after days needs this before anything else |
| 2 | 3. Sprint and click-to-walk | S | High | Smallest change, felt every minute |
| 3 | 7. Time controls | S | High | The T key exists; this adds pause and a clear speed display |
| 4 | 10. Omen forecast | S | High | The sim already publishes tomorrow's forecast; this shows it |
| 5 | 9. Quest log with next step | M | High | Makes absence safe |
| 6 | 6. Needs overlay | M | High | Turns the steward's cover numbers into a picture |
| 7 | 2. Waypoint trail | M | High | Navigation on terraces is the biggest walking pain |
| 8 | 8. Who's who journal | M | Medium-high | Fills itself from data that exists; rewards curiosity |
| 9 | 16. Accessibility and low-spec | M | High for some, required for all | Specced already; low-spec mode is the new part |
| 10 | 11. Gentle failure | S | High | Mostly rules on top of existing dampers |
| 11 | 5. Undo and demolish refund | M | Medium | Needs a conservation-safe refund rule |
| 12 | 14. Festival boosts | S | Medium | Rides the Calendar and the event system |
| 13 | 12. Path synergy | M | Medium | Needs siting and path data to agree |
| 14 | 13. Landmark chatter | S | Low-medium | Content-led, small code |
| 15 | 4. Build queue and blueprints | L | High, but late | Wants a stable catalogue and siting; with one builder there is little to queue |
| 16 | 1. Fast travel by footpath | L | Medium | Most new moving parts; useful only once the hill is large |

Start with ranks 1 to 5 as one batch; they need no new simulation rules. Section 8 adds 12 more ideas, section 9 draws the first-playable cut line, and qol-ship-list.md has the acceptance criteria.

## 1. Moving around

### 1. Fast travel along footpaths (effort L, payoff medium)

**What the player sees.** A path you walk often grows a stop post at each end, marked with a small lantern. Stand at one and press the interact key: a cart or a hoist (a lift where the path is steep) carries you to the other post while the camera follows (smooth follow shot, Cutscenes 2.6, 0.5 s fades). A skip button cuts to the arrival. With `motion.ride_travel` on Fade (default when reduced motion is on) there is only the fade. The map is SC-14. The first ride unlocks after you have walked that path enough times yourself.

**Rules.**
- A path is the chain of cells between two named places (door to door, or post to post). It unlocks for the player when the player has walked it TG 5 times and its tread has reached tier 2 (SCS 8.2, TIER_UP 40). Unlock is per player, not per path, so the town can still have paths you have never used.
- A ride takes 2 to 4 real seconds whatever the distance (a fade and move, not real-time travel). In-game it costs the real walking time, so the clock still advances and meals and bells still happen.
- Rides only run on tier 2 or higher footpaths, and never during Torrent days on paths that cross a river cell. Hoists run on gradients above TG 25 percent and are slower.
- Fast travel is also cancelled while the player is in a scripted scene or carrying a quest item that must be walked.

**Depends on.** Footpath tread and tiers (SCS 8.1, 8.2); place names (Content: Places and Street Names). New state: a per-player set of unlocked links, saved with the city.

**Risk.** Ride unlocks can undercut the pleasure of the walk. Keep walking free and good; rides are a convenience for long, repeat trips.

### 2. Waypoint trail (effort M, payoff high)

**What the player sees.** Open the journal or a map pin, choose a building, person or shop and press Pin. A faint line of soft light motes appears on the ground ahead of you, following the actual walkable route (the same weighted route walkers use), and fades when you arrive. A small compass tick at the screen edge shows direction when the target is behind you or above on another terrace.

**Rules.**
- One active pin at a time, plus up to TG 5 saved pins in the journal.
- The trail shows the next TG 40 m of route, not the whole way, so it never spoils the view. It re-routes every TG 1 second if you leave the path.
- For people, the pin follows their current position if you have met them, otherwise their home or workplace from the schedule. Unmet people show a "last seen near" area, not an exact dot.
- Trail uses the routing cost in SCS 8.3 (flow fields), so no extra pathfinding runs; it reads the field for the pinned target.

**Depends on.** Flow fields (SCS 10.4), spatial indexes (SCS 10.5), who's who journal (8). New state: pins.

### 3. Sprint and click-to-walk (effort S, payoff high)

**What the player sees.** Hold Shift to sprint; stamina is not a thing, so it is free. Click a point on the ground or a building door to walk there on its own; any movement key cancels it.

**Rules.**
- Sprint speed is TG x1.8 walk speed. It cannot be used while carrying a quest item, in a conversation, or on a ladder.
- Tutorial hints H-SPRINT (after 25 m) and H-CLICK (after 60 m) teach these and retire once used.
- Click-to-walk uses the same route as the trail, so it follows paths and takes stairs and ladders. It stops one body-width before an NPC and never pushes through one.
- On a gamepad, sprint is the stick click and auto-walk is a hold on the pin button.

**Depends on.** Player controller only. Footfalls from the player still feed path wear, so sprinting must not double the deposit: count one visit per cell, not per frame.

## 2. Building

### 4. Build queue and blueprints (effort L, payoff high but late)

**What the player sees.** (Screen SC-08, key B.) Choose a building and a spot and press Queue. The order shows as a ghost outline with a number. You can queue up to a few, reorder them and cancel. A built or planned building can be saved as a blueprint (a name, its pieces, its rotation) and placed again on another terrace as a ghost that snaps to ground that fits.

**Rules.**
- At the hamlet start there is one builder and one site, so the first queued job waits behind it and the card says so ("Waiting for the builder, about 2 days"). Required stock is read from the site's material stacks (Blacksmith 2.4).
- Queue length is TG 4. The steward admits a queued job when a site is free (SITES_MAX, SCS 7.5) and the pre-stock rule is met; admission still happens at dawn (SCS 3.3, step 8).
- Queued jobs reserve nothing until admitted, so they cannot starve the live sites.
- The queue keeps its order unless the player moves it; if a site cannot be admitted for 3 days, the player sees why (no bricks, no free workers, no ground) in the queue card.
- A blueprint is a list of placements relative to its anchor. Placing one checks the siting rules (never on tread 6 or more, 2 m alleys, 15 percent detour, SCS 8.4) and shows red where it fails. The game does not break the "no grid" rule: blueprints are free-angle, not snapped.
- Blueprint count limit TG 12. Blueprints save with the city.

**Depends on.** Construction and siting (SCS 7.5, 8.4); Building Catalogue. New state: queue and blueprint store.

### 5. Undo and demolish refund (effort M, payoff medium)

**What the player sees.** Press Undo within a short window after placing a site and it vanishes with a soft sound, returning anything already delivered. A built house can be marked for demolition; builders take it apart course by course (the build in reverse) and bricks go back to stock.

**Rules.**
- Undo window: TG 60 game minutes after placing, and only before the first brick is laid. After that the site must be cancelled, which unwinds the walls over time.
- Demolish refund: TG 70 percent of bricks, 90 percent of planks (matches scaffold recycling, SCS L10), 0 percent of mortar and finish. The rest is rubble that porters carry to the quarry spoil heap.
- Residents of a demolished home are rehomed by the steward at the next dawn; their morale takes a TG -5 hit for 2 days, no more.
- Demolishing a landmark (Great Diviner Tower, shrines, anything in the Quests list) is blocked.
- Every refund is a normal stock transfer, so the hourly conservation check (SCS 9) still holds. Rubble is a named good.

**Depends on.** Construction state machine (SCS 7.5); fusing (SCS 10.3), since fused buildings must be un-fused before taking apart; Economy Balance Sheet for rubble value.

### 6. Needs overlay (effort M, payoff high)

**What the player sees.** One key (N, SC-04) tints the hill by what is short. Tabs: Water, Food, Bricks, Workers, Housing, Mood, Money. Money shows households that cannot pay for bread and the Crown Chest, read-only. Green is fine, amber is thin, red is short. A building glows by its own need; a terrace shows the worst of its buildings. Hovering shows the one number behind the colour (for example "bread cover 0.7 days").

**Rules.**
- It reads the same cover numbers the steward uses (SCS 6.2) and the hunger and morale states (SCS 5), so what the player sees is what drives the city. No new calculation.
- Colours follow the UI style guide: good green with a tick, thin amber with a dot and dotted pattern, short red with a triangle and striped pattern. The four palette modes apply, and `a11y.overlay_pattern` Auto forces patterns on for colour-blind palettes.
- The first amber need pulses the button once (hint H-OVERLAY). The Bricks tab shows each site's stack counts next to the colour.
- Thresholds: amber at TG 1.5 days cover, red at TG 0.75, matching the steward's dead band (SCS 6.3).

**Depends on.** Snapshot read access (SCS 10); Accessibility and Settings. No new state.

### 7. Time controls (effort S, payoff high)

**What the player sees.** A small clock with Pause, x1, x2, x4, x8, x16. Hint H-SPEED offers it after 20 seconds of idle waiting on a site. The whole simulation obeys it, not just building. The clock shows the day, hour and season. At fast speeds the sky and the bell still tick, and the music ducks.

**Rules.**
- Speed multiplies agent ticks per frame, as the T key already does (SCS 3.1); a tick is never shortened. x16 at 60 fps is about 1 tick a frame, well under the 32-tick cap (SCS 3.2).
- Pause freezes the simulation but not the camera, the player, UI or conversations. Opening a conversation or the journal does not pause by default (TG, a setting).
- Speed drops to x1 automatically for: a town event, a conversation, a festival start, the first Torrent day of a run, and any new warning from the needs overlay (settings can turn each off).
- Above x4 the render skips agent animation detail and draws people as simple figures to protect the frame budget (SCS 10.8).
- Sleeping in the player's house uses coarse mode (SCS 3.4), the same code path as the away summary (15).

**Depends on.** Fixed-step loop (SCS 3.2); coarse mode (SCS 3.4). No new state beyond the chosen speed.

## 3. People and story

### 8. Who's who journal (effort M, payoff medium-high)

**What the player sees.** A journal page for every named person you have met. The card fills itself: portrait, name, class, job, home (with a pin), a few lines of schedule ("at the bakery from dawn to noon"), mood word, relationships, and "last words", the final thing they said to you. Unmet people show as blank silhouettes with a clue to find them.

**Rules.**
- A card unlocks on first conversation. Each field unlocks by play: job and home on first talk, schedule after TG 2 days of seeing them, relationships after a quest or gossip mention.
- Schedule text is generated from the NPC Schedules and Traits data, never typed by hand.
- "Last words" stores the last line id shown, so it works with every dialogue page.
- Search and filter by trade, class, place; a Pin button feeds the waypoint trail (2).
- Dead or departed people stay in the journal, greyed, with their last known place.

**Depends on.** Content: NPC Schedules and Traits, Name Bank, Dialogue pages; dialogue line ids. New state: met set, per-field unlock flags, last-line ids.

### 9. Quest log with a "next step" line (effort M, payoff high)

**What the player sees.** (Draft strings for the tutorial quests are in Tutorial 6.3.) Each open quest has one plain sentence at the top: "Next: take the cypress offcuts to Maren the sawyer on the lower terrace." A Pin button sends it to the waypoint trail. Finished steps stay below, quietly, so you can reread the story. On return from time away, the pinned next step appears on the away card (15) as "Where you left off".

**Rules.**
- The next step comes from the quest data, one string per step, written by the quest author, and is rewritten if the world has changed (the target moved, the building is not built yet: "Next: wait for the new bakery to finish, about 3 days").
- Quests that wait on the city (a building, a harvest, a festival) show an estimated time from the construction and calendar systems, so the player knows when to come back.
- At most TG 5 quests are shown as active; the rest are Available in the journal with their giver.

**Depends on.** Interactions: Prompts and Quests; Quests: Building and Economy, Divination and Selvari Arc; construction progress (SCS 7.5); calendar. New state: step pointer per quest (partly exists).

### 10. Omen forecast (effort S, payoff high)

**What the player sees.** At the seers' hall, at the gauge pillar and in the journal (hint H-FORECAST when a seer arrives), a one-day-ahead reading: "Tomorrow the river runs Swift." Seers in the street say it too, in their own voice, from the Omen Library. A small icon sits on the clock for tomorrow.

**Rules.**
- The simulation already rolls tomorrow's flow step and publishes a forecast at dawn (SCS 3.3 step 1, 4.3). This feature only shows it.
- Accuracy is TG 90 percent by default, rising to 100 percent once the seers' hall is upgraded; a wrong forecast is a seer's "the water kept its own counsel" line. Forecast errors never change the actual flow.
- Torrent warnings add a text tip ("Move bread carts to the upper terrace") and, if the player has told the class (GDD 3B), halve the penalty as SCS L7 already allows.
- Two days ahead unlocks with the Great Tower's lower hall (a reward), TG.

**Depends on.** Flow and omens (SCS 4); Content: Omen Library. New state: forecast accuracy per seers' hall level.

### 11. Gentle failure (effort S, payoff high)

**What the player sees.** When bread runs short or a Torrent run hits, the city slows, grumbles and asks for help; it does not collapse or lose buildings. After a run of bad days the city lets the player catch up: a few dawns where pressure eases.

**Rules.**
- Hard floors already exist: work rate is never below x0.40, morale only scales work x0.9 to x1.1, mood moves a third of the gap a day (SCS 5.3, 5.4, 9 L9). Add: no building is ever destroyed or abandoned by a bad day, and nobody leaves the town while cover is above 0 days.
- **Catch-up grace.** After TG 3 consecutive days with any need red, the next TG 2 dawns lower event draw weights for bad events by TG 50 percent and raise the caravan weight (SCS L1, L8). Grace has a TG 10-day cooldown so it cannot be farmed.
- **Slow Day and alms loaf.** If more than 30 percent of Station 1 and 2 people have mood under 35 for 5 days, the town has a Slow Day. Those trades work at 0.6 of their rate for one day, and the steward announces it. A Slow Day cannot recur for 20 days. The temple's alms loaf goes to anyone who cannot pay, one a day (Simulation Core Spec 10A.11 and 10A.13).
- **Friendly cause line.** Every slowdown names its cause in plain words ("Hunger is slowing the quarry"), the Visible cause rule (SCS 2).
- A setting, Gentle or Standard or Hard (TG 0.5x, 1x, 1.5x on shortage penalties), lets the player pick. Default Gentle.

**Depends on.** Stability table (SCS 9), event system (SCS 7.7), tuning table. New state: grace counter and cooldown.

## 4. Synergies

### 12. Footpath synergy between bakery and well (effort M, payoff medium)

**What the player sees.** When a good path runs between two buildings that work together, a small gold thread appears over the path and both buildings show a soft glow. Hover tells you: "Bakery and well: water carried 30 percent faster."

**Rules.**
- A pair is a recipe link (SCS 7.3, Craft Recipes and Chains): a bakery needs water, a mason's yard needs a quarry, and so on. If the connecting route is tier 2 or higher and shorter than TG 60 m, the link is Joined.
- Joined links give the producer TG +10 percent output (+15 percent at tier 3), applied through the day modifiers (SCS 4.5) and clamped by RATE_CLAMP (SCS 5.4, 1.4 max).
- Never more than TG +20 percent total from synergies on one building. Synergy never creates goods from nothing: it only shortens haul time and cuts spoilage, so conservation (SCS 9) holds.
- The path itself still wears under SCS L3, so synergy does not lock one trail in.

**Depends on.** Footpath tiers (SCS 8.2); recipe links; flow fields for distance. New state: a link table rebuilt at dawn (SCS 3.3 step 6).

### 13. Landmark builder chatter (effort S, payoff low-medium)

**What the player sees.** Builders on and around a finished landmark chat more and mention it. Their lines go into the codex and journal as new entries.

**Rules.**
- Landmarks are the Great Diviner Tower, shrines, the seers' hall and the diviner pools (from the Building Catalogue).
- Within TG 30 m of a finished landmark, builders on a break pick lines from a Landmark Chatter pool (a new section on Dialogue: Construction Stage Chatter) with TG 2x the usual chance. Each landmark adds up to TG 6 lines.
- The first time the player hears a given line it unlocks a codex entry or a journal note (a "remembered" tag), which feeds Achievements.
- No numeric benefit, only mood: workers near a landmark get TG +2 morale (inside the SCS 5.3 clamps).

**Depends on.** Dialogue: Construction Stage Chatter, Content: Codex Entries, Achievements. New state: heard-line flags.

### 14. Festival boosts (effort S, payoff medium)

**What the player sees.** On festival days stalls open, banners rise and more visitors arrive. Shops restock faster and queues are longer. When the festival ends, a one-line summary appears ("Festival of Still Water: 41 visitors, shops restocked twice").

**Rules.**
- Festival dates come from Content: Calendar and Festivals (SCS 3.1, season clock). At the festival's dawn, boosts begin and run TG 3 days.
- Visitor spawns: TG x1.5 the base rate, capped by free lodging (SCS 5.5 caps still apply to settlers; visitors do not settle).
- Shop restock: the dawn restock run happens twice a day instead of once. Prices move no more than 4 percent a day (PRICE_STEP, Simulation Core Spec 10A.5).
- Production does not rise; only distribution does. Bread demand rises TG 15 percent, which is the cost that keeps it a trade-off.
- Festival cannot start while any need is red (SCS L8), it waits for the grace period (11), and the player is told why.

**Depends on.** Calendar and Festivals; Shop Inventory Lists; event system; Visitors dialogue. New state: festival timer.

## 5. Everyday comfort

### 15. Autosave, resume and while-you-were-away (effort M, payoff very high)

**What the player sees.** The game saves quietly each dawn and after major actions, and on closing. Opening the game shows a Resume screen: the day, the season, a small picture of where you stood, and a button. If time has passed, a summary slides in (screen SC-15, also the returning-player recap, Tutorial 8): "While you were away: 3 days, the bakery was finished, 2 newcomers arrived, the river ran Swift twice."

**Rules.**
- Autosave at every dawn (SCS 3.1, dawn clock) and on a TG 5-minute timer, with rolling TG 3 backups. Manual save to a named slot is also offered. Save format is the deterministic state plus seed (SCS 10.7).
- Away time: real time offline advances the city by at most TG 8 game days (about 64 real minutes at normal speed) using coarse mode (SCS 3.4), never more, so the city moves on gently. Anything longer shows "The city rests while you are away" and stops at the cap.
- Coarse mode follows the same dawn order and the same dampers (SCS 9); it just skips animation and agent paths. It must produce a result within TG 2 real seconds, which the headless harness checks (SCS 13).
- The recap shows after 1 game day or more away, or 3 real days, never after a quick reload. The first return reassures ("Nothing was lost"). After 5 or more game days the Steward adds one short echo line, not a second report. The card ends with where you left off, the most urgent need and one unseen tip, at most 6 lines.
- The summary lists, in this order, buildings finished, people arrived or left, events, and any red need still open. It reads from a diff of the snapshot, not from separate bookkeeping.
- Because the live game is one HTML file, the save sits in the browser's storage; a Download save button writes a file (for backup), and Load from file reads it. Storage failure never stops play: the game warns once and runs without saving.

**Depends on.** Deterministic seeded core and save (SCS 10.7); coarse mode (SCS 3.4); migration plan for the game code thread (SCS 14). New state: last-saved wall time, snapshot for the diff.

### 16. Accessibility and low-spec mode (effort M, payoff high)

**What the player sees.** The existing Accessibility and Settings page covers text size, colour-blind overlay and reduced motion. New: a Low-spec mode toggle (and an automatic suggestion if the frame rate stays under 30 for 20 seconds).

**Rules.**
- Low-spec drops, in this order: shadows to a single cascade, people drawn on screen to TG 150 (from the SCS 10.6 limit), distant buildings to simple fused meshes (SCS 10.3), pixel ratio capped at 1, particles and birds off, bricks on active sites drawn as courses not pieces beyond TG 60 m.
- It never changes simulation: the same seed gives the same city, so saves move between machines.
- A frame-time readout lives in the debug panel (SCS 11), and the automatic suggestion can be turned off (`perf.low_spec` Off, On, Suggest). Drawn crowd density has its own comfort setting (`motion.crowd_density_drawn`); low-spec picks Half unless set.
- All warnings and overlays keep working in low-spec; only looks go.
- Text size, colour-blind overlay, reduced motion, subtitles and key rebinding are implemented as in the Accessibility page, and the new features above must follow them: every overlay colour has an icon and pattern (6), no fast flashes (13, 14), and every timed prompt can be paused (7).

**Depends on.** Design: Accessibility and Settings; frame budget (SCS 10.8). New state: quality tier in settings.

## 6. Decisions

Decided by Forest, 26 Nov 2026:

1. **Fast travel feel.** A cart or lift ride between lantern posts, with a skip button to cut to the arrival.
2. **Default difficulty.** Gentle failure is the default setting.
3. **Away cap.** Offline progress is capped at 8 game days (about an hour of play).

Still open: none. Blueprints on shared worlds are out of scope; saved blueprints are per player only.

## 7. Ranked list of the new ideas (17 to 28)

Best payoff for effort, with the first-playable verdict (section 9).

| Rank | Item | Effort | Payoff | First playable |
| --- | --- | --- | --- | --- |
| 1 | 24. Settings page and presets | S | High | Yes |
| 2 | 20. Ledger readouts | M | High | Yes, basic |
| 3 | 25. Away summary extras | S | Medium-high | Later |
| 4 | 18. Needs overlay drill-down and alerts | S | Medium-high | Should |
| 5 | 17. Shop aggregator and price memory | M | High | Price memory only |
| 6 | 26. Queue and crowd readability | S | Medium | Should |
| 7 | 22. Smart pathing | M | High | Later |
| 8 | 23. Undo and demolish extras | S | Medium | Later |
| 9 | 21. Chain view and follow-this-stone | S | Medium | Later |
| 10 | 19. Build queue extras | M | Medium | Later |
| 11 | 27. Map with posts and saved pins | M | Medium-high | Later |
| 12 | 28. Photo-mode friendly pause | S | Low-medium | Later |

## 8. New ideas for the new systems (items 17 to 28)

These ride on systems specced after v1.1. All are views, controls or presets over state the simulation already keeps unless a "New state" line says otherwise. Numbers marked TG are tuning guesses. Effort S, M, L as in the intro.

### 17. Shop aggregator and price memory (M, payoff high)
**What the player sees.** In the journal (SC-07) a "Where to buy" page. Type or pick a good ("lamp oil") and see every shop that stocks it, the price now in coins, how far it is, and a small arrow for dearer or cheaper than the town's usual price. The page remembers the last price seen per shop and good, and flags a change since your last visit ("was 3 dr").
**Rules.**
- Only shops the player has entered, or whose sign has been read from within TG 4 m, are listed. Unvisited shops show "unknown". No omniscient market view.
- Price memory stores the last seen price and the game day. It is the player's memory, not live data, so a stale price shows its age ("seen 6 days ago").
- Pin on a row feeds the waypoint trail (2). Rule of no overlap in catalogues: shops may sell the same goods, so the list is often longer than one.
- Money format follows Accessibility section 12 (largest coins first, `money.format`).
**Depends on.** Shop inventories and prices (Currency and Barter, shops.json); journal (8). **New state:** per shop and good, last price and day, saved with the city.

### 18. Needs overlay: drill-down and alerts (S, payoff medium-high)
**What the player sees.** Clicking a red or amber tab (Water, Food, Bricks, Workers, Housing, Mood, Money) lists the three worst places and the plain cause ("Bread is short on the lower terrace: the baker has no flour"), each with a Pin. A small badge on the N key shows how many needs are red. New warnings can drop speed to x1 (setting).
**Rules.** Cause strings come from the sim's limiting-factor text (Visible cause rule, SCS 2) so nothing is computed in the UI. At most one toast per need per TG 2 game days so it never nags.
**Depends on.** Needs overlay (6), time controls (7). No new state beyond the last toast time.

### 19. Build queue extras: "why not yet", rush and quiet pause (M, payoff medium)
**What the player sees.** In the queue card each job shows its blocker in words and a small stock bar from the site's material stacks ("Bricks 120 of 400, porters bringing about 60 a day"). A job can be Paused (keeps its place, takes no stock) or moved up. A "Rush" tag asks the steward to pre-stock this one first; it never skips safety rules.
**Rules.**
- Rush is a priority nudge on pre-stock only. It cannot bypass SITES_MAX or the dawn admission.
- With one builder at the start, the card says "You have 1 builder" and suggests the Hamlet quests that bring more (read from the quest data).
**Depends on.** Build queue (4), site stacks (Blacksmith 2.4). New state: paused and rush flags per job.

### 20. Ledger readouts (M, payoff high)
**What the player sees.** The ledger (L, SC-03) shows the player's purse, today's income and spend with sources ("Sold 4 lamps: 12 dr"), wages owed and paid ("You owe Peder Barrowgate 8 dr"), and the town treasury as a read-only Crown Chest line. A seven-day sparkline per line. Owed amounts use "owes" plus an icon.
**Rules.**
- Reads the snapshot's money transfers; every line is a normal transfer in the conservation check (SCS 9), so no new bookkeeping. Each transaction has a one-line text.
- Wages shown at the class Station rate (spec 10A). Porter wage 8 dr is the reference value.
- Can be exported as a text list from the Options screen (accessibility).
**Depends on.** Money and class economy (spec v1.2, section 10A); UI SC-03. New state: a 14-day ring of daily totals per line (derived, rebuildable from the snapshot).

### 21. Chain view and follow-this-stone (S, payoff medium)
**What the player sees.** A toggle on the ledger or hover card draws ribbons along haul paths from quarry to yard to site, width showing units a day, with a red pulse at the limiting step (Blacksmith 7.2). On a site's pile card, Follow tags one unit and the camera follows it (Blacksmith 7.3).
**Rules.** Ribbons use the aggregated flow the sim already keeps. Follow uses the cutscene rig's follow shot, so reduced-motion Steady mode applies.
**Depends on.** Blacksmith and resource sites spec; camera rig. New state: one sample id.

### 22. Smart pathing: bulk-walk, stairs-first and jam avoidance (M, payoff high)
**What the player sees.** Click-to-walk and the trail prefer the route that is quickest to walk, not the shortest, so busy plazas, long queues and steep ladders are avoided when a similar-length route exists. Within a few metres a ladder or stair stop prompts a quiet "Climb?" instead of auto-climbing. If the route is blocked by a jam for more than TG 10 s the walker offers "Wait or reroute".
**Rules.**
- Cost = distance plus TG 0.5 s per metre of crowd density above 0.5 people per square metre (the density grid, Crowds 2.3) plus ladder cost. Reads the existing flow field and density, so no extra search.
- Never routes through a shop queue spine, a closed building or a scripted scene area.
- The player is never pushed by a crowd; click-walk stops one body-width before an NPC (item 3).
**Depends on.** Flow fields and density grid (Crowds 3, 2.3); click-walk (3). No new state.

### 23. Undo and demolish extras (S, payoff medium)
**What the player sees.** After a demolish order the Undo window shows a clear refund preview before you commit ("Returns 700 of 1,000 bricks"). A Recently demolished list in the queue card allows re-placing the same footprint for TG 3 game days.
**Depends on.** Undo and demolish (5); building queue (4).

### 24. Settings: presets and a single Gameplay page (S, payoff high)
**What the player sees.** One Gameplay tab with plain words: difficulty (Gentle, Standard, Hard), time-speed auto-drops, hint level (Full, Fewer, Off), autosave frequency, and money format. Three presets: Relaxed, Standard, Hands-on. Accessibility starter preset from Accessibility section 2 stays separate and sets values only.
**Rules.** All settings use flat keys (`gameplay.difficulty`, `gameplay.hints`, `gameplay.autosave_min`, `gameplay.autodrop_speed`). A setting only changes the UI or the pace dials already in the tuning table, never the seed. Changing a setting mid-run is allowed and logged in the debug panel.
**Depends on.** Accessibility settings table; gentle failure (11). New state: the keys.

### 25. Away summary extras (S, payoff medium-high)
**What the player sees.** The away card (15) gains a "Needs your attention" line (a quest waiting on you, a red need, a payment due) and, if a festival was missed, a single line about it. A button "What did I miss?" opens the log of up to 20 events.
**Rules.** Same snapshot diff, no new bookkeeping. At most 6 lines on the card; the log is separate. Missing a festival has no penalty.
**Depends on.** Away summary (15); Calendar and Festivals; event log.

### 26. Queue and crowd readability (S, payoff medium)
**What the player sees.** Hovering a shop shows "Queue: about 3 minutes" using the queue spine length and service time, so the player can choose to come back later. A faint ring at the plaza edge shows when it is crowded ("Busy"). No numbers shown beyond a word.
**Depends on.** Crowds spec 6.1 (queue spine, service time) and 3.5 (plaza density limits). No new state.

### 27. Map with fast-travel posts and saved pins (M, payoff medium-high)
**What the player sees.** A map screen (SC-14) with terraces, the player's trail, named places, the unlocked fast-travel posts and saved pins. Posts can be named. The map opens with M, and Esc closes it.
**Rules.** Fog of war: unwalked terraces show only silhouettes. The pins are the same as the waypoint trail's (2). Number keys 1 to 4 travel to the first four posts but are off in conversations and shops.
**Depends on.** Fast travel (1), waypoint trail (2). New state: post names.

### 28. Photo-mode friendly pause (S, payoff low-medium)
**What the player sees.** In photo mode (Cutscenes section 6) the simulation is paused and the HUD hides. Leaving restores the speed. A shot saved shows in the journal.
**Rules.** Uses time controls Pause; photo mode never advances the day.
**Depends on.** Cutscenes and camera spec 6; time controls (7).

## 9. First-playable cut line

The first playable is the hamlet start: one builder, a plaza, a handful of NPCs, the first week of play, the tutorial's first 30 minutes. It must be comfortable to play and return to, and must not need systems that only matter once the hill is large.

**Ships in the first playable (must):**
1. Autosave, resume and away summary (15), with the recap card, snapshot diff and 8 game day cap.
2. Sprint and click-to-walk (3), plus tutorial hints H-SPRINT, H-CLICK.
3. Time controls (7) with auto-drop to x1.
4. Omen forecast (10), one day ahead.
5. Quest log with next step (9) and Pin (the trail ships with it).
6. Waypoint trail (2), one active pin.
7. Needs overlay (6) with Water, Food, Bricks, Workers tabs, patterns and icons.
8. Accessibility and low-spec (16): text scale, palettes, reduced motion, low-spec toggle.
9. Gentle failure (11) with its Friendly cause line, as a setting defaulting to Gentle.
10. Settings page (24), Gameplay tab, three presets.
11. Ledger readouts (20) basic: purse, today's lines, wages owed.

**Ships if time allows (should):**
12. Who's who journal (8), basic cards.
13. Shop aggregator and price memory (17) with price memory only (not the full "Where to buy" search).
14. Needs overlay drill-down (18).
15. Undo (5, undo only, no demolish).
16. Queue readability (26), word only.

**Later (after the first playable):**
Housing and Mood and Money tabs of the overlay, demolish refund, festival boosts (14), path synergy (12), landmark chatter (13), build queue and blueprints (4, 19, 23), chain view (21), smart pathing (22), map (27), fast travel (1), photo pause (28), away extras (25).

**Why this line.** Everything above it either protects a returning player (autosave, away, next step, trail, overlay, gentle failure) or removes a daily friction (sprint, click-walk, time). Everything below it either needs more than one builder and several sites to matter, or depends on a stable building catalogue and siting (queue, blueprints, fast travel, synergies). The tutorial spec teaches each must-have tool at the minute it is first useful, so none arrives unannounced.

## 10. Settings, cues and tuning keys

**Settings keys (new or touched).** Keys follow Accessibility section 2.

| Key | Options | Default | Feature |
| --- | --- | --- | --- |
| `gameplay.difficulty` | Gentle, Standard, Hard | Gentle | 11 |
| `gameplay.hints` | Full, Fewer, Off | Full | Tutorial |
| `gameplay.autosave_min` | 2, 5, 10, Off | 5 | 15 |
| `gameplay.autodrop_speed` | per event type, On or Off | On | 7 |
| `gameplay.away_cap_days` | 4, 8 (fixed default) | 8 | 15 |
| `motion.ride_travel` | Ride, Fade | Ride (Fade if reduced) | 1 |
| `motion.crowd_density_drawn` | Full, Half, Quarter | Full (Half in low-spec) | 16 |
| `perf.low_spec` | Off, On, Suggest | Suggest | 16 |
| `money.format` | Mixed, Drip only | Mixed | 17, 20 |
| `a11y.overlay_pattern` | Auto, Always, Off | Auto | 6 |
| `ctl.skip_hold_ms` | 0, 500 to 2000 | 0 | 1 |

**Tuning guesses to join the SCS tuning table.** Fast travel unlock walks (5), ride length (2 to 4 s), trail look-ahead (40 m), re-route interval (1 s), sprint speed (x1.8), undo window (60 game minutes), demolish refund (70 percent bricks, 90 percent planks), overlay amber 1.5 days and red 0.75 days, away cap 8 game days, away compute budget 2 s, autosave 5 minutes, 3 backups, catch-up grace (3 red days, 2 dawns at 50 percent bad weights, 10-day cooldown), toast limit (1 per need per 2 game days), crowd cost in pathing (0.5 s per metre above 0.5 people per square metre), queue patience 60 or 120 s.

**Audio cues each feature uses (from the Audio cue map).** Pin set: a soft chime. Trail appears: faint motes shimmer. Autosave: quiet low tone at dawn. Overlay open: a hushed rush. Warning on a red need: one low bell. Speed up: short rising tick, down: falling tick. Fast travel: cart rumble or a lift chain. Undo: a soft inhale. All carry captions in the Dialogue and sound mode.

## 11. Change log

- 1.0, 26 Nov 2026: first version.
- 1.1, 26 Nov 2026: Forest decided the three open points (section 6).
- 26 Nov 2026: synced to Simulation Core Spec v1.2, sections 10A and 10B (money economy).
- 1.2, 26 Nov 2026: brought up to date with the money economy, hamlet start, site material stacks, UI kit, tutorial, cutscene, crowds, audio and NPC specs; added items 17 to 28 (section 8), the first-playable cut line (section 9), the settings table (section 10) and the separate ship list (qol-ship-list.md).
