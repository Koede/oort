Here is the result of "fetch" for the Page with URL https://app.notion.com/p/424cdca3772a81749856c9b4e6dfeb34 as of 2026-11-26T06:51:28.846Z:
<page url="https://app.notion.com/p/424cdca3772a81749856c9b4e6dfeb34" icon="🔨">
<ancestor-path></ancestor-path>
<properties>
{"title":"Dialogue: Workers"}
</properties>
<iconMetadata>{"type":"emoji","emoji":"🔨"}</iconMetadata>
<content>
Worker dialogue for <b>Kingdom of Oort</b>. Voice follows the Content Bible: short lines, concrete nouns (stone, hod, rope, bread), never explain the magic, show people leaning on it. Mood is earthy, funny, proud of craft.

## How to wire this

Each line has an <b>id</b> (unique, use as the key), a <b>trigger</b> (when it may play), and the <b>line</b> text. Pick state-aware lines first (flow step, weather, time, shortage), then idle chatter. Exchanges are trees: each option names its reply, and a reply with <code>end</code> closes the conversation.

### Trigger keys

| Key | Meaning |
| --- | --- |
| <code>greeting</code> | Player walks up to a worker for the first time in a visit |
| <code>idle</code> | Random chatter when the worker is not busy |
| <code>flow:still</code> / <code>flow:steady</code> / <code>flow:swift</code> / <code>flow:torrent</code> | River flow step, read from the gauge bell |
| <code>time:dawn</code> / <code>time:day</code> / <code>time:dusk</code> / <code>time:night</code> | Time of day |
| <code>weather:clear</code> / <code>weather:rain</code> / <code>weather:fog</code> / <code>weather:wind</code> | Current weather |
| <code>hungry</code> | Worker's hunger is above the threshold |
| <code>shortage:stone</code> / <code>shortage:timber</code> | Site or yard is out of that good |
| <code>house_complete</code> | A building the worker helped with is finished |
| <code>bark:hod</code>, <code>bark:ladder</code>, <code>bark:brick</code>, <code>bark:hungry</code>, <code>bark:house</code> | Work chatter, see the Barks section |

## Roster

| Name | Id | Trade | Works at | Voice |
| --- | --- | --- | --- | --- |
| Brannoc Stonehand | <code>wk_brannoc</code> | Mason | Mason's Yard | Exact, grumpy, quietly proud |
| Gerrit Lowbrick | <code>wk_gerrit</code> | Builder | Building sites | Counts out loud, superstitious about ladders |
| Orrin Bricklode | <code>wk_orrin</code> | Hodman | Building sites | Young, out of breath, jokes about his shoulders |
| Tilda Sawpit | <code>wk_tilda</code> | Sawyer | The Sawpit | Blunt, deadpan, sawdust everywhere |
| Jory Spokewright | <code>wk_jory</code> | Carpenter | Scaffolds and frames | Sweet with timber, hates nails |
| Hob Quarryman | <code>wk_hob</code> | Quarrier | Quarry face | Big, gentle, names his stones |
| Bess Plankwalk | <code>wk_bess</code> | Scaffolder | Scaffolds | Gossip, sharp, always watching |
| Wenna Stairfoot | <code>wk_wenna</code> | Porter | Cart road and stairs | Cheerful, late, knows every stair by its creak |

---

## Brannoc Stonehand (<code>wk_brannoc</code>)

<b>Greeting</b> <code>wk_brannoc_greet</code> (<code>greeting</code>): "Hands clean? Good. Now they will not be."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_brannoc_01</code> | <code>idle</code> | A wall is only as honest as its mortar. Mine is very honest. |
| <code>wk_brannoc_02</code> | <code>idle</code> | Cut the stone to the bed, not to your temper. |
| <code>wk_brannoc_03</code> | <code>flow:still</code> | Still water means I can hear my own chisel. Dreadful. |
| <code>wk_brannoc_04</code> | <code>flow:torrent</code> | Torrent. Mind the yard. The cut stone shifts when the floor sings. |
| <code>wk_brannoc_05</code> | <code>time:dawn</code> | First chisel, first curse. Tradition. |
| <code>wk_brannoc_06</code> | <code>weather:rain</code> | Rain on fresh lime. Wet lime sulks. Cover the sacks. |
| <code>wk_brannoc_07</code> | <code>hungry</code> | I can lift a block of granite, but not a thought, without bread. |
| <code>wk_brannoc_08</code> | <code>house_complete</code> | Plumb to the thread. Nobody will ever see the inside. I know. |

<b>Exchanges</b>

- <code>wk_brannoc_ex1</code> (standing on the good stone)
  - NPC: "You there. You are standing on my good stone. Move."
  - "Sorry. Where should I stand?" → "By the wall, where you can learn something." <code>end</code>
  - "It is only dust." → "Dust is the wall's first thought. Mind it." <code>end</code>
  - "Show me how you cut it." → "Strike, turn, strike. The stone tells you when to stop." <code>end</code>
- <code>wk_brannoc_ex2</code> (a crooked course)
  - NPC: "Look at that course. It leans like a drunk seer."
  - "I'll fix it." → "Then lift the top three and set them again. Slowly, or I will know." <code>end</code>
  - "Looks fine to me." → "Fine is what fools say before the wall falls down." <code>end</code>
  - "Who laid it?" → "Someone who has since been moved to the tower. It was not my fault." <code>end</code>
- <code>wk_brannoc_ex3</code> (mortar shortage)
  - NPC: "No lime. The wall waits, and so do I. Where is the lime?"
  - "I'll fetch some." → "Quarry road, then the lime sheds. Bring wet sacks, not dry ones." <code>end</code>
  - "Ask Wenna." → "Wenna is always somewhere else. Try her ankles, they are quicker." <code>end</code>
  - "Not my job." → "Everything on a cliff is somebody's job. Pick one." <code>end</code>
- <code>wk_brannoc_ex4</code> (the tower)
  - NPC: "Will the tower reach the crown before the river floods it?"
  - "Yes, with enough bricks." → "Bricks and patience. Bring the bricks. I will bring the patience." <code>end</code>
  - "Probably not." → "Honest. I like honest. Hold this line." <code>end</code>
  - "Who cares?" → "The river cares. It listens from underneath." <code>end</code>

---

## Gerrit Lowbrick (<code>wk_gerrit</code>)

<b>Greeting</b> <code>wk_gerrit_greet</code> (<code>greeting</code>): "Mind the ladder. I count them. There are forty-one. Stay off thirty-four."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_gerrit_01</code> | <code>idle</code> | Half a brick a minute if the mortar is kind. It is never kind. |
| <code>wk_gerrit_02</code> | <code>idle</code> | Course by course. That is how a house gets to heaven. Or the fourth floor. |
| <code>wk_gerrit_03</code> | <code>flow:steady</code> | Steady water, steady hands. My hands like it. My back does not. |
| <code>wk_gerrit_04</code> | <code>flow:swift</code> | Swift water and a wet wall do not mix. Ask the wall in the east. |
| <code>wk_gerrit_05</code> | <code>time:dusk</code> | Last course, last brick, then bed. Or the brick wins. |
| <code>wk_gerrit_06</code> | <code>weather:fog</code> | Fog on the courses. Bricks look wet and feel wet. Lay slow. |
| <code>wk_gerrit_07</code> | <code>hungry</code> | A builder without bread is just a man standing near a pile of stone. |
| <code>wk_gerrit_08</code> | <code>house_complete</code> | There. Four storeys of spite and courage. Do not tell the mason I said so. |

<b>Exchanges</b>

- <code>wk_gerrit_ex1</code> (touch the post)
  - NPC: "You are going up? Touch the post first. The luck lives in the post."
  - "Why?" → "Because the last man who skipped it is still on the third course." <code>end</code>
  - "I don't believe in luck." → "Good. Then you will hold the ladder for me." <code>end</code>
  - "Here." → "Good. Now hold it with both hands." <code>end</code>
- <code>wk_gerrit_ex2</code> (the brick count)
  - NPC: "Two thousand three hundred bricks and I have laid nine hundred. Want to help?"
  - "Yes, I'll carry." → "Hods are on the stair. Mind the ones with cracked handles." <code>end</code>
  - "Is there a reward?" → "Bread, if the Daily Loaf has any. Honour otherwise." <code>end</code>
  - "No thanks." → "Suit yourself. The wall does not need you to like it." <code>end</code>
- <code>wk_gerrit_ex3</code> (lime shortage)
  - NPC: "No mortar on this course. Do you know where the lime is hiding?"
  - "I'll fetch some." → "Quarry to yard, then up the cart road. Good, you are already moving." <code>end</code>
  - "Try Brannoc." → "Brannoc has none either. He is sulking in the yard." <code>end</code>
  - "Not my job." → "Everything on this cliff is somebody's job. Choose one." <code>end</code>
- <code>wk_gerrit_ex4</code> (a tower question)
  - NPC: "Do you think the tower will reach the crown?"
  - "Yes, if we keep laying." → "Then keep laying with me. Two hands beat one hope." <code>end</code>
  - "Probably not." → "Honest. Hold this brick and tell me again." <code>end</code>
  - "Who cares about towers?" → "Every person who ever climbed one to see the river." <code>end</code>

---

## Orrin Bricklode (<code>wk_orrin</code>)

<b>Greeting</b> <code>wk_orrin_greet</code> (<code>greeting</code>): "Don't touch the hod! It's full! Oh. Hello."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_orrin_01</code> | <code>idle</code> | Hod on the shoulder, hod on the hip. Hod in my dreams. |
| <code>wk_orrin_02</code> | <code>idle</code> | My shoulders are rock now. Brannoc says they will be stone soon. |
| <code>wk_orrin_03</code> | <code>flow:still</code> | Still water, slow hods, fast complaints. |
| <code>wk_orrin_04</code> | <code>flow:torrent</code> | Torrent day! Everyone stops. Except the bricks. Bricks never stop. |
| <code>wk_orrin_05</code> | <code>time:day</code> | Noon already? I have carried the sun up three stairs. |
| <code>wk_orrin_06</code> | <code>weather:rain</code> | Rain makes the hod heavy. Rain makes everything heavy. Me too. |
| <code>wk_orrin_07</code> | <code>hungry</code> | So hungry I could eat the mortar. I would not enjoy it. |
| <code>wk_orrin_08</code> | <code>house_complete</code> | We finished one! I carried the last brick. Well, the last twelve. |

<b>Exchanges</b>

- <code>wk_orrin_ex1</code> (the hod)
  - NPC: "This hod weighs more than you do, I think."
  - "Let me carry it." → "Hold the handle, not the top. Thank you. That is my spine." <code>end</code>
  - "Is it that heavy?" → "Only on the stairs. Everywhere else it is merely heavy." <code>end</code>
  - "Pass." → "You are no fun. Pass, then." <code>end</code>
- <code>wk_orrin_ex2</code> (the ladder)
  - NPC: "I have to go up the ladder. The ladder is looking at me."
  - "Want me to hold it?" → "Yes! You are kind. The ladder thanks you too." <code>end</code>
  - "It's just wood." → "Wood with opinions." <code>end</code>
  - "Go on, you'll be fine." → "I will be fine. The ladder is the test." <code>end</code>
- <code>wk_orrin_ex3</code> (hunger)
  - NPC: "Is the bread shop open yet?"
  - "Dawn, I think." → "Dawn? I will be a ghost by dawn." <code>end</code>
  - "Not until the wheat comes in." → "Then I am a ghost already." <code>end</code>
  - "Here, have half of mine." → "Oh! You are my favourite person on this stair." <code>end</code>
- <code>wk_orrin_ex4</code> (the river)
  - NPC: "Do you read the river? Is the water up?"
  - "Looks steady." → "Steady. Then I can carry a little more." <code>end</code>
  - "Swift, I think." → "Then I walk slow. Do not tell Brannoc." <code>end</code>
  - "No idea." → "Me neither. But the gauge bell does." <code>end</code>

---

## Tilda Sawpit (<code>wk_tilda</code>)

<b>Greeting</b> <code>wk_tilda_greet</code> (<code>greeting</code>): "Stand upwind. Cypress dust is for trees, not for you."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_tilda_01</code> | <code>idle</code> | Two of us in the pit, one up top. Guess who is in the pit. |
| <code>wk_tilda_02</code> | <code>idle</code> | Cypress cuts sweet and sings sour. Mind the grain. |
| <code>wk_tilda_03</code> | <code>flow:steady</code> | The river hums steady. The saw hums with it. We have a duet. |
| <code>wk_tilda_04</code> | <code>flow:swift</code> | Swift water, swift saw. Keep your fingers where the blade is not. |
| <code>wk_tilda_05</code> | <code>time:night</code> | Night sawing is a sin. We do it anyway. Quietly. |
| <code>wk_tilda_06</code> | <code>weather:wind</code> | Wind lifts the dust into the bread. Sorry, Daily Loaf. |
| <code>wk_tilda_07</code> | <code>shortage:timber</code> | No cypress. The scaffold waits. I am waiting with it, sulking. |
| <code>wk_tilda_08</code> | <code>house_complete</code> | A plank in every floor. That is my work inside your walls. Respect it. |

<b>Exchanges</b>

- <code>wk_tilda_ex1</code> (learning the saw)
  - NPC: "New one. You grip a saw like a fish. Want to learn?"
  - "Yes, show me." → "Top hand pulls, bottom hand guides. Pull, do not push." <code>end</code>
  - "I'll manage." → "You will manage a splinter, probably." <code>end</code>
  - "Saws are dangerous." → "Correct. So are stairs. We use both carefully." <code>end</code>
- <code>wk_tilda_ex2</code> (flooded pit)
  - NPC: "The pit's flooded. Wade in and pull the log out?"
  - "Sure." → "Good. Tie the rope first. Drowning is bad for planks." <code>end</code>
  - "What's in it for me?" → "A plank, a warm word, and my lasting respect." <code>end</code>
  - "Ask someone else." → "I did. They ran." <code>end</code>
- <code>wk_tilda_ex3</code> (timber shortage)
  - NPC: "The cypress stack is empty. Got any wood?"
  - "I'll check the yard." → "Three ledges up. Bring back a whole plank, not an opinion." <code>end</code>
  - "Try Jory." → "Jory has promised me timber since spring. He is a liar with good hands." <code>end</code>
  - "No." → "Then the scaffold stands here, still waiting, and so do I." <code>end</code>
- <code>wk_tilda_ex4</code> (sawdust bread)
  - NPC: "Have you tasted the Daily Loaf lately? Sawdust."
  - "Is that a joke?" → "Only half. The other half is my lungs." <code>end</code>
  - "I'll tell the baker." → "Tell Dunstan Flour. He will say the wheat is at fault. The wheat is always at fault." <code>end</code>
  - "Bread is bread." → "Not when it crunches." <code>end</code>

---

## Jory Spokewright (<code>wk_jory</code>)

<b>Greeting</b> <code>wk_jory_greet</code> (<code>greeting</code>): "Careful. The plank I'm carrying has a grudge against your knees."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_jory_01</code> | <code>idle</code> | Every joint I make is a promise. I keep them, mostly. |
| <code>wk_jory_02</code> | <code>idle</code> | Pegs before nails. Nails rust, and so does the mood. |
| <code>wk_jory_03</code> | <code>flow:still</code> | Still water, quiet saws. My hammer feels lonely. |
| <code>wk_jory_04</code> | <code>flow:torrent</code> | Torrent day. I lashed the scaffold twice. Once for me, once for the river. |
| <code>wk_jory_05</code> | <code>time:dawn</code> | Dawn light on fresh oak. Nearly worth getting up for. |
| <code>wk_jory_06</code> | <code>weather:clear</code> | Clear day, good for measuring. Good for not falling off things. |
| <code>wk_jory_07</code> | <code>hungry</code> | I could build a bench out of my stomach's complaints. |
| <code>wk_jory_08</code> | <code>house_complete</code> | Roof's on. Beams true. Someone will sleep under my work tonight. That's the job. |

<b>Exchanges</b>

- <code>wk_jory_ex1</code> (the lashing)
  - NPC: "This lashing needs a second hand. Hold this beam while I tie."
  - "Sure." → "Good. Do not let go until I say so, even if I am slow." <code>end</code>
  - "Which knot?" → "Round turn and two half hitches. Like a good argument, it holds." <code>end</code>
  - "Busy." → "Everyone is busy. Only some are useful." <code>end</code>
- <code>wk_jory_ex2</code> (lost nail)
  - NPC: "A nail just rolled off the scaffold. Did you see where?"
  - "Yes, by the wall." → "Thank you. Do not step on it. It will hate you forever." <code>end</code>
  - "Pegs are better anyway." → "Now you talk like a carpenter. Welcome to the cult." <code>end</code>
  - "Who cares about nails?" → "Your boots will, once you step on one." <code>end</code>
- <code>wk_jory_ex3</code> (oak shortage)
  - NPC: "The yard is out of oak. I am down to driftwood and despair."
  - "Want me to fetch some?" → "Warehouse ledge, third post. Check it is dry, or it warps and gossips." <code>end</code>
  - "Try the sawpit." → "Tilda will sigh at me. Fine, I will go and sigh with her." <code>end</code>
  - "Sorry, Jory." → "Sorry does not cut beams. Good intention, though." <code>end</code>
- <code>wk_jory_ex4</code> (the new cliffhouse)
  - NPC: "Want to see the new cliffhouse? Mind the stairs. They have opinions."
  - "Lead the way." → "Front door is the good one. The roof looks down on your neighbours." <code>end</code>
  - "Looks crooked." → "Everything here is crooked. We just make it stand up straight." <code>end</code>
  - "Maybe later." → "Later is when roofs leak." <code>end</code>

---

## Hob Quarryman (<code>wk_hob</code>)

<b>Greeting</b> <code>wk_hob_greet</code> (<code>greeting</code>): "Hello, stone. Oh, it's you. Hello, you too."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_hob_01</code> | <code>idle</code> | Every rock has a face. I ask its name before I split it. |
| <code>wk_hob_02</code> | <code>idle</code> | The quarry is wide and the stone is deep. I am a small person digging. |
| <code>wk_hob_03</code> | <code>flow:steady</code> | Steady water, easy cut. The stone likes a steady wage too. |
| <code>wk_hob_04</code> | <code>flow:swift</code> | Swift water washes the chips away. Less dust, more river. |
| <code>wk_hob_05</code> | <code>time:dusk</code> | The stone goes gold at dusk and I go home. Sometimes I stay to listen. |
| <code>wk_hob_06</code> | <code>weather:rain</code> | Rain on the quarry face. The rock breathes out. Sweet smell. |
| <code>wk_hob_07</code> | <code>shortage:stone</code> | No stone in the yard, friend. Half the wall is a memory. |
| <code>wk_hob_08</code> | <code>house_complete</code> | That cut stone went from my hands to the wall. It is still me, in a way. |

<b>Exchanges</b>

- <code>wk_hob_ex1</code> (naming stones)
  - NPC: "This one is called Grey Mother. She split clean. Want to name the next?"
  - "Call it Small Hope." → "Good name. Hope cuts tricky. Mind the grain." <code>end</code>
  - "Just call it Rock." → "Rock is a fine name. Stones never mind a plain one." <code>end</code>
  - "Stones don't have names." → "Everything has a name if you are patient enough to hear it." <code>end</code>
- <code>wk_hob_ex2</code> (hunger)
  - NPC: "I have not eaten since the dawn bell. Got a crust?"
  - "Here." → "Bless you. I will hum you something later." <code>end</code>
  - "Ask the baker." → "The baker has no loaf today, friend." <code>end</code>
  - "Work first." → "Work is for the afternoon. Food is for now." <code>end</code>
- <code>wk_hob_ex3</code> (cutters short)
  - NPC: "The cutters are short. We need hands on the chisel."
  - "I'll help." → "Strike the wedge, not the stone. The stone decides." <code>end</code>
  - "I can't split rock." → "No one can, at first. Watch, then try." <code>end</code>
  - "Find someone else." → "Fine. The stone will wait longer." <code>end</code>
- <code>wk_hob_ex4</code> (the bell)
  - NPC: "The gauge bell rang Swift this morning. Is the river hurrying?"
  - "It sounds faster." → "Then I pick the stone quicker. Good." <code>end</code>
  - "Torrent." → "Oh no. Sit with me while we wait for it." <code>end</code>
  - "I don't know." → "The bell does not know either. It only rings." <code>end</code>

---

## Bess Plankwalk (<code>wk_bess</code>)

<b>Greeting</b> <code>wk_bess_greet</code> (<code>greeting</code>): "Oh, it's you. Everyone has been talking about you. Mostly good."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_bess_01</code> | <code>idle</code> | Lashings hold and gossip holds. Both need good knots. |
| <code>wk_bess_02</code> | <code>idle</code> | Did you hear the steward moved three hands to the mill? The walls will sulk. |
| <code>wk_bess_03</code> | <code>flow:still</code> | Still water, quiet scaffold, dull day. I will invent a rumour. |
| <code>wk_bess_04</code> | <code>flow:torrent</code> | Torrent! The gorge rail is loud and so am I. Stay off the ladder. |
| <code>wk_bess_05</code> | <code>time:night</code> | Night shift on the scaffold? Only if the lanterns are lit. |
| <code>wk_bess_06</code> | <code>weather:fog</code> | Fog on the poles. You cannot see your own hands. Grip them anyway. |
| <code>wk_bess_07</code> | <code>hungry</code> | I would trade a rumour for a heel of bread. A small rumour. |
| <code>wk_bess_08</code> | <code>house_complete</code> | The scaffold is coming down. Shame. I liked the view from up there. |

<b>Exchanges</b>

- <code>wk_bess_ex1</code> (the captain and the bakery)
  - NPC: "Have you heard about the captain and the bakery?"
  - "Tell me." → "Only if you bring me something sweet. The Brass Fish has the good cakes." <code>end</code>
  - "I don't gossip." → "Good. Then you can listen and say nothing." <code>end</code>
  - "Not interested." → "Pity. It is a fine scandal." <code>end</code>
- <code>wk_bess_ex2</code> (loose pole)
  - NPC: "Need a hand up? The scaffold is loose on the third pole."
  - "Please." → "Grab the rope, not the pole. Poles are gossips too, and they fall." <code>end</code>
  - "I'll climb alone." → "Brave, or foolish. Same thing up here." <code>end</code>
  - "Let's wait for Jory." → "Jory takes an hour to say hello. Good call." <code>end</code>
- <code>wk_bess_ex3</code> (rope shortage)
  - NPC: "The scaffold is down to three lashings and a prayer. Got a spare?"
  - "I'll get rope." → "From Wenna's cart, not the old stuff from the market." <code>end</code>
  - "Ask Jory." → "Jory is busy being sweet to planks." <code>end</code>
  - "No." → "Then I hang the next storey on hope." <code>end</code>
- <code>wk_bess_ex4</code> (quiet pool)
  - NPC: "The Still Pool has been quiet all day. Are the omens bad?"
  - "No, just quiet." → "Quiet is the best omen. Nothing to scrub off." <code>end</code>
  - "Bad, I think." → "Do not say that! Say steady three times. It works." <code>end</code>
  - "Ask a seer." → "Seers want payment. I want a laugh." <code>end</code>

---

## Wenna Stairfoot (<code>wk_wenna</code>)

<b>Greeting</b> <code>wk_wenna_greet</code> (<code>greeting</code>): "Coming through! Mind the cart. Mind me. Mind the stairs most of all."

<b>Talk lines</b>

| Id | Trigger | Line |
| --- | --- | --- |
| <code>wk_wenna_01</code> | <code>idle</code> | I know every stair in Oort by its creak. This one moans. That one sings. |
| <code>wk_wenna_02</code> | <code>idle</code> | I have hauled stone up the cart road since I was small enough to get lost in a hod. |
| <code>wk_wenna_03</code> | <code>flow:steady</code> | Steady water, steady stairs. My legs love a steady river. |
| <code>wk_wenna_04</code> | <code>flow:swift</code> | Swift day! Keep your bags tight and your feet tighter. |
| <code>wk_wenna_05</code> | <code>time:dawn</code> | Dawn carts. Everybody is grumpy and the bread is still warm. Win. |
| <code>wk_wenna_06</code> | <code>weather:wind</code> | Wind on the cliff road. My hat has left me. Good riddance. |
| <code>wk_wenna_07</code> | <code>shortage:timber</code> | No timber on the cart. Half a scaffold for dinner. |
| <code>wk_wenna_08</code> | <code>house_complete</code> | Another house up the hill. I carried the first load. Nobody remembers the first load. |

<b>Exchanges</b>

- <code>wk_wenna_ex1</code> (wrong cart)
  - NPC: "Your load is on the wrong cart. It is bound for the tower, not the Brass Fish."
  - "Switch it for me." → "You are a saint. A short, tired saint with a sprained toe." <code>end</code>
  - "Is it heavy?" → "Only when you think about it." <code>end</code>
  - "Not my problem." → "Everything on a cliff is somebody's problem. Lucky you, this one is mine." <code>end</code>
- <code>wk_wenna_ex2</code> (shortcut)
  - NPC: "Shortcut through the Archive stair? It is steep."
  - "Show me." → "Left at the moss, right at the crack, then pray at the top." <code>end</code>
  - "Too risky." → "Wise. Take the long way and be late for the bread." <code>end</code>
  - "Take the cart road." → "My favourite. Stay on it, the cart knows the way." <code>end</code>
- <code>wk_wenna_ex3</code> (hunger)
  - NPC: "Got any bread? My stomach has started a union."
  - "Here, take half." → "You are the best person on Ledge Four." <code>end</code>
  - "Try the Daily Loaf." → "Sold out. Again. The bakery must be run by a river." <code>end</code>
  - "Work first, food later." → "The stomach disagrees, and so do I." <code>end</code>
- <code>wk_wenna_ex4</code> (torrent bell)
  - NPC: "The gauge bell rang Torrent. Everybody is moving the carts uphill."
  - "Should I move too?" → "Yes. Up is good. Up is always good when water is involved." <code>end</code>
  - "It is just noise." → "Noise that drowns carts. Believe the bell." <code>end</code>
  - "I'll stay here." → "Stay with the bell, then. It gets very loud." <code>end</code>

---

## Barks (shared pool)

Play one at random from the matching trigger. The speaker may be any worker on that task.

| Id | Trigger | Line |
| --- | --- | --- |
| <code>bark_01</code> | <code>bark:hod</code> | Hod up, hod down, hod up again. The stairs are keeping count. |
| <code>bark_02</code> | <code>bark:ladder</code> | Three rungs, breathe, three rungs. Do not look down, looking down is for birds. |
| <code>bark_03</code> | <code>bark:brick</code> | Butter, bed, brick, tap. Butter, bed, brick, tap. Sing it with me. |
| <code>bark_04</code> | <code>bark:shortage:stone</code> | No stone! The wall is staring at us. |
| <code>bark_05</code> | <code>bark:shortage:timber</code> | No planks! The scaffold is shaking its head. |
| <code>bark_06</code> | <code>bark:hungry</code> | My belly is writing a letter to the baker. It is angry. |
| <code>bark_07</code> | <code>bark:house</code> | A house stands! Someone open the shutters and let the river in. |
| <code>bark_08</code> | <code>bark:brick</code> | One more course, then we rest. We always say that. |
| <code>bark_09</code> | <code>bark:ladder</code> | Hold the ladder, friend. The ladder is holding us. |
| <code>bark_10</code> | <code>bark:hod</code> | Tap the hod on the rim, it is the only thanks it ever gets. |

---

## Reactions (time, weather, flow)

Any worker may use these. Keep them short. One line per trigger is enough for a first pass.

| Id | Trigger | Line |
| --- | --- | --- |
| <code>react_flow_still_1</code> | <code>flow:still</code> | Still water. The bell is quiet. The cliff is holding its breath. |
| <code>react_flow_steady_1</code> | <code>flow:steady</code> | Steady water. A good day for a steady wall. |
| <code>react_flow_swift_1</code> | <code>flow:swift</code> | Swift water. Keep your footing and your opinions to yourself. |
| <code>react_flow_torrent_1</code> | <code>flow:torrent</code> | Torrent! Stop the work and climb. The river is coming up. |
| <code>react_time_dawn_1</code> | <code>time:dawn</code> | Dawn is the best hour and the worst one. Both are true. |
| <code>react_time_day_1</code> | <code>time:day</code> | Full day. The shadows are short and so are our tempers. |
| <code>react_time_dusk_1</code> | <code>time:dusk</code> | Dusk. The stone turns gold, the lanterns wake up. Home soon. |
| <code>react_time_night_1</code> | <code>time:night</code> | Night. Only the watch and the lanterns are awake. Keep quiet. |
| <code>react_weather_clear_1</code> | <code>weather:clear</code> | Clear sky. You can see the whole gorge from here. It is showing off. |
| <code>react_weather_rain_1</code> | <code>weather:rain</code> | Rain again. Cover the lime and curse the sky, in that order. |
| <code>react_weather_fog_1</code> | <code>weather:fog</code> | Fog on the courses. Lay slow and keep one hand on the wall. |
| <code>react_weather_wind_1</code> | <code>weather:wind</code> | Wind on the cliff. Tie everything down, including your hat. |

---

## Change log

- 26 Nov 2026: v1.0 drafted for 8 worker NPCs, shared barks and reactions. Names and voices follow the Content Bible (Townsfolk: names, workers). Keep the Google Doc copy in step with this page.
</content>
</page>