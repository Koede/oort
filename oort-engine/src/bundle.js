// Entry for dist/oort-engine.js: defines the single global OORT.
import OORT, { createEngine } from './index.js';
OORT.createEngine = createEngine;   // for tests and tools that want a private instance
globalThis.OORT = OORT;
