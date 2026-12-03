# ADOPT: Shrine (modules/shrine.js, issue #52)

3 Dec 2026, issue #52. One of four new building modules, wired by `src/adopt/bldtypes.py`. No edits to `src/` or `build.py`.

## What it is
A quiet wayside shrine. The Still Pool (25, -24.5) is already a place to sit by water, so this one is different on purpose: a roofed stone house with a bronze bell, a forecourt with two stone lanterns and an offering bowl, and a ribbon gate. It is kept 26 m or more from the Still Pool and 14 m or more from any house.

## Lot (seeded, organic)
Same chooser (`hash(WORLD_SEED, 'shrine', i)`, 700 candidates, 28 to 78 m round the plaza, dry, clear, reachable by A*). Scored for a bit of height over the ground around, a footpath about 9 m off but not on it, distance from houses, and a short walk from the plaza. The door faces the nearest footpath, else the plaza.

## Exterior
Chapel 5.2 by 6.2 m on a low stone plinth and two flagstone and cobble terraces, stone walls with quoins and a blue-grey band, a two-tier hipped teal roof with a bronze finial, an arched door, a small bell porch (the bell swings when rung), narrow lit side windows, two stone lanterns that glow at night, a pedestal with a bronze offering bowl, a timber ribbon gate with five cloth strips that sway with the wind (`GN.wind`), a flagstone path. Merged by material, with the ribbons and bell kept separate for animation. No shadow maps.

## Interior
Pseudo lot through `window.__ENLOTS` (`biz:'shrine'`), laid out as a `temple` room. Checked: enter and leave.

## Economy (money only through pay())
- Opens at population 16 and a Chest of 5 days of payroll plus 50 dr (the Crown pays the Mason's Yard till for cut stone). No keeper, no wage.
- Alms box: `EC.till['btshrine']` (counted by `ecSum`). Each dawn each townsperson holding 6 dr or more has a seeded 7 percent chance to leave 1 dr (agent to box). The box pays 1 dr of lamp oil to the Chest, then hands up to 2 dr each to the 3 poorest townsfolk (under 12 dr; ties broken by seeded hash). So the shrine keeps nothing for itself.
- Player: E at the bowl leaves 1 dr in the alms box (purse to box); E at the bell rings it (free, seeded line of text, no coin).

## Ledger line
"The Quiet Bell: 5 offerings (5 dr), 2 dr given on to the poor." through `OORT.cause.log({sys:'bldtypes', kind:'shrine'})`.

## Save
Section `btshrine` (order 73, version 1): site, open, name, stats, owed, lastDay.

## Wiring
Nothing to edit. Glue registers the dawn hook (order 69), save, two E acts (bowl, bell), interiors hook. QA only: `__BT.qaOpen()`.

## Not done
- Offerings have no effect on mood, divination or the Seers (the divine modules are not wired to it).
- No keeper: the interior shows the nearest townsperson.

## Spacing (45 m)
No two of the four new sites (workshop, inn, shrine, market) may be closer than 45 m. `choose` skips any candidate within 45 m of an entry in the shared list `window.BT_SITES` ({x,z}, created if missing). `pickSite` registers the chosen site once (one entry per module); `load` registers a resumed site, and `reset` removes the entry. Order matters: picks are made in glue order (workshop, inn, shrine, market via `placeAll`), so later modules avoid earlier ones; the order is fixed and the result stays deterministic for a seed. On resume, loaded sites register first, then any missing site is picked.
