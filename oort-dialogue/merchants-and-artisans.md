Draft game copy for the eight merchants and artisans of Oort. Follows the Content Bible voice: short lines, concrete nouns, townsfolk joke about the river's weather. Ready to wire in; ids are stable keys.

## How to wire this

- <b>id</b>: unique key for the line. Use it as the dialogue key in code.
- <b>trigger</b>: when the line plays. Pick state-aware lines first, then idle chatter.
- <b>Idle lines</b> (talk\_01 to talk\_08): pick at random, never the same line twice in a row.
- <b>Greeting</b>: plays once when the player first comes within talking range.
- <b>Barks</b>: short ambient calls fired by world state (price, shortage, omen).
- <b>Reactions</b>: one per time of day, weather and flow step per merchant. Play on change of state.
- <b>Branches</b>: four branching exchanges. Each node has a speaker line and player reply options. Options marked end close the conversation.

## 1. Cast

| Name | id | Trade | Voice |
| --- | --- | --- | --- |
| Fenwick Dye | merch\_fenwick\_dye | Dyer, blue dye from the Ledge pool | Loud, cheerful, stained hands |
| Sabela Quickthread | merch\_sabela\_quickthread | Tailor, silver thread and class garb | Quick, precise, teasing |
| Garrow Cobbler | merch\_garrow\_cobbler | Cobbler, boots and rope soles | Slow, dry, sure |
| Moira Candlewick | merch\_moira\_candlewick | Chandler, Candlewick and Daughters | Warm, shrewd, gossipy |
| Jasper Brightbrass | merch\_jasper\_brightbrass | Brass-smith, bells and fittings | Proud, hot-tempered |
| Nym Glassblower | merch\_nym\_glassblower | Glassmaker, river glass | Dreamy, exact about small things |
| Odalys Spice-and-Salt | merch\_odalys\_spice\_and\_salt | Spicer and trader | Smooth, quick, always selling |
| Tobias Pottle | merch\_tobias\_pottle | Potter, jars and bowls | Patient, slow, honest to a fault |

## 2. Greetings

| id | Name | Trigger | Line |
| --- | --- | --- | --- |
| greet\_fenwick | Fenwick Dye | greet | Mind the vat, friend. It bites. Look at my hands: blue to the elbow, and I still can't say what colour the river is. |
| greet\_sabela | Sabela Quickthread | greet | You're standing on a seam, and I can see it from here. Come in before the wind finds it. |
| greet\_garrow | Garrow Cobbler | greet | Shoes first, then the rest of your troubles. Let me see the soles. |
| greet\_moira | Moira Candlewick | greet | Need light for the stairs? Good. The stairs are darker than they look, and so is everyone's temper. |
| greet\_jasper | Jasper Brightbrass | greet | Careful, the bell is still warm. I tuned it this morning and it has not forgiven me yet. |
| greet\_nym | Nym Glassblower | greet | Don't breathe on the glass. Ah, you didn't. Good. Most people do, and then it sulks. |
| greet\_odalys | Odalys Spice-and-Salt | greet | Ah, a customer with ears! Come, come. |
| greet\_tobias | Tobias Pottle | greet | Set your feet down slowly. The jars are heavier than they look, and the floor is older. |

## 3. Idle talk lines (8 per merchant)

| id | Name | Trigger | Line |
| --- | --- | --- | --- |
| fenwick\_talk\_01 | Fenwick Dye | idle | Blue from the Ledge pool, and nothing else in this town comes out so bright. Don't ask how long it takes. |
| fenwick\_talk\_02 | Fenwick Dye | idle | Dye is the only thing that stays where you put it. My wife says I talk about it too much. She's right. |
| fenwick\_talk\_03 | Fenwick Dye | idle | The river gets into everything. Yesterday my cloth came out green. Today it's blue, and nobody can say why. |
| fenwick\_talk\_04 | Fenwick Dye | idle | Eight vats, one fire, and two lads who think it's a party. Keep your cloak away from the steam. |
| fenwick\_talk\_05 | Fenwick Dye | idle | Some folk say blue is a sad colour. Those folk have never seen a Torrent sky. |
| fenwick\_talk\_06 | Fenwick Dye | idle | I dyed a banner for the Wardens once. They sent it back. Said it looked too happy to fly over a gate. |
| fenwick\_talk\_07 | Fenwick Dye | idle | Stone is up, wool is down, and I am the only man who is cheerful about it. Someone has to be. |
| fenwick\_talk\_08 | Fenwick Dye | idle | Mind the step to the vats. Last week a builder walked in up to the knees and came out the colour of a plum. |
| sabela\_talk\_01 | Sabela Quickthread | idle | Silver thread is dear this season. Nobody wants a plain hem anymore, and I'm not complaining. |
| sabela\_talk\_02 | Sabela Quickthread | idle | Class garb takes three fittings. One for the body, one for the rank, and one because the wearer changed their mind. |
| sabela\_talk\_03 | Sabela Quickthread | idle | You have shoulders that want a cloak. I can tell without measuring. Mostly. |
| sabela\_talk\_04 | Sabela Quickthread | idle | The Wardens want grey wool and no fuss. The Court wants gold and a fuss. I do both and charge for the fuss. |
| sabela\_talk\_05 | Sabela Quickthread | idle | Every seam tells a story. Most of mine say hurry, but do it right. |
| sabela\_talk\_06 | Sabela Quickthread | idle | I sewed a hood that the Queen wore to a court sitting. She did not thank me. She did not need to. |
| sabela\_talk\_07 | Sabela Quickthread | idle | If you ever need a cloak for the cliffs, get one with a hood that buttons. The wind here does not ask permission. |
| sabela\_talk\_08 | Sabela Quickthread | idle | Keep your hands off the spools. They're wound tight, and so is my patience. |
| garrow\_talk\_01 | Garrow Cobbler | idle | Good boots are a promise you make to the stairs. Break it and the stairs will collect. |
| garrow\_talk\_02 | Garrow Cobbler | idle | I have resoled the same pair for an alderman three times. He still thinks I'm robbing him. |
| garrow\_talk\_03 | Garrow Cobbler | idle | Rope soles for the cliff, leather for the Court. Anyone who mixes them is fooling himself. |
| garrow\_talk\_04 | Garrow Cobbler | idle | The third landing is wet, and the stone is slicker than an eel. Walk slow, heels in. |
| garrow\_talk\_05 | Garrow Cobbler | idle | My awl has outlived two carts and one wife. It is the only thing in Oort I trust. |
| garrow\_talk\_06 | Garrow Cobbler | idle | I hear the bakery's open. Good. Bread-hungry shoes don't walk far. |
| garrow\_talk\_07 | Garrow Cobbler | idle | A cobbler hears everyone's footsteps. I know who is in a hurry, who is in love, and who is lying about both. |
| garrow\_talk\_08 | Garrow Cobbler | idle | Sit, show me the heel. Ah, you've been walking the dark side of the path. Everybody does. |
| moira\_talk\_01 | Moira Candlewick | idle | Tallow is cheap when the cows are fat and dear when the river sulks. The river has sulked since spring. |
| moira\_talk\_02 | Moira Candlewick | idle | Wax for the readers, tallow for the rest. Nobody wants to read by tallow, but everyone can afford it. |
| moira\_talk\_03 | Moira Candlewick | idle | I keep a lamp lit all day. Not for the light. For the story. Whoever comes in with a lamp has a tale. |
| moira\_talk\_04 | Moira Candlewick | idle | My daughters keep the shop. I keep the gossip. The gossip keeps us both fed. |
| moira\_talk\_05 | Moira Candlewick | idle | Oil in the morning, candles at dusk, prayer-beads whenever anyone sounds nervous. It is a simple trade. |
| moira\_talk\_06 | Moira Candlewick | idle | The bakery's sold out again? Then they'll be wanting a lamp to find the bread by. |
| moira\_talk\_07 | Moira Candlewick | idle | Keep your flame away from the drying racks. I lost a whole shelf to a lad who wanted to see better. |
| moira\_talk\_08 | Moira Candlewick | idle | People come in asking about the river. I tell them I only sell light. It usually makes them braver. |
| jasper\_talk\_01 | Jasper Brightbrass | idle | Brass bends for a good reason and breaks for a bad one. Most of my customers are the bad reason. |
| jasper\_talk\_02 | Jasper Brightbrass | idle | I cast the Gauge Pillar's second bell. It sounded flat for a month. Then the river rose and everyone forgave it. |
| jasper\_talk\_03 | Jasper Brightbrass | idle | Hinges, hasps and bells. Give me a week and a fire and you'll have all three, and a complaint about the fire. |
| jasper\_talk\_04 | Jasper Brightbrass | idle | Brass is what you get when you ask copper to be a little more patient. It rarely is. |
| jasper\_talk\_05 | Jasper Brightbrass | idle | I don't do silver, I don't do gold, and I don't do lies. Brass is honest, and it shows its scratches. |
| jasper\_talk\_06 | Jasper Brightbrass | idle | A Torrent makes the bell sing and the hinges rust. Every mood has its price. |
| jasper\_talk\_07 | Jasper Brightbrass | idle | I'll sell you a fitting now, but I want the old one back. Don't ask why. It's a matter of pride. |
| jasper\_talk\_08 | Jasper Brightbrass | idle | Stand clear of the forge. It doesn't know you, and I don't know you yet either. |
| nym\_talk\_01 | Nym Glassblower | idle | River glass takes the light and keeps the colour of whatever went through it. Like a good story. |
| nym\_talk\_02 | Nym Glassblower | idle | I blow a bead every dawn, and the river tells me where the colour goes. Not always right, never boring. |
| nym\_talk\_03 | Nym Glassblower | idle | Careful with that flask. It has been lonely a long time and likes a warm hand. |
| nym\_talk\_04 | Nym Glassblower | idle | The kiln needs wood, and the wood is still on the cart. So am I, by the look of this street. |
| nym\_talk\_05 | Nym Glassblower | idle | Still water makes clear glass. Swift water makes green. Torrent makes me sweep up in a hurry. |
| nym\_talk\_06 | Nym Glassblower | idle | I see the cave-lights in every bead. Diviners call that a gift. Mostly it's a headache. |
| nym\_talk\_07 | Nym Glassblower | idle | Don't tap the glass. It sings when it's happy and screams when it's cold, and it is always one or the other. |
| nym\_talk\_08 | Nym Glassblower | idle | A bead for your thoughts? No. A bead for your pocket. Thoughts are free on this cliff. |
| odalys\_talk\_01 | Odalys Spice-and-Salt | idle | Silks, salts and secondhand prophecy. Prices change with the water. |
| odalys\_talk\_02 | Odalys Spice-and-Salt | idle | Pepper from over the ridge, salt from the flats, and a cinnamon nobody can name. Buy two, I'll tell you the story free. |
| odalys\_talk\_03 | Odalys Spice-and-Salt | idle | I don't haggle. I negotiate. Haggling is for people who want to be liked. |
| odalys\_talk\_04 | Odalys Spice-and-Salt | idle | Salt keeps the bread honest. Spice makes the bread worth eating. Bread keeps the Queen happy. Simple. |
| odalys\_talk\_05 | Odalys Spice-and-Salt | idle | I have a jar said to have belonged to a seer. I'll sell it at a fair price. It is still a jar. |
| odalys\_talk\_06 | Odalys Spice-and-Salt | idle | The Queen's cooks buy from me in the morning and the market in the afternoon, then complain about both. |
| odalys\_talk\_07 | Odalys Spice-and-Salt | idle | Drink something while you wait. I'm not pushing it. I'm simply noticing your throat. |
| odalys\_talk\_08 | Odalys Spice-and-Salt | idle | You look like someone who needs saffron. Everyone looks like that when the river is Swift. |
| tobias\_talk\_01 | Tobias Pottle | idle | Clay from the lower terraces. It gives, then holds. Like most decent people. |
| tobias\_talk\_02 | Tobias Pottle | idle | I make jars that outlast their owners. Some of my bowls are older than the stair they sit on. |
| tobias\_talk\_03 | Tobias Pottle | idle | Take your time. A pot rushed is a pot cracked. I have cracked enough for three lives. |
| tobias\_talk\_04 | Tobias Pottle | idle | The kiln is hot and so is my temper. Keep back from the mouth. Thank you. |
| tobias\_talk\_05 | Tobias Pottle | idle | I have been potting for thirty years and the river has never once been on time. I forgive it. |
| tobias\_talk\_06 | Tobias Pottle | idle | A plain bowl costs a penny. A glazed one costs a penny and an apology. |
| tobias\_talk\_07 | Tobias Pottle | idle | The clay pit is past the windmill. Mind the mud on the path. It belongs to the pit now. |
| tobias\_talk\_08 | Tobias Pottle | idle | Lift with the knees, not the pride. Jars are heavy when they're full of oil. |

## 4. Barks (8, one per merchant, covering haggling, shortage, prices and omens)

| id | Name | Trigger | Line |
| --- | --- | --- | --- |
| bark\_haggle\_odalys | Odalys Spice-and-Salt | player haggles down | Half for you. For anyone else, whole and with a sigh. |
| bark\_stone\_tobias | Tobias Pottle | stone shortage | No stone on the cart? Then the kiln waits, and so do I. |
| bark\_timber\_garrow | Garrow Cobbler | timber shortage | No timber, no crates, no boots shipped. I'll carry them myself if I must. |
| bark\_price\_up\_moira | Moira Candlewick | tallow or oil price rises | Tallow up a penny. Blame the river, not me. |
| bark\_price\_down\_fenwick | Fenwick Dye | blue dye price falls | Blue's down a shade. Quick, before the water changes its mind. |
| bark\_omen\_swift\_sabela | Sabela Quickthread | omen: Swift | The Swift water's up, and silk's up with it. Buy now or regret it later. |
| bark\_omen\_still\_nym | Nym Glassblower | omen: Still | Still day. Nobody buys glass, and the glass is too quiet to complain. |
| bark\_omen\_torrent\_jasper | Jasper Brightbrass | omen: Torrent | Torrent! Everyone wants bells and nobody wants to pay for them. |

## 5. Reactions: time of day, weather, flow step

| id | Name | Trigger | Line |
| --- | --- | --- | --- |
| react\_time\_dawn\_nym | Nym Glassblower | time: dawn | The first light goes through the glass before anything else does. Look, here it comes. |
| react\_time\_day\_odalys | Odalys Spice-and-Salt | time: day | Market hour! Come buy before the sun gives you time to think. |
| react\_time\_dusk\_garrow | Garrow Cobbler | time: dusk | Dusk is when the boots get tired and the feet get loud. |
| react\_time\_night\_sabela | Sabela Quickthread | time: night | Lantern light is bad for thread. Come back when the sun can see my seams. |
| react\_time\_night\_jasper | Jasper Brightbrass | time: night | Night is the time to strike iron. The bells sing and the neighbours complain. |
| react\_time\_dusk\_tobias | Tobias Pottle | time: dusk | The kiln glows at dusk. It's the only part of my day that agrees with me. |
| react\_time\_day\_moira | Moira Candlewick | time: day | Midday is for buyers. The lamps sell best when the sun is busy elsewhere. |
| react\_time\_dawn\_fenwick | Fenwick Dye | time: dawn | Dawn dye is the best dye. The light hasn't been spoiled yet. |
| react\_weather\_clear\_garrow | Garrow Cobbler | weather: clear | Dry day, good leather day. Every boot wants sun before it's worn. |
| react\_weather\_rain\_moira | Moira Candlewick | weather: rain | Rain and tallow are enemies. Keep your dripping coat outside and I'll keep the candles dry. |
| react\_weather\_rain\_jasper | Jasper Brightbrass | weather: rain | Rain makes brass grumble and the bell go flat. I'll wait for the sun. |
| react\_weather\_rain\_fenwick | Fenwick Dye | weather: rain | Rain on the vats. The blue runs down the drain, and I say a small prayer for it. |
| react\_weather\_fog\_sabela | Sabela Quickthread | weather: fog | In fog the silk drinks the damp. I'll be sewing ghosts by midday. |
| react\_weather\_fog\_nym | Nym Glassblower | weather: fog | Fog clouds the glass in my head too. I'll blow slower today. |
| react\_weather\_clear\_odalys | Odalys Spice-and-Salt | weather: clear | Clear skies sell salt. Nothing spoils faster than a bad mood on a sunny day. |
| react\_weather\_clear\_tobias | Tobias Pottle | weather: clear | Dry clay cracks. Keep the jars in the shade, and keep me in the shade too. |
| react\_flow\_still\_fenwick | Fenwick Dye | flow: Still | Still water, still vats. Nothing runs, nothing spills. Lovely. |
| react\_flow\_steady\_sabela | Sabela Quickthread | flow: Steady | Steady water, steady needle. I like a day that behaves. |
| react\_flow\_swift\_garrow | Garrow Cobbler | flow: Swift | Swift water means more mud on the stairs. Mind your heels. |
| react\_flow\_torrent\_moira | Moira Candlewick | flow: Torrent | Torrent! Double the lamp oil, triple the beads, quadruple my mood. |
| react\_flow\_steady\_jasper | Jasper Brightbrass | flow: Steady | Steady water, steady hammer. The bell holds its note. |
| react\_flow\_swift\_nym | Nym Glassblower | flow: Swift | Swift water makes green glass and dropped flasks. Keep your hands warm. |
| react\_flow\_still\_odalys | Odalys Spice-and-Salt | flow: Still | Still day. Everyone wants advice and nobody wants to buy. |
| react\_flow\_torrent\_tobias | Tobias Pottle | flow: Torrent | The clay pit is flooding. Three days and the good mud will be gone. |

## 6. Branching exchanges (4)

### Branch A: The bargain (Odalys Spice-and-Salt)

Trigger: player stops at her stall with coin in hand.

| Node | Speaker line | Player option | Next |
| --- | --- | --- | --- |
| A1 | Pepper, salt, or the jar that once belonged to a seer. You choose, and I choose the price. | Show me the jar. | A2a |
| A1 |  | Just the pepper. | A2b |
| A1 |  | Leave. | end |
| A2a | The seer's jar. Empty as an apology. Twelve coin, and I'm sure you'll enjoy the company. | Twelve. Done. | end (sale) |
| A2a |  | Eight. | A3 |
| A3 | Ten, and a story. | Ten, and the story. | end (sale) |
| A3 |  | Keep your story. | end |
| A2b | Good. Pepper keeps the bread honest. Four coin. | Done. | end (sale) |
| A2b |  | Two. | A3b |
| A3b | Three, and you get the story. | Fine, three. | end (sale) |
| A3b |  | No. | end |

### Branch B: The commission (Jasper Brightbrass)

Trigger: player asks for a bell or a fitting made.

| Node | Speaker line | Player option | Next |
| --- | --- | --- | --- |
| B1 | A bell for your house? Brass, not tin. Tin lies in the wet. | What do you need? | B2a |
| B1 |  | Too dear. | B2b |
| B2a | Your hand in the fire first. I need to see you can hold still. | Gladly. | end (commission) |
| B2a |  | Not today. | end |
| B2b | Then carry a tin one and cry at the first Torrent. | Fine, brass. | end (commission) |
| B2b |  | Keep your bell. | end |

### Branch C: The lamp and the omen (Moira Candlewick)

Trigger: player asks what the river says, or asks for a lamp.

| Node | Speaker line | Player option | Next |
| --- | --- | --- | --- |
| C1 | You want the river's news or a lamp? On a Swift day, one costs the same as the other. | The river's news. | C2a |
| C1 |  | A lamp, please. | C2b |
| C2a | The Turning Current, they say. A change is near, so be ready to move. Lamp too? | Yes, a lamp. | end (sale) |
| C2a |  | Keep your news. | end |
| C2b | Oil or wax? Wax for readers, tallow for the rest. | Wax. | end (sale) |
| C2b |  | Tallow. I'm no reader. | end (sale) |

### Branch D: The fitting (Sabela Quickthread)

Trigger: player asks for class garb or a cloak.

| Node | Speaker line | Player option | Next |
| --- | --- | --- | --- |
| D1 | Stand still. You look like you've been in the gorge. | I was in the gorge. | D2a |
| D1 |  | Make me look like a Warden. | D2b |
| D2a | Then the cloak needs a hood that buttons. The wind here is rude. | Button it. | end (commission) |
| D2a |  | Plain is fine. | end |
| D2b | Grey wool, blue thread, and no fuss. Three fittings. | Agreed. | end (commission) |
| D2b |  | Too many fittings. | end |

## 7. Change log

- 26 Nov 2026: v1.0 drafted by Claude (Haiku 5.5) from the Content Bible v1.0 and the Game Bible. Merchant names and voice follow the Content Bible section 3 and 4.
