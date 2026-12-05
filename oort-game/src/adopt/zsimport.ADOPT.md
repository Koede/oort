# ADOPT note: zsimport (top-down simulator rules ported to the game), 4 Dec 2026

Adoption file: `src/adopt/zsimport.py` (runs after `pathing.py` and `wornpath.py`, hence the z name). Prefix `SIMP`, QA handle `window.__SIMP`.
Test: `OORT_ADOPT=./adopt python3 build.py` in a copy of the live `src/` (needs `pack.json`), then `node qa/check.js <built html>`.

## Ported (real behaviour changes versus the game)

1. **Fields are for farm work only.** A mask of the wheat plots (fence 10.4 x 8.4 m). Non-farmer routes pay 25x cost on field cells in the pathq A*, so they go round whenever a way exists (they may still cross if boxed in). Farmers route as before. No footstep wears a field cell: the `walk()` wrapper and the worn-path rut edges (`WPinc`) both skip it.
2. **Door spurs.** At each dawn, up to 3 finished buildings with no spur yet get one if their door is 5 to 45 m from the nearest worn path (not on a field, not solid): the game's own A* route from the door to that path is laid as real worn-path edges (`__wornpath.line`, tread 8). Once per building (`L.spur`), no day numbers, no RNG.

## Already in the game (nothing to port)

- Bridges and waterway rules: `waterguard.js` is what the sim copied (detour footbridges, river as wet mask).
- Castle: the sim runs the game's own `castle.js`, so its gates are identical.

## Not ported, needs Forest's call (decision card)

- Walk limits: ported on Forest's card (strict sim rules), see zsimport.py section 3.
- "Castle sooner": the game's gates are population and builders based; moving them is a design change.

## Castle gates (Forest's card, 4 Dec: about a fifth lower)
Lodge pop 300 to 240; C1 pop 360 to 290 and builders 40 to 32; C2 450 to 360; C3 500 to 400; C4 550 to 440; C5 650 to 520; C6 700 to 560. Wardens, stone, surplus and wall gates unchanged. No day numbers.
