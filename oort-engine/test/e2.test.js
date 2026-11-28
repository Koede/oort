// E2 tests: extension points and the pre phase. Run: node --test test/e2.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/index.js';

test('filters chain in order and pass extra args', () => {
  const E = createEngine();
  assert.equal(E.apply('work.time', 12, {}), 12);              // nothing registered
  E.filter('work.time', 'tools', (t, a) => t / a.m, { order: 20 });
  E.filter('work.time', 'hunger', (t, a) => t * (a.hungry ? 1.5 : 1), { order: 10 });
  assert.equal(E.apply('work.time', 12, { m: 2, hungry: 1 }), 9);  // (12*1.5)/2
  E.filter('work.time', 'tools', t => t);                     // same name replaces
  assert.equal(E.apply('work.time', 12, { m: 2 }), 12);
});

test('handlers: first defined result wins, in order', () => {
  const E = createEngine(); const ran = [];
  E.handle('agent.job', 'smith', a => { ran.push('smith'); return a.job === 'smith' ? 'forge' : undefined; }, { order: 10 });
  E.handle('agent.job', 'paver', a => { ran.push('paver'); return a.job === 'paver' ? 'pave' : undefined; }, { order: 20 });
  E.handle('agent.job', 'full', () => { ran.push('full'); return undefined; }, { order: 30 });
  assert.equal(E.first('agent.job', { job: 'paver' }), 'pave');
  assert.deepEqual(ran, ['smith', 'paver']);
  assert.equal(E.first('agent.job', { job: 'mason' }), undefined);
  assert.equal(E.first('nothing.here', 1), undefined);
  const off = E.handle('agent.job', 'all', () => false, { order: 0 });
  assert.equal(E.first('agent.job', { job: 'paver' }), false);  // false is a result
  off(); assert.equal(E.first('agent.job', { job: 'paver' }), 'pave');
});

test('pre runs before dawn and hour in the same step, so they see fresh time', () => {
  const E = createEngine(); const g = { day: 0, dayF: 0 }, seen = [];
  E.on('pre', 'time', (dt, c) => { g.day = c.day; g.dayF = c.dayF; });
  E.on('dawn', 'core', d => seen.push(['dawn', d, g.day]));
  E.on('hour', 'payday', () => seen.push(['pay', g.day, +g.dayF.toFixed(4)]), { at: 17 });
  E.on('tick', 'sim', () => {});
  E.clock.run(480 * 2);
  assert.deepEqual(seen.map(s => s[0] + s[1]), ['pay1', 'dawn2', 'pay2', 'dawn3']);
  for (const s of seen) if (s[0] === 'dawn') assert.equal(s[1], s[2]);       // game day already updated
  for (const s of seen) if (s[0] === 'pay') assert.ok(s[2] >= 0.7083 && s[2] < 0.7085);
});

test('coarse sim(dt) steps still fire every crossed dawn and the 17:00 hook once a day', () => {
  const E = createEngine(); let pays = 0, dawns = 0;
  E.on('dawn', 'd', () => dawns++); E.on('hour', 'p', () => pays++, { at: 17 });
  for (let i = 0; i < 480 * 3 / 0.25; i++) E.clock.run(0.25, { step: 0.25 });  // like sim(.25) in a loop
  E.clock.run(480 * 2, { step: 480 * 2 });                                      // one huge step like tsm.js
  assert.equal(dawns, 5); assert.equal(pays, 5);
});
