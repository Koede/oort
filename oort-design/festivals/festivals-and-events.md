> Design v1.0, 26 Nov 2026. Specialist spec for the festivals and town events thread. Design only: nothing here edits the live game. Every number is a tuning guess (TG) unless it cites the Simulation Core Spec v1.2 (section 10A money economy). Built on Content: Calendar and Festivals (F01 to F16, D01 to D03, W01 to W02), Content: Town Events (TE001 to TE055), Design: Buildings and the Great Bazaar (section 3), and the Writers' Style Guide. Data files: festivals.json and events-staging.json in the project folder oort-design/festivals/.

## 0. Summary

- **One runner, two kinds of script.** A festival is a timed script of ops (plaza mode, decorations, NPC tasks, market and shop effects, music, a player choice, a payday). A town event is a short four-beat script (announce, stage, card, resolve) using the same ops. Both read the same state names the Town Events page already uses.
- **Festivals take over the plaza in one of four modes** (fair, gathering, quiet, elsewhere) taken straight from the Great Bazaar page, section 3.10. Only Still and Torrent days change a festival, as the Calendar says.
- **Money stays inside the 10A economy.** The festival day's extra wage is a Crown Chest transfer (10A.10). Player rewards are small gifts and prizes paid from a Festival Purse inside that same transfer, plus existing valves (pilgrims, stall tithe, the 25 dr Vivid reading). Nothing is minted. A new cap keeps the Chest safe (section 5).
- **Every festival offers a 3-option choice, one keepsake, and a ribbon.** Keepsakes are home re-skins only, which respects the Home Customization decision. Ribbons give a gentle yearly goal.
- **Seven conflicts found** (section 9), including TE040 and TE016 echoing F09 and F03, auction days colliding with F10 and F16, and the extra wage possibly draining the Chest. Each has a recommended fix.

## 1. How a festival day runs

1. **Dawn (D01).** The Gauge sets the flow reading. The scheduler then checks the date against the 18 festivals. If it matches, it loads the festival and applies the Still or Torrent variant. Steady and Swift use the default script.
2. **Eve prep (17:00 the day before).** Decorations go up, lamp oil is ordered, and the Steward's dusk feed announces tomorrow's festival. Decorations use the existing instanced banner and light pools, so festivals add no new draw calls.
3. **The day.** The script runs in game time. Each step is idempotent, so a save mid-festival resumes cleanly.
4. **Payday (17:00 or the script's time).** Everyone paid gets the extra day's wage (10A.10), scaled by Chest cover (section 5). The player gets a small gift.
5. **Teardown (next dawn).** Decor off, stalls re-sited, flags cleared, rumours seeded.

**Random events on festival days.** The dawn draw skips festival days, except events marked `fires_on_festival_day` in the data (weather, comic, omen, social, neighbourly, milestone, festival, trade). Economy events TE051 to TE055 always fire by rule.

**Weekday collisions.** The festival always wins. Stalls follow the festival's mode, not the weekday's market. A Wheelday caravan still arrives unless the day is Torrent. A Restday festival keeps its stalls shut and its tavern open (W02 still applies).

## 2. Plaza use in the Great Bazaar

The plaza has four rings: core (0 to 9 m), festival floor (9 to 18 m), stall ring (18 to 30 m), hall ring (30 to 40 m). Each festival uses them in one fixed way.

| Mode | Festivals | Floor | Stall ring | Hall ring | Crowd cap (TG) |
| --- | --- | --- | --- | --- | --- |
| Fair | F04, F10, F11 | Temporary stalls allowed, stall cap x2 | Open, canopy in festival colours | Open, extra seating | 600 |
| Gathering | F01, F05, F07, F13, F16 | Cleared for the crowd. The Festival Stage (PZ03) is in use | Food only, on the ring edge. Temporary stalls fold by noon | Open | 600 |
| Quiet | F02, F03, F14 | Cleared. Candles, lamps or torches | Closed or half open | Taverns open | 250 |
| Elsewhere | F06, F08, F09, F12, F15, F17, F18 | Normal market | Normal market plus one themed stall | Normal | 400 |

**Fixtures used.** Fountain of the Four Flows (PZ01) shows the day's flow colour; Canopy (PZ02) takes Dye Day colours; Festival Stage (PZ03) is the Queen's platform on Torrent F05; Lantern Masts (PZ04) light the Night Market and F11; Market Bell (PZ06) opens and closes hours.

**Stage fallbacks.** At Stage 1 (under 150 people) there is no Stage, canopy or masts. Gathering festivals use the flagstone floor with a plain wooden dais built by hodmen the evening before (60 dr of wages, no new building). Fair festivals use rope and cloth between posts.

**Mouths stay clear.** No temporary stall or prop may sit on a path mouth. Festival crowds use the same mouths, so the payday surge rule (stagger crews in 5 to 10 minute offsets) also applies at festival end. Crowd steering uses the existing 8 m grid.

**Festival footpaths.** Festival crowds seed footsteps like any trip. To stop one big day from paving a new path, tread added by festival crowds counts at half weight (TG).

## 3. What townsfolk do

Every festival script assigns NPCs by role. Four default behaviours apply to everyone not named.

| Group | Default on a festival day |
| --- | --- |
| Stations 1 and 2 (hands, trades) | Work at the festival's site work rate (0 to 0.9), then attend. They go to the plaza at the script's gathering time and eat festival food |
| Wardens | Keep patrol, then take the festival's warden task (lead procession, hold rail, oath) |
| Scholars and seers | Attend their festival (F07, F15, F02) or sit at the Archive and pool |
| Court and Station 5 | Attend F05 and F16; elsewhere they watch from the Tower terrace |
| Visitors and pilgrims | Spawn at the Cliff Gate at the festival's visitor multiplier, spend about 15 dr each, and leave at dusk |

Real townsfolk only, as Forest decided: no look-only extras. If a fair needs to feel fuller, raise the walker cap inside the performance budget instead.

**Hunger and bread.** Festival food comes from existing chains (Daily Loaf, cookshops, stalls). Each festival adds a bread demand of +10 percent per 100 attendees (TG), met by the Bakery's extra batch, so festivals pull on the same food economy rather than conjuring meals.

## 4. Shop restock and visitor effects

| Effect | Rule (TG) |
| --- | --- |
| Restock | Shops named in a script (lamp oil on F03, dye on F10, candles on F15) restock at 06:00 from the Crown's works materials or imports. A shortfall hits imports (valve 3), not a free fill |
| Prices | Script-set price multipliers apply for the festival day only. Honest shops follow the price; greedy shops keep +15 percent |
| Pilgrims | Visitor multiplier per festival (see the table in section 6). Each pilgrim spends about 15 dr and pays 2 dr gate toll (10A.7 valve 2). F11 and F05 bring the most |
| Stall cap | Fair festivals double the temporary stall cap for the day. Tithe is unchanged |
| Closed shops | F02 closes all shops except taverns; F03 and F14 close shops at 17:00 |
| Flow | Torrent days halve visitors and move F11 to the Tower steps. Stall prices double only for F11 on Torrent, as the Calendar says |

## 5. Rewards and the festival economy

**Where the money comes from.** All festival money is the Crown Chest's festival transfer plus existing valves. Nothing new is minted.

| Item | Amount (TG) | Source |
| --- | --- | --- |
| Extra day's wage for every worker | 1 day of wages, about 7 to 9 dr a head | Crown Chest (10A.10). **Scaled by Chest cover** (below) |
| Player festival gift | 8 dr on every festival | Same Festival Purse |
| Contest prizes | 10 to 30 dr, one prize a festival, capped at 45 dr in total with the gift | Festival Purse. Bet pools are closed: stakes go in, winnings come out, remainder to the Hearth Fund |
| Vivid reading told at F07 or F16 | 25 dr | Existing TE054 rule, once a day. No new coin |
| Pilgrim spend | about 15 dr each | Valve 2, adds coin to shops and tithe |
| Keepsake | One cosmetic item per festival | Home re-skin only |

At 300 people the extra wage costs about 2,400 dr a day (TG). Over a year of 18 festivals that is about 43,000 dr, against fee income near 324,000 dr (FEE_BASE 900 dr a day times 360). So festivals cost about 13 percent of fee income, which is high but affordable. Pilgrim spend on fair days repays part of it.

**Chest safety valve (new).** The extra wage is scaled by `min(1, chest_days / 6)`, where `chest_days` is the Chest's cover in days of payroll. Below 3 days (the floor), the Steward announces a Lean Festival: no extra wage, only bread and lamps, and the player gift drops to 4 dr. This keeps festivals from pulling the Chest below the point where the relief mint triggers. The sim thread should test it against S-tests and the worked budget in 10A.14.

**Ribbons and the yearly goal.** Attending a festival (within 60 m of its anchor for at least one game hour inside its window) gives one ribbon. Eight ribbons by Last Bell unlock a "Faithful Year" keepsake at F16, a ribbon-edged lantern. There is no penalty for missing festivals.

**Keepsakes.** One cosmetic per festival, 18 in all, listed in each festival section. They are home re-skins or outfit slots only, in line with the home customization decision (re-skin only, no furniture crafting yet).

## 6. Festival index

| ID | Festival | Date | Mode | Hours | Visitors | Site work rate | Player prize or game |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F01 | New Reading | Stillwane 1 | Gathering | 04:30 to 22:00 | x1.2 | 0.5 | Omen draw |
| F02 | Held Breath Vigil | Stillwane 15 | Quiet | 05:00 to 20:00 | x0.5 | 0 | Sit by the water |
| F03 | Night of Lamps | Rimefall 7 | Quiet | 15:00 to 23:00 | x0.6 | 0.3 | Place lamps |
| F04 | Bread Blessing | Rimefall 28 | Fair | 05:00 to 21:00 | x1.3 | 0.5 | Round dance |
| F05 | Ice Queen's Court | Thawmere 9 | Gathering | 07:00 to 18:00 | x1.4 | 0.7 | Petition (queued boon) |
| F06 | First Cut | Thawmere 21 | Elsewhere | 07:00 to 20:00 | x1.0 | 0.6 | Two-man saw, up to 15 dr |
| F07 | Mirror Pool Day | Brightwater 5 | Gathering | 08:00 to 19:00 | x1.2 | 0.7 | Tell your reading, 25 dr |
| F08 | Topping Out | Brightwater 18 | Elsewhere | 06:00 to 22:00 | x1.0 | 0.9 | Hod race, 20 dr |
| F09 | Silver Fish Run | Greenledge 12 | Elsewhere | 07:00 to 20:00 | x1.1 | 0.6 | Stair race, 25 dr |
| F10 | Dye Day | Greenledge 30 | Fair | 06:00 to 22:00 | x1.3 | 0.4 | Season tint |
| F11 | Rope-and-Lantern Fair | Sunspill 14 | Fair | 07:00 to 23:00 | x1.5 | 0.4 | Rent a pitch |
| F12 | Wardens' Oath | Sunspill 25 | Elsewhere | 16:00 to 21:00 | x1.0 | 0.9 | Oath vigil |
| F17 | Blessing of the Boats | Thawmere 15 | Elsewhere | 06:00 to 20:00 | x1.1 | 0.5 | Fisher's token, 3 dr fish |
| F18 | Herring Supper | Cragharvest 12 | Elsewhere | 06:00 to 23:00 | x1.2 | 0.6 | Long table, herring jar |
| F13 | Gauge Tolling | Highsun 3 | Gathering | 09:00 to 20:00 | x1.2 | 0.6 | Bell-rope timing, 10 dr |
| F14 | Gorge Watch | Highsun 22 | Quiet | 17:00 to 24:00 | x0.5 | 0.3 | Rail post |
| F15 | Candle and Ink | Lanternhaze 9 | Elsewhere | 08:00 to 22:00 | x1.0 | 0.6 | Copy a reading |
| F16 | Last Bell | Ashtide 30 | Gathering | 17:00 to 24:00 | x1.0 | 0.2 | Seal a reading |

**Mini-games** (all optional, none gates a reward the player cannot earn another way): `two_man_saw`, `hod_race`, `gorge_stair_race`, `bell_rope_timing`, `round_dance`. Each is a 20 to 40 second timing or run task using existing movement, no new systems beyond a start line and a timer. Effort S each.

## 7. The 18 festival scripts

Time is 24-hour game time. Every script also carries the Still and Torrent variants from the Calendar. Choice effects use the Town Events state names: `mood`, `hunger`, `bread_stock`, `stone_stock`, `rep_wardens`, `rep_scholars`, `rep_court`. A ribbon is the attendance mark.

### F01 New Reading (Stillwane 1, gathering mode)

Cast: Steward Halvard Oake, Seer Caldris, Jory Cartwheel (bell rigger), every household. Open 04:30 to 22:00. Visitors x1.2, site work rate 0.5. Keepsake: Blue rail cloth (home trim).

| Time | What happens |
| --- | --- |
| 04:30 | Decor on: blue_rail_cloth; Light: burn_past_sunrise at plaza.rail; crowd: gather at plaza.floor; Music: silence_held |
| 05:00 | Jory Cartwheel: ring_bell at gaugePillar; Sound: bell_toll_x2; Music: bell_then_held_silence |
| 05:20 | Steward Halvard Oake: speak at plaza.stage; Flag: omen_draw_open |
| 06:00 | Choice card (below) |
| 08:00 | Market: tempStalls fold_by_noon, hours [8, 20], stallCapMult +1; Food: honey-oat bread, warm cider |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: Your house draws its omen from the pool.**
- **A. Read it aloud at the rail** — omen drawn, rep_scholars +1, mood +2
- **B. Keep it in your own house log** — omen drawn, private
- **C. Let the Steward read it for you** — omen drawn, rep_court +1

- **Still:** Bell rings softer, omens read in whispers (music: bell_soft + held_silence_long), day runs to 22:00.
- **Torrent:** Bell cracks its note (sfx bell_crack). Steward reads from the Tower crown, crowd gathers at 04:00. Choice C only.
- **Design note:** Omens drawn here feed the Omen Library draw; the drawn omen id is stored on the house for F16 comparison.

### F02 Held Breath Vigil (Stillwane 15, quiet mode)

Cast: Seers, scholars, anyone at the water, Seer Ysolt the Veiled. Open 05:00 to 20:00. Visitors x0.5, site work rate 0.0. Keepsake: Plain wool shawl (cosmetic outfit slot).

| Time | What happens |
| --- | --- |
| 05:00 | Decor on: muffled_bell; Decor on: gauge_cloth; Market: closed, tavernOpen; Site work rate 0.0; Music: wet_cloth_on_stone |
| 06:00 | Seer Ysolt the Veiled/scholars: sit_by_water at stillPool; crowd: quiet_walk at stillPool |
| 10:00 | Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Music: one_reed_pipe; Player gift 8 dr |

**Choice: The pool is sat beside, not read.**
- **A. Sit by the water for an hour** — mood +3, ribbon, sound reed_pipe
- **B. Carry porridge to the sitters** — bread_stock -5, rep_scholars +1, mood +2
- **C. Keep the stairs quiet for the wardens** — rep_wardens +1

- **Still:** Vigil runs as written.
- **Torrent:** Vigil cut short at the first rail alarm. Town goes to the rail (npc.gather cliffRail). Choice A unavailable.
- **Design note:** Only festival with zero work and zero trade. Wardens still patrol. Hunger still ticks, so cooks work.

### F03 Night of Lamps (Rimefall 7, quiet mode)

Cast: Wardens (lead), families, Warden Taver Coldwater, Moira Candlewick (oil at cost). Open 15:00 to 23:00. Visitors x0.6, site work rate 0.3. Keepsake: Step lamp (placeable at home entrance).

| Time | What happens |
| --- | --- |
| 15:00 | Shops: lamp_oil_price +0.6, note at cost; families: collect_lamps at chandler |
| 17:30 | Wardens: lead_procession at cliffRail; families: place_lamp at cliffRail.step |
| 18:30 | Light: lamps_each_step at cliffRail; Music: low_drum_per_step; Sound: drum_beat |
| 19:00 | Choice card (below) |
| 22:00 | Light: burn_low at cliffRail; Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: A lamp for those who did not come back up.**
- **A. Place a lamp on a step** — lamp_oil -1, mood +3, ribbon
- **B. Light a lamp at the Still Pool** — lamp_oil -1, rep_scholars +1
- **C. Carry lamp oil to the lower stairs** — lamp_oil -3, rep_wardens +1, mood +2

- **Still:** Lamps burn low and steady, one extra lamp at the Still Pool.
- **Torrent:** Lamps put out against spray; lower stairs lit by torch (decor torch_rail).

### F04 Bread Blessing (Rimefall 28, fair mode)

Cast: Dunstan Flour, Marta Millwheel, bakers, millers, porters. Open 05:00 to 21:00. Visitors x1.3, site work rate 0.5. Keepsake: Rope-dressed windmill sail (miniature).

| Time | What happens |
| --- | --- |
| 05:00 | Decor on: windmill_rope_dress; Decor on: ledge_tables; bakers: bake_batch at bakery |
| 09:00 | Marta Millwheel: bless_loaf at fourthLedge; Music: flutes_slow_round |
| 10:00 | Market: stallCapMult +2, overflowTo fourthLedge; Food: fresh loaves, butter, goat cheese |
| 11:00 | Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: First loaves are shared on the Fourth Ledge.**
- **A. Carry loaves to the ledge tables** — bread_stock -10, mood +5, ribbon
- **B. Join the slow round dance** — mood +6, game round_dance
- **C. Buy a blessed loaf for the house** — dr -1, item blessed_loaf, home_buff bread_keeps_5_days

- **Still:** Loaves rise slowly, one batch short (bread_stock -10 at start).
- **Torrent:** Windmill shut. Bread comes from Daily Loaf stores. Blessing moves indoors to the bakery yard.
- **Design note:** Winter wheat first loaves: the Bread Blessing day is a harvest-chain milestone for farmers (add a harvest_bonus +10% bread for 3 days).

### F05 Ice Queen's Court (Thawmere 9, gathering mode)

Cast: Queen Ysmeine, Chancellor Ondrel Hask, Herald Tovrin Ells, Steward Halvard Oake, petitioners. Open 07:00 to 18:00. Visitors x1.4, site work rate 0.7. Keepsake: Pale silk ribbon (outfit slot).

| Time | What happens |
| --- | --- |
| 07:00 | Decor on: tower_banners; Decor on: pale_silk_crown; petitioners: queue at tower.stair |
| 10:00 | Queen Ysmeine: hold_audience at tower.crown; Herald Tovrin Ells: read_petitions at tower.crown; Music: harp_and_high_bell |
| 11:00 | Choice card (below) |
| 14:00 | Queen Ysmeine: depart at tower.crown; Sound: high_bell |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: The Queen hears every petition. Read yours aloud?**
- **A. Petition for the wardens (rails and stairs)** — rep_wardens +1, rep_court +1, queued works_priority:stairs
- **B. Petition for the Archive (paper and candles)** — rep_scholars +1, rep_court +1, queued goods:paper
- **C. Petition for the market (Torrent levy relief)** — rep_court +1, queued levy_cut_next_torrent:5pt->3pt

- **Still:** Petitions go to the crown more slowly; Court waits (audience runs to 16:00).
- **Torrent:** Audience moves to the Festival Stage in the plaza. Queen speaks in the spray. Mode becomes gathering with stage in use.
- **Design note:** Choice results are queued boons, one per year. The queued item gets resolved by the Steward's next Review (10A.10). Pale Court visitors ×2 (F05 is the Pale Court's friend day).

### F06 First Cut (Thawmere 21, elsewhere mode)

Cast: Tilda Sawpit, Gerrit Lowbrick, sawyers, carpenters, children. Open 07:00 to 20:00. Visitors x1.0, site work rate 0.6. Keepsake: Saw-cut toy cypress (home shelf).

| Time | What happens |
| --- | --- |
| 07:00 | Decor on: sawdust_stair; Decor on: rope_over_pit; Market: themedStall saw_cut_toys |
| 10:00 | Tilda Sawpit: first_cut at sawpit; Music: saw_rhythm_drum |
| 10:30 | Mini-game: two_man_saw; Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Player gift 10 dr (prize cap 15 dr) |

**Choice: One up, one down.**
- **A. Take the top handle** — timber +3 planks, mood +3
- **B. Take the pit handle** — timber +3 planks, mood +3, ribbon
- **C. Judge the pairs** — rep_wardens +1, mood +2

- **Still:** Clean, slow cuts. Extra planks for the scaffold (+6 planks).
- **Torrent:** Sawpit floods. No cutting. First cut made on the next Still day (carry flag first_cut_pending).
- **Design note:** Timber stock is raised by 6 planks (= ~24 dr base) from Crown works budget goods, not minted.

### F07 Mirror Pool Day (Brightwater 5, gathering mode)

Cast: Seer Ysolt the Veiled, Seer Caldris, Maelis Inkwater, Thessaly Quill, crowd. Open 08:00 to 19:00. Visitors x1.2, site work rate 0.7. Keepsake: Candle in a basin dish (house decor).

| Time | What happens |
| --- | --- |
| 08:00 | Decor on: pool_hall_candles; Decor on: basin_benches; Market: foldTemp noon |
| 10:00 | Seer Ysolt the Veiled/Seer Caldris: read_pool_public at stillPoolHall; Music: lute_chant_quiet |
| 12:00 | scholars/seers: argue_results at stillPoolHall |
| 13:00 | Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: The pool is read in the open hall.**
- **A. Argue for the seer's reading** — mood +3, result seer_view
- **B. Argue for the scholar's reading** — rep_scholars +1, result scholar_view
- **C. Tell your own Vivid reading** — reading_to_court, dr +25, limit once_a_day

- **Still:** Pool reads clear. Two extra omens drawn free (omen:draw x2).
- **Torrent:** Pool churns. Readings cancelled. Crowd sent to the Tower steps.
- **Design note:** Choice C reuses TE054 (Reading windfall): 25 dr, once a day. No new coin.

### F08 Topping Out (Brightwater 18, elsewhere mode)

Cast: Brannoc Stonehand, Hob Quarryman, Orrin Bricklode, masons, hodmen. Open 06:00 to 22:00. Visitors x1.0, site work rate 0.9. Keepsake: Garland flag (home roof trim).

| Time | What happens |
| --- | --- |
| 06:00 | Decor on: scaffold_garland; Decor on: flag_on_cap; Market: themedStall hard_cheese_ale; masons: finish_wall at largest_wall.site |
| 14:00 | hodmen: race_up_scaffold at largest_wall.site; Music: hammer_rhythm_cheer |
| 14:30 | Mini-game: hod_race; Choice card (below) |
| 17:30 | masons: cap_wall at largest_wall.site; Flag: wall_topped_out; Sound: cheer_big |
| 18:00 | Payday: extra day's wage for all workers; Player gift 10 dr (prize cap 20 dr) |

**Choice: The loser carries the last stone.**
- **A. Run the hod race** — game hod_race, win_dr +20, lose carry last stone (3 min walk, mood +2)
- **B. Bet a loaf on a hodman** — bread_stock -1, win_bread +3
- **C. Carry the garland up** — mood +5, ribbon

- **Still:** Masons finish early. Wall tops out at dusk (extra 200 bricks laid).
- **Torrent:** Scaffolds struck, stone moved to high ground. Topping postponed to next Steady day.
- **Design note:** Only festival where work continues at 0.9. The topping-out makes the wall count as finished for planner purposes and adds a 'Topped' plaque to the building.

### F09 Silver Fish Run (Greenledge 12, elsewhere mode)

Cast: Warden Taver Coldwater, Warden Illian Seth, young workers, Sefa Deepwell. Open 07:00 to 20:00. Visitors x1.1, site work rate 0.6. Keepsake: Silver thread bracelet (outfit slot).

| Time | What happens |
| --- | --- |
| 07:00 | Decor on: silver_thread_stairs; Decor on: cave_mouth_wreath; Market: themedStall silver_thread |
| 10:00 | young workers/wardens: line_up at caveMouth; Music: fast_drum_horns |
| 10:30 | Mini-game: gorge_stair_race; Choice card (below) |
| 14:00 | Sound: fish_release; Flag: fish_found |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: The silver fish is loose at the cave mouth.**
- **A. Race the gorge stairs** — game gorge_stair_race, win_dr +25, win_item silver_fish_charm
- **B. Wait at the finish with water** — rep_wardens +1, mood +3
- **C. Bet a shell on a runner** — dr -10, win_dr +30, odds 3:1

- **Still:** Calm water, fish catch doubled (fish stock +10).
- **Torrent:** Race stops at the first bend. Silver fish released early at 09:00.
- **Design note:** Bet C is a closed pool: stakes go to the Hearth Fund, winnings come from the pool, never minted. TE040 duplicates this name (see section 8).

### F10 Dye Day (Greenledge 30, fair mode)

Cast: Fenwick Dye, Sabela Quickthread, dyers, merchants. Open 06:00 to 22:00. Visitors x1.3, site work rate 0.4. Keepsake: Dye-day banner (home banner, three colours).

| Time | What happens |
| --- | --- |
| 06:00 | Decor on: blue_red_saffron_banners; Decor on: canopy_dye_sails; dyers: hang_cloth at every_rail |
| 10:00 | Market: stallCapMult +2, tempStalls on; Shops: dye_price_mult +0.9 |
| 12:00 | Food: saffron rice, berries; Music: pipes_tambourine |
| 13:00 | Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr; Flag: season_tint_applied |

**Choice: The town takes new colours for the season.**
- **A. Choose blue (Still)** — season_tint blue, mood +3
- **B. Choose red (Torrent)** — season_tint red, mood +2, rep_wardens +1
- **C. Choose saffron (hope)** — season_tint saffron, mood +4

- **Still:** Dye sets slowly, colours bold (banner sat 0.2 higher).
- **Torrent:** Dye runs into the river. Cloth hung inside the Still Pool hall. Fair mode closes at 15:00.
- **Design note:** Choice sets the season's rail colour tint for all hung cloth until the next Dye Day; purely cosmetic, stored as one enum.

### F11 Rope-and-Lantern Fair (Sunspill 14, fair mode)

Cast: Odalys Spice-and-Salt, Bess Plankwalk, pedlars, Sabela Quickthread. Open 07:00 to 23:00. Visitors x1.5, site work rate 0.4. Keepsake: Lantern on a rope (home string lamp).

| Time | What happens |
| --- | --- |
| 07:00 | Decor on: lantern_ropes_overhead; Market: stallCapMult +2, tempStalls on; pedlars: pitch at festivalFloor.edge |
| 09:00 | Music: street_fiddle_pedlar_songs; Food: pies, spiced cider, glass sweets |
| 12:00 | Visitors x1.5; crowd: browse at stallRing |
| 17:00 | Market: nightMarket, lanternMasts lit; Payday: extra day's wage for all workers; Player gift 8 dr |
| 17:30 | Choice card (below) |

**Choice: Stalls on every step. A pitch of your own?**
- **A. Rent a pitch for the day (5 dr)** — dr -5, pitch player_pitch_ST18, sales_mult +1.2
- **B. Buy a fair token bundle (10 dr) for sweets** — dr -10, item fair_tokens_x6, mood +4
- **C. Walk the fair and haggle** — haggle_discount +0.1, mood +2

- **Still:** Quiet fair, prices fall by a tenth.
- **Torrent:** Fair moves to the Tower steps. Stall prices double. Plaza mostly empty save the fountain crowd.
- **Design note:** Pilgrim inflow x1.5 (10A.7 valve 2). Each visitor spends ~15 dr, a real inflow of about +1,000 dr over the day at 300 people (TG), which repays most of the wage bonus.

### F12 Wardens' Oath (Sunspill 25, elsewhere mode)

Cast: Warden Taver Coldwater, Warden Pell Greywater, Captain Rhosyn Ironstep, new wardens, families. Open 16:00 to 21:00. Visitors x1.0, site work rate 0.9. Keepsake: Blue lamp (placeable).

| Time | What happens |
| --- | --- |
| 16:00 | Decor on: cave_mouth_bare; new wardens: line_up at caveMouth; families: gather at caveMouth |
| 18:00 | Captain Rhosyn Ironstep: lead_oath at caveMouth; Music: one_drum_chant |
| 18:30 | Warden Pell Greywater: light_blue_lamp at wardensPost; Light: blue_row at caveMouth |
| 19:00 | Choice card (below) |
| 20:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: The new wardens swear to keep the paths, the people and the blue lamp.**
- **A. Stand with the families** — rep_wardens +1, mood +3
- **B. Offer lamp oil to the Post** — lamp_oil -2, rep_wardens +2
- **C. Ask for a warden escort home** — safe_walk_night

- **Still:** Oath read in full, slow and plain (adds 10 minutes).
- **Torrent:** Oath shortened. Wardens swear on the rail. Blue lamp lit from the rail post.
- **Design note:** Warden headcount event: +2 wardens appear on dusk-lamp rota the next day (cosmetic roster change, no payroll change).

### F13 Gauge Tolling (Highsun 3, gathering mode)

Cast: Jory Cartwheel, Steward Halvard Oake, bell crew, everyone. Open 09:00 to 20:00. Visitors x1.2, site work rate 0.6. Keepsake: Bell-rope fob (outfit slot).

| Time | What happens |
| --- | --- |
| 09:00 | Decor on: pillar_bunting; Market: foldTemp noon; crowd: gather at gaugePillar |
| 11:00 | bell crew/crowd: rope_turns at gaugePillar |
| 12:00 | Mini-game: bell_rope_timing; Music: full_peal |
| 12:10 | Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr; Flag: bell_age_reset_partial |

**Choice: The whole town takes a turn on the rope.**
- **A. Take a turn on the rope** — game bell_rope_timing, win_dr +10, mood +5, ribbon
- **B. Stand with the Steward** — rep_court +1, mood +2
- **C. Keep the rope clear for the wardens** — rep_wardens +1, safe_crowd

- **Still:** Peal soft and short.
- **Torrent:** Peal full and loud. Every bell on the cliff joins in (sfx all_bells).
- **Design note:** Ringing counts toward bell_age (TE020 trigger). Peal adds 20 to rung count.

### F14 Gorge Watch (Highsun 22, quiet mode)

Cast: Warden Illian Seth, Captain Rhosyn Ironstep, workers on the rails, wardens. Open 17:00 to 24:00. Visitors x0.5, site work rate 0.3. Keepsake: Sandbag stool (home seat).

| Time | What happens |
| --- | --- |
| 17:00 | Decor on: torches_on_rail; Decor on: sandbags_on_banks; Market: hours [7, 16]; Food: dry biscuit, water |
| 19:00 | wardens/workers: watch_rail at cliffRail; Music: low_drum_rail_bells |
| 21:00 | Choice card (below) |
| 23:30 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: Eight rail posts, two sandbag lines.**
- **A. Take a rail post for two hours** — rep_wardens +1, mood +2, ribbon
- **B. Carry sandbags to the banks** — rep_wardens +1
- **C. Bring broth and biscuit to the posts** — bread_stock -8, mood +4, rep_wardens +1

- **Still:** Calm watch. Wardens rest in turn (no event).
- **Torrent:** Real defence. Extra guard, rails lit, banks sandbagged. Counts as TE046-style foam risk: lower ledge planks may be swept.
- **Design note:** On Torrent the watch becomes a real hazard window: fire TE046 Foam crown with 100% chance the next dawn if not already drawn.

### F15 Candle and Ink (Lanternhaze 9, elsewhere mode)

Cast: Maelis Inkwater, Thessaly Quill, Ilvene Marrowmere, Cassim Veyl, children. Open 08:00 to 22:00. Visitors x1.0, site work rate 0.6. Keepsake: Archive candle (house candle).

| Time | What happens |
| --- | --- |
| 08:00 | Decor on: archive_doors_open; Market: themedStall candles |
| 10:00 | scholars/copyists: copy_readings at archive; Music: quiet_reading_aloud |
| 12:00 | Shops: candle_wick_price +0.5; Archive staff: hand_out_candles at every_house |
| 14:00 | Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr; Flag: candles_in_windows_tonight |

**Choice: The Archive takes copies of the year's readings.**
- **A. Copy a reading for the Archive** — rep_scholars +1, ribbon, copy reading
- **B. Carry candles to the far houses** — mood +3, houses_lit
- **C. Read a copied page aloud to the children** — mood +4, rep_scholars +1

- **Still:** Copying goes fast. More readings archived (+3 archive entries).
- **Torrent:** Archive shuttered. Copies made by candle at the Still Pool.
- **Design note:** Windows glow candle-gold at dusk for all houses (uses the existing window lights, no new draw calls).

### F16 Last Bell (Ashtide 30, gathering mode)

Cast: Steward Halvard Oake, Jory Cartwheel, every household, Seer Caldris. Open 17:00 to 24:00. Visitors x1.0, site work rate 0.2. Keepsake: Sealed reading wax (journal keepsake).

| Time | What happens |
| --- | --- |
| 17:00 | Decor on: plaza_dark_bell_lanterns; Decor on: stairs_lit; Market: foldTemp now; crowd: gather at plaza.floor |
| 19:00 | Food: bread and salt, broth; Music: long_toll_then_silence |
| 21:00 | Choice card (below) |
| 24:00 | Sound: bell_midnight; Music: one_more_toll |
| 24:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: Each house seals one reading, to open at the new year.**
- **A. Seal the reading of your best day** — sealed best_day, opens F01
- **B. Seal your own Vivid reading** — sealed player_vivid, opens F01, dr_on_open +25
- **C. Seal nothing and rest** — mood +2

- **Still:** Bell rings soft; readings kept quiet.
- **Torrent:** Bell rings twice. The Torrent is the last reading of the year (flag year_closed_torrent).
- **Design note:** Sealed reading is saved on the house and opens at F01. Option B pays 25 dr via the TE054 once-a-day rule, no new coin. Auction day (30th) is moved to the 1st.

### F17 Blessing of the Boats (Thawmere 15, elsewhere mode)

Cast: Boatwright, Quay clerk, fishers, boatmen, Warden Mirren Lowhollow (safety). Open 06:00 to 20:00. Visitors x1.1, site work rate 0.5. Keepsake: Boat token (small carved hull, home shelf).

| Time | What happens |
| --- | --- |
| 06:00 | Decor on: boat_sails; Decor on: quay_bunting; boatmen: dress_boats at fishersQuay |
| 07:00 | Boatwright: bless_first_boat at fishersQuay; Music: fiddle_and_bell |
| 08:00 | fishers/boatmen: launch at fishersQuay; Sound: boat_bell |
| 10:00 | Choice card (below) |
| 17:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: A fisher's token is on offer at the Quay.**
- **A. Ride out in the skiff with the crew** — game none, mood +4, item fisher_token, ribbon
- **B. Buy festival fish at the themed pitch** — dr -3, item festival_fish, mood +2
- **C. Give your token to the Hearth Fund** — hearth_fund +5, rep_court +1

- **Still:** Calm water, boats go out early. Fish stock +10 percent for the day (fishing doc FD rule).
- **Torrent:** Boats kept in. Blessing read from the Quay steps. Fish stalls closed. Choice A unavailable.
- **Design note:** Free fisher's token: one-time tool-tier-free item, no coin. Dressed boats are decor only. Fishing doc item F09 hook is respected. Thawmere 15 is free of F05 and F06.

### F18 Herring Supper (Cragharvest 12, elsewhere mode)

Cast: Quay clerk, Fisher, Steward Halvard Oake, Dunstan Flour, Marta Millwheel, fishers' families. Open 06:00 to 23:00. Visitors x1.2, site work rate 0.6. Keepsake: Herring tag (home shelf, cask label).

| Time | What happens |
| --- | --- |
| 06:00 | Decor on: drying_racks_dressed; fishers: haul_herring at fishersQuay |
| 10:00 | Shops: salt_demand_mult +1.5, note herring stall at base; salt demand peak; Market: themedStall salted_herring |
| 12:00 | Quay clerk: open_barrels at fishersQuay; Food: salted herring, bread |
| 18:00 | fishers' families/Steward Halvard Oake: long_supper at fishersQuay; Music: pipes_long_supper |
| 19:00 | Choice card (below) |
| 20:00 | Payday: extra day's wage for all workers; Player gift 8 dr |

**Choice: The long supper at the Quay. A seat at the table?**
- **A. Sit at the long table** — mood +4, ribbon
- **B. Carry bread from the Daily Loaf to the Quay** — bread_stock -10, mood +3
- **C. Buy a jar of salt herring for the house** — dr -1, item herring_jar, home_buff keeps_10_days

- **Still:** Herring run steady. Supper runs long, catch sells out early.
- **Torrent:** Boats in. Supper moves to the Tower steps with bread only. Herring from stores.
- **Design note:** Salt demand peak: the supper draws 10 percent of salt stock for the day, moved to the herring stall, never minted (10A.7 rule). Autumn Cragrun Herring run, see fishing doc ANI-44.

## 7A. Seasonal feel

Answer 4 (Forest, 26 Nov 2026): the game has full seasons, so festivals follow them. Each festival keeps its id, calendar date, timeline and choices in every season. What changes is the feel layer: decor palette, festival food, music cue set, and light timing. Foliage and tint read the season slider (`seasonT`) from the vegetation thread.

**Season mapping.** Taken from Design: Living World: Vegetation, Weather and Seasons, section 3.1. The vegetation thread owns the calendar; this section only reads it.

| Season | Months | seasonT | Plaza light | Decor palette | Festival food | Music set |
| --- | --- | --- | --- | --- | --- | --- |
| Winter | Stillwane, Rimefall, Ashtide | 0.00 to 0.17, 0.92 to 1.00 | Low sun, long dusk, lanterns before 16:00 | Pale blue, frost white, pine green, copper | Honey-oat bread, porridge, broth, smoked fish | Low drum, reed pipe, muffled bell |
| Spring | Thawmere, Brightwater, Greenledge | 0.17 to 0.42 | Clear mornings, sun up 05:30 | Yellow-green, saffron, blue, new-leaf green | Fresh loaves, cheese, trout, herbs, berries | Flutes, saw drum, harp, lute |
| Summer | Sunspill, Highsun, Lanternhaze | 0.42 to 0.67 | Long light, Night Market from 17:00 | Red, saffron, gold, deep green | Pies, cider, glass sweets, biscuit and water in heat | Street fiddle, pedlar songs, fast drum and horns |
| Autumn | Reedfall, Cragharvest, Dimwater | 0.67 to 0.92 | Amber sun, early dusk, lanterns at 18:00 | Russet, ochre, dark blue, bread brown | Harvest bread, hard cheese, broth, spiced cider | Reed pipe, one drum, low harp |

**Feel per season.**
- **Winter:** hushed and close. Festivals gather people in under lamps, and bells are muffled. Quiet mode suits it best (F02, F03).
- **Spring:** busy and open. Yards are loud and stalls go out on the floor. Fair mode is most common (F04, F10).
- **Summer:** bright and crowded. Torrent risk peaks here, so rail festivals carry warden lines. Rail safety overrides the feel.
- **Autumn:** reflective and stocked. Stores are counted, and candles and lamps appear in every window. Elsewhere mode fits best (F09, F12, F15, F18).

**Season notes on specific festivals** (each is the default, so the festival script is unchanged):
- F03 Night of Lamps (Rimefall, winter): lamps burn low and steady.
- F10 Dye Day (Greenledge, spring): saffron and blue banners.
- F11 Rope-and-Lantern Fair (Sunspill, summer): lanterns on ropes, Night Market lit.
- F16 Last Bell (Ashtide, winter): winter palette, bread and salt, lanterns on the stairs.

**Build note.** The feel layer is data (`seasonFeel` in festivals.json). It reads the same WorldState that the vegetation thread computes, so no new sim stream is needed. Decor swaps reuse the existing banner and light pools, so the draw-call budget is unchanged.

**Open for the vegetation thread.** Confirm the season column (section 3.1) and the seasonT ranges above. If its keyframes move, change only `seasonFeel.seasons` in festivals.json.

## 8. The 55 town events as scripts

**Runner.** Every event runs the same five steps, from the Town Events page: (1) **announce** in the feed; (2) **stage** the set piece at the location, with the cast from the Index; (3) the **card** opens with 2 to 3 options (TE051 to TE055 have an acknowledge option plus one real choice); (4) **resolve** applies the option and writes a town log line; (5) **rumours** on day 1 and day 4. The text, options and rumours stay in Content: Town Events and dialogue.json. This section adds the staging.

**Hands-on path.** While a card is open, the lead NPC (first name in the cast) carries an interaction hotspot. A player who walks up and talks to them gets the same options as dialogue lines, so the player can act in the world rather than only through a card. If nobody answers by the end of the open hours, the **if ignored** result applies. All results here follow the Town Events state names.

**Gentle default.** Where an ignored event has a bad result, it is capped to something recoverable, in line with the gentle-failure rule. Nothing kills anyone. The five economy events are rules, not draws.

**Category sound and music defaults** (cue names, for the sound plan): Disaster `tense_low` and an alarm bell; Omen `shimmer`; Comic `comic_bassoon`; Court `horn_pale`; Festival `fiddle_reel`; Labour `tense_drum`; Charity `lullaby`; Mystery `old_theme`. A cue in the table below overrides the default.

**Events and festivals.** `fires_on_festival_day` events may fire inside a festival (for example a goat in the Still Pool during F07). Others wait for the next dawn. This is why random events stay lively without breaking a festival script.

**Event staging table.** Hours are game hours at which the set piece plays. Open h is how long the card stays open. Triggers are in the scheduler's expression form (section 10). IDs are stable; the staging file adds fields but never renumbers.

| ID | Category | Trigger (scheduler form) | Where | Hours | Open h | If ignored | Sound and music | World effect |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TE001 | Disaster | `exists(Bakery)&&oven_lit&&flow!=Torrent` | bakery.daily_loaf | 05-09 | 4 | bread_stock-15; Loaf shut 1 day | alarm_bell,fire_crackle,music tense_low | Daily Loaf closed; ST01 stock x0.5 |
| TE002 | Festival | `day%9==0&&exists(BrassFish)&&mood>=40` | brassfish.yard | 17-23 | 6 | mood+3 | fiddle_reel,cheer | Brass Fish ale x0.9; evening visitors x1.2 |
| TE003 | Guild | `shared_scaffold_sites>=2&&mood<60` | site.scaffold | 07-12 | 5 | both sites stop 1 day; Steward rules next dawn | angry_chatter | two sites work 0 |
| TE004 | Disaster | `exists(Cliffhouse@ThirdStair)&&stone_stock>0` | stair.third | 07-17 | 6 | stair closed 1 day; path cost+25% | rock_crash,dust | route cost on stair; one site delayed |
| TE005 | Civic | `exists(Market)&&day>=3` | market.spice_stall | 09-16 | 3 | child found by Warden at 3h | child_cry,music thin_flute | searchers wander, stalls keep selling |
| TE006 | Omen | `night&&flow!=null` | gaugePillar.roofs | 21-03 | 4 | none; omen logged | comet_whoosh,music shimmer | scholars on roofs; Archive visits + |
| TE007 | Health | `visitors>0&&hunger>50` | cliffGate.bench | 08-17 | 6 | traveller leaves at dawn; mood-3 | cough,music soft_strings | visitor spend -5% while unresolved |
| TE008 | Omen | `flow_changed_to_swift_or_torrent` | gaugePillar | 05-12 | 6 | flow reading shown ambiguous 1 day | flat_bell | crowd at pillar; bread queue shorter |
| TE009 | Growth | `walkers_on_one_route>=30` | path.worn | 08-17 | 8 | path stays wild; footsteps keep seeding | footfall_hush | path tier 1 appears |
| TE010 | Crime | `exists(Windmill)&&bread_stock<60` | fourthLedge.mill | 05-09 | 6 | bread_stock-10 | dog_bark,sack_tear | windmill output x0.8 for a day |
| TE011 | Weather | `building_above_course3&&wind_up` | site.crane | 09-17 | 5 | bricks drop: stone_stock-5 | wind_gust,creak | crane sites paused |
| TE012 | Comic | `flow==Still&&exists(StillPool)` | stillPoolHall | 09-16 | 4 | goat leaves at dusk | goat_bleat,music comic_bassoon | scholar crowd gathers |
| TE013 | Accident | `exists(Dyer)&&flow!=Torrent` | marketSteps.gutter | 10-17 | 5 | gutter blue 5 days | splash | stall footfall -5% on steps |
| TE014 | Social | `exists(Scholar)&&exists(Seer)&&day>=5` | archive.slate | 13-17 | 4 | bets settle next day | chalk_scratch | Archive crowd |
| TE015 | Hazard | `flow_to_swift&&rain_upstream` | cave.mouth | 06-14 | 5 | caves stay open; hazard+10% | water_rush,alarm_bell | diviners queue up the stairs |
| TE016 | Festival | `day%14==0&&stone_stock>50&&days_to(F03)<=5` | marketSteps | 08-18 | 10 | lanterns stay in loft; mood-2 | ladder_creak | Lamp Row busy |
| TE017 | Social | `rep_wardens>=0&&exists(MasonsYard)` | masonsYard.gate | 07-10 | 4 | boy leaves at noon | boots_scuff | none |
| TE018 | Crime | `exists(Candlewick)&&market_day` | marketSteps.chandler | 10-16 | 5 | coins keep circulating; scholars -1 next day | coin_clink | Candlewick sales -5% while unresolved |
| TE019 | Court | `day%30==0` | plaza.floor | 09-16 | 7 | head count only; rep_court-1 | scroll_unroll | house doors numbered |
| TE020 | Disaster | `bell_rung>=200 or torrent_just_ended` | gaugePillar.bell | 07-12 | 5 | bell sings flat for 5 days | crack_ring | Dawn Gauge reads flat |
| TE021 | Disaster | `count(Cliffhouse)>=3` | stair.between_cliffhouses | 06-15 | 8 | families stranded 3 days; mood-5 | stone_slide | two houses cut off, route recalc |
| TE022 | Accident | `exists(Sawpit)&&timber_stock>0` | sawpit | 07-16 | 5 | sawpit half speed 2 days | scream_short | Sawpit rate x0.5 |
| TE023 | Visitors | `day%10==0&&rep_court>=0` | cliffGate | 08-16 | 8 | pilgrims wander to the Brass Fish | crowd_murmur,music pilgrim_chant | visitors x2 for the day |
| TE024 | Comic | `tower_progress>60` | tower.crown | 09-17 | 10 | bird stays; no effect | gull_cry | none |
| TE025 | Crime | `exists(Market)&&night` | stallRing.night | 22-04 | 6 | reward lapses; Warden pairs next night | lantern_clatter | night market closed next night |
| TE026 | Supply | `timber_delivery_due&&exists(Sawpit)` | sawpit.cart | 08-14 | 5 | timber_stock-10 | cart_creak,hiss | one site delayed |
| TE027 | Hazard | `caves_unlocked&&flow==Steady` | cave.second_landing | 09-17 | 6 | dog lost for good; rep_wardens-1 | dog_bark_echo | cave patrol thin |
| TE028 | Omen | `flow==Still` | stillPoolHall.basin | 05-10 | 8 | line stays; scholars +1 | ink_drip,music soft_choir | scholars crowd |
| TE029 | Social | `chandler_dyer_share_alley` | alley.shared | 09-17 | 6 | alley stays roped; footpath around | rope_snap | path detour |
| TE030 | Disaster | `exists(MasonsYard)&&stone_stock>100` | masonsYard.kiln | 08-14 | 5 | stone_stock-30 | fire_roar,alarm_bell | Yard output 0 for a day |
| TE031 | Social | `exists(BrassFish)&&mood<40` | brassfish | 20-24 | 3 | damage bill paid by Crown 5 dr; mood-2 | crash_chairs | Brass Fish closed 1 night |
| TE032 | Charity | `exists(Archive)&&hunger>40` | archive.steps | 06-12 | 8 | child taken in by Archive anyway | baby_cry,music lullaby | none |
| TE033 | Neighbourly | `exists(RopePulley)&&mood>50` | home.basket | any | 24 | jar kept; mood-2 if seen | pulley_creak | none |
| TE034 | Supply | `exists(Chandler)&&lamp_oil_low` | chandler.door | 14-20 | 6 | oil 0 for 2 days; dusk lamps dim | jar_hollow | Dusk lamps D03 dim |
| TE035 | Weather | `flow==Still&&cold_season` | stillPoolHall | 06-14 | 8 | reading postponed 1 day | ice_creak | Still Pool dashboard greyed |
| TE036 | Trade | `rep_court>=-1&&exists(Market)` | cliffGate.switchback | 08-16 | 8 | caravan sells at wholesale; no state change | mule_bells,cheer | imports +20% the day |
| TE037 | Court | `rep_court>=0&&day>=15` | plaza.floor | 10-16 | 6 | envoy leaves; rep_court-1 | horn_pale | Pale Court visitors x1.5 |
| TE038 | Discovery | `flow==Steady&&caves_explored` | cave.second_landing | 09-17 | 6 | passage stays sealed; scholars-1 | rock_scrape | cave map reveal |
| TE039 | Hazard | `caves_active&&flow==Swift` | cave.third_landing | 08-20 | 12 | diviner not found; rep_wardens-2 | rope_tug | cave closed 1 day |
| TE040 | Festival | `day%21==0&&rep_scholars>=0&&days_to(F09)<=5` | stillPool | 18-23 | 5 | fish lanterns hung anyway; mood+2 | chime_water | evening visitors x1.2 |
| TE041 | Health | `hunger>60&&workers>20` | infirmary | 07-17 | 10 | stone gangs x0.8 2 days | cough | worker rate x0.8 |
| TE042 | Labour | `bread_stock<30&&mood<50` | fourthLedge.mill | 06-12 | 6 | strike: all S1 trades stop 1 day | tool_clatter,music tense_drum | work 0 for S1 |
| TE043 | Milestone | `house_complete` | site.house | any | 6 | none | cheer,music short_fanfare | none |
| TE044 | Civic | `day%30==15` | marketSteps | 09-16 | 6 | assessor leaves; no state | pen_scratch | none |
| TE045 | Omen | `flow in [Still,Steady]&&clear_after_rain` | gaugePillar | 08-16 | 3 | none | light_chime,music shimmer | rail crowd |
| TE046 | Hazard | `flow==Torrent` | cliffLedge.lower | any | 10 | planks lost; ledge closed 2 days | foam_roar | lower route cost+ |
| TE047 | Crime | `exists(Archive)&&rep_scholars<2` | archive.shelf | 09-17 | 8 | book not found; scholars-1 | page_flutter | Archive closed 1 day |
| TE048 | Supply | `stone_order_in_transit` | switchback | 07-15 | 5 | stone_stock-20 | cart_crash | one site delayed 1 day |
| TE049 | Social | `exists(IlunTarrow)&&day>=10` | plaza.floor | 10-17 | 6 | reading fades; scholars-0 | chatter_slates | plaza crowd |
| TE050 | Mystery | `day>=20&&rep_court>=0` | cliffGate | 10-16 | 8 | stranger leaves; rep_court-1 | wind_chime,music old_theme | once per game |
| TE051 | Crown | `chest_days>16` | households | dawn | 24 | none (rule) | bread_cart_rumble,cheer | every household gets bread + coin |
| TE052 | Court | `day_after_torrent` | plaza.floor | 08-09 | 72 | tithe applies 3 days | horn_pale | market tithe 15% for 3 days |
| TE053 | Trade | `coin_per_head>150` | cliffGate | 06-12 | 24 | none (rule) | mule_bells | imports rise |
| TE054 | Trade | `vivid_reading_told&&once_per_day` | court | any | 1 | none (rule) | coin_clink | 25 dr to purse |
| TE055 | Labour | `pct_S1S2_mood_lt35>30&&days>=5&&cooldown_20` | plaza.floor | 06-18 | 24 | none (rule) | low_drum | S1 and S2 trades x0.6 for 1 day |

## 9. Conflicts found and recommended fixes

| # | Problem | Recommended fix |
| --- | --- | --- |
| 1 | TE040 "Festival of the Silver Fish" and F09 "Silver Fish Run" share a theme and could fire in the same month | Keep both. Restrict TE040 to the 5 days before F09 as its fish-lantern preview (done in the staging trigger `days_to(F09)<=5`). Add a line to the Town Events page on the next edit |
| 2 | TE016 "Lantern festival preparations" promises a "Feast of Lamps", but the calendar's lamp festival is F03 Night of Lamps | Rename the feast to Night of Lamps in TE016 copy and restrict it to the 5 days before F03. Text-only change, no id change |
| 3 | Auction days are the 10th, 20th and 30th (Great Bazaar section 3.9). F10 (Greenledge 30) and F16 (Ashtide 30) fall on a 30th | A festival day moves its auction to the next day. Add this rule to the market-day table |
| 4 | 360 days do not divide by 7, so a festival's weekday drifts by 3 each year. Fixed-weekday markets (Loafday, Lampday, Wheelday) will sometimes share a day with a festival, and some festivals will land on Restday (W02) | Festival wins (section 1). The scheduler needs the weekday as `(day_count mod 7)`. Confirm with Forest only if the drifting weekday bothers them, since the week is already a proposal |
| 5 | 10A.10 pays every worker an extra day's wage. At 300 people that is about 2,400 dr a festival, which could drain the Chest on a Still or lean run | Chest-cover scaling (section 5). The sim thread should test it before the build |
| 6 | TE019 Herald's census (day mod 30 = 0) always fires on the 30th, which is a festival day for F10 and F16 | Festival days skip the draw (section 1); the census moves to the next day |
| 7 | F12's Torrent text says wardens "swear on the rail", F14's says "Real defence". Both imply danger, but the Calendar has no hazard rule | F14 on Torrent forces TE046 the next dawn (hook on F14). F12 stays ceremonial |

## 10. Data format for the scheduler

Two JSON files, both versioned (`schema`), both keyed by stable ids.

**festivals.json** holds `calendar`, the op `vocabulary` and 18 `festivals`. Each festival has `date` (month, day), `mode`, `cast`, `keepsake`, `hours`, `visitors`, `worker_rate`, a `timeline` of steps, and `variants` for Still and Torrent. A step is `{t, do:[ops], feed?}` where `t` is `HH:MM`. Ops are `plaza.mode`, `decor`, `market`, `shops`, `npc.task`, `work.rate`, `music`, `sfx`, `light`, `visitors.mult`, `food`, `minigame`, `choice`, `reward` and `flag`.

**events-staging.json** holds one object per TE id with `category`, `trigger` (expression), `loc`, `window`, `open_hours`, `if_ignored`, `sfx`, `music`, `world_fx`, `beats`, `rule_event` and `fires_on_festival_day`.

**Trigger grammar.** C-like expressions over the Town Events state names plus helpers: `exists(Building)`, `count(Building)`, `flow`, `day`, `day%N`, `days_to(F09)`, `night`, `market_day`, `rep_*`, `chest_days`, `hunger`, `mood`, `stone_stock` and `bread_stock`. Unknown helpers are false. `or` joins alternatives.

**Example step** (F08 Topping Out at 14:30):

```json
{
  "t": "14:30",
  "do": [
    {"op": "minigame", "id": "hod_race"},
    {"op": "choice", "id": "F08_race",
     "prompt": "The loser carries the last stone.",
     "options": [
       {"k": "A", "label": "Run the hod race", "fx": {"game": "hod_race", "win_dr": 20}},
       {"k": "B", "label": "Bet a loaf on a hodman", "fx": {"bread_stock": -1, "win_bread": 3}},
       {"k": "C", "label": "Carry the garland up", "fx": {"mood": 5, "ribbon": true}}
     ]}
  ]
}
```

**Save state.** Per festival keep `last_run_year`, `ribbon`, `keepsake_given`, and the choice taken. Per house keep `sealed_reading` and the omen drawn at F01. A save mid-festival stores the step index so the script resumes at the next unrun step.

**Determinism.** The scheduler never uses Math.random. Random choices (omen draw, bet outcome) seed from `(year, festival id, house id)` so the save and replay tests in the Engine Plan still pass.

**Dialogue.** Festival lines (Calendar section 4) are picked by festival id and class, as the Calendar says. Event lines use the Town Events rumours. New lines are limited to feed copy and are left for the writers.

## 11. Effort and ranked build order

| Rank | Work | Effort | Why this order |
| --- | --- | --- | --- |
| 1 | Scheduler and festival runner (date match, ops, save state, idempotent steps) | M | Everything else needs it |
| 2 | Festival decorations on the existing banner and light pools (14 kits) | M | Biggest visible payoff, no new systems |
| 3 | Plaza modes with fallbacks for Stage 1 (dais, cloth and rope) | M | Needs Bazaar Stage 1, so the code thread builds it together |
| 4 | Event runner (announce, stage, card, resolve, rumours) | M | Reuses the festival ops |
| 5 | Festival payday and Chest-cover scaling | S | Needs the sim thread's money spec |
| 6 | Per-festival choices and keepsakes | S | Pure data once ops exist |
| 7 | Five mini-games | S each | Optional flavour; build last |
| 8 | Music and sound cue wiring | M | Depends on the sound plan decision (vocals or instrumental) |
| 9 | Ribbons and the Faithful Year keepsake | S | Light polish |

**Total:** effort L overall, best done after Bazaar Stage 1. The first useful slice is ranks 1, 2 and 5: festival days with decor, payday and a choice.

## 12. Hand-offs and open decisions

- **Code thread (Rebuild the game code with Fable):** build the scheduler first, reading the two JSON files. Do not edit this spec. Send questions here through the coordinator.
- **Sim thread:** test the Chest-cover scaling and the festival bread demand (section 3). Confirm the extra-wage amount for a 300-person town.
- **Docs thread:** note the three text changes (TE016, TE040, auction rule) at the next edit of Town Events and the Great Bazaar page. I did not edit those pages.
- **Sound plan:** the cue names in the data are placeholders. They need the final decision on vocals or instrumental, still open.

**Decisions for Forest** (recommendation first):

1. Festival wage scaled by Chest cover, or always a full extra day? I recommend the scaling (section 5).
2. Weekday drift: accept it, or change the year to 364 days (13 months of 28) later? I recommend accepting it for now.
3. Player prizes capped at 45 dr a festival? I recommend yes.

## 13. Change log

- 26 Nov 2026: v1.2. Vivid reading fee 25 dr (was 40). Seasonal feel (section 7A, festivals.json seasonFeel). Added F17 Blessing of the Boats (Thawmere 15) and F18 Herring Supper (Cragharvest 12), proposed by the fishing thread (fishing.md, Festivals). Festival count 16 to 18; wage math updated.
- 26 Nov 2026: v1.0 written. 16 festival scripts, 55 event staging rows, scheduler data format, conflicts list.
