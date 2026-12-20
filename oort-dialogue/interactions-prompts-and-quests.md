> Developer reference. Version 1.0, 26 Nov 2026. Draft copy, written to match the Content Bible voice. Keys are stable IDs for code. Change the text here, keep the IDs.

## 1. Interaction prompts

Each row is one thing the player can do or see. <b>HUD</b> is the short on-screen label. <b>Hint</b> is the one-line tip shown under it. Use <code>{key}</code> for the bound key or button.

| ID | Trigger | HUD text | Hint text |
| --- | --- | --- | --- |
| talk.npc | Within 2.5 m of a townsfolk, facing them | Speak | \{key\} to talk |
| talk.seer | Within 2.5 m of a seer | Ask for a reading | \{key\} to hear the river |
| read.flow | At the Gauge Pillar | Read the flow | \{key\} to hear what the water says |
| read.pool | At the Still Pool basin | Read the water | \{key\} to see the current omen |
| cave.enter | At a cave mouth, warden not blocking | Enter the cave | \{key\} to go down. Mind the wet steps |
| cave.blocked | At a cave mouth, warden blocking | Closed | A warden stands here. Come back in a calmer hour |
| ladder.climb | At the foot of a ladder | Climb | Hold \{key\}. Keep three points of contact |
| ladder.descend | At the top of a ladder | Descend | Hold \{key\}. Face the wall as you go down |
| [builder.watch](http://builder.watch) | Within 4 m of a builder on a site | Watch the course | \{key\} to watch. Watching lets you learn the trade |
| [builder.help](http://builder.help) | Within 2 m of a site with a short hod | Carry a hod | \{key\} to carry. Brick is heavy. Bring a friend |
| site.inspect | At a building under construction | Inspect the site | \{key\} to see what is missing |
| house.enter | At the player's front door | Go in | \{key\} to enter |
| house.exit | At the inside of the front door | Go out | \{key\} to step into the street |
| house.item | At one of the 13 house items | See below | Item text from the Content Bible, section 7 |
| pool.bath | At the divining pool (bathroom) | Read yourself | \{key\} to bathe and read the water |
| stair.up | At a stair or stone step | Climb the stair | \{key\} to go up. The steps are older than the street |
| stair.down | At a stair or stone step | Go down | \{key\} to go down |
| path.follow | On a worn footpath | Follow the path | Walking the same way often makes it easier |
| item.pickup | Within 1.5 m of a loose item | Take | \{key\} to take. Carry only what you can hold |
| item.drop | While holding an item | Put down | \{key\} to set it down |
| cart.load | At a cart with an empty bed | Load the cart | \{key\} to load. Porters need full carts |
| shop.bargain | At a merchant's stall | Haggle | \{key\} to bargain. Prices move with the water |
| bell.ring | At the Gauge Pillar bell, when unlocked | Ring the bell | \{key\} to ring. The whole town will hear it |

### 1.1 Status and HUD strings

| ID | Text |
| --- | --- |
| hud.hunger | The city is hungry. Bread is short. |
| hud.stone\_short | No stone. The walls wait. |
| hud.timber\_short | No planks. The scaffold waits. |
| hud.built | The scaffold comes down. A house stands. |
| hud.path\_new | A footpath is born where many have walked. |
| hud.reading\_daily | The river speaks. Will you listen? |
| hud.flow\_still | Still |
| hud.flow\_steady | Steady |
| hud.flow\_swift | Swift |
| hud.flow\_torrent | Torrent |

## 2. Small quest hooks

Each quest has a <b>giver</b>, a <b>pitch</b> (what they say on first talk), <b>steps</b>, a <b>reward</b> and a <b>completion line</b>. Quest IDs are <code>q01</code> to <code>q12</code>. Hod size: a hod is 12 bricks everywhere (q05).

### q01. The Stair That Shifted

- <b>Giver:</b> Tilda Sawpit (Sawyer)
- <b>Pitch:</b> "The third stair moved again. Nobody's touched it. Go and look, and don't step on it till you have."
- <b>Steps:</b> (1) Talk to Tilda. (2) Inspect the third stair. (3) Bring a cypress plank from the Sawpit to the stair.
- <b>Reward:</b> 10 drips, +1 favour with the Sawyers' and Millers' Fellowship.
- <b>Completion:</b> "Plank's in. It holds. Don't ask me why the river had an opinion about it."

### q02. Bread for the Fourth Ledge

- <b>Giver:</b> Dunstan Flour (Miller). Note: the player talks to Dunstan to start; Marta Millwheel runs the Daily Loaf.
- <b>Pitch:</b> "The windmill's grinding, but the bakery's out of sacks. Take a sack from the mill to the Daily Loaf and tell them I sent you."
- <b>Steps:</b> (1) Talk to Dunstan. (2) Pick up a flour sack. (3) Deliver to Marta at the Daily Loaf.
- <b>Reward:</b> 2 loaves, 10 drips.
- <b>Completion:</b> "Loaves are going out. Hungry folk are a poor audience for omens."

### q03. The Scholar's Missing Reading

- <b>Giver:</b> Ilvene Marrowmere (Scholar)
- <b>Pitch:</b> "I wrote down the river as Swift at dawn. Now it says Still. I need both readings checked against the gauge."
- <b>Steps:</b> (1) Talk to Ilvene. (2) Read the flow at the Gauge Pillar. (3) Return to Ilvene with the reading.
- <b>Reward:</b> One copy of an Archive page, unlocks Ilvene's shop.
- <b>Completion:</b> "Still, then. I was almost right. Almost is the scholar's favourite word."

### q04. Warden's Lantern

- <b>Giver:</b> Warden Taver Coldwater
- <b>Pitch:</b> "The third lantern on the cave path went out. Light it again before someone walks off the ledge in the dark."
- <b>Steps:</b> (1) Talk to Taver. (2) Take a tallow candle from the Chandler. (3) Light the third lantern on the cave path.
- <b>Reward:</b> Warden's pass for the lower path, 15 drips.
- <b>Completion:</b> "There. Now the careless can see where they are going wrong."

### q05. Two Ladders, One Wall

- <b>Giver:</b> Brannoc Stonehand (Mason)
- <b>Pitch:</b> "Two of my lads are on the same wall from opposite ends. Carry a hod from the yard to the east ladder and see that they both get their courses done."
- <b>Steps:</b> (1) Talk to Brannoc. (2) Take a hod from the yard. (3) Use <code>builder.help</code> at the east site. (4) Report to Brannoc.
- <b>Reward:</b> A trowel of good iron, 15 drips.
- <b>Completion:</b> "Two lads, one wall, nobody fell off. That's a good day in masonry."

### q06. The Pale Court's Gift

- <b>Giver:</b> Lady Nerienne Frostmere
- <b>Pitch:</b> "The Queen wants a silver thread for her hall. Bring one from the glassblower. Do not tell her it was me who asked."
- <b>Steps:</b> (1) Talk to Nerienne. (2) Buy silver thread from Nym Glassblower. (3) Deliver to the Great Diviner Tower.
- <b>Reward:</b> +1 favour with the Pale Court, one pale-blue garb piece.
- <b>Completion:</b> "The thread is accepted. The Queen says it is adequate. From her, that is a feast."

### q07. Cold Water, Hot Words

- <b>Giver:</b> Seer Caldris
- <b>Pitch:</b> "The Still Pool has gone warm. I will not have that. Read the basin and tell me what it is trying to say."
- <b>Steps:</b> (1) Talk to Caldris. (2) Read the water at the Still Pool. (3) Use <code>pool.bath</code> at home. (4) Return to Caldris.
- <b>Reward:</b> A reading scroll, 10 drips.
- <b>Completion:</b> "Warm because someone is too close to it. Good. Now the water can rest."

### q08. The Sleeping Bell

- <b>Giver:</b> Gauge Keeper Tamsin Reel
- <b>Pitch:</b> "The cord on the pillar bell has frayed and nobody dares touch it. Get new rope from Wenna and ring it once, gently. The seers have given leave."
- <b>Steps:</b> (1) Talk to Tamsin. (2) Take rope from Wenna Stairfoot. (3) Use <code>bell.ring</code>.
- <b>Reward:</b> Bell-ringer's cord, unlocks <code>bell.ring</code> for later quests.
- <b>Completion:</b> "It rang. The whole ledge turned around to look. Good manners, stone."

### q09. Candles for the Cliffhouse

- <b>Giver:</b> Moira Candlewick
- <b>Pitch:</b> "Three Cliffhouse families are out of light. Carry tallow candles up the stair before the sun goes down."
- <b>Steps:</b> (1) Talk to Moira. (2) Take three candles from the shop. (3) Use <code>stair.up</code> and deliver one to each house.
- <b>Reward:</b> 3 lamp oil, 10 drips.
- <b>Completion:</b> "Three windows lit. I count that as a good reading."

### q10. Load the Cart Before Torrent

- <b>Giver:</b> Jory Spokewright (Carpenter)
- <b>Pitch:</b> "The river's been Swift all morning. If it turns Torrent, I need full carts or we lose the lot. Help me load."
- <b>Steps:</b> (1) Talk to Jory. (2) Use <code>item.pickup</code> on three sacks. (3) Use <code>cart.load</code> on the mason's cart.
- <b>Reward:</b> A porter's strap, 10 drips.
- <b>Completion:</b> "Full, tied, and out before the water changed its mind. You are now a porter, whether you like it or not."

### q11. The Tavern Fish

- <b>Giver:</b> Odalys Spice-and-Salt
- <b>Pitch:</b> "Someone at the Brass Fish swears they saw the silver fish. I think they are drunk. Go and see for yourself."
- <b>Steps:</b> (1) Talk to Odalys. (2) Use <code>talk.npc</code> with three regulars at the Brass Fish. (3) Use <code>read.pool</code> at the Still Pool and bring back the word Swift.
- <b>Reward:</b> A free drink, 10 drips, a rumour in the journal.
- <b>Completion:</b> "The fish is still a story. The story is now a little bigger."

### q12. A House Is Not Finished Until It Is Read

- <b>Giver:</b> Steward Halvard Oake
- <b>Pitch:</b> "A house on the south terrace has its walls up and no roof. Find out why, and sign it off in the steward's book."
- <b>Steps:</b> (1) Talk to Halvard. (2) Use <code>site.inspect</code> on the south terrace house. (3) Bring a missing timber plank from the Sawpit. (4) Return to Halvard.
- <b>Reward:</b> Steward's seal, 15 drips, unlocks the next building tier (Steward's seal part 1).
- <b>Completion:</b> "Roof on, sealed, and read. The house has been counted. Now the city can count on it."

## 3. Journal and loading-screen lines

Use these for the journal (<code>lore.01</code> to <code>lore.20</code>) and for loading screens. Each line may be shown once, in order, then picked at random.

| ID | Text |
| --- | --- |
| lore.01 | The first house on the cliff was built by one man, one hod, and a great deal of stubbornness. |
| lore.02 | The river is the only thing in Oort that has never been finished. |
| lore.03 | A reading is not a prophecy. It is a promise the water is willing to break. |
| lore.04 | Cypress comes down from the high ridge in spring. By autumn it is planks, and by winter it is someone's roof. |
| lore.05 | The Gauge Pillar has been rung for a hundred years and more. The last time it was silent, everyone noticed on the first morning. |
| lore.06 | Bricks are laid from the bottom up, and each course leans on the one below. The builders say this is a metaphor. They are not joking. |
| lore.07 | The Queen of the Pale Court has never been seen to blink. The scholars keep trying. |
| lore.08 | Every path in Oort started as a thing someone did twice. |
| lore.09 | The Brass Fish has been on the tavern sign for three generations. No one has seen the fish. Everyone has seen the sign. |
| lore.10 | Bread is the first omen anyone trusts. The river comes second, and only just. |
| lore.11 | Diviners do not own the water. They rent it, by the reading, and pay in attention. |
| lore.12 | The night elves who guide visitors say the city grows wherever it is walked. The scholars say that is not science. The guides say it is not meant to be. |
| lore.13 | Four flows, four moods: Still listens, Steady keeps time, Swift asks, Torrent tells. |
| lore.14 | A wall of two bricks is strong. A wall of one is a rumour. |
| lore.15 | The wardens keep the caves closed to the careless. Nobody has ever been able to say who is careless until afterward. |
| lore.16 | Grain in the storehouse is counted at dawn. Anyone who counts it twice at night is a little afraid of the answer. |
| lore.17 | A house on the cliff is never finished. It is only left alone for a while. |
| lore.18 | Steward Halvard Oake says the city has three kinds of time: the river's, the builders', and the bread's. The bread is always first. |
| lore.19 | Some omens are never the same twice. The scholars call this a problem. The seers call it the point. |
| lore.20 | Oort is the city you build by walking through it. Walk gently, and mind the steps. Everything here is built on something steeper. |

## 4. Change log

- 26 Nov 2026: v1.0 drafted from the Game Bible and Content Bible v1.0. Keys and IDs are stable from this version on.
