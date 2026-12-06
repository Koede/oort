// Randomness and day-trigger lint (issue #59, Forest 27 Nov rules).
//   node qa/lint.js                 check the game sources against qa/lint-baseline.json (exit 1 on any NEW hit)
//   node qa/lint.js --write-baseline  record the current hits as the accepted baseline (do this only on purpose)
// Rules:
//  R1  Math.random in a player-visible choice. Seeded rnd() streams are the rule (Forest: seeded variation every game).
//  R2  a day NUMBER compared in game logic (day >= 8, clock.day === 804). Triggers come from dawn, events and clock state, not day numbers.
// Allowed without a baseline entry:
//  - a line that carries the marker `cosmetic` in a comment on the same line (e.g. `Math.random() // cosmetic`), for sparks, bubbles, snow, dust
//  - files whose name is cosmetic (sparks, bubbles, snow, dust, gull, bird, firefly, footstep, particle)
//  - test files (test-*.js, *.test.js, *.browser-test.js), which assert on day numbers on purpose
// The baseline is keyed on file + trimmed line text (not line number), so unrelated edits do not shift it.
const fs = require('fs'), path = require('path');
const GAME = path.resolve(__dirname, '..');
const BASELINE = path.join(__dirname, 'lint-baseline.json');
const COSMETIC_FILE = /sparks|bubble|snow|dust|gull|bird|firefl|footstep|particle/i;
const TEST_FILE = /(^|[\\/])test-|\.test\.js$|\.browser-test\.js$/;
const R1 = /Math\.random\s*\(/;
// a day number compared with a literal, not the words "day" inside other identifiers (e.g. holiday, today)
const R2 = /(?<![\w$])(?:[\w$]+\.)*day\s*(?:===|!==|==|!=|>=|<=|>|<)\s*\d+\b/;

function sources() {
  const dirs = [GAME, path.join(GAME, 'modules')];
  const out = [];
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith('.js')) continue;
      const full = path.join(d, f);
      if (!fs.statSync(full).isFile()) continue;
      out.push({ rel: path.relative(GAME, full).split(path.sep).join('/'), full, name: f });
    }
  }
  return out;
}

// returns [{rule, file, line, text}] for every lint hit that is not allowed
function scan() {
  const hits = [];
  for (const s of sources()) {
    if (TEST_FILE.test(s.rel) || COSMETIC_FILE.test(s.name) || /\.pre[-.]/.test(s.name)) continue;  // backups of old versions are not built
    const lines = fs.readFileSync(s.full, 'utf8').split('\n');
    lines.forEach((raw, i) => {
      if (/cosmetic/.test(raw)) return;
      const text = raw.trim();
      if (text.startsWith('//')) return;
      if (R1.test(raw)) hits.push({ rule: 'R1', file: s.rel, line: i + 1, text });
      if (R2.test(raw)) hits.push({ rule: 'R2', file: s.rel, line: i + 1, text });
    });
  }
  return hits;
}

const key = h => h.rule + ' ' + h.file + ' | ' + h.text;

function main() {
  const hits = scan();
  if (process.argv.includes('--write-baseline')) {
    const keys = [...new Set(hits.map(key))].sort();
    fs.writeFileSync(BASELINE, JSON.stringify({ note: 'accepted R1/R2 hits; shrink over time, never grow without a decision', keys }, null, 1) + '\n');
    console.log(`wrote ${keys.length} baseline entries (${hits.length} raw hits) to ${path.relative(GAME, BASELINE)}`);
    return 0;
  }
  const base = new Set(fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')).keys : []);
  const fresh = hits.filter(h => !base.has(key(h)));
  const fixed = [...base].filter(k => !hits.some(h => key(h) === k));
  console.log(`lint: ${hits.length} hits, ${hits.length - fresh.length} accepted by baseline, ${fresh.length} new`);
  for (const h of fresh) console.log(`  NEW ${h.rule} ${h.file}:${h.line}  ${h.text.slice(0, 140)}`);
  if (fixed.length) console.log(`  ${fixed.length} baseline entries no longer hit (run --write-baseline to shrink the list)`);
  return fresh.length ? 1 : 0;
}

if (require.main === module) process.exit(main());
module.exports = { scan, main };
