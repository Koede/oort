// Map picker panel (Forest, 27 Nov 2026): mark zones (polygons) and plant the Founder's Stake from a map, not compass offsets.
// Split in two so it is testable: `ZPICK.step(state, event, env)` is pure (keys, mouse, wheel in; new state and actions out),
// and `ZPICK.mount(doc, host, onAction)` builds the panel and feeds events into step(). No unseeded randomness, no day numbers.
// Under node it is module.exports; in the game closure it declares `const ZPICK` after zones.js.
//
// Controls (shown in the panel too):
//   Mouse: click adds a corner (zone mode) or plants the stake (stake mode). Drag on empty map pans. Wheel zooms.
//   Keys: arrows pan, + and - zoom, Z switches zone and stake mode, K cycles the zone kind, Backspace removes the last corner,
//         Enter closes the zone (needs 3 corners), Delete pulls the stake up, Escape drops the draft or closes the map.
// Actions sent to the game: {type:'zone', zone} | {type:'stake', x, z} | {type:'stakePull'} | {type:'close'} | {type:'msg', text}.
// The game applies them (ZONES.makeZonePoly, skPlace, skPull). Nothing is applied by the picker itself.
const ZPICK = (() => {
  'use strict';
  const KINDS = ['housing', 'trade', 'craft', 'civic', 'farm', 'any'];
  const MIN_SCALE = 0.5, MAX_SCALE = 8, PAN_M = 10;

  function initial(opts) {
    opts = opts || {};
    return {
      open: false, mode: 'zone', kind: 'housing', draft: [], nextId: 1,
      view: { cx: opts.cx || 0, cz: opts.cz || -30, scale: opts.scale || 2 },
      stake: opts.stake || null, msg: '', drag: null
    };
  }
  function clampScale(s) { return Math.max(MIN_SCALE, Math.min(MAX_SCALE, s)); }
  function withMsg(state, text) { return { ...state, msg: text }; }

  // env: {W, H, grid (metres, default 2), inLand(x,z), solid(x,z), slope(x,z), steepMax}
  // event: {type:'open'|'close'|'key'|'click'|'wheel'|'dragStart'|'dragMove'|'dragEnd', key, x, z, px, py, dir, dx, dz}
  // returns {state, actions}
  function step(state, ev, env) {
    const acts = [];
    const grid = env.grid || 2;
    let s = state;
    const emit = (a) => acts.push(a);
    const ZONES = require_zones();
    switch (ev.type) {
      case 'open':
        return { state: { ...s, open: true, msg: 'Map open. Click to mark a zone, Z for the stake.' }, actions: acts };
      case 'close':
        return { state: { ...s, open: false, draft: [], drag: null }, actions: [{ type: 'close' }] };
      case 'wheel': {
        const k = ev.dir < 0 ? 1.25 : 0.8;
        return { state: { ...s, view: { ...s.view, scale: clampScale(s.view.scale * k) } }, actions: acts };
      }
      case 'dragStart':
        return { state: { ...s, drag: { px: ev.px, py: ev.py, cx: s.view.cx, cz: s.view.cz } }, actions: acts };
      case 'dragMove': {
        if (!s.drag) return { state: s, actions: acts };
        const sc = s.view.scale;
        return { state: { ...s, view: { ...s.view, cx: s.drag.cx - (ev.px - s.drag.px) / sc, cz: s.drag.cz - (ev.py - s.drag.py) / sc } }, actions: acts };
      }
      case 'dragEnd':
        return { state: { ...s, drag: null }, actions: acts };
      case 'click': {
        const sn = ZONES.snap(ev.x, ev.z, grid);
        if (s.mode === 'stake') {
          const chk = ZONES.checkStake(sn.x, sn.z, env);
          if (!chk.ok) return { state: withMsg(s, reasonText(chk.reason)), actions: acts };
          emit({ type: 'stake', x: sn.x, z: sn.z });
          return { state: withMsg({ ...s, stake: { x: sn.x, z: sn.z } }, 'Stake planted at ' + sn.x + ', ' + sn.z + '. The town will lean that way.'), actions: acts };
        }
        if (!env.inLand(sn.x, sn.z)) return { state: withMsg(s, 'That is off the land'), actions: acts };
        return { state: withMsg({ ...s, draft: s.draft.concat([[sn.x, sn.z]]) }, 'Corner ' + (s.draft.length + 1) + ' set. Enter closes the zone.'), actions: acts };
      }
      case 'key':
        { const r = key(s, ev.key, env); return { state: r.state, actions: acts.concat(r.actions) }; }
      default:
        return { state: s, actions: acts };
    }
  }

  function key(s, k, env) {
    const sc = s.view.scale;
    switch (k) {
      case 'ArrowLeft': return { state: { ...s, view: { ...s.view, cx: s.view.cx - PAN_M } }, actions: [] };
      case 'ArrowRight': return { state: { ...s, view: { ...s.view, cx: s.view.cx + PAN_M } }, actions: [] };
      case 'ArrowUp': return { state: { ...s, view: { ...s.view, cz: s.view.cz - PAN_M } }, actions: [] };
      case 'ArrowDown': return { state: { ...s, view: { ...s.view, cz: s.view.cz + PAN_M } }, actions: [] };
      case '+': case '=': return { state: { ...s, view: { ...s.view, scale: clampScale(sc * 1.25) } }, actions: [] };
      case '-': case '_': return { state: { ...s, view: { ...s.view, scale: clampScale(sc * 0.8) } }, actions: [] };
      case 'z': case 'Z': {
        const mode = s.mode === 'zone' ? 'stake' : 'zone';
        return { state: withMsg({ ...s, mode, draft: [] }, mode === 'stake' ? 'Stake mode: click to plant' : 'Zone mode: click corners, Enter closes'), actions: [] };
      }
      case 'k': case 'K': {
        const kind = KINDS[(KINDS.indexOf(s.kind) + 1) % KINDS.length];
        return { state: withMsg({ ...s, kind }, 'Zone kind: ' + kind), actions: [] };
      }
      case 'Backspace': return { state: withMsg({ ...s, draft: s.draft.slice(0, -1) }, 'Corner removed'), actions: [] };
      case 'Enter': {
        if (s.draft.length < 3) return { state: withMsg(s, 'A zone needs at least 3 corners'), actions: [] };
        const id = 'zone-' + s.nextId;
        const zone = { id, kind: s.kind, pts: s.draft.map(p => [p[0], p[1]]) };
        return { state: withMsg({ ...s, draft: [], nextId: s.nextId + 1 }, 'Zone ' + id + ' marked as ' + s.kind), actions: [{ type: 'zone', zone }] };
      }
      case 'Delete':
        if (!s.stake) return { state: withMsg(s, 'No stake to pull up'), actions: [] };
        return { state: withMsg({ ...s, stake: null }, 'Stake pulled up'), actions: [{ type: 'stakePull' }] };
      case 'Escape':
        if (s.draft.length) return { state: withMsg({ ...s, draft: [] }, 'Zone draft dropped'), actions: [] };
        return { state: { ...s, open: false, draft: [], drag: null }, actions: [{ type: 'close' }] };
      default:
        return { state: s, actions: [] };
    }
  }

  function reasonText(r) {
    return { edge: 'No stake here: too close to the edge of the land', built: 'No stake here: something already stands here', steep: 'No stake here: the ground is too steep', ok: 'ok' }[r] || 'No stake here';
  }

  // ---------- DOM panel (only when a document exists) ----------
  // mount(doc, host, onAction): returns {state, handle(ev), render(), el}. `env` is taken from the canvas size and the callbacks passed in.
  function mount(doc, host, onAction, envFns) {
    const ZONES = require_zones();
    const W = 640, H = 420;
    const blocked = !envFns || typeof envFns.inLand !== 'function';
    if (blocked) throw new Error('zpick.mount needs inLand, solid and slope in envFns');
    const root = doc.createElement('div');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Map: mark zones and plant the stake');
    const canvas = doc.createElement('canvas'); canvas.width = W; canvas.height = H; canvas.setAttribute('aria-label', 'Town map');
    const status = doc.createElement('p'); status.setAttribute('aria-live', 'polite');
    const hint = doc.createElement('p'); hint.textContent = 'Click: corner or stake. Drag: pan. Wheel or + and -: zoom. Z: zone or stake. K: kind. Enter: close zone. Esc: close.';
    root.appendChild(canvas); root.appendChild(status); root.appendChild(hint); host.appendChild(root);
    let state = initial(envFns.start);
    const env = () => ({ W, H, grid: 2, inLand: envFns.inLand, solid: envFns.solid, slope: envFns.slope, steepMax: envFns.steepMax || 2.6 });
    function local(px, py) { return ZONES.pxToWorld(state.view, px, py, W, H); }
    function handle(ev) {
      const r = step(state, ev, env());
      state = r.state;
      for (const a of r.actions) onAction(a);
      render();
      return r;
    }
    // mouse: a press that moves more than 4 px is a pan, otherwise it is a click
    let press = null;
    const rel = (e) => { const b = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0 }; return { px: e.clientX - b.left, py: e.clientY - b.top }; };
    canvas.addEventListener('mousedown', (e) => { const p = rel(e); press = { px: p.px, py: p.py, moved: false }; handle({ type: 'dragStart', px: p.px, py: p.py }); });
    canvas.addEventListener('mousemove', (e) => { if (!press) return; const p = rel(e); if (Math.hypot(p.px - press.px, p.py - press.py) > 4) press.moved = true; if (press.moved) handle({ type: 'dragMove', px: p.px, py: p.py }); });
    const endPress = (e) => { if (!press) return; const p = rel(e); const was = press; press = null; handle({ type: 'dragEnd' }); if (!was.moved) { const w = local(p.px, p.py); handle({ type: 'click', x: w.x, z: w.z }); } };
    canvas.addEventListener('mouseup', endPress);
    canvas.addEventListener('mouseleave', () => { if (press) { press = null; handle({ type: 'dragEnd' }); } });
    canvas.addEventListener('wheel', (e) => { e.preventDefault && e.preventDefault(); handle({ type: 'wheel', dir: e.deltaY }); }, { passive: false });
    doc.addEventListener('keydown', (e) => {
      if (!state.open) return;
      if (e.key && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','z','Z','k','K','Backspace','Enter','Delete','Escape'].indexOf(e.key) >= 0) {
        e.preventDefault && e.preventDefault();
        handle({ type: 'key', key: e.key });
      }
    });
    handle({ type: 'open' });
    function render() {
      const ctx = canvas.getContext('2d');
      ZONES.drawPicker(ctx, state.view, W, H, { zones: (envFns.zones && envFns.zones()) || [], plots: [], stake: state.stake, cursor: null, draft: state.draft });
      status.textContent = state.msg;
      root.setAttribute('data-mode', state.mode); root.setAttribute('data-kind', state.kind);
    }
    return { get state() { return state; }, handle, render, el: root, local };
  }
  // in the game closure ZONES is already in scope (zones.js is inlined first); under node, load it
  function require_zones() {
    if (typeof ZONES !== 'undefined') return ZONES;
    return require('./zones.js');
  }

  return { KINDS, initial, step, mount, reasonText, clampScale };
})();
if (typeof module !== 'undefined') module.exports = ZPICK;
