# Competing faiths (design, 27 Nov 2026)

Status: built as modules/faith.js (+ faith.test.js, 47 checks, all pass). Adoption: modules/faith.ADOPT.md. Forest's brief: factions with different rites, festivals and politics that touch the Court and the town's mood. Songs and prayers are instrumental only; words live as codex text.

## Shape
- One foundational Temple of the Rising Water (the only temple). Small shrines are granted by petition (the Still Pool is a shrine).
- Five faiths, each with a seat, a tenet, a rite, a festival link and a sound cue (instrumental):

| Faith | Seat | Rite (signal) | Festival | Effect (capped) |
|---|---|---|---|---|
| The Rising Water (Risers) | Temple | Gauge Reading (loaf day) | F13 Gauge Pillar | harvest, growth |
| The Still Pool (Stillkeepers) | Still Pool shrine | Hour of Stillness (after rain) | F02 | mood, pace of work |
| The Open Eye (Eyewatchers) | Tower roof | Vigil (comet night, clear dark) | F05 Tower stage | omens, night work |
| The Lamp Road (Lampbearers) | Cliff stair lamps | Lamp Walk (a death, a memorial, autumn) | F03 | grief, welcome, mood |
| The Holding Rock (Rockholders) | Cave mouth, gorge stair | Salt Knock (after a cave reading) | F09 | ore, cliff safety |

- Adherence is a pure function of WORLD_SEED, the person's stable id, class and job, with about one in five devout to none. Conversions are seeded per day, capped, and saved.
- Rites are triggered by state and signals only. No day numbers.

## Player levers (the Court)
- **Stance per faith**: favoured, even, restrained. Favouring a faith presses on its rivals (tension). Patronage costs 6 dr a day and lapses if the Chest cannot pay (never negative).
- **Hearings**: when tension between two faiths passes a threshold, the Court holds a hearing. Answers: mediate (20 dr, cools the dispute), side with one, or wait. Nothing lethal, nothing permanent.
- **Petitions**: up to two a batch, seeded. Festival (25 dr, runs the faith's festival), shrine (30 dr, one more shrine), patron, restrain a rival. Grant, Deny, or Put it off; a grant the Chest cannot cover is kept.

## Mood and standing
- Town mood is a capped standing level (about +/-6), pushed to the core as deltas so it never piles up.
- Multipliers are capped at +/-12 percent: harvest, growth, work, omens, night work, ore; grief reduced up to 30 percent by the Lamp Road.
- Deaths strengthen the Lamp Road; tithes and Tidewrack answers move the Risers and the Lamp Road a little.
- Each adherent may greet you with a line that follows their faith and your standing with it.

## Cause chains
Every rite, stance, dispute, conversion, petition and festival writes a cause line (sys 'faith') for the ledger and townsfolk talk.

## Save
Section `faith`, order 52, version 1. Missing or hostile data loads to defaults and is clamped. The save is under 8 KB.

## Not done (for the core or later threads)
- Real shrine geometry and the Still Pool as a shrine on the map.
- Codex text for the five faiths (oort-lore), to be checked by Forest before wiring.
- Sound cues: names are emitted as `audio.cue`; the audio thread must map them (no vocals).
- Notion and Google Docs mirror of this page (sync pending Forest's go on the Game Bible).
