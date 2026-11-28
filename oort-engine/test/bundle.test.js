// The built bundle defines the global OORT and works without a DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('dist bundle defines OORT with the contract names', () => {
  const ctx = { console, performance }; ctx.globalThis = ctx;
  vm.runInNewContext(readFileSync(new URL('../dist/oort-engine.js', import.meta.url), 'utf8'), ctx);
  const O = ctx.OORT;
  for (const k of ['save', 'filter', 'apply', 'handle', 'first', 'init', 'frame', 'afterRender', 'clock', 'on', 'off', 'job', 'emit', 'post', 'sub', 'rng', 'perf', 'version'])
    assert.ok(O[k] != null, k);
  for (const k of ['advance', 'run', 'runUntil', 'runSliced', 'save', 'load']) assert.equal(typeof O.clock[k], 'function', k);
  assert.equal(typeof O.rng.legacy, 'function');
  let n = 0; O.on('tick', 't', () => n++); O.clock.run(1); assert.equal(n, 10);
});
