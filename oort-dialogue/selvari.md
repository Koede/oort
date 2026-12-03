> Draft v1.0, 26 Nov 2026. Selvari Nightbloom, Lanternborn guide and companion. Ready for a developer to wire in. Voice and lore follow the <mention url="https://app.notion.com/p/424cdca3772a8108b17afc66b0f8e9a0">Content Bible</mention>.

## How to read this page

- <b>id</b> is a unique key for the line. Use it as the string key in code.
- <b>trigger</b> says when the line fires. Triggers are plain English here; a developer maps each to a game event.
- <b>line</b> is the spoken text. Player reply options are marked with trigger "Player reply" and are shown as choices, not spoken by Selvari.
- Lines with the same stop number belong together. Speeches are long on purpose; a developer may split them into sentences for subtitles.
- Location names follow the game: Cliff Gate, Plaza and Gauge Pillar, Mason's Yard, The Sawpit, Windmill and Bakery, Market Steps, Cave Mouth, Great Diviner Tower, the hill path, the fields, the player's house, the divining pool.

<b>Design note:</b> The opening (section 1) walks the player from the Cliff Gate to the Plaza. When it plays, skip TOUR-S1 and start the tour at Stop 2.

## 1. Staged opening

### S1: Hamlet green arrival

Staging: The player arrives on the hamlet green (Greenledge, full seasons). Spring light on the green, moss on the stairs, lanterns sway. Selvari stands with her back to the player, at the edge of the green where the stairs begin.

| id | trigger | line |
| --- | --- | --- |
| OPEN-S1-01 | Scene start | You found the green. Most people take the stairs and complain about them. |
| OPEN-S1-02 | Player reaches the edge of the green | Turn around slowly. The drop is polite, but it does not forgive. |

### S2: First sight of the city and the river

Staging: The gate opens. Pale stone terraces stack down the cliff, joined by bridges and stairs. Far below, a dark river is heard before it is seen. Camera pulls wide.

| id | trigger | line |
| --- | --- | --- |
| OPEN-S2-01 | Player passes under the gate arch | Oort. Terraces cut into the cliff, one on top of another. Every stair is a small argument with gravity. |
| OPEN-S2-02 | Player stops at the railing | Listen. That low sound is the river. Some days it hums. Some days it shouts. Today it is only thinking. |
| OPEN-S2-03 | 3 seconds after OPEN-S2-02 | Bread, rope and water. The city asks for those first. Everything else we build for fun. |
| OPEN-S2-04 | Player comes within earshot of the bakery stall | \[Baker, calling up the stairs\] Morning, Selvari! Tell the river to stay put, the loaves are rising! |
| OPEN-S2-05 | 2 seconds after OPEN-S2-04 | It never listens. Neither does the bread. |

### S3: Selvari introduces herself and the river

Staging: Selvari steps into frame at the railing. Lantern light on her face. The pale river glints far below. A tower silhouette stands on the far peak.

| id | trigger | line |
| --- | --- | --- |
| OPEN-S3-01 | Player is within 5 meters of Selvari | Welcome to Oort. I am Selvari. I will show you the city, and the water that gave it a reason to exist. Mind your step. Everything here is built on something steeper. |
| OPEN-S3-02 | 1 second after OPEN-S3-01 | The river has no fixed mood. Some hours it whispers. Some hours it threatens. We learned to read it, and we build with what it tells us. |
| OPEN-S3-03 | After OPEN-S3-02 | Those towers on the far peak belong to Queen Ysmeine of the Pale Court. She watches the water from up there. She does not enjoy being waved at. |
| OPEN-S3-04 | After OPEN-S3-03 | I learned to read the water before I learned my letters. My hands are steady. My heart is not, when the river turns Torrent. I still love it. |
| OPEN-S3-05 | After OPEN-S3-04 | So. Would you rather learn how the river is read, or hear what it has cost us? |
| OPEN-S3-R1 | Player reply after OPEN-S3-05 | Tell me how the river is read. |
| OPEN-S3-R2 | Player reply after OPEN-S3-05 | Tell me what the river has cost you. |

### S4: Selvari offers to guide and falls in beside the player

Staging: Selvari steps off the gate ledge with her lantern. She falls into step beside the player. The camera follows over the player's shoulder down the first stair.

| id | trigger | line |
| --- | --- | --- |
| OPEN-S4-01 | After OPEN-S3-R1 | Then walk with me. The river is easiest to understand from the stairs, and hardest to understand from a bed. |
| OPEN-S4-02 | After OPEN-S3-R2 | Then walk with me. I will tell you the price one stair at a time. It is easier to carry on the way down. |
| OPEN-S4-03 | Player walks 3 steps beside Selvari | Keep to my left. The rail on the right is newer. It is the only one I trust. |
| OPEN-S4-04 | Player reaches the first landing | I could guide you, if you want me to. No pay. There is bread, if you are hungry. |
| OPEN-S4-05 | Player nears the Plaza | Good. Let us keep you dry. The square is just past the arch, and the Gauge Pillar is the first thing you will want to hear. |

### S5: Handoff at the Plaza

Staging: The Plaza opens. The Gauge Pillar stands in the middle, the crowd turns to look at it, and the river sounds louder through the iron grate. A lantern marker floats over the bakery stall.

| id | trigger | line |
| --- | --- | --- |
| OPEN-S5-01 | Player arrives at the Plaza | Here is the plaza. A pillar that listens, a crowd that pretends not to, and a bakery that never stops talking. |
| OPEN-S5-02 | Player faces the baker | \[Baker\] Selvari! The river came up in the night and soaked the flour again. Bring me a sack, and I will tell you why. |
| OPEN-S5-03 | Player speaks to the baker, or after 5 seconds | The tour starts here. Ask me anything you like. I will keep walking, and you will keep up. |

## 2. Tour script (8 stops and closing)

### Stop 1: Cliff Gate

Plays only when the opening is skipped. When the opening plays, this stop is replaced by S1 to S4.

| id | trigger | line |
| --- | --- | --- |
| TOUR-S1-SPEECH | Enter Stop 1 (Cliff Gate) | This is where everyone arrives. The gate is older than the road, and the road is older than most of the opinions about it. Carts come through here loaded with salt, cloth, and people who think they know the way. Look up at the cliff. Every window up there has a diviner behind it, listening. Follow me, and mind the third step, it is always wet. |
| TOUR-S1-R1 | Player reply | "Who built the gate?" <i>Asks a question.</i> |
| TOUR-S1-R2 | Player reply | "Older than the road? Then the road has been very patient." <i>Teases her.</i> |
| TOUR-S1-F1 | After TOUR-S1-R1 | Nobody agrees. The first masons carved their names into the keystone, and a later mason sanded them off to make room for a lamp hook. So the gate has no names now, only a lamp hook, and it is very useful. |
| TOUR-S1-F2 | After TOUR-S1-R2 | Patience is a fine trait in a road. It is less fine in a cart driver, and you will meet several of those before lunch. |
| TOUR-S1-SILENT | Player silent after TOUR-S1-SPEECH | Quiet travelers see the gate best. Come along, the square is just past the arch. |

### Stop 2: Plaza and Gauge Pillar

| id | trigger | line |
| --- | --- | --- |
| TOUR-S2-SPEECH | Enter Stop 2 (Plaza and Gauge Pillar) | This pillar listens to the river far below and tells the whole town what it said. Its brass throat runs down the cliff face to the water, and each channel has its own voice. One toll for Steady, two for Swift, a rolling peal for Torrent. Silence is Still, and Still does not wish to be disturbed. Everyone in the plaza stops talking when the pillar speaks, even the merchants. I find silence the loudest. |
| TOUR-S2-R1 | Player reply | "What happens when the river changes its mind?" <i>Asks a question.</i> |
| TOUR-S2-R2 | Player reply | "Do you always know what the river is saying, or just what it wants you to hear?" <i>Teases her.</i> |
| TOUR-S2-F1 | After TOUR-S2-R1 | Then the pillar rings a new tone, and the whole town goes to the shutters to look. Some people call that a warning. I call it the river making conversation. |
| TOUR-S2-F2 | After TOUR-S2-R2 | Only what it wants me to hear, and I have never once been wrong about which is which. Mostly. |
| TOUR-S2-SILENT | Player silent after TOUR-S2-SPEECH | Stand still for a moment and listen. You will know Still when you hear it. It sounds like nothing at all. |

### Stop 3: Mason's Yard

| id | trigger | line |
| --- | --- | --- |
| TOUR-S3-SPEECH | Enter Stop 3 (Mason's Yard) | Stone comes up from the quarry and leaves here as walls. Every brick you see was cut by hand and carried by someone with strong opinions. The yard is loud from first light, with chisels on stone and carters swearing at their mules. Watch the builders, because they lay bricks one by one, climbing ladders in the heat. A wall here takes days, and every course is checked by someone who did not lay it. |
| TOUR-S3-R1 | Player reply | "How long does one wall take?" <i>Asks a question.</i> |
| TOUR-S3-R2 | Player reply | "You seem to have strong opinions about bricks yourself." <i>Teases her.</i> |
| TOUR-S3-F1 | After TOUR-S3-R1 | Days, if the mortar behaves. Weeks, if the mortar has opinions too. The builders keep a tally on the post by the ladder, and it is the only honest record in town. |
| TOUR-S3-F2 | After TOUR-S3-R2 | Only about bricks. I have never met a brick that argued back, which is more than I can say for carters. |
| TOUR-S3-SILENT | Player silent after TOUR-S3-SPEECH | Watch the climbers. Look up, the nearest ladder is always the busiest. |

### Stop 4: The Sawpit

| id | trigger | line |
| --- | --- | --- |
| TOUR-S4-SPEECH | Enter Stop 4 (The Sawpit) | Cypress. It smells of rain and rope. The sawyers work in pairs, one up, one down, and the one below gets the sawdust. Every plank in a roof here came through this pit first. Listen for the saw. It keeps a rhythm the two of them only agree on when they are not speaking. Do not ask which is the better position. |
| TOUR-S4-R1 | Player reply | "Why cypress and not oak?" <i>Asks a question.</i> |
| TOUR-S4-R2 | Player reply | "You did just tell me not to ask which is better." <i>Teases her.</i> |
| TOUR-S4-F1 | After TOUR-S4-R1 | Oak splits when it is unhappy. Cypress bends and keeps its shape, and a roof needs a shape more than it needs a fight. Also it smells better. |
| TOUR-S4-F2 | After TOUR-S4-R2 | Quite right. I said it, and I meant it, and you are welcome to test me on it anyway. |
| TOUR-S4-SILENT | Player silent after TOUR-S4-SPEECH | Do not worry, the sawyers will not mind you watching. They barely mind each other. |

### Stop 5: Windmill and Bakery

| id | trigger | line |
| --- | --- | --- |
| TOUR-S5-SPEECH | Enter Stop 5 (Windmill and Bakery) | Wheat comes down from the upper fields in carts. Marta Millwheel grinds it between stones that have turned for forty years. Dunstan Flour takes that flour and shapes the loaves before the sun is up. Every morning the ovens light, and every morning the whole town counts on them. Wheat, flour, bread. If the windmill stops, the bakery stops, and then the whole town stops. That is how cities end, not with fire but with a missing loaf. |
| TOUR-S5-R1 | Player reply | "Who keeps the windmill turning?" <i>Opens Marta's story and a short detour to the mill.</i> |
| TOUR-S5-R2 | Player reply | "Then I will guard the bakery with my life." <i>Playful. Earns a wry tease.</i> |
| TOUR-S5-F1 | After TOUR-S5-R1 | Marta has worked that mill since before the cliff had its second stair. She will tell you the wind is her fault. It is not. The wind belongs to nobody, which is why she likes it so little. |
| TOUR-S5-F2 | After TOUR-S5-R2 | Guard it, then. Dunstan will want that in writing, and he will charge you for the ink. |
| TOUR-S5-SILENT | Player silent after TOUR-S5-SPEECH | The flour is still falling, if you are listening. Come along when you are ready. |

### Stop 6: Market Steps

| id | trigger | line |
| --- | --- | --- |
| TOUR-S6-SPEECH | Enter Stop 6 (Market Steps) | Merchants climb these steps before dawn, and the dyers stand below them where the water runs cold. Glassblowers work in the heat at the top, close to the stair where the air is warmest. Every price in Oort is chalked on a slate, and every slate is wiped clean by evening. The prices rise and fall with the water, and everyone swears they do not. Sabela Quickthread once sold a single red thread for three days' wages, and she still says it was a fair price. |
| TOUR-S6-R1 | Player reply | "Why do the prices follow the water?" <i>She explains the trade through the dye-roots and the ledges, without touching the magic.</i> |
| TOUR-S6-R2 | Player reply | "Who on these steps cheats the most?" <i>Playful gossip.</i> |
| TOUR-S6-F1 | After TOUR-S6-R1 | The dye-roots grow on the wet ledges, and the wet ledges depend on the river. A high river drowns them and a low one starves them. So we pay the water's price, and the water never sends a bill. |
| TOUR-S6-F2 | After TOUR-S6-R2 | Everyone cheats a little, dear. Glassblowers cheat with their shaping, dyers with their squinting, and I cheat with my smile. Ask Garrow Cobbler. He knows every trick on these steps. |
| TOUR-S6-SILENT | Player silent after TOUR-S6-SPEECH | The stalls are loud enough without me. Take your time. The glass is still cooling. |

### Stop 7: Cave Mouth

| id | trigger | line |
| --- | --- | --- |
| TOUR-S7-SPEECH | Enter Stop 7 (Cave Mouth) | This is the cold breath of the city, and it always smells of stone and wet iron. Past the grate the rock goes down farther than any rope we own. The diviners go down with a lamp, a cord, and a bell, and they come back quiet. Below here, the rivers run inside the rock. Still, Steady, Swift, Torrent. Four moods and a lifetime of arguing about them. I have never been down myself, and I have never stopped wanting to. |
| TOUR-S7-R1 | Player reply | "Have you ever heard the rivers?" <i>A quiet moment. She describes a sound and does not explain how it is read.</i> |
| TOUR-S7-R2 | Player reply | "Which river would you choose?" <i>She names one and hints at her sadness about the river.</i> |
| TOUR-S7-F1 | After TOUR-S7-R1 | A sound like a far door closing, then nothing for a long while. Some nights I think I hear it through the stone. Most nights I hear my own breathing and call it a river. |
| TOUR-S7-F2 | After TOUR-S7-R2 | Swift, I think, or Torrent on the bad days. Swift is honest about where it is going. Still is the one I trust least, because it always looks as if it is waiting for something. |
| TOUR-S7-SILENT | Player silent after TOUR-S7-SPEECH | The grate hums a little when the cold air moves. It is a good sound to wait beside. |

### Stop 8: Great Diviner Tower

| id | trigger | line |
| --- | --- | --- |
| TOUR-S8-SPEECH | Enter Stop 8 (Great Diviner Tower) | The tower was built stone by stone, and every stone was carried up the cliff by someone who complained the whole way. From the crown you can see the whole city laid out on the rock, every stair and roof of it. The tallest thing we have ever made, and still smaller than the cliff. Queen Ysmeine rules from up here, and she likes the view more than she admits. The guards on the stair are Captain Rhosyn Ironstep's, and they count every visitor twice. She would like you to think she is not watching. She is. |
| TOUR-S8-R1 | Player reply | "Does the Queen really watch from up there?" <i>A careful joke. Selvari deflects with a smile and a glance at the guards.</i> |
| TOUR-S8-R2 | Player reply | "Can I climb to the crown?" <i>She says the stair is steep and offers to walk you partway.</i> |
| TOUR-S8-F1 | After TOUR-S8-R1 | Ask her that in a whisper, and mind the guards. I have seen a messenger sent down before the question was finished. She is not cruel. She is only always listening for the one thing she needs. |
| TOUR-S8-F2 | After TOUR-S8-R2 | You may, if your legs hold and your temper does. The stair is long, and nobody has ever sat on the cushion at the top. Come, I will walk you as far as the bell. |
| TOUR-S8-SILENT | Player silent after TOUR-S8-SPEECH | The wind up here is loud and says nothing useful. I will wait for you at the door. |

### Closing

| id | trigger | line |
| --- | --- | --- |
| TOUR-CLOSE-SPEECH | Tour end | That is Oort. Every street here was laid by someone who meant to stay. The windmill turns, the stalls open, and the diviners go down and come up again. Nobody here finishes building Oort, and nobody wants to. It grows every day, wherever you happen to walk. Go home, read the pool, and tell me what it says. |
| TOUR-CLOSE-R1 | Player reply | "What do you do when the city is quiet?" <i>A small private habit that rounds out her character.</i> |
| TOUR-CLOSE-R2 | Player reply | "I will come back and read the pool with you." <i>Warm acceptance. She sends the player off.</i> |
| TOUR-CLOSE-F1 | After TOUR-CLOSE-R1 | Quiet is when I walk the stairs and count the lamps. Thirty-one on the Third Stair, and Orwen will tell you it is thirty-two. |
| TOUR-CLOSE-F2 | After TOUR-CLOSE-R2 | Then come back soon. The rivers will still be arguing, and I would rather hear you argue with them. |

### Reactive tour lines

| id | trigger | line |
| --- | --- | --- |
| TOUR-REACT-01 | Player falls behind | This way, traveller. The city will wait, but the cliff will not. |
| TOUR-REACT-02 | Player wanders off the route | A shortcut? The city makes those, you know. Just by being used. |
| TOUR-REACT-03 | Torrent starts mid-tour | Torrent! Come, quickly, this is the loudest day of the year. |

## 3. Companion lines (20)

These play after the tour, when Selvari follows the player.

| id | trigger | line |
| --- | --- | --- |
| COMP-01 | Plaza and Gauge Pillar | The gauge is climbing, and everyone here squints at it like bread in an oven. I would rather watch you watch it. |
| COMP-02 | The hill path | These terraces go on forever, and my calves have opinions about every one. Walk slowly, the stone steps are older than both of us. |
| COMP-03 | Mason's Yard | Listen to that chisel ring. Every brick here has a day of work in it, and I always wonder which stone will hold a future wall. |
| COMP-04 | The fields | The wheat leans toward the windmill as if it is waiting for bread. Do you smell that, or am I the only one hungry? |
| COMP-05 | The player's house | Your house is smaller than I pictured, and warmer than I expected. Stand in the doorway a moment, the rope smells of rain and it is lovely. |
| COMP-06 | The divining pool | The water is so still it shows me my own worried face, and it shows you a tired one. Sit a while, the pool will not rush you. |
| COMP-07 | Morning | The sky is pale as new bread and the river is quiet for once. Walk with me before the builders wake and start hammering. |
| COMP-08 | Dusk | The lamps come on one by one along the cliff, like someone counting stones. The river sounds lower at this hour, and I like it better for that. |
| COMP-09 | Player in a cave, river at Still | The water lies flat as slate. I can count every pebble on the bottom. |
| COMP-10 | Player in a cave, river at Steady | Listen to that even churn. The river is working now, and so are we. |
| COMP-11 | Player in a cave, river at Swift | Hear the hurry in the water? Something is coming. Keep your lantern close. |
| COMP-12 | Player in a cave, river at Torrent | The whole gorge is roaring! Hold the rail, friend, and don't look down. |
| COMP-13 | Weather: rain on the stone | Rain on the stone again. The river will be fat with it by morning. |
| COMP-14 | Weather: thick fog off the gorge | Fog is rolling off the gorge. I can't see my own hand, so hold my sleeve. |
| COMP-15 | Builders have just finished a house and the scaffold is coming down | Scaffold's down at last. Keep off the new wall for now, it is still learning to stand. |
| COMP-16 | Builders at work on a house, with ladders and bricks in use | That hod looks heavier than it is. Hand me a brick and I will count the courses for you. |
| COMP-17 | Player passes the Great Diviner Tower or walks near the Queen's court | The tower always seems to be listening. Let's keep our voices low past here. |
| COMP-18 | Selvari speaks about Queen Ysmeine (fond but guarded) | The Queen has been gracious to me. Her eyes are everywhere, so I choose my words with care. |
| COMP-19 | Night, clear sky, stars over the gorge | The stars are out over the gorge tonight. Count them with me, though I always lose my place. |
| COMP-20 | Player stops to rest or sits down | Rest your feet a moment. The river sounds gentler from here, and it will keep until morning. |

## 4. Banter (6 exchanges)

Each exchange deepens Selvari's backstory. Lines fire once per exchange, in order. The player reply is shown as a choice. Triggers use game locations and only fire when Selvari is in the party.

### Banter 1: her first winter in Oort

| id | trigger | line |
| --- | --- | --- |
| BANTER-01-A | Player at Cliff Gate, idle 20 seconds, first visit | The river brought me here. The edges were frozen that first winter. I thought the city would be kinder than the water. |
| BANTER-01-P | Player reply | "How did you get here?" |
| BANTER-01-B | Selvari answers BANTER-01-P | Mostly by holding my breath and trusting a boatman who sang badly. He never asked my name. I liked him for that. |
| BANTER-01-C | Selvari, 4 seconds after BANTER-01-B | The snow sat on the bow as if it had been waiting for me. I did not wave it off. |

### Banter 2: why she stopped reading the river for a while

| id | trigger | line |
| --- | --- | --- |
| BANTER-02-A | Player on the hill path at night, idle 20 seconds, river at Steady | Listen. The Steady is humming low tonight. I used to listen to it the way other people read letters. |
| BANTER-02-P | Player reply | "Why did you stop?" |
| BANTER-02-B | Selvari answers BANTER-02-P | Some things said to me were too loud to hold. So I stopped leaning in, for a season. The river did not hold it against me. |
| BANTER-02-C | Selvari, 4 seconds after BANTER-02-B | It has been patient with me. I am learning to be patient back. |

### Banter 3: a keepsake she carries

| id | trigger | line |
| --- | --- | --- |
| BANTER-03-A | Player at the Plaza, idle 20 seconds, river at Still, player has just picked up the stone | Turn it over slowly. The river wore that stone smooth long before I found it. I keep it close, the way you keep a promise. |
| BANTER-03-P | Player reply | "Where did it come from?" |
| BANTER-03-B | Selvari answers BANTER-03-P | From the bank below the first house I lived in, on the Swift. I try not to picture that bank now. |
| BANTER-03-C | Selvari, 4 seconds after BANTER-03-B | Give it a turn between your fingers. It helped me on the worst nights, and it may help you on a quiet one. |

### Banter 4: her teacher

| id | trigger | line |
| --- | --- | --- |
| BANTER-04-A | Player stands beside Selvari at the hill overlook for a few seconds | My teacher used to stand exactly where you're standing. She said the river speaks loudest to people who keep quiet. |
| BANTER-04-P | Player reply | "Did she teach you to read it?" |
| BANTER-04-B | Selvari answers BANTER-04-P | She tried. The river and I never quite agreed on the lessons. She said it told her things it would never tell me. |
| BANTER-04-F | Final line, if the player stays put | She told me the river had chosen me. I was twelve, and I thought that sounded like a gift. |

### Banter 5: the Brass Fish tavern

| id | trigger | line |
| --- | --- | --- |
| BANTER-05-A | Player walks past or enters the Brass Fish tavern with Selvari in the party | You're going to make me say it, aren't you? The Brass Fish is the only room in this city that doesn't ask what the river said today. |
| BANTER-05-P | Player reply | "What's the silver fish story?" |
| BANTER-05-B | Selvari answers BANTER-05-P | There's a fish painted on the sign, scales of beaten silver, swimming upstream. The old keeper says it was the last fish to leave the Swift before it went quiet. Nobody believes him, which is why I keep coming back. |
| BANTER-05-F | Final line | Whenever I sit under that sign, I like to think the fish is still swimming somewhere. Don't tell me otherwise. |

### Banter 6: the divining pool

| id | trigger | line |
| --- | --- | --- |
| BANTER-06-A | Player and Selvari reach the divining pool | This is the pool. Still water, and it shows you what you're afraid to ask. Would you look into it for me, if you can stand the reflection? |
| BANTER-06-P | Player reply | "What am I looking for?" |
| BANTER-06-B | Selvari answers BANTER-06-P | Something of my teacher's. A ring, a scrap of cloth, a shape that doesn't belong to the water. Anything she might have left behind. |
| BANTER-06-F | Final line, if the player reports back | Or nothing at all. Even the pool is allowed to keep its secrets. Thank you for looking anyway. |

## Change log

- 26 Nov 2026: v1.0 drafted. Opening reworked to end at the Plaza so it does not clash with Stop 1 (Cliff Gate). Banter locations changed to game locations.
