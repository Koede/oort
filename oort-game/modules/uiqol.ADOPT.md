# ADOPT: uiqol (GitHub issues #13, #14, #15, #50, #53, #54, #55)

Adoption file: `src/adopt/uiqol.py` (runs in build.py before the final write; edits only inlined text through `rep()`; every new top-level name is prefixed `uq`). Runs before `wire2.py`, so wire2's ledger colour and strip fixes still apply on top.

## Per issue

| # | What was there | What this group does |
|---|---|---|
| #13 | Ledger text near-invisible on parchment | No code. `wire2.py` already sets `#lg td{color:#3a2a17}`. Checked on a fresh build at day 40 (`qa/shots/ledger.png`): every label and value reads clearly. |
| #14 | Goals list ran past the book; Close pushed out | `uiqol.py` wraps the ledger table in `.tw` (max height min(56vh, 520px), scrolls inside). Close and the key line stay on the book. Checked: `uq-goals-scroll.png`. |
| #15 | Mason's yard location strip hidden under the right hint card | No new code. `wire2.py` widens the strip's side padding to `min(364px,28vw)`. A forced hint card could not be shown in the probe (no global handle to HINT), so this is checked by reading the padding, not by a shot with a card up. Open question for the reviewer: take one shot with a hint card up at tp 5. |
| #50 | 25 milestones written, state names unconfirmed | Root cause found: `MILE.snap()` read `agents`, `lots` and the rest with `eval` inside the module scope and saw nothing, so Goals said "1 of 25" at 32 people. The fix reads `window.__oort` and `window.*` first, then falls back to eval. `festivals` needed `window.__FS` (one-line expose on `const FS`). Verified on a day-40 build: pop, houses, built, seers, wardens, smithy, foundational, chest and treasuryRich all read live values. Windmill, granary, market, temple, quay, harvest, memorials and castle read false or 0 for this save, and the raw sources agree (no mill on, `BZ.open` 0, `FOUND.done` empty, no harvest yet). Castle: `CASTLE.state` only has `hist` here, so `castleStages` will never fire until its stage keys are confirmed. |
| #53 | Day length and build pace sliders exist; default fast | The sliders were already in Settings (Time and pace). `uiqol.py` makes the fresh-save build pace **Relaxed x0.5** (was Steady x1), in both the default and the reset. Day length stays **Standard (20 min)**. A saved choice still wins. **Day length does not change the engine day yet**: that is issue #5 (core, batch A), not this group. |
| #54 | Colour-blind assist, sound captions, read-aloud exist in access.js | Colour-blind assist (protan, deutan, tritan, greyscale) already exists. This group adds **subtitles for spoken lines**: when read-aloud speaks a line and Subtitles is on, the same text shows in the `#axcap` caption strip in curly quotes. Checked with `OORT.access.speak(...)`: caption shown. Reduced motion and text size already live in settings.js. |
| #55 | HUD showed no stock | The brass bar gains three chips: Bread, Stone (ashlar + rough), Timber (logs + beams). Bread goes amber "short" below 1.2 per person (the ledger's own rule). Stone and timber go amber "short" below `UQ_STONE_LOW = 20` and `UQ_TIMBER_LOW = 20` (guesses; tune). Checked day and dusk: `uq-hud-stock.png`, `uq-hud-dusk.png`. |

## Tunables for Forest

- `UQ_STONE_LOW`, `UQ_TIMBER_LOW` (20 each): the point where stone and timber read "short" on the HUD.
- Build pace default `1` (Relaxed x0.5) in `STG.o` (settings.js).

## Tests and checks

- `node modules/ledger.test.js`, `milestones.test.js`, `access.test.js`, `hints.test.js`: all pass (run on the module files, not the build).
- `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js`: all checks pass.
- Shots (qa/shots.config.js, five new `uq-*` spots): `uq-hud-stock`, `uq-goals-scroll`, `uq-settings`, `uq-hud-dusk`. All four were opened and judged. The spot for a hint card at the mason's yard was dropped (no handle to HINT from the shots tool).

## Not done here

- #5 (day length vs engine clock) is core's: the setting does not move the engine day yet.
- #15: no forced-hint shot; wire2 owns the strip padding.
- #50 castle: `CASTLE.state` stage keys still need confirming against castle.js.
