# B4 line-writing brief (Kingdom of Oort dialogue)

You write dialogue graphs as JSON. Do NOT touch build.py, src/, or dialogue.json. Write ONLY your own output file named in your task.

## Voice (Writers' Style Guide)
Short lines, concrete nouns, dry humour, riddles stay brief, never explain the magic. Year 142, river woke after nine years asleep. Flows: Still, Steady, Swift, Torrent. Currency: drip (dr) small, shell = 10 dr, ring = 100 dr. Player is "traveller" (never a name token). No em-dashes. No modern slang. Each NPC line max ~200 chars. Player option text max ~70 chars.

## Existing material to read for each person
- /mnt/project-files/oort-dialogue/<file>.md has their current lines and exchanges. Read it and stay in the same voice. Do not repeat existing exchanges; write NEW ones.
- Existing data: python3 -c to inspect /mnt/project-files/oort-game/dialogue.json (npcs[].id, name, trade, lines, graphs).

## Graph schema (output is a JSON object {"graphs":[{"npc":"<npc id>","id":"<unique graph id>", "when":{...}, "start":"1","nodes":{...}}]})
- nodes: {"1":{"s":"line","o":[["option text","2a"],["option text","2b"],["option text","2c"]]},"2a":{"s":"reply"},"2b":{"s":"reply","set":{"flag":"helped_harvest"}},"2c":{"s":"reply","n":"3"}}
- A node with no "o" and no "n" ends the talk. "n" means go on to that node. Options per node: 2 to 4. Depth: 3 to 6 nodes per graph, at least one choice, and at least one node must set a flag or reach a different end depending on the choice.
- Optional fields (the engine ignores ones it does not know yet): graph "when": {"flow":["swift","torrent"],"time":["dawn"],"flag":"helped_harvest","notflag":"x","rank":"Known"} ; node "set":{"flag":"name"} or {"favour":{"faction":"farmers","n":1}} ; option third element a condition, e.g. ["text","3",{"flag":"helped_harvest"}].
- Graph ids: use "B4_<NPCID>_<N>" with N from 1 up. Node ids: "1","2a","2b","3" etc. Every "n" and option target must exist. No dead links, no orphans.
- Flags are snake_case, prefixed with the npc's short name, e.g. "jory_sickle_lent".
- Never write a line that contradicts canon: the river slept because Oort stopped reading it honestly; Tower footing sits over the old channel (do not reveal this early, only hint); Selvari is the guide, Queen Ysmeine rules.
Validate your JSON with python3 -c 'import json;json.load(open(path))' before finishing. Report only: file path, number of graphs, and any problem.
