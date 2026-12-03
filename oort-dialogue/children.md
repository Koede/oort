Children's dialogue for <b>Kingdom of Oort</b>. Voice follows the Content Bible: short lines, concrete nouns (stone, hod, rope, bread, bell), never explain the magic, show children leaning on it. Mood is quick, curious, funny and a little bit brave. Children are not sentimental. They are rude in the way children are, and they love the river.

## How to wire this

Each line has an <b>id</b> (unique, use as the key), a <b>trigger</b> (when it may play), and the <b>line</b> text. Pick state-aware lines first (flow step, time, weather, builder nearby, bell, cave), then idle chatter. Exchanges are trees: each option names its reply, and a reply with <code>end</code> closes the conversation. Children never start an exchange while a builder or warden is shouting at them. If a child is holding a bell rope, a cave lantern or a rope, the exchange waits until they let go.

### Trigger keys

| Key | Meaning |
| --- | --- |
| <code>greeting</code> | Player walks up to a child for the first time in a visit |
| <code>idle</code> | Random chatter when the child is free |
| <code>flow:still</code> / <code>flow:steady</code> / <code>flow:swift</code> / <code>flow:torrent</code> | River flow step, read from the gauge bell |
| <code>time:dawn</code> / <code>time:day</code> / <code>time:dusk</code> / <code>time:night</code> | Time of day |
| <code>weather:clear</code> / <code>weather:rain</code> / <code>weather:fog</code> / <code>weather:wind</code> | Current weather |
| <code>hungry</code> | Child's hunger is above the threshold |
| <code>shortage:stone</code> / <code>shortage:timber</code> | Site or yard is out of that good (children repeat what they hear adults say) |
| <code>house_complete</code> | A building near the child is finished |
| <code>builder:nearby</code> | A builder is within reach of the child, and not on a ladder |
| <code>bell:ring</code> | The gauge bell is ringing (any flow) |
| <code>cave:mouth</code> | Player or child is standing at a cave mouth |
| <code>cave:enter</code> | Player steps past the first cave ledge |

## Roster

| Name | Id | Age | Hangs out at | Voice |
| --- | --- | --- | --- | --- |
| Ammet Quillfoot | <code>ch_ammet</code> | 7 | Cliff Gate stairs | Fast, boastful, a dare every minute |
| Lisbet Brickling | <code>ch_lisbet</code> | 6 | Fourth Ledge building sites | Counts everything, serious about it |
| Dov Rushlet | <code>ch_dov</code> | 9 | Gauge Pillar and Bell | Knowing, rule-bound, wants to ring it |
| Mossa Dapplewell | <code>ch_mossa</code> | 5 | Lower path, near the rope basket | Collects pebbles, trades them for crusts |
| Tobin Hallowpenny | <code>ch_tobin</code> | 10 | Cart road and market steps | Bossy, generous, leads the rope games |
| Ivo Cressmere | <code>ch_ivo</code> | 8 | Cave mouth below the Fourth Ledge | Curious, brave on paper, nervous in person |
| Pim Ashgrove | <code>ch_pim</code> | 4 | Brass Fish steps | Sings everything, mostly the wrong words |
| Idony Ferrisby | <code>ch_idony</code> | 11 | Puddles on the Fourth Ledge | Quiet, reads omens in water, dry humour |

---

## Ammet Quillfoot (<code>ch_ammet</code>)

<b>Greeting</b> <code>ch_ammet_greet</code> (<code>greeting</code>): "Race you to the third landing! Oh. You have knees. Never mind."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_ammet_01</code> | <code>idle</code> | I have run all forty-one stairs before breakfast. Gerrit says there are forty-one. I say forty-two. |
| <code>ch_ammet_02</code> | <code>idle</code> | The bottom step sings when you stand on it. Only I can hear it. Mostly. |
| <code>ch_ammet_03</code> | <code>flow:still</code> | The water is so quiet I can hear the fish thinking. They are thinking about worms. |
| <code>ch_ammet_04</code> | <code>flow:torrent</code> | Torrent! Mama says stay home. I am going to the gorge rail to watch. Only the rail. |
| <code>ch_ammet_05</code> | <code>time:dusk</code> | Dusk means the lanterns come out. I count them. Nineteen, and one that is shy. |
| <code>ch_ammet_06</code> | <code>weather:rain</code> | Rain makes the stairs slippery. Slippery stairs are the best stairs. Watch me not fall. Watch. |
| <code>ch_ammet_07</code> | <code>hungry</code> | My tummy growls louder than the Torrent. The Daily Loaf is shut like a grumpy oyster. |
| <code>ch_ammet_08</code> | <code>builder:nearby</code> | A builder! Did you know a brick has a bed and a head? Gerrit says so. Do not tell Gerrit I told you. |

<b>Exchanges</b>

- <code>ch_ammet_ex1</code> (the race)
  - Child: "Race you to the cart road. Loser carries Wenna's hat."
  - "Ready, set, go!" → "You cheated! Fine. One more, and I win by a mile." <code>end</code>
  - "No thanks, I'll walk." → "Walkers are boring. Good luck up there." <code>end</code>
  - "What if I win?" → "Then you carry Wenna's hat and pretend you like it." <code>end</code>
- <code>ch_ammet_ex2</code> (the singing stair)
  - Child: "Step on the singing stair with me. Just once."
  - "Show me." → "Heel first, then toe. Now listen. Hear it?" <code>end</code>
  - "Stairs cannot sing." → "This one can. Ask Wenna, she knows its name." <code>end</code>
  - "Not today." → "Chicken. Fine. I will sing for both of us." <code>end</code>
- <code>ch_ammet_ex3</code> (the lost lantern)
  - Child: "My lantern fell down the lower path. Fetch it for me? It is the shy one."
  - "I'll fetch it." → "Thank you! It went down past the rope basket. Be quick. It gets lonely." <code>end</code>
  - "Ask a warden." → "Wardens are not allowed to run. It is very sad for them." <code>end</code>
  - "Go yourself." → "I cannot. I am the stair runner. Stairs are my whole thing." <code>end</code>

---

## Lisbet Brickling (<code>ch_lisbet</code>)

<b>Greeting</b> <code>ch_lisbet_greet</code> (<code>greeting</code>): "Are you a brick? You look like a brick. Hello, brick."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_lisbet_01</code> | <code>idle</code> | I have counted eleven hundred bricks on the Fourth Ledge. Gerrit says there are more. Gerrit is wrong. |
| <code>ch_lisbet_02</code> | <code>idle</code> | One brick, two brick, three brick. If I stop counting, the wall gets cross. |
| <code>ch_lisbet_03</code> | <code>flow:steady</code> | Steady water, steady count. I never lose my place when the river is steady. |
| <code>ch_lisbet_04</code> | <code>flow:swift</code> | Swift water and I lost my count. Forty-something. Maybe a thousand. Start again. |
| <code>ch_lisbet_05</code> | <code>time:dawn</code> | Dawn is when the bricks are coldest and I am warmest. Hold my hand. That is the rule. |
| <code>ch_lisbet_06</code> | <code>weather:fog</code> | In the fog the bricks look like ghosts. Ghost bricks do not fall down. I checked. |
| <code>ch_lisbet_07</code> | <code>hungry</code> | My tummy has stopped counting. That is a bad sign. Bread, please. |
| <code>ch_lisbet_08</code> | <code>builder:nearby</code> | Mind your trowel! Tilda says trowels bite small girls. I am not a small girl. I am a counting girl. |

<b>Exchanges</b>

- <code>ch_lisbet_ex1</code> (the count)
  - Child: "Count with me? One brick, two brick..."
  - "I'll count too." → "Good. You say the even ones, I do the odd. We are a team." <code>end</code>
  - "I'm busy." → "Busy people drop bricks. Ask Orrin." <code>end</code>
  - "How many is that?" → "Lots. Nine hundred and something. The something is my favourite." <code>end</code>
- <code>ch_lisbet_ex2</code> (the sunk brick)
  - Child: "I dropped a brick in the mortar and it is sinking. Help me?"
  - "Pull it out." → "Good. Do not pull hard. The mortar is sulky." <code>end</code>
  - "Leave it." → "Then the wall has a secret brick. Secrets make walls lumpy." <code>end</code>
  - "Get a builder." → "Gerrit will say my name in a sigh. I will go and get one anyway." <code>end</code>
- <code>ch_lisbet_ex3</code> (the riddle)
  - Child: "What is bigger, one house or a count of bricks?"
  - "A house." → "A house is one. A count is many. Many is bigger. I win." <code>end</code>
  - "The count." → "Yes! You are clever. Bigger by lots." <code>end</code>
  - "They are the same." → "Hmm. Wrong, but nicely wrong. Keep counting." <code>end</code>

---

## Dov Rushlet (<code>ch_dov</code>)

<b>Greeting</b> <code>ch_dov_greet</code> (<code>greeting</code>): "Do not touch the bell rope! Oh. You are allowed. Are you allowed? Nobody tells me anything."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_dov_01</code> | <code>idle</code> | The bell has a voice for each flow. Still is silence. Steady is one toll, Swift two, Torrent a rolling peal. I know them all. |
| <code>ch_dov_02</code> | <code>idle</code> | I stand under the bell and feel the rope hum. My teeth buzz. Best feeling in Oort. |
| <code>ch_dov_03</code> | <code>flow:still</code> | Still! I think silence is the bell's best note. Nobody believes me. |
| <code>ch_dov_04</code> | <code>flow:swift</code> | Two tolls! Count them with me. One... two. Two! My heart counts them too. |
| <code>ch_dov_05</code> | <code>bell:ring</code> | The bell is ringing! Stop talking and listen. That is the river speaking. Let it finish. |
| <code>ch_dov_06</code> | <code>flow:torrent</code> | Torrent! The peal. Get to the high paths. Mama says so, and the bell says so twice. |
| <code>ch_dov_07</code> | <code>weather:wind</code> | Wind makes the bell sound wrong, like it has a cold. Pull the rope gently. It gets grumpy. |
| <code>ch_dov_08</code> | <code>house_complete</code> | A house is finished and the bell did not even ring for it. Unfair. Someone should ring for houses. |

<b>Exchanges</b>

- <code>ch_dov_ex1</code> (ring it)
  - Child: "Want to ring it? Just one toll. Nobody will notice."
  - "Yes, let's." → "Pull straight down and let the rope run up. Do not hang off it. Wardens notice hanging." <code>end</code>
  - "We'll get in trouble." → "Trouble is only trouble if you get caught. I am not telling." <code>end</code>
  - "Ask a warden." → "Wardens are the people who would notice. Bad plan." <code>end</code>
- <code>ch_dov_ex2</code> (the reading)
  - Child: "The bell said Still this morning. Did you feel it?"
  - "I felt nothing." → "That is the point of Still. You feel nothing, and then something happens." <code>end</code>
  - "It felt quiet." → "Quiet is the best feeling. I wish I could bottle it." <code>end</code>
  - "Ask the seers." → "The seers have long words for it. I prefer silence." <code>end</code>
- <code>ch_dov_ex3</code> (the caves under the bell)
  - Child: "The bell hears the caves too. It hears the water under our feet."
  - "How do you know?" → "The rope hums when the caves shout. Put your hand here. Feel that? Shout." <code>end</code>
  - "That is made up." → "Hand on the rope, then tell me it is made up." <code>end</code>
  - "Show me the cave." → "Cave mouth is past the cart road. Bring a lantern and a friend." <code>end</code>

---

## Mossa Dapplewell (<code>ch_mossa</code>)

<b>Greeting</b> <code>ch_mossa_greet</code> (<code>greeting</code>): "I have a pebble for you. It is not a good pebble. It is a pebble."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_mossa_01</code> | <code>idle</code> | This pebble is named Gerrit. He is round and stubborn and goes everywhere I go. |
| <code>ch_mossa_02</code> | <code>idle</code> | I keep a pebble from every stair. Thirty-four pebbles. Stair thirty-four is the wobbly one. |
| <code>ch_mossa_03</code> | <code>flow:still</code> | Still water. My pebbles are still too. Look, nobody is moving. Good pebbles. |
| <code>ch_mossa_04</code> | <code>flow:steady</code> | Steady! I line my pebbles up from big to small, like steps. The river likes steps. |
| <code>ch_mossa_05</code> | <code>time:night</code> | At night the wet pebbles shine in the lantern. I give the shiny ones to the owls. |
| <code>ch_mossa_06</code> | <code>weather:rain</code> | Rain! My pebbles go dark when they are wet, then come back when they dry. Like Mama after a sleep. |
| <code>ch_mossa_07</code> | <code>hungry</code> | I want a crust. I also want a pebble to be a crust. It is not a crust. It is a pebble. |
| <code>ch_mossa_08</code> | <code>cave:mouth</code> | The cave breathes cold air. I put my ear to it. It says hush. I say hush back. |

<b>Exchanges</b>

- <code>ch_mossa_ex1</code> (the trade)
  - Child: "Trade you a pebble for a crust?"
  - "Deal." → "Yes! This is Pim's pebble. It is the best one. Careful, it is a bit wet." <code>end</code>
  - "Pebbles are not money." → "Pebbles are everything. Ask the river." <code>end</code>
  - "No." → "Okay. You can keep Gerrit. He will be sad." <code>end</code>
- <code>ch_mossa_ex2</code> (the wobbly stair)
  - Child: "Which stair is the wobbly one?"
  - "Show me." → "Number thirty-four. It goes wibble. Step on the edge, not the middle." <code>end</code>
  - "Stairs do not wobble." → "This one does. I am the expert. I am five." <code>end</code>
  - "I'll count them for you." → "Yes! Count and I put a pebble on each one. Then we have a river of stones." <code>end</code>
- <code>ch_mossa_ex3</code> (lost Gerrit)
  - Child: "Gerrit rolled down the lower path. Can you help me find him?"
  - "We'll look." → "Look low, look grey, look for something sulking." <code>end</code>
  - "A pebble is not worth it." → "Gerrit would be hurt if he could hear you." <code>end</code>
  - "Ask a warden to look." → "Wardens have big boots. Gerrit would be squashed." <code>end</code>

---

## Tobin Hallowpenny (<code>ch_tobin</code>)

<b>Greeting</b> <code>ch_tobin_greet</code> (<code>greeting</code>): "Oi! You! Want to play? We need one more on the rope or the rope goes sad."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_tobin_01</code> | <code>idle</code> | Skipping is a skill. Rhythm, feet, nerve. Pim has the rhythm, Ivo has the nerve, I have the feet. |
| <code>ch_tobin_02</code> | <code>idle</code> | We skip on the cart road when Wenna is not looking. She is always looking. |
| <code>ch_tobin_03</code> | <code>flow:swift</code> | Swift water, fast rope! We skip so fast the rope sings. Keep up or you are out. |
| <code>ch_tobin_04</code> | <code>flow:torrent</code> | Torrent! No rope today. Everyone to the rail, now. Not the stairs. The rail. |
| <code>ch_tobin_05</code> | <code>time:dusk</code> | Dusk skipping is the best. Lanterns come on and nobody can see your mistakes. |
| <code>ch_tobin_06</code> | <code>weather:wind</code> | Wind flips the rope! Stop and chant the rhyme until it settles. Works every time. Mostly. |
| <code>ch_tobin_07</code> | <code>hungry</code> | I could skip an hour on a crust. Somebody have a crust. Tell the baker I said please. |
| <code>ch_tobin_08</code> | <code>house_complete</code> | A new house! Let's skip around it and sing the house song. Nobody knows the house song. We make it up. |

<b>Exchanges</b>

- <code>ch_tobin_ex1</code> (join the rope)
  - Child: "Turn the rope with me. Three turns and you are in."
  - "I'll turn." → "Good. Feet close, eyes on me. Stop when I say stop or the rope eats you." <code>end</code>
  - "I'll jump." → "Brave. Jump when the rope is high, not when it is low." <code>end</code>
  - "No." → "Then go and watch, and clap at the end. Clapping counts as playing." <code>end</code>
- <code>ch_tobin_ex2</code> (the dare)
  - Child: "Bet you cannot skip the whole rhyme without a stumble."
  - "Bet I can." → "Oh, we will see. Starting now. Go!" <code>end</code>
  - "Stumbling is fine." → "Stumbling is for beginners. Also for me, sometimes." <code>end</code>
  - "Bet I cannot." → "Honest. I respect honest. Hold the end of the rope instead." <code>end</code>
- <code>ch_tobin_ex3</code> (the stolen bread)
  - Child: "Someone hid bread from the Daily Loaf in the rope box. Did you see who?"
  - "It was Pim." → "Pim! I knew it. Pim, the bread is found." <code>end</code>
  - "I did not see." → "Keep your eyes open. Bread is a thief magnet." <code>end</code>
  - "Give it back." → "It is not mine. It is Idony's. She will cry if it is not returned." <code>end</code>

---

## Ivo Cressmere (<code>ch_ivo</code>)

<b>Greeting</b> <code>ch_ivo_greet</code> (<code>greeting</code>): "Is that a lantern? Is that for me? Can I see the cave? You can say no. I will ask again."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_ivo_01</code> | <code>idle</code> | The caves have four rivers inside them. Still, Steady, Swift, Torrent. I have counted thirty-two kinds of sound. |
| <code>ch_ivo_02</code> | <code>idle</code> | The cave mouth is cold and smells like stone that has had a long day. |
| <code>ch_ivo_03</code> | <code>flow:steady</code> | Steady water in the cave. I can hear it drip in a rhythm. Drip, drip, pause. Drip. |
| <code>ch_ivo_04</code> | <code>flow:torrent</code> | Torrent in the cave! The seers say it is loud down there. Mama says caves are not for boys like me. I am still going to look. |
| <code>ch_ivo_05</code> | <code>cave:mouth</code> | The cave mouth! Look at the wet walls. Look at the lantern hooks. Look at the warden looking at us. Hi, warden. |
| <code>ch_ivo_06</code> | <code>time:night</code> | Night is when the caves glow. Little blue lights in the water. Not magic. Just algae. Probably. |
| <code>ch_ivo_07</code> | <code>hungry</code> | I wanted to explore on a full stomach. Now I will explore on an empty one. Less brave. |
| <code>ch_ivo_08</code> | <code>bell:ring</code> | The bell rang. The river has something to say. I should go and listen from a safe ledge. |

<b>Exchanges</b>

- <code>ch_ivo_ex1</code> (the first step)
  - Child: "Come into the cave with me. Only the first step. Just to say we did."
  - "Fine, one step." → "One step. Now breathe. Now come back out. We did it!" <code>end</code>
  - "The wardens will not let us." → "Wardens are sensible. I am going anyway. Or I would like to." <code>end</code>
  - "No way." → "You are a sensible person. Sensible people have no fun. I am still going." <code>end</code>
- <code>ch_ivo_ex2</code> (the drips)
  - Child: "I counted the drips. You guess the number."
  - "A hundred." → "Close. Ninety-seven. Do not tell the warden I counted that many." <code>end</code>
  - "I don't know." → "Good, the honest answer. Now listen harder." <code>end</code>
  - "You count them." → "I did. I just want someone to be impressed." <code>end</code>
- <code>ch_ivo_ex3</code> (the blue lights)
  - Child: "The blue lights in the water. Do they bite?"
  - "Let me see." → "Hold the lantern low. Look, they blink when you breathe." <code>end</code>
  - "Lights do not bite." → "You do not know that. Neither do I. Stand back a bit." <code>end</code>
  - "Do not touch them." → "Good idea. I already dipped one finger. It is cold and feels like a secret." <code>end</code>

---

## Pim Ashgrove (<code>ch_pim</code>)

<b>Greeting</b> <code>ch_pim_greet</code> (<code>greeting</code>): "La la, hello! Your face is a tune. Hum it back to me."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_pim_01</code> | <code>idle</code> | La la, stone and bread, the river's in my head. That is the first verse. I am still working on the second. |
| <code>ch_pim_02</code> | <code>idle</code> | Sing with me! Sing the stairs, sing the cart, sing the house. Everything sounds better sung. |
| <code>ch_pim_03</code> | <code>flow:still</code> | Still water, sing soft. Soft, soft, so the river does not wake up cross. |
| <code>ch_pim_04</code> | <code>flow:swift</code> | Swift! Sing fast, fast, fast! The river wants a song to race. |
| <code>ch_pim_05</code> | <code>time:dawn</code> | Dawn song! Birds, bread, hod, hush. Sing it quietly, the bakers are sleeping. Shh. |
| <code>ch_pim_06</code> | <code>weather:rain</code> | Rain goes plink plonk plink. I sing it back and the rain sounds happy. |
| <code>ch_pim_07</code> | <code>hungry</code> | My tummy sings a sad song. Its name is Bread. It has only one note. |
| <code>ch_pim_08</code> | <code>bell:ring</code> | The bell! Ding for Torrent, ding for Swift, ding for Pim! The bell sings the best song. |

<b>Exchanges</b>

- <code>ch_pim_ex1</code> (the rhyme)
  - Child: "Sing me the next line. The river is in my head, and so is the rest."
  - "Stone and bread, the river said..." → "YES! That is it! You are a poet, very much." <code>end</code>
  - "I do not know the words." → "Then hum. Humming is the first part of all songs." <code>end</code>
  - "Make up your own." → "Okay. Brick, brick, falling quick. Good? Good." <code>end</code>
- <code>ch_pim_ex2</code> (the lost tune)
  - Child: "I lost my song! It went behind the Brass Fish. Will you find it?"
  - "I'll look." → "Look under the barrels. It likes barrels. It also hides in pots." <code>end</code>
  - "Songs do not hide." → "This one does. It is shy, like Lisbet's counts." <code>end</code>
  - "Ask a bard." → "The bards are too loud. My song will be scared." <code>end</code>
- <code>ch_pim_ex3</code> (the wrong words)
  - Child: "Sing it wrong with me. Let's make the river cross on purpose."
  - "Okay!" → "Louder! Wrong! Gerrit is covering his ears. Wonderful." <code>end</code>
  - "That is rude." → "Rude is part of songs. Sad, bad, glad, rude. A song needs all four." <code>end</code>
  - "Be quiet." → "I cannot be quiet. I am a song." <code>end</code>

---

## Idony Ferrisby (<code>ch_idony</code>)

<b>Greeting</b> <code>ch_idony_greet</code> (<code>greeting</code>): "Oh. You are new. Stand there, you are in my puddle. Thank you."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>ch_idony_01</code> | <code>idle</code> | Puddles tell you everything if you hold still. Mostly they say I have mud on my boots. |
| <code>ch_idony_02</code> | <code>idle</code> | I read the puddles on the Fourth Ledge. Yesterday one said Swift. The river said Steady. The river lied. |
| <code>ch_idony_03</code> | <code>flow:still</code> | Still puddle, still river, still me. Best day for reading. |
| <code>ch_idony_04</code> | <code>flow:torrent</code> | The puddles are shaking. Torrent is near. Put your hand in the water. Feel that buzz? Run. |
| <code>ch_idony_05</code> | <code>time:dusk</code> | At dusk puddles go orange, then black. The black ones are honest. The orange ones show off. |
| <code>ch_idony_06</code> | <code>weather:fog</code> | In fog a puddle looks like the sky fell in. Read it carefully. It is a little bit sky. |
| <code>ch_idony_07</code> | <code>hungry</code> | I can read omens, but I cannot read my stomach. It says more than any seer. |
| <code>ch_idony_08</code> | <code>house_complete</code> | A new house. I read its puddle before the paint dried. It said Steady and smiling. Good sign. |

<b>Exchanges</b>

- <code>ch_idony_ex1</code> (the reading)
  - Child: "Read my puddle? It is my first real one."
  - "Yes, read it." → "It says you will find a lost pebble and a lost tune. Two things, both in the same week." <code>end</code>
  - "Puddles cannot tell the future." → "Then I will be wrong and you will be right. I can live with that." <code>end</code>
  - "Not now." → "Okay. The puddle will still be here, probably." <code>end</code>
- <code>ch_idony_ex2</code> (the flood)
  - Child: "Water is over the cart road. Help me move the stones?"
  - "I'll help." → "Lay the stones in a line, not a heap. Water follows lines and skips heaps." <code>end</code>
  - "Not my job." → "Not your job, but it is your road too." <code>end</code>
  - "Ask Wenna." → "Wenna is running. Puddles do not like running. Stay still." <code>end</code>
- <code>ch_idony_ex3</code> (the listening river)
  - Child: "Do you think the river is listening to us?"
  - "Yes." → "Then say something nice. Quietly. It might stop being grumpy." <code>end</code>
  - "No." → "Then it is a good thing we are talking. Just in case." <code>end</code>
  - "I don't know." → "Honest. That is the first honest thing anyone has said today." <code>end</code>

---

## Six playground games and rhymes

Children play these on the lower paths, the cart road and the market steps. Each game has a <b>setup</b>, <b>rules</b>, and an <b>end</b>. Lines in quotes are chanted by the players.

### 1. One Brick, Two Brick (counting-out rhyme)

<b>Players:</b> 4 to 8. <b>Used for:</b> choosing who is out, or who is the Warden.

> One for the stone, two for the lime,<br />three for the hod and four for the time,<br />five for the ladder, six for the beam,<br />seven for the river, it's not a dream.

<b>Rules:</b> Players stand in a circle. The caller points at one player on each word, moving round the circle. The player pointed at on "dream" sits out. Start again from the next player. The last one left is the <b>Master Builder</b> and picks the next game.

### 2. Hop the Courses (hopscotch on stone)

<b>Players:</b> 1 to 6. <b>Setup:</b> draw eight squares in chalk or pebble on flat stone, two columns wide at the top, like a wall with courses.

<b>Rules:</b> Single squares are hopped on one foot. Double squares are stepped on with both feet, because the wall is two bricks thick. Each hop, chant "Still, Steady, Swift, Torrent." On "Torrent" you must jump two squares at once. Throw a pebble onto the first square and hop round it. Land on a line, or let your pebble touch a line, and you are out. First to reach the top square and back wins a stone to keep.

### 3. Still Water (river-and-freeze)

<b>Players:</b> 5 or more. <b>Caller:</b> the River, who stands at the far end.

<b>Rules:</b> The River calls one word at a time. "Still": everyone freezes, and anyone who moves sits out for a round. "Steady": walk. "Swift": run. "Torrent": everyone races to the wall on the safe ledge. The last child to climb onto it becomes the next River. Calling "Torrent" twice in a row is not allowed, because the river gets bored.

### 4. Stone Says (Simon says)

<b>Players:</b> 3 or more. <b>Caller:</b> a child who has just been the Master Builder.

<b>Rules:</b> Commands begin with "Stone says": "Stone says lay a brick!" (mime placing one), "Stone says hod!" (mime lifting it), "Stone says ladder!" (mime climbing). Any command without "Stone says" must not be obeyed. A child who obeys one, or who moves on a bare command, is out. The last child who is not out becomes the caller. Children are not allowed to say "Gerrit says", because the other children always do it anyway.

### 5. Mind the Ladder (tag)

<b>Players:</b> 3 to 8. <b>Setup:</b> a row of flat stones marked as rungs, with a post at each end.

<b>Rules:</b> One child is the Warden. The others are Builders and must cross the rungs to the far post without being tagged. A Builder standing on a rung cannot be tagged, but must chant "Three rungs, breathe, three rungs" as they cross it. A Builder who touches the post first is safe. Anyone tagged off the rungs becomes the next Warden. The Warden may not run on the rungs.

### 6. Ding for Torrent (skipping rhyme with the bell)

<b>Players:</b> 2 turners and 1 skipper at a time, others wait in a line. <b>Setup:</b> one long rope.

> Ding for Still, nothing to tell,<br />ding for Steady, the wall is ready,<br />ding for Swift, hold on to the lift,<br />ding for Torrent, run for the rail,<br />the river is coming, don't you fail!

<b>Rules:</b> The turners swing the rope and chant one word each time the rope is at the top. The skipper jumps once per beat on "Still" and "Steady", twice per beat on "Swift", and on "Torrent" runs out of the rope and the next child takes over. A missed jump swaps the skipper with the next child in line.

---

## Reactions: builders, the bell, and the caves

Any child may use these. Keep them short. Most reactions are chosen from the child's own traits, so a child with a bell or cave line in their talk list should prefer those.

| Id | Trigger | Line |
| --- | --- | --- |
| <code>react_builder_1</code> | <code>builder:nearby</code> | Are you laying bricks? Can I hold one? I will be careful. |
| <code>react_builder_2</code> | <code>builder:nearby</code> | Do not look at the ladder, look at the brick. Brick is safer. |
| <code>react_builder_3</code> | <code>builder:nearby</code> | You are very tall. Does the wall get taller when you touch it? |
| <code>react_builder_4</code> | <code>builder:nearby</code> | Lay it straight, then say sorry to Gerrit. He counts the crooked ones. |
| <code>react_bell_1</code> | <code>bell:ring</code> | Shh! The bell is talking. Let it finish, then ask it things. |
| <code>react_bell_2</code> | <code>bell:ring</code> | Count the tolls! One, two, three. I got four. Wait, four? I got four. |
| <code>react_bell_3</code> | <code>bell:ring</code> | That is Torrent. Run to the rail. Run walking, if you are Mossa. |
| <code>react_bell_4</code> | <code>bell:ring</code> | The bell rang and the puddles went wobbly. Puddles are very honest about bells. |
| <code>react_cave_1</code> | <code>cave:mouth</code> | Do not lean in. The cave can hear your breath, and it likes to whisper back. |
| <code>react_cave_2</code> | <code>cave:mouth</code> | Cold air! Stand back so you do not catch the river's cold. |
| <code>react_cave_3</code> | <code>cave:enter</code> | You stepped past the ledge! Look at you! Now come back, slowly. |
| <code>react_cave_4</code> | <code>cave:enter</code> | Blue lights in the water! Do not touch them. Well. Maybe one. |

### How children behave around builders, the bell and the caves

- <b>Builders:</b> Children gather round a site when it is quiet. They pester the builder when hungry and keep well back when a ladder is in use. They never climb a ladder or step on a scaffold. A builder who snaps at a child is not a sign of a bad builder; children are used to it.
- <b>The bell:</b> Children count the tolls out loud. They run to the high paths on "Torrent", and on "Still" they are quiet, or they say that they are. Dov is the only child allowed to touch the rope, and only on a Still morning.
- <b>The caves:</b> Children stay at the cave mouth on "Still" and "Steady". On "Swift" they only look. On "Torrent" they never go near it. Ivo is the only child who goes past the first ledge, and he always comes back out.

---

## Change log

- 26 Nov 2026: v1.0 drafted for 8 child NPCs, 6 playground games and rhymes, child reactions to builders, the bell and the caves. Names avoid existing cast in the Content Bible. Keep the Google Doc copy in step with this page.
