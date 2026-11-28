// Scenarios: the new-game starts (data plus a pure, seeded resolver). 27 Nov 2026.
// Greenledge (the default hamlet), Harbour, Ruins and Mill Ford. No Three.js, no DOM, no unseeded randomness, no day numbers.
// Under node it is module.exports; in the game closure it declares `const SCEN`.
//
// How it is used (see scenarios.ADOPT.md):
//   SCEN.list()                      -> cards for the new-game screen (id, name, blurb, tags, start month, expect)
//   const plan = SCEN.resolve(id, WORLD_SEED)   -> one concrete, JSON-safe start (counts, stock, sites, hooks)
//   const HK = SCEN.hooks(plan);  each tick: for (const act of HK.check(state)) apply(act)
//   SCEN.save(plan, HK) / SCEN.load(saved) / SCEN.migrate(anySaveSection)   -> save section 'scenario'
// Every number is a tuning guess (TG). Money is in drips (dr); the core multiplies by DR (10) for its internal unit.
const SCEN = (() => {
  'use strict';
  const VERSION = 1;
  const MONTHS = ['Stillwane','Rimefall','Thawmere','Brightwater','Greenledge','Sunspill','Highsun','Lanternhaze','Reedfall','Cragharvest','Dimwater','Ashtide'];
  // Known places, copied from src/kingdom-of-oort.html (QW, MY, SP, ML, BK) and the design docs (fishing.md cove, shantytown.md, hamlet.js gate).
  // Where the exact ground is not known to this module, a site is given as {near, r:[lo,hi], prefer} and the core's findSite() picks it.
  const ANCHORS = {
    gate:    { x: 73,   z: -6,   note: "Diviners' Gate, where newcomers arrive (hamlet.js)" },
    hall:    { x: 7.7,  z: -8.5, note: 'first Town Hall cluster (HP list in seed code)' },
    plaza:   { x: 9.6,  z: -7.2, note: "Selvari's start" },
    mason:   { x: -46,  z: -30,  note: "Mason's yard (MY)" },
    sawpit:  { x: -112, z: -58,  note: 'Sawpit (SP)' },
    bakery:  { x: 30,   z: -42,  note: 'Bakery (BK)' },
    mill:    { x: 112,  z: -82,  note: 'Windmill (ML)' },
    quarry:  { x: -128, z: -150, note: 'Quarry (QW)' },
    farm:    { x: 105,  z: -37,  note: 'Fields (farmer start)' },
    lodge:   { x: 70,   z: -17,  note: "Seers' Lodge site" },
    quay:    { x: 0,    z: 17,   note: "Fishers' Quay pad (x -7..7, z 12..22, y -11)" },
    crown:   { x: 0,    z: -196, note: 'Crown, Great Diviner Tower site' },
  };
  // Anchors the core resolves at start time (they depend on the seeded layout): the chosen ruin, the ford, open water, the farm view.
  const DYNAMIC = ['ruin', 'ford', 'sea', 'farm'];
  const JOBS = ['quarrier','mason','farmer','baker','porter','cutter','sawyer','fisher'];
  const STOCK_KEYS = ['rough','ashlar','log','beam','wheat','flour','bread','fish'];
  const CLASSES = ['worker','seer','merchant','warden','artisan','scholar','common','ruler','queen'];
  const KINDS = ['hall','tower','dome','great','bakery','quay','granary','ruin'];

  // Range helper in data: [lo,hi] integers, drawn inclusive by the seeded stream.
  const S = {
    // ------------------------------------------------------------------ 1. GREENLEDGE (the default; today's hamlet start)
    greenledge: {
      id: 'greenledge', n: 'Greenledge Green', order: 1, default: true,
      blurb: 'A hamlet on the green in mid spring. One builder, a few hands, three cottages and a fourth going up. Slow and quiet, the way the first hour should be.',
      tags: ['balanced', 'gentle', 'new players'],
      expect: 'Bread and stone are both in hand. The first seer arrives at about ten people.',
      yearDay: { month: 4, off: [4, 24] },            // Greenledge; day of month drawn per game (the old fixed start was 135 = Greenledge 15)
      dayFrac: [0.26, 0.30],                          // start just after dawn
      player: { at: 'plaza', facing: 'gate', camera: 'first', cine: true },
      people: {                                       // one entry per job; n is [lo,hi]; arrivals walk in from the gate at dawn after this
        jobs: { builder: [1, 1], quarrier: [1, 1], mason: [1, 1], farmer: [1, 1], baker: [1, 1], porter: [1, 1] },
        civic: [],                                    // nobody special at the start; seer, merchant etc. come from the CIVIC ladder
        extraJobs: [],
        arrivalsNeed: { bread: 1, beds: 1 },          // the existing hmArrive rule, restated for the new-game screen
      },
      buildings: [
        { kind: 'hall', n: 3, done: 1, site: { near: 'hall', r: [10, 40], prefer: 'worn' }, role: 'cottage' },
        { kind: 'hall', n: 1, done: 0.12, site: { near: 'hall', r: [10, 40], prefer: 'worn' }, role: 'first house' },
      ],
      stock: { rough: [8, 14], ashlar: [800, 1000], log: [3, 6], beam: [140, 180], wheat: [4, 8], flour: [4, 8], bread: [36, 46] },
      purse: { chest: 2000, hearth: 900, tower: 300, granary: 300, player: [80, 140] },
      civicShift: 0,                                  // added to every CIVIC threshold (hamlet.js uses +-2 already)
      mapFeatures: [],
      tour: { full: true },           // the existing 8-stop Selvari tour (opening.js), unchanged
      hooks: [
        { id: 'gl.first_bread', when: { event: 'opening.done' }, once: 1,
          act: [{ log: 'The baker says the first loaves of the season are the best of the year. The green smells of them.' }] },
        { id: 'gl.fourth_roof', when: { built: { gte: 5 } }, once: 1,
          act: [{ log: 'The fourth cottage has a roof. The hamlet stops being a camp.' }] },
      ],
    },

    // ------------------------------------------------------------------ 2. HARBOUR (the cove below the cliff)
    harbour: {
      id: 'harbour', n: 'Landing at the Cove', order: 2,
      blurb: 'Boats first, houses second. A few fishing families have come down to the cove under the cliff. There is fish and rope and a half-built quay, but almost no bread and no stone.',
      tags: ['fishing', 'trade', 'hungry spring'],
      expect: 'Fish feeds the first dozen. Bread must come down the stair or by barge. Stone is short, so the quay is the first thing you finish.',
      yearDay: { month: 5, off: [2, 18] },            // Sunspill: boats work, fish zones are rich (fishing.md table)
      dayFrac: [0.23, 0.27],
      player: { at: 'quay', facing: 'sea', camera: 'first', cine: true },
      people: {
        jobs: { builder: [1, 2], fisher: [3, 4], porter: [1, 1], mason: [1, 1], baker: [0, 1] },
        civic: [{ cls: 'merchant', job: 'ferryman', n: [1, 1], tag: 'ferry' }, { cls: 'common', job: 'netmender', n: [1, 1], tag: 'nets' }],
        extraJobs: ['fisher'],
        arrivalsNeed: { bread: 0.7, beds: 1 },        // fish counts toward bread here (fishing.md: relish and buffer)
      },
      buildings: [
        { kind: 'quay', n: 1, done: [0.5, 0.7], site: { anchor: 'quay' }, role: "Fishers' Quay (part built)" },
        { kind: 'hall', n: 2, done: 1, site: { near: 'quay', r: [8, 30], prefer: 'shore' }, role: 'fishers cottages' },
        { kind: 'hall', n: 1, done: 0.1, site: { near: 'quay', r: [10, 30], prefer: 'shore' }, role: 'first house' },
      ],
      stock: { rough: [1, 3], ashlar: [180, 260], log: [6, 10], beam: [200, 260], wheat: [0, 1], flour: [0, 2], bread: [10, 16], fish: [60, 90] },
      purse: { chest: [1500, 1800], hearth: 600, tower: 200, granary: 150, player: [60, 110] },
      civicShift: 2,                                   // seers come a little later; the sea is the draw first
      mapFeatures: [
        { id: 'tidewrack_seed', do: 'shanty.seed', n: [2, 3], note: 'two or three plot slots in the Tidewrack strip are already taken by shacks (shantytown.md section 1)' },
        { id: 'stair_rough', do: 'covestair.tier', tier: 0, note: 'Cove Stair starts as the rough cut, no handrail' },
        { id: 'hoist_baskets', do: 'cliffhoist.state', state: 'ropes', note: 'only the rope baskets; the Hoist proper is a later build' },
        { id: 'boats', do: 'fishing.boats', ids: ['B2', 'B3'], note: 'the two skiffs; the cove boat B1 waits for the Quay' },
      ],
      tour: {
        stops: [
          { place: 'quay', line: 'Boats first, then houses. Every net you see was mended on this slab.' },
          { place: 'sea', line: 'The cove is full today. Fish it while it runs, because it will not wait for us.' },
          { place: 'bakery', line: 'Fish fills a belly but not a loaf. We need flour down here before the summer runs out.' },
        ],
        firstQuest: 'hb_bread_run',
        close: 'Between the nets and the bread, you will find your own pace. Ask me anything, any time.',
      },
      quests: [
        { id: 'hb_bread_run', title: 'Bread for the cove', hint: 'The cove is eating fish and nothing else. Someone could carry flour down the stair.', done: { stock: { bread: { gte: 20 } } }, reward: { purse: { player: 20 } } },
        { id: 'hb_finish_quay', title: "Finish the Fishers' Quay", hint: 'The boats work better from a finished quay.', done: { flag: 'quay.done' }, reward: { stock: { fish: 20 } } },
      ],
      hooks: [
        { id: 'hb.hungry_gap', when: { stock: { bread: { lt: 8 } }, season: ['Sunspill', 'Highsun'] }, once: 1,
          act: [{ log: 'The cove cooks have started grilling the whole catch. Nobody has seen a loaf in a week.' }, { quest: 'hb_bread_run' }] },
        { id: 'hb.barge', when: { stock: { bread: { lt: 6 } }, built: { gte: 4 }, after: 'hb.hungry_gap' }, once: 1, chance: 0.6,
          act: [{ log: 'A flat barge noses into the cove with sacks of flour. The bargeman wants a fair price and the news of the town.' }, { stock: { flour: [12, 20] } }, { purse: { chest: -60 } }] },
        { id: 'hb.red_lantern', when: { pop: { gte: 14 }, flag: 'quay.done' }, once: 1,
          act: [{ log: 'Someone has hung a red lantern under the western stilts. The wardens are looking the other way.' }, { event: 'shanty.lantern' }] },
        { id: 'hb.first_seer', when: { pop: { gte: 12 }, flag: 'quay.done' }, once: 1,
          act: [{ spawn: { cls: 'seer', at: 'gate' } }, { log: 'A seer has come down from the heights, curious about the river that meets the sea here.' }] },
      ],
    },

    // ------------------------------------------------------------------ 3. RUINS (an older city under the new one)
    ruins: {
      id: 'ruins', n: 'The Old Works', order: 3,
      blurb: 'Someone built here before. Half a stair, a fallen tower and cut stone lying where it fell. A few of you have come to see whether the river still wants a city.',
      tags: ['stone rich', 'story', 'late autumn'],
      expect: 'Plenty of stone, little else. Rebuild the old foundations brick by brick or build new. The cold is coming.',
      yearDay: { month: 8, off: [6, 24] },             // Reedfall: the days are shortening, winter looms
      dayFrac: [0.28, 0.33],
      player: { at: 'ruin', facing: 'ruin', camera: 'first', cine: true },
      people: {
        jobs: { builder: [1, 1], mason: [1, 2], quarrier: [1, 1], porter: [1, 1], farmer: [0, 1], cutter: [1, 1] },
        civic: [{ cls: 'scholar', job: '', n: [1, 1], tag: 'dig' }],
        extraJobs: [],
        arrivalsNeed: { bread: 1, beds: 1 },
      },
      buildings: [
        { kind: 'hall', n: 2, done: 1, site: { near: 'hall', r: [12, 40], prefer: 'worn' }, role: 'cottages' },
        { kind: 'ruin', n: 1, done: 0, variant: ['watchtower', 'granary', 'chapel', 'bathhouse'], site: { near: 'crown', r: [30, 90], prefer: 'terrace' }, role: 'the old work (ghost plan, rebuilt brick by brick)' },
        { kind: 'ruin', n: [1, 2], done: 0, variant: ['stair', 'cistern', 'wall'], site: { near: 'hall', r: [20, 70], prefer: 'terrace' }, role: 'lesser ruins' },
      ],
      stock: { rough: [110, 150], ashlar: [1500, 1900], log: [1, 3], beam: [50, 90], wheat: [0, 2], flour: [0, 2], bread: [14, 22] },
      purse: { chest: [1200, 1600], hearth: 500, tower: 500, granary: 100, player: [50, 90] },
      civicShift: -2,                                   // the first seer comes sooner: the ruin draws the curious
      mapFeatures: [
        { id: 'fallen_stone', do: 'props.scatter', kind: 'cut_stone', n: [18, 30], near: 'ruin', note: 'cut blocks lying around the ruin, free to haul (feeds ashlar stock)' },
        { id: 'broken_stair', do: 'ground.ghoststair', n: [1, 2], note: 'a stair of old steps that stops mid-air; can be completed (see terrace stairs)' },
        { id: 'moss', do: 'nature.moss', amount: 0.6, near: 'ruin', note: 'moss and ivy on the old stone' },
      ],
      tour: {
        stops: [
          { place: 'ruin', line: 'Someone built here before us. Look at how the stone was cut, then at how it fell.' },
          { place: 'quarry', line: 'Fallen blocks are free to haul. Stack them before the frost ruins the carts.' },
          { place: 'plaza', line: 'Keep the fires lit and the woodpile full. The cold comes quickly in Reedfall.' },
        ],
        firstQuest: 'ru_firewood',
        close: 'The old work will wait for you. The living town cannot, so start with the wood.',
      },
      quests: [
        { id: 'ru_firewood', title: 'Wood before the frost', hint: 'The cold is here and the woodpile is thin.', done: { stock: { log: { gte: 20 } } }, reward: { purse: { player: 20 } } },
        { id: 'ru_clear_old_work', title: 'Clear the old work', hint: 'Fallen stone covers the old foundations. Haul it clear and see what the builders left.', done: { flag: 'ruin.cleared' }, reward: { stock: { ashlar: 60 } } },
      ],
      hooks: [
        { id: 'ru.cave_reading', when: { event: 'seer.reading', flow: 'any', pop: { gte: 8 } }, once: 1,
          act: [{ log: 'The cave water bends toward the ruin. The first seer says the old builders chose this ground by the same sound.' }] },
        { id: 'ru.salvage_cache', when: { flag: 'ruin.cleared' }, once: 1, chance: 0.7,
          act: [{ log: 'Under the fallen lintel the diggers find a sealed jar of drips and a builder\'s tally stick.' }, { purse: { chest: [90, 160] } }] },
        { id: 'ru.cold_snap', when: { season: ['Dimwater', 'Ashtide'], stock: { log: { lt: 8 } } }, once: 1,
          act: [{ log: 'The first hard frost has come and the woodpile is thin. People are sleeping in their coats.' }, { quest: 'ru_firewood' }] },
        { id: 'ru.old_name', when: { flag: 'ruin.rebuilt' }, once: 1,
          act: [{ log: 'The scholar reads the old name off the rebuilt lintel aloud. Nobody in Oort has said it in a hundred years.' }, { event: 'story.deed', kind: 'festival' }] },
      ],
    },

    // ------------------------------------------------------------------ 4. MILL FORD (farms first, stone short)
    millford: {
      id: 'millford', n: 'Mill Ford', order: 4,
      blurb: 'Harvest country east of the gate. There is grain and a running mill, but the quarry is far, stone is dear, and the town can only grow as fast as you can haul.',
      tags: ['farming', 'logistics', 'bread rich'],
      expect: 'Bread is easy, stone is the whole game. Roads and carts matter early.',
      yearDay: { month: 7, off: [8, 26] },             // Lanternhaze: harvest
      dayFrac: [0.25, 0.29],
      player: { at: 'mill', facing: 'farm', camera: 'first', cine: true },
      people: {
        jobs: { builder: [1, 1], farmer: [2, 3], baker: [1, 1], porter: [2, 2], quarrier: [1, 1], mason: [0, 1] },
        civic: [{ cls: 'merchant', job: 'carter', n: [1, 1], tag: 'cart' }],
        extraJobs: ['miller'],
        arrivalsNeed: { bread: 1.5, beds: 1 },
      },
      buildings: [
        { kind: 'hall', n: 2, done: 1, site: { near: 'mill', r: [10, 40], prefer: 'flat' }, role: 'farm cottages' },
        { kind: 'bakery', n: 1, done: 1, site: { anchor: 'bakery' }, role: 'bakery' },
        { kind: 'hall', n: 1, done: 0.1, site: { near: 'mill', r: [10, 40], prefer: 'flat' }, role: 'first house' },
      ],
      stock: { rough: [3, 6], ashlar: [120, 200], log: [8, 14], beam: [220, 300], wheat: [60, 90], flour: [30, 50], bread: [90, 130] },
      purse: { chest: [1700, 2100], hearth: 900, tower: 200, granary: [500, 700], player: [90, 160] },
      civicShift: 0,
      mapFeatures: [
        { id: 'cart', do: 'carry.cart', n: 1, note: 'a hand cart at the mill (mounts and carts thread)' },
        { id: 'ford_footbridge', do: 'builders.bridge', at: 'ford', state: 'planned', note: 'a footbridge is planned at the ford; builders raise it when the detour is long enough' },
      ],
      tour: {
        stops: [
          { place: 'farm', line: 'Grain is the easy part here. The fields are full and the mill is turning.' },
          { place: 'mill', line: 'Flour, bread, and a granary that is nearly full. The town will not starve this year.' },
          { place: 'quarry', line: 'Stone is the whole game in Mill Ford. The quarry is a long walk, so plan the carts.' },
        ],
        firstQuest: 'mf_stone_cart',
        close: 'The harvest is in. Now go and bring back the stone.',
      },
      quests: [
        { id: 'mf_stone_cart', title: 'Stone for the builders', hint: 'There is bread for everyone and no block to lay. A cart to the quarry would change that.', done: { stock: { ashlar: { gte: 200 } } }, reward: { purse: { player: 20 } } },
      ],
      hooks: [
        { id: 'mf.stone_dry', when: { stock: { ashlar: { lt: 60 } }, built: { gte: 4 } }, once: 1,
          act: [{ log: 'The builders stand idle. There is bread for a hundred and not a block to lay.' }, { quest: 'mf_stone_cart' }] },
        { id: 'mf.glut', when: { stock: { bread: { gt: 200 } } }, once: 1,
          act: [{ log: 'The granary is overfull. The miller says a seer or a buyer from the lowlands would pay well for the surplus.' }] },
        { id: 'mf.buyer', when: { stock: { bread: { gt: 200 } }, pop: { gte: 10 }, after: 'mf.glut' }, once: 1, chance: 0.5,
          act: [{ spawn: { cls: 'merchant', at: 'gate' } }, { log: 'A lowland buyer rides in behind a string of empty carts.' }] },
      ],
    },
  };

  // ------------------------------------------------------------------ seeded stream (seeded hash only)
  function h32(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; h ^= h >>> 16; return h >>> 0; }
  const roll = (seed, ...k) => h32([seed >>> 0, 'scen', ...k].join('|')) / 4294967296;
  const isRange = v => Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number';
  const draw = (v, seed, ...k) => { if (!isRange(v)) return v; const lo = Math.min(v[0], v[1]), hi = Math.max(v[0], v[1]); return Math.floor(lo + roll(seed, ...k) * (hi - lo + 1)); };
  const drawF = (v, seed, ...k) => { if (!isRange(v)) return v; return v[0] + roll(seed, ...k) * (v[1] - v[0]); };
  const pickOf = (arr, seed, ...k) => arr[Math.floor(roll(seed, ...k) * arr.length)];

  const ids = () => Object.keys(S).sort((a, b) => S[a].order - S[b].order);
  const get = id => S[id] || S.greenledge;      // unknown ids fall back to the default; never throws

  function list() {
    return ids().map(id => { const s = S[id]; return { id, name: s.n, blurb: s.blurb, tags: s.tags.slice(), expect: s.expect, month: MONTHS[s.yearDay.month], default: !!s.default }; });
  }

  // resolve(): a concrete start for one world. Everything is a function of (id, seed) only, so a given seed always gives the same start.
  function resolve(id, seed) {
    const s = get(id); id = s.id; seed = seed >>> 0;
    const yd = s.yearDay, off = draw(yd.off, seed, id, 'dom');
    const plan = { v: VERSION, id, seed, name: s.n,
      yearDay: yd.month * 30 + off, month: MONTHS[yd.month], dayF: +drawF(s.dayFrac, seed, id, 'dayF').toFixed(3),
      player: Object.assign({}, s.player), jobs: {}, civic: [], stock: {}, purse: {}, buildings: [], features: [], civicShift: s.civicShift | 0,
      arrivalsNeed: Object.assign({}, s.people.arrivalsNeed), hooks: [], quests: JSON.parse(JSON.stringify(s.quests || [])), tour: JSON.parse(JSON.stringify(s.tour || { full: true })) };
    if (s.player.at === 'ruin') plan.player.at = 'ruin';
    for (const j of Object.keys(s.people.jobs)) { const n = draw(s.people.jobs[j], seed, id, 'job', j); if (n > 0) plan.jobs[j] = n; }
    s.people.civic.forEach((c, i) => { const n = draw(c.n, seed, id, 'civic', i); if (n > 0) plan.civic.push({ cls: c.cls, job: c.job, n, tag: c.tag }); });
    for (const k of Object.keys(s.stock)) plan.stock[k] = draw(s.stock[k], seed, id, 'stock', k);
    for (const k of Object.keys(s.purse)) plan.purse[k] = draw(s.purse[k], seed, id, 'purse', k);
    s.buildings.forEach((b, i) => {
      const n = draw(b.n, seed, id, 'bn', i); if (n < 1) return;
      for (let k = 0; k < n; k++) {
        const e = { kind: b.kind, done: isRange(b.done) ? +drawF(b.done, seed, id, 'bd', i, k).toFixed(2) : b.done, site: Object.assign({}, b.site), role: b.role, slot: i + '.' + k };
        if (e.site.r) e.site.r = draw(e.site.r, seed, id, 'bs', i, k);
        if (b.variant) e.variant = pickOf(b.variant, seed, id, 'bv', i, k);
        plan.buildings.push(e);
      }
    });
    s.mapFeatures.forEach(f => { const e = Object.assign({}, f); for (const key of Object.keys(e)) if (isRange(e[key])) e[key] = draw(e[key], seed, id, 'mf', f.id, key); plan.features.push(e); });
    s.hooks.forEach(h => { const e = JSON.parse(JSON.stringify(h)); if (e.chance != null) e.roll = +roll(seed, id, 'hook', h.id).toFixed(4); plan.hooks.push(e); });
    // resolve ranges inside hook actions too (stock and purse deltas)
    plan.hooks.forEach(h => h.act.forEach(a => { for (const g of ['stock', 'purse']) if (a[g]) for (const k of Object.keys(a[g])) if (isRange(a[g][k])) a[g][k] = draw(a[g][k], seed, id, 'ha', h.id, g, k); }));
    return plan;
  }

  // ------------------------------------------------------------------ hooks: conditions on state, never on a day number
  // state = { pop, built, stock:{bread,...}, season:'Sunspill', flow:'Steady', flags:{name:1}, events:['opening.done',...], jobs:{farmer:n}, hour }
  // `event` conditions match an event that happened since the last check (the caller passes state.events and clears it).
  const NUMOPS = { gte: (a, b) => a >= b, lte: (a, b) => a <= b, gt: (a, b) => a > b, lt: (a, b) => a < b, eq: (a, b) => a === b };
  const num = (v, c) => typeof c === 'number' ? v === c : Object.keys(c).every(op => NUMOPS[op] && NUMOPS[op](v, c[op]));
  function matches(w, st, fired) {
    if (w.pop && !num(st.pop | 0, w.pop)) return false;
    if (w.built && !num(st.built | 0, w.built)) return false;
    if (w.stock) for (const k of Object.keys(w.stock)) if (!num((st.stock && st.stock[k]) | 0, w.stock[k])) return false;
    if (w.jobs) for (const k of Object.keys(w.jobs)) if (!num((st.jobs && st.jobs[k]) | 0, w.jobs[k])) return false;
    if (w.season && !(st.season && w.season.indexOf(st.season) >= 0)) return false;
    if (w.flow && w.flow !== 'any' && w.flow !== st.flow) return false;
    if (w.flag && !(st.flags && st.flags[w.flag])) return false;
    if (w.event && !(st.events && st.events.indexOf(w.event) >= 0)) return false;
    if (w.after && !fired[w.after]) return false;
    return true;
  }
  function hooks(plan, savedFired) {
    const fired = Object.assign({}, savedFired || {}), pending = {};
    return {
      fired,
      // Returns the actions to apply this call. Chance hooks use the roll fixed at resolve time (so a seed decides, not the clock);
      // a hook that rolls against stays quiet for good, which keeps the world the same on every reload.
      check(st) {
        const out = [];
        for (const h of plan.hooks) {
          if (fired[h.id]) continue;
          if (!matches(h.when, st, fired)) continue;
          if (h.chance != null && h.roll >= h.chance) { fired[h.id] = 'skipped'; continue; }
          fired[h.id] = 1;
          for (const a of h.act) out.push(Object.assign({ hook: h.id }, a));
        }
        return out;
      },
    };
  }

  // ------------------------------------------------------------------ save section 'scenario' (version 1)
  // Stores the resolved plan, not just the id, so changing this data later cannot change an old game.
  const save = (plan, hk) => ({ v: VERSION, id: plan.id, plan, fired: hk ? Object.assign({}, hk.fired) : {} });
  function load(d) {
    if (!d || typeof d !== 'object') return migrate(null);
    if (d.plan && typeof d.plan === 'object' && S[d.plan.id] && Array.isArray(d.plan.hooks)) return { plan: d.plan, fired: d.fired && typeof d.fired === 'object' ? d.fired : {} };
    return migrate(d);
  }
  // Saves from before scenarios (or with junk in the section) become Greenledge with every hook marked as fired, so
  // an old game does not suddenly get story hooks it never had. The world seed comes from the 'world' section.
  function migrate(d, worldSeed) {
    const plan = resolve('greenledge', worldSeed != null ? worldSeed : (d && d.seed) || 0);
    plan.yearDay = 135; plan.dayF = 0.28;                 // the old fixed start, so an old save keeps its calendar
    const fired = {}; for (const h of plan.hooks) fired[h.id] = 'legacy';
    return { plan, fired, migrated: true };
  }

  return { VERSION, MONTHS, ANCHORS, DYNAMIC, JOBS, STOCK_KEYS, CLASSES, KINDS, data: S, ids, list, get, resolve, hooks, matches, save, load, migrate, roll };
})();
if (typeof module !== 'undefined') module.exports = SCEN;
