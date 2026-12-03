# tourreplies adopt (issues #44, #42, #65): reply options R1/R2 and follow-ups F1/F2 (and SILENT) that match the
# reactive line Selvari actually spoke at each tour stop. Runs after dialogue.py (adopt files run in name order).
# Note: src/adopt/tourreplies.ADOPT.md. All new names use the trp prefix.

TRP_JS = r"""
// ---- tourreplies adopt: the replies follow the line that was shown at the stop ----
// Variant keys: 'S1:0' is the first reactive line of stop S1 in DLGE_STOP (dialogue adopt), 'S2:1' the second. When the
// written TOUR-Sn-SPEECH plays there is no variant, and the written R1/R2/F1/F2/SILENT from dialogue.json are used.
const TRP={
 'S7':{R1:'What does Hesper actually do?',
  R2:'Can I go down the cave stair?',
  F1:'She listens. She writes down what the diviners bring back, word for word, and she knows which of them exaggerates. If the city has a memory for water, it is that book on her table.',
  F2:'Not without a lamp, and not on the days the wardens keep the gate shut. Ask Hesper kindly. She knows which days it opens.',
  SILENT:'You can hear the descent from here, if you stand still. It is the kind of quiet that sounds busy.'},
 'S1:0':{R1:'Which one is mine? I want to go and look.',
  R2:'Ahead of most? How many first efforts has the gate seen?',
  F1:'Follow the terraces up from here and you will find it by the fresh mortar. It still smells of lime, and nobody has complained about it yet. That is high praise here.',
  F2:'More than it can count, and most of them were crooked. I only remember the ones that stood.'},
 'S2:0':{R1:'Does rain change what the pillar says?',
  R2:'The river is wetter in the rain? I will take your word for it.',
  F1:'Not the words, only how far they carry. Rain muffles the toll, so the town leans closer to hear it. That is why I said to listen under the drops.',
  F2:'Do. I have stood here in worse, and the river has never once apologised.',
  SILENT:'Stand still and listen under the rain. The pillar is easier to hear when you stop talking.'},
 'S2:1':{R1:'Is Torrent dangerous?',
  R2:'Why is the whole town shouting back?',
  F1:'It is loud and it is quick, and the low terraces flood first. Keep to the stairs and stay clear of the gutters, and Torrent is only noise.',
  F2:'Habit. Nobody can hear the answer, but it feels rude to say nothing.',
  SILENT:'No answer needed. Stay back from the gutters and let it shout.'},
 'S3:0':{R1:'Who keeps the tally?',
  R2:'Is that a good number, for someone new?',
  F1:'The builders chalk every finished roof on the post by the ladder. It is the only honest record in town, and yours has a tidy line of its own.',
  F2:'It is a good start, and a better habit. The yard has seen people finish one and never come back. You came back.'},
 'S4:0':{R1:'How do I get more timber?',
  R2:'Is the saw really complaining?',
  F1:'Logs come down from the cypress ridge, and the sawyers cut them here. Bring logs, or let the loggers bring them, and the pit will have planks again. Roofs wait on planks, so do not make them wait long.',
  F2:'It always is. Today it has a reason, which only makes it sound worse.'},
 'S5:0':{R1:'Is there bread to spare?',
  R2:'I am not hungry. I am only thinking.',
  F1:'Dunstan sets one loaf aside for whoever looks the way you do now. Ask at the counter, and he will pretend he did not save it for you.',
  F2:'Thinking is how it starts. Eat first, and think afterward, when it is easier.',
  SILENT:'Eat first, then. The river keeps.'},
 'S6:0':{R1:'Why is Still water good for dye?',
  R2:'Which do you prefer, dye or company?',
  F1:'The dye-roots sit calm in it and take the colour evenly. Rough water churns the vats and streaks the cloth. So the dyers smile, and the prices on the slates hold steady.',
  F2:'You were told not to ask, and you asked anyway. Company, if you must know. Do not tell the dyers.'},
 'S7:0':{R1:'Why do the diviners come up so late?',
  R2:'Does anyone thank her?',
  F1:'The rivers are easiest to read in the dark, when the town is quiet and the rock is warm. They come up with the readings still fresh, and Hesper writes them down before the tea cools.',
  F2:'I do, now and then, when she is not looking. She only tells me to mind the lamps.',
  SILENT:'The grate is warm if you hold a hand over it. Mind the lamps.'},
 'S8:0':{R1:'Is forty a lot, for a city?',
  R2:'Who started the sentence again?',
  F1:'It is a lot for a cliff. Every one of them needs a stair, a roof and a loaf, and the stairs are not getting any wider.',
  F2:'Everyone, every morning. A city is a sentence nobody is allowed to finish.'}
};
// which reactive line opStopLine chose at each stop: index into DLGE_STOP[st], or -1 for the written speech
const trpV={};
function trpKey(st){const i=trpV[st];return(i!=null&&i>=0)?st+':'+i:(TRP[st]?st:null)}
// the written speech for a stop whose base line is replaced (S7: the Quiet House is gone, the stop is the Diviners' Gate)
const TRPS={S7:"This is the Diviners' Gate, at the head of the cave descent. Hesper Lowe keeps it. She keeps the lamps, the cords and the book, and she keeps the quiet most of all. The diviners come up here from the rivers, and nobody asks them anything until they have had their tea. Below us the rivers run inside the rock. Still, Steady, Swift, Torrent. Hesper will tell you which one is running, if you ask her kindly and keep your boots off her step."};
// the closing line stands alone: the close has no reply box, so it must not answer a question nobody asked
const TRPCLOSE='The rivers will keep arguing without us. Come and find me when the pool has said something.';
// the variant's own line, or undefined so the caller falls back to the written dialogue.json key
function trpLine(k,part){return k&&TRP[k]?TRP[k][part]:undefined}
"""

# 1. the table goes in front of the opening wiring (after dialogue.py's helpers, so it sees DLGE_STOP's behaviour)
rep("const OP=OPENING.create(OPD,DLG.selvari||{},{});", TRP_JS + "const OP=OPENING.create(OPD,DLG.selvari||{},{});")

# 2. opStopLine records which reactive line it picked (dialogue.py's loop, same anchor text)
rep("for(const[c,t]of v){let ok=false;try{ok=!!c()}catch(e){ok=false}if(ok)return typeof t==='function'?t():t}return null}",
    "let i=-1;for(const[c,t]of v){i++;let ok=false;try{ok=!!c()}catch(e){ok=false}if(ok){trpV[st]=i;return typeof t==='function'?t():t}}trpV[st]=-1;return null}")

# 3. at arrival, remember the variant that was spoken
rep("const sp = opStopLine(st) || SV[stopKeys(st, 'SPEECH')] || ''; say(stopKeys(st, 'SPEECH'), sp);",
    "const sp = opStopLine(st) || SV[stopKeys(st, 'SPEECH')] || ''; say(stopKeys(st, 'SPEECH'), sp); const trk = trpKey(st);")

# 4. reply options, follow-ups and the silent line come from the variant when there is one
rep("[SV[stopKeys(st, 'R1')], SV[stopKeys(st, 'R2')]], T.stopReply,",
    "[trpLine(trk, 'R1') || SV[stopKeys(st, 'R1')], trpLine(trk, 'R2') || SV[stopKeys(st, 'R2')]], T.stopReply,")
rep("n => { say(stopKeys(st, n ? 'F2' : 'F1')); afterStop(); },",
    "n => { say(stopKeys(st, n ? 'F2' : 'F1'), trpLine(trk, n ? 'F2' : 'F1')); afterStop(); },")
rep("() => { say(stopKeys(st, 'SILENT')); afterStop(); })];",
    "() => { say(stopKeys(st, 'SILENT'), trpLine(trk, 'SILENT')); afterStop(); })];")

# 5. S7 base speech and the standalone closing line
rep("const sp = opStopLine(st) || SV[stopKeys(st, 'SPEECH')] || '';", "const sp = opStopLine(st) || TRPS[st] || SV[stopKeys(st, 'SPEECH')] || '';")
rep("say('TOUR-CLOSE-F2'); goto_('free');", "say('TOUR-CLOSE-F2', TRPCLOSE); goto_('free');")
