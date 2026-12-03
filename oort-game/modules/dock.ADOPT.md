# dock: adoption note (Tidewrack boardwalks joined to the Quay pad; 3 Dec 2026)

Report: "none of the docks are connecting, 3 separate docks, and a shantytown in the middle of the water with no dock connection."

## Root cause
Tidewrack's boardwalk (`shantytown.js` `twBoardwalk`) is two stubs on the z 13 lane: west x -30..-8 and east x 12.6..31. The Quay pad (`pierworks.js` staticRects, x -10..10, z 8..22) sits between them. The west stub overlaps the pad, so it is joined. The east stub stops at x 12.6, leaving a 2.6 m gap of open water to the pad's edge at x 10. Nothing joins it. The pier (x ±1.5, from the pad's south edge at z 22) never touches the lane. So the east boardwalk and its shacks float on their own stilts with no way to reach the pad, and the pier is a third island. Residents walk the z 13 lane (`tidewrack2.js` route), so the east shacks have no route to anything.

## Fix (src/adopt/dock.py)
A bay deck, x 9.6..12.8 on the z 13 lane, at the boardwalk height (TW_Y -10.4), with four stilts to the sea and a rail each side and one lamp. It is built by wrapping `SHANTY.init`, so it goes up with the boardwalks. After this, one network: west stub, pad, pier root, bay, east stub. Nothing else changes.

Known step: the bay is 0.6 m above the pad top (-11), so stepping from the pad onto the lane is a small rise, the same step the west stub already has.

## Test (modules/dock.test.js, 4 checks, node)
- every deck (pad, pier root, both stubs, bay) is one connected component;
- without the bay the component splits (the test would catch a lost join);
- every shack plot (TW_PLOTS footprint) is within 1 m of a deck;
- a walk from the east stub to the pier runs over decks only.
Geometry is copied from the source files; update the test if those numbers change.

## Build and QA (scratch copy, not published)
- `OORT_ADOPT=./adopt python3 build.py`: builds, the dock group is inlined once.
- `qa/check.js`: compile of 10 inline scripts passes. The lint step fails on `e4-tsave.js:21`, `econ.pre-fiscal.js:47`, `econ.pre-tune.js:45`, which the dock module does not touch (dock.py has no Math.random). The check stops before the smoke step because lint failed.
- `qa/smoke.js`: 15 pass. SM-02 and SM-17 fail only because the scratch copy has no `pack/` folder (environment). SM-11b (builder rule) and SM-12 (step cost, 8 steps over 20 ms) are sim and perf checks the dock does not touch; not compared against a baseline build yet.
- Visual review: NOT COMPLETE. The shots I took (dock-bay-day, dock-bay-dusk, dock-bay-wide-day, dock-w, dock-e) frame the Quay, the Cove Stair and Dawnmere Hall, and no Tidewrack shacks show in any frame. Camera spots in qa/shots.config.js are not yet pointed at the shanty. Per the visual-review rule this is open, not done.

## Not done here (decision for Forest)
Dynamic growth of the dock network (Forest: "I want the peers to grow dynamically as well, maybe"). Pier pieces already grow by demand (pierworks.js). Joins and new boardwalk bays are fixed today. Growth rule is a decision card.
