# ADOPT: newcomer (first hour, legibility, layout)

One module: `src/adopt/newcomer.py` (named so it sorts after `goals.py`; it needs the Goals page text that `goals.py` leaves in place, and touches none of the strings `goals.py`, `zones.py` or `uiqol.py` replace). It inlines one IIFE before the last `// ---------- seed the city ----------` marker. Only `window.FH` is global. No sim state, no money, no rnd() stream and no day number is read or written.

Test: `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js kingdom-of-oort.html` (compile, smoke, frame loop, save resume all pass; the lint step currently fails on `e4-tsave.js:21` in the shared src, which this module does not touch).

## Source edits (rep, each must match)
| Anchor | Change | Issue |
|---|---|---|
| naming.js `if(e.code!=='KeyN'\|\|e.ctrlKey` | naming needs Shift+N; plain N reaches qol.js (Needs overlay) | #108 |
| ledger.js footer `· G plants the stake outdoors` | now says G sets a snare, N shows needs, Shift+N names | #108 |
| ledger.js `'The seers have not spoken.'` | no longer contradicts the brass bar | #114 |
| settings.js open focus `f.focus()` | focus the panel, not the first button (no cyan ring beside the brass one) | #111 #160 |
| settings.js `Brisk (8 min)` | `Short (8 min)` (Brisk was also a build pace) | #161 |
| carts.js `g.position.set(s.x,+y\|\|0,s.z)` | carts stand 3.4 m, 1.6 m beside their stop; the one at the spawn sat under the camera | #113 |
| goals.py `g.done?g.text:''` | Not-yet rows show what they need (`FH.need`) | #107 |

## What the IIFE does
- CSS (one `<style id=fhcss>`): speech panel, bark, tag and toasts are ink on parchment in every mode with `!important` fallbacks; high contrast is white on black for speech, toasts, dialogs and the goal card (#129, #169). Name box and other small dialogs get readable buttons and a light field (#111). Settings shows the selected choice as a filled brass button with a tick (#111). Title: dim wall, four starts open, HUD hidden until the game starts, Enter button sticky at the bottom (#112, #159).
- Layout, 250 ms tick plus resize: the HUD, controls, goal card and toasts never overlap. The controls drop under the HUD when they would touch it; max widths follow the text-size zoom so nothing is pushed off screen at 250% (#109, #169). Toasts moved from bottom right to bottom left (top left under the goal card when narrow or zoomed; bottom right while the H panel is open) so they never cover the E prompt.
- Key help: the H panel now shows a Keys block built from the live bindings (Settings remaps are honoured) plus what drips, shells and rings are (#108, #114). The hidden `#keys` line stays hidden.
- First-hour guidance (the "gentle" option, pending Forest's card): one parchment "Next" line under the HUD: talk to Selvari, follow the tour, open the Ledger, then a closing line that fades after 22 s. Reads Selvari's mode (`opw`, then `follow`), never a day number. Skipped on a resumed save. J with no quest running repeats it as a toast (#107).
- Hints: one at a time in teaching order (walk, look, use, toast, time, ...), 16 s gap, at most 2 toasts at once (#110).
- Title: "Your city continues from day N" with a "Start a new city instead" button when a save will resume (#112).
- Controls: digits typed in a text field no longer travel; losing window focus clears held keys (#143, #144).
- Minimap: moved bottom right (clear of the HUD), now shows ground, steep cliff, footpaths, houses and sites, numbered travel stops, Selvari, N and a facing arrow. Redrawn twice a second; draws after the module's own frame hook (`order:90`) (#166).

## Not done here
Audio and volume (#136, #165), Selvari model (#168), day 4 plaza (#167), Selvari's first line wording (#114, in dialogue.json, owned by the writing fix), easy-read font file (#161), Esc/pause menu (#145), the 5.6 s start freeze and 404 noise (#115, #125, performance).
