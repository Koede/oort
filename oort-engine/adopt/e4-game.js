// ---- engine E4: save sections for Kingdom of Oort ----
// Inlined inside the game closure just before "// ---------- seed the city ----------" (after the E2 wiring
// if present). Function wrappers here must run before seeding; everything else is called later.
// Data rules: OORT.save.codec keeps plain data and drops meshes; refs to agents, lots, trees, plots,
// caves, pieces and dialogue personas are saved by index.

// 1. Record the random state each building and each person was made from, so a load can remake
//    the same blueprint and the same face without saving geometry.
let SV_BSEED = null, SV_ASEED = null;
const svTry = f => { try { return f(); } catch (e) { return undefined; } };
blueprint = (f => function (L, kind) { if (SV_BSEED != null) seed = SV_BSEED; L.bseed = seed; return f(L, kind); })(blueprint);
person = (f => function (cls) { if (SV_ASEED != null) seed = SV_ASEED; const s0 = seed, a = f(cls); a.aseed = s0; return a; })(person);
queen = (f => function () { if (SV_ASEED != null) seed = SV_ASEED; const s0 = seed, a = f(); a.aseed = s0; return a; })(queen);

// 2. Reference tables
const svPieces = () => { const out = []; for (const L of lots) if (!L.done && L.ps) for (const p of L.ps) out.push(p); return out; };
OORT.save.codec.table('agents', () => agents);
OORT.save.codec.table('lots', () => lots);
OORT.save.codec.table('trees', () => trees);
OORT.save.codec.table('plots', () => plots);
OORT.save.codec.table('caves', () => CAVES);
OORT.save.codec.table('pieces', svPieces);
OORT.save.codec.table('npcs', () => (typeof DLG !== 'undefined' && DLG.npcs) || []);
OORT.save.codec.table('shopdefs', () => (typeof DLG !== 'undefined' && DLG.shops) || []);
// Purses inside EC are saved inside EC (not as refs), so EC can be rebuilt before anything points at them.

const SV_LOT_SKIP = ['ps', 'im', 'scaf', 'pile', 'mesh', 'pB', 'pT'];
const SV_AGENT_SKIP = ['g', 'la', 'ra', 'carry', 'orb', 'hi', '_hiOn', 'meshes'];
const svEnc = v => OORT.save.codec.encode(v), svInto = (t, d) => OORT.save.codec.decodeInto(t, d);

// inside a house the player stands in a pocket far below the town that no save can bring back (enter.js): keep the doorstep instead
const svDoorstep = () => { const d = typeof EN !== 'undefined' && EN.inside() && EN.out; return d ? Object.assign({}, PL, { x: d.x, z: d.z, y: hAt(d.x, d.z), vy: 0 }) : PL; };

// 3. Sections. Order: world first (stores, globals), then lots, then agents (which point at lots),
//    then systems that point at agents.
OORT.save.setGame(typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : 'v20');
OORT.save.meta(() => ({ worldSeed: WORLD_SEED, pop: agents.length, built, rising: lots.filter(l => l.active && !l.done).length,
  stores: { ...ST }, purse: svTry(() => EC.player.v), chest: svTry(() => EC.chest.v), smith: !!svTry(() => SM.arrived), bazaar: !!svTry(() => BZ.open), tod: TOD() }));

OORT.save.register('world', { version: 1, order: 10,
  save: () => ({ worldSeed: WORLD_SEED, seed, T, day, dayF, built, hungry, millT, lotT, upB, upT, mul, omen: svEnc(omen), ST: svEnc(ST),
    garb, shards, loreI, PL: svEnc(svDoorstep()), yaw, pitch, BS, spI, FK: typeof FK !== 'undefined' ? FK : 'hall', npcN: window.npcN || 0,
    logs: logs.slice(), seeded: lots.seeded || 0, lastDone: lots.lastDone || 0 }),
  load: d => {
    ({ T, day, dayF, built, hungry, millT, lotT, upB, upT, mul, garb, shards, loreI, yaw, pitch, BS, spI } = d);
    omen = OORT.save.codec.decode(d.omen); svInto(ST, d.ST); svInto(PL, d.PL); if (PL.y < -100) Object.assign(PL, { x: 9.6, z: -7.2, y: hAt(9.6, -7.2), vy: 0 }); if (typeof FK !== 'undefined') FK = d.FK; window.npcN = d.npcN;
    logs.length = 0; logs.push(...d.logs); lots.seeded = d.seeded; lots.lastDone = d.lastDone;
    $('spd').textContent = 'Time ×' + SPD[spI];
  } });

OORT.save.register('lots', { version: 1, order: 20,
  // _held: pieces taken by a builder but not yet placed (they come back in that builder's bag)
  save: () => lots.map(L => { const o = OORT.save.codec.encode(L, SV_LOT_SKIP);
    if (!L.done && L.ps) { const ix = new Map(L.ps.map((p, k) => [p, k])); o._held = []; for (const a of agents) if (a.lot === L && a.bag) for (const p of a.bag) if (ix.has(p)) o._held.push(ix.get(p)); }
    return o; }),
  load: (list, env) => {
    fast = true;
    try {
      for (const d of list) {
        SV_BSEED = d.bseed;
        const L = startLot(1, d.kind, { x: d.x, z: d.z, rot: d.rot });
        SV_BSEED = null;
        if (!L) { console.warn('[OORT save] could not rebuild lot', d.name); continue; }
        if (d.done) { L.n = L.placed = L.ps.length; L.b.off = false; complete(L, null, 1); }
        else { const held = new Set(d._held || []), n = Math.min(d.n | 0, L.ps.length); for (let k = 0; k < n; k++) if (!held.has(k)) place(L, L.ps[k], null); }
      }
    } finally { SV_BSEED = null; fast = false; }
    // second pass after every lot exists: plain fields and refs (builders come in with the agents section)
    lots.forEach((L, i) => { const d = list[i]; if (d) { const { builders, who, _held, ...rest } = d; svInto(L, rest); L._svB = builders; L._svW = who; } });
    const w = env.sections.world && env.sections.world.data;   // complete() counted the rebuilt buildings again
    if (w) { built = w.built; lots.lastDone = w.lastDone; }
  } });

OORT.save.register('agents', { version: 1, order: 30,
  save: () => agents.map(a => { const o = OORT.save.codec.encode(a, SV_AGENT_SKIP); if (a.carry && a.carry.visible) o._cv = 1; return o; }),
  load: list => {
    // people made at boot outside seeding (Selvari) are matched by class and name; the rest are made fresh
    const keep = new Map(), used = new Set();
    for (const a of agents) { const j = list.findIndex((d, k) => !used.has(k) && d.cls === a.cls && d.name === a.name); if (j >= 0) { used.add(j); keep.set(j, a); } else scene.remove(a.g); }
    const fresh = list.map((d, j) => {
      if (keep.has(j)) return keep.get(j);
      SV_ASEED = d.aseed != null ? d.aseed : null;
      const a = d.cls === 'queen' ? queen() : d.cls === 'guide' ? elf() : person(d.cls);
      SV_ASEED = null;
      return addAgent(a, d.x, d.z, {});
    });
    agents.length = 0; agents.push(...fresh);                 // saved order, so refs by index line up
    agents.forEach((a, j) => { const { _cv, ...d } = list[j]; svInto(a, d); if (a.g) a.g.position.set(a.x, a.y, a.z); if (a.carry) a.carry.visible = !!_cv; });
    for (const L of lots) { if (L._svB) L.builders = OORT.save.codec.decode(L._svB) || []; if (L._svW) L.who = OORT.save.codec.decode(L._svW); delete L._svB; delete L._svW; }
  } });

OORT.save.register('paths', { version: 1, order: 40,
  save: () => ({ tread: svEnc(tread), lvA: svEnc(lvA), paved: svEnc(paved), pvHold: svEnc(pvHold), PAVE: svEnc(PAVE), pvLaid }),
  load: d => {
    svInto({ tread, lvA, paved, pvHold }, { tread: d.tread, lvA: d.lvA, paved: d.paved, pvHold: d.pvHold });
    PAVE.length = 0; PAVE.push(...OORT.save.codec.decode(d.PAVE)); pvLaid = d.pvLaid;
    for (let c = 0; c < NC; c++) if (lvA[c]) dab(c, lvA[c]);   // repaint worn ground, gravel and cobbles (and their lamps)
    texDirty = 1;
  } });

OORT.save.register('nature', { version: 1, order: 45,
  save: () => ({ cut: trees.map(t => t.cut), plots: plots.map(p => [p.grow, p.tk]) }),
  load: d => {
    if (d.cut.length === trees.length) trees.forEach((t, i) => { t.cut = d.cut[i]; if (t.cut) setTree(t, .06); });
    if (d.plots.length === plots.length) plots.forEach((p, i) => { p.grow = d.plots[i][0]; p.tk = d.plots[i][1]; });
  } });

// Module state. Modules are declared later in the file (some as const), so each one is looked up
// when saving or loading, never now; a module missing from a build saves null and is skipped.
const svMod = (key, order, get, set) => OORT.save.register(key, { version: 1, order,
  save: () => { const cur = svTry(get); return cur == null ? null : svEnc(cur); },
  load: d => { if (d == null) return; const cur = svTry(get); if (cur && typeof cur === 'object' && !Array.isArray(cur) && d && typeof d === 'object' && !Array.isArray(d)) svInto(cur, d); else set(OORT.save.codec.decode(d)); } });
svMod('econ', 50, () => EC, v => { EC = v; });
svMod('inventory', 51, () => INV, () => {});
svMod('smith', 52, () => SM, v => { SM = v; });
svMod('hamlet', 53, () => HM, () => {});
svMod('bazaar', 54, () => BZ, () => {});
svMod('qol', 55, () => QL, v => { QL = v; });
svMod('options', 56, () => QO, v => { QO = v; });
OORT.save.register('quests', { version: 1, order: 57,
  save: () => ({ QS: svEnc(QS), QA: svEnc(QA) }), load: d => { svInto(QS, d.QS); QA.length = 0; QA.push(...OORT.save.codec.decode(d.QA)); } });
OORT.save.register('dialogue', { version: 1, order: 58,
  save: () => ({ FLAGS: svEnc(FLAGS), DUSED: svEnc(DUSED), dlgUp }), load: d => { FLAGS = OORT.save.codec.decode(d.FLAGS) || {}; DUSED.clear(); for (const k of OORT.save.codec.decode(d.DUSED)) DUSED.add(k); dlgUp = d.dlgUp; } });

// Views that modules build once when something first happens (rebuilt after a load)
OORT.save.register('views', { version: 1, order: 90, save: () => 0,
  load: () => {
    if (svTry(() => SM) && (SM.built || SM.arrived)) smBuild();
    if (svTry(() => BZ)) { if (BZ.floor) bzPaint(); if (BZ.gates) { BZ.gates = 0; bzGates(); } for (const s of BZ.stalls) bzBuild(s); }
  } });

// The game's own random stream comes back last, after every rebuild above has drawn from it.
OORT.save.register('rng', { version: 1, order: 99, save: () => seed, load: d => { seed = d; } });
