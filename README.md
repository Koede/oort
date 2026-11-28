# Kingdom of Oort

Source for Kingdom of Oort, a walkable browser game (Three.js) about an ever-growing cliffside city.

## Layout

- `oort-game/`: game source: build script, engine modules, adoption glue, QA scripts and playtest notes
- `oort-engine/`: engine notes and adoption modules
- `oort-plan/`: plans, status notes and work briefs
- `oort-design/`: design documents
- `oort-world/`: world generation notes and data
- `oort-characters/`, `oort-dialogue/`, `oort-lore/`, `house/`: content sources
- `oort-assets/`: asset catalogue, licences and CC0 sources (licensed packs are not included)

## Not included

Licensed models, paid packs, unreleased asset packs, zip archives, uploads and built private game files are kept out of this repository by `.gitignore`. Only CC0 or original sources are published here.

## Building

See `oort-game/build.py`. The build inlines the modules into a single HTML file. Run `node qa/check.js` in `oort-game/` after a build.
