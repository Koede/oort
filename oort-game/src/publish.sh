#!/bin/sh
# Build, run the pre-publish checks, and make the private page. Publish ONLY if this exits 0.
# Rules (Forest, 27 Nov): no duplicate globals across modules, every save from an earlier GAME_VERSION must load
# (add a migration in that section's load() when save data changes; qa/saves keeps one save per version),
# keep RNG streams stable (never delete a dead rnd() call; new modules use their own seeded stream).
set -e
cd /home/claude/pub && cp /mnt/project-files/oort-game/src/*.py /mnt/project-files/oort-game/src/*.js /mnt/project-files/oort-game/src/*.html /mnt/project-files/oort-game/src/*.json . 2>/dev/null || true
python3 build.py
node /mnt/project-files/oort-game/qa/check.js /home/claude/pub/kingdom-of-oort.html
OORT_HTML=/home/claude/pub/kingdom-of-oort.html node /mnt/project-files/oort-game/qa/shots.js > /tmp/shots.log 2>&1 || true; tail -14 /tmp/shots.log; if grep -E '^(missing|fail|error)' /tmp/shots.log >/dev/null; then echo 'SHOTS FAILED: do not publish'; exit 1; fi
mkdir -p private && sed 's#<title>[^<]*</title>#<title>Oort Private Build</title>#' kingdom-of-oort.html > private/oort-private.html
echo READY private/oort-private.html
