Interaction text for the player's house, drafted from Content Bible section 7 (v1.0, 26 Nov 2026). Each row is one line a developer can wire in. Triggers: prompt is the on-screen label, dawn, day and night pick the variant by in-game time, rare fires with low random chance, and flow rows are the divining pool readings.

## Items: prompt, time-of-day variants, rare discovery

| Item id | Trigger | Text |
| --- | --- | --- |
| HOUSE\_01 | prompt | Open door |
| HOUSE\_01 | dawn | Home, as much as anywhere on a cliff. The bolt is cold with dew. |
| HOUSE\_01 | day | Home, as much as anywhere on a cliff. Bread smell drifts out past the rope. |
| HOUSE\_01 | night | Home, as much as anywhere on a cliff. Someone has left a bowl of water on the sill. |
| HOUSE\_01 | rare | Behind the door, the river has already drawn the shape of your hand. |
| HOUSE\_02 | prompt | Warm hands |
| HOUSE\_02 | dawn | You warm your hands. The stone remembers every fire. Ash lies grey and cool, waiting for bread. |
| HOUSE\_02 | day | You warm your hands. The stone remembers every fire. A kettle hums over the coals. |
| HOUSE\_02 | night | You warm your hands. The stone remembers every fire. Embers settle in the shape of a river. |
| HOUSE\_02 | rare | Some nights the stone is warm before any fire has been lit. |
| HOUSE\_03 | prompt | Lie down |
| HOUSE\_03 | dawn | Rest until dawn, or until the river wakes you. Grey light on the ceiling, a cup of cold water. |
| HOUSE\_03 | day | Too bright for sleep. The sheets smell of rope and river salt. |
| HOUSE\_03 | night | You sleep. Somewhere below, the water turns over once. |
| HOUSE\_03 | rare | Your name is written on the pillow in wet ink, and you do not remember writing it. |
| HOUSE\_04 | prompt | Sit and write |
| HOUSE\_04 | dawn | A blank page, an inkpot, a window on the gorge. The ink is still warm from the night. |
| HOUSE\_04 | day | The gorge glares at noon. Your pen scratches like a gull on stone. |
| HOUSE\_04 | night | Lamp oil, a dry nib, and the river below, reading itself aloud. |
| HOUSE\_04 | rare | The page is already full of your handwriting, written in a language you have not yet learned. |
| HOUSE\_05 | prompt | Read the Archive |
| HOUSE\_05 | dawn | Readings from the Archive, copied by someone with beautiful handwriting. The first page still smells of river damp. |
| HOUSE\_05 | day | Readings from the Archive, copied by someone with beautiful handwriting. Someone has underlined the word \"rain\" twice. |
| HOUSE\_05 | night | Readings from the Archive, copied by someone with beautiful handwriting. The lamp is lit, though no one is here to read. |
| HOUSE\_05 | rare | Tucked behind the spines is a reading dated next spring, in handwriting that looks like yours. |
| HOUSE\_06 | prompt | Sit at the table |
| HOUSE\_06 | dawn | Bread, cheese, and a view of other people's roofs. The bread is still warm from the oven below. |
| HOUSE\_06 | day | Bread, cheese, and a view of other people's roofs. Someone has left a cup of river water, still rippling. |
| HOUSE\_06 | night | Bread, cheese, and a view of other people's roofs. Lamps go out one by one, and the table is set for four. |
| HOUSE\_06 | rare | Under the cheese board, a breadcrumb has been arranged to point toward the river. |
| HOUSE\_07 | prompt | Sit by window |
| HOUSE\_07 | dawn | The whole city, and all of it a little crooked. Mist lies on the river, pale as unrisen bread. |
| HOUSE\_07 | day | Gulls ride the wind past the washing lines. Still crooked, still yours to look at. |
| HOUSE\_07 | night | Lamps burn along the stone steps below. The river holds more of them than anyone lit. |
| HOUSE\_07 | rare | Some mornings the river below has already read your face and is waiting to tell you what it saw. |
| HOUSE\_08 | prompt | Open wardrobe |
| HOUSE\_08 | dawn | Class garb for every occasion, and one very sensible cloak. Wet wool smells of rope and river. |
| HOUSE\_08 | day | Hooks sway a little, as if someone just left. The cloak is always the one on top. |
| HOUSE\_08 | night | Something in the wardrobe is still warm. The grey cloak is damp at the hem. |
| HOUSE\_08 | rare | Behind the coats hangs a second cloak, folded wet, its hood still tilted toward the door. |
| HOUSE\_09 | prompt | Inspect lantern |
| HOUSE\_09 | dawn | The wick is still warm from the night. Enough to read the river by. |
| HOUSE\_09 | day | Soot on the glass. The keeper trims it at noon, before the bread. |
| HOUSE\_09 | night | Lit all night. Down the cliff, someone is always reading the river. |
| HOUSE\_09 | rare | Under the soot, someone has etched the river's level for tomorrow, in small neat marks. |
| HOUSE\_10 | prompt | Examine rug |
| HOUSE\_10 | dawn | Dew on the threads. The pattern has moved toward the door overnight. |
| HOUSE\_10 | day | Wet footprints cross the pattern. The river has already dried around them. |
| HOUSE\_10 | night | Dark wool, cool underfoot. The lines all point uphill tonight. |
| HOUSE\_10 | rare | Stitched into one corner is a figure standing in the water, its face turned toward your door. |
| HOUSE\_11 | prompt | Lower basket |
| HOUSE\_11 | dawn | Lowers a basket to the lower path. The rope is still wet with dew. |
| HOUSE\_11 | day | Basket goes down the cliff. Someone below has already left a loaf in it. |
| HOUSE\_11 | night | The rope creaks once in the dark. The basket is heavier than it was. |
| HOUSE\_11 | rare | The basket comes back up with a folded note in river-blue ink, and the handwriting is your own. |
| HOUSE\_12 | prompt | Wash hands |
| HOUSE\_12 | dawn | Cold, clear, and not yet read. Steam lifts off the surface like breath. |
| HOUSE\_12 | day | Cold water, clear as glass. Your face sits a little wobbly in it. |
| HOUSE\_12 | night | The basin is still. A candle floats in it, though no one lit one. |
| HOUSE\_12 | rare | Press a palm to the water and it pushes back, as if it read you first. |

## Divining pool (HOUSE\_13): prompt and flow readings

Base text: "The water is Still, or Steady, or Swift, or Torrent. It tells you which, then it tells you why." Each vision is 4 to 6 sentences. The weaker reading is the faint version for a weak flow.

| Item id | Trigger | Text |
| --- | --- | --- |
| HOUSE\_13 | prompt | Read the pool |
| HOUSE\_13 | flow Still | The water lies flat as slate. Nothing in it moves, not even your face in the reflection. In the next room the bread goes soft on the sill, and still the pool does not stir. Stillness is not empty, it is held. Who in this house has stopped breathing long enough to hear it? |
| HOUSE\_13 | flow Still, weaker | The water looks almost flat, though a leaf may have crossed it, or it may not. |
| HOUSE\_13 | flow Steady | The water runs, but only just, the way a rope pays out through a patient hand. Each ripple arrives on time and leaves on time. The stones at the bottom show through, the same at morning as at night. Steady water keeps its word. Count three ripples from the lip of the pool, and tell the water what you carried up the cliff. |
| HOUSE\_13 | flow Steady, weaker | The water seems to move evenly, though it may only be the light moving on it. |
| HOUSE\_13 | flow Swift | The water runs quick and bright, like a hand pulling rope through a fist. It does not spill, but it does not wait either. Under the surface the stones of the old weir are still there, and the current leans around each one as if it knows their names. Someone upriver has dropped a loaf in, and you can watch it race the bridge and lose by a finger's width. Say aloud what you would carry across before the dark. |
| HOUSE\_13 | flow Swift, weaker | Something below is hurrying, though it may be the river and it may only be your own pulse. |
| HOUSE\_13 | flow Torrent | The water is not moving now, it is falling, pouring white over the lip of the old stone. You feel the roar in your teeth before you hear it. Someone has tied a rope to the iron ring on the bank, and the river is working the knots loose one by one. Below the bridge the bread-boats are turning back, and the bakers are shutting their shutters early. Stand back from the edge and count three breaths, then ask the roar what it is trying to wash away. |
| HOUSE\_13 | flow Torrent, weaker | The water seems to be running hard somewhere below, though the sound may only be wind in the pipes. |

## Ambient house sounds (subtitles)

| Item id | Trigger | Text |
| --- | --- | --- |
| AMB\_01 | idle, night | \[A floorboard creaks under no weight.\] |
| AMB\_02 | idle, any | \[The candle flame leans, then stands straight again.\] |
| AMB\_03 | idle, dusk | \[A bell rings far off, across the water.\] |
| AMB\_04 | idle, any | \[Under the floor, the river turns over in its sleep.\] |
| AMB\_05 | wind, storm | \[Wind worries the shutters, one latch at a time.\] |
| AMB\_06 | idle, night | \[A dog barks somewhere down the cliff, then stops.\] |
| AMB\_07 | player on stair | \[Footsteps climb the stair. Yours, or almost yours.\] |
| AMB\_08 | idle, rain | \[A drip falls into the basin. Then another, slower.\] |
| AMB\_09 | idle, any | \[A tile settles in the roof with a small wooden sigh.\] |
| AMB\_10 | idle, late night | \[Beneath the boards, something almost hums a word. Not quite yours.\] |
