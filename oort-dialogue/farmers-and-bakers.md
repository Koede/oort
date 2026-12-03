Draft game copy for the farmers, millers and bakers of Oort. Written to the voice rules in the Content Bible: short lines, concrete nouns, workers who complain well, townsfolk who joke about the river's weather. Version 1.0, 26 Nov 2026.

How to wire this: each row has a stable id. Use the id as the key in code. Trigger names are the keys the game should fire. Lines are draft text and need no editing before the build.

## 1. Roster

| npc\_id | Name | Role | Where they stand | Temper |
| --- | --- | --- | --- | --- |
| FARM\_JORY | Jory Cartwheel | Farmer | Wheat strips below the Fourth Ledge | Plain, grumbles about the weather |
| FARM\_WENNA | Wenna Rope | Farmer | Flax and wheat plots above the windmill | Superstitious, reads omens in seed |
| MILL\_MARTA | Marta Millwheel | Miller | Windmill of the Fourth Ledge | Practical, proud of her sails |
| MILL\_ORRIN | Orrin Hod | Miller's hand | Sack hoist at the windmill | Cheerful, complains about sacks |
| BAKE\_DUNSTAN | Dunstan Flour | Baker | The Daily Loaf | Gruff, pretends not to care about bread |
| BAKE\_BESS | Bess Tallow | Oven hand | The Daily Loaf ovens | Warm, won't light an oven on a Still day |

## 2. Greetings

Played once when the player first comes within 4 metres. After that, idle talk replaces it for the rest of the session.

| id | npc\_id | trigger | line |
| --- | --- | --- | --- |
| GREET\_JORY | FARM\_JORY | first\_approach | "Mind the furrow edge. It's the only edge I haven't lost yet." |
| GREET\_WENNA | FARM\_WENNA | first\_approach | "Step soft on the rows. The seed is listening." |
| GREET\_MARTA | MILL\_MARTA | first\_approach | "Stand clear of the sails. They don't mean it, but they do it anyway." |
| GREET\_ORRIN | MILL\_ORRIN | first\_approach | "Hold that sack by the middle. The bottom's already split." |
| GREET\_DUNSTAN | BAKE\_DUNSTAN | first\_approach | "Shop's open before dawn. Shop's shut when the bread's gone. Don't ask which." |
| GREET\_BESS | BAKE\_BESS | first\_approach | "Close that door, the oven's sulking and so am I." |

## 3. Talk lines (idle chatter)

Played at random when the player stays nearby. Never repeat the same line twice in a row.

| id | npc\_id | trigger | line |
| --- | --- | --- | --- |
| TALK\_JORY\_01 | FARM\_JORY | idle | "Wheat wants rain. The river wants to be left alone. Somebody is always disappointed." |
| TALK\_JORY\_02 | FARM\_JORY | idle | "Forty rows, and I have counted every one twice. Forty. Again." |
| TALK\_JORY\_03 | FARM\_JORY | idle | "Sun's out. Enjoy it. It has been stolen from us twice this week." |
| TALK\_JORY\_04 | FARM\_JORY | idle | "Walk the path, not the furrows. The wheat has enough to worry about." |
| TALK\_JORY\_05 | FARM\_JORY | idle | "I plant by the sound of the water. My father did, and he was never wrong about frost." |
| TALK\_JORY\_06 | FARM\_JORY | idle | "Harvest is when everyone remembers they know me. Come back at harvest." |
| TALK\_JORY\_07 | FARM\_JORY | idle | "They say the Queen's hands are soft. I have never seen them. I have seen her gloves." |
| TALK\_JORY\_08 | FARM\_JORY | idle | "My knees say Torrent. My knees were only wrong once, the spring of the cracked pot." |
| TALK\_WENNA\_01 | FARM\_WENNA | idle | "I talk to the seed. It does not answer, but it does not argue either. Better than most." |
| TALK\_WENNA\_02 | FARM\_WENNA | idle | "Flax for rope, wheat for bread. Rope is harder to eat, but it holds the bread up." |
| TALK\_WENNA\_03 | FARM\_WENNA | idle | "The rain started before I finished saying it would not. Remember that, if you're ever asked." |
| TALK\_WENNA\_04 | FARM\_WENNA | idle | "Never plant on a Torrent morning. The ground has opinions and it keeps them." |
| TALK\_WENNA\_05 | FARM\_WENNA | idle | "You have a face that's been read before. Don't worry, most have." |
| TALK\_WENNA\_06 | FARM\_WENNA | idle | "Mind the pale stalk in row nine. It has bad news in it. I'm not sure what." |
| TALK\_WENNA\_07 | FARM\_WENNA | idle | "The river tells the diviners and the diviners tell me. The wheat hears last. Always." |
| TALK\_WENNA\_08 | FARM\_WENNA | idle | "Tie your boots tight near the water. The rope knows what it's for." |
| TALK\_MARTA\_01 | MILL\_MARTA | idle | "Wind's a liar, and the sails are its honest friends. I trust the sails." |
| TALK\_MARTA\_02 | MILL\_MARTA | idle | "Four ledges of stone and one good pair of hands. The hands are mine." |
| TALK\_MARTA\_03 | MILL\_MARTA | idle | "Wheat in at the top, flour out at the bottom. Nobody believes me when I say it's that simple." |
| TALK\_MARTA\_04 | MILL\_MARTA | idle | "The grinding stone has a crack. We all know. We agree not to mention it." |
| TALK\_MARTA\_05 | MILL\_MARTA | idle | "Every sail needs a second pair of eyes. Mine are Orrin's, and he's always looking at lunch." |
| TALK\_MARTA\_06 | MILL\_MARTA | idle | "The windmill is older than the bakery. The bakery never lets me forget it." |
| TALK\_MARTA\_07 | MILL\_MARTA | idle | "You want a clean sack? Stand upwind. Flour's the only thing in Oort that goes where it likes." |
| TALK\_MARTA\_08 | MILL\_MARTA | idle | "Ask me for flour and I'll tell you the price. Ask me for the weather and I'll tell you the wind's opinion." |
| TALK\_ORRIN\_01 | MILL\_ORRIN | idle | "Forty sacks before noon, and every one of them weighs more than the one before." |
| TALK\_ORRIN\_02 | MILL\_ORRIN | idle | "The hoist squeaks. It's not broken. It just wants you to know it's working." |
| TALK\_ORRIN\_03 | MILL\_ORRIN | idle | "I carry flour up, and the bakers eat it down. It's a very neat arrangement, if you're not me." |
| TALK\_ORRIN\_04 | MILL\_ORRIN | idle | "You look like someone who can lift. Be a friend and lift." |
| TALK\_ORRIN\_05 | MILL\_ORRIN | idle | "The rope on this hoist has seen two Torrents. It is not frightened of a third." |
| TALK\_ORRIN\_06 | MILL\_ORRIN | idle | "Don't stand under the sack. Trust me, don't. I learned that the hard way and the hard way learned me back." |
| TALK\_ORRIN\_07 | MILL\_ORRIN | idle | "Rain on flour makes paste. Paste makes a poor bread and a poor mood." |
| TALK\_ORRIN\_08 | MILL\_ORRIN | idle | "Marta says the sails are a sign of good fortune. I say they are a sign of a cold afternoon." |
| TALK\_DUNSTAN\_01 | BAKE\_DUNSTAN | idle | "Bread's the only thing that gets up earlier than me, and it doesn't complain about it." |
| TALK\_DUNSTAN\_02 | BAKE\_DUNSTAN | idle | "Four ovens, one shovel, and a wife who'd rather be tallow-dipping. Life is simple." |
| TALK\_DUNSTAN\_03 | BAKE\_DUNSTAN | idle | "Crust is a promise. Soft inside is a lie that everyone enjoys." |
| TALK\_DUNSTAN\_04 | BAKE\_DUNSTAN | idle | "Don't ask me the price. Ask me again in the morning. It'll be different, same as the river." |
| TALK\_DUNSTAN\_05 | BAKE\_DUNSTAN | idle | "The oven's hot before the sun. The sun is late. Everyone is late but the oven." |
| TALK\_DUNSTAN\_06 | BAKE\_DUNSTAN | idle | "You can sit by the oven if you keep your hands off the peel." |
| TALK\_DUNSTAN\_07 | BAKE\_DUNSTAN | idle | "Loaves for the Queen's kitchen go out first. Loaves for everyone else go out when they go out." |
| TALK\_DUNSTAN\_08 | BAKE\_DUNSTAN | idle | "Flour goes in, bread comes out, and somewhere in the middle an argument gets settled." |
| TALK\_BESS\_01 | BAKE\_BESS | idle | "The oven does better when it's spoken to. I speak to it in whispers." |
| TALK\_BESS\_02 | BAKE\_BESS | idle | "Sweep the ash before the river rises. The river hates a dirty hearth." |
| TALK\_BESS\_03 | BAKE\_BESS | idle | "Warm hands, warm bread. Cold hands, we sell the crusts." |
| TALK\_BESS\_04 | BAKE\_BESS | idle | "A Still day bakes slow. You can taste the patience in it." |
| TALK\_BESS\_05 | BAKE\_BESS | idle | "Don't whistle near the oven. My mother said so, and she was right about most things." |
| TALK\_BESS\_06 | BAKE\_BESS | idle | "Tallow for the candles, flour for the loaves. I keep my wax and my dough apart. Mostly." |
| TALK\_BESS\_07 | BAKE\_BESS | idle | "You smell of rain. Sit down and dry out before you tell me about the river." |
| TALK\_BESS\_08 | BAKE\_BESS | idle | "The Daily Loaf is open before dawn. That's a promise, and I keep it with my back." |

## 4. Branching exchanges

Four exchanges in total, one per pair of trades. Player options are choices. Each choice goes to the next id. END means the branch closes.

| exchange\_id | step | speaker | text | next |
| --- | --- | --- | --- | --- |
| EXCH\_WHEAT\_LATE | 1 | FARM\_JORY | "The wheat is a week behind, and the river has not helped." | 2 |
| EXCH\_WHEAT\_LATE | 2a (choice: "What has the river got to do with wheat?") | FARM\_JORY | "Everything, friend. Wet ground, slow stalks." | END |
| EXCH\_WHEAT\_LATE | 2b (choice: "Can I help bring it in?") | FARM\_JORY | "Row four needs cutting. Take the sickle and mind the rope." | sets flag helped\_harvest, END |
| EXCH\_WHEAT\_LATE | 2c (choice: "Is it an omen?") | FARM\_JORY | "Ask the Seer. I only grow the stuff." | END |
| EXCH\_SEED\_BLESSING | 1 | FARM\_WENNA | "Will you bless the seed before you walk the rows?" | 2 |
| EXCH\_SEED\_BLESSING | 2a (choice: "Yes, what is the blessing?") | FARM\_WENNA | "Touch the furrow and say steady three times. If the water answers, you are blessed." | END |
| EXCH\_SEED\_BLESSING | 2b (choice: "I do not believe in that.") | FARM\_WENNA | "Good. Then the seed will not mind either." | END |
| EXCH\_SEED\_BLESSING | 2c (choice: "Which flow is it today?") | FARM\_WENNA | "Read the gauge bell yourself. It tells everyone, and I like to hear it first." | END |
| EXCH\_GRAIN\_FOR\_FLOUR | 1 | MILL\_MARTA | "Wheat in, flour out. Bring me the sacks and I will grind them." | 2 |
| EXCH\_GRAIN\_FOR\_FLOUR | 2a (choice: "How long does grinding take?") | MILL\_MARTA | "Till the sails turn three times. Less if the wind is kind." | END |
| EXCH\_GRAIN\_FOR\_FLOUR | 2b (choice: "Why has the mill stopped?") | MILL\_MARTA | "The wind dropped, or the gears are sulking. Both are common." | END |
| EXCH\_GRAIN\_FOR\_FLOUR | 2c (choice: "Will there be bread tomorrow?") | MILL\_MARTA | "If the sails turn and the baker is up before the bell." | END |
| EXCH\_LOAVES\_BEFORE\_DAWN | 1 | BAKE\_DUNSTAN | "Bread is short today. I can give you a heel of yesterday's, or I can give you a lie." | 2 |
| EXCH\_LOAVES\_BEFORE\_DAWN | 2a (choice: "Give me the heel.") | BAKE\_DUNSTAN | "Honest bread. Dry, but honest." | END |
| EXCH\_LOAVES\_BEFORE\_DAWN | 2b (choice: "What is the lie?") | BAKE\_DUNSTAN | "Tomorrow's loaves, with extra salt, at today's price." | END |
| EXCH\_LOAVES\_BEFORE\_DAWN | 2c (choice: "Why is bread short?") | BAKE\_DUNSTAN | "The windmill sails are stuck, and hungry people do not wait for breakfast." | END |

## 5. Barks (short ambient lines)

One line, played when the player walks within 10 metres and the npc is not in a conversation. Barks cover harvest, windmill, bread, hunger in the city, and omens that affect crops. Each npc has 8.

| id | npc\_id | trigger | line |
| --- | --- | --- | --- |
| BARK\_JORY\_01 | FARM\_JORY | harvest | "Scythe's sharp. Hands aren't." |
| BARK\_JORY\_02 | FARM\_JORY | harvest | "Wheat's up to the knee. Come back when it's up to the waist." |
| BARK\_JORY\_03 | FARM\_JORY | omen\_crops | "The Held Breath. Nothing moves in the field today, not even the crows." |
| BARK\_JORY\_04 | FARM\_JORY | omen\_crops | "Swift Water. The stalks lean over like they've heard bad news." |
| BARK\_JORY\_05 | FARM\_JORY | hunger | "Half the village is at the bakery door before dawn. The other half is eating the door." |
| BARK\_JORY\_06 | FARM\_JORY | windmill | "Sails are turning. Thank the wind for me, I'm too busy thanking the rain." |
| BARK\_JORY\_07 | FARM\_JORY | bread | "Bread's short. Keep the seed dry, friend, it's all we have left to hope with." |
| BARK\_JORY\_08 | FARM\_JORY | harvest | "A good wheat year is a better omen than any reading I've been given." |
| BARK\_WENNA\_01 | FARM\_WENNA | harvest | "Pull the flax gently. It holds more than you think." |
| BARK\_WENNA\_02 | FARM\_WENNA | omen\_crops | "Steady water, steady stalk. Good sign for the rows." |
| BARK\_WENNA\_03 | FARM\_WENNA | omen\_crops | "The Roar Below. The wheat has bowed, and I am not the only one who saw it." |
| BARK\_WENNA\_04 | FARM\_WENNA | hunger | "Every child in the lower streets is counting loaves. I counted them too." |
| BARK\_WENNA\_05 | FARM\_WENNA | windmill | "The windmill's cranking. I hear it through the wheat, like a patient cough." |
| BARK\_WENNA\_06 | FARM\_WENNA | bread | "Flax for rope and wheat for bread. You can't eat rope, but you can hang a loaf with it." |
| BARK\_WENNA\_07 | FARM\_WENNA | harvest | "The seed is in. Now we wait, which is the hard part." |
| BARK\_WENNA\_08 | FARM\_WENNA | omen\_crops | "The Patient Wheel. Round it goes, and the wheat goes with it. Good for patience." |
| BARK\_MARTA\_01 | MILL\_MARTA | windmill | "Sails are up. Don't ask me to slow them down, they'd only argue." |
| BARK\_MARTA\_02 | MILL\_MARTA | windmill | "Gears need grease. Grease needs time. Time needs bread. We are all in a circle." |
| BARK\_MARTA\_03 | MILL\_MARTA | bread | "Flour's down to the last sack. Tell the baker to stop asking me for miracles." |
| BARK\_MARTA\_04 | MILL\_MARTA | hunger | "The city is hungry. The mill is hungry. I am only mildly hungry, which is a relief." |
| BARK\_MARTA\_05 | MILL\_MARTA | omen\_crops | "Torrent in the field. The wheat is wet to the root and won't stand straight this week." |
| BARK\_MARTA\_06 | MILL\_MARTA | harvest | "Bring the wheat to the top step, not the bottom. The sails do not climb stairs." |
| BARK\_MARTA\_07 | MILL\_MARTA | windmill | "A still wind is a sad wind. Our sails are sad this morning." |
| BARK\_MARTA\_08 | MILL\_MARTA | bread | "Loaves go to the bakery. Gossip goes to the tavern. I only grind." |
| BARK\_ORRIN\_01 | MILL\_ORRIN | windmill | "Hoist's squeaking. That means it's happy. Don't tell it otherwise." |
| BARK\_ORRIN\_02 | MILL\_ORRIN | hunger | "Sack, sack, sack. My arms have been sacks since breakfast." |
| BARK\_ORRIN\_03 | MILL\_ORRIN | bread | "Warm flour is a lovely smell. Cold flour is just dust with ambition." |
| BARK\_ORRIN\_04 | MILL\_ORRIN | omen\_crops | "The Even Hand over the mill. Work pays what it promised today." |
| BARK\_ORRIN\_05 | MILL\_ORRIN | harvest | "Wheat in the cart. Wheat in the sack. Wheat in my hair, somehow." |
| BARK\_ORRIN\_06 | MILL\_ORRIN | omen\_crops | "Loosened Rope. Check the hoist before you climb. The rope has been thinking." |
| BARK\_ORRIN\_07 | MILL\_ORRIN | hunger | "A child asked me for bread this morning. I gave her a sack to carry instead. She was thrilled." |
| BARK\_ORRIN\_08 | MILL\_ORRIN | windmill | "Marta is shouting at the sails again. The sails are ignoring her. Good sails." |
| BARK\_DUNSTAN\_01 | BAKE\_DUNSTAN | bread | "Loaves are out. Get one before the crust cools and starts lying about itself." |
| BARK\_DUNSTAN\_02 | BAKE\_DUNSTAN | hunger | "There is a queue down to the Cliff Gate. Nobody in it is happy, and I cannot blame them." |
| BARK\_DUNSTAN\_03 | BAKE\_DUNSTAN | bread | "Today's loaves are small. Tomorrow's will be smaller. Don't look at me like that." |
| BARK\_DUNSTAN\_04 | BAKE\_DUNSTAN | omen\_crops | "Crown of Foam. Power shifts, the stalks lean. I'll bake something sturdy." |
| BARK\_DUNSTAN\_05 | BAKE\_DUNSTAN | windmill | "No flour from the windmill this morning. We baked from the sack under the bench. Don't tell the Queen." |
| BARK\_DUNSTAN\_06 | BAKE\_DUNSTAN | hunger | "A starving man can wait for bread, but not for the second loaf he was promised." |
| BARK\_DUNSTAN\_07 | BAKE\_DUNSTAN | bread | "Honey crust today. Nobody asked for honey. I put it on anyway. Eat it." |
| BARK\_DUNSTAN\_08 | BAKE\_DUNSTAN | omen\_crops | "The Turning Current. I can hear the wheat talking from here. It sounds worried." |
| BARK\_BESS\_01 | BAKE\_BESS | bread | "Oven's warm. Don't open the door, the loaves will sulk." |
| BARK\_BESS\_02 | BAKE\_BESS | hunger | "Tallow for the candles, flour for the bread, and nothing for the hungry but a sorry look." |
| BARK\_BESS\_03 | BAKE\_BESS | windmill | "I can smell the windmill from here. It smells of dust and good intentions." |
| BARK\_BESS\_04 | BAKE\_BESS | omen\_crops | "Bread and Lamp. A table set, a wick trimmed. Good for the ovens today." |
| BARK\_BESS\_05 | BAKE\_BESS | harvest | "The harvest is in and the bread is almost out. Rhythm is a funny thing." |
| BARK\_BESS\_06 | BAKE\_BESS | bread | "Crusts for the poor, loaves for the rest. I am not proud of this sentence." |
| BARK\_BESS\_07 | BAKE\_BESS | hunger | "The city has a hungry face this week. Bring it a loaf and it may smile." |
| BARK\_BESS\_08 | BAKE\_BESS | omen\_crops | "The Mirror Pool shows nothing for the wheat today. Make of that what you will. I made bread." |

## 6. Reactions (time, weather and flow step)

Played when the trigger changes and the npc is in view. Pick one matching line. Flow steps are Still, Steady, Swift and Torrent, as in the Content Bible.

| id | npc\_id | trigger | line |
| --- | --- | --- | --- |
| REACT\_JORY\_DAWN | FARM\_JORY | time\_dawn | "Dawn. The wheat is wet and so am I. Good morning anyway." |
| REACT\_JORY\_DAY | FARM\_JORY | time\_day | "Midday, and the field is finally warm enough to forgive us." |
| REACT\_JORY\_DUSK | FARM\_JORY | time\_dusk | "Dusk. Put the sickle down before it puts you down." |
| REACT\_JORY\_NIGHT | FARM\_JORY | time\_night | "Night. The stars are out and the wheat is pretending to sleep." |
| REACT\_JORY\_RAIN | FARM\_JORY | weather\_rain | "Rain again. I'm not complaining. I'm just wet, loudly." |
| REACT\_JORY\_FOG | FARM\_JORY | weather\_fog | "Fog over the rows. You can't see the wheat, and the wheat can't see you. Fair enough." |
| REACT\_JORY\_STILL | FARM\_JORY | flow\_still | "Still water. The field holds its breath with me." |
| REACT\_JORY\_STEADY | FARM\_JORY | flow\_steady | "Steady water, steady field. For once, the river is on my side." |
| REACT\_JORY\_SWIFT | FARM\_JORY | flow\_swift | "Swift today. Keep your boots on and your rows straight." |
| REACT\_JORY\_TORRENT | FARM\_JORY | flow\_torrent | "Torrent! The low rows are gone. Save what you can and save your knees." |
| REACT\_WENNA\_DAWN | FARM\_WENNA | time\_dawn | "Dawn. The seed wakes before I do. Rude of it." |
| REACT\_WENNA\_DAY | FARM\_WENNA | time\_day | "Midday. Good day for flax. The stalks like the sun." |
| REACT\_WENNA\_DUSK | FARM\_WENNA | time\_dusk | "Dusk. Say goodnight to the rows. They do listen." |
| REACT\_WENNA\_NIGHT | FARM\_WENNA | time\_night | "Night. Do not walk the furrows in the dark. The seed is sleeping and it is grumpy." |
| REACT\_WENNA\_RAIN | FARM\_WENNA | weather\_rain | "The rain came, as I said it would. Nobody believed me. Nobody ever does." |
| REACT\_WENNA\_FOG | FARM\_WENNA | weather\_fog | "Fog on the flax. The seed is hiding. Good for it." |
| REACT\_WENNA\_STILL | FARM\_WENNA | flow\_still | "Still water, still seed. The Held Breath is here. Wait." |
| REACT\_WENNA\_STEADY | FARM\_WENNA | flow\_steady | "Steady water, good seed. The blessing took." |
| REACT\_WENNA\_SWIFT | FARM\_WENNA | flow\_swift | "Swift water. Something is coming and the seed knows it. Tie the rows down." |
| REACT\_WENNA\_TORRENT | FARM\_WENNA | flow\_torrent | "Torrent. The Roar Below is loud today. The seed has gone under, and so have I." |
| REACT\_MARTA\_DAWN | MILL\_MARTA | time\_dawn | "Dawn. The sails are the first thing up in this town. Sails and me." |
| REACT\_MARTA\_DAY | MILL\_MARTA | time\_day | "Midday, and the wind is out to play. Let it." |
| REACT\_MARTA\_DUSK | MILL\_MARTA | time\_dusk | "Dusk. Stop the sails before the wind gets ideas." |
| REACT\_MARTA\_NIGHT | MILL\_MARTA | time\_night | "Night. Mill sleeps. I do not. I count sacks in my sleep." |
| REACT\_MARTA\_RAIN | MILL\_MARTA | weather\_rain | "Rain on the sails. They go slow. I go slower. We all mourn together." |
| REACT\_MARTA\_FOG | MILL\_MARTA | weather\_fog | "No wind in this fog. I hate that. The sails hate that too." |
| REACT\_MARTA\_STILL | MILL\_MARTA | flow\_still | "Still water and still air. The mill is sulking and so am I." |
| REACT\_MARTA\_STEADY | MILL\_MARTA | flow\_steady | "Steady water turns the wheel nicely. Steady wind does the rest." |
| REACT\_MARTA\_SWIFT | MILL\_MARTA | flow\_swift | "Swift water, fast sails. I may have to slow things down, which I hate." |
| REACT\_MARTA\_TORRENT | MILL\_MARTA | flow\_torrent | "Torrent! Stop the sails, shut the sluice, and hold the flour higher than your head." |
| REACT\_ORRIN\_DAWN | MILL\_ORRIN | time\_dawn | "Dawn. First sack of the day is always the heaviest. Don't believe it when they tell you otherwise." |
| REACT\_ORRIN\_DAY | MILL\_ORRIN | time\_day | "Midday. Hoist is hot. Everything is hot. Carry on." |
| REACT\_ORRIN\_DUSK | MILL\_ORRIN | time\_dusk | "Dusk. The last sack goes up and I go down. That is my favourite part." |
| REACT\_ORRIN\_NIGHT | MILL\_ORRIN | time\_night | "Night. Lantern on the hoist, rope on the hook, and everyone else in bed. Lucky them." |
| REACT\_ORRIN\_RAIN | MILL\_ORRIN | weather\_rain | "Rain on the flour. Paste. We are making paste, and nobody wants paste." |
| REACT\_ORRIN\_FOG | MILL\_ORRIN | weather\_fog | "Fog on the mill. I cannot see the sails from the hoist. Trust the hoist." |
| REACT\_ORRIN\_STILL | MILL\_ORRIN | flow\_still | "Still water. The hoist is quiet. Even the rope is holding its tongue." |
| REACT\_ORRIN\_STEADY | MILL\_ORRIN | flow\_steady | "Steady water, steady sacks. This is the kind of day I like." |
| REACT\_ORRIN\_SWIFT | MILL\_ORRIN | flow\_swift | "Swift today. Hold the rope with both hands and do not look down." |
| REACT\_ORRIN\_TORRENT | MILL\_ORRIN | flow\_torrent | "Torrent! Every sack is coming up or going down, and I am going with the sacks." |
| REACT\_DUNSTAN\_DAWN | BAKE\_DUNSTAN | time\_dawn | "Dawn. Ovens are lit, bread is rising, and I am already tired." |
| REACT\_DUNSTAN\_DAY | BAKE\_DUNSTAN | time\_day | "Midday. The queue's still long, and the bread's still short. Everybody's cross." |
| REACT\_DUNSTAN\_DUSK | BAKE\_DUNSTAN | time\_dusk | "Dusk. Shutters down soon. If there's bread left, it's yours, and it's cheap." |
| REACT\_DUNSTAN\_NIGHT | BAKE\_DUNSTAN | time\_night | "Night. I sleep by the oven. It is the only warm thing in this city that never asks anything." |
| REACT\_DUNSTAN\_RAIN | BAKE\_DUNSTAN | weather\_rain | "Rain makes the bread heavy and the customers lighter. I count it as a fair trade." |
| REACT\_DUNSTAN\_FOG | BAKE\_DUNSTAN | weather\_fog | "Fog in the shop. Hard to see the loaves, easy to steal them. Don't." |
| REACT\_DUNSTAN\_STILL | BAKE\_DUNSTAN | flow\_still | "Still day. Bread rises slow, the market is quiet, and I am bored enough to bake twice." |
| REACT\_DUNSTAN\_STEADY | BAKE\_DUNSTAN | flow\_steady | "Steady water, steady wage, steady oven. Good for a baker." |
| REACT\_DUNSTAN\_SWIFT | BAKE\_DUNSTAN | flow\_swift | "Swift water. The flour's come in early and the ovens are hot. A rush is coming." |
| REACT\_DUNSTAN\_TORRENT | BAKE\_DUNSTAN | flow\_torrent | "Torrent. No bread today. Anyone who asks gets a sorry look and a stale heel." |
| REACT\_BESS\_DAWN | BAKE\_BESS | time\_dawn | "Dawn. I lit the oven before the cock. The oven does not like to be early either." |
| REACT\_BESS\_DAY | BAKE\_BESS | time\_day | "Midday. Oven hot, bread steady. The day has finally made up its mind." |
| REACT\_BESS\_DUSK | BAKE\_BESS | time\_dusk | "Dusk. Bank the ashes and tell the oven goodnight. It likes to be thanked." |
| REACT\_BESS\_NIGHT | BAKE\_BESS | time\_night | "Night. The oven is ticking as it cools. I do not sleep, I listen to it." |
| REACT\_BESS\_RAIN | BAKE\_BESS | weather\_rain | "Rain on the chimney. Warm the loaves twice, they will need it." |
| REACT\_BESS\_FOG | BAKE\_BESS | weather\_fog | "Fog in the flue. The smoke has nowhere to go and neither do I." |
| REACT\_BESS\_STILL | BAKE\_BESS | flow\_still | "Still day. The oven goes slow and so do I. We are both on the Held Breath." |
| REACT\_BESS\_STEADY | BAKE\_BESS | flow\_steady | "Steady water. Hot, even oven. Bread the colour of the Queen's gold. Almost." |
| REACT\_BESS\_SWIFT | BAKE\_BESS | flow\_swift | "Swift water. The ovens are running ahead of us. Bring more wood." |
| REACT\_BESS\_TORRENT | BAKE\_BESS | flow\_torrent | "Torrent! Shut the ovens, bank the fire, and pray to whatever you pray to. I pray to the oven." |

## 7. Change log

26 Nov 2026: v1.0 drafted from the Content Bible voice rules and the townsfolk names it lists. Omen titles match the Content Bible's flow-step omens.
