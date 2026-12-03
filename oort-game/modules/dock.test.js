// dock.test.js: the Tidewrack dock network is one connected walkable network (run: node dock.test.js)
// Geometry copied from shantytown.js (TW_PLOTS, the boardwalk stubs), pierworks.js (pad, pier root) and src/adopt/dock.py (the bay).
// If those numbers change, update them here: the test is meant to fail when a join is lost.
const assert = require('assert');
const TW_PLOTS = [];
for (let i = 0; i < 10; i++) TW_PLOTS.push({ id: 'W' + i, x: -10.5 - i * 2.1, z: i % 2 ? 11.2 : 15.4, w: 2.6, d: 2.4 });
for (let i = 0; i < 8; i++) TW_PLOTS.push({ id: 'E' + i, x: 14.5 + i * 2.2, z: i % 2 ? 11.2 : 15.4, w: 2.6, d: 2.4 });

const LANE = { z0: 12.2, z1: 13.8 };                       // boardwalk and bay lane (z 13, 1.6 m)
const decks = {
  pad:        { x0: -10, x1: 10, z0: 8, z1: 22 },           // Quay pad (pierworks staticRects), top -11
  pierRoot:   { x0: -1.5, x1: 1.5, z0: 22, z1: 34 },         // existing pier, attached at the pad's south edge
  westStub:   { x0: -30, x1: -8, ...LANE },                  // shantytown.js twBoardwalk, west
  eastStub:   { x0: 12.6, x1: 31, ...LANE },                 // shantytown.js twBoardwalk, east
  bay:        { x0: 9.6, x1: 12.8, ...LANE },                // src/adopt/dock.py
};

const touch = (a, b, m = 0.05) => a.x0 <= b.x1 + m && a.x1 >= b.x0 - m && a.z0 <= b.z1 + m && a.z1 >= b.z0 - m;

// connected components over touching decks
function components(names) {
  const seen = new Set(), comps = [];
  for (const n of names) {
    if (seen.has(n)) continue;
    const comp = [], stack = [n];
    seen.add(n);
    while (stack.length) {
      const cur = stack.pop(); comp.push(cur);
      for (const m of names) if (!seen.has(m) && touch(decks[cur], decks[m])) { seen.add(m); stack.push(m); }
    }
    comps.push(comp.sort());
  }
  return comps;
}

const dist = (p, r) => {
  const dx = Math.max(r.x0 - p.x1, 0, p.x0 - r.x1), dz = Math.max(r.z0 - p.z1, 0, p.z0 - r.z1);
  return Math.hypot(dx, dz);
};
const footprint = p => ({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2 });

let pass = 0;
const ok = (fn, name) => { fn(); pass++; console.log('ok - ' + name); };

ok(() => {
  const comps = components(Object.keys(decks));
  assert.strictEqual(comps.length, 1, 'one dock network, got: ' + JSON.stringify(comps));
}, 'every deck (pad, pier root, both boardwalk stubs, bay) is one connected network');

ok(() => {
  // the old layout had the east stub detached: confirm the test would catch it
  const without = Object.keys(decks).filter(n => n !== 'bay');
  assert.ok(components(without).length > 1, 'without the bay the east stub is cut off');
}, 'the bay is what joins the east stub (without it the network splits)');

ok(() => {
  const dangling = TW_PLOTS.filter(p => {
    const f = footprint(p);
    return Math.min(...Object.keys(decks).map(n => dist(f, decks[n]))) > 1.0;
  });
  assert.deepStrictEqual(dangling.map(p => p.id), [], 'shacks floating away from a deck: ' + dangling.map(p => p.id));
}, 'every shack plot stands within 1 m of a deck');

ok(() => {
  // a resident walking the lane from the far east stub must reach the pad and the pier without a gap of water
  const east = decks.eastStub, pad = decks.pad;
  assert.ok(touch(east, decks.bay) && touch(decks.bay, pad), 'east stub -> bay -> pad');
  assert.ok(touch(pad, decks.pierRoot), 'pad -> pier root');
}, 'walkable path from the east stub to the pier runs over decks only');

console.log(pass + ' checks passed');
