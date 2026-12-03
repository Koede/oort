> Living document. Version 1.0, 26 Nov 2026. Draft game copy for the six named scholars of Oort. Keep voice rules in step with the Content Bible.

## 1. How to wire this

- <b>Scholar id</b> is the prefix of every line id. The six scholars are SCH\_ILV (Ilvene Marrowmere), SCH\_DOS (Dosk Hallowell), SCH\_PER (Perrin Ashvale), SCH\_THE (Thessaly Quill), SCH\_ORW (Orwen of the Third Stair) and SCH\_MAE (Maelis Inkwater).
- <b>Trigger</b> says when a line plays. Greeting fires on first approach. Talk lines are picked at random, never the same one twice in a row. Branch lines start only from a Talk or Greeting interaction. Barks play when idle and in earshot.
- <b>Reactions</b> combine. Pick one time, one weather, one flow step and one building state, then play the matching line from the Reactions table, once per scholar per trigger every 10 in-game minutes.
- <b>Flow steps</b> are Still, Steady, Swift and Torrent, as in the Omens table of the Content Bible.
- Cassim Veyl and Ydra Penhallow from the Content Bible are not in this set. They can be added later as SCH\_CAS and SCH\_YDR.

## 2. Greetings

| Line id | Scholar | Trigger | Line |
| --- | --- | --- | --- |
| SCH\_ILV\_GRT\_01 | Ilvene Marrowmere | greeting, first approach | Mind the third step. It has been known to lie. |
| SCH\_DOS\_GRT\_01 | Dosk Hallowell | greeting, first approach | You are new. The water has not read you yet, so stand still. |
| SCH\_PER\_GRT\_01 | Perrin Ashvale | greeting, first approach | Careful on that stair. The wet is philosophical. |
| SCH\_THE\_GRT\_01 | Thessaly Quill | greeting, first approach | Sit, or do not. The bench has its own opinions about visitors. |
| SCH\_ORW\_GRT\_01 | Orwen of the Third Stair | greeting, first approach | Three hundred steps to my desk. Fewer if you stop to admire them. |
| SCH\_MAE\_GRT\_01 | Maelis Inkwater | greeting, first approach | Ink on your sleeve already. Good. This city is always blotting something. |

## 3. Talk lines (idle, eight per scholar)

| Line id | Scholar | Trigger | Line |
| --- | --- | --- | --- |
| SCH\_ILV\_TLK\_01 | Ilvene Marrowmere | talk, idle | Every reading in the archive contradicts the one before it. I find it restful. |
| SCH\_ILV\_TLK\_02 | Ilvene Marrowmere | talk, idle | I once predicted rain. It fell on the wrong street, which I count as a success. |
| SCH\_ILV\_TLK\_03 | Ilvene Marrowmere | talk, idle | The river has a sense of humour. Nobody has found the joke yet. |
| SCH\_ILV\_TLK\_04 | Ilvene Marrowmere | talk, idle | I go through ink pots faster than anyone in Oort. The Steward has written me three letters about it. |
| SCH\_ILV\_TLK\_05 | Ilvene Marrowmere | talk, idle | I keep a list of everything the water has said that I did not understand. It is long, and I am proud of it. |
| SCH\_ILV\_TLK\_06 | Ilvene Marrowmere | talk, idle | Four flow steps, and everyone argues about which one is true. I say all four are, which annoys everyone. |
| SCH\_ILV\_TLK\_07 | Ilvene Marrowmere | talk, idle | Stand where the lamp is. The stone here echoes your footsteps. It has done so since before anyone counted. |
| SCH\_ILV\_TLK\_08 | Ilvene Marrowmere | talk, idle | Spill nothing on the readings. They are the only copies left of last winter. |
| SCH\_DOS\_TLK\_01 | Dosk Hallowell | talk, idle | The cave maps are wrong on purpose. The river moves the walls and forgets to tell us. |
| SCH\_DOS\_TLK\_02 | Dosk Hallowell | talk, idle | I measured the bell with a string. The string lost. |
| SCH\_DOS\_TLK\_03 | Dosk Hallowell | talk, idle | Warm bread at the Daily Loaf this morning. I have decided that is my reading for the day. |
| SCH\_DOS\_TLK\_04 | Dosk Hallowell | talk, idle | Do not lean on the railing below the third landing. It leans back. |
| SCH\_DOS\_TLK\_05 | Dosk Hallowell | talk, idle | Someone asked if the river is alive. I said it is busier than I am, which is not an answer. |
| SCH\_DOS\_TLK\_06 | Dosk Hallowell | talk, idle | A diviner who never gets wet has not been doing the job. |
| SCH\_DOS\_TLK\_07 | Dosk Hallowell | talk, idle | Three lanterns burn in my study. One for the river, one for the Steward, and one for spite. |
| SCH\_DOS\_TLK\_08 | Dosk Hallowell | talk, idle | When the cave talks in Torrent, do not answer it. It is not asking. |
| SCH\_PER\_TLK\_01 | Perrin Ashvale | talk, idle | I count the bricks in every wall that goes up. Eleven thousand this week. I am not allowed to say whose fault the other three hundred are. |
| SCH\_PER\_TLK\_02 | Perrin Ashvale | talk, idle | A house takes eight days. Half of the eighth is spent looking at it. |
| SCH\_PER\_TLK\_03 | Perrin Ashvale | talk, idle | I write down what the water did, what the bread cost, and what the Queen did not say. The last page is always blank. |
| SCH\_PER\_TLK\_04 | Perrin Ashvale | talk, idle | The ladders on the south face are new. Please do not climb them while admiring the view. |
| SCH\_PER\_TLK\_05 | Perrin Ashvale | talk, idle | I like straight lines. The city owns none, so I borrow them from the timber. |
| SCH\_PER\_TLK\_06 | Perrin Ashvale | talk, idle | Some days I think the river is counting too. |
| SCH\_PER\_TLK\_07 | Perrin Ashvale | talk, idle | If you see a loose brick, leave it. Someone will want it back, and they will be right. |
| SCH\_PER\_TLK\_08 | Perrin Ashvale | talk, idle | Sit by the window. The light reaches this room before it reaches anyone else. |
| SCH\_THE\_TLK\_01 | Thessaly Quill | talk, idle | I wrote a poem about Swift water. It came out sounding like a complaint about rent. |
| SCH\_THE\_TLK\_02 | Thessaly Quill | talk, idle | Ink dries faster when someone watches it. Please stop watching it. |
| SCH\_THE\_TLK\_03 | Thessaly Quill | talk, idle | The river writes its own verses and does not like my edits. |
| SCH\_THE\_TLK\_04 | Thessaly Quill | talk, idle | Torrent has fewer rhymes than you would think. Mostly it shouts. |
| SCH\_THE\_TLK\_05 | Thessaly Quill | talk, idle | I have three quills and one good idea. The idea is hiding in the second quill. |
| SCH\_THE\_TLK\_06 | Thessaly Quill | talk, idle | Every omen has a sad cousin. I only write the cousins now. |
| SCH\_THE\_TLK\_07 | Thessaly Quill | talk, idle | The Archive asked me to keep my margins clean. I have written in the margins since I was six. |
| SCH\_THE\_TLK\_08 | Thessaly Quill | talk, idle | If you find a word I dropped, bring it back. I miss them sometimes. |
| SCH\_ORW\_TLK\_01 | Orwen of the Third Stair | talk, idle | The stairs hold more secrets than the scrolls. I climb them to remember the scrolls. |
| SCH\_ORW\_TLK\_02 | Orwen of the Third Stair | talk, idle | I have sat on the Third Stair longer than the stair has existed in its current shape. It is still settling. |
| SCH\_ORW\_TLK\_03 | Orwen of the Third Stair | talk, idle | Your footsteps are loud for someone so new. The archive will forgive you. It forgives everyone eventually. |
| SCH\_ORW\_TLK\_04 | Orwen of the Third Stair | talk, idle | The Steward sent a note about my lamp. I sent back a note about his nose. |
| SCH\_ORW\_TLK\_05 | Orwen of the Third Stair | talk, idle | The cave-mouth readings are sealed. Do not ask me to unseal them. I would enjoy it too much. |
| SCH\_ORW\_TLK\_06 | Orwen of the Third Stair | talk, idle | Some call time a river. I think it is a staircase, and we are all on the same wet step. |
| SCH\_ORW\_TLK\_07 | Orwen of the Third Stair | talk, idle | Each morning I open one shutter. It is my only ritual, and it works. |
| SCH\_ORW\_TLK\_08 | Orwen of the Third Stair | talk, idle | Read the old omens aloud. They sound better in a voice that has been out in the cold. |
| SCH\_MAE\_TLK\_01 | Maelis Inkwater | talk, idle | I mix the blue for the readings. Forty pinches of river glass, and one thing I will not name. |
| SCH\_MAE\_TLK\_02 | Maelis Inkwater | talk, idle | Ink is lazy in the cold. Warm it in your hands, like a bad apology. |
| SCH\_MAE\_TLK\_03 | Maelis Inkwater | talk, idle | Every page that says Still was written in a hurry by someone who wanted to be elsewhere. |
| SCH\_MAE\_TLK\_04 | Maelis Inkwater | talk, idle | I have run out of blue again. Do not tell the Scrivener. He looks at me like a tax collector. |
| SCH\_MAE\_TLK\_05 | Maelis Inkwater | talk, idle | Good ink keeps its secrets. Bad ink tells all of them. |
| SCH\_MAE\_TLK\_06 | Maelis Inkwater | talk, idle | The brass fish at the tavern is a lie, but he is a very good liar. |
| SCH\_MAE\_TLK\_07 | Maelis Inkwater | talk, idle | Give me a stone and I will give you a word. It is a fair trade in this town. |
| SCH\_MAE\_TLK\_08 | Maelis Inkwater | talk, idle | Do you hear that? That is the sound of a good page drying. |

## 4. Branching exchanges (four per scholar)

Each exchange has one scholar line, then two player options, each with a reply. Option text is shown to the player in full. Lines marked END close the conversation.

| Exchange id | Scholar | Scholar says | Option A: player, then scholar reply | Option B: player, then scholar reply |
| --- | --- | --- | --- | --- |
| SCH\_ILV\_BR\_01 | Ilvene Marrowmere | Did you read the Torrent reading from last spring, or only hear about it? | "I read it." Then you know how the mountain sounds. Good. END | "Only heard it." Then come to the archive. I will read it to you twice. END |
| SCH\_ILV\_BR\_02 | Ilvene Marrowmere | Do you believe in omens, or only in the people who sell them? | "Omens." Then the river likes you. It likes believers. END | "The sellers." Honest. The river respects honest people, and so do I. END |
| SCH\_ILV\_BR\_03 | Ilvene Marrowmere | I made three copies of the Still reading by mistake. Want one? | "Yes, please." Here. Keep it dry. Dry is a kind of respect. END | "No thanks." Suit yourself. The water will find you anyway. END |
| SCH\_ILV\_BR\_04 | Ilvene Marrowmere | The bell rang today for nobody. That is worrying. | "Should I worry?" Only a little. Worry is a good habit in a city. END | "Probably just wind." Probably. Wind is the only thing that never apologises. END |
| SCH\_DOS\_BR\_01 | Dosk Hallowell | You look like someone who has been in the caves. Have you? | "Once, briefly." Briefly is wise. The caves remember the long visits. END | "Never." Good. Stay out until you are sure. The map is not sure. END |
| SCH\_DOS\_BR\_02 | Dosk Hallowell | I need a second person to hold the rope while I measure. Care to? | "I'll hold it." Hold it tight, and do not look down. Everybody looks down. END | "Measure it yourself." Ha. Fair. I will measure, and you will sulk nicely. END |
| SCH\_DOS\_BR\_03 | Dosk Hallowell | The grate by the third landing is loose. Did you notice? | "I'll tell the warden." Good. Wardens like being told things, even when it is their fault. END | "Not my problem." Everything in Oort is someone's problem. Just not always yours. END |
| SCH\_DOS\_BR\_04 | Dosk Hallowell | What do you think the river wants? | "To be left alone." A fine answer. Almost everything in the caves wants that. END | "To be listened to." Then you are better company than most of the council. END |
| SCH\_PER\_BR\_01 | Perrin Ashvale | Can you lift a hod? I need someone who will not drop the bricks. | "I'll lift it." Thank you. Keep your back straight and your bricks straighter. END | "Not today." Fair enough. The bricks are not going anywhere. Mostly. END |
| SCH\_PER\_BR\_02 | Perrin Ashvale | How many bricks do you think are in that wall? | "A thousand?" Closer to four thousand. Do not tell the mason. END | "Too many to count." Good. That is the correct answer, and nobody gives it. END |
| SCH\_PER\_BR\_03 | Perrin Ashvale | The Steward cut my bread allowance again. Is that fair? | "Probably not." Thank you. Someone agreed, and it cheered me up. END | "The stores are short." They are. I wrote that down too. It cheered nobody. END |
| SCH\_PER\_BR\_04 | Perrin Ashvale | Do you ever wish you could sit and watch a wall go up? | "Every day." Then you are a scholar too. Sit with me. The view is free. END | "I'd rather build it." Then bring your hod tomorrow. I will mark your bricks in the ledger. END |
| SCH\_THE\_BR\_01 | Thessaly Quill | I wrote a line for the Swift reading. Will you tell me if it is bad? | "It is bad." Excellent. Honesty keeps poems young. END | "It is lovely." You are kind. I will write the next one and make it worse. END |
| SCH\_THE\_BR\_02 | Thessaly Quill | Want to hear a verse about bread? | "Yes, please." It rhymes with nothing. That is its charm. END | "Only if it is short." Then here it is. Bread. There. Goodbye. END |
| SCH\_THE\_BR\_03 | Thessaly Quill | Have you ever lost a word on purpose? | "Often." Then you understand the quill. It loses words to find better ones. END | "Never." Then you are lucky or very neat, and I am suspicious of both. END |
| SCH\_THE\_BR\_04 | Thessaly Quill | Which omen do you like best? | "The Loosened Rope." A fellow who likes to leap. I admire it and fear for you. END | "The Patient Wheel." A steady soul. The city needs a few. I need one to borrow ink from. END |
| SCH\_ORW\_BR\_01 | Orwen of the Third Stair | You are on my stair. Do you mean to climb, or to admire? | "Climb." Good. Three hundred steps. I will hold the door. END | "Admire." Admire from the bottom. The view is better from up here, but the bottom is honest. END |
| SCH\_ORW\_BR\_02 | Orwen of the Third Stair | Would you carry a message down to the Steward for me? | "Of course." Tell him the lamp is mine and the nose is his. He will know. END | "Walk it yourself." My knees have heard that before. They are unimpressed. END |
| SCH\_ORW\_BR\_03 | Orwen of the Third Stair | Have you read the sealed cave readings? | "No, and I want to." Then you want to very much. I can tell. Good. END | "I'd rather not." Wise. Some readings were meant to stay underwater. END |
| SCH\_ORW\_BR\_04 | Orwen of the Third Stair | Do you think time is a river or a staircase? | "A river." Then you will be carried. Pleasant, but not steady. END | "A staircase." Then you will climb it. Slow, sure and aching, which is correct. END |
| SCH\_MAE\_BR\_01 | Maelis Inkwater | Could you fetch me a pinch of river glass? My jar is singing empty. | "Gladly." Bless you. The blue will thank you, in colour. END | "Ask someone else." Then my blue will be sad, and it will blot your notes. END |
| SCH\_MAE\_BR\_02 | Maelis Inkwater | The Steward says my blue is too bright. What do you think? | "It is too bright." Traitor. I forgive you, and I am making it brighter. END | "It is perfect." Then I keep it, and the Steward keeps sighing. END |
| SCH\_MAE\_BR\_03 | Maelis Inkwater | Want to see an ink test? It turns Still water a different colour. | "Show me." Hold this page to the lamp. There. That is the river's true face. END | "Maybe later." Later is my favourite word. It is never ready. END |
| SCH\_MAE\_BR\_04 | Maelis Inkwater | Do you think the omens ever lie? | "Only sometimes." Like good ink. It lies beautifully, then dries honest. END | "Never." Then you are a true believer or a very quick reader. I like both. END |

## 5. Ambient barks (six per scholar)

Overheard while working. Play when the player is within earshot and the scholar is idle. No reply is expected.

| Line id | Scholar | Trigger | Line |
| --- | --- | --- | --- |
| SCH\_ILV\_BRK\_01 | Ilvene Marrowmere | bark, ambient | Still. Still. Who wrote Still on this? |
| SCH\_ILV\_BRK\_02 | Ilvene Marrowmere | bark, ambient | Where did I put the second inkwell? Ah, in my hand. |
| SCH\_ILV\_BRK\_03 | Ilvene Marrowmere | bark, ambient | Hm. That is not what the water says. |
| SCH\_ILV\_BRK\_04 | Ilvene Marrowmere | bark, ambient | Good stone. Bad mood. |
| SCH\_ILV\_BRK\_05 | Ilvene Marrowmere | bark, ambient | The third stair is laughing again. |
| SCH\_ILV\_BRK\_06 | Ilvene Marrowmere | bark, ambient | One more line, then bread. |
| SCH\_DOS\_BRK\_01 | Dosk Hallowell | bark, ambient | Wet boots, wet notes. Rather wet. |
| SCH\_DOS\_BRK\_02 | Dosk Hallowell | bark, ambient | The map says left. The map is lying. |
| SCH\_DOS\_BRK\_03 | Dosk Hallowell | bark, ambient | Bell again. The bell is always again. |
| SCH\_DOS\_BRK\_04 | Dosk Hallowell | bark, ambient | Mind the grate. |
| SCH\_DOS\_BRK\_05 | Dosk Hallowell | bark, ambient | Hush. The river is thinking. |
| SCH\_DOS\_BRK\_06 | Dosk Hallowell | bark, ambient | I was right. Nobody write that down. |
| SCH\_PER\_BRK\_01 | Perrin Ashvale | bark, ambient | Four hundred and twelve. Four hundred and thirteen. |
| SCH\_PER\_BRK\_02 | Perrin Ashvale | bark, ambient | Who moved my tally stick? |
| SCH\_PER\_BRK\_03 | Perrin Ashvale | bark, ambient | Straight course. Straight, I say. |
| SCH\_PER\_BRK\_04 | Perrin Ashvale | bark, ambient | Chalk, chalk, chalk. Never enough chalk. |
| SCH\_PER\_BRK\_05 | Perrin Ashvale | bark, ambient | That hod is not yours. Put it back gently. |
| SCH\_PER\_BRK\_06 | Perrin Ashvale | bark, ambient | I can hear a wall settling. It sounds pleased. |
| SCH\_THE\_BRK\_01 | Thessaly Quill | bark, ambient | Rhyme with bread. Bread rhymes with dead. Hm. |
| SCH\_THE\_BRK\_02 | Thessaly Quill | bark, ambient | Ink on the cat. Ink on the cat again. |
| SCH\_THE\_BRK\_03 | Thessaly Quill | bark, ambient | Too loud, Torrent. I am writing. |
| SCH\_THE\_BRK\_04 | Thessaly Quill | bark, ambient | A line about the sky. The sky declined. |
| SCH\_THE\_BRK\_05 | Thessaly Quill | bark, ambient | Oh, that is a good word. Where did it go? |
| SCH\_THE\_BRK\_06 | Thessaly Quill | bark, ambient | Stop breathing on the page, please. |
| SCH\_ORW\_BRK\_01 | Orwen of the Third Stair | bark, ambient | Third stair, third stair, mind your heels. |
| SCH\_ORW\_BRK\_02 | Orwen of the Third Stair | bark, ambient | Lamp. Shutter. Breakfast. In that order. |
| SCH\_ORW\_BRK\_03 | Orwen of the Third Stair | bark, ambient | A dull reading is still a reading. |
| SCH\_ORW\_BRK\_04 | Orwen of the Third Stair | bark, ambient | Dust is the archive's way of keeping score. |
| SCH\_ORW\_BRK\_05 | Orwen of the Third Stair | bark, ambient | The old ones spoke softer. Or I did. |
| SCH\_ORW\_BRK\_06 | Orwen of the Third Stair | bark, ambient | There. A stair that knows its own name. |
| SCH\_MAE\_BRK\_01 | Maelis Inkwater | bark, ambient | Ink, ink, lovely ink. |
| SCH\_MAE\_BRK\_02 | Maelis Inkwater | bark, ambient | Stir gently. Stir like you mean it. |
| SCH\_MAE\_BRK\_03 | Maelis Inkwater | bark, ambient | Who spilt the blue? Everyone. Good. |
| SCH\_MAE\_BRK\_04 | Maelis Inkwater | bark, ambient | Another page, another blot. |
| SCH\_MAE\_BRK\_05 | Maelis Inkwater | bark, ambient | Blue, blue, and a little more blue. |
| SCH\_MAE\_BRK\_06 | Maelis Inkwater | bark, ambient | Never trust a page that dries too quickly. |

## 6. Reactions

One line per scholar for each condition. Line id is the scholar id plus the trigger, for example SCH\_ILV\_RCT\_TIME\_DAWN.

| Trigger | Ilvene Marrowmere | Dosk Hallowell | Perrin Ashvale | Thessaly Quill | Orwen of the Third Stair | Maelis Inkwater |
| --- | --- | --- | --- | --- | --- | --- |
| time.dawn | The river is half asleep. So am I. We will be efficient together. | Dawn. The cave is cold and the cave is honest. | Dawn gives me an hour before anyone asks for tallies. | Dawn ink is the best ink. It has not had time to lie. | I open the shutter. The first light is the only honest one. | Dawn, and the blue is fresh. Wonderful. |
| [time.day](http://time.day) | Plenty of light to read by. Plenty of people to interrupt me. | Daylight is good for maps. The river prefers the dark, but lets me pretend. | Full working light. Everyone is busy, so nobody checks my sums. | Bright enough to see my mistakes. Less bright than I would like. | Midday. The stairs are warm and sensible. | Fine light for mixing. I can see the colour I am ruining. |
| time.dusk | Dusk. The lamps come on and the lies come out to play. | Dusk. The bell is loudest as the sun goes. I cannot explain it. | Dusk. I close the ledger, and the ledger sighs. | Dusk writes itself. I only have to hold the pen. | Evening, and the stairs are quieter. So am I. | Dusk ink dries slowly. Good. I can think. |
| time.night | Night is for copying. The stars are poor company but excellent proofreaders. | Night below is the same as night above. The water is not sleepy. | Night. The walls keep rising anyway. I hear them through the shutters. | Night. Every line I write tonight is a little more honest. | Night. The archive lamp is the only thing awake, and that is me. | Night, and my hands smell of blue. That is how I know it is late. |
| weather.clear | Clear sky. The water will show its face today. | Clear air, clear water. I will not trust it. | Clear weather, good for drying the plaster. | Clear sky, and nothing to blame the weather for. | Clear day. I can see the far ledge, which is an insult to the far ledge. | Clear sky, and my paper will not curl. |
| weather.mist | The mist takes the lower stair. Do not follow it. | Mist on the gorge. The caves hum through it like a choir. | Mist makes the bricks sweat. They do not like it. | Mist. Every poem I have ever written is somewhere in it. | The mist sits on the Third Stair like a cat. I let it. | Mist, and the ink wants to run. Keep your sleeves clear. |
| weather.rain | Rain on the archive roof. Every drip is a reading I did not take. | Rain brings the river up. Keep the rope tight. | Rain. The hods stop, the bricks sulk, and the tally goes quiet. | Rain. Finally, something that agrees with my mood. | Rain on the shutters. It is the only applause this stair gets. | Rain. The blue runs, and so do I, to the hearth. |
| weather.wind | Wind in the chimneys. Someone is telling the city a secret. | Wind off the gorge. Hold your hat, and your ropes. | Wind. Scaffolds sing and the builders curse. Both are normal. | Wind. My pages want to fly, and I am tempted to let them. | Wind on the stair. It tries the doors and finds them honest. | Wind through the workshop. Blue dust everywhere. Lovely mess. |
| flow.still | Still water. The readings are quiet, and the quiet is the reading. | Still in the caves. Good. The map has stopped moving for one day. | Still. Nothing to tally but the bread. | Still. A good day for the poem I have been avoiding. | Still water. I shall read the book I have been pretending to have read. | Still water, slow ink, patient hands. |
| flow.steady | Steady water. Steady work. I shall write it down, carefully. | Steady. The cave is behaving. I do not trust it for long. | Steady flow, steady wages. The ledger smiles. | Steady. A good tempo for verse, and for nothing else. | Steady. The river keeps its word today. | Steady water, steady mixing. Easy blue. |
| flow.swift | Swift! Write it down twice, in case it changes its mind. | Swift water. Rope checked, boots checked, heart checked. Go. | Swift flow. The sluices are hungry, and so am I. | Swift. A poem that wants to run, and I am running after it. | Swift. Someone must mind the stairs, and I have volunteered. | Swift water, quick ink. My pens are getting nervous. |
| flow.torrent | Torrent! Bring ink. Bring more ink. Bring the Steward, he will want to see. | Torrent. Every cave is closed to the careless. Stay back from the gorge. | Torrent. Tallies on hold. Sandbags to the south face, now. | Torrent. The loudest verse in the world, and I have no pen left to answer it. | Torrent. Lock the archive. Then lock it again. | Torrent. The blue is shaking in its jar. So am I. |
| building.scaffold | A new scaffold on the north face. I am already sketching the curve. | Scaffold going up. Good. The stone under it is older than the argument. | Scaffold up. Eight days, and I shall count every course. | A scaffold, like a sentence not yet finished. I like it that way. | New scaffolding. Mind the planks, they have opinions too. | Scaffold going up, which means dust, which means blue for the walls. |
| building.rising | The walls are rising. The new course makes a good, honest line. | Half a house. The other half is arguing with the wind. | Halfway up. Two thousand bricks in, and not one is lying about its place. | The walls climb, and every course is a stanza I did not write. | The courses rise. In a year, the stair will have a neighbour. | Half-built. The plaster is still wet, and the colour is still wrong. |
| building.complete | A finished house. I read it like a page, and it reads well. | Finished. The cave is still under it, and does not care. | Complete. I have written the total in the ledger and underlined it twice. | A finished house. Somebody will sit at that window and feel a poem. | Complete. The scaffold has come down. The house stands, and so do I. | Finished, and the new walls take the ink beautifully. |

## 7. Change log

- 26 Nov 2026: v1.0 drafted for the six named scholars. Lines follow the voice rules and the Scholars section of the Content Bible.
