// Bundles src/ into dist/oort-engine.js (one IIFE, global OORT).
// Usage: node build.mjs   (needs esbuild: npm i esbuild, or set ESBUILD=/path/to/esbuild)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const bin = process.env.ESBUILD || 'node_modules/.bin/esbuild';
execFileSync(bin, ['src/bundle.js', '--bundle', '--format=iife', '--target=es2019', '--legal-comments=none',
  '--outfile=dist/oort-engine.js', '--log-level=warning'], { stdio: 'inherit' });
const v = JSON.parse(readFileSync('package.json', 'utf8')).version;
let s = readFileSync('dist/oort-engine.js', 'utf8');
if (s.includes('</script')) throw new Error('bundle contains </script and cannot be inlined');
writeFileSync('dist/oort-engine.js', `/* Kingdom of Oort engine ${v}, built ${new Date().toISOString().slice(0, 10)}. Source: oort-engine/src. Do not edit. */\n` + s);
console.log('dist/oort-engine.js', (s.length / 1024).toFixed(1), 'KB');
