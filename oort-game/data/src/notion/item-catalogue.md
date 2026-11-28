# Content: Item Catalogue (Notion export, 27 Nov 2026, v1.0 of the page dated 26 Nov 2026)

Source: Notion "Content: Item Catalogue" (https://app.notion.com/p/424cdca3772a81049256eb548a8fdcce). 100 items, copied as tables. Tier 1 common to Tier 5 sacred or royal. This is the unpriced base: `tools/price_catalogue.py` adds the price columns and writes `item-catalogue.md`, the file the importer reads.

## 1. Tools (12)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TL-001 | Trowel | Mason | A flat steel blade worn bright by a thousand courses. | 1 | Mason's Yard, brass tip | 38 | 10A.5 cost-plus; input estimated (flag): Mason 2h x 9/8 = 2.25; inputs brass 0.3x3+wood_scrap 1x0.1 = 1.00; x1.18 = 3.83 |
| TL-002 | Hod | Hodman | A wooden trough on a pole, built to carry a fair load up a ladder. | 1 | Sawpit, cypress | 52 | 10A.5 cost-plus; input estimated (flag): Hodman 3h x 6/8 = 2.25; inputs TM-001 0.5x4+rope 0.2x0.78175 = 2.16; x1.18 = 5.20 |
| TL-003 | Plumb line | Mason | A stone weight on cord that never lies about level. | 1 | Mason's Yard, rough stone, rope | 20 | 10A.5 cost-plus; input estimated (flag): Mason 1h x 9/8 = 1.12; inputs ST-001 0.5x0.6+rope 0.3x0.78175 = 0.53; x1.18 = 1.96 |
| TL-004 | Mallet | Carpenter | Ash-headed, rings true against a sound joint. | 1 | Sawpit, cypress | 50 | 10A.5 cost-plus: Carpenter 2h x 9/8 = 2.25; inputs TM-001 0.5x4 = 2.00; x1.18 = 5.01 |
| TL-005 | Chisel | Mason | Hardened edge for shaping cut stone to fit. | 1 | Mason's Yard, brass | 39 | 10A.5 cost-plus: Mason 2h x 9/8 = 2.25; inputs brass 0.3x3+charcoal 0.3x0.5 = 1.05; x1.18 = 3.89 |
| TL-006 | Ladder | Carpenter | Two cypress rails and rungs worn hollow by the climb. | 1 | Sawpit, cypress plank | 113 | 10A.5 cost-plus; input estimated (flag): Carpenter 3h x 9/8 = 3.38; inputs TM-001 1.5x4+rope 0.3x0.78175 = 6.23; x1.18 = 11.34 |
| TL-007 | Plank scaffold kit | Carpenter | Lashed boards and rope that hold a crew above the wall. | 2 | Sawpit, cypress plank, rope | 260 | 10A.5 cost-plus; input estimated (flag): Carpenter 4h x 9/8 = 4.50; inputs TM-001 4x4+rope 2x0.78175 = 17.56; x1.18 = 26.03 |
| TL-008 | Crane jib | Carpenter | A timber arm on a windlass for lifting heavy stone. | 3 | Sawpit, brass fittings | 428 | 10A.5 cost-plus; input estimated (flag): Carpenter 12h x 9/8 = 13.50; inputs TM-002 3x5.074+brass 2x3+rope 2x0.78175 = 22.79; x1.18 = 42.82 |
| TL-009 | Lamp hook | Lanternkeeper | A bent brass hook that holds a night lamp on the scaffold. | 1 | Brassfounder | 21 | 10A.5 cost-plus: Lanternkeeper 1h x 7/8 = 0.88; inputs brass 0.3x3 = 0.90; x1.18 = 2.09 |
| TL-010 | Scrivener's kit | Scrivener | Quill, ink and blotter for keeping the readings. | 2 | Dyeworks (blue dye), goose quills | 41 | 10A.5 cost-plus; input estimated (flag): Scrivener 2h x 9/8 = 2.25; inputs goose_quill 3x0.1+BG-009 0.5x1.73224+cave_soot 0.2x0.2 = 1.21; x1.18 = 4.08 |
| TL-011 | Sounding rod | Seer | A marked rod lowered into the cave river to read its depth. | 2 | Sawpit, brass tip, cave river | 78 | 10A.5 cost-plus: Seer 3h x 10/8 = 3.75; inputs TM-001 0.5x4+brass 0.3x3 = 2.90; x1.18 = 7.85 |
| TL-012 | Porter's yoke | Porter | A pole with rope and two baskets for hauling goods. | 1 | Sawpit, rope | 74 | 10A.5 cost-plus; input estimated (flag): Porter 2h x 6/8 = 1.50; inputs TM-001 0.5x4+rope 1x0.78175+wicker 2x1 = 4.78; x1.18 = 7.41 |

## 2. Building materials (24)

### 2a. Stone (8)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ST-001 | Rough stone | Quarrier | Grey, lumpy and heavy enough to make a porter swear. | 1 | Quarry | 6 | 10A.5 anchor: anchor 0.6 dr (10A.5 spec price) |
| ST-002 | Cut stone | Mason | Squared blocks with a clean face, for walls meant to look proud. | 2 | Quarry, mason's yard | 20 | 10A.5 cost-plus: Mason 1h x 9/8 = 1.12; inputs ST-001 1x0.6 = 0.60; x1.18 = 2.04 |
| ST-003 | Pale limestone | Quarrier | Soft white stone, quick to cut and warm to the touch. | 2 | Quarry, lower face | 9 | 10A.5 cost-plus: Quarrier 0.2h x 7/8 = 0.18; inputs ST-001 1x0.6 = 0.60; x1.18 = 0.91 |
| ST-004 | Dark basalt | Quarrier | Hard black stone from the deep cut, used for footings. | 3 | Deep quarry, mason's yard | 22 | 10A.5 cost-plus: Quarrier 0.8h x 7/8 = 0.70; inputs ST-001 2x0.6 = 1.20; x1.18 = 2.24 |
| ST-005 | Celestial stone | Mason | Star-flecked stone from where the cliff meets the sky, prized by seers. | 4 | Crown quarry (rare seam) | 169 | 10A.5 cost-plus; input estimated (flag): Mason 4h x 9/8 = 4.50; inputs ST-001 3x0.6+rare_flecks 1x8 = 9.80; x1.18 = 16.87 |
| ST-006 | River pebble | Porter | Smooth stone from the river bed, laid for paths. | 1 | Gravel bank, porters | 1 | 10A.5 cost-plus: Porter 0.1h x 6/8 = 0.08; inputs none = 0.00; x1.18 = 0.09 |
| ST-007 | Gravel | Porter | Crushed stone for paths and courtyards. | 1 | Mason's yard offcuts | 2 | 10A.5 cost-plus: Porter 0.1h x 6/8 = 0.08; inputs ST-001 0.2x0.6 = 0.12; x1.18 = 0.23 |
| ST-008 | Lantern stone | Lanternkeeper | Translucent stone that glows faintly for a night. | 4 | Lowhollow cave walls | 80 | 10A.5 cost-plus; input estimated (flag): Lanternkeeper 2h x 7/8 = 1.75; inputs glow_stone 1x5 = 5.00; x1.18 = 7.96 |

### 2b. Brick (6)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BR-001 | Common brick | Mason | Rust-red brick, the backbone of every wall in the city. | 1 | Mason's kiln, river clay, fuel from sawpit | 3 | 10A.5 anchor: anchor 0.3 dr (10A.5 spec price) |
| BR-002 | Pale brick | Mason | Lighter kiln brick for the Diviner quarter. | 2 | Mason's kiln, pale clay | 4 | 10A.5 cost-plus; input estimated (flag): Mason 0.1h x 9/8 = 0.11; inputs pale_clay 1x0.15+fuel 0.5x0.1 = 0.20; x1.18 = 0.37 |
| BR-003 | Blue brick | Dyer | Blue-glazed brick for gate arches. | 3 | Mason's kiln, dyeworks | 7 | 10A.5 cost-plus; input estimated (flag): Dyer 0.15h x 8/8 = 0.15; inputs BR-001 1x0.3+blue_dye 0.2x0.59 = 0.42; x1.18 = 0.67 |
| BR-004 | Hollow brick | Mason | Light, hollow brick for upper storeys. | 2 | Mason's kiln | 3 | 10A.5 cost-plus; input estimated (flag): Mason 0.1h x 9/8 = 0.11; inputs clay 1x0.1+fuel 0.5x0.1 = 0.15; x1.18 = 0.31 |
| BR-005 | Keystone | Mason | Wedge brick for arches, cut with care. | 3 | Mason's yard, cut stone | 44 | 10A.5 cost-plus: Mason 1.5h x 9/8 = 1.69; inputs ST-002 1x2.0355 = 2.04; x1.18 = 4.39 |
| BR-006 | Lime mortar | Mason | Grey binding paste that holds each course. | 1 | Mason's kiln, rough stone burned | 12 | 10A.5 cost-plus: Mason 0.2h x 9/8 = 0.23; inputs ST-001 0.5x0.6+charcoal 1x0.5 = 0.80; x1.18 = 1.21 |

### 2c. Timber (6)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TM-001 | Cypress plank | Sawyer | Sweet-smelling board, straight as a proper argument. | 2 | Sawpit, cypress trunks | 40 | 10A.5 anchor: anchor 4.0 dr (10A.5 spec price) |
| TM-002 | Cypress beam | Sawyer | Heavy squared beam for floors and frames. | 2 | Sawpit | 51 | 10A.5 cost-plus: Sawyer 2h x 8/8 = 2.00; inputs log 1x2.3 = 2.30; x1.18 = 5.07 |
| TM-003 | Cypress shingle | Carpenter | Split roofing wood, quick to lay. | 1 | Sawpit offcuts | 3 | 10A.5 cost-plus; input estimated (flag): Carpenter 0.1h x 9/8 = 0.11; inputs wood_scrap 1x0.1 = 0.10; x1.18 = 0.25 |
| TM-004 | Timber lintel | Carpenter | Carved beam over a door, often with a family name cut in. | 3 | Sawpit, cypress plank | 134 | 10A.5 cost-plus: Carpenter 3h x 9/8 = 3.38; inputs TM-001 2x4 = 8.00; x1.18 = 13.42 |
| TM-005 | Ironwood post | Carpenter | Dense hardwood for scaffold uprights. | 3 | Upland trees, sawpit | 86 | 10A.5 cost-plus; input estimated (flag): Carpenter 2h x 9/8 = 2.25; inputs ironwood_log 1x5 = 5.00; x1.18 = 8.55 |
| TM-006 | Cedar frame | Carpenter | Fragrant frame wood for player houses and the tower. | 4 | North ridge, imported to sawpit | 159 | 10A.5 cost-plus; input estimated (flag): Carpenter 4h x 9/8 = 4.50; inputs cedar_log 1x9 = 9.00; x1.18 = 15.93 |

### 2d. Tile (4)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TI-001 | Clay roof tile | Mason | Plain red-clay tile. | 1 | Mason's kiln | 3 | 10A.5 cost-plus; input estimated (flag): Mason 0.1h x 9/8 = 0.11; inputs clay 1x0.1+fuel 0.5x0.1 = 0.15; x1.18 = 0.31 |
| TI-002 | Slate tile | Mason | Thin grey slate, quiet in the rain. | 2 | Mason's yard, cut stone | 11 | 10A.5 cost-plus: Mason 0.3h x 9/8 = 0.34; inputs ST-002 0.3x2.0355 = 0.61; x1.18 = 1.12 |
| TI-003 | Glazed roof tile | Dyer | Blue glaze, bright on the tower dome. | 3 | Mason's kiln, dyeworks | 8 | 10A.5 cost-plus; input estimated (flag): Dyer 0.2h x 8/8 = 0.20; inputs TI-001 1x0.30975+blue_dye 0.3x0.59 = 0.49; x1.18 = 0.81 |
| TI-004 | Gilded ridge tile | Glassblower | Brass-edged ridge tile for the Queen's roofs. | 5 | Brassfounder, glassblower | 98 | 10A.5 cost-plus; input estimated (flag): Glassblower 2h x 12/8 = 3.00; inputs TI-003 1x0.810365+brass 0.5x3+gilt 1x3 = 5.31; x1.18 = 9.81 |

## 3. Food and drink (16)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FD-001 | Daily loaf | Baker | Coarse brown bread, still warm before dawn. | 1 | Windmill, bakery | 10 | 10A.5 anchor: anchor 1.0 dr (10A.5 spec price) |
| FD-002 | White loaf | Baker | Fine bread for the scholars and the court. | 2 | Windmill (fine flour), bakery | 12 | 10A.5 cost-plus; input estimated (flag): Baker 0.2h x 8/8 = 0.20; inputs fine_flour 1x0.682701+fuel 1x0.1 = 0.78; x1.18 = 1.16 |
| FD-003 | Wheat porridge | Baker | Thick grain porridge for the worksite. | 1 | Windmill | 5 | 10A.5 cost-plus; input estimated (flag): Baker 0.1h x 8/8 = 0.10; inputs wheat 1x0.3363 = 0.34; x1.18 = 0.51 |
| FD-004 | Flatbread | Baker | Thin, quick bread for the road. | 1 | Windmill, bakery | 5 | 10A.5 cost-plus; input estimated (flag): Baker 0.08h x 8/8 = 0.08; inputs flour 0.6x0.500084+fuel 0.5x0.1 = 0.35; x1.18 = 0.51 |
| FD-005 | Cheese wheel | Spicer | Hard cheese from the upper terraces. | 2 | Terrace farms | 47 | 10A.5 cost-plus; input estimated (flag): Spicer 1h x 8/8 = 1.00; inputs milk 1x3 = 3.00; x1.18 = 4.72 |
| FD-006 | Salt fish | Spicer | Dried fish from the Swift run. | 2 | Cave river | 15 | 10A.5 cost-plus; input estimated (flag): Spicer 0.3h x 8/8 = 0.30; inputs fish 1x0.6+salt 1x0.354 = 0.95; x1.18 = 1.48 |
| FD-007 | Spiced bread | Baker | Sweetened loaf with salt and seed. | 3 | Bakery, spice-and-salt stall | 20 | 10A.5 cost-plus; input estimated (flag): Baker 0.3h x 8/8 = 0.30; inputs FD-001 1x1+salt 0.3x0.354+seed_spice 1x0.3 = 1.41; x1.18 = 2.01 |
| FD-008 | Small ale | Brewer | Weak, cheap ale served at the Brass Fish. | 1 | Windmill (wheat), brewhouse | 6 | 10A.5 cost-plus; input estimated (flag): Brewer 0.1h x 8/8 = 0.10; inputs wheat 1x0.3363+fuel 0.5x0.1 = 0.39; x1.18 = 0.57 |
| FD-009 | Strong ale | Brewer | Dark ale that makes the seers argue. | 2 | Windmill, brewhouse | 12 | 10A.5 cost-plus; input estimated (flag): Brewer 0.15h x 8/8 = 0.15; inputs wheat 2x0.3363+malt 1x0.2 = 0.87; x1.18 = 1.21 |
| FD-010 | Mint water | Spicer | Cold river water with leaves, served on Still days. | 1 | Cave river, terrace herbs | 1 | 10A.5 cost-plus: Spicer 0.02h x 8/8 = 0.02; inputs dried_herbs 0.5x0.177 = 0.09; x1.18 = 0.13 |
| FD-011 | Honey cake | Baker | Sweet cake from the Market Steps. | 3 | Bakery, imported honey | 25 | 10A.5 cost-plus; input estimated (flag): Baker 0.4h x 8/8 = 0.40; inputs flour 1x0.500084+honey 1x1.18 = 1.68; x1.18 = 2.45 |
| FD-012 | Cave mushrooms | Spicer | Pale mushrooms from the lower caves, eaten on Still days. | 2 | Lowhollow | 8 | 10A.5 cost-plus; input estimated (flag): Spicer 0.2h x 8/8 = 0.20; inputs mushrooms 1x0.5 = 0.50; x1.18 = 0.83 |
| FD-013 | Smoked eel | Spicer | Eel from the Swift pool, smoked in the Brass Fish kitchen. | 3 | Cave river | 19 | 10A.5 cost-plus; input estimated (flag): Spicer 0.5h x 8/8 = 0.50; inputs eel 1x1+fuel 1x0.1 = 1.10; x1.18 = 1.89 |
| FD-014 | Ration pack | Porter | Bread, cheese and salt in cloth, for a day's work. | 1 | Bakery, terrace farms, spice-and-salt | 19 | 10A.5 cost-plus; input estimated (flag): Porter 0.1h x 6/8 = 0.08; inputs FD-004 1x0.507459+FD-005 0.2x4.72+salt 0.3x0.354 = 1.56; x1.18 = 1.93 |
| FD-015 | Court wine | Brewer | Thin gold wine from the Queen's cellars. | 5 | Court cellars | 378 | 10A.5 cost-plus; input estimated (flag): Brewer 2h x 8/8 = 2.00; inputs court_grapes 1x30 = 30.00; x1.18 = 37.76 |
| FD-016 | Foam brew | Spicer | Frothy brew drunk during a Torrent for courage. | 3 | Cave river, spicer | 11 | 10A.5 cost-plus; input estimated (flag): Spicer 0.2h x 8/8 = 0.20; inputs FD-008 1x0.573834+dried_herbs 1x0.177 = 0.75; x1.18 = 1.12 |

## 4. Cloth (12)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CL-001 | Undyed linen | Weaver | Plain flax cloth, the start of every garment. | 1 | Terrace flax | 19 | 10A.5 cost-plus; input estimated (flag): Weaver 1h x 8/8 = 1.00; inputs flax 1x0.6 = 0.60; x1.18 = 1.89 |
| CL-002 | Wool cloth | Weaver | Thick grey wool for winter cloaks. | 1 | Terrace sheep | 21 | 10A.5 cost-plus; input estimated (flag): Weaver 1h x 8/8 = 1.00; inputs wool_fleece 1x0.8 = 0.80; x1.18 = 2.12 |
| CL-003 | Silver thread | Weaver | Fine thread that catches lamplight. | 4 | Imported silver, brassfounder | 80 | 10A.5 cost-plus; input estimated (flag): Weaver 0.5h x 8/8 = 0.50; inputs silver 1x6+brass 0.1x3 = 6.30; x1.18 = 8.02 |
| CL-004 | Blue linen | Dyer | Cloth in the blue of Oort's river. | 2 | Weaver, dyeworks | 33 | 10A.5 cost-plus; input estimated (flag): Dyer 0.3h x 8/8 = 0.30; inputs CL-001 1x1.888+blue_dye 1x0.59 = 2.48; x1.18 = 3.28 |
| CL-005 | Grey cloak | Tailor | Hooded everyday cloak. | 2 | Weaver, tailor | 74 | 10A.5 cost-plus; input estimated (flag): Tailor 2h x 8/8 = 2.00; inputs CL-002 2x2.124 = 4.25; x1.18 = 7.37 |
| CL-006 | Still-blue robe | Tailor | Diviner's garb, dyed for a calm reading. | 3 | Dyeworks, tailor | 151 | 10A.5 cost-plus; input estimated (flag): Tailor 3h x 8/8 = 3.00; inputs CL-004 3x3.27804 = 9.83; x1.18 = 15.14 |
| CL-007 | Swift-stripe sash | Tailor | Striped sash worn by river runners. | 3 | Dyeworks, weaver | 38 | 10A.5 cost-plus; input estimated (flag): Tailor 1h x 8/8 = 1.00; inputs CL-001 1x1.888+blue_dye 0.5x0.59 = 2.18; x1.18 = 3.76 |
| CL-008 | Torrent-red cape | Dyer | Deep red cape for wardens on flood day. | 3 | Dyeworks (red madder), weaver | 120 | 10A.5 cost-plus; input estimated (flag): Dyer 3h x 8/8 = 3.00; inputs CL-002 3x2.124+madder_red 1x0.826 = 7.20; x1.18 = 12.03 |
| CL-009 | Work apron | Tailor | Heavy linen apron for builders. | 1 | Weaver, tailor | 62 | 10A.5 cost-plus; input estimated (flag): Tailor 1.5h x 8/8 = 1.50; inputs CL-001 2x1.888 = 3.78; x1.18 = 6.23 |
| CL-010 | Rope gloves | Ropewright | Woven rope gloves that save the hands on the ladder. | 1 | Rope, ropewright | 20 | 10A.5 cost-plus; input estimated (flag): Ropewright 1h x 7/8 = 0.88; inputs rope 1x0.78175 = 0.78; x1.18 = 1.95 |
| CL-011 | Seer's veil | Tailor | Translucent veil worn to hide the eyes. | 4 | Silver thread, weaver | 93 | 10A.5 cost-plus; input estimated (flag): Tailor 2h x 8/8 = 2.00; inputs CL-003 0.5x8.024+CL-001 1x1.888 = 5.90; x1.18 = 9.32 |
| CL-012 | Court mantle | Tailor | Pale embroidered mantle of Queen Ysmeine's court. | 5 | Silver thread, dyeworks, tailor | 410 | 10A.5 cost-plus; input estimated (flag): Tailor 8h x 8/8 = 8.00; inputs CL-003 2x8.024+CL-004 3x3.27804+madder_red 1x0.826 = 26.71; x1.18 = 40.96 |

## 5. Brass and glass (12)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BG-001 | Brass pin | Brassfounder | Plain pin for clothes and tools. | 1 | Brass ore, brassfounder | 5 | 10A.5 cost-plus: Brassfounder 0.1h x 12/8 = 0.15; inputs brass 0.1x3 = 0.30; x1.18 = 0.53 |
| BG-002 | Brass fish charm | Brassfounder | A little fish cast in brass, sold at the Brass Fish. | 2 | Brassfounder | 27 | 10A.5 cost-plus: Brassfounder 0.5h x 12/8 = 0.75; inputs brass 0.5x3 = 1.50; x1.18 = 2.65 |
| BG-003 | Brass lamp | Brassfounder | Pierced brass lamp with a glass shield. | 3 | Brassfounder, glassblower | 107 | 10A.5 cost-plus; input estimated (flag): Brassfounder 2h x 12/8 = 3.00; inputs brass 1.5x3+BG-006 0.5x3.186 = 6.09; x1.18 = 10.73 |
| BG-004 | Handbell | Brassfounder | Small bell for calling a porter. | 2 | Brassfounder | 97 | 10A.5 cost-plus: Brassfounder 1.5h x 12/8 = 2.25; inputs brass 2x3 = 6.00; x1.18 = 9.73 |
| BG-005 | Gauge needle | Brassfounder | Needle for the Gauge Pillar dial. | 3 | Brassfounder | 28 | 10A.5 cost-plus: Brassfounder 1h x 12/8 = 1.50; inputs brass 0.3x3 = 0.90; x1.18 = 2.83 |
| BG-006 | River glass pane | Glassblower | Green-tinged pane from Lowhollow sand. | 2 | Cave river sand, glassblower | 32 | 10A.5 cost-plus; input estimated (flag): Glassblower 1h x 12/8 = 1.50; inputs sand 2x0.1+charcoal 2x0.5 = 1.20; x1.18 = 3.19 |
| BG-007 | Glass bead | Glassblower | Bright bead strung on silver thread. | 2 | Glassblower | 6 | 10A.5 cost-plus; input estimated (flag): Glassblower 0.2h x 12/8 = 0.30; inputs sand 0.5x0.1+charcoal 0.3x0.5 = 0.20; x1.18 = 0.59 |
| BG-008 | Ground lens | Glassblower | Lens for reading the river. | 4 | Glassblower, scrivener | 223 | 10A.5 cost-plus; input estimated (flag): Glassblower 8h x 12/8 = 12.00; inputs BG-006 2x3.186+BG-001 1x0.531 = 6.90; x1.18 = 22.31 |
| BG-009 | Blue glass bottle | Glassblower | Dye-blue bottle for oil and ink. | 2 | Dyeworks, glassblower | 17 | 10A.5 cost-plus; input estimated (flag): Glassblower 0.5h x 12/8 = 0.75; inputs sand 1x0.1+charcoal 1x0.5+blue_dye 0.2x0.59 = 0.72; x1.18 = 1.73 |
| BG-010 | Tallow candle | Chandler | Basic candle of tallow and wick. | 1 | Farms (tallow), chandler | 6 | 10A.5 cost-plus; input estimated (flag): Chandler 0.1h x 7/8 = 0.09; inputs tallow 1x0.3+wick 1x0.11505 = 0.42; x1.18 = 0.59 |
| BG-011 | Wax candle | Chandler | Clean-burning candle for the Archive. | 3 | Terrace hives, chandler | 13 | 10A.5 cost-plus; input estimated (flag): Chandler 0.2h x 7/8 = 0.18; inputs beeswax 1x0.8+wick 1x0.11505 = 0.92; x1.18 = 1.29 |
| BG-012 | Warden's lantern | Lanternkeeper | Shuttered brass and glass lantern carried by wardens. | 3 | Brassfounder, glassblower, lanternkeeper | 146 | 10A.5 cost-plus; input estimated (flag): Lanternkeeper 3h x 7/8 = 2.62; inputs brass 2x3+BG-006 1x3.186+BG-010 1x0.593009 = 9.78; x1.18 = 14.64 |

## 6. Divining tools (12)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DT-001 | Scrying bowl | Seer | Plain stone bowl that holds a reading. | 1 | Quarry, mason's yard | 44 | 10A.5 cost-plus: Seer 2h x 10/8 = 2.50; inputs ST-001 2x0.6 = 1.20; x1.18 = 4.37 |
| DT-002 | Reading stone | Seer | Smooth stone thrown on the pool to read the ripples. | 1 | River pebble | 3 | 10A.5 cost-plus: Seer 0.1h x 10/8 = 0.12; inputs ST-006 1x0.0885 = 0.09; x1.18 = 0.25 |
| DT-003 | Divining coin | Seer | Coin with a river mark, cast to decide. | 2 | Brassfounder | 12 | 10A.5 cost-plus: Seer 0.3h x 10/8 = 0.38; inputs brass 0.2x3 = 0.60; x1.18 = 1.15 |
| DT-004 | Omen tablet | Scrivener | Clay tablet inscribed with an omen verse. | 2 | Mason's kiln, scrivener | 9 | 10A.5 cost-plus; input estimated (flag): Scrivener 0.5h x 9/8 = 0.56; inputs clay 1x0.1+charcoal 0.2x0.5 = 0.20; x1.18 = 0.90 |
| DT-005 | Flow gauge | Seer | Notched rod that marks the four flows. | 2 | Sawpit, brassfounder | 49 | 10A.5 cost-plus: Seer 1h x 10/8 = 1.25; inputs TM-001 0.5x4+brass 0.3x3 = 2.90; x1.18 = 4.90 |
| DT-006 | Veil of reading | Seer | Thin cloth that clouds the sight, worn for hard readings. | 3 | Weaver | 30 | 10A.5 cost-plus; input estimated (flag): Seer 0.5h x 10/8 = 0.62; inputs CL-001 1x1.888 = 1.89; x1.18 = 2.97 |
| DT-007 | Bronze tongue | Brassfounder | Small bronze tongue that hums with Swift water. | 3 | Brassfounder | 71 | 10A.5 cost-plus: Brassfounder 2h x 12/8 = 3.00; inputs brass 1x3 = 3.00; x1.18 = 7.08 |
| DT-008 | Deep ink | Scrivener | Dark ink from cave soot, used for Torrent records. | 3 | Cave soot, chandler | 23 | 10A.5 cost-plus; input estimated (flag): Scrivener 0.5h x 9/8 = 0.56; inputs cave_soot 1x0.2+tallow 1x0.3+BG-009 0.5x1.73224 = 1.37; x1.18 = 2.28 |
| DT-009 | Star glass | Glassblower | Lens with celestial flecks, for reading the sky. | 4 | Celestial stone, glassblower | 204 | 10A.5 cost-plus; input estimated (flag): Glassblower 6h x 12/8 = 9.00; inputs ST-005 0.3x16.874+BG-006 1x3.186 = 8.25; x1.18 = 20.35 |
| DT-010 | Cave lamp | Lanternkeeper | Lamp that burns steadily in river mist. | 2 | Brassfounder, chandler | 74 | 10A.5 cost-plus: Lanternkeeper 2h x 7/8 = 1.75; inputs brass 1x3+lamp_oil 0.5x3 = 4.50; x1.18 = 7.38 |
| DT-011 | Archive copy | Scrivener | Copied book of readings, marked by flow. | 3 | Scrivener, Archive of Ripples | 117 | 10A.5 cost-plus; input estimated (flag): Scrivener 6h x 9/8 = 6.75; inputs parchment 2x1+DT-008 0.5x2.27577 = 3.14; x1.18 = 11.67 |
| DT-012 | Ripple chart | Scrivener | Wall chart of the four flows and their omens. | 2 | Scrivener, dyeworks | 40 | 10A.5 cost-plus; input estimated (flag): Scrivener 2h x 9/8 = 2.25; inputs parchment 1x1+blue_dye 0.3x0.59 = 1.18; x1.18 = 4.04 |

## 7. Offerings (12)

| ID | Name | Maker class | Flavour | Tier | Supply chain | Price (td) | Price source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OF-001 | Bread offering | Baker | A loaf left at the Still Pool. | 1 | Daily loaf, bakery | 12 | 10A.5 cost-plus: Baker 0.02h x 8/8 = 0.02; inputs FD-001 1x1 = 1.00; x1.18 = 1.20 |
| OF-002 | Oil offering | Chandler | A small pot of lamp oil for the Bell. | 1 | Chandler | 18 | 10A.5 cost-plus: Chandler 0.05h x 7/8 = 0.04; inputs lamp_oil 0.5x3 = 1.50; x1.18 = 1.82 |
| OF-003 | Candle offering | Chandler | Lit at the Gauge Pillar on Torrent days. | 1 | Tallow candle | 7 | 10A.5 cost-plus; input estimated (flag): Chandler 0.02h x 7/8 = 0.02; inputs BG-010 1x0.593009 = 0.59; x1.18 = 0.72 |
| OF-004 | Silver fish token | Brassfounder | Brass fish dropped into the river. | 2 | Brassfounder | 30 | 10A.5 cost-plus; input estimated (flag): Brassfounder 0.3h x 12/8 = 0.45; inputs brass 0.3x3+silver 0.2x6 = 2.10; x1.18 = 3.01 |
| OF-005 | Prayer beads | Glassblower | Glass beads on rope for counting omens. | 2 | Glass bead, ropewright | 42 | 10A.5 cost-plus; input estimated (flag): Glassblower 0.3h x 12/8 = 0.45; inputs BG-007 5x0.59+rope 0.2x0.78175 = 3.11; x1.18 = 4.20 |
| OF-006 | Salt offering | Spicer | Salt tossed into the Swift run. | 1 | Spice-and-salt stall | 4 | 10A.5 cost-plus; input estimated (flag): Spicer 0.02h x 8/8 = 0.02; inputs salt 1x0.354 = 0.35; x1.18 = 0.44 |
| OF-007 | Wheat sheaf | Miller | Sheaf of grain for the harvest bell. | 1 | Terrace wheat, windmill | 5 | 10A.5 cost-plus; input estimated (flag): Miller 0.1h x 7/8 = 0.09; inputs wheat 1x0.3363 = 0.34; x1.18 = 0.50 |
| OF-008 | Blue cloth strip | Dyer | Strip of blue cloth tied to a railing. | 1 | Dyeworks | 8 | 10A.5 cost-plus; input estimated (flag): Dyer 0.05h x 8/8 = 0.05; inputs CL-004 0.2x3.27804 = 0.66; x1.18 = 0.83 |
| OF-009 | Ink offering | Scrivener | Ink left at the Archive door. | 2 | Scrivener | 9 | 10A.5 cost-plus; input estimated (flag): Scrivener 0.1h x 9/8 = 0.11; inputs DT-008 0.3x2.27577 = 0.68; x1.18 = 0.94 |
| OF-010 | Pale chip | Mason | Stone chip from the first course of a building. | 2 | Mason's yard | 3 | 10A.5 cost-plus: Mason 0.1h x 9/8 = 0.11; inputs ST-003 0.2x0.9145 = 0.18; x1.18 = 0.35 |
| OF-011 | Bell knot | Ropewright | Knot tied at the bell for good luck. | 1 | Rope, ropewright | 3 | 10A.5 cost-plus; input estimated (flag): Ropewright 0.1h x 7/8 = 0.09; inputs rope 0.2x0.78175 = 0.16; x1.18 = 0.29 |
| OF-012 | Queen's wine cup | Brewer | Sweet wine poured for the Queen. | 5 | Court wine | 135 | 10A.5 cost-plus; input estimated (flag): Brewer 0.1h x 8/8 = 0.10; inputs FD-015 0.3x37.76 = 11.33; x1.18 = 13.49 |
