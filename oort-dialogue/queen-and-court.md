> Decision (Forest, 3 Dec 2026; confirmed 20 Dec 2026, issue #137 closed): the full Queen and court stay. They appear in town and in dialogue as the castle emerges while the city grows, not from the start. This reverses the earlier "distant crown only" idea. Letters and rumours from the crown are extra colour, not a replacement. Keep every line in this file.

> Living document. Version 1.0, 26 Nov 2026. Dialogue for Queen Ysmeine and three court figures (Steward, Herald, Chancellor). Tone follows the Content Bible: short lines, concrete nouns, cool and commanding on the surface, worried and curious underneath.

<b>How to wire this into code:</b> every line has a stable id (for example QY\_T01). Ids never change once wired. Use the trigger column to pick a line. Use \[PLAYER\_NAME\] as the name token. Branch flags are set on the player's choice and read by later nodes. Pick idle lines at random, never the same one twice in a row.

## 1. Queen Ysmeine

<b>Character:</b> Queen Ysmeine of the Pale Court. Ice-pale, regal, precise. She rules a city she half believes is listening to the river, and she is secretly afraid of what the river will say next. Curious about the player, and hides it badly.

### 1.1 First meeting (scene QUEEN\_FIRST\_MEETING)

Trigger: first entry to the Great Diviner Tower crown room.

| Node | Speaker | Line | Next |
| --- | --- | --- | --- |
| QF\_01 | Ysmeine | "Stand where the light falls. Yes, there. The cold does not bother you? Good. Most visitors shiver for an hour and lie for the second." | QF\_02 |
| QF\_02 | Ysmeine | "You are the one Selvari has been walking about the cliffs. She says you look at the stones as if they owe you money." | QF\_03 |
| QF\_03 | Ysmeine | "I rule Oort. The river rules me, and I pretend otherwise in public. That is most of statecraft." | QF\_04 |
| QF\_04 | Ysmeine | "Tell me your name. I will decide afterwards whether to remember it." | QF\_05 |
| QF\_05 | Ysmeine | "\[PLAYER\_NAME\]. Now, you have watched the bricks going up on the lower ledges. Do you know what they cost?" | QF\_CHOICE |
| QF\_CHOICE | Player | A: "Stone is cheap here. The river gives it." B: "Tell me the cost, Majesty." C: "I would rather not guess." | A to QF\_06A, B to QF\_06B, C to QF\_06C |
| QF\_06A | Ysmeine | "Cheap is a word for things that do not hunger. Stone costs us men on ladders." | QF\_07 |
| QF\_06B | Ysmeine | "Days. Eight of them for one house, and the bread does not wait for the house." | QF\_07 |
| QF\_06C | Ysmeine | "Wise, or cowardly. The river will tell us which." | QF\_07 |
| QF\_07 | Ysmeine | "Go down to the cave mouths before the next flow turns. Read the water yourself. My court reads it for me, and I trust them about as far as I can throw the gorge." | QF\_END |
| QF\_END | Ysmeine | "Come back when the river has said something worth hearing. Until then, keep to the paths." | end |

Flag set: Q\_MET = true. Flag set from QF\_CHOICE: Q\_STONE\_VIEW = A, B or C.

### 1.2 Talk lines (12, idle and state-free)

| Id | Trigger | Line |
| --- | --- | --- |
| QY\_T01 | Idle | "The water has been careful with us this season. I do not trust careful water." |
| QY\_T02 | Idle | "Every wall in this city was laid by someone who was tired. Remember that when you walk past them." |
| QY\_T03 | Idle | "My court tells me what I wish to hear. The river tells me what I need. I listen to the river. Mostly." |
| QY\_T04 | Greeting, returning | "You again. Good. Tell me something I do not already know, and I will tell you something you cannot repeat." |
| QY\_T05 | Idle, dusk | "Do you see the lamps on the lower terraces? Each one is a family that expects tomorrow. I find that terrifying." |
| QY\_T06 | Idle | "I was not always queen. I was a girl who thought a crown would keep the cold out. It does not. It only lets everyone see you shiver." |
| QY\_T07 | Unprompted, after a kindness | "Do not be kind to me. I shall make a note of it, and then I shall have to be kind back." |
| QY\_T08 | Idle, after a Still or Swift day | "The Gauge Pillar rang twice this morning. Twice is nothing. Twice is what the river says before it says more." |
| QY\_T09 | Idle | "My steward wants more stone. My herald wants more silence. My chancellor wants more of both. I want the river to decide which of them is right." |
| QY\_T10 | Idle, on the parapet | "Some days I walk out and count the roofs. There are more each time. I count them anyway." |
| QY\_T11 | Farewell | "Go well. Keep your feet on the stone and your questions in your pocket until we meet again." |
| QY\_T12 | After the player reads at a cave | "You went below. I know the look. The water gets into the eyes, and then it is hard to see anything else." |

### 1.3 Reactions to city growth

| Id | Trigger | Line |
| --- | --- | --- |
| QY\_G01 | New house complete | "Another roof on the eastern shelf. The city grows whether I approve or not, which is how I like my subjects." |
| QY\_G02 | First domed diviner tower complete | "A dome on the terraces. Now the river has something new to shout into." |
| QY\_G03 | Dirt path becomes cobbles | "The people have worn a new road into the hill, and nobody asked me. I shall pretend I planned it." |
| QY\_G04 | Tenth building since the thaw | "Ten new walls since the thaw. Let us hope the foundations are as loyal as the masons claim." |

### 1.4 Reactions to shortages

| Id | Trigger | Line |
| --- | --- | --- |
| QY\_S01 | Stone shortage | "Stone is short. Walls wait, and waiting walls are a kind of confession." |
| QY\_S02 | Timber shortage | "No planks. The scaffolds stand empty like a choir with no voices. Find me the cypress." |
| QY\_S03 | Bread shortage | "The bakery is short. Feed the workers first. A hungry builder lays a crooked course, and I have seen the crooked ones fall." |
| QY\_S04 | Steward reports hunger | "Bread before brick. Write it on the gate if you must." |

### 1.5 Reactions to flow steps

| Id | Trigger | Line |
| --- | --- | --- |
| QY\_F01 | Still | "Still water. The court will whisper that the river is sulking. The court is wrong. The river is thinking, and I would rather wait for its thought than guess at it." |
| QY\_F02 | Steady | "Steady water, steady hands. Let the markets run and the bells ring small. I may even sleep tonight." |
| QY\_F03 | Swift | "The current has quickened. Do not take that personally. Ready the carts and the wardens, and keep your face calm in the square." |
| QY\_F04 | Torrent | "Let it roar. I have crowns that have heard worse. Still, close the gorge rail and bring the scholars up the tower. They will want ink." |

### 1.6 Branching exchanges (6)

Each exchange: the queen speaks, the player picks A, B, C or D, and the queen answers. Flags are written on the choice.

#### QX1: The city

| Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- |
| QX1\_01 | Ysmeine | "What do you make of my city, \[PLAYER\_NAME\]? Be honest. I have many flatterers and few eyes." | QX1\_CHOICE |
| QX1\_CHOICE | Player | A: "It is alive. Nothing here waits to be told where to stand." B: "Crowded, and proud of it." C: "It is crooked, and I like it that way." D: "Majesty, it needs a plan." | A to 01A, B to 01B, C to 01C, D to 01D |
| QX1\_01A | Ysmeine | "Alive. Yes. A city that grows can also grow teeth. Be careful what you feed it." | Flag Q\_CITY\_VIEW = alive |
| QX1\_01B | Ysmeine | "Crowded is honest. Proud is the cliff's doing, not mine." | Flag Q\_CITY\_VIEW = crowded |
| QX1\_01C | Ysmeine | "So does the river. I suspect you two would get on." | Flag Q\_CITY\_VIEW = crooked |
| QX1\_01D | Ysmeine | "A plan? The city has been planning itself for three hundred years and still gets lost on the stairs. Bring me a better idea than mine and I shall consider it." | Flag Q\_CITY\_VIEW = plan |

#### QX2: The caves

| Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- |
| QX2\_01 | Ysmeine | "The caves. Tell me what the water said when you read it. Not what the scholars wrote down. What you heard." | QX2\_CHOICE |
| QX2\_CHOICE | Player | A: "It was Swift, and it sounded like a warning." B: "Still. Quiet, almost frightened." C: "I do not trust my own ears down there." D (only if the reading was Vivid): "The forecast says the harvest will dip." | A to 02A, B to 02B, C to 02C, D to 02D |
| QX2\_02A | Ysmeine | "Then you heard more than most. Do not tell the court yet. They will want to commission something." | Flag Q\_CAVE\_HEARD = warning |
| QX2\_02B | Ysmeine | "Still is never quiet to the ones who listen. Good." | Flag Q\_CAVE\_HEARD = still |
| QX2\_02C | Ysmeine | "Nobody should. That is why we pay wardens to stand at the mouths." | Flag Q\_CAVE\_HEARD = unsure |
| QX2\_02D | Ysmeine | "Then I shall have the granaries opened before the dip. Thank you, \[PLAYER\_NAME\]. Do not thank me back." | Flag Q\_GRANARY = open |

#### QX3: The omens

| Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- |
| QX3\_01 | Ysmeine | "Do you believe the omens, or only the readings? I am told the difference matters." | QX3\_CHOICE |
| QX3\_CHOICE | Player | A: "The omens are true. The river never lies." B: "I believe what the town needs to hear." C: "I think they are a comfort, nothing more." D: "Majesty, are they ever wrong?" | A to 03A, B to 03B, C to 03C, D to 03D |
| QX3\_03A | Ysmeine | "The river does not lie. People do, and then they quote the river." | Flag Q\_OMEN\_FAITH = high |
| QX3\_03B | Ysmeine | "A dangerous creed, and a useful one. I hold it too, in private." | Flag Q\_OMEN\_FAITH = pragmatic |
| QX3\_03C | Ysmeine | "Comfort is not nothing. It is most of what we have." | Flag Q\_OMEN\_FAITH = low |
| QX3\_03D | Ysmeine | "Never the same twice. That is the whole joke, and the whole trouble." | Flag Q\_OMEN\_FAITH = curious |

#### QX4: Building the tower

| Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- |
| QX4\_01 | Ysmeine | "The domed tower on the crown. Should it rise before the eastern houses, or after? My steward and my chancellor are not speaking to each other over it." | QX4\_CHOICE |
| QX4\_CHOICE | Player | A: "Houses first. People before stone." B: "The tower. The city should look up." C: "Let the workers decide." | A to 04A, B to 04B, C to 04C |
| QX4\_04A | Ysmeine | "Sensible. Sensible wins elections and loses cathedrals." | Flag Q\_TOWER\_VOTE = houses |
| QX4\_04B | Ysmeine | "Vanity. I like it. Start it on a Swift reading, or wait for Torrent, and see what the court says." | Flag Q\_TOWER\_VOTE = tower |
| QX4\_04C | Ysmeine | "The workers would build it lower and faster. You may be right. I will think about it at dusk." | Flag Q\_TOWER\_VOTE = workers |

#### QX5: Shortages

| Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- |
| QX5\_01 | Ysmeine | "The bakery closes by noon and the quarry cart is late. Tell me who is hungry, because I have stopped being able to count it." | QX5\_CHOICE |
| QX5\_CHOICE | Player | A: "The workers on the eastern ledge are short of bread." B: "Stone is the real trouble. The walls wait." C: "I do not know. I can find out." | A to 05A, B to 05B, C to 05C |
| QX5\_05A | Ysmeine | "Then they shall have bread from the royal store. Let it be known it was the queen who fed them, and then let them forget who." | Flag Q\_BREAD\_PRIORITY = workers |
| QX5\_05B | Ysmeine | "Walls wait for nobody. I shall send the steward down with a cart and a sharp tongue." | Flag Q\_BREAD\_PRIORITY = stone |
| QX5\_05C | Ysmeine | "Do. And bring me the answer, not the rumour." | Flag Q\_SHORTAGE\_TASK = open |

#### QX6: The river and farewell

| Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- |
| QX6\_01 | Ysmeine | "Last question before you go. Do you think the river is kind to us?" | QX6\_CHOICE |
| QX6\_CHOICE | Player | A: "No. It is honest, which is rarer." B: "Yes. It gave us a city." C: "I think it is waiting for something." | A to 06A, B to 06B, C to 06C |
| QX6\_06A | Ysmeine | "Honest. I shall have that carved somewhere. Probably my own tomb, and nobody will ever read it." | Flag Q\_RIVER\_VIEW = honest |
| QX6\_06B | Ysmeine | "It gave us a cliff and a great deal of trouble. We made the city ourselves. I like to remember that." | Flag Q\_RIVER\_VIEW = kind |
| QX6\_06C | Ysmeine | "So do I. I have been waiting for it since I was crowned. It has not yet deigned to say what." | Flag Q\_RIVER\_VIEW = waiting |
| QX6\_END | Ysmeine | "Go on, then. The stairs have opinions, and so do I." | end |

---

## 2. Court figures

Each court figure has a greeting, six talk lines and three branching exchanges.

### 2.1 Steward Halvard Oake (STW)

<b>Character:</b> Practical, anxious, exact. Counts stone, timber and bread every dawn and always finds one short. Plain speech, numbers, a little dry humour.

| Id | Trigger | Line |
| --- | --- | --- |
| STW\_G01 | Greeting | "Ah. The one who walks the paths. Mind the planks by the mill. They have been lying about their strength all week." |
| STW\_T01 | Idle | "Three gangs on the eastern wall and one on the bakery. I have moved the carts twice this morning. Carts do not like to be moved." |
| STW\_T02 | Idle | "Every dawn I count the stone, the timber and the bread. Every dawn one of the three is short. I should ask for a quieter post." |
| STW\_T03 | Stone shortage | "The quarry cart is late. Half the crews are standing about looking at empty hods as if they will fill by themselves." |
| STW\_T04 | Timber shortage | "No planks, no scaffold. No scaffold, no work. No work, no wage. I can do sums, and the sums are bad." |
| STW\_T05 | Steady day | "Steady water and a full store. I am almost happy, and I do not trust it." |
| STW\_T06 | Farewell | "Keep off the scaffold decks unless you are carrying something. Carrying is how people earn the right to be there." |

| Exchange | Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- | --- |
| STW\_B1 | 01 | Steward | "Shall I move the masons to the tower today, or keep them on the houses?" | CHOICE |
| STW\_B1 | CHOICE | Player | A: "Houses. People first." B: "The tower. Make the city look up." C: "Whatever the carts can carry." | A, B or C |
| STW\_B1 | 01A | Steward | "Houses. The masons will grumble, the families will thank them, and the tower will keep." | Flag STW\_ALLOC = houses |
| STW\_B1 | 01B | Steward | "The tower needs stone we do not have. I shall note your vanity in the ledger." | Flag STW\_ALLOC = tower |
| STW\_B1 | 01C | Steward | "A sensible answer, which is to say an unhelpful one. Very well, the carts it is." | Flag STW\_ALLOC = carts |
| STW\_B2 | 01 | Steward | "The Daily Loaf is short. Do I ration the workers or the scholars?" | CHOICE |
| STW\_B2 | CHOICE | Player | A: "Workers. Scholars can read on empty stomachs." B: "Neither. Find more wheat." C: "Share it evenly." | A, B or C |
| STW\_B2 | 01A | Steward | "Brave, and I suspect the scholars will say so in their ink." | Flag STW\_RATION = workers |
| STW\_B2 | 01B | Steward | "Wheat is the one thing I cannot order from the river." | Flag STW\_RATION = none |
| STW\_B2 | 01C | Steward | "Evenly means nobody is full. Still, it is the only word the court will accept in writing." | Flag STW\_RATION = even |
| STW\_B3 | 01 | Steward | "A porter says his cart was empty, yet he was paid for a full one. Do I dock him?" | CHOICE |
| STW\_B3 | CHOICE | Player | A: "No. Find out who emptied it." B: "Yes. Wages are wages." C: "Ask the Brass Fish. They know everything." | A, B or C |
| STW\_B3 | 01A | Steward | "Good. I shall find out, and then I shall stop being fair for an afternoon." | Flag STW\_PORTER = investigate |
| STW\_B3 | 01B | Steward | "Harsh. The porters will remember, and so will the cart." | Flag STW\_PORTER = dock |
| STW\_B3 | 01C | Steward | "They do, which is why they never pay the tab." | Flag STW\_PORTER = deferred |

### 2.2 Herald Tovrin Ells (HER)

<b>Character:</b> Formal and grand on the surface, warm underneath. Carries proclamations, keeps protocol, and is always writing a speech nobody asked for.

| Id | Trigger | Line |
| --- | --- | --- |
| HER\_G01 | Greeting | "Halt, and be announced! Oh, you are already here. The Queen will be furious I had no time to be grand." |
| HER\_T01 | Idle | "I have a proclamation for the gate. The bell will ring twice on Swift days. Yes, it is a new bell. Yes, it is loud." |
| HER\_T02 | Idle | "Protocol says I must bow to the river. The river has never once bowed back. I bow anyway. It is good manners." |
| HER\_T03 | Greeting at the stair | "All visitors to the crown must give their name at the stair. Do not be offended. The stair remembers everything." |
| HER\_T04 | Torrent day | "Torrent! I must proclaim it on the gorge rail. Stand back from the edge, and do not lean out to hear. Nobody can hear it anyway." |
| HER\_T05 | City growth | "Another terrace since dawn. I was asked to proclaim it. I have written three speeches. The Queen will choose none of them." |
| HER\_T06 | Farewell | "Go with the Queen's favour, or at least her indifference. It is the most reliable sort at court." |

| Exchange | Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- | --- |
| HER\_B1 | 01 | Herald | "Shall I proclaim the new bell now, or keep it a secret until the river rings it for us?" | CHOICE |
| HER\_B1 | CHOICE | Player | A: "Proclaim it. The town should hear." B: "Keep it quiet." C: "Read it to me first." | A, B or C |
| HER\_B1 | 01A | Herald | "Good. Loudest first, quietest later. That is the herald's creed." | Flag HER\_BELL = proclaimed |
| HER\_B1 | 01B | Herald | "Oh, how the chancellor will weep with relief." | Flag HER\_BELL = secret |
| HER\_B1 | 01C | Herald | "A rehearsal! I shall be insufferable and quite correct." | Flag HER\_BELL = rehearsed |
| HER\_B2 | 01 | Herald | "There are rumours a Swift reading will close the market. Shall I announce it?" | CHOICE |
| HER\_B2 | CHOICE | Player | A: "Announce it. Better they hear it from you than from the water." B: "No, it would start a panic." | A or B |
| HER\_B2 | 01A | Herald | "Then I shall be the bad news, and the market will forgive the bearer." | Flag HER\_RUMOUR = announced |
| HER\_B2 | 01B | Herald | "Panic is bad for the bakery and worse for my voice." | Flag HER\_RUMOUR = hushed |
| HER\_B3 | 01 | Herald | "Wardens want a cave mouth closed for the day. Shall I proclaim the closure?" | CHOICE |
| HER\_B3 | CHOICE | Player | A: "Yes. Keep the careless out." B: "Ask them to leave it open for one diviner." | A or B |
| HER\_B3 | 01A | Herald | "Wise. The careless are very hard to proclaim to." | Flag HER\_CAVE = closed |
| HER\_B3 | 01B | Herald | "One diviner. You are very persuasive for a visitor with no title." | Flag HER\_CAVE = open |

### 2.3 Chancellor Ondrel Hask (CHA)

<b>Character:</b> Dry, sharp, exact about money. Keeps the treasury and the Archive's accounts. Secretly loyal to the Queen and visibly tired of everyone.

| Id | Trigger | Line |
| --- | --- | --- |
| CHA\_G01 | Greeting | "A visitor. Excellent. Visitors are the only people who never ask for a loan." |
| CHA\_T01 | Idle | "The treasury is full of drips and very little else. It is an elegant problem, and I hate it." |
| CHA\_T02 | Idle | "Every stone we cut is written in the ledger twice: once for the wall and once for the wage. The wage always comes second." |
| CHA\_T03 | Idle | "I keep the Archive's books. Eleven thousand readings, and not one of them balances." |
| CHA\_T04 | Still day, bread short | "Bread costs more when the river is Still. Bread costs even more when nobody buys it, because they are all waiting for a reading." |
| CHA\_T05 | Torrent day | "Torrent means lamp oil doubles and tithes come in early. Good for the treasury. Bad for my sleep." |
| CHA\_T06 | Farewell | "Mind your coin. Even divining coin remembers who spent it." |

| Exchange | Node | Speaker | Line | Next or flag |
| --- | --- | --- | --- | --- |
| CHA\_B1 | 01 | Chancellor | "Should the town give a tenth of its reading coin to the tower?" | CHOICE |
| CHA\_B1 | CHOICE | Player | A: "Yes, a tenth." B: "No, the town has enough." C: "Ask the Queen." | A, B or C |
| CHA\_B1 | 01A | Chancellor | "A tenth is generous in a Still season. Count carefully." | Flag CHA\_TITHE = tenth |
| CHA\_B1 | 01B | Chancellor | "Enough is a word I have never seen in a ledger." | Flag CHA\_TITHE = none |
| CHA\_B1 | 01C | Chancellor | "The Queen says ask me. Round and round, as the Patient Wheel would say." | Flag CHA\_TITHE = deferred |
| CHA\_B2 | 01 | Chancellor | "A builder owes three days' wage to Garrow Cobbler. Shall the treasury cover it?" | CHOICE |
| CHA\_B2 | CHOICE | Player | A: "Cover it. Keep the wall standing." B: "He must pay himself." C: "Show me the sums first." | A, B or C |
| CHA\_B2 | 01A | Chancellor | "Covered. The wall will thank you, and the ledger will sulk." | Flag CHA\_DEBT = covered |
| CHA\_B2 | 01B | Chancellor | "Quite right. Then the builder will remember who did not help." | Flag CHA\_DEBT = refused |
| CHA\_B2 | 01C | Chancellor | "Good. I like a visitor who reads the columns." | Flag CHA\_DEBT = reviewing |
| CHA\_B3 | 01 | Chancellor | "Can a reading be used to price the grain?" | CHOICE |
| CHA\_B3 | CHOICE | Player | A: "Yes. A Swift reading ought to raise it." B: "No. The river is not a merchant." | A or B |
| CHA\_B3 | 01A | Chancellor | "Yes, and the merchants will raise it twice to be sure." | Flag CHA\_PRICE = river |
| CHA\_B3 | 01B | Chancellor | "Quite right. The merchants are, and they will ignore you anyway." | Flag CHA\_PRICE = none |

---

## 3. Change log

- 26 Nov 2026: v1.0 drafted for queen and court. Lines follow Content Bible v1.0 voice and names. Herald Tovrin Ells and Chancellor Ondrel Hask are new names, not yet in the Content Bible name list.
