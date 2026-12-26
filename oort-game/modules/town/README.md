# Town kit: the rest of the building catalogue

One `TOWN.add(code, name, pop, shape, width, depth, look, use)` line per building, from `oort-design/buildings-and-bazaar.md`.
`rows1.js` homes, crafts, food; `rows2.js` trade, guilds, civic, faith, learning, wardens, storage; `rows3.js` the rest.

- Every building needs a use (`job`, `go`, `beds`, `give`, `boost`); `civiclife.test.js` checks it.
- `room` (tavern, work, study, shop, beds, shrine) gives it a walk-in interior. Only where people go in.
- Flat ground is the limit: a grown town holds about 90 of them, in an order set by the world seed.
- Terrain-spanning designs (stairs, bridges, lifts, aqueducts, tramway) stand as single structures. They do not join two places.
- Pictures: `node qa/town-preview.js`.
