> Dialogue for the eight elders of Oort: the people who remember how the city grew. Voice follows the Content Bible: short lines, concrete nouns (stone, bread, rope, water), never explain the magic. Elders are proud, a little tired, and fond of arguing about the old days.

## How the data works

<b>Tiers.</b> Each elder's memory stories change with <code>buildings_seen_finished</code>, the number of finished buildings the player has seen in the current save.

| Tier key | Buildings seen | Use |
| --- | --- | --- |
| <code>seen_few</code> | 0 to 4 | New player, early city |
| <code>seen_some</code> | 5 to 14 | Town is taking shape |
| <code>seen_many</code> | 15 or more | Built-up city, long play |

<b>IDs.</b> Each line has a key you can use in code. Pattern: <code><elder>_<type>_<number></code>. Types: <code>greet</code>, <code>line</code>, <code>branch</code>, <code>story</code>.

<b>Branches.</b> Each branch is a prompt the player can pick, with two choices. The elder answers each choice once, then the exchange ends and the elder returns to idle lines.

<b>Memory stories.</b> Each story is about 150 words. The core is shared across tiers, and the last paragraph changes per tier. Play the core and the matching tier paragraph in order.

<b>Elder list</b>

| # | Elder | Place | Keeps |
| --- | --- | --- | --- |
| 1 | Hesketh Mossgate | Mason's Yard | Old walls and the first course |
| 2 | Ama Wendrel | The Daily Loaf | Bread through the hungry years |
| 3 | Piran Cliffward | Cliff Gate stairs | The first rope and the stairs |
| 4 | Edda Rushbank | Gauge Pillar | The notched stick of river days |
| 5 | Gaelen Hollowfield | Still Pool | The reading and the water's moods |
| 6 | Sigrun Lanternhold | Rope-and-Lantern Market | Lamps and oil |
| 7 | Nessa Brackwater | Fourth Ledge | Cradles and doorways |
| 8 | Corvin Ashgrove | Sawpit | The cypress and the pit |

---

## 1. Hesketh Mossgate

<b>Role:</b> Retired mason, Mason's Yard. <b>Voice:</b> gruff, counts things, hates fuss.

<b>Greeting</b> (<code>hesketh_greet_01</code>): "Mind the dust. I have swept this bench for sixty years and it still comes back."

| ID | Trigger | Line |
| --- | --- | --- |
| hesketh\_line\_01 | Idle | A brick laid well is a promise kept by someone you will never meet. |
| hesketh\_line\_02 | Idle | Stone was here before the stairs. We only argued about where to put them. |
| hesketh\_line\_03 | Idle | My hands shake now. They still know the trowel. |
| hesketh\_line\_04 | Idle | Course by course. That is the only way anything tall was ever built. |
| hesketh\_line\_05 | Shortage (stone) | The quarry cart came late when I was young too. Some things do not change. |
| hesketh\_line\_06 | Scaffold seen | Put your weight on the scaffold, not the wall. The wall has enough to carry. |
| hesketh\_line\_07 | Builders at work | Watch the young ones on the ladders. Watching is most of the job. |
| hesketh\_line\_08 | Player idle near yard | Go on. Build something. Even a bad wall is a wall. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| hesketh\_branch\_1 | "What was your first wall like?" | The first one leaned like a drunk. I learned to lean with it, not against it. |
| hesketh\_branch\_1 | "Can I help sweep?" | Sweep the east side. The west side was my son's, and it still lists. |
| hesketh\_branch\_2 | "Why did you stop climbing?" | Every morning I stand at the ladder's foot. The knees have other ideas. |
| hesketh\_branch\_2 | "Let me carry your trowel." | Take it, and mind the edge. It is sharper than my temper. |
| hesketh\_branch\_3 | "What was the Cliffhouse like before the stairs?" | Cliff and rope, a hook and a prayer. The stairs came later, for the sensible. |
| hesketh\_branch\_3 | Say nothing and nod. | Good. Silence is the cheapest mortar there is. |

<b>Story 1: The First Course</b> (<code>hesketh_story_1</code>)

Sixty-one years back, the Mason's Yard was a shelf of mud and a promise. Dell Stoneway, our foreman, swore the first wall would never stand. He said the river would take it in a Swift month. So we laid it slow. Hod up the ladder, one brick, mortar, tap, next. My hands bled through the cloth. A boy named Tomas cried over a cracked brick, and I told him the crack was only the wall's first opinion. We laid that first course in nine days. When the Torrent came in autumn, it rolled past the foot of the wall and did not touch the stone. Dell came down the ladder and said nothing for a long time. Then he laid his palm flat on the bricks, as if feeling for a pulse.

- <code>seen_few</code>: There was only one wall to show for it then. I counted every brick twice to be sure it was real.
- <code>seen_some</code>: By now there were a dozen walls on the yard, and I had scratched my mark into the first course of each one with a nail.
- <code>seen_many</code>: There are more walls than I can count now, and I stopped trying. The young ones ask which course is mine. I show them the first and say nothing, and they understand.

<b>Story 2: The Scaffold Lesson</b> (<code>hesketh_story_2</code>)

The winter after the Torrent, the quarry flooded, and we cut from fallen stone under the cliff. It is harder work and worse for the lungs. We were raising the east wall of the Still Pool hall when the top plank of a scaffold tipped. Young Ilse, sixteen, fell six courses. She lived. The planks held her, the way they were meant to, because Dell had made us pin every board to the ledger with two oak pegs, and I had grumbled about the time it cost. After that I never let a scaffold go up unlevelled. I check each one with a water line and a grudge, every morning. The boys call me the Plumb Dog. I do not mind the name. It has kept more people on the ladders than any speech I have made.

- <code>seen_few</code>: Ilse still climbs, though she never goes above the fourth rung. She says that is high enough.
- <code>seen_some</code>: Ilse runs the east yard now, and she has pegged every scaffold on it the way Dell taught us.
- <code>seen_many</code>: Every scaffold on the cliff is pegged. Ilse signs each one off herself, and nobody has fallen from a sound one since.

---

## 2. Ama Wendrel

<b>Role:</b> First baker, The Daily Loaf. <b>Voice:</b> warm, bossy, always feeding someone.

<b>Greeting</b> (<code>ama_greet_01</code>): "Sit. You look like bread that was left out too long. Eat first, then wonder."

| ID | Trigger | Line |
| --- | --- | --- |
| ama\_line\_01 | Idle | Bread goes stale faster than water goes wrong. |
| ama\_line\_02 | Idle | The oven remembers. Let it warm before you ask it for anything. |
| ama\_line\_03 | Windmill stopped | When the windmill stops, the whole ledge goes quiet by noon. |
| ama\_line\_04 | Idle | I have fed three generations of masons. They never say thank you. They just come back. |
| ama\_line\_05 | Idle | Flour in the sack, salt in the crock, and a little patience in the middle. |
| ama\_line\_06 | Shortage (bread) | Hungry people build slow walls. Feed the builders first. |
| ama\_line\_07 | Hungry player | I remember when we had one loaf a day and drew lots for the heel. |
| ama\_line\_08 | Player near oven | Eat, and then tell me what you saw on the stairs. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| ama\_branch\_1 | "Why do you bake for the builders first?" | Because a builder who has eaten keeps laying bricks. A hungry one only complains. |
| ama\_branch\_1 | "Can I take a loaf?" | Take the heel. Nobody else wants it, and it is the best part. |
| ama\_branch\_2 | "Did the river teach you to bake?" | No. The river taught me to be patient. Bread is patience you can eat. |
| ama\_branch\_2 | "Tell me about the first oven." | It was cold, and so was I. Sit closer and I will tell you the rest. |
| ama\_branch\_3 | "Is the windmill really that important?" | Without it, the bakery stops, then the market, then the whole town. Missing bread ends more cities than fire. |
| ama\_branch\_3 | "Surely the stewards handle that." | Stewards handle paper. I handle flour. Guess which one fills bellies. |

<b>Story 1: The Dry Year Loaf</b> (<code>ama_story_1</code>)

Three summers past the first oven, the river went Still for forty days, and the windmill wheel stuck in the mud. We had flour for two more mornings. I could have baked for the rich on the upper ledges and let the masons go hungry, and some of the court said that was sense. Instead I cut every loaf into quarters and gave each builder a corner of the heel, the part nobody wants, and I told them it was the best part. They laughed. Then they went back to the wall and laid another course before the sun was up. A builder who has eaten keeps working, and a city that keeps working does not need prophets to tell it the weather. The windmill turned again on the forty-first morning. We had one crust left, and we ate it at the oven door.

- <code>seen_few</code>: There were only a handful of us then, and we shared one oven. It was enough to keep the walls rising.
- <code>seen_some</code>: By then five ovens ran along the ledge, and carts came through before dawn with flour from three mills.
- <code>seen_many</code>: The ovens never cool now. The bakers' children have children, and not one of them has known a hungry morning. That is how I know we did it right.

<b>Story 2: The Oven Under the Stairs</b> (<code>ama_story_2</code>)

The first oven was not built on the ledge. It was built in the cave under the third landing, where the air stays warm and the river hums under the stone. I had a bad back and a worse temper, and I took the cave because nobody else wanted it. That first winter I sat at the oven every night and talked to the dark, the way you talk to a cat you are trying to befriend. The loaves came out a little strange, a little sweet, and the masons ate them anyway. A scholar once asked whether the river had taught me to bake. I told him the river had only taught me patience. The stones are still warm when the river is Steady. I still leave the first loaf of each week on the sill for whoever came down the stairs hungriest.

- <code>seen_few</code>: Only a few came down the stairs for bread then, so the sill rarely held more than one loaf.
- <code>seen_some</code>: A queue now forms on the third landing before dawn, and I have had to ask the wardens to keep the stairs clear.
- <code>seen_many</code>: The oven has its own street now. Children run past it singing about warm stones, and I pretend not to hear the song I wrote for them.

---

## 3. Piran Cliffward

<b>Role:</b> First to climb the Cliff Gate stairs, now retired climber. <b>Voice:</b> bold, boastful, fond of the past.

<b>Greeting</b> (<code>piran_greet_01</code>): "Ha! Another one who thinks the stairs are the hard part."

| ID | Trigger | Line |
| --- | --- | --- |
| piran\_line\_01 | Idle | The stairs were a mistake, and I made them anyway. That is the best kind of mistake. |
| piran\_line\_02 | Idle | Every peg in the cliff has a story. Most of them end with me swearing. |
| piran\_line\_03 | Torrent | Torrent day. I hope the stairs remember who put in the pegs. |
| piran\_line\_04 | Idle | Look at the gate. Older than the road, and older than most of the opinions about it. |
| piran\_line\_05 | Carts on stairs | Carts! On my stairs! I may weep, or I may just stare. |
| piran\_line\_06 | Player climbing | Use the pegs. Trust the pegs. Do not trust the rock. |
| piran\_line\_07 | Shortage (timber) | No planks for the rails this week. Do not tell the donkeys. |
| piran\_line\_08 | Player near gate | Go on up. The view is worth the knee trouble. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| piran\_branch\_1 | "How did you climb the first stairs?" | With a rope that smelled of goats and an opinion that stairs were a mistake. |
| piran\_branch\_1 | "That sounds dangerous." | It was. I was more dangerous than the cliff, mostly to myself. |
| piran\_branch\_2 | "Why did you build the third landing?" | Nobody wanted it. That is the only reason I needed. |
| piran\_branch\_2 | "Can I sit on it?" | Only on the third step. The others are for people with knees. |
| piran\_branch\_3 | "What do you think of the new stairs?" | They are too clean. The old ones had character, and a few bruises. |
| piran\_branch\_3 | "They look sturdy to me." | Sturdy, yes. But you should see what they looked like in a Swift week. |

<b>Story 1: The First Rope</b> (<code>piran_story_1</code>)

I was the first to climb the Cliff Gate stairs, though I was not the first to want to. The stone was wet from a Swift week, and the handholds were only where the river had chewed them. I had a rope and a belt full of pegs, and an opinion that the stairs were a mistake. Halfway up, the rope snapped against a spur. I hung there with my cheek against the rock for the length of a long breath. Then I found a crack the water had opened, pushed a peg into it, and stood on the peg. By nightfall we had nine pegs and a rope tied to them. The next morning a donkey climbed the same line with a load of cut stone on its back. The donkey did not care about my heroics. It cared about the peg.

- <code>seen_few</code>: There was no real road then, only my rope and a hope. The donkey was the first traveller, and for a while the only one.
- <code>seen_some</code>: The pegs became rails, the rails became steps, and carts began to use the gate on market days.
- <code>seen_many</code>: The stairs carry the whole city up and down now, and nobody thinks of the rope. Only I do, and only when the wind is up.

<b>Story 2: The Stair Nobody Wanted</b> (<code>piran_story_2</code>)

The third landing was the one nobody wanted to build. It was too steep to hold a bench and too narrow for two people to pass. Everyone agreed it was a waste of stone. I built it anyway, in a stubborn week when I had nothing else to do. I cut the steps from the wall of the gorge, a hand's width at a time, and I wore the edges round with my own boots. Then I sat on the third step and waited. For a month nobody used it. Then a warden carrying a lamp stopped to rest. Then a scholar. Then two lovers who had quarrelled and needed somewhere to sulk. Within a year it was the busiest landing in the city, and it was the one nobody had wanted.

- <code>seen_few</code>: There is a single worn dip where my boots went. I still rest in it when my legs complain.
- <code>seen_some</code>: There are seven landings now, and the third is still the busiest, which the other six resent.
- <code>seen_many</code>: The stairs wind up the cliff like ivy. Every landing has a name, and every name came from someone who sat down for a rest.

---

## 4. Edda Rushbank

<b>Role:</b> Keeper of the river tally, Gauge Pillar. <b>Voice:</b> precise, numerical, dry, honest to a fault.

<b>Greeting</b> (<code>edda_greet_01</code>): "Do not stand under the gauge. It likes a clear line."

| ID | Trigger | Line |
| --- | --- | --- |
| edda\_line\_01 | Idle | Still, three days. Steady, one. Swift, two. I have not forgotten a single one. |
| edda\_line\_02 | Idle | The river does not care what we would prefer. That is why I keep the notches. |
| edda\_line\_03 | Still day | Still again. Good. Nothing is breaking, so I can count the rest. |
| edda\_line\_04 | Swift day | Swift. Tell the bakers. Tell the masons. Tell whoever owes me a notch. |
| edda\_line\_05 | Torrent day | Torrent! Ring the bell once for the change. Twice, if you are frightened. |
| edda\_line\_06 | Idle | My mother kept the first stick. I was nine and thought it was a toy. |
| edda\_line\_07 | Hungry player | Flour follows the river, and the river follows nothing. Eat before the Swift weeks. |
| edda\_line\_08 | Player near pillar | Read the sticks before you ask me anything. The answer is usually there. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| edda\_branch\_1 | "Have you ever lied on the stick?" | Never. Sometimes I have wished I could. The notches are the only honest thing in Oort. |
| edda\_branch\_1 | "Why do the bakers care?" | A baker who sees three Swift weeks before a Torrent plans her flour. That is the whole purpose of a tally. |
| edda\_branch\_2 | "What happens if the bell rings twice?" | It means a warning. Get to the high ground, then ask questions. |
| edda\_branch\_2 | "Can I ring it?" | You may ring it once. Ring it twice and I will know you are being foolish. |
| edda\_branch\_3 | "Will the river ever stop changing?" | No. But it changes in patterns, and patterns can be written down. |
| edda\_branch\_3 | "That sounds lonely." | It is quiet, which is not the same thing. The pillar gets plenty of company. |

<b>Story 1: The Notched Stick</b> (<code>edda_story_1</code>)

Every Still, Steady, Swift and Torrent day goes on a stick of cypress, one notch apiece. The stick hangs by the gauge pillar where anyone can read it. My mother kept the first stick. I was nine when she handed it to me, and I thought it was a toy. Forty years later I know the stick is the only record that matters to people who cannot read the Archive. A baker can see that three Swift weeks came before a Torrent, and she plans her flour. A mason can see the bad months and keeps his savings. I have never once told a lie on the stick. Sometimes I have wished I could. The river does not care what we would prefer, and the notches are honest about it.

- <code>seen_few</code>: The stick is short yet, a few hand-spans of notches, and most of them are Steady.
- <code>seen_some</code>: The stick has grown long enough that I have started a second, and the wardens have asked for a copy.
- <code>seen_many</code>: There are twelve sticks on the pillar now, hung in a row like organ pipes. The children learn to read them before they learn the Archive.

<b>Story 2: The Night the Bell Rang Twice</b> (<code>edda_story_2</code>)

The gauge bell rings once for a day of change and twice for a warning. In all my years I had heard the double toll only twice. The second time was the night the Torrent came early. I was alone at the pillar with the lamp swinging in the spray. The water rose a finger's width every breath, and the wardens were still on the far side of the plaza. I pulled the bell rope with both hands and rang the warning until my palms burned. People came out of their houses in their nightclothes, carrying children and bread. They reached the high ground with minutes to spare. The gutter where I stood is under three hand-spans of silt now. I still stand in it on the anniversary, to remember the water's temper.

- <code>seen_few</code>: Only the lower houses were lost that night. We rebuilt them stone by stone within the season.
- <code>seen_some</code>: The gauge rope is longer now, and the bell has a second striker, so one bell can warn twice without a fool holding it.
- <code>seen_many</code>: The city never sleeps through a double toll now. Every house has a lamp at its door and a basket beside it, and nobody has to be fetched.

---

## 5. Gaelen Hollowfield

<b>Role:</b> Former diviner, now keeper of the Still Pool. <b>Voice:</b> slow, wry, patient, never explains the magic.

<b>Greeting</b> (<code>gaelen_greet_01</code>): "Good. You have two eyes to see the water with. I have one and a bit."

| ID | Trigger | Line |
| --- | --- | --- |
| gaelen\_line\_01 | Idle | The water keeps its own counsel. Sit, and it may share some. |
| gaelen\_line\_02 | Idle | I read the cave mouth for twenty-two years. Now I read the people who read it. |
| gaelen\_line\_03 | Still day | Still water. Good. Even the river needs a rest from being interesting. |
| gaelen\_line\_04 | Torrent day | Torrent. Stay back from the edge, and stay back from the foam most of all. |
| gaelen\_line\_05 | Idle | I see the current's shape now, not just its colour. One eye teaches you that. |
| gaelen\_line\_06 | Idle | The Pool hums when someone has a question. Listen for it. |
| gaelen\_line\_07 | Hungry player | Even a diviner has to eat. The water does not mind waiting for us to finish. |
| gaelen\_line\_08 | Player near basin | Keep your hands dry on the stone. The surface remembers wet fingers. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| gaelen\_branch\_1 | "How did you lose your eye?" | A Torrent. A spray of foam, and the light went out on that side. |
| gaelen\_branch\_1 | "I'm sorry." | Do not be. I see the river better now, and the river is the only thing I ever wanted to see. |
| gaelen\_branch\_2 | "Can you read my mood?" | You are Swift today. Your hands cannot keep still. Breathe, and the water will settle. |
| gaelen\_branch\_2 | "What does the Pool say about me?" | It says you walked a long way to ask. That is not a bad thing to be told. |
| gaelen\_branch\_3 | "Why did the Pool stop once?" | Nobody knows. We only know it listened, and then it began to turn again. |
| gaelen\_branch\_3 | "Do you think it will stop again?" | Yes. And when it does, sit with it. Stillness is not an ending. |

<b>Story 1: The Eye in the Foam</b> (<code>gaelen_story_1</code>)

I was a diviner for twenty-two years before a Torrent took my left eye. I was reading the cave mouth under the Lowhollow, with a rope round my waist and a stick to test the flow. The water came from nowhere. A spray of foam struck my face, and the light went out on that side. People say I should be bitter. I am not, quite. A diviner with one eye reads the river with the other one more carefully. I see the shape of the current now, not just its colour. The Pool keeps me, and I keep the Pool. In the mornings I sit by the stone basin and let the water settle until it shows me which mood it is in. I tell the younger ones what I see. They think I am clever. I am only patient, and a little bit blind.

- <code>seen_few</code>: Few came to the Pool to listen then. I sat with the water, and that was enough.
- <code>seen_some</code>: Scholars and workers now queue to hear the reading, and I must ask them to speak quietly so the surface stays calm.
- <code>seen_many</code>: The Still Pool hums with questions all day, and I answer them in order. The water has never once complained, which is more than I can say for the scholars.

<b>Story 2: The Pool That Stayed Still</b> (<code>gaelen_story_2</code>)

There was a winter when the Pool stopped moving. For nine days the water in the stone basin lay flat as a mirror, and no reading came. The diviners argued in the hall. Some wanted to drain the basin and clear the channel. Some wanted to sing. I sat by it each dawn with my hand over the edge and felt nothing but cold. On the ninth morning a single bubble rose at the centre, as if someone had breathed under the stone. The pool began to turn. Nobody ever found out why. We wrote it in the Archive as Still, and under it, in smaller hand, we wrote: it listened. Some say the note is foolish. I think it is the most honest line in the book.

- <code>seen_few</code>: The note sits alone at the bottom of a page. I still read it when I need reminding that the water answers when it is ready.
- <code>seen_some</code>: We have added more notes under that line, each one a stillness that ended, each signed by someone who waited.
- <code>seen_many</code>: The Archive has a whole shelf of stillnesses now. The water has been quiet many times since, and each time someone has sat with it until it spoke.

---

## 6. Sigrun Lanternhold

<b>Role:</b> First lamplighter, Rope-and-Lantern Market. <b>Voice:</b> merry, practical, careful with light and fire.

<b>Greeting</b> (<code>sigrun_greet_01</code>): "Keep close to the lamp, friend. Dark has a way of making roads of its own."

| ID | Trigger | Line |
| --- | --- | --- |
| sigrun\_line\_01 | Idle | A lamp is a small promise that someone will come back before morning. |
| sigrun\_line\_02 | Idle | Trim the wick, then trim it again. Nobody thanks the wick. |
| sigrun\_line\_03 | Night | Night on the ledge. Keep to the lamps and you will get home dry. |
| sigrun\_line\_04 | Torrent day | Torrent! Douse the stall fires and bring the children in. |
| sigrun\_line\_05 | Shortage (oil) | No oil this week. We are down to tallow and hope. |
| sigrun\_line\_06 | Idle | I burned my fingers on my first torch for a year. The scars are my good luck. |
| sigrun\_line\_07 | Market open | Prices go up with the water and down with my temper. Mind the cask. |
| sigrun\_line\_08 | Player near lantern | Do not put your face too close to the flame. It has no manners. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| sigrun\_branch\_1 | "Why did you start lighting the ledge?" | A child walked home from the windmill without a fright. That was the reason. |
| sigrun\_branch\_1 | "That must have been hard work." | Every night for a month. Hard, yes, but the lamps do the work now. |
| sigrun\_branch\_2 | "How is the oil shared?" | We bought a barrel together, and split it. It cost less, and everyone complained equally. |
| sigrun\_branch\_2 | "Can I help run the cask ledger?" | Only if you can count to ten without wanting to argue with the numbers. |
| sigrun\_branch\_3 | "Are lanterns safe in a Swift week?" | Mostly. Hang them low and keep the wicks trimmed. Wind has no respect for brass. |
| sigrun\_branch\_3 | "What about in a Torrent?" | Then take the lantern down and go to high ground. A light in a flood is a waste of a good flame. |

<b>Story 1: The First Lantern on the Fourth Ledge</b> (<code>sigrun_story_1</code>)

Before the first lantern, the Fourth Ledge was a place people fell from in the dark. I carried a pitch-torch round every night for a year and burned my fingers on it so often that the scars are still there. The masons wanted a light for the stairs. The scholars wanted one for the Archive. The wardens wanted a light they could see from the gate. So I hung a lantern on a hook beside the first house, and filled it with tallow and a wick I had spun myself. It went out in the wind. I climbed up and lit it again. I did this every night for a month. Then one evening a child walked home from the windmill without a fright, and I knew that was the whole reason for lamps.

- <code>seen_few</code>: Four lanterns hang on the ledge now, and I have trimmed every wick by hand.
- <code>seen_some</code>: The lanterns line the whole ledge, and the lamplighter's boy runs the stairs with a pole and a happy shout.
- <code>seen_many</code>: Every street in Oort has its lamp, and every lamp has a Sigrun-wick in it. I am told the tradition is older than I am. I am not going to correct them.

<b>Story 2: Oil and Patience</b> (<code>sigrun_story_2</code>)

Oil was the trouble. The chandlers sold it by the jar, and the jar was never full, and the price rose with the river as if the river took a cut. I went down to the market steps one Still morning and asked a dyer named Fenwick Dye how much oil his tub used. He told me, and I did sums on the back of a lamp wick. If we bought a barrel together and split it among the ledge houses, we would pay half the price for twice the light. It took a month of arguing and two broken pots. Fenwick sat in the middle of it and said nothing, which was the wisest thing anyone did that season. In the end we had a shared cask, a shared ledger, and a shared stair to carry it up. The lamps have burned all winter since.

- <code>seen_few</code>: The shared cask is small and the ledger short, but the lamps stayed lit through the cold.
- <code>seen_some</code>: The ledger has its own shelf in the Rope-and-Lantern Market, and three other ledges have copied it.
- <code>seen_many</code>: The cask system spans the whole cliff. Some say a steward proposed it. I know it was Fenwick's silence that made it work.

---

## 7. Nessa Brackwater

<b>Role:</b> Midwife, oldest house on the Fourth Ledge. <b>Voice:</b> tender, direct, practical, kind without fuss.

<b>Greeting</b> (<code>nessa_greet_01</code>): "You are taller than when you came up the stairs. Or the stairs got shorter."

| ID | Trigger | Line |
| --- | --- | --- |
| nessa\_line\_01 | Idle | I have caught a great many babies. Every one of them came out angry at the cold. |
| nessa\_line\_02 | Idle | Warm hands, dry cloth, steady voice. That is most of midwifery. |
| nessa\_line\_03 | Night | Night on the ledge. If the lamp goes out, a baby may come anyway. Keep one lit. |
| nessa\_line\_04 | Shortage (bread) | Mothers need bread more than they need advice. Bring the loaf first. |
| nessa\_line\_05 | Idle | The river tells you when a birth is near. Listen to the water and the woman both. |
| nessa\_line\_06 | New house | A new house means a new doorway. Let me see it before anyone hangs a curtain. |
| nessa\_line\_07 | Torrent day | Torrent. Bring the babies inside and sing to them. The river hates a lullaby. |
| nessa\_line\_08 | Player near cradle | Careful with the cradle. It has been rocked by three generations. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| nessa\_branch\_1 | "Why do you measure doorways?" | Because I once turned a mother round on the steps. I will not do it twice. |
| nessa\_branch\_1 | "Did the masons listen?" | Eventually. They stopped laughing and built the next house wide enough for a bed. |
| nessa\_branch\_2 | "Where did the first cradle come from?" | From offcuts. Nobody had wood to spare, so we made do with what was thrown away. |
| nessa\_branch\_2 | "Can I make a cradle?" | Start with a peg. Everything else follows from getting the peg right. |
| nessa\_branch\_3 | "Is it hard to watch a child grow up here?" | Hard, and wonderful. The cliff makes them careful, and the bread makes them loud. |
| nessa\_branch\_3 | "Do you have children of your own?" | Every child on the ledge is a little bit mine. That is the only way I know how to count. |

<b>Story 1: The Cradle from Offcuts</b> (<code>nessa_story_1</code>)

On the Fourth Ledge there was no wood to spare, so the first cradle I made was from offcuts of cypress the sawyers had thrown on the heap. I was not a carpenter then. I was a woman who had caught a great many babies and seen a great many cots collapse. I fitted the pieces with pegs and a little stubbornness, and set the cradle by the hearth in a house with two windows and a leaking roof. The baby slept in it for three years. When she was grown, she came back to the ledge with her own child and asked me to make a cradle for her boy. I used the same pegs. The wood had gone grey and smooth from rocking, and it creaked the same way. I think that was the first night I understood what this city is for.

- <code>seen_few</code>: There is only one cradle on the ledge I can call the original. Mothers still come to see it before they choose their own.
- <code>seen_some</code>: Eight cradles now stand in the nursery loft, each built from offcuts, each with a peg bearing a child's name.
- <code>seen_many</code>: The nursery loft has more cradles than rafters. The sawyers save their best scraps for us now, and I have stopped pretending I do not cry when they do.

<b>Story 2: The Doorway Nobody Measured</b> (<code>nessa_story_2</code>)

The houses on the Fourth Ledge were built in a hurry, and nobody measured the doorways. For years the midwives had to lean sideways to bring a child through the front door, and twice I had to turn a mother round on the steps. It was the worst part of my work. So one spring I took a rod and went from door to door with the ledge's first ruler, and wrote every width into a small book. Then I went to the masons. They laughed, then they stopped laughing, then they built the next house with a doorway wide enough for a bed. Nobody asked for a ceremony. We simply started measuring, and the city has been measured ever since. Every door on the ledge is now one hand wider than the old ones, and the midwives have stopped leaning.

- <code>seen_few</code>: Only six doors were widened that first spring. I still bless each of them when I pass.
- <code>seen_some</code>: Most of the Fourth Ledge has been measured now, and the book has a second volume with the new houses in it.
- <code>seen_many</code>: The whole city keeps a doorway book now. The stewards read it before they approve a house, and they have learned to ask me before they argue.

---

## 8. Corvin Ashgrove

<b>Role:</b> Old sawyer, Sawpit. <b>Voice:</b> dry, humorous, slow to praise, fond of routine.

<b>Greeting</b> (<code>corvin_greet_01</code>): "One up, one down. You are the one down, so mind the sawdust."

| ID | Trigger | Line |
| --- | --- | --- |
| corvin\_line\_01 | Idle | Sawing is done in pairs. One up for the view, one down for the dust. |
| corvin\_line\_02 | Idle | Cypress smells of rain and rope. Breathe it in before the blade does. |
| corvin\_line\_03 | Shortage (timber) | No logs this week. The pit is quiet, and I do not like quiet men. |
| corvin\_line\_04 | Idle | The blade wants to go fast. The grain wants to go slow. Find the middle. |
| corvin\_line\_05 | Torrent day | Torrent! Get the logs off the ramp before the river takes them for a boat. |
| corvin\_line\_06 | Idle | I planted the cypress above the pit the spring they dug it. Nobody has cut it since. |
| corvin\_line\_07 | Scaffold seen | Planks for scaffolds are cut here first. Count the pegs before you climb. |
| corvin\_line\_08 | Player near pit | Do not ask which position is better. You will get an answer, and it will be wrong. |

<b>Branches</b>

| ID | Player says | Elder replies |
| --- | --- | --- |
| corvin\_branch\_1 | "Why did you plant the cypress?" | I wanted a tree that would outlast all of us. The men wanted planks. I got the corner. |
| corvin\_branch\_1 | "Can I see the cypress?" | Look up from the pit. Mind the root. It has opinions about visitors. |
| corvin\_branch\_2 | "Who did you saw with?" | A quiet woman named Ruel. She could read grain like a letter. |
| corvin\_branch\_2 | "What did you argue about?" | The blade. She wanted it slow and true. I wanted it hot and quick. |
| corvin\_branch\_3 | "Is sawing dangerous?" | It is when you stop listening to the log. Listen, and it will tell you where it wants to split. |
| corvin\_branch\_3 | "Does the pit ever close?" | Not while there is cypress on the cliff. Even then, we would find a stump to saw. |

<b>Story 1: The Cypress Nobody Cut</b> (<code>corvin_story_1</code>)

There is a cypress above the sawpit with a crooked trunk and bark like old rope. I planted it the spring the pit was dug, on the day I was told to get out of the way of serious men. I was a boy with a spade and a stubborn streak. The men wanted the ground for planks. I wanted a tree that would outlast all of us. They let me have one corner of the yard, and I dug the hole as deep as my arms would reach and set the sapling in with a handful of river silt. For forty years the sawyers left it alone. They said it was bad luck to fell the first tree. It may be bad luck. It is also the only tree in Oort that has seen every plank in the city pass beneath it.

- <code>seen_few</code>: The tree is young, as trees go, and its lowest branch is still just above my head.
- <code>seen_some</code>: Its shade covers the whole sawpit on a summer noon, and the sawyers eat their bread under it.
- <code>seen_many</code>: The cypress has grown past the rim of the cliff. Its roots hold the ledge together, or so the engineers say. I say that is the tree's own business.

<b>Story 2: The Sawpit Pair</b> (<code>corvin_story_2</code>)

Sawing was always done in pairs, one man up on the timber and one down in the pit with sawdust in his eyes. I was down for most of my life. My partner was a quiet woman named Ruel, who could read the grain of a log like a letter. We never argued about who stood where. We only argued about the speed of the blade. She wanted it slow and true. I wanted it quick and hot. One winter a cypress trunk split along a flaw neither of us had seen, and the top half came crashing into the pit. Ruel caught the blade and I caught her, and we both came up coughing and laughing. After that we agreed on everything, and we sawed the best planks on the cliff until she grew too old for the pit.

- <code>seen_few</code>: Only a handful of sawyers work the pit, and each pair still argues about the blade.
- <code>seen_some</code>: Eleven pairs work the pit now, and each has a name chalked on the beam above them.
- <code>seen_many</code>: The sawpit runs day and night, twenty pairs at once. Every new sawyer learns the quarrel about the blade before learning the grain.

---

## Change log

- 26 Nov 2026: v1.0. Eight elders, 8 talk lines each, 3 branching exchanges each, and 2 memory stories each with tier endings (<code>seen_few</code>, <code>seen_some</code>, <code>seen_many</code>). Voice and cast follow the Content Bible. Names checked against the existing cast, no overlaps.
