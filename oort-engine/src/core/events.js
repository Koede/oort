// Event bus (ENGINE.md section 5).
// emit: handlers run now. post: queued and delivered by flush(), which the clock
// calls after every step, so systems in one step never see each other's posts mid-step.

export function createEvents({ onError } = {}) {
  const subs = new Map();
  let queue = [], flushing = false;
  const deliver = (type, payload) => {
    const list = subs.get(type);
    if (list) for (const fn of list.slice()) {
      try { fn(payload, type); } catch (e) { if (onError) onError(e, type); else throw e; }
    }
    const any = subs.get('*');
    if (any) for (const fn of any.slice()) fn(payload, type);
  };
  return {
    sub(type, fn) {
      if (!subs.has(type)) subs.set(type, []);
      subs.get(type).push(fn);
      return () => { const l = subs.get(type); const i = l ? l.indexOf(fn) : -1; if (i >= 0) l.splice(i, 1); };
    },
    emit: deliver,
    post(type, payload) { queue.push(type, payload); },
    flush() {
      if (flushing) return;           // a handler that posts lands in the next flush
      flushing = true;
      try {
        while (queue.length) {
          const q = queue; queue = [];
          for (let i = 0; i < q.length; i += 2) deliver(q[i], q[i + 1]);
        }
      } finally { flushing = false; }
    },
    pending: () => queue.length / 2,
  };
}
