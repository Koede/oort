// Extension points (E2). Two kinds, both keyed by a point name and ordered:
//
//   filter: every registered fn transforms a value in turn.
//     OORT.filter('work.time', 'smith-tools', (t, a) => t / toolM(a));
//     a.t = OORT.apply('work.time', 12, a);
//
//   handler: the first fn that returns something other than undefined wins.
//     OORT.handle('agent.job', 'smith', (a, dt) => a.job === 'smith' ? smTick(a, dt) ?? true : undefined);
//     if (OORT.first('agent.job', a, dt) !== undefined) return;
//
// Lower order runs first; ties keep registration order. Re-registering a name replaces it.
// apply() and first() on a point with nothing registered cost one Map lookup.

export function createHooks() {
  const filters = new Map(), handlers = new Map();
  let seq = 0;
  const add = (table, point, name, fn, opts = {}) => {
    if (typeof fn !== 'function') throw new Error(`OORT hook ${point}/${name} needs a function`);
    let l = table.get(point);
    if (!l) { l = []; table.set(point, l); }
    const i = l.findIndex(h => h.name === name);
    if (i >= 0) l.splice(i, 1);
    l.push({ name, fn, order: opts.order ?? 50, seq: seq++ });
    l.sort((a, b) => a.order - b.order || a.seq - b.seq);
    return () => { const j = l.findIndex(h => h.fn === fn); if (j >= 0) l.splice(j, 1); };
  };
  return {
    filter: (point, name, fn, opts) => add(filters, point, name, fn, opts),
    handle: (point, name, fn, opts) => add(handlers, point, name, fn, opts),
    apply(point, value, a, b, c) {
      const l = filters.get(point);
      if (l) for (let i = 0; i < l.length; i++) value = l[i].fn(value, a, b, c);
      return value;
    },
    first(point, a, b, c) {
      const l = handlers.get(point);
      if (l) for (let i = 0; i < l.length; i++) { const r = l[i].fn(a, b, c); if (r !== undefined) return r; }
      return undefined;
    },
    // For the overlay and tests: what is registered where.
    list() {
      const out = {};
      for (const [p, l] of filters) out['filter:' + p] = l.map(h => h.name);
      for (const [p, l] of handlers) out['handle:' + p] = l.map(h => h.name);
      return out;
    },
  };
}
