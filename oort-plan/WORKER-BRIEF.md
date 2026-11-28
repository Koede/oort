# Worker brief (Kingdom of Oort leftovers sweep, 27 Nov 2026)

You are a worker. Finish your item completely (no "still open" lists; if something truly needs Forest, say so in one line and pick the recommended option meanwhile).

Rules
- Game lives in /mnt/project-files/oort-game/ (read HANDOFF.md top, ENGINE.md as needed, and two or three existing modules/*.ADOPT.md to copy the style). /mnt/project-files is a network mount: use trailing slashes, never search the whole folder, re-read shared files before editing.
- ONLY the core thread edits build.py and src/. You write your own file(s) in oort-game/modules/ plus a `<name>.ADOPT.md` (exact adoption steps, hooks, save sections, knobs, what you tested, what is not done). You may edit older module files only if they are listed as yours below.
- Seeded variation every game: derive from WORLD_SEED and positions, never from day numbers. No Math.random in sim state. Gentle failure by default.
- Shareable build must use original procedural models only; licensed pack models only behind the private-pack check the other modules use.
- Test headless with node (see existing *.test.js) and, where the module draws, a scratch build per oort-game/HANDOFF.md / REVIEW-R1-2026-11-27.md headless how-to. Fix what you find.
- Low token use: do not read whole big files; grep first.
- Finish with a short report: files written, tests run and results, adoption line for the core thread. Do not message the user.
