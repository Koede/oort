#!/bin/sh
# Makes pack.json (the three skinned base bodies) and npc-atlas.json (faces, hair, cloth patterns) again from the public VRoid samples.
#   sh oort-characters/rebuild.sh [output folder, default oort-characters/private]
# Then build the game with the real people:  OORT_PACK=oort-characters/private sh oort-game/qa/headless.sh
# The two files are not in this repository on purpose: they contain pixiv's model data, see "Licence" in README.md. The default output
# folder is ignored by git. Needs: curl, node, python3 with numpy and Pillow. Takes about a minute.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${1:-$HERE/private}
mkdir -p "$OUT"
OUT=$(cd "$OUT" && pwd)
W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
URL=https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable
get() { # get <A|B|C> <sha256>: the exact files the game was made from, anything else is refused
  curl -fsSL -o "$W/$1.vrm" "$URL/AvatarSample_$1.vrm"
  echo "$2  $W/$1.vrm" | sha256sum -c - >/dev/null || { echo "AvatarSample_$1.vrm is not the file this was written for" >&2; exit 1; }
}
get A b86b0b8a66d48911431d6f920a5211a974226f83aa672eca3f3dfade58ac346e
get B 4a271bd3b5a3d19e054fd113ee154635b72e7141f4a8ccbcdba3c7f9cea6ee8d
get C 395d5b04696e888f07bc856ae01bf72a974b7e773132c7443dc59d1688045b8a
mkdir "$W/npc"
cp "$HERE/conv2.js" "$HERE/pack.py" "$HERE/unpack_vrm.py" "$W/"
cp "$HERE/npc/extract_tex.py" "$HERE/npc/atlas.py" "$W/npc/"
cd "$W"
for k in A B C; do node conv2.js $k; done
python3 unpack_vrm.py
python3 pack.py
(cd npc && python3 extract_tex.py && python3 atlas.py)
cp pack.json npc/npc-atlas.json "$OUT/"
ls -l "$OUT/pack.json" "$OUT/npc-atlas.json"
