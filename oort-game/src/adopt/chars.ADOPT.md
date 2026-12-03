# chars adopt (issue #31): hod carry and ladder climb on the hi-detail figure

File: src/adopt/chars.py (build.py execs it after the other groups). Patches chars.js text inside hiPose.

- Hod carry: when a.carry is visible (a hod or beam) and the figure is not holding a staff, both arms come forward at chest height (upper arm -0.75 forward, elbow -1.0) with a small bob while walking.
- Ladder climb: when a.climb is set, arms alternate reach (upper arm -1.9 +/- 0.5) and legs alternate knee lifts on the same phase.
- Staff hold, normal arm swing and the far puppet model are unchanged.

Status: builds, qa/check.js passes. NOT yet visually verified at close range: the plaza and mason's yard stills show people too small to judge the poses. A close-up spot on a worker is still needed.
