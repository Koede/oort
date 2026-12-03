# Sources of third-party models (public-domain section)

All CC0 models live in `oort-assets/cc0/` (`index.json` + `props/*.glb`). Safe for the shareable build. Nothing here touches `private-pack/`.

Conventions: 1 unit = 1 m, +Y up, props sit on y=0 (fences, sacks and a few others dip 1 to 10 cm below). Facing is "as modelled" (props are mostly symmetric; fences run along Z). KayKit packs are authored at hex-tile scale (a barrel is 0.2 units), so each model was uniformly rescaled to about real metres; the factor is `scale_applied` in index.json. Textures are embedded in each GLB. The palette is KayKit's bright cartoon colours, not pale limestone, so tint or accept. Not yet looked at in the game viewer (sizes checked from bounding boxes only).

## KayKit by Kay Lousberg (CC0 1.0)

Author: Kay Lousberg, https://www.kaylousberg.com. Licence: Creative Commons Zero 1.0, https://creativecommons.org/publicdomain/zero/1.0/ . Each repo's `LICENSE.txt` says "free to use in personal, educational and commercial projects"; no attribution required (credit is appreciated). Source files are the glTF exports in each repo.

| Pack | Repo | Files used (prefix in index) |
|---|---|---|
| Medieval Hexagon Pack 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 | `prop.*` barrel, bucket_empty, bucket_water, crate_A_big/small, crate_B_big/small, crate_long_A/B/C/empty, crate_open, ladder, pallet, resource_lumber, resource_stone, sack, wheelbarrow, weaponrack, tent; `prop.well` (from building_well_yellow); `prop.market_stall` (from building_market_yellow); `fence.*` fence_stone_straight(+_gate), fence_wood_straight(+_gate) |
| Restaurant Bits 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0 | `rest.*` crate and crates of buns, carrots, cheese, ham, lettuce, onions, potatoes, steak, tomatoes (market goods); jar_A_large, jar_B_medium, jar_C_medium, bowl, pot_A, cuttingboard, plate |
| Furniture Bits 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 | `furn.*` chair_stool_wood, chair_A_wood, table_small, table_medium, table_medium_long, lamp_standing, lamp_table, cabinet_small, book_set, rug_oval_A |
| City Builder Bits 1.0 | https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 | `city.*` bench, box_A, box_B, streetlight (modern-ish lamp post; use as lantern post only if it fits) |

57 files, about 2.3 MB total, all under 3,200 triangles (the market stall is the heaviest).

Notes
- Medieval Hexagon Pack also has buildings (home, tavern, church, windmill, castle, etc.), hex tiles, trees, rocks and flags. Skipped on purpose (no buildings; hex tiles don't suit the organic layout).
- Gaps: no cart, wagon, boat or hanging lantern exist in these packs. Carts and boats stay procedural (oort-assets/models has HANDCART, WAGON, SKIFF, LUGGER).
- Reachability: github.com clone and raw.githubusercontent.com work from the sandbox; kenney.nl, quaternius.com, poly.pizza and polyhaven.com do not. Kenney and Quaternius CC0 packs would need to be uploaded by Forest, or found on a GitHub mirror.

## Candidates for the private build only (not downloaded)

Forest approved free-for-personal-use models for the private build. I could not open any of these from the sandbox, so terms below are what I recall from the sites and are UNVERIFIED. Do not download without reading the page.

- Kenney (https://kenney.nl/assets): CC0, so these could also go in the shareable build. Fantasy Town Kit, Survival Kit, Pirate Kit (boats, barrels, cannons), Castle Kit. Blocked in the sandbox; upload the zips and I will convert them.
- Quaternius (https://quaternius.com): CC0 on the free packs (Medieval Village MegaKit, Ultimate Nature, Fantasy props). Blocked in the sandbox.
- Poly Pizza (https://poly.pizza): mixed per-model licences (CC0 or CC-BY); check each model. Blocked.
- Sketchfab: per-model licence, CC-BY needs credit and is fine for the private build only if credited. Needs a login to download; not fetched.
- itch.io free asset packs: terms vary per pack; many say "free for personal use". Read each page.

## Kenney packs (added 27 Nov 2026, CC0)

Author: Kenney, https://kenney.nl. Licence: Creative Commons Zero 1.0 (each pack's License.txt says CC0; no attribution required, credit appreciated). Forest let the improvement thread download the four zips through his computer; the zips sit in `oort-assets/cc0/incoming/`. Files are copied unchanged into `oort-assets/cc0/props/` as `kenney.<name>.glb` (underscores become hyphens), listed in `cc0/index.json` with id `kenney.<name>`. Kenney kit models are small (a rock is 0.3 to 1 m, a handcart 0.65 m wide), so game code scales them up. The nature kit rocks (`rock_*`) use the kit's orange "dirt" colour and are skipped in favour of the grey `stone_*` models.

| Pack | Version | URL | Files used |
|---|---|---|---|
| Fantasy Town Kit 2.0 | 2.0 | https://kenney.nl/assets/fantasy-town-kit | cart, cart-high, lantern, stall, stall-green, stall-red, stall-bench, stall-stool, hedge, hedge-curved, fence, fence-gate, fence-curved |
| Watercraft Kit | 2.1 | https://kenney.nl/assets/watercraft-pack | boat-row-small, boat-row-large, boat-sail-a, boat-sail-b, boat-fishing-small, buoy |
| Pirate Kit | 2.1 | https://kenney.nl/assets/pirate-kit | structure-platform-dock, structure-platform-dock-small, platform-planks, barrel, crate |
| Nature Kit | 2.1 | https://kenney.nl/assets/nature-kit | stone_largeA, stone_largeB, stone_largeC, stone_smallA, stone_smallC, stone_tallA, stone_tallB, rock_largeA, rock_smallA, rock_tallA, stump_old, stump_oldTall, stump_round, stump_square, log, log_large, log_stack, plant_bush, plant_bushLarge, plant_bushSmall, plant_bushDetailed, flower_redA, flower_yellowA, flower_purpleA |

Skipped on purpose: all buildings, walls, roofs and hex or road tiles from the Fantasy Town Kit, motor boats, tugs, ships and cargo from the Watercraft Pack, cannons, flags, ships and towers from the Pirate Kit, palms and the cliff tiles from the Nature Kit.
