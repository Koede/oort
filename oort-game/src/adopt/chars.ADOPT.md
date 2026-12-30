# chars adopt: one rigged base, one set of poses (issues #31 and #78)

Files: `src/adopt/chars.py` (build.py execs it after the other groups), `modules/charpose.js` (the poses), `src/chars.js` (`hiPose`, `hiGenome`), `modules/lodperson.js` (the far puppet).

- **One set of poses.** `CPOSE.solve` in `modules/charpose.js` turns what the sim says about a person (`a.climb`, `a.sit`, `a.carry`, `a.swing`, `a.st`, `a.mv`) into joint angles. The skinned figures (Selvari and the Queen on VRoid A and B, the townsfolk on A, B and C) and the far puppets both read them, so nobody changes what they are doing when the detail level changes.
- **Poses:** idle (weight shifts, folded hands, a hand on the hip, gestures while talking), walk, climb (a hand stays on its rung while the body rises), sit on a seat, sit on the ground, work (pick, axe, reaping, kneading, sawing, tamping, mallet, bricklaying at the height of the course), and loads (hod, one or two shoulders, both hands, handcart). A pose change crossfades over 0.24 s.
- **Hands and feet** are placed by two-bone reach from the figure's own bone lengths, so children, elders and tall people all hold the rung, the hod handle or the cart. The lower foot is always on the ground.
- **Sitting:** `a.seat` is the height of the seat in metres. Without it people sit on the ground, because most of them rest where there is no bench (they used to float at bench height). Hesper Lowe now sits on her own chair.
- **Low rig:** the old figure of cylinders got the walk with the knee bending on the way forward, and no longer throws when a robed person climbs. It is now only seen for a moment while a leading figure is being built.

## Checks
- `node modules/charpose.test.js`: every pose for three body sizes (angles are numbers, elbows and knees bend the right way, no arm sticks straight out, feet on the ground, hands stay on rungs).
- `OORT_HTML=<built game> node qa/people-orbit.js [climb,hod,push,work,sit,walk,selvari,queen,crowd]`: finds somebody really doing each thing and circles them; `TIME=dusk` for the dusk frames. Needs the real character files, see `oort-characters/README.md`.

## Known gaps
- Long robes fold with two legs only, so a robe can clip a little on a ladder or on the ground.
- Loads on far puppets hang from the default shoulder height, not from each person's own.
