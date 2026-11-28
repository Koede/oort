# ADOPT: faith.js (competing faiths)

Module: `modules/faith.js`. Tests: `node modules/faith.test.js` (47 checks, all pass). Design: `oort-design/faiths.md`.

## Wiring (core thread only)
1. build.py: inline `modules/faith.js` AFTER festivals.js, court.js and setbacks.js, before the seed-the-city marker. It wires itself when `OORT` exists: `OORT.on('dawn','faith',...,{order:48})`, subs to court.tithe, court.tidewrack, court.told, temple.rite, comet.seen, setbacks.death, and `OORT.save.register('faith',{order:52})`.
2. Money: optional `FAITH.ENV.take(n)` returns paid. Default takes the full amount. Set it to the Chest economy call.
3. Mood: set `FAITH.ENV.mood = d => FS.S.mood += d` (festivals), or subscribe to `faith.mood {delta}`.
4. Census: set `FAITH.ENV.people = () => agents` (and `ENV.day`, `ENV.signals(day)` for rite signals: loaf, rained, comet, clear, death, memorial, caveRead, season).
5. Cause log: nothing to set; `OORT.cause.log` receives `{sys:'faith'}` lines when it exists.
6. Pending: `FAITH.S.pending` holds {k:'festival'|'shrine', v}. Drain with `FAITH.S.pending.splice(0)` or subscribe to faith.petition / faith.shrine events.
7. Court card: merge `FAITH.cardModel()` into the Court card (faiths, hearings, petitions, mood, note). Answer with `FAITH.answer(id, 'mediate'|'side:<faith>'|'wait')`, `FAITH.setStance(f, -1|0|1)`, `FAITH.petition(id, 'grant'|'deny'|'later')`.
8. Ledger: `FAITH.ledgerLine()` for the town line.
9. Audio: `audio.cue` ids are instrumental stingers; map them when the audio thread lands. Words are codex text, not sung.

## Rules kept
No day-number triggers, no unseeded random calls, no game over, all money through take(), caps on every multiplier, saves migrate (v0 and missing section load clean).

## Settlers hook (optional)
`FAITH.ENV.lean = p => SETTLE.faithLean(p.id)` multiplies each faith's adherent draw (settlers.ADOPT.md step 4). `FAITH.ENV.boost = (faith, {boost}) => ...` is called when a festival is held, so the settlers' culture festival lifts its linked faith a little; wire it to the favour or fervour bump you want. Both are off unless set, so the default census is unchanged.
