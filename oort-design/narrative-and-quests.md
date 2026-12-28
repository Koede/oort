> Decision (Forest, 3 Dec 2026; confirmed 20 Dec 2026, issue #137 closed): the full Queen and court stay. They are not in the town from the start. They appear as the castle emerges while the city grows (castle, Great Hall, plaza), and this reverses the earlier "distant crown only" idea. Nothing in this design is cut.

# Design: Narrative Arc and Quest Structure

Version 1.0, 26 Nov 2026. Design only, no game code and no edits to the live game. Every number marked TG is a tuning guess that nobody has playtested. Effort: S is under a day, M is two to four days, L is a week or more.

Read first: Lore: History and Factions, Interactions: Prompts and Quests (q01 to q12), Quests: Building and Economy, Quests: Divination, Quests: Selvari Arc, Dialogue: Queen and Court, Dialogue: Seers, Design: Currency and Barter (section 5, favour), Design: Blacksmith and Resource Sites, Design: Artificer and Automatons (section 14), and `oort-game/qst.js` (the 12 shipped hooks). The Writers' Style Guide rules are applied in section 9.

New canon in this page is marked **(proposed)**. Forest accepted the central answer (the river slept because Oort stopped reading it honestly, Tower footing over the old channel) on 26 Nov 2026, so section 2 is canon. Other (proposed) items still await a decision. Seasons (section 7.3) are to be implemented in full, not as a stub.

## 0. Summary

- **The story.** Year 142. The river woke after nine years asleep, and Oort grows again wherever people walk. The player arrives as a stranger and, over a few hundred days, helps raise the hamlet into a great city. The long question is *why the river slept*. The answer **(proposed)** is that Oort stopped reading it honestly: the Court swallowed the Oracle in Year 122, readings were shaded for the throne, and the river went Still in Year 130. It was not dead, it was not being answered.
- **The spine.** Five acts that follow population and building gates already in the specs, ten chapter quests (M01 to M10) that carry the main arc, eight faction chains, three character arcs (Selvari, Nasir, Ulf), and one hidden axis, **Candour**, that records whether the player tells the town the truth.
- **The finish.** A final choice about how the Great Diviner Tower is finished, which gives three Charters (long-term endings) and layers Selvari's four trust endings on top. The game never ends: after the Great Reading the city keeps growing and chains turn into repeatable seasons.
- **Biggest finding.** The three quest sets reuse ids q13 to q26, so they cannot all be wired. Section 9 lists 28 contradictions and the fix for each; the fixes are now applied to the source pages. Fix the ids and the favour numbers before the game thread wires anything past q12.

## 1. What the player is doing, in one paragraph

You walk into a hamlet on a shelf of cliff, with one builder, a quarrier, a mason, a farmer, a baker and a porter. You help it eat, then house itself, then trade, then argue, then reach for the sky. Each faction wants Oort to be a different city. Your choices decide which, and the river is listening to what you say about it.

## 2. The central mystery and its clues

**The question.** Why did the river sleep from Year 130 to Year 139, and what is it doing now?

**The answer (proposed).**

1. The Great Diviner Tower was begun in Year 68 on the crown of the terraced hill. Its footing sits over the old upper channel of the river, the one the Swift passage still follows below the grate.
2. The Tower stood to the seers' chamber and crown room by about Year 98 (see contradiction 19). The channel was squeezed and the river began to "speak through brass": the recast bell's second voice (Year 77) is the first sign.
3. In Year 122 the Court took the seers into its own halls and readings began to be shaded to suit the throne. The river is answered, or it is not. Year 130 it stopped speaking to the town.
4. Imra Vell, Selvari's teacher, went down the Swift passage in Year 139 to read why the river was changing. Her bell, rung at the first ledge, is the **Wrong Bell** of Year 139 (proposed link: the town heard an ending, it was Imra's bell). She did not come back.
5. In Year 142 the river woke because the Court and the Tower were told to listen together. The Swift passage now presses against the Tower footing. It will not stay patient.

**The clue motif, the third (proposed).** The third stair that shifts (q01), the third lantern on the cave path (q04 in the shipped list), the third beam at the Brass Fish (SQ-02), the thirty-one lamps of the Third Stair (SQ-03), and the warden lost below the third landing (Year 136, faction hook). Players should notice by Act III that everything points at the third landing. The third landing is where the Swift passage meets the Tower footing. Do not state this until M08.

**Clue ledger.** Eight clues, each a small item in the journal (`clue.01` to `clue.08`). The player needs five to unlock the full reveal in M09, so the reveal is never missed by playing a different faction.

| Clue | Where it is found | Quest |
| --- | --- | --- |
| clue.01 The river answers honest readings | Aurelith's idle line "never wrong, only early, late, or looking elsewhere" plus a Still Pool reading | M03 |
| clue.02 The second voice | Bell note too high, no brass in it | qd19 (Pillar's Second Voice) |
| clue.03 The cave runs backwards | Water running uphill at the eastern mouth | qd16 |
| clue.04 A shaded reading | A seers' book entry that was changed | S2 (Shaded Verse, new) |
| clue.05 The iron doors | Archive sealed in Year 130, why | A2 (Iron Doors, new) |
| clue.06 The missing warden's lamp | Found at the third landing | W1 (new) |
| clue.07 Imra's cord | Frayed bell cord at the ledge post | SQ-04 |
| clue.08 Imra's ring | Pale ring on the Swift bank | SQ-07 |

## 3. Acts and unlock milestones

Population and building gates marked TG except where a spec already fixes them. Where an existing page gives a gate, the source is named. The game thread's `CIVIC` list in `hamlet.js` already brings seers, merchants, wardens, scholars, the Steward and the Queen by population, so the act gates below must be matched to its thresholds (I did not read those numbers; check before wiring).

| Act | Title | Gate in | Player goal | Main beats | Unlocks |
| --- | --- | --- | --- | --- | --- |
| I | The Shelf That Holds | New game, population about 1 to 30 (TG) | Keep people fed and housed | Selvari's tour, first house, first loaf, first reading, q01 to q12 hooks | Gauge reading, q08 bell, M01 and M02 |
| II | Hods and Hearths | Population about 30 to 90 (TG), first bakery and mill working | Make the economy hold | Building and Economy set, guild friction, Steward's seal (section 5.3), Selvari SQ-01 to SQ-03 | Nasir arrives (pop 90, Blacksmith page 1.2), Iron patterns, shops |
| III | Four Mouths | Population 90 to 250. Ends when Ulf arrives (pop 250, 35 finished buildings, Artificer page 3) | Pick what the factions get | Divination set, faction chains open, Steel at pop 180 (Blister Steel), Archive reopened, Selvari SQ-04 and SQ-05 | Faction shops at Known, Steel, the Court's summons |
| IV | The Crown and the Deep | Population 250 to about 600 (TG), Tower above 12 m (Artificer page 14, Q_ART_04) | Face the Court and the deep | Queen's summons (SQ-06), Lowhollow reopening, Heron over the Tower, Deepwell chain, clue ledger full | Crown Stair pass, Lowhollow, aqueduct plans |
| V | The Great Reading | Tower at 80 percent or population about 600 (TG), five clues found | Decide how the Tower is finished | M09 reveal, SQ-08, M10 choice, the Great Reading festival | Charter, epilogue, Year 143 |

**Chapter quests (the main arc).** Prefix `mq`. Each has a trigger, one choice with a flag, a favour or Candour effect, and a reward that is access or cosmetic, not coin, following the Artificer page's rule. Choices never fail the player (gentle failure default).

| Id | Title | Act | Trigger | Beat | Choice and flag | Reward |
| --- | --- | --- | --- | --- | --- | --- |
| mq01 | First Light | I | Selvari's tour complete (Stop 8 and Closing) | Walk to the Gauge Pillar at dawn and hear the first reading with Selvari. She says she misread it once | Ask her about it or let it rest. `mq01.asked` | Journal opened, lore.03 |
| mq02 | A Reading for the Queen | I | First entry to the Tower crown room (QUEEN_FIRST_MEETING) | Queen sends you to read a cave yourself, per QF_07 | Her question answer sets `Q_STONE_VIEW` (already in the dialogue) | First cave pass |
| mq03 | What the Water Wants | II | Population 40 and one reading logged | Aurelith at the Still Pool: sit three days of readings, write them honestly. Clue 01 | Write the plain meaning or the pleasing one. Candour plus or minus | Reading scroll |
| mq04 | The Steward's Book | II | q12 done | Halvard counts what the city owes. The player carries the first dawn count to the Court | Report the count as it stands or round it up. Candour | Steward's seal part 1 |
| mq05 | Ink in the Archive | III | Population 90 and Ilvene's shop open (q03) | Thessaly Quill asks you to file a Still reading others call pointless | File it or burn it. `mq05.filed`. Filing gives Archive +3 | Archive page |
| mq06 | The Four Mouths | III | Three factions at Known | The Steward convenes the four heads at the Brass Fish: the Court, Tower, Masons and Fellowship each want the same ledge. Settle the ledge | Split, assign or draw lots. `mq06.ledge` | Ledge district choice (Section 8 ties) |
| mq07 | The Wrong Bell | III to IV | Clues 02 and 07 found, or population 250 | Scholars and Wardens quarrel over what bell was rung in Year 139. You ring the Last Bell test with Tamsin Reel | Ring in order or out of order. `mq07.order`. Ringing in order is Candour plus | Bell-ringer's cord upgrade |
| mq08 | The Third Landing | IV | Five clues found | Wardens open the third landing. You descend, see the Tower footing pressing the channel | Tell the Court first or tell the Tower first. `mq08.told` | Crown Stair pass |
| mq09 | What Imra Found | IV to V | SQ-07 done, SQ-06 done | Full reveal (section 2). Selvari, the Queen and the High Seer each have the same facts and three stories | Whom you tell first sets the chapter's tone only | Lantern upgrade |
| mq10 | The Great Reading | V | Tower at 80 percent and mq09 done | Decide the Tower's finish. Three options in section 6. The city votes by walking: more people cross the bridge you choose | `mq10.charter` | Charter, festival, epilogue |

## 4. Reputation and favour

Favour is per faction (Currency and Barter section 5). Ranks are **Stranger, Known, Trusted, Kin, Sworn**. The Currency page gives +3 for finishing a faction quest, +1 to +2 for a matching service and +1 for fair barter; it loses 3 for breaking a promise and 2 for siding against a faction. The shipped quest lists say "+1 standing" or "Court favour" without numbers. I fix this as follows (TG):

- **Hook quest (q01 to q26, SQ, Q_ART):** +1 favour with the giver's faction. This is the "+1 standing" in the lists.
- **Chain quest marked ★ (section 5):** +3 favour. These are the ones the Currency page means by "finishing a faction quest".
- **Thresholds (TG):** Known 3, Trusted 9, Kin 15, Sworn 24. A full chain is about 24 points with hooks, so Sworn needs the chain and most of the hooks.
- **Rank effects stay as in Currency and Barter:** each rank above Known gives a 5 percent discount, tier 3 shop goods need Known, tier 4 Trusted, tier 5 Sworn, and the top rank unlocks one faction item (home sigil, banner, wall piece per Home Customization).
- **Rivals.** Siding with a faction never lowers a rival's rank, except the explicit `-2 siding openly against a faction in a quarrel` rule on choice quests marked ⚔. Rank only gates access. This keeps the player free to be friends with everybody, and keeps the no-failure rule.
- **Candour.** A single hidden score from -10 to +10. Each choice that tells the town the plain truth gives +1, each that shades it gives -1. The seers, the Archive and Selvari respond to it; the Court and the Brass Fish respond to the opposite. It never blocks content, it changes who warms to you and the Charter you are offered first. Show it only as a line in the journal ("The town thinks you plain-spoken").
- **Selvari trust** stays 0 to 10 with tiers Wary, Friendly, Close, Trusted (Selvari Arc). Her tiers feed the ending only.

**Candour tagging of the shipped choices** so the build can set it from the flags that already exist.

| Quest | Open (plus 1) | Shaded (minus 1) |
| --- | --- | --- |
| qd13 A Misread Omen | admitted | blamed_gauge |
| qd14 Missing Apprentice | walked | bell |
| qd15 Torrent Nobody Believes | both | wardens_only |
| qd16 Cave Runs Backwards | published | quiet |
| qd19 Pillar's Second Voice | reported | waxed |
| qd20 Clerk's Reading | plain | verse |
| qd22 Ink Before Water | waited | guessed |
| qd23 Cold Pool at Home | warning (honest) | rest (gentle) |
| qd24 Selvari's Question | honest | never_wrong |
| bq20 Lime Ledger | truth | shaded |
| bq26 Dawn Count | witness | book |

(qd23 and qd24 are honest but unkind or unscientific; flag them neutral if Forest prefers.)

## 5. Faction quest chains

Each chain runs in the order: hook, ★ chain quest, hook, ★ chain quest, finale. **New** quests use the id prefix `fq-` and a three-letter faction code. Hooks already written are listed by their new ids (section 9, id rename). Chain finales give the faction's Sworn item path and set a flag the Charter reads.

### 5.1 The Pale Court (CRT)

Goal: order and the Tower as a monument. Hostile to the seers' independence.

1. q06 The Pale Court's Gift (hook, Act II)
2. **fq-crt-1 ★ The Hasty Dome.** A Swift or Torrent reading starts the Court's domed diviner tower (the lore hook). The Court wants it built in twelve days. Choice: rush it (build pace up, safety down) or refuse and give the real days. `fq-crt-1.rush`
3. qd20 The Clerk's Reading (hook)
4. **fq-crt-2 ★ The Tribute Count.** Chancellor Ondrel Hask asks you to verify the 3 percent remitted to the frost country. The count is short by one ring. Choice: tell the Queen or tell Hask. `fq-crt-2.told`
5. Q_ART_04 Heron over the Tower (Artificer chain)
6. **fq-crt-3 ★ The Sun-Ring (finale).** The Queen asks whose bell the city should hear in the Great Reading. Sets the Crowned Charter weight.

### 5.2 The Seers of the Great Tower (SEE)

Goal: read the river truthfully and publicly.

1. q07 Cold Water, Hot Words (hook)
2. qd13 A Misread Omen (hook)
3. **fq-see-1 ★ A Reading the Court Has Not Heard.** Aurelith gives you a Torrent reading to carry to the Heralds. Lady Nerienne Frostmere asks you to hold it a day. Choice: carry it now or hold. ⚔ `fq-see-1.carried`
4. qd14 The Missing Apprentice (hook)
5. **fq-see-2 ★ Shaded Verse (clue.04).** A seers' book entry has been altered. Trace the hand. It was Ostrin Vale, for the throne's comfort. Choice: expose him, quietly correct it, or leave it. `fq-see-2.fate`
6. **fq-see-3 ★ The Bell That Is Ours (finale).** The bell belongs to the Tower. The player helps the seers decide to ring the Torrent peal even if the Court forbids it. Sets the Open Reading Charter weight.

### 5.3 The Steward's Book (STW), an independent civic office

The Steward's Office (Year 96) is older than the Court (Year 104), so Halvard Oake belongs to neither (contradiction 11). Give him his own track, the **Seal**, in three parts.

1. q12 A House Is Not Finished Until It Is Read: seal part 1, and unlocks the next building tier
2. bq17 Who Owns the South Scaffold: seal part 2
3. bq25 The Winter Feud of the Bakers and the Masons: seal part 3
4. **fq-stw-1 ★ The Dawn Book.** With all three parts, Halvard lets the player write one line in the city's dawn move book. Choice: which trade is scarcest, which the player gets to name once. Gives access to the Steward's dawn view.
5. bq26 The Dawn Count and bq24 Hunger on the Scaffold fit between.

### 5.4 The Archive of Ripples (ARC)

Goal: every reading written, including Still readings.

1. q03 The Scholar's Missing Reading (hook, opens Ilvene's shop)
2. **fq-arc-1 ★ The Missing Torrent Scroll.** A scroll turns up in the Lowhollow with someone copying it. Choice: return it, copy it for the Archive, or let the copier keep it. `fq-arc-1.scroll`
3. qd16 The Cave That Runs Backwards (hook, clue.03)
4. bq20 The Lime Ledger (hook)
5. **fq-arc-2 ★ The Iron Doors (clue.05).** Why the Archive was sealed in Year 130: it refused to hide a reading. Read it. Choice: publish it, hold it for the Tower, or copy it for the Court. ⚔ `fq-arc-2.read`
6. qd22 Ink Before Water (hook)
7. **fq-arc-3 ★ Every Reading (finale).** Complete the set of omens (count follows the Style Guide conflict on 4 vs 20 omens per flow step, contradiction 22). Sets the Open Reading Charter weight.

### 5.5 The Masons' Guild (MAS)

Goal: the brick standard and fair pay.

1. q05 Two Ladders, One Wall (hook)
2. bq14 The Late Beam (hook)
3. **fq-mas-1 ★ The Sagging Wall.** A wall in the old rubble custom sags (lore hook). Decide whether it comes down. Choice: pull down, brace, or buy time. `fq-mas-1.wall`
4. bq23 The Cracked Course, qd26 The Vivid Forecast (hooks)
5. Q_ART_02 The Hod Rule (the Guild and the Artificer)
6. **fq-mas-2 ★ The Mason's Mark (finale).** The player sets one brick with their own mark in a finished house (custom 6). Unlocks the Mason's Mark brooch for good and the Tower's crown course.

### 5.6 The Sawyers' and Millers' Fellowship (SAW)

Goal: scaffolds and bread moving together.

1. q01 The Stair That Shifted, q02 Bread for the Fourth Ledge (hooks)
2. bq15 The Windmill Shaft, bq16 Night Shift at the Sawpit (hooks)
3. **fq-saw-1 ★ The Windstorm.** A Swift reading brings a storm that threatens the mill and the Tower scaffold. Choice: guard the mill or the scaffold. ⚔ `fq-saw-1.guard`
4. qd18 The Weather Wager (hook)
5. **fq-saw-2 ★ The Second Mill (finale).** The Court is asked to pay for a second mill. You take the case to the Steward. Unlocks the second windmill site.

### 5.7 The Wardens of the Lowhollow (WAR)

Goal: keep the careless out of the caves and the rail.

1. q04 Warden's Lantern (hook, third lantern)
2. qd15 The Torrent Nobody Believes (hook)
3. **fq-war-1 ★ The Missing Warden (clue.06).** A warden is missing below the third landing, as in Year 136. Find the lamp. Choice: report it, or find the warden before reporting. `fq-war-1.found`
4. qd21 The Drowned Lantern (hook)
5. Q_ART_05 Bad Water Day (Artificer chain)
6. **fq-war-2 ★ The Keys (finale).** Captain Rhosyn Ironstep, the Court and the Deepwell seers all want the Lowhollow keys. Choice: the Court (trade), Deepwell (readings), or keep with the Wardens. Sets the Lowhollow state.

### 5.8 The Brass Fish Company (BRA)

Goal: trade, an open market.

1. q11 The Tavern Fish (hook)
2. bq22 Oil for the Night Lamps (hook)
3. **fq-bra-1 ★ The Flour Corner.** A merchant bought the bread flour before a Still week (lore hook). Trace the seller back. Choice: expose, split the stock, or buy in. ⚔ `fq-bra-1.corner`
4. **fq-bra-2 ★ Readings for Sale.** The Company wants river readings sold as souvenirs. The Tower and Archive object. Choice: allow plain copies, forbid, or sell shaded ones. Candour tagged. `fq-bra-2.souvenir`
5. **fq-bra-3 ★ The Silver Fish (finale).** The tavern sign fish gets a story with the player in it. Links to SQ-02. Sets the Free Stair Charter weight.

### 5.9 The Deepwell Seers (DEE)

Goal: read the lower caves, keep readings from the Tower.

1. **fq-dee-1 ★ The Warning from the Depths.** Ilun Tarrow asks you to carry a Torrent warning up without the Wardens seeing it (lore hook). Choice: sneak or ask Rhosyn. `fq-dee-1.route`
2. **fq-dee-2 ★ Sefa's Silence.** Sefa Deepwell has not read in six years (Year 136 to 142). Why. Choice: leave her be, bring her a reading from the Archive, or bring Aurelith. `fq-dee-2.sefa`
3. **fq-dee-3 ★ The Lowhollow Shared (finale).** The Deepwell readings enter the Archive, or they stay secret. Sets the Open Reading Charter weight.

## 6. Character arcs

### 6.1 Selvari Nightbloom, the house guide

She is the player's guide in the tour, the Pool at home (HOUSE_13), the shop-order voice in home customization, and the personal arc SQ-01 to SQ-08. For the main story she is the *witness*: she is the one who knows what Imra went to learn.

| Selvari quest | Act | Main-arc tie |
| --- | --- | --- |
| SQ-01 Wet Flour | II | None; teaches trust |
| SQ-02 The Silver Fish | III | Haddo's story of the Swift, ties to fq-bra-3 |
| SQ-03 Thirty-One Lamps | II | The third motif |
| SQ-04 Cold Breath | III | clue.07, Imra's cord |
| SQ-05 Still Ears | III | Reading the river again; leads into mq03 |
| SQ-06 The Crown Stair | IV | The Queen asks what Imra found; feeds mq09 |
| SQ-07 Still Water | IV | clue.08, Imra's ring; Pool shows the Tower footing |
| SQ-08 The Last Stair Down | V | Plays before mq10; reveals the choice's stakes |

Rules: her trust never gates a Charter; it only changes how the ending feels (her four tiers stay as written).

### 6.2 Nasir Anvilbridge, the blacksmith

Loud, loyal, bangs things for fun. Arrives at population 90 (Blacksmith 1.2). His story is craft and cost: better tools mean faster stone, and the city's wall is only as good as its iron.

- **Existing:** pattern fees (Iron, Steel) and the "Blister Steel" quest at pop 180.
- **New, `fq-nas-1 ★ The Scrap Run`.** Scrap Hoofmarch (his apprentice, CHD-16) runs a tool to a far site and gets lost on a Swift day. Choice: find him alone or send a warden. Gentle failure: he is found either way.
- **New, `fq-nas-2 ★ The Steel for the Crown.** The Tower's crown needs steel ties and a lantern frame. Nasir will forge them if you bring charcoal. The finale gives the Tower its iron. Also gives the player the Steel trowel replacing q05's early steel reward (contradiction 10).
- **Rule:** Nasir is not a faction; his favour goes to the Brass Fish (merchants) or the Masons (tool buyers), whichever the player picks as the smith's guild in the Pattern Fee quest. Ask Forest (open question 4).

### 6.3 Ulf Brassanvil, the artificer

Loud, loyal, exact about numbers, tender with machines. Arrives at population 250, 35 buildings (Artificer page 3) after a three-day rumour. His chain is the **existing** Q_ART_01 to Q_ART_06 "The Wheel and the Hod", which slots into Acts III to V:

| Q_ART | Act | Main-arc tie |
| --- | --- | --- |
| 01 A Wagon at the Gate | III end | Brings the Brass Fish and Masons into the same talk |
| 02 The Hod Rule | IV | Masons quest chain fq-mas-2 |
| 03 Gravel for Wheels | IV | Footpaths; the road is the city's spine |
| 04 Heron over the Tower | IV | Court chain fq-crt-1, Tower above 12 m |
| 05 Bad Water Day | IV | Wardens chain |
| 06 Name the Big One | V | Gantry Hall; teaser for the aqueduct |

The teaser ("something long and wet on stilts") becomes the **aqueduct** long-term goal (section 7.3). The layout design already has an aqueduct map.

## 7. Endings and long-term goals

### 7.1 The Great Reading and three Charters

When the Tower reaches 80 percent, the Court finishes the crown stage and asks what the Tower should do. M10 offers three **Charters**. Each is a way to finish the Tower and a way the city thinks of itself, and each can be reached by several factions' routes.

| Charter | Tower finish (proposed) | What the city becomes | Who it favours |
| --- | --- | --- | --- |
| **The Crowned Charter** | The footing is sealed. The Tower is the Queen's monument and the river is read from a sealed gauge room | Order, stability, high tribute, fewer surprises. The river grows restless under the Tower; Torrents ring louder | Court, Masons, Steward |
| **The Open Reading** | The footing is opened. A listening hall lets the river rise into the Tower base; all readings are public, none shaded | Honest readings, risky Torrents, a Tower the town can walk into. The Archive is full, the Court is smaller | Seers, Archive, Deepwell, Selvari |
| **The Long Stair** | A weir and a bridge: the river is given a controlled channel past the Tower, and the Tower keeps its crown | A trading city, open market, paid readings. A compromise that costs the most coin and favours nobody fully | Brass Fish, Fellowship, Wardens |

How the Charter is picked: the player makes the final choice in M10. The number of people crossing each bridge during the walking vote adds a signal (the city's mood), but the player's choice wins. Favour ranks of Trusted or higher in the relevant factions unlock extra lines, not the choice itself. Candour sets which Charter the Queen offers first.

Each Charter changes:

- the Great Reading festival (who rings, who is silent);
- the Tower's silhouette and the plaza's gauge (art budget: three Tower tops);
- the Epilogue card (Year 143) and the lines of the 73 named people;
- the flow table (Open Reading raises Swift and Torrent frequency by 10 percent TG and lowers building loss; Crowned does the opposite).

### 7.2 Selvari's ending on top

After the Charter, SQ-08's four trust tiers (Wary, Friendly, Close, Trusted) play as written. The Charter changes where Selvari stands in the ending image: Open Reading puts her at the listening hall, Crowned at the Crown Stair, Long Stair at the bridge. 12 final images (3 Charters by 4 tiers) is too many for one build; ship the tier lines as text with three backdrops (S).

### 7.3 Long-term goals after the Great Reading

The game never ends. After M10 the main arc closes and the city goes on; the player keeps four kinds of goal:

1. **Build goals.** The Aqueduct (Ulf's teaser, layout page 06), the second mill, 1,000 population, Great Tower fully finished, the Roll of Machines complete.
2. **Faction goals.** Sworn with any one faction (the item unlocks a home sigil), Kin with three, Known with all eight.
3. **Archive goals.** Complete the omen set (all four flow steps).
4. **Seasons.** After the finale the faction chains turn into repeatable seasonal quests (one per season, pulled from unused hooks, flags reset). Each season's offer depends on the Charter.

## 8. Quest data and build order

### 8.1 Data schema for the quest system

`qst.js` has `QSTEPS` hard-coded for q01 to q12 and three concurrent quests (`QA.length>=3`). To hold this design the game thread needs, per quest: `id`, `act`, `faction`, `gate` (population, flags, clue count), `chain` (order), `choice` (labels, flag, candour, favour delta), `favour` (+1 or +3), `reward`, `completion`, `repeatable`. Journal text is already per step. Keep ids stable once wired (Writers' Style Guide).

### 8.2 Ranked build order

1. **Fix ids and the favour rule** (S). Rename the three sets (section 9, contradiction 1), apply +1 and +3 favour, and update the Currency page. Cheap and blocks everything else.
2. **Favour and Candour state** (S). Eight favour scores, the Seal, Candour, and the Selvari trust number; journal display.
3. **Main arc mq01 to mq05 and chain starts for Court, Seers, Masons, Fellowship** (M). These use mechanics that already exist (talk, act, inspect, deliver).
4. **Clue ledger and journal** (S).
5. **Building and Economy set (bq13 to bq26) and Divination set (qd13 to qd26)** wired with flags (M). Flags are cheap; the sim hooks (Steward bread priority, pay pace) are not, so wire flags first and effects later.
6. **Selvari SQ-01 to SQ-08** (M). Needs the staged tour first (HANDOFF item 2) and companion follow.
7. **Wardens, Archive, Deepwell, Brass Fish chains** (M). Lowhollow gating needs the cave map.
8. **mq06 to mq09 and the clue reveal** (M).
9. **Charters and the Great Reading** (L). Three Tower tops, flow table change, festival, epilogue.
10. **Seasons (repeat quests)** (M).

Total about two to three weeks of writing and one to two of game work, apart from Charter art.

### 8.3 What is new to write

About 24 new chain quests (`fq-`), ten chapter quests (`mq`), eight clue entries, three Charter endings, Epilogue card and seasonal text. A suggested split for the docs thread: chapter quests first (about 6,000 words), then chains by faction.

## 9. Consistency check against the Writers' Style Guide and the sources

I checked quest names, giver names, flows, currency, factions, the lore timeline and the shipped code. **Style Guide rules used:** use "the Pale Court" for the ruling house and "the Tower" for the seers' seat (never "the Council" for the Court); the four flows capitalised; wardens carry the comet-eye emblem, seers and scholars do not; no exclamation marks except the Torrent line; Ysmeine is never a child's name; brick 0.5 m by 0.25 m. The existing Style Guide Section 8 logs eight conflicts (omens per flow, comet-eye placement, "hundred thousand bricks", archive size, Caldris, missing name-bank entries, id prefixes, trigger formats); those are not repeated here except where they touch the quests.

**Status, 26 Nov 2026: fixed in the source pages** (Forest approved; ids renamed, favour and coin rules applied, lore and Selvari wording corrected). Items 15, 18 to 20, 22, 23 and 28 are design notes or deliberate and need no page edit. The table below keeps the original findings and the fix applied.

I found **28 contradictions**. Severity: **B** blocks wiring, **H** needs a decision before writing more, **L** polish.

| # | Sev | Problem | Where | Recommended fix |
| --- | --- | --- | --- | --- |
| 1 | B | Quest ids q13 to q26 are used twice (Building and Economy, and Divination), with different quests under the same id | Both quest pages | Rename: Building and Economy to bq13 to bq26, Divination to qd13 to qd26. Neither is wired yet, so no break. q01 to q12 stay. |
| 2 | B | Favour: Currency page says +3 per faction quest; the quest lists say "+1 standing" or "court favour" | Currency 5, all quest pages | Hooks +1, ★ chain quests +3 (section 4). Update the Currency wording. |
| 3 | B | Quest coin vs the Artificer rule "no quest gives coin beyond a few dr" and the porter wage of 8 dr: q01 to q26 reward 15 to 40 "divining coins". The shipped code pays 1 drip per "divining coin" | Quest pages, `qst.js`, Artificer 14 | Replace "divining coins" with drips everywhere. Cap coin at about 10 dr in Acts I and II (about one day of a porter's wage) and at tokens later. |
| 4 | B | "+1 standing with the Sawpit, Masons, Bakers, Builders, Porters" but the eight factions do not include Bakers, Builders, Porters or "the Sawpit" | q01, q05, bq14, bq16, bq21, bq24, bq26 | Map: Sawpit to Sawyers and Millers, Bakers to the Fellowship (Marta, Dunstan), Builders and Porters to the Masons for builders and to the Steward for porters. Or add them as sub-guilds. |
| 5 | H | Bell: q08 says the bell "has not rung since the last Torrent" and is "unlocked for later quests", but the Torrent Vigil custom rings the two-toned peal every Torrent day, and the Tower owns the bell | q08, Lore customs 7, Lore factions 2 | The town rings it; the player's `bell.ring` is the gate. Hob and Tamsin Reel need the seers' leave. Rewrite the pitch: "The bell cord frayed; no one dares touch it" |
| 6 | H | Gauge Pillar "rung for four hundred years" but it was set in Year 24 and it is Year 142 (118 years) | lore.05 | Change to "a hundred years and more" |
| 7 | H | Caldris: Caldris the Elder was the first High Seer (Year 83) and Seer Caldris is a loud, superstitious seer under Aurelith | Lore 31, seers.md, q07, qd14 | Name the Elder's line: "Caldris the Elder" and "Seer Caldris, great-granddaughter". Or rename the Elder (proposed). |
| 8 | H | Brass Fish: the sign and the silver fish nobody saw (Year 44, lore.09, q11) vs Haddo's story that Imra painted the fish she had caught in the Swift; Haddo is "keeper of the Brass Fish" but the Company is led by Fenwick Dye and Haddo is not in the Name Bank | Selvari Arc SQ-02, Lore 20 | Haddo keeps the tavern; Fenwick leads the Company. Imra repainted the sign, she did not make the story. Add Haddo to the Name Bank. |
| 9 | H | The Selvari Arc says Imra went down the Swift three winters ago; Lowhollow was closed in Year 136 (six years ago); which cave is the Swift passage? | SQ-04, Lore 38 | Imra went down in Year 139. The Swift passage is the Cave Mouth grate, separate from the Lowhollow. State it once in the lore. |
| 10 | H | q05 rewards "a trowel of good steel" in Act I, but Steel tier needs population 180 and the Blister Steel quest | q05, bq23, Blacksmith 1.6 | Change to "good iron" or gate behind Steel. |
| 11 | H | The Steward (Year 96) predates the Pale Court (Year 104), yet is treated as the Crown's officer; q12, bq17 and bq25 give partial "Steward's seal" with no faction | Lore 32, Lore factions | Treat the Steward as an independent civic office with his own track (section 5.3). |
| 12 | H | Marta: "Marta Millwheel" leads the Fellowship (miller), but q02 and bq21 call her baker at the Daily Loaf, and SQ-01 has Dunstan "bakes the first loaf" | Lore factions 5, q02, SQ-01 | Marta Millwheel runs the Daily Loaf; Dunstan Flour mills. Fix SQ-01 to say Marta bakes. Confirm Marta's surname with Forest. |
| 13 | H | The Tower: begun Year 68 and takes thirty years (done about Year 98), yet the Court is still raising it and the game has it as a building site; q14 asks for a third-floor beam, Q_ART_04 raises a Heron above 12 m | Lore 27, QX4, q14, Artificer 14 | The lower Tower (seers' chamber, crown room, bell) stands since about Year 98. The crown works above are the unfinished monument. |
| 14 | H | Timeline Year 130 to 139: readings stop and the Archive is sealed, yet lore.05 says "the last time the pillar was silent, nobody noticed for a week" | Lore 37, lore.05 | Change to "silent, and everyone noticed on the first morning" or cut. |
| 15 | H | Three Torrent rules conflict: q10 and q26 (Divination) assume the player can tell Torrent early, while only the Wardens predict it in qd15 | q10, qd15, qd26 | Document the forecast chain: Seers forecast, Wardens act, player carries. Pell's pitch already says nobody believes him. |
| 16 | H | Clarity gates (qd13 needs Clarity 2, qd15 Clarity 3, qd20 and qd26 Clarity 4) appear before the player has a way to raise Clarity | Divination | Gate those quests by Clarity ability, or by Act (III onward). |
| 17 | H | q12 "unlocks the next building tier" while bq17 and bq25 give "partial seals": nothing says how many parts are needed | q12, bq17, bq25 | Seal has three parts; the tier unlocks at part 1; parts 2 and 3 unlock the Steward's dawn view (section 5.3) |
| 18 | L | Three "thirds": third stair (q01), third lantern (q04 shipped), Third Stair with 31 lamps (SQ-03), third beam (SQ-02), third landing (Year 136) | Several | Make it deliberate (section 2). |
| 19 | L | SQ-01 has Selvari tell Dunstan the river was Still; the opening line OPEN-S5-02 sets the wet flour | SQ-01 | Check OPEN-S5-02 for matching wording |
| 20 | L | q05 "a hod from the yard", q18 "six hods", Artificer "a hod is 12 bricks everywhere" | q05, q18 | Add the 12-brick hod to the item text |
| 21 | L | q02 shipped giver is Dunstan Flour, but q02's pitch: "Take a sack to the Daily Loaf" and the shipped code's `QSTEPS` has "Deliver to Marta Millwheel" | qst.js | Match (fine); note that the player talks to Dunstan to start |
| 22 | L | Omens per flow step: lore says four; Archive goal (fq-arc-3) needs a count | Lore 14, Style Guide 8 | Pick 4 or 20 before the finale is written |
| 23 | L | "The Council" for the Court: the Council of Seers is correct in the lore (Year 58) but could be mistaken | Lore 24 | Use "Council of Seers" only for that body; check no quest text uses "Council" for the Court |
| 24 | L | Tamsin Reel (Gauge Keeper), Ostrin Vale, Maro Velk, Pim Hallow, Ada Brine, Ysel Cradle, Bram Quillwright, Edwin Parchment, Tam are named in quests but "new" ones need Name Bank entries; seers.md lists Ostrin? | Quest pages | Add entries before build; list the actual missing ones from the Name Bank |
| 25 | L | Selvari's "diviners' warden permission" (SQ-04) vs the caves are closed only when a warden blocks in uncalm flow (cave.blocked prompt) | SQ-04, prompts | Add a story reason (Imra's grate) or use the prompt's wording |
| 26 | L | Selvari is called a Drow guide (q24) and a diviner (SQ-04, SQ-06) | q24, Selvari Arc | Both: she is a Drow guide trained as a diviner by Imra |
| 27 | L | "Hob Quarryman" is a Masons' guild lead and is given q08 (the bell) and q13 (carts) — the bell belongs to the seers | q08, q13 | Move q08's giver to Tamsin Reel or keep Hob with Tamsin's blessing |
| 28 | L | Shipped code supports three concurrent quests; the design has more chains in parallel | qst.js | Raise to five once the chains are wired; journal shows by act |

## 10. Open questions for Forest

1. Confirm the central answer (section 2): the river slept because Oort stopped reading it honestly, and the Tower footing sits over the old channel. This is the one thing the whole arc hangs on.
2. Confirm the three Charters and their names, or ask for two.
3. Confirm Candour as a hidden score, shown only as a journal line.
4. Which guild owns Nasir's favour (Brass Fish or Masons)? I recommend the Brass Fish.
5. Should Imra's bell be the Wrong Bell of Year 139? It makes the Selvari arc part of the main story.
6. Rename the Divination and Building and Economy quest ids (bq and qd)? They are not wired.
7. Cap quest coin at about 10 dr early (contradiction 3)?
8. Should the Steward be independent of the Court (section 5.3)?
9. Keep the repeatable Seasons after the finale, or end quests at the Great Reading?

## 11. Change log

- 28 Dec 2026 (Forest): players walk down to the Deep Roar by a stair of their own, three flights behind the rope at the third landing. The Long Stair ending has a price: three days of the town's wages, said before the choice, and paid off each dawn out of what the Tower Fund and the Crown Chest hold idle. The other two endings cost nothing.
- 28 Dec 2026 (Forest): the Queen's reading takes place in the crown room, and the crown room is on the ground floor of the Tower. Chapter 2 waits until that storey is walled, 12 to 33 days after the Queen arrives in two test towns. The first Tower stays fallen.
- 27 Dec 2026: all ten chapters are in the game, with the six clue stories and SQ-04, 06, 07 and 08. What differs from this page: the Queen receives the player where she stands (the crown room is not built yet when she arrives); the first Tower came down to its footing in the silent years and is raised again on the old stones; the third landing is reached from the west end of the Murmur; the finale opens on the Tower at 80 percent, since a town holds at most 450. The house chains, SQ-01, 02, 03 and 05 and the repeatable Seasons are not built.
- 26 Nov 2026: central lore accepted as canon. Full repeatable Seasons approved. Contradiction fixes applied to the source pages (see report).
- 26 Nov 2026: v1.0 drafted. Main arc, five acts, ten chapter quests, 24 new chain quests, three Charters, favour and Candour rules, and 28 contradictions.
