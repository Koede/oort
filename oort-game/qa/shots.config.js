// Screenshot spots for qa/shots.js. Add a spot by adding one object to `spots`; keep ids short, unique, kebab-case.
// Every field except id and title is optional:
//   id, title   file name (qa/shots/<id>.png) and caption on the contact sheet
//   days        game day the shot is taken on. Time only moves forward, so the run sorts spots by day.
//               Default: `days` below.
//   hour        hour of day (0 to 24) for the shot. Default: `hour` below. Night shots are dark, so the default is midday.
//   tp          index into the game's TP list: 0 your house, 1 the plaza, 2 Shelf Row, 3 Murmur cave,
//               4 crown of the hill, 5 the mason's yard, 6 the wheat fields
//   at          where to stand: {x,z} ground point, or {lot:'name part', dx, dz} offset from a lot
//               (lot matched by part of its name, e.g. 'Verdigar')
//   look        what to face: [x,z] ground point, [x,y,z] point, or {lot:'name part'}. Overrides yaw/pitch.
//   yaw, pitch  radians, used when there is no `look`
//   keys        key codes pressed in order after positioning, e.g. ['KeyL'] opens the ledger, ['KeyY'] zones
//   click       Playwright selector clicked after the keys (e.g. a ledger tab). Not found = status 'missing'.
//   js          JS source run in the page before the shot (errors are recorded, the shot still runs)
//   wait        ms to settle before shooting (default 600)
// A spot whose feature is not in the build yet still gets a shot, with status 'missing' in manifest.json,
// so the reviewer sees what is there now.
module.exports = {
  seed: 20261126,          // Math.random is seeded with this so shots repeat. The world seed is the game's own default.
  days: 40,                // default game day for spots without `days`
  hour: 13,                // default hour of day (13 = early afternoon)
  viewport: { width: 1280, height: 720 },
  spots: [
    { id: 'green-day4', title: 'The Green on day 4, from the south spoke', days: 4, hour: 14, at: { x: 0, z: -40 }, look: [0, 1.5, -66], wait: 1500 },
    { id: 'green-side', title: 'The Green, from the east, benches and planters', days: 4, hour: 15, at: { x: 22, z: -58 }, look: [-4, 1, -68], wait: 1500 },
    { id: 'green-birds', title: 'The Green, pigeons by the basin', days: 4, hour: 12, at: { x: 5, z: -56 }, look: [-3, .4, -66], wait: 1500 },
    { id: 'green-dusk', title: 'The Green at dusk, lamps lit', days: 4, hour: 19.6, at: { x: 0, z: -42 }, look: [0, 1.5, -66], wait: 1500 },
    { id: 'selvari-near', title: 'Selvari near (4 m)', days: 1, hour: 11, at: { x: 11.5, z: -3.6 }, look: [10, 1.3, -7], wait: 1200 },
    { id: 'selvari-far', title: 'Selvari far (about 55 m)', days: 1, hour: 11, at: { x: 52, z: -10 }, look: [10, 1.3, -7], wait: 1200 },
    // Hanging Streets batch 1 (balconies): finish two now if the town has none yet, then look from the Floor and from a deck
    { id: 'house-start', title: 'Your house at the start', days: 1, tp: 0, look: [11.5, -20] },
    { id: 'plaza', title: 'The plaza', tp: 1, look: [29, -18] },
    { id: 'cliff-terrace', title: 'A cliff terrace above the town', at: { x: -6, z: -70 }, look: [-6, -40] },
    { id: 'hill-crown', title: 'The crown of the hill, looking down', tp: 4, look: [-5, -40] },
    // lot names are NOT stable across runs, so these use fixed coordinates (a house and a workshop from one run)
    { id: 'footpath-house', title: 'A house beside a footpath', at: { x: -31, z: -30 }, look: [-31, -37] },
    { id: 'house-additions', title: 'Houses with additions, workshop', at: { x: 14, z: -26 }, look: [14, -35] },
    { id: 'shantytown-piers', title: 'Shantytown on the piers (placeholder spot until piers land)', at: { x: 44, z: -40 }, look: [30, -30] },
    { id: 'ledger', title: 'Ledger (money panel, key L)', tp: 0, keys: ['KeyL'] },
    // Steward's Ledger opens on L (modules/ledger.js); its 6th page, Goals, is key 6 (goals.py: "Keys: 1 to 6")
    { id: 'goals-tab', title: "Steward's Ledger, Goals page", tp: 0, keys: ['KeyL', 'Digit6'], wait: 800 },
    { id: 'zones-picker', title: 'Zones picker (key Y)', tp: 1, keys: ['KeyY'], wait: 800 },
    { id: 'mason-yard', title: "The mason's yard", tp: 5 },
    // uiqol group (#14, #50, #53, #54, #55): HUD stock chips, Goals scroll, Settings pace default, hint card at the mason's yard, dusk HUD
    { id: 'uq-hud-stock', title: 'HUD brass bar: bread, stone, timber', tp: 1, wait: 1200 },
    { id: 'uq-goals-scroll', title: "Ledger Goals page: list scrolls, Close stays on the book", tp: 0, keys: ['KeyL', 'Digit6'], wait: 900 },
    { id: 'uq-settings', title: 'Settings: day length and build pace (slow default)', tp: 0, keys: ['KeyO'], wait: 900 },
    { id: 'uq-hud-dusk', title: 'HUD brass bar at dusk', tp: 1, hour: 19.5, wait: 1200 },
    { id: 'wheat-fields', title: 'The wheat fields', tp: 6 },
    { id: 'selvari-front', title: 'Selvari, close, front (#32)', at: { x: 9.6, z: -4.2 }, look: [9.6, 1.5, -7.2], wait: 900 },
    { id: 'selvari-side', title: 'Selvari, close, side (#32)', at: { x: 6.2, z: -7.2 }, look: [9.6, 1.5, -7.2], wait: 900 },
    { id: 'selvari-back', title: 'Selvari, close, back (#32)', at: { x: 9.6, z: -10.6 }, look: [9.6, 1.5, -7.2], wait: 900 },
    { id: 'selvari-dusk', title: 'Selvari at dusk (#32)', at: { x: 9.6, z: -4.2 }, look: [9.6, 1.5, -7.2], hour: 19, wait: 900 },
    { id: 'queen-front', js: "const q=__oort.agents.find(a=>a.cls==='queen');if(q){q.tx=q.x=8;q.tz=q.z=-58;q.mv=0}",  title: 'Queen Ysmeine, close, front (#32)', at: { x: 8, z: -54.4 }, look: [8, 1.8, -58], wait: 900 },
    { id: 'queen-side', js: "const q=__oort.agents.find(a=>a.cls==='queen');if(q){q.tx=q.x=8;q.tz=q.z=-58;q.mv=0}",  title: 'Queen Ysmeine, close, side (#32)', at: { x: 4.4, z: -58 }, look: [8, 1.8, -58], wait: 900 },
    { id: 'queen-dusk', js: "const q=__oort.agents.find(a=>a.cls==='queen');if(q){q.tx=q.x=8;q.tz=q.z=-58;q.mv=0}",  title: 'Queen Ysmeine at dusk (#32)', at: { x: 8, z: -54.4 }, look: [8, 1.8, -58], hour: 19, wait: 900 }
  ]
};
