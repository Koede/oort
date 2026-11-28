// Headless tests for zpick.js (map picker) and the polygon zones it feeds. Run: node oort-game/modules/zpick.test.js
const P = require('./zpick.js'); const Z = require('./zones.js'); const fs = require('fs');
let fails = 0; const ok = (c, t) => { if (!c) { fails++; console.log('FAIL', t); } else console.log('ok  ', t); };
const src = fs.readFileSync(__dirname + '/zpick.js', 'utf8');
ok(!/Math\.random/.test(src), 'no Math.random in picker source');
ok(!/[—–]/.test(src), 'no em or en dashes in picker source');
ok(!/\bday\s*[:=<>]|\bdays?:\s*\d/.test(src), 'no day-number triggers in picker source');

// polygon zones
const tri = Z.makeZonePoly('farm-1', 'farm', [[0, 0], [30, 0], [0, 30]]);
ok(tri && tri.poly.length === 3 && tri.x1 === 30 && tri.z1 === 30, 'polygon zone keeps its bounding box');
ok(Z.inZone(tri, 5, 5) && !Z.inZone(tri, 25, 25), 'point in triangle inside, outside corner outside');
ok(Z.makeZonePoly('bad', 'farm', [[0, 0], [1, 1]]) === null, 'fewer than 3 corners is refused');
const sq = Z.makeZonePoly('sq', 'housing', [[0, 0], [20, 0], [20, 20], [0, 20]]);
ok(Z.inZone(sq, 10, 10) && !Z.inZone(sq, 21, 10), 'a square polygon behaves like a rectangle');
const plots = Z.layoutPlots(tri, 11, 6, { rad: 3 });
ok(plots.length >= 2 && plots.every(p => Z.inZone(tri, p.x, p.z)), 'plots in a polygon zone stay inside it: ' + plots.length);
const sv = Z.save({ zones: [tri], plots: [], orders: [], stake: null });
ok(Z.migrate(JSON.parse(JSON.stringify(sv))).zones[0].poly.length === 3, 'polygon zones survive save and migrate');
ok(Z.skylineLine({ stone: 4, whitewash: 3, timber: 2 }).indexOf('Mix') === 0, 'skyline line reads "Mix N%: ..."');

// pure step
const env = { W: 640, H: 420, grid: 2, inLand: (x, z) => Math.abs(x) < 150 && z > -200 && z < 0, solid: (x, z) => x > 40 && x < 50 && z > -35 && z < -25, slope: (x, z) => (x < -100 ? 9 : 1) };
let s = P.initial({ cx: 0, cz: -30, scale: 2 });
s = P.step(s, { type: 'open' }, env).state;
ok(s.open, 'open shows the map');
s = P.step(s, { type: 'click', x: 1.2, z: -29 }, env).state;
ok(s.draft.length === 1 && s.draft[0][0] === 2 && s.draft[0][1] === -28, 'click adds a snapped corner');
let r = P.step(s, { type: 'key', key: 'Enter' }, env);
ok(r.actions.length === 0 && r.state.draft.length === 1 && /at least 3/.test(r.state.msg), 'Enter with fewer than 3 corners does not close');
s = r.state;
for (const p of [[10, -10], [10, -2]]) s = P.step(s, { type: 'click', x: p[0], z: p[1] }, env).state;
r = P.step(s, { type: 'key', key: 'Enter' }, env);
ok(r.actions.length === 1 && r.actions[0].type === 'zone' && r.actions[0].zone.pts.length === 3, 'Enter closes a 3-corner zone and sends it');
ok(r.actions[0].zone.kind === 'housing' && r.state.draft.length === 0, 'the zone takes the current kind and the draft clears');
s = r.state;
s = P.step(s, { type: 'key', key: 'k' }, env).state;
ok(s.kind === 'trade', 'K cycles the zone kind');
s = P.step(s, { type: 'key', key: 'z' }, env).state;
ok(s.mode === 'stake', 'Z switches to stake mode');
const st1 = P.step(s, { type: 'click', x: 45, z: -30 }, env);
ok(st1.actions.length === 0 && /built/.test(st1.state.msg) || /something/.test(st1.state.msg), 'stake on built ground refused: ' + st1.state.msg);
const st2 = P.step(s, { type: 'click', x: 0, z: -10 }, env);
ok(st2.actions[0].type === 'stake' && st2.state.stake.x === 0, 'stake on open ground is planted and sent');
const st3 = P.step(s, { type: 'click', x: -120, z: -10 }, env);
ok(st3.actions.length === 0 && /steep/.test(st3.state.msg), 'steep ground refused');
const pull = P.step(st2.state, { type: 'key', key: 'Delete' }, env);
ok(pull.actions[0].type === 'stakePull' && pull.state.stake === null, 'Delete pulls the stake up');
ok(P.step(pull.state, { type: 'key', key: 'Delete' }, env).actions.length === 0, 'nothing to pull when no stake');
let z = P.step(s, { type: 'key', key: 'Escape' }, env);
ok(z.state.open === false && z.actions[0].type === 'close', 'Escape with no draft closes the map');
const t1 = P.step(P.initial(), { type: 'open' }, env).state;
const t2 = P.step(t1, { type: 'click', x: 0, z: -10 }, env).state;
const t3 = P.step(t2, { type: 'key', key: 'Escape' }, env);
ok(t3.state.draft.length === 0 && t3.state.open, 'Escape drops the draft first');
const cl = P.step(t3.state, { type: 'key', key: 'Escape' }, env);
ok(!cl.state.open && cl.actions[0].type === 'close', 'second Escape closes the map');
let v = P.step(s, { type: 'wheel', dir: -1 }, env).state;
ok(v.view.scale > s.view.scale, 'wheel up zooms in');
for (let i = 0; i < 40; i++) v = P.step(v, { type: 'wheel', dir: -1 }, env).state;
ok(v.view.scale <= 8, 'zoom is capped at 8 px per metre');
let pn = P.step(s, { type: 'dragStart', px: 100, py: 100 }, env).state;
pn = P.step(pn, { type: 'dragMove', px: 120, py: 100 }, env).state;
ok(Math.abs(pn.view.cx - (s.view.cx - 10)) < 1e-9, 'dragging right pans the map left in the world by px/scale');
ok(P.step(s, { type: 'key', key: 'ArrowRight' }, env).state.view.cx === s.view.cx + 10, 'arrow keys pan 10 m');

// DOM mount with a fake document
function fakeNode(tag) {
  const listeners = {};
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
  return { tag, children: [], attrs: {}, textContent: '', listeners, width: 0, height: 0,
    setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); return c; },
    addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); },
    emit(t, e) { (listeners[t] || []).forEach(f => f(e || {})); },
    getContext() { return ctx; }, getBoundingClientRect() { return { left: 0, top: 0 }; } };
}
const doc = { createElement: fakeNode, addEventListener(t, f) { (this.l = this.l || {})[t] = [f]; }, fire(t, e) { (this.l && this.l[t] || []).forEach(f => f(e)); } };
const host = fakeNode('div');
const got = [];
const envFns = { start: { cx: 0, cz: -30, scale: 2 }, inLand: env.inLand, solid: env.solid, slope: env.slope, steepMax: 2.6, zones: () => [] };
const m = P.mount(doc, host, a => got.push(a), envFns);
ok(host.children.length === 1 && host.children[0].attrs['aria-modal'] === 'true', 'panel mounts as a modal dialog');
const canvas = host.children[0].children[0];
canvas.emit('mousedown', { clientX: 320, clientY: 210 });
canvas.emit('mouseup', { clientX: 320, clientY: 210 });
ok(m.state.draft.length === 1 && m.state.draft[0][0] === 0 && m.state.draft[0][1] === -30, 'a mouse click at the view centre adds a snapped corner');
doc.fire('keydown', { key: 'Enter', preventDefault() {} });
ok(m.state.msg.indexOf('at least 3') >= 0, 'Enter key reaches the panel');
canvas.emit('mousedown', { clientX: 0, clientY: 0 });
canvas.emit('mousemove', { clientX: 30, clientY: 0 });
canvas.emit('mouseup', { clientX: 30, clientY: 0 });
ok(m.state.draft.length === 1, 'a drag does not add a corner');

console.log(fails ? fails + ' FAILED' : 'all checks pass');
process.exitCode = fails ? 1 : 0;
