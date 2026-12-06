// ---------- house additions: outbuildings, floors, towers, underground rooms, parapets and posts, commissioned like the wings (see houseadd.ADOPT.md) ----------
// Forest, 27 Nov 2026: commission many additions around the house: a warehouse, guest houses, stables, a bigger underground with
// working functions, a real second floor that lifts the loft to floor 3, more floors, towers, parapets and posts.
// Extends home-customization.md section 10 (the 8 wings) and homestore.js. It does not repeat them: wings stay where they are,
// and some additions need a wing (the deep cellar needs the Cellar, parapets need a flat roof).
// Commission rules are section 10.2/10.4: deposit half the wage cost, stage payments as work completes, Hearth Debt to the Crown
// at 0 percent up to 200 dr SHARED with the wings, pause at the cap with progress kept, nothing taken back, delivered
// materials come off the coin cost.
// Money moves only through the caller's pay(amount) (econ pay()). loan(amount) books Hearth Debt in econ; this module never makes coin.
// Placement is seeded by world seed + house id + addition id. Cosmetic choices use opts.cosmeticRnd (plain random by default).
// No Math.random in logic. Every number is TG.
(function (root) {
  'use strict';
  const VER = 1;
  const DEBT_CAP = 200;                                                // 10A.11, shared with the wings through opts.debtElsewhere
  const PRICE = { bricks: 0.3, planks: 4, logs: 2.3, stone: 0.6 };     // 10A.5
  const WAGE = { b: 9, m: 9, p: 6 };                                   // 10A.4 bands per day: builder, mason, porter
  // Job lanes. 'split' = one job on the house and one in the yard at once (Forest's choice).
  // 'one' = section 10.2 as written: one job at a time in all.
  let JOBS = 'split';                                                  // decided by Forest 27 Nov 2026

  // mats: materials. goods: dr of fittings bought outright (beds, glass, iron). crew: builders b, masons m, porters p, days.
  // place: slot (yard site), post (yard spot), house (inside the house), corner (house corner), side (side of a flat roof).
  // needs: all of these. needsAny: one of these. Ids can be wings (terrace, cellar, ...) or additions.
  const CATALOG = {
    // ---- outbuildings ----
    warehouse:    { name: 'Warehouse', group: 'outbuilding', max: 2, rank: 0, place: 'slot', fp: { w: 4, d: 3 },
                    mats: { bricks: 300, planks: 30, logs: 10 }, goods: 0, crew: { b: 3, m: 0, p: 1, days: 3 },
                    effect: { kg: 500 }, does: 'Adds 500 kg to the home chest; goods can be stored and fetched there' },
    guest_house:  { name: 'Guest house', group: 'outbuilding', max: 2, rank: 2, place: 'slot', fp: { w: 4, d: 4 },
                    mats: { bricks: 600, planks: 30, logs: 6 }, goods: 40, crew: { b: 4, m: 0, p: 2, days: 4 },
                    effect: { beds: 2, sleepers: 2 }, does: 'Two beds. Visitors and caravan guests stay; a friend staying gives a favour and a gift (like the Guest room)' },
    stable:       { name: 'Stable', group: 'outbuilding', max: 1, rank: 1, place: 'slot', fp: { w: 5, d: 3 },
                    mats: { bricks: 200, planks: 60, logs: 16 }, goods: 0, crew: { b: 3, m: 0, p: 2, days: 3 },
                    effect: { mounts: 2, cartBay: 1 }, does: 'Keeps 2 mounts and a cart; carts can start from home' },
    dovecote:     { name: 'Dovecote', group: 'outbuilding', max: 1, rank: 1, place: 'slot', fp: { w: 2, d: 2 },
                    mats: { bricks: 150, planks: 10, logs: 2 }, goods: 0, crew: { b: 2, m: 0, p: 0, days: 2 },
                    effect: { letters: true }, does: 'Send and get letters by bird: orders, commissions and news without walking' },
    glasshouse:   { name: 'Glasshouse', group: 'outbuilding', max: 1, rank: 1, place: 'slot', fp: { w: 4, d: 3 },
                    mats: { bricks: 120, planks: 20, logs: 4 }, goods: 60, crew: { b: 2, m: 0, p: 1, days: 3 },
                    effect: { beds4herbs: 4 }, does: 'Four herb beds that grow in every season' },
    bathhouse:    { name: 'Bathhouse', group: 'outbuilding', max: 1, rank: 2, place: 'slot', fp: { w: 4, d: 4 },
                    mats: { bricks: 500, planks: 16, logs: 6, stone: 40 }, goods: 0, crew: { b: 3, m: 1, p: 1, days: 4 },
                    effect: { rest: 0.25 }, does: 'Warm bath: a night after bathing restores a quarter more' },
    // ---- underground ----
    deep_cellar:  { name: 'Deep cellar', group: 'underground', max: 1, rank: 2, place: 'house', needs: ['cellar'],
                    mats: { bricks: 600, planks: 20, logs: 8 }, goods: 0, crew: { b: 4, m: 1, p: 2, days: 5 }, yields: { stone: 160 },
                    effect: { cool: true, brewVat: true, cistern: true }, does: 'A second level under the Cellar: cool store (food keeps longer), brew vat, rain cistern' },
    vault:        { name: 'Strongroom vault', group: 'underground', max: 1, rank: 3, place: 'house', needs: ['deep_cellar'],
                    mats: { bricks: 400, stone: 80 }, goods: 80, crew: { b: 2, m: 2, p: 1, days: 4 },
                    effect: { safe: true }, does: 'Locked room: what is in it is never lost to raids, fire or ruin' },
    cave_stair:   { name: 'Cave stair', group: 'underground', max: 1, rank: 3, place: 'house', needs: ['deep_cellar'],
                    mats: { bricks: 200, planks: 10, logs: 6 }, goods: 0, crew: { b: 3, m: 1, p: 2, days: 6 }, yields: { stone: 200 },
                    effect: { caveReading: true }, does: 'A stair down to the cave river: a private place for cave readings' },
    // ---- floors and towers ----
    upper_floor:  { name: 'Real second floor', group: 'floor', max: 1, rank: 2, place: 'house',
                    mats: { bricks: 900, planks: 80, logs: 20 }, goods: 0, crew: { b: 5, m: 0, p: 2, days: 6 },
                    effect: { realFloor: true }, does: 'Floor 2 becomes a full storey with rooms; the loft moves up to floor 3' },
    garret:       { name: 'Garret (floor 4)', group: 'floor', max: 1, rank: 3, place: 'house', needs: ['upper_floor'],
                    mats: { bricks: 400, planks: 50, logs: 12 }, goods: 0, crew: { b: 4, m: 0, p: 1, days: 4 },
                    effect: { garret: true }, does: 'Another floor above the loft' },
    watch_tower:  { name: 'Watch tower', group: 'tower', max: 1, rank: 3, place: 'corner', needs: ['upper_floor'],
                    mats: { bricks: 1200, planks: 40, logs: 10, stone: 60 }, goods: 0, crew: { b: 4, m: 2, p: 2, days: 7 },
                    effect: { tower: true, towerFloors: 2 }, does: 'A two-storey tower on a corner with a flat top; see far over the city' },
    tower_storey: { name: 'Tower storey', group: 'tower', max: 2, rank: 4, place: 'house', needs: ['watch_tower'],
                    mats: { bricks: 400, planks: 20, logs: 4 }, goods: 0, crew: { b: 3, m: 1, p: 1, days: 3 },
                    effect: { towerFloors: 1 }, does: 'One more floor on the tower' },
    // Hanging Streets batch 1 (3 Dec 2026): a timber balcony off the real second floor, built corbels, then deck, then rail (modules/balcony.js).
    balcony:      { name: 'Balcony', group: 'floor', max: 1, rank: 2, place: 'facade', needs: ['upper_floor'],
                    mats: { planks: 18, logs: 6 }, goods: 22, crew: { b: 2, m: 0, p: 1, days: 3 },
                    effect: { balcony: true }, does: 'A lattice-deck balcony off the upper floor, with a door from the upstairs room; it can later link into the Overwalk' },
    // ---- trim ----
    parapet:      { name: 'Parapet', group: 'trim', max: 8, rank: 1, place: 'side', needsAny: ['terrace', 'watch_tower'],
                    mats: { bricks: 120, stone: 10 }, goods: 0, crew: { b: 2, m: 0, p: 0, days: 1 },
                    effect: { parapets: 1 }, does: 'A low crenellated wall on one side of the terrace or the tower top' },
    gate_post:    { name: 'Gate post with lantern', group: 'post', max: 6, rank: 0, place: 'post',
                    mats: { bricks: 20, logs: 2 }, goods: 6, crew: { b: 1, m: 0, p: 0, days: 1 },
                    effect: { posts: 1, lamps: 1 }, does: 'Marks the plot; the lantern lights at dusk' },
    hitching_post:{ name: 'Hitching post', group: 'post', max: 2, rank: 1, place: 'post', needs: ['stable'],
                    mats: { logs: 4 }, goods: 4, crew: { b: 1, m: 0, p: 0, days: 1 },
                    effect: { posts: 1, hitch: 1 }, does: 'A visitor can tie a mount at the gate' }
  };

  // Default yard sites (metres from the house corner) when the caller gives none. The game should pass footpath-side sites instead.
  const SLOTS = [
    { id: 'W1', x: -5.5, z: 2.5, w: 5, d: 5 }, { id: 'W2', x: -5.5, z: 9.5, w: 5, d: 5 },
    { id: 'E1', x: 12.5, z: 2.5, w: 5, d: 5 }, { id: 'E2', x: 12.5, z: 9.5, w: 5, d: 5 },
    { id: 'N1', x: 3.5, z: -5.5, w: 6, d: 4 }, { id: 'S1', x: 3.5, z: 13.5, w: 6, d: 4 },
    { id: 'W3', x: -5.5, z: 16, w: 5, d: 5 }, { id: 'E3', x: 12.5, z: 16, w: 5, d: 5 },
    { id: 'N2', x: -5.5, z: -5.5, w: 3, d: 3 }, { id: 'S2', x: 12.5, z: -5.5, w: 3, d: 3 }
  ];
  const CORNERS = ['NE', 'NW', 'SE', 'SW'];
  const FACADES = ['facade-back', 'facade-east', 'facade-west'];   // never the front-door face
  const SIDES = ['N', 'E', 'S', 'W'];
  const GATE_SPOTS = ['gate-front-left', 'gate-front-right', 'gate-back-left', 'gate-back-right', 'gate-east', 'gate-west'];
  const HITCH_SPOTS = ['hitch-1', 'hitch-2'];

  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(str) { let a = hash(str); return function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffled(arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  const blank = () => ({ world: '', house: '', built: [], orders: [], counts: {}, used: {}, seq: 1 });
  let S = blank();
  const fail = (why, extra) => Object.assign({ ok: false, why }, extra || {});
  const lane = kind => (CATALOG[kind].place === 'slot' || CATALOG[kind].place === 'post') ? 'yard' : 'house';

  // ---- costs ----
  function matCost(mats) { let s = 0; for (const k in mats) s += (PRICE[k] || 0) * mats[k]; return s; }
  // Three stages: foundation (a third of materials + half the remaining wage), frame (a third), finish (the rest + final wage).
  function quote(kind) {
    const c = CATALOG[kind]; if (!c) return null;
    const cr = c.crew;
    const wage = cr.days * (cr.b * WAGE.b + cr.m * WAGE.m + cr.p * WAGE.p);
    const mat = Math.round(matCost(c.mats) + (c.goods || 0));
    const deposit = Math.floor(wage / 2), rest = wage - deposit, w1 = Math.floor(rest / 2), w2 = rest - w1;
    const m1 = Math.floor(mat / 3), m3 = mat - 2 * m1;
    const d1 = Math.round(cr.days / 3 * 100) / 100;
    const stages = [{ mat: m1, wage: w1, days: d1 }, { mat: m1, wage: 0, days: d1 }, { mat: m3, wage: w2, days: Math.round((cr.days - 2 * d1) * 100) / 100 }];
    return { kind, name: c.name, total: wage + mat, wage, mat, deposit, stages, days: cr.days, crew: Object.assign({}, cr), mats: Object.assign({}, c.mats), goods: c.goods || 0 };
  }

  // ---- gates ----
  function builtCount(kind) { return S.built.filter(b => b.kind === kind).length; }
  function have(id, wings) { return (Array.isArray(wings) && wings.includes(id)) || S.built.some(b => b.kind === id); }
  function open() { return S.orders.filter(o => o.status !== 'done'); }
  function laneBusy(l) { return open().some(o => JOBS === 'one' || lane(o.kind) === l); }
  function debtTotal() { return S.orders.reduce((s, o) => s + o.debt, 0); }

  // What the player could commission now, with the reason when not. For the Selvari menu and the Plans table.
  function menu(opts) {
    const o = opts || {};
    return Object.keys(CATALOG).map(k => { const c = check(k, o); const q = quote(k); return { kind: k, name: CATALOG[k].name, group: CATALOG[k].group, does: CATALOG[k].does, total: q.total, deposit: q.deposit, days: q.days, ok: c.ok, why: c.why || null }; });
  }
  function check(kind, o) {
    const c = CATALOG[kind]; if (!c) return fail('no such addition');
    if (builtCount(kind) + open().filter(x => x.kind === kind).length >= c.max) return fail('already at the limit');
    if ((+o.rank || 0) < c.rank) return fail('home rank too low', { need: c.rank });
    for (const n of (c.needs || [])) if (!have(n, o.wings)) return fail('needs ' + n, { need: n });
    if (c.needsAny && !c.needsAny.some(n => have(n, o.wings))) return fail('needs ' + c.needsAny.join(' or '), { need: c.needsAny });
    const l = lane(kind);
    if (laneBusy(l) || (l === 'house' && o.busyElsewhere) || (JOBS === 'one' && o.busyElsewhere)) return fail('one job at a time', { lane: l });
    return { ok: true };
  }

  // ---- placement (seeded) ----
  function placesFor(kind, o) {
    const c = CATALOG[kind];
    if (c.place === 'slot') {
      const sites = Array.isArray(o.sites) && o.sites.length ? o.sites : SLOTS;
      return sites.filter(s => s && s.id != null && ((s.w >= c.fp.w && s.d >= c.fp.d) || (s.w >= c.fp.d && s.d >= c.fp.w)));
    }
    if (c.place === 'corner') return CORNERS;
    if (c.place === 'facade') return FACADES;
    if (c.place === 'post') return kind === 'hitching_post' ? HITCH_SPOTS : GATE_SPOTS;
    if (c.place === 'side') {
      const roofs = [];
      if (have('terrace', o.wings)) roofs.push('terrace');
      if (have('watch_tower', o.wings)) roofs.push('tower');
      const out = []; for (const r of roofs) for (const s of SIDES) out.push(r + '-' + s);
      return out;
    }
    return null; // inside the house
  }
  function pickPlace(kind, addId, o) {
    const list = placesFor(kind, o);
    if (list === null) return { id: 'house' };
    const usedIds = new Set(Object.values(S.used));
    const rnd = rngOf(S.world + '|' + S.house + '|' + addId);
    let free = list.filter(p => !usedIds.has(typeof p === 'string' ? p : String(p.id)));
    // Sites: keep the big ones for big buildings. Choose among free sites no more than 1.5x the smallest free fit.
    if (free.length && typeof free[0] === 'object') { const minA = Math.min(...free.map(s => s.w * s.d)); free = free.filter(s => s.w * s.d <= minA * 1.5 + 1e-9); }
    const pick = shuffled(free, rnd)[0];
    if (!pick) return null;
    if (typeof pick === 'string') return { id: pick };
    const c = CATALOG[kind];
    const turned = !(pick.w >= c.fp.w && pick.d >= c.fp.d);                  // fits only when turned a quarter
    return { id: String(pick.id), rect: { x: +pick.x || 0, z: +pick.z || 0, w: c.fp.w, d: c.fp.d, rot: turned ? 1 : 0 } };
  }

  // ---- commission and work ----
  // opts: pay(amount) -> bool, rank, wings [built wing ids], sites [{id,x,z,w,d}], busyElsewhere (a wing job runs),
  //       cosmeticRnd () -> [0,1)
  function commission(kind, opts) {
    const o = opts || {};
    const ch = check(kind, o); if (!ch.ok) return ch;
    const n = (S.counts[kind] || 0) + 1;
    const addId = kind + '#' + n;
    const place = pickPlace(kind, addId, o);
    if (!place) return fail('no free place for this addition');
    const q = quote(kind);
    if (typeof o.pay !== 'function' || !o.pay(q.deposit)) return fail('not enough coin for the deposit', { deposit: q.deposit });
    S.counts[kind] = n;
    const rnd = typeof o.cosmeticRnd === 'function' ? o.cosmeticRnd : Math.random;
    const order = { id: S.seq++, kind, addId, place: place.id, rect: place.rect || null, look: Math.min(2, Math.floor(rnd() * 3)),
      stage: 0, status: 'building', stages: q.stages, total: q.total, spent: q.deposit, debt: 0, credit: 0, delivered: {} };
    S.used[addId] = place.id;
    S.orders.push(order);
    return { ok: true, order: copy(order), deposit: q.deposit, total: q.total };
  }
  function findOrder(id) { return id == null ? (open()[0] || null) : (S.orders.find(o => o.id === id) || null); }

  // Drop materials at the site. Takes up to what the job still needs, returns what was taken so the caller removes it from stock.
  // Their value comes off the coin the stages still ask for.
  function deliver(orderId, items) {
    const o = findOrder(orderId); if (!o || o.status === 'done') return fail('no job running');
    const need = CATALOG[o.kind].mats; const took = {}; let value = 0;
    const left = o.stages.slice(o.stage).reduce((s, st) => s + st.mat, 0) - o.credit;
    for (const k in (items || {})) {
      if (!need[k]) continue;
      const room = need[k] - (o.delivered[k] || 0);
      let t = Math.max(0, Math.min(Math.floor(+items[k] || 0), room));
      while (t > 0 && value + t * PRICE[k] > left + 1e-9) t--;               // never credit more than the materials still due
      if (t <= 0) continue;
      took[k] = t; o.delivered[k] = (o.delivered[k] || 0) + t; value += t * PRICE[k];
    }
    o.credit += Math.floor(value);
    return { ok: Object.keys(took).length > 0, took, credit: Math.floor(value) };
  }

  // Finish one stage of a job. opts: pay(amount), loan(amount) books Hearth Debt, debtElsewhere (dr the wings owe).
  function work(orderId, opts) {
    if (typeof orderId === 'object' && orderId !== null) { opts = orderId; orderId = null; }
    const o = findOrder(orderId); if (!o || o.status === 'done') return fail('no job running');
    const cfg = opts || {};
    const st = o.stages[o.stage];
    const useCredit = Math.min(o.credit, st.mat);
    const amt = st.mat - useCredit + st.wage;
    if (amt > 0) {
      const other = +cfg.debtElsewhere || 0;
      if (typeof cfg.pay === 'function' && cfg.pay(amt)) o.spent += amt;
      else if (typeof cfg.loan === 'function' && debtTotal() + other + amt <= DEBT_CAP && cfg.loan(amt)) o.debt += amt;
      else { o.status = 'paused'; return { ok: true, id: o.id, status: 'paused', stage: o.stage, short: amt, debt: debtTotal() + other, cap: DEBT_CAP }; }
    }
    o.credit -= useCredit; o.used = (o.used || 0) + useCredit;
    o.stage++; o.status = 'building';
    if (o.stage < o.stages.length) return { ok: true, id: o.id, status: 'building', stage: o.stage, days: o.stages[o.stage].days };
    o.status = 'done';
    const c = CATALOG[o.kind];
    S.built.push({ addId: o.addId, kind: o.kind, place: o.place, rect: o.rect, look: o.look });
    return { ok: true, id: o.id, status: 'done', addId: o.addId, kind: o.kind, place: o.place, rect: o.rect, yields: Object.assign({}, c.yields || {}) };
  }

  // Pay off this module's Hearth Debt, oldest first. amount optional (default all).
  function repay(opts) {
    const cfg = opts || {};
    let want = cfg.amount == null ? debtTotal() : Math.max(0, Math.floor(+cfg.amount));
    let paid = 0;
    for (const o of S.orders) {
      if (want <= 0) break;
      if (o.debt <= 0) continue;
      const take = Math.min(o.debt, want);
      if (typeof cfg.pay === 'function' && cfg.pay(take)) { o.debt -= take; o.spent += take; want -= take; paid += take; }
      else break;
    }
    return { ok: paid > 0, paid, debt: debtTotal() };
  }

  // Books for one job: coin spent + debt owed + materials credited + still due = total. Credit not yet used counts against still due.
  function balance(orderId) {
    const o = S.orders.find(x => x.id === orderId); if (!o) return null;
    const due = o.stages.slice(o.stage).reduce((s, st) => s + st.mat + st.wage, 0) - o.credit;
    const credited = (o.used || 0) + o.credit;
    return { total: o.total, spent: o.spent, debt: o.debt, credited, due, ok: o.spent + o.debt + credited + due === o.total };
  }

  // ---- what it all does ----
  // Floors: 1 hall, 2 loft today. The real second floor puts rooms on 2 and lifts the loft to 3. The garret adds 4.
  function effects() {
    const E = { floors: 2, loftFloor: 2, realFloor: false, garret: false, kg: 0, beds: 0, sleepers: 0, mounts: 0, cartBay: 0,
      letters: false, herbBeds: 0, rest: 0, cool: false, brewVat: false, cistern: false, safe: false, caveReading: false,
      tower: false, towerFloors: 0, balcony: false, parapets: 0, posts: 0, lamps: 0, hitch: 0, outbuildings: 0, additions: S.built.length };
    for (const b of S.built) {
      const c = CATALOG[b.kind]; const e = c.effect;
      if (c.group === 'outbuilding') E.outbuildings++;
      for (const k of ['kg', 'beds', 'sleepers', 'mounts', 'cartBay', 'rest', 'towerFloors', 'parapets', 'posts', 'lamps', 'hitch']) if (e[k]) E[k] += e[k];
      if (e.beds4herbs) E.herbBeds += e.beds4herbs;
      for (const k of ['realFloor', 'garret', 'letters', 'cool', 'brewVat', 'cistern', 'safe', 'caveReading', 'tower', 'balcony']) if (e[k]) E[k] = true;
    }
    E.loftFloor = E.realFloor ? 3 : 2;
    E.floors = 2 + (E.realFloor ? 1 : 0) + (E.garret ? 1 : 0);
    return E;
  }
  // House levels, top to bottom, for the interiors and homestore (which room is on which floor).
  function levels() {
    const E = effects(); const L = [];
    if (E.garret) L.push({ floor: 4, name: 'Garret' });
    L.push({ floor: E.loftFloor, name: 'Loft' });
    if (E.realFloor) L.push({ floor: 2, name: 'Upper floor' });
    L.push({ floor: 1, name: 'Hall' });
    L.push({ floor: 0, name: 'Cellar', wing: true });
    if (S.built.some(b => b.kind === 'deep_cellar')) L.push({ floor: -1, name: 'Deep cellar' });
    if (S.built.some(b => b.kind === 'cave_stair')) L.push({ floor: -2, name: 'Cave stair' });
    return L;
  }
  function layout() { return S.built.map(b => ({ addId: b.addId, kind: b.kind, group: CATALOG[b.kind].group, place: b.place, rect: b.rect ? Object.assign({}, b.rect) : null, look: b.look })); }

  // ---- save ----
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function init(world, house) { S = blank(); S.world = String(world == null ? '' : world); S.house = String(house == null ? '' : house); }
  function save() { return Object.assign({ v: VER }, copy(S)); }
  function load(d) {
    S = blank();
    if (!d || typeof d !== 'object') return false;
    const mig = migrate[+d.v || 0]; if (!mig) return false;
    const x = mig(d); if (!x) return false;
    S.world = String(x.world || ''); S.house = String(x.house || '');
    const num = v => (Number.isFinite(+v) ? +v : 0);
    const rectOf = r => (r && typeof r === 'object') ? { x: num(r.x), z: num(r.z), w: num(r.w), d: num(r.d), rot: num(r.rot) & 1 } : null;
    for (const b of (x.built || [])) if (b && CATALOG[b.kind]) S.built.push({ addId: String(b.addId), kind: b.kind, place: String(b.place), rect: rectOf(b.rect), look: num(b.look) });
    for (const o of (x.orders || [])) {
      if (!o || !CATALOG[o.kind] || !Array.isArray(o.stages) || o.stages.length !== 3) continue;
      S.orders.push({ id: Math.floor(num(o.id)) || S.seq, kind: o.kind, addId: String(o.addId), place: String(o.place), rect: rectOf(o.rect), look: num(o.look),
        stage: Math.max(0, Math.min(3, Math.floor(num(o.stage)))), status: ['done', 'paused'].includes(o.status) ? o.status : 'building',
        stages: o.stages.map(st => ({ mat: num(st.mat), wage: num(st.wage), days: num(st.days) })), total: num(o.total), spent: num(o.spent),
        debt: num(o.debt), credit: num(o.credit), used: num(o.used), delivered: Object.assign({}, o.delivered || {}) });
    }
    for (const k in (x.counts || {})) if (CATALOG[k]) S.counts[k] = Math.floor(num(x.counts[k]));
    for (const k in (x.used || {})) S.used[k] = String(x.used[k]);
    S.seq = Math.max(Math.floor(num(x.seq)) || 1, ...S.orders.map(o => o.id + 1), 1);
    return true;
  }
  const migrate = { 0: () => blank(), 1: d => d };
  function reset() { S = blank(); }
  function setJobs(mode) { if (mode === 'one' || mode === 'split') JOBS = mode; return JOBS; }

  const API = { VER, DEBT_CAP, PRICE, WAGE, CATALOG, SLOTS, quote, menu, check, commission, deliver, work, repay, balance,
    effects, levels, layout, init, save, load, migrate, reset, debtTotal, setJobs, hash, rngOf,
    get jobs() { return JOBS; }, get open() { return open().map(copy); }, get state() { return S; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HOUSEADD = API;
})(typeof window !== 'undefined' ? window : globalThis);
