# adopt group: castlesim (sim port, 5 Dec 2026). Runs inside build.py via exec (rep, s available).
# Found by porting the top-down sim: fields stop spreading. grain.js gnSite() throws out every candidate that has no worn
# path (tread >= 6) within 10 to 14 m, and the worn-path overhaul keeps new ground clean, so at 300 people (8 plots feed
# 288) the 'field' call returned null every dawn (headless: 0 of 20 tries; with free:1 20 of 20). Bread ran out and growth stalled
# well before the castle gates (C2 pop 450). Fix: if the path-hugging pass finds nothing, retry the same box with free:1
# (same slope, same footprint test, same seeded gnR stream). The new field then draws its own path as farmers walk to it.
rep("const s=gnSite('field',plots.map(p=>[p.x,p.z]),{L:30,reach:40,slope:1.4,box:[84,172,-64,-8]});",
    "const s=gnSite('field',plots.map(p=>[p.x,p.z]),{L:30,reach:40,slope:1.4,box:[84,172,-64,-8]})||gnSite('field',plots.map(p=>[p.x,p.z]),{L:30,reach:40,slope:1.4,box:[84,172,-64,-8],free:1});")
