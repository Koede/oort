#!/bin/sh
# Build the game and run qa/check.js with no licensed asset pack (cloud sessions, CI, a fresh clone).
#   sh qa/headless.sh [extra node args for check.js]
# The build hardcodes /mnt/project-files/..., so it runs in a private mount namespace where that path is this
# clone (the shared folder is never touched). The character models and NPC atlas are replaced by plain-box stand-ins
# from qa/stub/mkstub.js. Compile, lint, smoke, frame-loop and save checks all run; how people LOOK is not tested.
# To build with the real people, make the pack with oort-characters/rebuild.sh and set OORT_PACK to its folder.
# Needs: python3, node with playwright, and `unshare -m` (root or user namespaces). Output: $OORT_SCRATCH/kingdom-of-oort.html
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
S=${OORT_SCRATCH:-/tmp/oort-headless}
rm -rf "$S" && mkdir -p "$S"
cp "$ROOT"/oort-game/src/*.py "$ROOT"/oort-game/src/*.js "$ROOT"/oort-game/src/*.html "$ROOT"/oort-game/src/*.json "$S"/
if [ -n "$OORT_PACK" ]; then cp "$OORT_PACK/pack.json" "$OORT_PACK/npc-atlas.json" "$S"/; else node "$ROOT/oort-game/qa/stub/mkstub.js" "$S"; fi
sed -i "s#/mnt/project-files/oort-characters/npc/npc-atlas.json#$S/npc-atlas.json#" "$S/build.py"
(cd "$ROOT" && node oort-assets/models/build.mjs >/dev/null)
unshare -m sh -c "mkdir -p /mnt/project-files && mount --bind '$ROOT' /mnt/project-files && cd '$S' && python3 build.py"
node "$ROOT/oort-game/qa/check.js" "$S/kingdom-of-oort.html" "$@"
