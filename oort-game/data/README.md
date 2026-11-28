# Kingdom of Oort: content data format v1

Version 1.0, 26 Nov 2026. Specification and tooling only; the game does not read this data yet. All prices, bands and numbers in it are tuning guesses taken from the design pages. Python 3.9+, standard library only.

## 1. What this is

One data format for everything the Game Bible defines, plus a build that turns the Game Bible pages into it, a validator, and a mod system. Text never lives in records. Records hold string keys and `strings/<lang>.json` holds the words, so translation and mods share one path.

```
oort-game/data/
  schemas/      JSON Schema (2020-12 subset) per record type: item shop building npc quest omen event name schedules mod
  core/         generated game data, one file per type (do not hand-edit; re-run export)
  strings/      en.json (generated), and any other language as <lang>.json (hand-edited by translators)
  src/          hand-kept sources: tables.json (Notion table imports), notion/ (drop Notion exports here)
  mods/<id>/    mods: mod.json, data/<type>.json, strings/<lang>.json
  dist/         oort-data.json and oort-data.js (window.OORT_DATA), the files the game build inlines
  tools/        oortdata.py (CLI), oortcheck.py (validator, merger, packer), schedule_src.py, test_pipeline.py
```

## 2. Commands

```
python3 tools/oortdata.py export        # Game Bible pages -> core/ and strings/en.json (runs dlg/conv.py first if dialogue.json is stale)
python3 tools/oortdata.py validate      # core, then core plus every mod
python3 tools/oortdata.py pack          # validate, then write dist/
python3 tools/oortdata.py new-mod my_mod
python3 tools/test_pipeline.py          # 10 tests
```

Environment: `OORT_DIALOGUE` and `OORT_DESIGN` override the page folders (defaults `/mnt/project-files/oort-dialogue` and `oort-design`).

## 3. Sources and what each produces (first run, 26 Nov 2026)

| Source | Produces | Count |
| --- | --- | --- |
| `oort-dialogue/*.md` through `dlg/conv.py` and `dialogue.json` | npcs with lines, exchanges, node graphs, barks; ambient barks; reactions; Selvari opening and tour | 73 npcs, 248 barks, 25 reactions, 78 Selvari lines, 15 graphs |
| `shops.md` (via the same json) | shops, stock, haggle lines, price-comment pools; items from stock | 10 shops, 77 items |
| `interactions-prompts-and-quests.md` | interaction prompts, HUD strings, journal lore lines, quests | 23 prompts, 12 quests |
| `oort-design/buildings-and-bazaar.md` | catalogue rows: footprint, tier, pieces, cost split, crew, jobs, unlock population | 162 buildings |
| Notion "NPC Schedules and Traits" (transcribed in `tools/schedule_src.py`) | 9 classes, 4 templates each as hour runs, 18 locations, 30 traits, 4 mood triggers | 36 schedules |
| NPC names | name pools per dialogue page, policy `keep` | 11 pools |

Result: 793 records and 3,874 strings, validated clean (0 errors).

**Added 2026-11-26 (Haiku pass):** Omen Library, 64 omens (`src/notion/omen-library.md`, imported through `src/tables.json` with `derive: omen_id`, which reads flow and pattern from the id). Importer skips repeated header rows and fails on duplicate ids.

**Not yet in the data, because there is no local copy of the page:** Omen Library (`omens.json` is empty), the Item Catalogue and Craft Recipes (items have ids and names but only 5 of 77 have prices), the original 40 buildings, Calendar and Festivals (events hold only mood triggers and the flow change), Name Bank, Achievements, Codex, Rumours, Creatures, Places. To add one: export the Notion page as markdown into `src/notion/`, add an entry to `src/tables.json` (`file`, `type`, `id_col`, `columns`, `string_cols`) and run export. The importer reads pipe tables and writes records plus strings, so a page becomes data without code. Prices matter most now; omens are in.

**Added 2026-11-27 (Item Catalogue, Calendar, Name Bank):** fetched from Notion and exported to `src/notion/`, wired in `src/tables.json`.

| Page | Export file | Produces |
| --- | --- | --- |
| Item Catalogue (100 items, 7 sections) | `item-catalogue.md` (generated from `item-catalogue.base.md` by `tools/price_catalogue.py`) | 100 `items` with ids `tl_001`..`of_012`, strings `item.<id>.label|flavour|supply`, `tier`, `maker`, tag, `price_td`, `price_source` |
| Legacy shop-stock items | `legacy-item-prices.md` (same script) | prices merged into the 72 unpriced items from `shops.md`; all 177 items now priced (0 unpriced warnings) |
| Calendar and Festivals | `calendar-and-festivals.md` | `events`: 16 festivals (month, dom, doy 0 to 359, name, what, who, look, food, music, still and torrent effect, 5 class lines each), 12 months, 7 weekdays, 5 structure rows, 5 rituals (D01 to D03, W01, W02) |
| Name Bank (240 names) | `name-bank.md` | 72 `names` pools (class, tag string, `ids[]`, `first[]`, `last[]` aligned by index, policy keep). Pool ids are `sch_archive_clerks` style; the older 11 `cast_*` pools stay |

Importer additions (all optional keys in `tables.json`): `section`, `id_prefix`, `const`, `int_cols`, `derive` (`festival_date`, `catalogue_id`), `merge`, `group`, a third `string_cols` element for the field name, and empty cells are skipped. `schemas/event.schema.json` kind enum gained `calendar`, `month`, `weekday`, `ritual`.

### Item prices (rule 10A.5)

`price = (labour + inputs) x 1.18`, labour = maker wage x craft hours / 8, inputs at their own prices (chains resolve recursively, so a cloak is priced from its wool cloth). Money v1.2: drip, shell 10 dr, ring 100 dr; `price_td` is tenth-drips (10 td = 1 dr), minimum 1 td. Every row's derivation is in its `price_source` string. Anchors taken as given from the design pages: rough stone 0.6, common brick 0.3, cypress plank 4.0, daily loaf 1.0, lamp oil 3.0, iron bar 3.0, charcoal 0.5, log 2.3 dr; wages are the 10A.4 bands (mason, builder, carpenter 9; porter, hodman 6; smith and brassfounder 12; others by closest trade, table in `price_catalogue.py`). Craft hours are tuning guesses because Craft Recipes is not exported yet; when it is, replace the hours with the recipe times and re-run `python3 tools/price_catalogue.py`.

Flags (the brief's "derive from the nearest comparable and flag it"):
- Raw inputs that no spec page prices are estimates, marked `F` in `RAW` in the script: tallow, hemp, flax, wool fleece, leather, parchment, milk, fish, eel, mushrooms, clay, sand, cave soot, dyes (woad, ochre, madder, indigo), beeswax, hive comb, goose quills, wicker, wood scrap, fuel, malt, spices, imported silver, saffron and pepper, ironwood and cedar logs. Brass is priced like an iron bar (3 dr, same smelt). Four have no comparable at all and are rough guesses: rare celestial flecks 8, lantern-stone glow 5, Court grapes 30, gilt 3. Items that depend on any estimate say `input estimated (flag)` in their `price_source`.
- Court and rare goods (Court wine 37.8 dr, Court mantle 41.0, Ground lens 22.3, Star glass 20.4, Celestial stone 16.9) follow from those guesses and are the first to revisit.
- Kiln brick is 0.25 dr on the blacksmith page and cut-stone brick 0.3; BR-001 uses 0.3 (10A.5).
- Legacy `econ.js` BASEP prices already in the data disagree with 10A.5: `cypress_plank` 0.5 dr (spec plank 4 dr, TM-001), `cut_stone` 0.3 dr (cut stone ST-002 derives 2.0 dr). They were left as they are; the game thread should align `econ.js` to the catalogue. `rough_stone` 0.6, `bread` 1 and `lamp_oil` 3 match.
- Where a legacy item has a catalogue twin it takes that price (hod = TL-002, trowel, chisel, lamp hook, divining coin, glass bead, tallow candle, silver thread, river glass, glass lens, bottle, roof tile, cloak, dyers apron). The two id sets are still separate records; merging them is a game-thread decision.
- The Notion page "Content: Item Price Tables" has its own buy and sell columns; it was not part of this pass and was not compared.

## 4. Record types

All records have `id`. Ids are stable forever. Original ids are kept (`SHP-01`, `MK04`, `BAKE_DUNSTAN`, `q07`). Mod records are `<modid>:<name>`.

| File | Key fields |
| --- | --- |
| `items.json` | `name` (key), `tags`, `price_td` (tenth-drips; 10 td = 1 drip, matching `econ.js`), `price_source` |
| `shops.json` | `name`, `trade`, `keeper` (npc id), `where`, `closes`, `greet[]`, `bye[]`, `warn`, `closed_line`, `haggle{success,fail,rude,generous}`, `stock[{item,price_mult,line}]` |
| `buildings.json` | `group`, `tier`, `pieces`, `footprint_m`, `cost_dr{total,materials,wages}`, `material_tags[]`, `crew{builders,days}`, `jobs[{role,count,wage_dr or profit_dr,station}]`, `effect`, `unlock_pop`, `effort` |
| `npcs.json` | `name`, `page`, `trade`, `class`, `traits[]` (max 3), `schedule_template` (A to D), `lines[{when,text}]`, `barks[]`, `exchanges[]`, `graphs[]` (nodes with `say`, `options[{label,goto}]`, `next`; `goto` null ends the talk) |
| `quests.json` | `title`, `giver`, `pitch`, `steps[{text}]`, `completion`, `reward{drips,items[],standing,text}` |
| `omens.json` | `flow`, `pattern` 1 to 16, `title`, `verse`, `meaning` |
| `events.json` | `kind` mood, flow, festival, market, random; `priority`; `summary` |
| `names.json` | `pool`, `policy` keep, translate, transcribe, `first[]`, `last[]` |
| `schedules.json` | one object: `locations`, `classes` (station, wage, payer), `templates` (class to A to D to hour runs `{from,to,activity,at}`), `activities`, `traits`, `traits_exclusive` |
| `dialogue_*.json` | ambient barks, reactions, Selvari lines, interaction prompts, price-comment pools |

Dialogue `when` triggers are the ones the game already uses: `greet`, `idle`, `flow:still`, `time:dusk`, `weather:rain`, `shortage:stone`, `hungry`, `house_complete`.

## 5. Strings and localisation

Follows Design: Localisation Plan and Glossary v1.0. Key shape `prefix.area.key.part`, lowercase, dots between segments, underscores inside. The validator enforces the shape, the prefix list (`dlg bark ixn quest omen item bld ui tut name ach cal atmo lit place rumour creat lore codex look`, plus `x` for mods), named placeholders only (`{name}` yes, `{0}` is an error), balanced braces, and the hard character limits from section 7 of the plan (reported as warnings, because existing copy predates them: 20 lines are over, mostly Selvari tour speeches).

A language is one flat file `strings/<lang>.json`. Missing keys fall back to `en` at runtime. A translation must use the same placeholder names as English (error otherwise). Plurals use ICU MessageFormat inside the string, per the plan.

Key naming used by the export: `dlg.<page>.<npc_id>.<trigger>.NN`, `dlg.<page>.<npc_id>.g_<graph>.<node>.text`, `bark.<page>.NNN`, `ixn.prompt.<id>.label|tip`, `quest.hooks.<id>.title|pitch|step.NN|completion`, `item.<id>.label`, `bld.<id>.label|effect|upgrades`, `name.<page>.<npc_id>`, `lore.journal.NN`, `ui.*`.

## 6. Validation

`validate` checks, in order: schema for every record; duplicate ids; references (shop stock to items, keeper and giver to npcs, quest reward items, npc class and traits, graph `goto` targets, schedule locations and activities); schedules cover hours 0 to 23 exactly once; every string key a record uses exists in `en`; key shape, placeholders and limits; translations keep English placeholders. Then it applies every mod and re-checks the merged result. Exit code 1 on any error. Warnings (limits, unpriced items) do not fail the build unless you set `strict`.

## 7. Mods

A mod is a folder in `mods/`. `mod.json` needs `id` (lowercase, 3 to 31 chars), `name`, `version` (x.y.z) and `format` (1). Optional `load_after[]`, `requires[]`, `languages[]`, `author`, `description`. Load order is alphabetical, adjusted by `load_after`; a missing `requires` is an error.

`data/<type>.json` is `{"records": [...]}`. Each record may carry `$op`:

| `$op` | Meaning |
| --- | --- |
| omitted (add) | New record. Its id must start with `<modid>:` and must not exist |
| `patch` | JSON Merge Patch (RFC 7386) onto an existing record: objects merge, `null` removes a field, arrays are replaced whole |
| `replace` | Swap the whole record |
| `remove` | Delete the record (references to it then fail validation, so remove those too) |

`schedules.json` is one object, so a mod writes `{"patch": {...}}`. `strings/<lang>.json` may add keys that start with `x.<modid>.` and override existing keys (the override is logged). Any other new key is an error, which catches typos.

The sample mod `mods/honey_and_hearth/` shows each case: a new item, shop, npc, quest with a reward item, a patch to bread's price (10 td to 9 td), and a French overlay including an override of a core key. `new-mod` makes an empty skeleton.

Limits worth knowing: an array patch replaces the array, so adding one stock line to an existing shop means listing its full stock. Mods cannot add systems, only data. Models, textures and audio are a separate asset-pack format (not in v1); a record would point at them by id.

## 8. For the game build

`pack` writes `dist/oort-data.json` (`{format, built, mods[], languages[], data{type: records}, strings{lang: {key: text}}}`) and `dist/oort-data.js` (`window.OORT_DATA=...`). The game build can inline the .js with one `rep()`, the same way it inlines `dialogue.json`. Today `dialogue.json` and `dlg/conv.py` stay as they are; the new data wraps the same conversion, so nothing in the live game changes. Suggested adoption: read shops and prices first (smallest, `econ.js` already has the numbers), then quests, then buildings; keep `dialogue.json` until `dlg.js` reads `OORT_DATA.npcs`.

## 9. Ranked build order (for the game thread)

1. Inline `dist/oort-data.js` in `build.py`; read `strings` through one `T(key, vars)` helper (effort S).
2. Shops and items from data, prices from `items.price_td` (S). Needs the Item Catalogue priced first.
3. Quests and prompts from data (S).
4. NPC schedules and traits from `schedules.json` (M; needs an NPC-to-template assignment rule at spawn).
5. Building catalogue drives the planner (L; the design pages are the dependency, not this format).
6. Mod loader: scan a folder or accept dropped files in the browser, run the merge in JS (M). The merge rules above are short enough to port from `oortcheck.apply_mods`.
7. Notion exports for omens, items, calendar (S each, no code, see section 3).

## 10. Open questions

- Id style: kept the Game Bible ids as they are (mixed case, hyphens). Recommend freezing them.
- Which NPC gets which schedule template and traits is not in any page; the Notion page says "pick once at spawn". Data fields exist (`schedule_template`, `traits`) but are unset.
- Craft Recipes, Item Price Tables, Achievements, Codex, Rumours, Creatures and Places are still Notion only. Prices are set (see section 3); craft hours behind them are guesses until Craft Recipes is exported.

## 11. Two price sources (found 27 Nov 2026; decided by Forest the same day: cost-plus only)

`src/notion/item-catalogue.md` (made by `tools/price_catalogue.py`, cost-plus by Sim Core Spec 10A.5: (labour + inputs) x 1.18) is the live source and feeds `core/items.json`. The Notion page "Content: Item Price Tables" holds a second, tier-based set for the same 100 ids (T1 2 dr, T2 4, T3 8, T4 16, T5 32, plus sell-back, haggle limit and station access). A copy of its buy, sell, haggle and access columns is saved unused at `src/notion/_alt/item-price-tables-notion.md`. They disagree on 94 of 100 buy prices (catalogue/price-table ratio median 0.55, range 0.05 to 5.2; for example Ladder 11.3 dr vs 3 dr, Pale limestone 0.9 dr vs 4 dr). The Price Tables page lists its own open conflicts C1 to C10. **Decision (Forest, 27 Nov 2026): keep cost-plus only.** The data stays as it is; the Notion page "Content: Item Price Tables" should be updated to match (docs thread). The saved copy in `_alt/` stays unused for reference.
