Construction chatter for <b>Kingdom of Oort</b>. Covers the twelve building stages from clearing to finishing, call-and-response commands, foreman, mason and carpenter banter, mishaps and celebrations, and the topping-out ceremony. Voice follows the Content Bible and <mention url="https://app.notion.com/p/424cdca3772a81749856c9b4e6dfeb34">Dialogue: Workers</mention>: short lines, concrete nouns (stone, hod, rope, lime, bread), never explain the magic.

## How to wire this

Every line has an <b>id</b> (unique, use it as the key), a <b>trigger</b> (when it may play) and the <b>line</b> text. Speakers use the roster ids from Dialogue: Workers. The foreman role is played by Gerrit Lowbrick (<code>wk_gerrit</code>) on any site without another foreman.

| Trigger key | Meaning |
| --- | --- |
| <code>stage:<stage_key></code> | Idle chatter for a site on that stage, one line picked at random per worker |
| <code>call:<call_key></code> | Call-and-response. The first line is the call, the rest are answers in order |
| <code>banter:<group></code> | Two or three workers talking across the site. Play in order, with a pause between lines |
| <code>mishap:<key></code> | One-shot event when the problem happens. Play once, then wait for the next trigger |
| <code>celebrate:course</code> / <code>celebrate:stage:<stage_key></code> | Short cheer after a course or a finished stage |
| <code>ceremony:topping_out</code> | Once per building, when the roof frame and tiling are both done. Lines are in order |

Stage keys: <code>01_clearing</code>, <code>02_trench</code>, <code>03_footing</code>, <code>04_plinth</code>, <code>05_walls</code>, <code>06_scaffold</code>, <code>07_ladders</code>, <code>08_openings</code>, <code>09_roof_frame</code>, <code>10_tiling</code>, <code>11_plaster</code>, <code>12_finish</code>.

---

## Stage chatter

### 1. Site clearing

Trigger: <code>stage:01_clearing</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_01_01</code> | Hob | Clear the scrub. Roots out, gently. Some of them are older than the stairs. |
| <code>cst_01_02</code> | Orrin | Scrub in my boots, scrub in my hair. This is the job nobody puts in a song. |
| <code>cst_01_03</code> | Bess | Watch the loose rock above. It came down on the Still Pool last spring. I am not joking. |
| <code>cst_01_04</code> | Gerrit | One stake, one string, one good eye. Crooked string, crooked house. |
| <code>cst_01_05</code> | Wenna | Barrows on the left, stones on the right, nobody in the middle. |
| <code>cst_01_06</code> | Tilda | The stumps go to the pit. The pit smells better than the stumps. Trust me. |
| <code>cst_01_07</code> | Jory | Pegs at every corner. I count them twice, because Gerrit counts them once. |
| <code>cst_01_08</code> | Brannoc | Leave the rock that is too big to move. It is a wall now, whether it likes it or not. |

### 2. Trench and footing cut

Trigger: <code>stage:02_trench</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_02_01</code> | Gerrit | Dig to the hard clay. Soft clay is a lie you tell yourself at dawn. |
| <code>cst_02_02</code> | Orrin | Spade down, spoil up, spoil away. I am a worm with a grudge. |
| <code>cst_02_03</code> | Brannoc | Check the bed with a plumb line. Then check it again, just to annoy the clay. |
| <code>cst_02_04</code> | Hob | The trench wall is a face. Do not kick its teeth out. |
| <code>cst_02_05</code> | Tilda | Pump the water out of the trench before the water pumps us out. |
| <code>cst_02_06</code> | Jory | Level is a feeling until you use the string. Use the string. |
| <code>cst_02_07</code> | Bess | Shore the sides with boards if the earth starts to slide. It always slides. |
| <code>cst_02_08</code> | Wenna | Spoil heap is nine paces that way. My back has counted it for you. |

### 3. Footing stones

Trigger: <code>stage:03_footing</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_03_01</code> | Hob | Grey Mother, Small Hope, Old Tom. Three footing stones. Gentle, lads. |
| <code>cst_03_02</code> | Brannoc | Bed them in lime, not in hope. Hope is for the second course. |
| <code>cst_03_03</code> | Gerrit | Four stones at each corner. Count them down. Count them up. Count them in your sleep. |
| <code>cst_03_04</code> | Orrin | These stones weigh more than my whole family. Do not tell my mother. |
| <code>cst_03_05</code> | Jory | Set the sill level. A stone out of true makes the whole house lie about its height. |
| <code>cst_03_06</code> | Bess | Lever, roll, lift. Lever, roll, lift. Nobody gets a finger under this one. |
| <code>cst_03_07</code> | Tilda | Pack the gaps with chips. Good chips. Not the pit chips, which are sawdust with ambitions. |
| <code>cst_03_08</code> | Wenna | Footing stones come up the cart road, one load at a time. Keep my stairs clear. |

### 4. Plinth courses

Trigger: <code>stage:04_plinth</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_04_01</code> | Brannoc | Plinth stones first, then the bricks. Bricks do not carry the house. The plinth does. |
| <code>cst_04_02</code> | Gerrit | Course one, course two. A plinth is the house saying good morning to the ground. |
| <code>cst_04_03</code> | Orrin | Hod up, hod down. Brick in, brick out, brick on the wall. |
| <code>cst_04_04</code> | Hob | Plinth stones were cut yesterday. They remember the chisel. Be gentle with them. |
| <code>cst_04_05</code> | Jory | Check the corners with the square. The square is never wrong. I am sometimes wrong. |
| <code>cst_04_06</code> | Tilda | Damp course on top, or the wall drinks the river. Nobody wants a drunk wall. |
| <code>cst_04_07</code> | Bess | Two boards across the plinth, no more. The ladder can wait. |
| <code>cst_04_08</code> | Wenna | Lime comes up the cart road in wet sacks. Keep the sacks wet or the lime sulks. |

### 5. Wall courses

Trigger: <code>stage:05_walls</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_05_01</code> | Brannoc | Stretcher, header, stretcher, header. Two bricks thick, or the wind laughs at you. |
| <code>cst_05_02</code> | Gerrit | Butter, bed, brick, tap. Butter, bed, brick, tap. Sing it with me. |
| <code>cst_05_03</code> | Orrin | I have carried the hod up eleven times and I am only on the second floor. |
| <code>cst_05_04</code> | Jory | Check the plumb every five courses. If the wall leans, it is leaning on you. |
| <code>cst_05_05</code> | Hob | The cut bricks went into the wall. Good. They seem happy there. |
| <code>cst_05_06</code> | Tilda | Planks in every floor line. The wall needs somewhere to sit down. |
| <code>cst_05_07</code> | Bess | Stand on the boards, not on the wall. The wall has no manners. |
| <code>cst_05_08</code> | Wenna | Bricks on the stair, mortar at the foot, and me at the top, shouting. Do not make me shout twice. |

### 6. Scaffold raising

Trigger: <code>stage:06_scaffold</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_06_01</code> | Bess | Poles in the ground, ledgers across, boards on top. Nothing fancy. Everything holds. |
| <code>cst_06_02</code> | Jory | Lashings first, then the boards. Round turn and two half hitches, like a good argument. |
| <code>cst_06_03</code> | Tilda | Scaffold poles are cypress. They groan like the sawpit when they are happy. |
| <code>cst_06_04</code> | Orrin | Up we go. Pole, pole, board. Pole, pole, board. I am a ladder that talks. |
| <code>cst_06_05</code> | Gerrit | Mind the third pole. It is loose and it knows it. |
| <code>cst_06_06</code> | Brannoc | Scaffold level and true, or I am not standing on it. Simple. |
| <code>cst_06_07</code> | Wenna | Rope on the pulley, hoist ready, bread nearly done. Where is my lunch? |
| <code>cst_06_08</code> | Hob | Scaffold poles are long and heavy, and they do not care whose ankle they hit. |

### 7. Ladders and hoist

Trigger: <code>stage:07_ladders</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_07_01</code> | Gerrit | Forty-one ladders. I count them. Stay off thirty-four. |
| <code>cst_07_02</code> | Orrin | Three rungs, breathe, three rungs. Looking down is for birds. |
| <code>cst_07_03</code> | Bess | Tie the ladder top and bottom. A loose ladder is a ladder looking for a fall. |
| <code>cst_07_04</code> | Jory | Rungs pegged, not nailed. Nails hate me. I hate nails. We are even. |
| <code>cst_07_05</code> | Wenna | Hoist is on the cart pulley. Shout when the load is on. I will haul. |
| <code>cst_07_06</code> | Brannoc | Ladder at a quarter: one foot out for every four up. Steeper and it wins. |
| <code>cst_07_07</code> | Tilda | Hod on the hook, not on your shoulder, if you want a shoulder next season. |
| <code>cst_07_08</code> | Hob | Every ladder was a tree once. It still remembers the wind. |

### 8. Door and window openings

Trigger: <code>stage:08_openings</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_08_01</code> | Brannoc | Lintel first, then the reveal. A window with no lintel is a crack with ideas. |
| <code>cst_08_02</code> | Jory | Timber lintel for the door, stone for the window. Stone is fussier, so be kind to it. |
| <code>cst_08_03</code> | Gerrit | Centre the door on the street. The street will look at it for a hundred years. |
| <code>cst_08_04</code> | Orrin | Shutters on the hook, shutter bar on the sill. I am carrying two of everything. |
| <code>cst_08_05</code> | Hob | The window stone has a face. Turn it the right way up or it frowns all winter. |
| <code>cst_08_06</code> | Tilda | Frames are oak. Oak is slow. Slow is good. Let it settle. |
| <code>cst_08_07</code> | Bess | Lean the staging out, then lean it back. The sill is not a seat. |
| <code>cst_08_08</code> | Wenna | Door hinges on the cart. Mind the one with the squeak. That is me. I squeak. |

### 9. Roof frame

Trigger: <code>stage:09_roof_frame</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_09_01</code> | Jory | Rafters on the wall plate, ridge up top, purlins across. Beams true, every one. |
| <code>cst_09_02</code> | Gerrit | Eight pairs of rafters. I count them. Eight. Good. |
| <code>cst_09_03</code> | Orrin | Oak on my shoulder, sky in my face. This is the good part. |
| <code>cst_09_04</code> | Bess | Hold the rafter, not the ridge. The ridge is heavier than it looks, and it knows. |
| <code>cst_09_05</code> | Tilda | Rafters are oak, pegs are oak, and I am the one who sweeps up after them. |
| <code>cst_09_06</code> | Brannoc | Wall plate level, then rafters. Level first. Glory second. |
| <code>cst_09_07</code> | Hob | Those beams were a forest yesterday. They still remember the rain. |
| <code>cst_09_08</code> | Wenna | Roof timber up the stair, and not one splinter in my hat. |

### 10. Tiling

Trigger: <code>stage:10_tiling</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_10_01</code> | Gerrit | Lay the tile from the eave up. Lap them so the rain runs off, not in. |
| <code>cst_10_02</code> | Orrin | Tile in the hod, tile on the roof, tile on my back. Tile everywhere. |
| <code>cst_10_03</code> | Brannoc | Batten gaps right to the brick, or the wind will find them. Wind always finds. |
| <code>cst_10_04</code> | Jory | Peg each tile. Pegs are slow and honest. Nails are fast and liars. |
| <code>cst_10_05</code> | Hob | Slate or clay? Clay is kinder to the hands. Slate is kinder to the eye. |
| <code>cst_10_06</code> | Bess | Stay off the ridge until I say. I have seen a tiler sit on it and pray. |
| <code>cst_10_07</code> | Tilda | Battens from the sawpit. Straight and dry. None of them will warp on me. |
| <code>cst_10_08</code> | Wenna | Tiles on the cart, and the cart knows the way. Eyes on the bread. |

### 11. Plastering

Trigger: <code>stage:11_plaster</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_11_01</code> | Brannoc | Lime, sand, and a little hope. The hope is the expensive part. |
| <code>cst_11_02</code> | Orrin | I am the plaster boy. I am the bucket boy. I am the one who gets spat on. |
| <code>cst_11_03</code> | Gerrit | Scratch coat, then the float, then the finish. Three coats. Patience, friend. |
| <code>cst_11_04</code> | Hob | Sand from the river bed. The water has polished it for a thousand years. |
| <code>cst_11_05</code> | Tilda | Plaster on the planks, plaster on my boots, plaster in my dinner. Glorious. |
| <code>cst_11_06</code> | Jory | Mind the window reveals. Plaster likes to run off a clean edge. |
| <code>cst_11_07</code> | Bess | Keep the boards damp, or the plaster cracks like a bad oath. |
| <code>cst_11_08</code> | Wenna | Lime up the stair in hods. The stair has learned to hum. |

### 12. Finishing

Trigger: <code>stage:12_finish</code>

| Id | Speaker | Line |
| --- | --- | --- |
| <code>cst_12_01</code> | Brannoc | Plumb the door, true the sill, then go and sit down. Finished is finished. |
| <code>cst_12_02</code> | Jory | Shutters hung, latch set. The latch sticks. Lift it and it will go. |
| <code>cst_12_03</code> | Gerrit | Wash the courses down. A clean wall is a wall that is proud of itself. |
| <code>cst_12_04</code> | Orrin | Last hod. Last brick. Do not tell me there is another one. |
| <code>cst_12_05</code> | Hob | Name the house. I always name the house. Then nobody can forget it. |
| <code>cst_12_06</code> | Tilda | Sweep the planks, sweep the floor, sweep the sawdust under the bread. Joke. Mostly. |
| <code>cst_12_07</code> | Bess | Scaffold comes down, board by board, pole by pole. Shame. I liked the view. |
| <code>cst_12_08</code> | Wenna | Everything out, everything down the cart road. Last load, last stair, one happy me. |

---

## Call and response

A caller plays the first line, then each answer plays in order with a short pause.

### Hoist (<code>call:hoist</code>)

| Id | Speaker | Line |
| --- | --- | --- |
| <code>call_hoist_01</code> | Gerrit | Hoist! Stand clear, hoist! |
| <code>call_hoist_02</code> | Wenna | Clear! Load on the hook. |
| <code>call_hoist_03</code> | Bess | Rope taut on the pulley. Slow. |
| <code>call_hoist_04</code> | Gerrit | Up. Up. Hold. |
| <code>call_hoist_05</code> | Orrin | Hold! It is holding! |

### Brick up (<code>call:brick_up</code>)

| Id | Speaker | Line |
| --- | --- | --- |
| <code>call_brickup_01</code> | Gerrit | Brick up! |
| <code>call_brickup_02</code> | Orrin | Brick up, hod full! |
| <code>call_brickup_03</code> | Brannoc | Butter it. Bed it. Brick it. |
| <code>call_brickup_04</code> | Gerrit | Tap it. Tap it. Good. |

### Mind the ladder (<code>call:mind_ladder</code>)

| Id | Speaker | Line |
| --- | --- | --- |
| <code>call_ladder_01</code> | Gerrit | Mind the ladder! |
| <code>call_ladder_02</code> | Orrin | Minding. Both hands on the rails. |
| <code>call_ladder_03</code> | Bess | Foot on the rung, not the rail. Rung! |
| <code>call_ladder_04</code> | Gerrit | Thirty-four is loose. Off thirty-four. |
| <code>call_ladder_05</code> | Orrin | Off, off, off. Thank you. |

### Stone coming (<code>call:stone_down</code>)

| Id | Speaker | Line |
| --- | --- | --- |
| <code>call_stone_01</code> | Hob | Stone coming! |
| <code>call_stone_02</code> | Jory | Clear the path! |
| <code>call_stone_03</code> | Brannoc | Not on my foot, Hob! |
| <code>call_stone_04</code> | Hob | Sorry, sorry. Old Tom says sorry too. |

---

## Banter

The foreman (Gerrit), mason (Brannoc) and carpenter (Jory) argue about the wall. Play as a conversation, one line at a time.

| Id | Speaker | Line |
| --- | --- | --- |
| <code>banter_01</code> | Gerrit | Brannoc, the wall is three hands out of true. |
| <code>banter_02</code> | Brannoc | It is two hands. You count with your thumb. |
| <code>banter_03</code> | Gerrit | My thumb is a builder's thumb. Fix it, then. |
| <code>banter_04</code> | Jory | Stop, both of you. The scaffold heard you and it is sulking. |
| <code>banter_05</code> | Brannoc | Jory, your pegs are why it sulks. |
| <code>banter_06</code> | Jory | My pegs are why it stands. Lift the top three and then tell me. |
| <code>banter_07</code> | Gerrit | Ladder thirty-four is still loose. Who loosened it? |
| <code>banter_08</code> | Bess | Not me. Tilda, you sawed the rung too thin. |
| <code>banter_09</code> | Tilda | Thin is the price of sweet cypress, Bess. Pay it. |
| <code>banter_10</code> | Brannoc | Stone for the next course, Hob, and no singing while you cut. |
| <code>banter_11</code> | Hob | I was not singing. I was naming. |
| <code>banter_12</code> | Brannoc | Name it quieter. |

---

## Mishaps

| Id | Trigger | Speaker | Line |
| --- | --- | --- | --- |
| <code>mishap_hod_01</code> | <code>mishap:dropped_hod</code> | Orrin | Hod's gone! Bricks everywhere. The stair is wearing them. |
| <code>mishap_hod_02</code> | <code>mishap:dropped_hod</code> | Gerrit | Count the bricks, then count them again. Missing one is a sin. Missing three feeds the crows. |
| <code>mishap_hod_03</code> | <code>mishap:dropped_hod</code> | Wenna | I have a barrow for your bricks, Orrin. Do not get in it. |
| <code>mishap_rain_01</code> | <code>mishap:rain_delay</code> | Brannoc | Rain on the lime. Cover the sacks, cover the wall. We wait. |
| <code>mishap_rain_02</code> | <code>mishap:rain_delay</code> | Gerrit | Rain delay. Sit under the boards and tell lies about the tower. |
| <code>mishap_rain_03</code> | <code>mishap:rain_delay</code> | Tilda | Wet cypress warps. We wait, we sulk, and I sweep. |
| <code>mishap_stone_01</code> | <code>mishap:shortage:stone</code> | Hob | No stone on the cart. The yard is bare, friend. |
| <code>mishap_stone_02</code> | <code>mishap:shortage:stone</code> | Gerrit | Stop the course. Lay the mortar bed for tomorrow. Honest work, just slower. |
| <code>mishap_timber_01</code> | <code>mishap:shortage:timber</code> | Jory | No oak. The scaffold stands on hope and driftwood. |
| <code>mishap_timber_02</code> | <code>mishap:shortage:timber</code> | Bess | Half a scaffold for dinner. Again. |
| <code>mishap_ladder_01</code> | <code>mishap:ladder_slip</code> | Bess | Ladder's slipping! Foot on the rung! Hold it! |
| <code>mishap_ladder_02</code> | <code>mishap:ladder_slip</code> | Gerrit | Got it. Breathe. Nobody has fallen. Nobody has fallen. Good. |
| <code>mishap_plaster_01</code> | <code>mishap:plaster_cracked</code> | Bess | Crack in the scratch coat. Wet it, rake it, try again. |
| <code>mishap_plaster_02</code> | <code>mishap:plaster_cracked</code> | Brannoc | Cracks are the wall telling us where it hurts. Listen, then fix it. |

---

## Celebrations

| Id | Trigger | Speaker | Line |
| --- | --- | --- | --- |
| <code>cel_course_01</code> | <code>celebrate:course</code> | Gerrit | Course done! One more tick on the pole. |
| <code>cel_course_02</code> | <code>celebrate:course</code> | Orrin | Course done! I am allowed to sit. For a minute. |
| <code>cel_course_03</code> | <code>celebrate:course</code> | Brannoc | Good course. Level, tight, and nobody cried. |
| <code>cel_stage_01</code> | <code>celebrate:stage:01_clearing</code> | Hob | Clear ground. The rock is still thinking about it. |
| <code>cel_stage_02</code> | <code>celebrate:stage:02_trench</code> | Tilda | Trench is open and dry. A cheer for the sawpit. |
| <code>cel_stage_03</code> | <code>celebrate:stage:03_footing</code> | Brannoc | Footing down. The house has a foot to stand on now. |
| <code>cel_stage_05</code> | <code>celebrate:stage:05_walls</code> | Gerrit | Walls are up to the window line. Bread on the cart, Wenna. |
| <code>cel_stage_07</code> | <code>celebrate:stage:07_ladders</code> | Bess | Every ladder tied, nobody fallen. Wine for the scaffold. Water for us. |
| <code>cel_stage_09</code> | <code>celebrate:stage:09_roof_frame</code> | Jory | Roof frame up and true. Someone will sleep under it. |
| <code>cel_stage_12</code> | <code>celebrate:stage:12_finish</code> | Wenna | Finished. Bread's on the cart! Bread's on the cart! |

---

## Topping-out ceremony

Plays once per building, after the roof frame and tiling are both done. Gerrit leads. <code>{house_name}</code> is filled in from the building record. Keep it short and let the lines do the work.

| Id | Speaker | Line |
| --- | --- | --- |
| <code>top_01</code> | Gerrit | Hands clean? Good. Now they will not be. Gather at the ridge. |
| <code>top_02</code> | Brannoc | The wall is plumb. I checked it with my own eye and my own thread. |
| <code>top_03</code> | Jory | The roof is true. The rafters have been told. |
| <code>top_04</code> | Hob | Grey Mother is in the footing, with her name on her. |
| <code>top_05</code> | Tilda | Every plank of this floor I sawed. Every one, I will admit, a bit crooked. |
| <code>top_06</code> | Bess | The scaffold comes down tomorrow. Tonight I stand on it and look at the river. |
| <code>top_07</code> | Wenna | Bread for everyone, by the stairs. Mind the step that creaks. |
| <code>top_08</code> | Orrin | I carried the last brick. Well, the last twelve. |
| <code>top_09</code> | Gerrit | Then the last brick is laid. Brannoc, your hand on it. |
| <code>top_10</code> | Brannoc | Tap. Bed. Done. |
| <code>top_11</code> | Gerrit | Wenna, the green rope, up to the ridge. |
| <code>top_12</code> | Wenna | Green rope up, tied to the ridge. Tied true. |
| <code>top_13</code> | Gerrit | What does the house need? |
| <code>top_14</code> | All | Bread and a roof! |
| <code>top_15</code> | Gerrit | What does the house give? |
| <code>top_16</code> | All | Shelter from the river! |
| <code>top_17</code> | Gerrit | Who raised it? |
| <code>top_18</code> | All | We did, course by course! |
| <code>top_19</code> | Hob | Name it, then. |
| <code>top_20</code> | Gerrit | \{house\_name\}. Stand, and let the river hear. |
| <code>top_21</code> | All | Topped out! |

---

## Change log

- 26 Nov 2026: v1.0 drafted. 12 stage keys with 8 lines each, 4 call-and-response commands, 12 banter lines, 12 mishap lines, 9 celebration lines, topping-out script. Lines use the Dialogue: Workers roster. Keep the Google Doc copy in step with this page.
