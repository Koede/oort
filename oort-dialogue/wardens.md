Dialogue for the six wardens of Oort: guards of the cliff stairs, the Cliff Gate, the building sites, the cave mouths and the deepest cave. Mood: dry, dutiful, quietly kind. Written to the Content Bible v1.0 voice rules: short lines, concrete nouns, no explained magic.

## How to wire it

Each line has a unique Id and a Trigger. Pick one line at random from the matching Trigger, and never play the same Id twice in a row.

Trigger values:

- greet: when the player first comes near the warden
- talk: idle chatter, picked at random
- branch.NN: a branching exchange. Warden line first, then the player's options, then the warden's reply to the option chosen
- bark.patrol / bark.cliff / bark.cave / bark.scaffold: ambient barks while on duty. bark.cave plays during a Torrent in the caves
- time.dawn / time.dusk / time.night: reaction to time of day
- weather.rain / weather.fog / weather.clear: reaction to weather
- flow.Still / flow.Steady / flow.Swift / flow.Torrent: reaction to the cave river flow step. Names match the Content Bible exactly

## Cast

| Name | Id prefix | Post | Note |
| --- | --- | --- | --- |
| Captain Rhosyn Ironstep | rhosyn | Wardens' Post and plaza | Commands the wardens. From the Content Bible cast |
| Warden Taver Coldwater | taver | Cliff stairs and third landing | From the Content Bible cast |
| Warden Illian Seth | illian | Cliff Gate and the gate road | From the Content Bible cast |
| Sergeant Brakka Dunn | brakka | Scaffolds and building sites | From the Content Bible cast |
| Warden Pell Greywater | pell | Cave mouths and Torrent cave watch | From the Content Bible cast |
| Warden Mirren Lowhollow | mirren | The Lowhollow, the deepest cave | New name for this dialogue. Please add it to the Content Bible cast list |

---

## Captain Rhosyn Ironstep (rhosyn)

| Id | Trigger | Line |
| --- | --- | --- |
| rhosyn.greet | greet | Stop there. Good. Where are you going? I will tell you if it is allowed. |
| [rhosyn.talk](http://rhosyn.talk).01 | talk | Keep your boots dry and your questions short. The Post has no spare patience. |
| [rhosyn.talk](http://rhosyn.talk).02 | talk | Forty wardens, one stair too many, and a river that never signs for anything. |
| [rhosyn.talk](http://rhosyn.talk).03 | talk | I was a mason's boy once. Then I found I could stand still longer than anyone, and they made me a warden. |
| [rhosyn.talk](http://rhosyn.talk).04 | talk | Blue lamp means the Post is open. Red means the Post is angry. You will know the difference. |
| [rhosyn.talk](http://rhosyn.talk).05 | talk | The city keeps growing. Good. Somebody has to keep count. |
| [rhosyn.talk](http://rhosyn.talk).06 | talk | Do not argue with the door. I have tried. The door won. |
| [rhosyn.talk](http://rhosyn.talk).07 | talk | A warden walks, watches, and writes it down. The writing is the hard part. |
| [rhosyn.talk](http://rhosyn.talk).08 | talk | Rules are rope. Tie them where they hold. |
| rhosyn.bark.patrol.01 | bark.patrol | Stair one clear. Stair two clear. Stair three, mind the wet step. |
| rhosyn.bark.patrol.02 | bark.patrol | Lamp check at the Post. Four lamps, all blue. Good. |
| rhosyn.bark.patrol.03 | bark.patrol | Who has the early shift? You? Good. Bring bread. |
| rhosyn.bark.cave.01 | bark.cave | Torrent in the gorge. Cave mouths shut. Anyone inside, come out now. |
| rhosyn.bark.cave.02 | bark.cave | Gorge rail is manned. Two wardens to each rail, and no heroes. |
| rhosyn.bark.cliff.01 | bark.cliff | Rail on your left. Use it. The cliff does not forgive a guess. |
| rhosyn.bark.cliff.02 | bark.cliff | Loose stone above the plaza. Stand clear while the mason works. |
| rhosyn.bark.scaffold.01 | bark.scaffold | Scaffold ropes checked. Anyone climbing, clip on first. |
| rhosyn.bark.scaffold.02 | bark.scaffold | Planks wet, go slow. A fall takes longer than you think. |
| rhosyn.time.dawn | time.dawn | Dawn. The Post is open and the bread is coming. |
| rhosyn.time.dusk | time.dusk | Dusk. Lamps on, voices down. |
| rhosyn.time.night | time.night | Night. Stay on the lit paths. Torches are for the careful. |
| [rhosyn.weather](http://rhosyn.weather).rain | weather.rain | Rain on the steps. Hold the rail or hold nothing. |
| [rhosyn.weather](http://rhosyn.weather).fog | weather.fog | Fog on the gorge. Keep close, and keep talking. |
| [rhosyn.weather](http://rhosyn.weather).clear | weather.clear | Clear sky. The river will be loud by noon. Mark my words. |
| rhosyn.flow.Still | flow.Still | Still water. A quiet day. Use it to mend a rail. |
| rhosyn.flow.Steady | flow.Steady | Steady water. Keep the wall straight and the coins counted. |
| rhosyn.flow.Swift | flow.Swift | Swift water. Stay off the wet stairs. |
| rhosyn.flow.Torrent | flow.Torrent | Torrent! Hands to the rail, back from the edge. |

| Id | Speaker | Trigger | Line |
| --- | --- | --- | --- |
| rhosyn.branch.01.npc | warden | branch.01 | The third landing is closed after dark. Where are you bound? |
| rhosyn.branch.01.a | player | branch.01 | To the Archive. |
| rhosyn.branch.01.a.reply | warden | reply to branch.01.a | Then the Archive lamp is lit. Mind the lower steps. The scribes leave ink on them. |
| rhosyn.branch.01.b | player | branch.01 | Nowhere. Just looking. |
| rhosyn.branch.01.b.reply | warden | reply to branch.01.b | Looking is allowed. Touching the rail is not. Keep your hands in your pockets. |
| rhosyn.branch.02.npc | warden | branch.02 | Did you see anyone on the gate stairs this morning? |
| rhosyn.branch.02.a | player | branch.02 | Only the river. |
| rhosyn.branch.02.a.reply | warden | reply to branch.02.a | Then the river is a witness. I will ask it later. |
| rhosyn.branch.02.b | player | branch.02 | A man with a loaf under his coat. |
| rhosyn.branch.02.b.reply | warden | reply to branch.02.b | Bread is not a crime. Stealing it is. Thank you. I will find him. |
| rhosyn.branch.03.npc | warden | branch.03 | There is talk of a Torrent. Are you frightened? |
| rhosyn.branch.03.a | player | branch.03 | A little. |
| rhosyn.branch.03.a.reply | warden | reply to branch.03.a | Good. Fear keeps your feet on the rope. Go to the tower if the bell rings. |
| rhosyn.branch.03.b | player | branch.03 | Not at all. |
| rhosyn.branch.03.b.reply | warden | reply to branch.03.b | Then you are brave or new. I hope it is the first. Go to the tower if the bell rings. |
| rhosyn.branch.04.npc | warden | branch.04 | The steps need sweeping. Want a day's work? |
| rhosyn.branch.04.a | player | branch.04 | Yes, I will sweep. |
| rhosyn.branch.04.a.reply | warden | reply to branch.04.a | Good. Take the broom from the Post door. Bring it back in one piece. |
| rhosyn.branch.04.b | player | branch.04 | Not today. |
| rhosyn.branch.04.b.reply | warden | reply to branch.04.b | Fair. The stairs are patient. They have had longer. |

---

## Warden Taver Coldwater (taver)

| Id | Trigger | Line |
| --- | --- | --- |
| taver.greet | greet | Evening. Keep to the paths and you will get home. |
| [taver.talk](http://taver.talk).01 | talk | Eleven hundred steps from the gate to the tower. I have counted them twice. They changed once. |
| [taver.talk](http://taver.talk).02 | talk | Hold the rail. The stone is older than your grandmother and no less slippery. |
| [taver.talk](http://taver.talk).03 | talk | I do not mind the climb. I mind the people who stop halfway to admire the view. |
| [taver.talk](http://taver.talk).04 | talk | Nobody goes below the third landing without a warden. The river is bad-tempered down there. |
| [taver.talk](http://taver.talk).05 | talk | My feet know these stairs better than my name. Sometimes I let them answer for me. |
| [taver.talk](http://taver.talk).06 | talk | Nothing has fallen off this stair since the last rain. Keep it that way. |
| [taver.talk](http://taver.talk).07 | talk | Water on the stair means Swift is coming. Water in the stair means it has come already. |
| [taver.talk](http://taver.talk).08 | talk | Bread on the landing is a kindness. Bread in the gorge is a lesson. |
| taver.bark.patrol.01 | bark.patrol | Stair one clear. Stair two clear. Stair three, mind the wet step. |
| taver.bark.patrol.02 | bark.patrol | Third landing, all well. Somebody left a lamp. I have taken it. It is mine until someone claims it. |
| taver.bark.cave.01 | bark.cave | Torrent under the stone. Stairs closed to carts. Walk, do not run. |
| taver.bark.cave.02 | bark.cave | Torrent in the gorge. Stay on the arch and count your steps aloud. |
| taver.bark.cliff.01 | bark.cliff | Rail on your left. Use it. The cliff does not forgive a guess. |
| taver.bark.cliff.02 | bark.cliff | Loose stone above. Stand under the arch until it settles. |
| taver.bark.scaffold.01 | bark.scaffold | Scaffold on the eastern wall. Clip on before you climb. |
| taver.bark.scaffold.02 | bark.scaffold | Ladders on the stairs are for masons only. Use the stone steps, please. |
| taver.time.dawn | time.dawn | Dawn on the stairs. The first carts are late, as always. |
| taver.time.dusk | time.dusk | Dusk. Lamps lit from the bottom up. Mind the top step. |
| taver.time.night | time.night | Night. Stay on the lit stair. The dark is not wicked, only wet. |
| [taver.weather](http://taver.weather).rain | weather.rain | Rain on the stone. Hold the rail or hold nothing. |
| [taver.weather](http://taver.weather).fog | weather.fog | Fog on the stairs. Call out if you cannot see your feet. |
| [taver.weather](http://taver.weather).clear | weather.clear | Clear sky. You can see the whole city from here. It is still crooked. |
| taver.flow.Still | flow.Still | Still water. A good day for stairs. Nothing to fear but your own knees. |
| taver.flow.Steady | flow.Steady | Steady water. Carts on time, bread on time, and nobody happy about it. |
| taver.flow.Swift | flow.Swift | Swift water. Walk slow on the wet steps, and do not wave at the river. |
| taver.flow.Torrent | flow.Torrent | Torrent! Off the stairs, into the arch, and hold the rail. |

| Id | Speaker | Trigger | Line |
| --- | --- | --- | --- |
| taver.branch.01.npc | warden | branch.01 | You are carrying a lamp on the stairs. Is it lit? |
| taver.branch.01.a | player | branch.01 | Yes, it is lit. |
| taver.branch.01.a.reply | warden | reply to branch.01.a | Then keep it low. Lamps dazzle the carts, and the carts do not forgive. |
| taver.branch.01.b | player | branch.01 | No, I am just holding it. |
| taver.branch.01.b.reply | warden | reply to branch.01.b | Then keep it in your pocket. It is a kindness to the stairs. |
| taver.branch.02.npc | warden | branch.02 | Did anyone come up the stair in a hurry this morning? |
| taver.branch.02.a | player | branch.02 | A courier with a scroll. |
| taver.branch.02.a.reply | warden | reply to branch.02.a | Couriers are always in a hurry. I hope it was good news for once. |
| taver.branch.02.b | player | branch.02 | Nobody I noticed. |
| taver.branch.02.b.reply | warden | reply to branch.02.b | Then you noticed nothing. That is a warden's best kind of day. |
| taver.branch.03.npc | warden | branch.03 | One of the stair ties is loose. Have you any rope to spare? |
| taver.branch.03.a | player | branch.03 | Here, take this. |
| taver.branch.03.a.reply | warden | reply to branch.03.a | Good. Rope is worth more than gold on the stairs. |
| taver.branch.03.b | player | branch.03 | Sorry, none. |
| taver.branch.03.b.reply | warden | reply to branch.03.b | Fair. Next time, carry a spare. The stairs will want one. |
| taver.branch.04.npc | warden | branch.04 | The mason says the third landing will be closed for a week. Will you walk the detour? |
| taver.branch.04.a | player | branch.04 | I will walk it. |
| taver.branch.04.a.reply | warden | reply to branch.04.a | Good. Keep to the outside rail. The inside one has a crack. |
| taver.branch.04.b | player | branch.04 | I will find another way. |
| taver.branch.04.b.reply | warden | reply to branch.04.b | Find one that does not go through the river. The river takes what it finds. |

---

## Warden Illian Seth (illian)

| Id | Trigger | Line |
| --- | --- | --- |
| illian.greet | greet | Halt. Name, business, and whether you have eaten. The last is for the gate, not the law. |
| [illian.talk](http://illian.talk).01 | talk | The gate is older than the road. The road is older than most of the opinions about it. |
| [illian.talk](http://illian.talk).02 | talk | Everyone arrives here sure they know the way. Most of them are wrong by one stair. |
| [illian.talk](http://illian.talk).03 | talk | I count the carts in and the carts out. My sums are not perfect, but they are kind. |
| [illian.talk](http://illian.talk).04 | talk | Keep the gate open for honest feet and closed for drunk ones. The drunk ones usually come back. |
| [illian.talk](http://illian.talk).05 | talk | Travellers ask if the city is safe. I tell them it is as safe as anything built on a cliff. |
| [illian.talk](http://illian.talk).06 | talk | Bread comes through this gate before breakfast. I am always hungry at the gate. It is a condition of the post. |
| [illian.talk](http://illian.talk).07 | talk | A stranger with a map is rarely lost. A stranger without one is usually lying. |
| [illian.talk](http://illian.talk).08 | talk | Oort grows every day, wherever you happen to walk. I have watched it grow past my own front door. |
| illian.bark.patrol.01 | bark.patrol | Gate watch changes at the bell. Relieve me kindly. |
| illian.bark.patrol.02 | bark.patrol | Cart through. Oil and flour on board. Let it by. |
| illian.bark.cave.01 | bark.cave | Torrent in the gorge. The river road is shut to carts. Go home by the top path. |
| illian.bark.cave.02 | bark.cave | Torrent sounds from the gate. Lanterns lit in the courtyard. Stay inside the wall. |
| illian.bark.cliff.01 | bark.cliff | Gate steps are wet. Take them with the rail, not your pride. |
| illian.bark.cliff.02 | bark.cliff | Loose stone on the gate arch. The masons are on it. Keep to the far side. |
| illian.bark.scaffold.01 | bark.scaffold | New scaffold on the gate wall. Keep clear of the ropes. The masons are still tying them. |
| illian.bark.scaffold.02 | bark.scaffold | Scaffold planks above the gate. Walk under, never over, until they are pinned. |
| illian.time.dawn | time.dawn | Dawn at the gate. The first bread cart is always the loudest. |
| illian.time.dusk | time.dusk | Dusk. I close the gate at the second bell, not the first. Mind it. |
| illian.time.night | time.night | Night. The gate is shut. You may knock. I may not open. |
| [illian.weather](http://illian.weather).rain | weather.rain | Rain on the gate. The stones shine, and so do the puddles. So does my temper. |
| [illian.weather](http://illian.weather).fog | weather.fog | Fog at the gate. I cannot see the road, so I must trust the road. |
| [illian.weather](http://illian.weather).clear | weather.clear | Clear. The gate looks well. I would not tell the Queen. |
| illian.flow.Still | flow.Still | Still water. A quiet gate. I will finally read the notice I have been ignoring. |
| illian.flow.Steady | flow.Steady | Steady water. The carts run on time. I can be pleasant for a whole hour. |
| illian.flow.Swift | flow.Swift | Swift water. Stand clear of the cart lane and do not argue with the cart. |
| illian.flow.Torrent | flow.Torrent | Torrent. Gate shut, lanterns lit. Stay in the courtyard until the bell says otherwise. |

| Id | Speaker | Trigger | Line |
| --- | --- | --- | --- |
| illian.branch.01.npc | warden | branch.01 | Where are you headed? |
| illian.branch.01.a | player | branch.01 | The Still Pool. |
| illian.branch.01.a.reply | warden | reply to branch.01.a | Go slow past the Archive. Scholars do not look where they walk. |
| illian.branch.01.b | player | branch.01 | Down to the caves. |
| illian.branch.01.b.reply | warden | reply to branch.01.b | Then stop at the Post first. Nobody goes into the caves without a name written down. |
| illian.branch.02.npc | warden | branch.02 | Did you bring anything through the gate? |
| illian.branch.02.a | player | branch.02 | Just bread. |
| illian.branch.02.a.reply | warden | reply to branch.02.a | Bread is welcome. Keep it covered. The gulls have opinions. |
| illian.branch.02.b | player | branch.02 | Some rope and a lantern. |
| illian.branch.02.b.reply | warden | reply to branch.02.b | Rope and lanterns are welcome. Light the lantern inside the gate, not on the road. |
| illian.branch.03.npc | warden | branch.03 | Have you seen the Queen's tower up close? |
| illian.branch.03.a | player | branch.03 | Not yet. |
| illian.branch.03.a.reply | warden | reply to branch.03.a | Then the view will surprise you. Everything else on this cliff does. |
| illian.branch.03.b | player | branch.03 | Yes. It is taller than I expected. |
| illian.branch.03.b.reply | warden | reply to branch.03.b | Everyone says that. The tower agrees with them. |
| illian.branch.04.npc | warden | branch.04 | I am short for the fare. Could you spare a coin? |
| illian.branch.04.a | player | branch.04 | Here. |
| illian.branch.04.a.reply | warden | reply to branch.04.a | Thank you. The gate will not forget it, though the purse might. |
| illian.branch.04.b | player | branch.04 | Sorry, none. |
| illian.branch.04.b.reply | warden | reply to branch.04.b | Honest. That is nearly as good as a coin. |

---

## Sergeant Brakka Dunn (brakka)

| Id | Trigger | Line |
| --- | --- | --- |
| brakka.greet | greet | You, with the good boots. Stay off the scaffold unless you have a clip on. |
| [brakka.talk](http://brakka.talk).01 | talk | I was a sawyer's daughter before I was a sergeant. I still know which end of a plank bites. |
| [brakka.talk](http://brakka.talk).02 | talk | Two thousand bricks, and not one lying about its place. The masons would like that said. |
| [brakka.talk](http://brakka.talk).03 | talk | A house takes eight days if the bread holds. If the bread does not, it takes a month and nobody sleeps. |
| [brakka.talk](http://brakka.talk).04 | talk | Every ladder has a bottom rung and a top rung. Climb between them and you will live to be cross about it. |
| [brakka.talk](http://brakka.talk).05 | talk | The builders lay each brick by hand. That is how the city grows. Slowly, and loudly. |
| [brakka.talk](http://brakka.talk).06 | talk | I do not shout at masons for fun. A fall is the one thing I cannot sweep up. |
| [brakka.talk](http://brakka.talk).07 | talk | A scaffold is a promise made in timber. Keep it, or get down. |
| [brakka.talk](http://brakka.talk).08 | talk | Work pays what it promised. Keep your promises to the wall, and the wall keeps you. |
| brakka.bark.patrol.01 | bark.patrol | Site walk. Four sites, two ladders short, one mason singing. Leave the singing. |
| brakka.bark.patrol.02 | bark.patrol | Hod and trowel counted. Nobody has run off with the good trowel. Yet. |
| brakka.bark.cave.01 | bark.cave | Torrent under the site. Pull the hodmen off the lower planks. Now. |
| brakka.bark.cave.02 | bark.cave | Torrent in the rock. Caves are shut to the careless. Everyone else, stay on the scaffold rail. |
| brakka.bark.cliff.01 | bark.cliff | Edge of the scaffold. Stay inside the rail, not outside it. |
| brakka.bark.cliff.02 | bark.cliff | Stone dropped from the upper course. Helmets are not in this city, so keep your head down. |
| brakka.bark.scaffold.01 | bark.scaffold | Scaffold ropes checked. Anyone climbing, clip on before you lift a foot. |
| brakka.bark.scaffold.02 | bark.scaffold | Planks wet, go slow. A fall takes longer than you think. |
| brakka.time.dawn | time.dawn | Dawn. Ladders first, then the bricks. Never the other way round. |
| brakka.time.dusk | time.dusk | Dusk. Clear the planks before the light goes. I like my sites counted. |
| brakka.time.night | time.night | Night. No climbing after the lamp. Tools in the box, boots by the door. |
| [brakka.weather](http://brakka.weather).rain | weather.rain | Rain on the scaffold. Ropes swell and planks slip. We work slower, or we do not work. |
| [brakka.weather](http://brakka.weather).fog | weather.fog | Fog on the site. Call to each other. Nobody climbs a ladder whose top they cannot see. |
| [brakka.weather](http://brakka.weather).clear | weather.clear | Clear. Good for bricks, good for backs. Hot on the ladders, so mind the sweat. |
| brakka.flow.Still | flow.Still | Still water, quiet site. Mend the scaffold ties while the mud is soft. |
| brakka.flow.Steady | flow.Steady | Steady water, steady wage. The bricks go up at the right pace. |
| brakka.flow.Swift | flow.Swift | Swift water. The lower planks are wet. Hodmen on the high ladders only. |
| brakka.flow.Torrent | flow.Torrent | Torrent! Off the scaffold. Down the ladder, one hand for you and one for the rope. |

| Id | Speaker | Trigger | Line |
| --- | --- | --- | --- |
| brakka.branch.01.npc | warden | branch.01 | Can you lift a hod up the ladder? |
| brakka.branch.01.a | player | branch.01 | Yes, give it here. |
| brakka.branch.01.a.reply | warden | reply to branch.01.a | Good. Load it at the bottom, not the top. The top is for laying. |
| brakka.branch.01.b | player | branch.01 | No, my back is bad. |
| brakka.branch.01.b.reply | warden | reply to branch.01.b | Then sit in the shade and count bricks. Someone must count them. |
| brakka.branch.02.npc | warden | branch.02 | Is the scaffold safe? |
| brakka.branch.02.a | player | branch.02 | I checked it myself. |
| brakka.branch.02.a.reply | warden | reply to branch.02.a | Good. Checking is what keeps us from being pitied. |
| brakka.branch.02.b | player | branch.02 | I have no idea. |
| brakka.branch.02.b.reply | warden | reply to branch.02.b | Honest. Then do not climb it. Ask the mason first, and be sensible. |
| brakka.branch.03.npc | warden | branch.03 | The masons are short on rope. Can you spare some? |
| brakka.branch.03.a | player | branch.03 | I will get some. |
| brakka.branch.03.a.reply | warden | reply to branch.03.a | Bring it to the eastern wall. Tie it short and tie it tight. |
| brakka.branch.03.b | player | branch.03 | Not today. |
| brakka.branch.03.b.reply | warden | reply to branch.03.b | Fair. Tell the mason to ask at the Post. They keep a spare coil. |
| brakka.branch.04.npc | warden | branch.04 | Do you think the house will be done in time? |
| brakka.branch.04.a | player | branch.04 | If the bread holds. |
| brakka.branch.04.a.reply | warden | reply to branch.04.a | It holds when the bakers are not sulking. Go and help carry some. |
| brakka.branch.04.b | player | branch.04 | I hope so. |
| brakka.branch.04.b.reply | warden | reply to branch.04.b | Hope is good. Bricks are better. Pick one up. |

---

## Warden Pell Greywater (pell)

| Id | Trigger | Line |
| --- | --- | --- |
| pell.greet | greet | Name at the cave mouth, if you please. The river prefers names. |
| [pell.talk](http://pell.talk).01 | talk | I have walked the first two caves for nine years and I still say good morning to the water. |
| [pell.talk](http://pell.talk).02 | talk | Diviners go down to read the rivers. I go with them, to carry the lamp and keep my mouth shut. |
| [pell.talk](http://pell.talk).03 | talk | Still is quiet, Steady is working, Swift is wary, Torrent is shouting. I learned those before my letters. |
| [pell.talk](http://pell.talk).04 | talk | I do not read the water. I read the people who read it. They are the ones who lose their footing. |
| [pell.talk](http://pell.talk).05 | talk | A cave is a room with no ceiling you can see. Respect it, or it will remind you. |
| [pell.talk](http://pell.talk).06 | talk | Keep one hand on the wall. The wall is the only thing down here that has been here longer than the river. |
| [pell.talk](http://pell.talk).07 | talk | The lamps are shuttered in the caves. Do not ask me why. Ask the diviners. They enjoy it. |
| [pell.talk](http://pell.talk).08 | talk | In twenty years I have seen one person walk into a cave wrongly. He came out with a new opinion about puddles. |
| pell.bark.patrol.01 | bark.patrol | Lamp check at the mouth. Three lit, two shuttered, one sulking. |
| pell.bark.patrol.02 | bark.patrol | Cave watch changes at dusk. Pell has the lamp, Pell has the bell, Pell has a sore hip. |
| pell.bark.cave.01 | bark.cave | Torrent in the rock. Cave mouths shut. Anyone inside, come out now, lamps first. |
| pell.bark.cave.02 | bark.cave | Cave watch, all clear. Water at the second step. It is only sulking. |
| pell.bark.cave.03 | bark.cave | Torrent noises below. Stay on the top path and count to a hundred. If the bell has not rung, count again. |
| pell.bark.cliff.01 | bark.cliff | Wet rock at the cave mouth. Use the chain, not the wall. |
| pell.bark.cliff.02 | bark.cliff | Loose rock over the lower cave. Stand in the arch until the diviners say go. |
| pell.bark.scaffold.01 | bark.scaffold | The cave-mouth scaffold is for diviners only. Keep your boots off the lower ties. |
| pell.bark.scaffold.02 | bark.scaffold | Ties on the cave scaffold checked this morning. Check them again before you lean. |
| pell.time.dawn | time.dawn | Dawn at the cave mouth. The river is always quieter before the bread. |
| pell.time.dusk | time.dusk | Dusk. Shutter the lamps on the way down, not up. |
| pell.time.night | time.night | Night. Caves are closed after the bell. Knock if it is urgent. Nothing down there is urgent. |
| [pell.weather](http://pell.weather).rain | weather.rain | Rain runs into the caves. The river likes that. I do not. |
| [pell.weather](http://pell.weather).fog | weather.fog | Fog at the mouth. The river sounds closer than it is. Trust the bell, not the noise. |
| [pell.weather](http://pell.weather).clear | weather.clear | Clear. Good light to read by. Bad light to hide from the river. |
| pell.flow.Still | flow.Still | Still water in the rock. The lamps can be lit, and nobody argues. |
| pell.flow.Steady | flow.Steady | Steady water, steady lamps. The diviners are happy, and so am I. |
| pell.flow.Swift | flow.Swift | Swift water. The second step is wet. Diviners go down in pairs. |
| pell.flow.Torrent | flow.Torrent | Torrent! Cave mouths shut. Stay back from the edge, and out of the spray. |

| Id | Speaker | Trigger | Line |
| --- | --- | --- | --- |
| pell.branch.01.npc | warden | branch.01 | Do you have a lamp? |
| pell.branch.01.a | player | branch.01 | Yes, a good one. |
| pell.branch.01.a.reply | warden | reply to branch.01.a | Good. Keep it shuttered until you reach the third step. |
| pell.branch.01.b | player | branch.01 | No. |
| pell.branch.01.b.reply | warden | reply to branch.01.b | Then take one from the rack by the chain. Return it. The rack remembers. |
| pell.branch.02.npc | warden | branch.02 | Did you hear the river last night? |
| pell.branch.02.a | player | branch.02 | Yes, it was loud. |
| pell.branch.02.a.reply | warden | reply to branch.02.a | It is always loud at night. It likes to be heard when nobody can argue. |
| pell.branch.02.b | player | branch.02 | No, I slept through it. |
| pell.branch.02.b.reply | warden | reply to branch.02.b | Lucky. The river likes sleepers. It keeps them company. |
| pell.branch.03.npc | warden | branch.03 | Have you been to the Lowhollow? |
| pell.branch.03.a | player | branch.03 | What is the Lowhollow? |
| pell.branch.03.a.reply | warden | reply to branch.03.a | The deepest cave under the cliff. Warden Mirren keeps it. You will not go there without her. |
| pell.branch.03.b | player | branch.03 | Only in stories. |
| pell.branch.03.b.reply | warden | reply to branch.03.b | Stories are safer. Keep to them until you are invited. |
| pell.branch.04.npc | warden | branch.04 | Would you help carry the diviners' bags? |
| pell.branch.04.a | player | branch.04 | Yes, gladly. |
| pell.branch.04.a.reply | warden | reply to branch.04.a | Good. Heavy bags are the best teachers. Mind your back on the stairs. |
| pell.branch.04.b | player | branch.04 | Not today. |
| pell.branch.04.b.reply | warden | reply to branch.04.b | Then I will carry them myself and complain. It is a warden's favourite pastime. |

---

## Warden Mirren Lowhollow (mirren)

Keeper of the Lowhollow, the deepest cave under the cliff. The most serious of the six, and quietly kind.

| Id | Trigger | Line |
| --- | --- | --- |
| mirren.greet | greet | Quiet, please. The water below is listening. So am I. |
| [mirren.talk](http://mirren.talk).01 | talk | The Lowhollow has no bottom I have found. I stopped looking. It has stopped looking back, which is a relief. |
| [mirren.talk](http://mirren.talk).02 | talk | I keep the lamp at the top of the stair and the oil at the bottom. The rest is the river's business. |
| [mirren.talk](http://mirren.talk).03 | talk | Diviners come to me first, and their faces tell me how far they went. Their faces are honest. Their mouths are not. |
| [mirren.talk](http://mirren.talk).04 | talk | Still water down here sounds like a held breath. I wait with it. It is the kindest thing I know. |
| [mirren.talk](http://mirren.talk).05 | talk | The first warden who kept this cave is cut into the stone by the stair. I touch it each morning. It is a small debt. |
| [mirren.talk](http://mirren.talk).06 | talk | Nobody comes down without a name. I write it in the book in pencil, so I can be wrong in peace. |
| [mirren.talk](http://mirren.talk).07 | talk | Some ask if I am lonely. I am not. The river talks enough for two. |
| [mirren.talk](http://mirren.talk).08 | talk | Go gently on the lower steps. They are worn with a thousand years of attention. |
| mirren.bark.patrol.01 | bark.patrol | Lowhollow stair. One lamp lit, one spare. Keep the spare lit too, in case. |
| mirren.bark.patrol.02 | bark.patrol | Change of watch at the bell. I stay on until the lamp is trimmed. |
| mirren.bark.cave.01 | bark.cave | Torrent under the rock. The Lowhollow is shut. Anyone below, up the stair now, slowly. |
| mirren.bark.cave.02 | bark.cave | Lowhollow, all counted. Four in, four out. Good work, all of you. |
| mirren.bark.cave.03 | bark.cave | Torrent sounds in the deep. Stay on the stair. The deep does not need company. |
| mirren.bark.cliff.01 | bark.cliff | Loose stone above the stair. Use the chain. The chain is older than me and has never lied. |
| mirren.bark.cliff.02 | bark.cliff | Wet step at the bottom of the Lowhollow. Hand on the rope, eyes on your feet. |
| mirren.bark.scaffold.01 | bark.scaffold | Scaffold at the Lowhollow mouth is for diviners only. Clip on, or stay up top. |
| mirren.bark.scaffold.02 | bark.scaffold | The lower ties are new. Tug them. Do not trust them. |
| mirren.time.dawn | time.dawn | Dawn. The deep is cooler. Light a lamp before you go down, not after. |
| mirren.time.dusk | time.dusk | Dusk. Count the names in the book before the bell. |
| mirren.time.night | time.night | Night. The Lowhollow is shut. Go home, and tell the river I said goodnight. |
| [mirren.weather](http://mirren.weather).rain | weather.rain | Rain on the cliff. It finds the cracks, so I check the cracks. |
| [mirren.weather](http://mirren.weather).fog | weather.fog | Fog above. Down here it does not matter. I keep the chain tight anyway. |
| [mirren.weather](http://mirren.weather).clear | weather.clear | Clear above. The deep has no weather. It is an easy thing to be jealous of. |
| mirren.flow.Still | flow.Still | Still water down here. The stair is dry. A good week for reading and mending. |
| mirren.flow.Steady | flow.Steady | Steady water. The lamp burns well and the book is tidy. Good. |
| mirren.flow.Swift | flow.Swift | Swift water in the deep. I keep the top step clear and the spare lamp lit. |
| mirren.flow.Torrent | flow.Torrent | Torrent! The Lowhollow is shut. Up the stair. Lamps first, then names, then feet. |

| Id | Speaker | Trigger | Line |
| --- | --- | --- | --- |
| mirren.branch.01.npc | warden | branch.01 | Are you here to go down? |
| mirren.branch.01.a | player | branch.01 | Yes, if I may. |
| mirren.branch.01.a.reply | warden | reply to branch.01.a | Then give me your name first, and your reason. The reason matters more than the name. |
| mirren.branch.01.b | player | branch.01 | Just looking. |
| mirren.branch.01.b.reply | warden | reply to branch.01.b | Then look from the top step. It is a better view from there. |
| mirren.branch.02.npc | warden | branch.02 | Did anyone come up from the deep today? |
| mirren.branch.02.a | player | branch.02 | Two diviners, I think. |
| mirren.branch.02.a.reply | warden | reply to branch.02.a | Two names in the book, then. Thank you for remembering. Few do. |
| mirren.branch.02.b | player | branch.02 | I did not see anyone. |
| mirren.branch.02.b.reply | warden | reply to branch.02.b | Then I shall ask the river. It is a poor witness, but a loyal one. |
| mirren.branch.03.npc | warden | branch.03 | Do you ever feel afraid down here? |
| mirren.branch.03.a | player | branch.03 | Yes. |
| mirren.branch.03.a.reply | warden | reply to branch.03.a | Good. Fear keeps the chain in your hand. Keep it there. |
| mirren.branch.03.b | player | branch.03 | No. |
| mirren.branch.03.b.reply | warden | reply to branch.03.b | Then you have not been down far enough. You will, one day. Carry a spare lamp. |
| mirren.branch.04.npc | warden | branch.04 | Can you spare an hour to carry oil up from the bottom? |
| mirren.branch.04.a | player | branch.04 | Gladly. |
| mirren.branch.04.a.reply | warden | reply to branch.04.a | Then bring it up slowly. The stair remembers the careless. |
| mirren.branch.04.b | player | branch.04 | Not now. |
| mirren.branch.04.b.reply | warden | reply to branch.04.b | Then wait. The oil is patient, and so am I. |

---

## Change log

- 26 Nov 2026: v1.0 drafted. Six wardens, with the Lowhollow keeper Mirren added as a new name.
