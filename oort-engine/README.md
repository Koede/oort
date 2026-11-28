# oort-engine

Engine layer for Kingdom of Oort. Plan and contract: /mnt/project-files/oort-game/ENGINE.md. Owned by the game engine thread; the game code thread inlines `dist/oort-engine.js` and adopts steps from the ADOPT-*.md notes.

- Build: `npm i esbuild` once, then `node build.mjs` (or `ESBUILD=/path/to/esbuild node build.mjs`).
- Test: `node --test test/e1.test.js test/bundle.test.js`.
- Rules: sim modules never import Three.js; no Math.random in the sim; no silent caps; hooks, not string patches.
