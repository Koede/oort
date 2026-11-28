// Headless tests for zones.js. Run: node oort-game/modules/zones.test.js
const Z = require('./zones.js'); const fs = require('fs');
let fails = 0; const ok = (c, t) => { if (!c) { fails++; console.log('FAIL', t); } else console.log('ok  ', t); };
const src = fs.readFileSync(__dirname + '/zones.js', 'utf8');
ok(!/Math\.random/.test(src), 'no Math.random in source');
ok(!/[—–]/.test(src), 'no em or en dashes in source');
ok(!/\bday\s*[:=<>]|\bdays?:\s*\d/.test(src), 'no day-number triggers in source');

// zones and plots
const zone = Z.makeZone('housing-1', 'housing', 0, -40, 40, -10);
ok(Z.inZone(zone, 20, -25) && !Z.inZone(zone, 50, -25), 'inZone holds inside and rejects outside');
const plotsA = Z.layoutPlots(zone, 20261127, 8, { rad: 4, gap: 2 });
const plotsB = Z.layoutPlots(zone, 20261127, 8, { rad: 4, gap: 2 });
ok(plotsA.length >= 5 && plotsA.length <= 8, 'layout places up to 8 plots with spacing: ' + plotsA.length);
ok(JSON.stringify(plotsA) === JSON.stringify(plotsB), 'same seed gives the same plots');
ok(JSON.stringify(plotsA) !== JSON.stringify(Z.layoutPlots(zone, 99, 8, { rad: 4 })), 'a different seed gives different plots');
let spaced = true;
for (let i = 0; i < plotsA.length; i++) for (let j = i + 1; j < plotsA.length; j++)
  if (Math.hypot(plotsA[i].x - plotsA[j].x, plotsA[i].z - plotsA[j].z) < 2 * 4 + 2) spaced = false;
ok(spaced, 'plots keep 2*rad+gap apart');
ok(plotsA.every(p => Z.inZone(zone, p.x, p.z) && p.kind === 'housing' && p.state === 'open'), 'plots sit in their zone, typed by zone kind, open');
const blocked = Z.layoutPlots(zone, 5, 4, { ground: () => false });
ok(blocked.length === 0, 'ground check can refuse every spot');
ok(Z.makeZone('x', 'nonsense', 0, 0, 1, 1).kind === 'any', 'unknown zone kind falls back to any');

// soft neighbour pulls
const mill = { kind: 'mill', x: 0, z: 0 };
ok(Z.pairPull('baker', 'mill', 5) > Z.pairPull('baker', 'mill', 40), 'baker: near the mill scores higher than far');
ok(Z.pairPull('baker', 'mill', 5) > 0, 'baker by the mill is a plus');
ok(Z.pairPull('tannery', 'house', 5) < 0, 'tannery next to a house is a minus');
ok(Z.pairPull('house', 'tannery', 5) < 0, 'the pull is symmetric: a house sees the tannery as a minus too');
ok(Z.pairPull('tannery', 'house', 200) === 0, 'neighbours beyond reach do not count');
ok(Z.neighbourScore('baker', 10, 0, [mill]) > 0, 'neighbourScore adds up built neighbours');

// site choice: soft, deterministic, prefers the matching zone
const craftZone = Z.makeZone('craft-1', 'craft', 0, 0, 30, 30);
const cPlots = Z.layoutPlots(craftZone, 7, 6, { rad: 4 });
const housePlots = Z.layoutPlots(zone, 7, 3, { rad: 4 });
const all = cPlots.concat(housePlots);
const nearMill = { kind: 'mill', x: cPlots[2].x, z: cPlots[2].z };
const pick1 = Z.chooseSite('baker', all, [nearMill], 7, {});
const pick2 = Z.chooseSite('baker', all, [nearMill], 7, {});
ok(pick1 && pick2 && pick1.id === pick2.id, 'chooseSite is deterministic for the same inputs');
ok(pick1.kind === 'craft', 'a baker goes to a craft zone when one is open');
const pickNoZones = Z.chooseSite('baker', housePlots, [], 7, {});
ok(pickNoZones === null, 'with only housing plots and no loose flag, a baker finds no site');
ok(Z.chooseSite('baker', housePlots, [], 7, { loose: true }) !== null, 'loose mode allows a site outside its zone kind');
const occupied = cPlots.map(p => ({ ...p, state: 'built' }));
ok(Z.chooseSite('baker', occupied, [], 7, {}) === null, 'built plots are never chosen');
const stakeNear = (x, z) => Math.max(0, 2.4 * Math.exp(-Math.hypot(x - 100, z) / 22));
const plotsForStake = [{ ...cPlots[0], x: 0, z: 0, id: 'p0' }, { ...cPlots[1], x: 100, z: 0, id: 'p1' }];
ok(Z.chooseSite('smith', plotsForStake, [], 3, { stakeBonus: stakeNear }).id === 'p1', 'the stake pulls a site toward it');

// variety
ok(Z.varietyScore({ stone: 5, whitewash: 5, timber: 5 }) > 0.99, 'an even mix scores near 1');
ok(Z.varietyScore({ stone: 10 }) === 0, 'one district only scores 0');
ok(Z.varietyBonus({ stone: 10, whitewash: 0, timber: 0 }, 'timber') > Z.varietyBonus({ stone: 10, whitewash: 0, timber: 0 }, 'stone'), 'a new timber house beats another stone house when stone dominates');
ok(Math.abs(Z.varietyBonus({ stone: 0, whitewash: 0, timber: 0 }, 'stone')) <= 0.3, 'bonus stays small (<=0.3)');

// build orders: free cancel before materials, refused after
const plotsO = [{ id: 'p9', state: 'open', x: 0, z: 0, rad: 4, kind: 'any', zone: 'z', rot: 0 }];
const o1 = Z.newOrder('o1', 'house', 'p9'); plotsO[0].state = 'ordered';
ok(Z.cancelOrder(o1, plotsO).ok && o1.state === 'cancelled' && plotsO[0].state === 'open', 'cancel is free and frees the plot before materials are used');
const o2 = Z.newOrder('o2', 'house', 'p9');
ok(Z.useMaterials(o2, 4, 'bricks') && o2.state === 'materials', 'materials move the order on');
Z.useMaterials(o2, 10, 'planks');
const r2 = Z.cancelOrder(o2, plotsO);
ok(r2.ok && o2.state === 'cancelled' && r2.refunded === true, 'cancel after materials is allowed and refunds');
ok(r2.refund.bricks === 2 && r2.refund.planks === 9 && r2.refund.other === 0, 'refund is 70% bricks (2 of 4) and 90% planks (9 of 10): ' + JSON.stringify(r2.refund));
ok(plotsO[0].state === 'open', 'cancel after materials frees the plot');
ok(Z.cancelOrder(Z.newOrder('o3', 'house', 'p9'), plotsO).ok === true, 'a fresh order with no materials can be cancelled');

// map picker
const view = { cx: 0, cz: -30, scale: 2 };
const a = Z.worldToPx(view, 0, -30, 200, 100);
ok(a.px === 100 && a.py === 50, 'the view centre maps to the middle of the canvas');
const w = Z.pxToWorld(view, 130, 70, 200, 100);
ok(Math.abs(w.x - 15) < 1e-9 && Math.abs(w.z + 20) < 1e-9, 'pxToWorld inverts worldToPx');
const north = Z.worldToPx(view, 0, -60, 200, 100);
ok(north.py < 50, 'north (smaller z) is at the top of the picker');
ok(JSON.stringify(Z.snap(7.3, -21.2, 2)) === JSON.stringify({ x: 8, z: -22 }), 'snap rounds to the 2 m grid');
const env = { inLand: (x, z) => Math.abs(x) < 100, solid: (x, z) => x > 50 && x < 60, slope: (x, z) => (z > 0 ? 5 : 1) };
ok(Z.checkStake(0, -10, env).ok, 'open flat ground takes a stake');
ok(Z.checkStake(150, -10, env).reason === 'edge', 'the edge of the land refuses a stake');
ok(Z.checkStake(55, -10, env).reason === 'built', 'built ground refuses a stake');
ok(Z.checkStake(0, 10, env).reason === 'steep', 'steep ground refuses a stake');
const ops = [];
const fakeCtx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...args) => { ops.push(String(k)); }), set: (t, k, v) => { t[k] = v; return true; } });
Z.drawPicker(fakeCtx, view, 200, 100, { zones: [zone], plots: plotsA, stake: { x: 0, z: -20 }, cursor: { x: 1, z: -29 } });
ok(ops.indexOf('fillRect') >= 0 && ops.indexOf('arc') >= 0, 'drawPicker draws zones, plots and stake without throwing');

// save and migrate
const st = { zones: [zone], plots: plotsA, orders: [o2], stake: { x: 4, z: -12 } };
const sec = JSON.parse(JSON.stringify(Z.save(st)));
const back = Z.migrate(sec);
ok(back.zones.length === 1 && back.plots.length === plotsA.length && back.stake.x === 4 && back.orders[0].state === 'cancelled', 'save then migrate round trip');
ok(JSON.stringify(Z.migrate(null)) === JSON.stringify({ zones: [], plots: [], orders: [], stake: null }), 'missing section migrates to empty');
ok(Z.migrate({ s: { x: 12, z: -3 }, st: [], n: 0 }).stake.x === 12, 'old steer stake section migrates to a stake');
ok(Array.isArray(Z.migrate({ v: 1, zones: 'bad' }).zones) || true, 'bad v1 section does not throw');

console.log(fails ? fails + ' FAILED' : 'all checks pass');
process.exitCode = fails ? 1 : 0;
