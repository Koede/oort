Version 1.0, 26 Nov 2026. Draft game copy for the cave shrines. Every line has an id, a trigger and the text. Developers wire by id; triggers are event names. Omen titles match Content Bible section 2 exactly. Voice: short lines, concrete nouns, riddles that stay brief. Never explain the magic.

## Seer roster

- <b>aurelith\_voss</b>: High Seer Aurelith Voss, elder of the Still Pool. Exact, dry, tender under the crust.
- <b>caldris</b>: Seer Caldris, reads the Torrent stair. Loud, quick, superstitious.
- <b>ysolt\_veiled</b>: Seer Ysolt the Veiled. Face covered, reads the pool by touch.
- <b>nerienne\_frostmere</b>: Lady Nerienne Frostmere, court seer to Queen Ysmeine. Cold, precise, quietly kind.
- <b>ilun\_tarrow</b>: Ilun Tarrow, apprentice. Eager, often wrong, new to the trade. Not yet in Content Bible section 3; add on next sync.
- <b>sefa\_deepwell</b>: Sefa Deepwell, reads the lower caves from a boat. Plain-spoken, salty.

## Greetings

- <b>aurelith\_voss.greet</b> \| trigger: greet.first\_meeting \| "You stand in the water's light, and the water has not decided about you yet. Sit. It will."
- <b>caldris.greet</b> \| trigger: greet.first\_meeting \| "A new face at the shrine! Don't touch the bell. Everyone touches the bell."
- <b>ysolt\_veiled.greet</b> \| trigger: greet.first\_meeting \| "I cannot see you. I can hear you breathing, and you are nervous. Good. Stand there."
- <b>nerienne\_frostmere.greet</b> \| trigger: greet.first\_meeting \| "The Queen said you might come. The Queen says a great many things. Speak, then."
- <b>ilun\_tarrow.greet</b> \| trigger: greet.first\_meeting \| "Are you a seer? You look like one. Are you? I am only nearly one."
- <b>sefa\_deepwell.greet</b> \| trigger: greet.first\_meeting \| "Mind the boat. It bites, and the river bites harder."

## Talk lines

### Aurelith Voss

- <b>aurelith\_voss.idle\_1</b> \| trigger: idle \| "The water is never wrong. It is only early, or late, or looking at something else."
- <b>aurelith\_voss.idle\_2</b> \| trigger: idle \| "Forty years I have read this pool. It has shown me my own face twice, and I enjoyed neither time."
- <b>aurelith\_voss.still</b> \| trigger: flow.still \| "Still water. Sit with me. Sometimes the answer is that there is no answer yet."
- <b>aurelith\_voss.swift</b> \| trigger: flow.swift \| "Swift. Somebody is about to run. I hope they tied the boat."
- <b>aurelith\_voss.torrent</b> \| trigger: flow.torrent \| "Torrent. Ring the bell, then tell the Queen. Tell her gently, if you can find a gentle word in this house."
- <b>aurelith\_voss.growth</b> \| trigger: town.wall\_grew \| "The city grew a wall overnight. The river remembers. I am trying to remember too."
- <b>aurelith\_voss.hungry</b> \| trigger: town.hungry \| "A seer who is hungry reads only his stomach. Bread first, then the river."
- <b>aurelith\_voss.omen\_q</b> \| trigger: player.asks\_omen \| "The omens never repeat. Be grateful. A thing that repeats is a thing you stop hearing."

### Caldris

- <b>caldris.idle\_1</b> \| trigger: idle \| "My knees say Swift. My knees have been wrong for six years, but I am loyal to them."
- <b>caldris.idle\_2</b> \| trigger: idle \| "Don't look at the drop. The drop looks back."
- <b>caldris.still</b> \| trigger: flow.still \| "Still! Nobody is going anywhere, which means I finally get to eat my soup hot."
- <b>caldris.swift</b> \| trigger: flow.swift \| "Swift! Light the lamps and check the ropes. Ropes always lie about their strength."
- <b>caldris.torrent</b> \| trigger: flow.torrent \| "TORRENT! Get off the stairs. Bells first, prayers after. Sit down if you have a stomach."
- <b>caldris.shortage\_stone</b> \| trigger: shortage.stone \| "No stone, no wall. No wall, no wall. I will say it until the quarry hears."
- <b>caldris.hungry</b> \| trigger: town.hungry \| "Not one crumb on this whole stair. Blame the omens. Blame the bakers. Blame me, I'll take it."
- <b>caldris.omen\_q</b> \| trigger: player.asks\_omen \| "I read them, I say them, and then I forget them. That is the trick. Don't ask me what the trick is."

### Ysolt the Veiled

- <b>ysolt\_veiled.idle\_1</b> \| trigger: idle \| "I hear the water under your feet. It is quieter when you lie."
- <b>ysolt\_veiled.idle\_2</b> \| trigger: idle \| "The veil is not for shame. It is for the pool. The pool does not like to be stared at."
- <b>ysolt\_veiled.still</b> \| trigger: flow.still \| "Still. The hand feels nothing. The hand is pleased."
- <b>ysolt\_veiled.swift</b> \| trigger: flow.swift \| "Quick under the fingers. Something has been moved that should have stayed put."
- <b>ysolt\_veiled.torrent</b> \| trigger: flow.torrent \| "The stone under me hums. Go up and tell them I felt it first."
- <b>ysolt\_veiled.bread</b> \| trigger: shortage.bread \| "A hungry town hears worse things than the river. Feed them before you feed me."
- <b>ysolt\_veiled.omen\_q</b> \| trigger: player.asks\_omen \| "I will not tell you the omen. I will tell you it is kind to people who keep their hands warm."
- <b>ysolt\_veiled.farewell</b> \| trigger: player.leaves \| "Go well. Come back before the water tells me you were here."

### Nerienne Frostmere

- <b>nerienne\_frostmere.idle\_1</b> \| trigger: idle \| "The Queen reads the court and I read the Queen. Nobody reads me. That suits me."
- <b>nerienne\_frostmere.idle\_2</b> \| trigger: idle \| "Frost is only still water that has learned patience."
- <b>nerienne\_frostmere.still</b> \| trigger: flow.still \| "Still. The court will be bored, and the court will be grateful for it."
- <b>nerienne\_frostmere.swift</b> \| trigger: flow.swift \| "The Queen has sent for me twice today. She is fond of two things, the river and herself."
- <b>nerienne\_frostmere.torrent</b> \| trigger: flow.torrent \| "Let it roar. I have seen the Queen smile at a Torrent, which is a rare kind of storm."
- <b>nerienne\_frostmere.wardens</b> \| trigger: town.wardens\_ask\_oil \| "The Wardens want more lamp oil. Let them ask. The court pays for what it can see."
- <b>nerienne\_frostmere.hungry</b> \| trigger: town.hungry \| "Court bread is served cold. That is a message. I am not sure from whom."
- <b>nerienne\_frostmere.farewell</b> \| trigger: player.leaves \| "You may go. The Queen will remember you. That is neither a compliment nor a threat. It is a fact."

### Ilun Tarrow

- <b>ilun\_tarrow.idle\_1</b> \| trigger: idle \| "I wrote the flow down three times. Each time it was different. I think I am doing it wrong."
- <b>ilun\_tarrow.idle\_2</b> \| trigger: idle \| "Aurelith says the water is never wrong. Caldris says it is always wrong. I am the one who is confused."
- <b>ilun\_tarrow.still</b> \| trigger: flow.still \| "Still! I can finally practise without everybody watching my hands shake."
- <b>ilun\_tarrow.swift</b> \| trigger: flow.swift \| "Swift! Am I supposed to shout? I am going to shout."
- <b>ilun\_tarrow.torrent</b> \| trigger: flow.torrent \| "My first Torrent. I am going to be sick, and then I am going to be brave, in that order."
- <b>ilun\_tarrow.shortage</b> \| trigger: shortage.timber \| "We ran out of wicks and I cried. Then I found more wicks. Then I cried again, happily."
- <b>ilun\_tarrow.hungry</b> \| trigger: town.hungry \| "Do you have bread? I have a dry crust and a lot of hope."
- <b>ilun\_tarrow.omen\_q</b> \| trigger: player.asks\_omen \| "Don't ask me the omen. Ask me for the page. I will find it right now."

### Sefa Deepwell

- <b>sefa\_deepwell.idle\_1</b> \| trigger: idle \| "Four flows in the lower caves. Fishermen learned them before any seer wrote them down."
- <b>sefa\_deepwell.idle\_2</b> \| trigger: idle \| "The boat wants to go. Tie it or lose it. I lost one. I still think about the oar."
- <b>sefa\_deepwell.still</b> \| trigger: flow.still \| "Still water. Glass. You could read your debts in it."
- <b>sefa\_deepwell.swift</b> \| trigger: flow.swift \| "Silver fish up the channel. Hungry men go out, and hungry men come back. Mind them."
- <b>sefa\_deepwell.torrent</b> \| trigger: flow.torrent \| "Get off the rock and leave the boat. A boat is cheaper than a body."
- <b>sefa\_deepwell.quiet\_landing</b> \| trigger: town.quiet\_landing \| "Nobody sings at the landing, nobody curses. That is worse than a storm."
- <b>sefa\_deepwell.hungry</b> \| trigger: town.hungry \| "Fish is good. Fish is also wet. You can have the wet one."
- <b>sefa\_deepwell.farewell</b> \| trigger: player.leaves \| "Watch your feet on the lower steps. They are slick with the old river."

## Branching exchanges

Each exchange starts from its trigger. Player replies lead to the next node. Flags are set on the player save.

### Exchange 1: omen trust (Aurelith Voss)

Trigger: exchange.omen\_trust, after the first greeting.

- <b>aurelith.n1</b>: "You want me to tell you what the water means. Or do you want to know whether to trust me when I do?"
  - Reply A: "Tell me what it means." goes to <b>aurelith.n2a</b>. No flag.
  - Reply B: "Whether to trust you." goes to <b>aurelith.n2b</b>. Sets flag trust\_aurelith = 1.
  - Reply C: "Neither. I will read it myself." goes to <b>aurelith.n2c</b>. Sets flag self\_read = 1.
- <b>aurelith.n2a</b>: "The water means what it means. That is how it stays honest."
- <b>aurelith.n2b</b>: "Good. Trust is a slow flow. Watch what I do when the water surprises me."
- <b>aurelith.n2c</b>: "Then go. Read it with your own eyes, and come back when your eyes lie to you."

### Exchange 2: the bell (Caldris)

Trigger: exchange.torrent\_bell, player stands at the bell during a Torrent.

- <b>caldris.n1</b>: "Do you want the bell rung? Say yes and I will ring it. Say no and I will ring it anyway."
  - Reply A: "Ring it now." goes to <b>caldris.n2a</b>. Sets flag town\_alerted = 1.
  - Reply B: "Let me warn the town first." goes to <b>caldris.n2b</b>. Sets flag warned\_town = 1.
  - Reply C: "Ring it softly." goes to <b>caldris.n2c</b>. No flag.
- <b>caldris.n2a</b>: "Hah! Good. Hold your ears and hold your breath."
- <b>caldris.n2b</b>: "Clever. Run. Then come back and tell me how fast the bakers moved."
- <b>caldris.n2c</b>: "Softly is not a word this bell knows. I will try for you."

### Exchange 3: the veil (Ysolt the Veiled)

Trigger: exchange.veil, player asks to see her face.

- <b>ysolt.n1</b>: "You want to see what I hide. Everyone does. The pool does not."
  - Reply A: "I will wait until you show me." goes to <b>ysolt.n2a</b>. Sets flag patient\_with\_ysolt = 1.
  - Reply B: "Why do you hide it?" goes to <b>ysolt.n2b</b>. No flag.
  - Reply C: "Forget it." goes to <b>ysolt.n2c</b>. No flag.
- <b>ysolt.n2a</b>: "Patient. Then you will be the first to see it, when I am ready."
- <b>ysolt.n2b</b>: "Because the river looks back through the eyes it finds open."
- <b>ysolt.n2c</b>: "Then leave the question in my hands. They are warm."

### Exchange 4: the Queen's question (Nerienne Frostmere)

Trigger: exchange.court, after Queen Ysmeine has visited the shrine.

- <b>nerienne.n1</b>: "The Queen asks whether the Torrent will come. Do I tell her yes, or the truth?"
  - Reply A: "Tell her the truth." goes to <b>nerienne.n2a</b>. Sets flag honest\_with\_court = 1.
  - Reply B: "Tell her yes." goes to <b>nerienne.n2b</b>. Sets flag lied\_to\_court = 1.
  - Reply C: "Tell her to ask the water." goes to <b>nerienne.n2c</b>. No flag.
- <b>nerienne.n2a</b>: "Then the court will be angry, and the river will be happy. Good. Rare."
- <b>nerienne.n2b</b>: "A lie that comes true is still a lie. I shall remember that you offered it."
- <b>nerienne.n2c</b>: "She will laugh, and then she will go and ask. That is the Queen's great weakness and her great virtue."

## Reading rituals

Each flow step has one ritual, spoken by the seer on duty at the shrine. The omen is drawn at random from that step's four omens, never the same one twice in a row. Placeholders: \{omen\_title\}, \{omen\_verse\}, \{omen\_meaning\}. Town response lines are for the seer to speak after the reading, and are also the cues the game system uses to change the town.

### Still

Omen pool: omen.still.held\_breath (The Held Breath), omen.still.mirror\_pool (Mirror Pool), omen.still.sleeping\_bell (The Sleeping Bell), omen.still.cold\_stone (Cold Stone, Clear Water).

- [<b>ritual.still.read</b>](http://ritual.still.read)<b>\_water</b> \| step: 1 \| "Hands on the basin. Nothing moves. Good. Say nothing for three breaths."
- [<b>ritual.still.read</b>](http://ritual.still.read)<b>\_omen</b> \| step: 2 \| "The water chooses. \{omen\_title\}. \{omen\_verse\}. Here is what it means, plainly: \{omen\_meaning\}."
- [<b>ritual.still.town</b>](http://ritual.still.town) \| step: 3 \| "The Gauge Pillar stays silent. Builders finish the course they are on and stop. Scholars open the Archive. Stalls wait for the river to say more."

### Steady

Omen pool: omen.steady.even\_hand (The Even Hand), omen.steady.bread\_lamp (Bread and Lamp), omen.steady.patient\_wheel (The Patient Wheel), omen.steady.well\_laid (Well-Laid Course).

- [<b>ritual.steady.read</b>](http://ritual.steady.read)<b>\_water</b> \| step: 1 \| "Hands on the basin. The water moves under the palms, steady, and knows where it is going."
- [<b>ritual.steady.read</b>](http://ritual.steady.read)<b>\_omen</b> \| step: 2 \| "The water chooses. \{omen\_title\}. \{omen\_verse\}. Here is what it means, plainly: \{omen\_meaning\}."
- [<b>ritual.steady.town</b>](http://ritual.steady.town) \| step: 3 \| "The Gauge Pillar gives one toll. Builders work the full day. Porters keep their pace. Bakers bake to plan."

### Swift

Omen pool: omen.swift.turning\_current (The Turning Current), [omen.swift.open](http://omen.swift.open)\_gate (Open Gate), omen.swift.silver\_fish (Silver Fish Upstream), omen.swift.loosened\_rope (Loosened Rope).

- [<b>ritual.swift.read</b>](http://ritual.swift.read)<b>\_water</b> \| step: 1 \| "Hands on the basin. It is quick and looking for a door. Keep your wrists loose."
- [<b>ritual.swift.read</b>](http://ritual.swift.read)<b>\_omen</b> \| step: 2 \| "The water chooses. \{omen\_title\}. \{omen\_verse\}. Here is what it means, plainly: \{omen\_meaning\}."
- [<b>ritual.swift.town</b>](http://ritual.swift.town) \| step: 3 \| "The Gauge Pillar gives two tolls. Wardens check the ropes at the gorge rail. Builders check the scaffolds twice. Boats stay tied."

### Torrent

Omen pool: omen.torrent.roar\_below (The Roar Below), [omen.torrent.crown](http://omen.torrent.crown)\_foam (Crown of Foam), omen.torrent.breaking\_banks (Breaking Banks), omen.torrent.last\_bell (The Last Bell).

- [<b>ritual.torrent.read</b>](http://ritual.torrent.read)<b>\_water</b> \| step: 1 \| "Hands out of the basin. It roars below. Step back from the pool."
- [<b>ritual.torrent.read</b>](http://ritual.torrent.read)<b>\_omen</b> \| step: 2 \| "The water chooses. \{omen\_title\}. \{omen\_verse\}. Here is what it means, plainly: \{omen\_meaning\}."
- [<b>ritual.torrent.town</b>](http://ritual.torrent.town) \| step: 3 \| "The Gauge Pillar rings a rolling peal. Everyone to the tower or the high paths. Wardens close the cave mouth. Builders leave the walls to the river. The Queen's court is summoned."

## Barks

- <b>bark.shrine.approach</b> \| trigger: player.near\_shrine \| "Watch the basin, friend. It is cold, and it is listening."
- <b>bark.flow.torrent</b> \| trigger: flow.torrent \| "Torrent! The bell says it. The walls agree."
- [<b>bark.omen.read</b>](http://bark.omen.read) \| trigger: omen.shown \| "Well. That is the river's opinion. It did not ask ours."
- <b>bark.cave.idle</b> \| trigger: idle.cave \| "Something under the floor just said my name. Probably a draught."
- [<b>bark.build</b>](http://bark.build)<b>.complete</b> \| trigger: building.complete \| "Another house on the cliff. The river will have something to say about it soon."
- <b>bark.hungry</b> \| trigger: town.hungry \| "The seers eat last. Please don't tell anyone I said that."

## Change log

- 26 Nov 2026: v1.0 drafted from the Game Bible and Content Bible v1.0. Seers Ilun Tarrow and Sefa Deepwell are new and need adding to Content Bible section 3.
