# Design: Townsfolk Stories and Speech Voices v1.0

Module: oort-game/modules/stories.js (+ stories.data.js, stories.voices.js, stories.test.js). Built 27 Nov 2026. Decided by Forest: "Both, cast grows" (written core cast plus generated townsfolk who can earn a story), and "generate many many many ways of talking, then any one NPC gets one of them".

## How it works
- A generated townsperson (cls common, no authored persona) collects notable deeds. A strong deed (weight 4: rescuing someone, being saved from raiders, losing someone) promotes at once; weaker deeds add up (service 2, haggle 2, trade 3, house 3, big trade 3, shortage 3, festival 3) and promote past 4 points, with a seeded 55% gate. No day-number triggers: long service is the person's own time on the job (6 game days of work).
- Promotion builds a persona (greeting, three idle lines, one short two-choice conversation, keepsake props for their home) from templates. Everything is seeded by WORLD_SEED and the person's id, so the same game tells the same story and a new game tells a new one. Later deeds add up to 2 more idle lines.
- Limits: 30 promoted people, one promotion per 90 s of play, so the cast grows slowly.
- Each person gets exactly one voice, fixed for them. A voice = one of 48 archetypes x 10 quirks x 12 address terms = 5760 voices. The voice rewrites every line they say (word swaps, cadence, openers, closers, a verbal tic, how they address you).
- Tone (open card for Forest): mixed warm, wry or plain by seed (default), or one tone for everyone.

## Deed kinds
- **service**: long service (weight 2), story title "Years at the work"
- **house**: found a house (weight 3), story title "A door of their own"
- **trade**: got a trade (weight 3), story title "A trade at last"
- **rescuer**: pulled someone out of trouble (weight 4), story title "Lent a hand when it counted"
- **rescued**: was saved from raiders (weight 4), story title "Saved from the raid"
- **loss**: lost someone (weight 4), story title "A loss, carried"
- **haggle**: won a haggle (weight 2), story title "The famous haggle"
- **bigtrade**: traded big (weight 3), story title "A deal people still talk about"
- **shortage**: came through a shortage (weight 3), story title "The lean season"
- **festival**: had a festival role (weight 3), story title "Carried the festival"

## Voice archetypes (48)
- **Bluff dockhand** (bold): opens "Right then." / "Aye." / "Hah."; closes "That is the long and short." / "And that is that."
- **Dry clerk** (formal): opens "Strictly speaking," / "For the record,"; closes "Noted." / "So it stands."
- **River poet** (soft): opens "Listen, the water says," / "As the river tells it,"; closes "So the water goes." / "The river will remember."
- **Bread philosopher** (ramble): opens "Consider the loaf." / "Funny thing about bread:"; closes "Rise, then rest, as the dough teaches." / "Think on that."
- **Stone counter** (clip): opens "Count them." / "Measured:"; closes "Twelve and true." / "Level, near enough."
- **Gull talker** (bold): opens "Squawk. Ahem." / "Hear this:"; closes "The gulls agree." / "Loud, but true."
- **Lantern gossip** (ramble): opens "Between us," / "Do not repeat this, but"; closes "You did not hear it from me." / "Pass it on, quietly."
- **Hurried courier** (clip): opens "Quick," / "No time, but"; closes "Must run." / "Off I go."
- **Gentle elder** (soft): opens "Ah, child of the lanes," / "Now then, now then,"; closes "There, there." / "Mind how you go."
- **Cheery barker** (bold): opens "Step up!" / "Good news!"; closes "Come again!" / "What a day!"
- **Formal steward** (formal): opens "If I may," / "With respect,"; closes "At your service." / "I trust that is clear."
- **Sleepy night owl** (soft): opens "Mm. Yes." / "Hm, where was I,"; closes "Hm. Sleepy." / "Is it morning already?"
- **Stern warden** (clip): opens "Mark me." / "Hear this."; closes "That is all." / "Remember it."
- **Nervous apprentice** (ramble): opens "Um, well," / "Sorry, I think,"; closes "Sorry, was that all right?" / "I hope that made sense."
- **Proud craftsperson** (bold): opens "Mark my work:" / "Well,"; closes "Made to last." / "You will not find better."
- **Omen watcher** (soft): opens "The signs say," / "Mind the pillar, but"; closes "The pillar knows." / "Watch the water."
- **Weather watcher** (ramble): opens "Sky was odd today, and" / "Wind is turning, so"; closes "Smell that? Rain." / "Weather waits for no one."
- **Old sailor** (bold): opens "Back when I sailed," / "Heave to,"; closes "Fair winds." / "Steady as she goes."
- **Cliff climber** (clip): opens "Up high," / "Mind your footing:"; closes "Hold tight." / "Do not look down."
- **Tide reader** (soft): opens "Between tides," / "When the water drops,"; closes "Tides turn." / "Wait for the next ebb."
- **Market crier** (bold): opens "Hear ye!" / "Fresh news:"; closes "Spread the word!" / "Fair and square!"
- **Shy mumbler** (soft): opens "Um... " / "Oh, hm,"; closes "...sorry." / "...if that is all right."
- **Sing-song** (soft): opens "La, la," / "Hey-ho,"; closes "Hum hum." / "There it is."
- **Blunt speaker** (clip): opens "Look." / "Honestly,"; closes "Take it or leave it." / "No offence."
- **Teasing wit** (bold): opens "Oh, you." / "Do not look so grave,"; closes "Admit it, you liked that." / "I jest. Mostly."
- **Wistful soul** (soft): opens "Once," / "I think often that"; closes "Ah, well." / "Things pass."
- **Cautious one** (soft): opens "Carefully now," / "I would say, if I may,"; closes "But do not take my word." / "Best be sure."
- **Excitable talker** (bold): opens "Oh! Oh!" / "Can you believe it,"; closes "Isn't it wonderful?" / "I could burst!"
- **Deadpan voice** (clip): opens "Right." / "As expected,"; closes "Thrilling." / "Truly."
- **Storyteller** (ramble): opens "Now, listen," / "Gather round,"; closes "And that is the tale." / "That is how it was."
- **Haggler's patter** (ramble): opens "Between us, for a fair price," / "Let me be honest:"; closes "I will not say twice." / "Name your price."
- **Scholar hedging** (formal): opens "It is said that" / "By some accounts,"; closes "though sources differ." / "or so the archive suggests."
- **Temple devotee** (soft): opens "By the Rising Water," / "Blessed be the flow,"; closes "May the water keep you." / "So it rises."
- **Mason measured** (clip): opens "Measure twice:" / "Plumb and square,"; closes "Cut once." / "True to the line."
- **Baker's warmth** (soft): opens "Fresh and warm," / "Dear, taste first,"; closes "There is always a crust for you." / "Warm hands, warm heart."
- **Fisher's patience** (ramble): opens "Wait. Wait," / "Slowly,"; closes "Fish come to the patient." / "Nothing rushes the tide."
- **Gardener of seasons** (soft): opens "In its season," / "Give it time,"; closes "Everything blooms in turn." / "Water it, then wait."
- **Courtly manner** (formal): opens "Pray," / "With your leave,"; closes "I remain your servant." / "Be well."
- **Plain farmer** (clip): opens "Well," / "Reckon"; closes "Rain will tell." / "That is farming."
- **Quiet minimalist** (clip): opens "Mm." / "Yes."; closes "That is all." / "Enough said."
- **Over-explainer** (ramble): opens "To explain properly," / "What I mean is,"; closes "Does that make sense? Let me try again." / "In other words, yes."
- **Rhetorical questioner** (ramble): opens "Is it not strange that" / "Who would believe it,"; closes "Who can say?" / "Is that not so?"
- **Name dropper** (bold): opens "As the Gauge-keeper once told me," / "Hesper Lowe would agree:"; closes "Ask anyone at the Diviners' Gate." / "So the elders say."
- **Born optimist** (bold): opens "Bright side:" / "Good news,"; closes "It will all be fine!" / "Things are looking up!"
- **Cheerful grumbler** (clip): opens "Hmph." / "Typical,"; closes "Could be worse. Probably." / "Mutter, mutter."
- **Drip philosopher** (soft): opens "Drip by drip," / "A drip is a day,"; closes "Count your drips." / "All rivers start small."
- **Frugal counter** (clip): opens "Mind the cost," / "Pennies count,"; closes "Save a shell." / "Waste not."
- **Weary traveller** (soft): opens "Sigh." / "Long road, but"; closes "Time for a sit." / "My feet agree."

## Quirks
none, trail, echoQ, yousee, count, sorry, river, throat, hum, repeat

## Address terms
friend, traveller, neighbour, stranger, dear one, good soul, river friend, newcomer, citizen, pilgrim, mate, you there

## Story templates (slots: first name, job, home, kin, habit)

### service
**Warm**
- Greetings: {first}, {job}. Longer at this than I like to count. Sit, if you have the time. | Ah, a face that stops to talk. {first}. I have worked this corner of {home} for a long while.
- Idle: Same hands, same work, and I would not swap it. | They say I will outlast the building. I say the building needs me. | Some days the work knows me better than I know myself.
- Opens: You are looking at someone who has done the same job a very long time. Ask me anything about it.
- Asks: "How do you keep at it?" then "One day, then the next. Mostly I like the people who pass by. Today that includes you." ; "Any advice?" then "Take the work seriously and yourself lightly. And keep a good pair of boots."

**Wry**
- Greetings: {first}. {job}. I have been here so long the stones nod when I pass. | Another visitor. I would offer you my chair, but it knows my shape and not yours.
- Idle: They offered me a rest once. I tried it for an afternoon. | If I leave, who corrects the new ones? Think of the mistakes. | I have worn a groove in {home}. It is the only thing I own that keeps getting bigger.
- Opens: Long service has taught me exactly two things. Would you like to hear them?
- Asks: "Go on." then "One: the work is never finished. Two: nobody tells you that on the first day." ; "I will pass." then "Sensible. I never listened either."

**Plain**
- Greetings: {first}. {job}. Been at it a long time. | Hello. I work here. Have done for years.
- Idle: Work is work. It gets done. | I know every stone in this row by its crack. | Slow is fine. Steady is better.
- Opens: I have kept this post longer than most. People ask how.
- Asks: "How?" then "I turn up. That is nearly all of it." ; "Is it worth it?" then "Yes. Most days."


### house
**Warm**
- Greetings: {first}. Come in, well, come near. I finally have a door of my own in {home}. | I had a roof over me by the river for years. Now I have walls too. Imagine.
- Idle: I keep touching the doorframe. Just to be sure. | First night, I could not sleep for the quiet. Lovely quiet. | I swept the step twice today. It did not need it.
- Opens: Do you know what it is to put a key in your own lock? I will tell you if you like.
- Asks: "Tell me." then "Your hand shakes a little. Then the door swings, and it is yours. Do it once and you never forget." ; "Congratulations." then "Thank you. Say it again, I like it."

**Wry**
- Greetings: {first}, householder. I have a door, a latch and opinions about both. | Welcome to {home}, where I now pay attention to drafts. Very grown up.
- Idle: I own a doorstep. Do not tell the pigeons. | The neighbours have noticed me. I have noticed the neighbours. | Turns out a house has far more corners than a street.
- Opens: A house is a lot of work. I would not trade it. Ask me why.
- Asks: "Why not?" then "Because the leak is mine. It is a very good leak." ; "Is it nice?" then "The nicest. And the roof only complains at night."

**Plain**
- Greetings: {first}. I have a house now, in {home}. | Hello. I found a place at last. Small, but mine.
- Idle: Four walls. Good. | Rent nobody. Own nothing else. Fine by me. | Slept well. First time in a while.
- Opens: It took me a long while to get a roof. You can ask about that.
- Asks: "How did you get it?" then "Saved. Waited. A lot of walking past other people's doors." ; "Is it enough?" then "It is enough."


### trade
**Warm**
- Greetings: {first}. I am a {job} now, properly. Someone gave me a chance and I mean to deserve it. | Careful, you are talking to a real {job}. Brand new at it, and very proud.
- Idle: My hands are learning faster than my head. Good sign, I think. | I practise {habit} when no one is looking. | Every {job} started somewhere. I started here.
- Opens: I am a {job} now, and I still cannot quite believe it. Want to hear how it happened?
- Asks: "Yes, please." then "I kept showing up. One day they handed me the tools and said, go on then. Best day of my life." ; "Do you like it?" then "I love it. Do not tell my back."

**Wry**
- Greetings: {first}, {job}. Officially. I have the papers and the blisters to prove it. | A {job}! Me! The town has lowered its standards, and I thank it.
- Idle: I am only slightly bad at it now. Progress. | My teacher says I have talent. Nobody checks on what kind. | I practise {habit} when no one is looking. Possibly when they are.
- Opens: I have a trade. It was an accident. A very good accident.
- Asks: "How?" then "I stood near the work long enough that it gave me a job. Persistence, or loitering." ; "Is it hard?" then "Yes. I would do it again, which is the worrying part."

**Plain**
- Greetings: {first}. I am a {job} now. | Hello. I have work. A trade, even.
- Idle: Learning. Slowly. | The tools are heavier than they look. | Another day, another thing to get right.
- Opens: I did not have a trade before. Now I do.
- Asks: "Good for you." then "Thanks. I still have a lot to learn." ; "How did it come about?" then "Someone needed hands. Mine were free."


### rescuer
**Warm**
- Greetings: {first}. People are kind enough to say I did something brave. I only ran faster than I thought. | Hello. I am the one who went in after {kin}. It was not even a hard choice, really.
- Idle: I still hear it sometimes. But {kin} is well, and that helps. | People bring me bread now. I did not ask for bread. | Anyone would have done it. I happened to be there.
- Opens: Folk talk about what happened. I would rather you heard it from me. Do you have a moment?
- Asks: "Please tell me." then "There was trouble, and {kin} was stuck in the middle of it. I moved before I thought. That is all." ; "You are a hero." then "Hardly. A neighbour. That is the better word."

**Wry**
- Greetings: {first}. Yes, that one. I have been told I am brave, which is a rumour. | I pulled {kin} out of a spot. I now carry the title of Reasonably Quick.
- Idle: The bread is lovely. I would still prefer the quiet. | I did not plan it. My legs did. I have since had words with them. | People shake my hand too hard now.
- Opens: There is a tale about me, and half of it is wrong. Shall I fix the half?
- Asks: "Fix it." then "I was not calm. I was terrified. I just did the next thing, then the next thing." ; "Leave it, it is a good tale." then "Well. I did say it was half wrong, not all."

**Plain**
- Greetings: {first}. I helped {kin} when it went wrong. | Hello. You may have heard. It was nothing much.
- Idle: Done is done. | {kin} thanks me. I tell them to stop. | Nobody else was close enough.
- Opens: I got someone out of trouble. People bring it up.
- Asks: "What happened?" then "It went wrong fast. I went in. We both came out." ; "Was it frightening?" then "Yes."


### rescued
**Warm**
- Greetings: {first}. The wardens got me out when the raiders came. I owe the town more than I can say. | Hello. I almost was not here to say hello. Thank you for being someone to say it to.
- Idle: Every sunrise feels borrowed, in a good way. | I look at the gate now and say thank you. | I am learning to sleep with the door unbolted. It takes time.
- Opens: I was in the raid, and I was saved. Would you like to know what the town did for me?
- Asks: "Yes." then "They came for me, strangers and neighbours both. That is the town I live in." ; "I am glad you are safe." then "So am I. More than I show."

**Wry**
- Greetings: {first}. Survivor of the raid, by the narrowest margin and the best luck. | I was saved from raiders. I have not stopped checking the locks since.
- Idle: I have counted the locks twice. Today. | The town is kind. I am slightly more careful than before. | My knees remember the raid better than I do.
- Opens: I have a story that ends well, which is rare. Do you want it?
- Asks: "Tell it." then "Fear, a lot of running, then a warden with a big lantern. It ends with soup." ; "Maybe later." then "Take your time. It is not going anywhere. Neither am I."

**Plain**
- Greetings: {first}. I was caught in the raid. Wardens brought me out. | Hello. I am alive because of the wardens.
- Idle: I check the doors now. | The wardens do their work. | I am here.
- Opens: The raid left a mark on me. The rescue did too.
- Asks: "I am sorry." then "Thank you. It is over." ; "Are you well?" then "Mostly. Day by day."


### loss
**Warm**
- Greetings: {first}. I lost {kin} not long ago. I am out among people because it helps. | Hello. It is good to be spoken to. I have been quiet for a while.
- Idle: They would have liked this morning. I tell them so. | I carry a little of them in every day. It is heavy and it is welcome. | The river takes and the river gives. I am still learning which this was.
- Opens: I lost someone dear. I do not mind talking about them. Do you have a moment?
- Asks: "Tell me about them." then "Stubborn. Funny. Always had a spare coin for a stranger. I try to be a little like that." ; "I am sorry." then "Thank you. It helps to hear it."

**Wry**
- Greetings: {first}. I lost {kin}. They would be rolling their eyes at how solemn I am. | Hello. I am not good company this season, but I am trying.
- Idle: {kin} would have had a joke ready. I am practising theirs. | I set a second cup out by mistake. Then I drank both. | Grief makes you very thorough about the housekeeping.
- Opens: I will tell you something small about the person I lost. Small things are the ones that stay.
- Asks: "Go on." then "They hummed out of tune on purpose. Every morning. I miss it terribly." ; "I would rather not." then "Of course. You are kind to be here anyway."

**Plain**
- Greetings: {first}. I lost {kin}. | Hello. It has been a hard season.
- Idle: One day at a time. | I keep working. It helps. | They are missed.
- Opens: I lost someone. I do not say much about it.
- Asks: "I am sorry." then "Thank you." ; "Can I help?" then "Just stay a moment."


### haggle
**Warm**
- Greetings: {first}. I once talked a merchant down a whole tenth and we both left smiling. | Hello! Ask me about the best bargain in the market. It was mine, and nobody was hurt.
- Idle: A fair price makes both sides taller. | I like a good chat over coin. The coin is almost an excuse. | The trick is to enjoy it. They can tell.
- Opens: I have a haggling story. The merchant still waves at me. Want to hear it?
- Asks: "Please." then "I asked about the family before I asked about the price. They dropped it themselves." ; "Teach me." then "Listen more than you talk. And never insult the goods."

**Wry**
- Greetings: {first}. Haggler. I turned a firm price into a soft one. The merchant is still recovering. | Prices are like cats. Approach slowly, do not look directly.
- Idle: I have not paid the asking price since the ninth of never. | Merchants see me coming and start the discount early. | Ask the price. Gasp slightly. Wait. It works every time.
- Opens: I won the haggle of the season. Admire me briefly, then I will explain how.
- Asks: "I admire you." then "Thank you. Now, the method: ask twice, buy once, smile always." ; "Prove it." then "Fine. Ask me the price of anything. I will find a way to halve it."

**Plain**
- Greetings: {first}. I bargain well. | Hello. Prices are open to talk.
- Idle: Ask twice. | Never pay the first price. | Patience wins a haggle.
- Opens: I got a good deal once. The merchant respected it.
- Asks: "How?" then "Calm voice. Real interest. No hurry." ; "Any tips?" then "Know what it is worth first."


### bigtrade
**Warm**
- Greetings: {first}. I made a large trade not long ago. The kind folk write down. We both came out ahead. | Hello. I brought a whole cartload across the market and it all found a home.
- Idle: A big deal is a lot of small trusts in a row. | I still have the tally stick. I keep it by the bed. | The whole row came out to watch. I felt nine feet tall.
- Opens: I closed the biggest deal of my life. Would you like the story?
- Asks: "Yes." then "Months of asking around, then one fair handshake. The ring changed hands, and so did my luck." ; "Was it risky?" then "Awfully. The best ones are."

**Wry**
- Greetings: {first}. Trader. I moved a mountain of goods and only slightly bruised my pride. | Large deals are like large soups. Many ingredients, one good smell.
- Idle: I counted the drips three times. They matched, which was upsetting. | There is a small hat for rich people. I have started browsing. | My partner in the deal still sends me pastries. I accept the terms.
- Opens: I brokered something big. Ask me the number. Go on, ask.
- Asks: "What was the number?" then "A rather large one. I will let the ledgers argue about it." ; "I do not care about the number." then "Wonderful. Neither does my accountant, apparently."

**Plain**
- Greetings: {first}. I made a big trade. | Hello. Business went well this season.
- Idle: Goods moved. | Fair deal. Fair profit. | The market is steady.
- Opens: I closed a large deal recently.
- Asks: "Congratulations." then "Thank you." ; "How did it go?" then "Slowly, then all at once."


### shortage
**Warm**
- Greetings: {first}. We went through the lean season together, this town. I shared what I had and so did everyone. | Hello. I remember the empty shelves. I also remember who came to help.
- Idle: Bread tastes different after a lean year. | I keep a little extra now. Not much. Enough to share. | The granary doors look better to me than they used to.
- Opens: The shortage is behind us. Do you want to hear what it was like from my side of the counter?
- Asks: "Please." then "Thin days. We stretched everything. People shared. I never forgot that." ; "I am glad it passed." then "So am I. And I would do the sharing again."

**Wry**
- Greetings: {first}. Survivor of the shortage. I can make a meal from one onion and an opinion. | I have eaten the same soup for a week and learned to respect it.
- Idle: I have developed feelings about turnips. | Every loaf now gets a small ceremony. | I stood in a queue so long I made friends. Good ones.
- Opens: Have I told you about the shortage? Of course not. I will fix that.
- Asks: "Tell me." then "Scarcity, a very long line, and one cousin with a secret sack of grain. We are speaking again." ; "Spare me." then "The queue was worse. Thank you for being brief."

**Plain**
- Greetings: {first}. I lived through the shortage. | Hello. We had little. We managed.
- Idle: Waste nothing. | I store a little extra. | Lean years teach.
- Opens: The shortage was hard on everyone. I still think about it.
- Asks: "How did you manage?" then "Shared. Stretched. Waited." ; "Is it over?" then "For now."


### festival
**Warm**
- Greetings: {first}. I had a part in the last festival and I am still smiling about it. | Hello! You should have seen it. The lanterns, the music, me in my best collar.
- Idle: I am already thinking about next year. | The lanterns still hang in my head. | Someone cheered my name. I have not stopped grinning.
- Opens: I carried a role in the festival and the whole square cheered. Want to hear?
- Asks: "Tell me." then "I was nervous, then the music started. Nobody remembers the nerves, only the song." ; "I missed it." then "There will be another. I will save you a good spot."

**Wry**
- Greetings: {first}. Festival performer. Please applaud later. I will wait. | I had a festival role. I did not fall over, which was the real triumph.
- Idle: I have since been recognised by a goat. | My costume still has glitter in places the glitter should not be. | A child asked for my autograph. I gave it, shakily.
- Opens: I was in the festival. Briefly famous. Ask me about my entrance.
- Asks: "Your entrance?" then "Slow, graceful, and slightly late. I call it timing." ; "Never mind." then "Fame is fleeting. So is my patience."

**Plain**
- Greetings: {first}. I had a part in the festival. | Hello. Festival role. It went well.
- Idle: Practice paid off. | The crowd was kind. | It was a good night.
- Opens: I took part in the festival this year.
- Asks: "How did it go?" then "Well. I was glad." ; "Would you do it again?" then "Yes."

## Sample generated people (seed 20261126)

**Wren Tolliver** (service, w, voice: Teasing wit, sorry, says "traveller")
- Greeting: Sorry. Ah, a face that stops to talk. Wren. I have worked this corner of the Cove for a long while!
- Idle: Do not look so grave, same hands, same work, and I would not swap it!
- Asks: Oh, you. you are looking at someone who has done the same job a very long time. Ask me anything about it!

**Ada Marsh** (house, w, voice: Excitable talker, river, says "stranger")
- Greeting: Oh! Oh! ada. Come in, well, come near. I finally have a door of my own in Market Row!
- Idle: I keep touching the doorframe. Just to be sure.
- Asks: Oh! Oh! do you know what it is to put a key in your own lock? I will tell you if you like!

**Ivo Cressmere** (trade, p, voice: Shy mumbler, count, says "stranger")
- Greeting: I think ivo. I am a porter now. ...sorry.
- Idle: Um... I think learning. Slowly. ...sorry.
- Asks: I did not have a trade before. Stranger, Now I do. one, two, three.

**Mara Quill** (rescuer, y, voice: Shy mumbler, says "mate")
- Greeting: Um... I think I pulled a fellow worker out of a spot. I now carry the title of Reasonably Quick.
- Idle: I think the bread is lovely. Mate, I would still prefer the quiet. ...if that is all right.
- Asks: Oh, hm, I think there is a tale about me, and half of it is wrong. Shall I fix the half?

**Tobin Hale** (rescued, y, voice: Deadpan voice, echoQ, says "dear one")
- Greeting: I was saved from raiders. Dear one, I have not stopped checking the locks since.
- Idle: I have counted the locks twice. Dear one, Today. Eh?
- Asks: As expected, I have a story that ends well. Which is rare. Do you want it?

**Sefa Dunmore** (loss, w, voice: Rhetorical questioner, sorry, says "good soul")
- Greeting: Is it not strange that hello. And, well, it is good to be spoken to. I have been quiet for a while.
- Idle: Who would believe it, they would have liked this morning. I tell them so.
- Asks: Sorry. I lost someone dear. And, well, i do not mind talking about them. Do you have a moment?

**Wren Tolliver** (haggle, w, voice: Born optimist, echoQ, says "neighbour")
- Greeting: Bright side: hello! Ask me about the best bargain in the market. It was mine, and nobody was hurt! Eh?
- Idle: Bright side: a fair price makes both sides taller!
- Asks: Bright side: I have a haggling story. The merchant still waves at me. Want to hear it?

**Ada Marsh** (bigtrade, y, voice: Bread philosopher, says "mate")
- Greeting: Funny thing about bread: ada. Mate, And, well, trader. I moved a mountain of goods and only slightly bruised my pride.
- Idle: I counted the drips three times. And, well, they matched, which was upsetting. Rise, then rest, as the dough teaches.
- Asks: I brokered something big. And, well, ask me the number. Go on, ask.

**Ivo Cressmere** (shortage, w, voice: Bread philosopher, yousee, says "pilgrim")
- Greeting: Funny thing about bread: ivo, pilgrim, you see. And, well, we went through the lean season together, this town. I shared what I had and so did everyone.
- Idle: Consider the loaf. bread tastes different after a lean year. Rise, then rest, as the dough teaches.
- Asks: The shortage is behind us, you see. And, well, do you want to hear what it was like from my side of the counter?

**Mara Quill** (festival, y, voice: Frugal counter, says "mate")
- Greeting: Mara. Mate, Festival performer. Please applaud later. I will wait.
- Idle: I have since been recognised by a goat.
- Asks: I was in the festival. Briefly famous. Ask me about my entrance.

**Tobin Hale** (service, p, voice: Frugal counter, hum, says "stranger")
- Greeting: Hm hm. Stranger, Tobin. Porter. Been at it a long time.
- Idle: Hm hm. Work is work. It gets done.
- Asks: Hm hm. I have kept this post longer than most. People ask how.

**Sefa Dunmore** (house, p, voice: Frugal counter, says "citizen")
- Greeting: Sefa. I have a house now. In Shelf Row. Save a shell.
- Idle: Four walls. Good. Save a shell.
- Asks: It took me a long while to get a roof. You can ask about that. Save a shell.
