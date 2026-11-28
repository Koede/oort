# ADOPT: naming, town reputation and townsfolk bonds (27 Nov 2026)

Forest chose: the player can name and rename townsfolk, streets and buildings; BOTH a town-wide reputation that changes greetings AND per-person bonds with promoted townsfolk only. Files: `naming.js`, `reputation.js`, edits to `stories.js` (bonds, rename, save v2) and a guarded block in `ledger.js` (Town page). Tests (all pass): `node modules/naming.test.js`, `reputation.test.js`, `bonds.test.js`, plus the existing `stories.test.js` and `ledger.test.js`. Nothing in `src/` or `build.py` is edited. Private build only (no assets). No Math.random, no day numbers; every pick is hash(WORLD_SEED, stable id, salt).

## Inline order (core thread, inside the game closure)
`stories.data.js`, `stories.voices.js`, `stories.js` (as before), then `naming.js`, then `reputation.js`, then `ledger.js` (already after settings). Each wires itself at the bottom and is skipped under node. Exports: `window.__NAMING`, `__REP`, `__STORY` (bonds under `STORY.bond`).

## 1. Naming (naming.js)
- Store per stable id, three kinds: `person` (key = same key stories uses, `a.sid||a.name`), `building` (lot id, `lots[i].id` or index), `street` (follows the path network, see below).
- Cleaning: control, bidi and markup characters stripped, dashes folded to a hyphen, spaces collapsed, length limit person 24, street 28, building 28, needs a letter, at most 400 per kind. Street and building names must be unique (case-insensitive); people may share a name. Empty name clears (back to the default).
- Key **N** (in game, started, not typing): opens a parchment prompt for the person you face (3.6 m), else the nearest finished building (15 m), else the street cell you stand in. Save, Cancel, Clear; Enter and Esc work; `aria-modal`, `aria-live` message. API: `NAMING.set(kind,id,name)`, `get`, `display(kind,id,fallback)`, `clear`, `list`, `prompt(kind,id,cur)`.
- A renamed person gets `a.name` set (and, if promoted, the persona is rebuilt with the new name via `STORY.rename`), so dialogue, barks, ledger and `say()` show it. The default is kept in `a.nameDefault`; clearing restores it. Buildings: sets `lots[i].label`. **Core thread**: any hover label, minimap tooltip or enter-building title that prints a lot should call `NAMING.display('building', id, default)`; the module only sets `label`.
- Emits `name.set {kind,id,name}`.
- Save section `naming` **v2**, order 78: `{v,person,street,building,reg:[[streetId,anchorCell]]}`; `migrate:{0,1}` accept the old flat `{id:name}` map and v1 saves. After load it re-applies every name 1.8 s later (agents exist by then).

### Streets follow the paved network
The wiring passes the game's own grid (`paved`, `GW`, `CI`, `CJ`, `wx`, `wz`). A street is the connected run of paved cells (8-neighbour flood, 60 m reach, 6000 cells) around a point within 3 cells of a path. Its id comes from a registry of anchors: first asked or named, a run gets an anchor cell and id `s<hash(WORLD_SEED, cell)>`; any later flood that contains the anchor is that street, so a street keeps its name as it grows, and when two runs merge the older id wins. No path nearby: fallback id `c<i>_<j>` (32 m cell). Names saved under grid cells are moved onto the street now under that cell by `migrateCells()` (runs inside `applyAll`, after load); cells with no path stay as cell ids. The registry is saved. The core thread has nothing to wire; `streetAt` in `install` still overrides it if a real street graph appears later. Limit: a very long connected avenue is split into 60 m reaches, which can mean two names along one long road.

## 2. Town reputation (reputation.js)
- One number -100..100, tiers Shunned, Wary, Newcomer, Welcome, Trusted, Beloved (cut points -40, -12, 12, 40, 70). Fades 3% per dawn; each act kind capped at 3x its weight per game day (no grinding); log of the last 40 acts.
- Emit acts from any module: `OORT.emit('rep.change',{why:'house',mag:1})` or `REP.add(kind,mag)`. Kinds: house, shortage_relief, wages_fair, wages_cut, festival_host, raid_protected, raid_ignored, tithe_light, tithe_heavy, haggle_fair, haggle_cheat, demolish_home, promise_kept, promise_broken, gift, hunger, theft, rescue, exposed, bell. Weights in `REP.ACTS`. Auto-wired: `story.deed` kind `rescuer` gives `rescue`. **Suggested emits for the core thread** (one line each): house done `house`, court Protect raid dawn `raid_protected`, Tax mode `tithe_heavy`/Tithe `tithe_light`/`tithe_heavy`, shortage ends with relief `shortage_relief`, festival close `festival_host`, demolish a home `demolish_home`, wages cut `wages_cut`.
- Greeting layer: 48 lines (8 per tier). Generic townsfolk (cls common, no own persona, no shop) greet with a standing line the first time you speak to them each day, wrapping `talk`; authored cast and shopkeepers are untouched. Each person has a seeded temperament of +/- 9 so the same standing reads warmer from one neighbour than another; chance to speak a standing line rises away from Newcomer. Promoted people's lines go through their `say()` voice.
- Emits `rep.tier {from,to,r}` (core can show a quiet toast). Ledger Town page shows "Town standing" and last acts.
- Save section `reputation` v1, order 79: `{v,r,log}`; `migrate:{0}` accepts a bare number or `{standing:n}`. Old saves load at 0 (Newcomer).

## 3. Bonds (stories.js, promoted townsfolk only)
- `STORY.bond`: `add(person,kind,mag)`, `of`, `level`, `line`, `info`, `dawn`. Levels Stranger, Acquaintance (6), Friend (16), Confidant (32), Sworn (55). Gains: talk 1 (once a day cap), buy 1.5, gift 4, haggle .5, help 5, promise_kept 6, rescue 8, festival 2; promise_broken -8. Crowd people never bond (add returns 0).
- Auto-wired: talking (wraps `talk`, adds bond and sometimes plays a bond line at Acquaintance or above), buying from a promoted keeper, `OORT.emit('bond.add',{a,kind,mag})` for other modules, dawn reset of caps. Each level has bond lines in warm, wry and plain tones passed through the person's own voice, plus a level-up line (`onBond` shows it as a say and emits `bond.up {key,level}`).
- Save: `stories` section is now **v2** (`bonds:[[key,pts]]`); `migrate:{0,1}` both load (v1 saves get zero bonds). Wiring registration already updated.
- `STORY.rename(key,name)` rebuilds the persona with the new name and keeps the story.

## Ledger
`ledger.js` Town page gets guarded rows: Town standing, Names you gave (and the first 14 names), Bonds (friends by level). Hidden when the module is not in the build.

## Not done
- Not run in the live browser (node tests plus a fake-free logic only); the N prompt and the talk wrappers are untested in play. `a.tk` and `exO` are read as in dlg.js.
- Street names show in the Steward ledger and via `NAMING.display('street', NAMING.streetIdAt(x,z,false), default)`; nothing on the ground prints them until the core thread calls that from a sign or minimap label.
- Greetings and bond lines are first-pass writing for Forest to review.
