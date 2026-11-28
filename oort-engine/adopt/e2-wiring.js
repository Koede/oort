// ---- engine E2 wiring: every module registers here instead of being string-patched into base.html ----
// Inlined by build.py just before "// ---------- seed the city ----------", inside the game closure,
// so it can name module functions (hoisted) and runs before seeding fires 'world.seeded'.

// time: copy the clock into the game globals first in every step, so dawn and hour work see fresh time
OORT.on('pre', 'time', simTime, { order: 0 });
// dawn order kept from today: smith, paver, then the core dawn (bread, regrowth, steward, hmArrive)
OORT.on('dawn', 'smith', smDawn, { order: 10 });
OORT.on('dawn', 'paver', pvDawn, { order: 20 });
OORT.on('dawn', 'core', dawn, { order: 30 });
// payday once a day at 17:00 (dayF .708), after that hour's production ticks
OORT.on('hour', 'payday', ecPayday, { at: 17 });
// per step: economy bookkeeping, then the town (registered as 'sim' at start-up)
OORT.on('tick', 'econ', ecTick, { order: 40 });
// per frame (view only)
OORT.on('frame', 'dialogue', dt => dlgTick(dt));
OORT.on('frame', 'worksite', dt => wsTick(dt));

// agent jobs: the first handler that returns a value takes the agent's turn
OORT.handle('agent.job', 'smith', (a, dt) => a.job === 'smith' ? (smTick(a, dt), true) : undefined, { order: 10 });
OORT.handle('agent.job', 'paver', (a, dt) => a.job === 'paver' ? (pvTick(a, dt), true) : undefined, { order: 20 });
OORT.handle('agent.job', 'hamlet-full', a => hmFull(a) ? (a.t = 4, true) : undefined, { order: 90 });
// work times and limits
OORT.filter('work.time', 'tools', (t, a) => t / toolM(a));
OORT.filter('craft.ok', 'hamlet', (ok, m) => ok && !hmCap(m));
OORT.filter('lot.canStart', 'econ', ok => ok && ecCanFund());
OORT.filter('lot.max', 'econ', () => ecMaxLots());
OORT.filter('ledger.text', 'econ', t => EC ? ecLedger() : t);
// goods and world events
OORT.sub('goods.delivered', e => ecDeliver(e.L, e.res, e.n));
OORT.sub('goods.made', e => ecMade(e.good, e.n));
OORT.sub('world.seeded', () => pvSeed());
OORT.sub('hud', () => { $('purse').textContent = ecHud(); });
// keys 1 to 9 answer dialogue first; unanswered 1 to 7 still teleport
OORT.handle('key.digit', 'dialogue', n => dlgKey(n) ? true : undefined);
// job titles for the HUD
Object.assign(JT, { paver: 'laying gravel and cobbles on the busiest paths', smith: 'forging iron tools by the mason\'s yard' });
