// ---------- player skills and perks: haggle, climb, hunt and craft grow from use; a few perks unlock at levels (see pskills.ADOPT.md) ----------
// Forest, 27 Nov 2026: skills improve from use (haggling, climbing, hunting, crafting) plus a few perks. Only the player has these.
// Townsfolk, hired hands and crafting recipe lines keep their own numbers (crafting.js CRAFT.skill is read, never written).
// Rules: no Math.random (outcomes are the caller's seeded hash); daily gain cap per skill so grinding one action stops paying; saves migrate.
(function (root) {
  'use strict';
  const VER = 1;
  const SKILLS = ['haggle', 'climb', 'hunt', 'craft'];
  const LEVEL_XP = [0, 20, 60, 120, 200, 300];      // level n is reached at LEVEL_XP[n]; max level 5
  const DAY_CAP = 25;                                // xp per skill per game day
  // xp per use. Keys are the event names the game calls PSK.act() with.
  const GAIN = {
    haggleWin: { skill: 'haggle', xp: 6 },
    haggleLose: { skill: 'haggle', xp: 2 },
    climbLedge: { skill: 'climb', xp: 1 },
    huntKill: { skill: 'hunt', xp: 5 },
    huntTrack: { skill: 'hunt', xp: 1 },
    craftDone: { skill: 'craft', xp: 3 },
    craftFine: { skill: 'craft', xp: 2 }
  };
  // Perks: unlocked when the skill reaches the level. op 'add' sums, 'mul' multiplies (base 1).
  const PERKS = [
    { id: 'tongue', name: 'Tongue for Coin', skill: 'haggle', level: 2, key: 'haggleWin', op: 'add', value: 5 },
    { id: 'old-dealer', name: 'Old Dealer', skill: 'haggle', level: 4, key: 'haggleDisc', op: 'add', value: 0.02 },
    { id: 'sure-foot', name: 'Sure Foot', skill: 'climb', level: 2, key: 'slopeSpeed', op: 'add', value: 0.05 },
    { id: 'porter-back', name: "Porter's Back", skill: 'climb', level: 3, key: 'carryKg', op: 'add', value: 10 },
    { id: 'goat-stride', name: 'Goat Stride', skill: 'climb', level: 4, key: 'reach', op: 'add', value: 1 },
    { id: 'quiet-step', name: 'Quiet Step', skill: 'hunt', level: 2, key: 'fleeMul', op: 'mul', value: 0.9 },
    { id: 'clean-shot', name: 'Clean Shot', skill: 'hunt', level: 4, key: 'yieldBonus', op: 'add', value: 1 },
    { id: 'fine-hands', name: 'Fine Hands', skill: 'craft', level: 3, key: 'fineChance', op: 'add', value: 0.1 }
  ];
  const ENV = {
    day: () => 0,            // game day number; the game wires OORT.clock
    craftLevel: null,        // () => best crafting line level (wired to CRAFT.skill)
    emit: null               // (name, payload) => void; emits 'pskill.level'
  };
  const blank = () => ({ xp: { haggle: 0, climb: 0, hunt: 0, craft: 0 }, today: { day: -1, gained: { haggle: 0, climb: 0, hunt: 0, craft: 0 } } });
  let S = blank();

  const levelOfXp = xp => { let l = 0; while (l < LEVEL_XP.length - 1 && xp >= LEVEL_XP[l + 1]) l++; return l; };
  function level(skill) {
    if (!SKILLS.includes(skill)) return 0;
    let l = levelOfXp(S.xp[skill]);
    if (skill === 'craft' && typeof ENV.craftLevel === 'function') {
      const c = +ENV.craftLevel(); if (Number.isFinite(c)) l = Math.max(l, Math.min(5, Math.floor(c)));
    }
    return l;
  }
  function rollDay() {
    const d = +ENV.day() || 0;
    if (S.today.day !== d) S.today = { day: d, gained: { haggle: 0, climb: 0, hunt: 0, craft: 0 } };
  }
  // Add xp for a skill, capped per game day. Returns the xp actually added.
  function gain(skill, amount, why) {
    if (!SKILLS.includes(skill) || !(amount > 0)) return 0;
    rollDay();
    const room = Math.max(0, DAY_CAP - S.today.gained[skill]);
    const add = Math.min(amount, room);
    if (add <= 0) return 0;
    const before = level(skill);
    S.xp[skill] += add; S.today.gained[skill] += add;
    const after = level(skill);
    if (after > before && typeof ENV.emit === 'function') ENV.emit('pskill.level', { skill, level: after, why: why || '' });
    return add;
  }
  // The game calls act('huntKill') etc. at the moment the thing happens.
  function act(event) { const g = GAIN[event]; return g ? gain(g.skill, g.xp, event) : 0; }
  function unlocked(p) { return level(p.skill) >= p.level; }
  // Sum of the effect over unlocked perks. Missing keys give the neutral value (0 for add, 1 for mul).
  function effect(key) {
    const def = PERKS.find(p => p.key === key);
    if (!def) return 0;
    let acc = def.op === 'mul' ? 1 : 0;
    for (const p of PERKS) {
      if (p.key !== key || !unlocked(p)) continue;
      if (p.op === 'mul') acc *= p.value; else acc += p.value;
    }
    return acc;
  }
  // Optional helpers: a caller adds one line where its own number is set. Each returns the base unchanged when no perk applies.
  const hooks = {
    haggleWin: base => (+base || 0) + effect('haggleWin'),            // percent points, e.g. 35 -> 40
    haggleDisc: base => Math.max(0, (+base || 0) + effect('haggleDisc')), // share off the posted price
    fleeMul: base => (+base || 0) * (effect('fleeMul') || 1),
    yieldBonus: base => Math.max(0, Math.round((+base || 0) + effect('yieldBonus'))),
    fineChance: base => Math.min(1, (+base || 0) + effect('fineChance')),
    slopeSpeed: base => (+base || 0) + effect('slopeSpeed'),
    reach: base => (+base || 0) + effect('reach')
  };
  function perks() {
    return PERKS.map(p => ({ id: p.id, name: p.name, skill: p.skill, level: p.level, have: unlocked(p) }));
  }
  function summary() {
    return SKILLS.map(s => {
      const lv = level(s), cur = LEVEL_XP[Math.min(lv, LEVEL_XP.length - 1)];
      const next = lv >= LEVEL_XP.length - 1 ? null : LEVEL_XP[lv + 1];
      return { skill: s, level: lv, xp: S.xp[s], intoLevel: S.xp[s] - cur, toNext: next == null ? 0 : next - S.xp[s] };
    });
  }

  function clampXp(v) { return Number.isFinite(+v) && +v >= 0 ? Math.min(+v, LEVEL_XP[LEVEL_XP.length - 1]) : 0; }
  function save() { return { v: VER, xp: Object.assign({}, S.xp), today: { day: S.today.day, gained: Object.assign({}, S.today.gained) } }; }
  function load(d) {
    S = blank();
    if (!d || typeof d !== 'object') return false;
    const v = +d.v || 0;
    const mig = migrate[v] || migrate[0];
    const next = mig(d);
    if (!next || !next.xp) return false;
    for (const s of SKILLS) S.xp[s] = clampXp(next.xp[s]);
    if (next.today && Number.isFinite(+next.today.day)) {
      S.today.day = +next.today.day;
      for (const s of SKILLS) S.today.gained[s] = Math.max(0, Math.min(DAY_CAP, +(next.today.gained && next.today.gained[s]) || 0));
    }
    return true;
  }
  // migrate[v] turns a save written at version v into the current shape. Version 0 had no pskills section.
  const migrate = {
    0: d => d,   // version 0 had no pskills section; any xp it carries is kept, missing skills read 0
    1: d => d
  };
  function reset() { S = blank(); }

  const API = { VER, SKILLS, LEVEL_XP, DAY_CAP, GAIN, PERKS, ENV, act, gain, level, effect, hooks, perks, summary, save, load, migrate, reset,
    _state: () => S };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.PSK = API;
})(typeof window !== 'undefined' ? window : globalThis);
