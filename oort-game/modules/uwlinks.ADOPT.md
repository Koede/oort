# ADOPT: links and galleries, the Hanging Streets batch 3 (`modules/uwlinks.js` + `src/adopt/uwlinks.py`)

3 Dec 2026, thread "Grow links and galleries between balconies". Design: "The Hanging Streets: Oort's vertical city" (Claude Doc 4s6wjqp8idUB1isdcjTZwU), "How it grows" 2 (link score), 3 (galleries), 5 (second tier), 6 (decay and repair), and Forest's defaults: public once linked with a household gate option, two levels with the second only after the first is dense.

Files: `modules/uwlinks.js` (pure, no THREE, no globals but `UWL`), `src/adopt/uwlinks.py` (glue, one IIFE plus three `var`s), `modules/uwlinks.test.js` (36 node checks), `qa/uwlinks-orbit.js` (visual review on a test street). Nothing in `build.py`, `base.html` or other groups' files.

## Adopting

`uwlinks.py` sits in `src/adopt/HOLD.txt` until core adopts it: remove that line to switch it on. Needs batch 1 (`balcony.py`) and batch 2 (`upperwalk.py`) in the build; the file is named to sort after both (`uwlinks.py` > `upperwalk.py`). If either is missing (for example `upperwalk.py` still in HOLD.txt) the group prints `uwlinks: skipped` and changes nothing. Then `OORT_ADOPT=./adopt python3 build.py`, `node qa/check.js`, `node modules/uwlinks.test.js`, and `OORT_HTML=<build> TAG=v1 node qa/uwlinks-orbit.js`.

Anchors used (each once): the balcony group's `OORT.init({THREE,...})` line (block goes in front of it, after the balcony block), the worker tick dispatch `if(!pqGate(a))(a.job?jTick:bTick)(a,wd)`, and three spots in `moveA` left by the upperwalk group (ladder climb speed, deck walk speed, deck walk `a.mv=1`).

## What it does

- **Link score (no day numbers).** At dawn every pair of finished balconies on one level is classified: a **plank bridge** when the decks face each other across a lane (or meet at a corner with each deck in front of the other), a **gallery run** when they sit side by side on one frontage (parallel facades within 0.7 m). Gap between deck edges 0.1 to 6 m; a plank climbs at most 0.9 m and 1 in 5, a gallery at most 0.45 m so a chain reads as one walk. Score = 0.5 x footpath wear under and beside the span (15 samples, `tread`) + 0.45 x recent crossing trips + 0.12 if it joins a network + 0.1 x wealth + 0.06 for a gallery - 0.22 x span/6 m - 0.2 x height step, against a seeded per-pair threshold (world seed + pair id, 0.28 to 0.70). Same town, same links; another seed, others.
- **Trips.** Every 1.5 s of game time, walkers on the Floor (not builders) seen within 2.8 m under one balcony and then under the other within 24 s of game time count one trip for that pair; trips halve every dawn.
- **Clearance.** 2.4 m head room over the Floor under the whole span, never through another building's box or another balcony on that level, never crossing another link, one link per rail opening.
- **Any number of levels (up to 5).** The level is a parameter everywhere: pairs link only on the same level, clearance, crossing and rail checks look at that level, the path-grid deck takes `k.level`. Level L (2 and up) links only where level L-1 is dense: 4 or more level L-1 links and more than 60 finished buildings within 40 m (design: "only after the first is dense", applied floor by floor, so the network climbs as the town thickens: Forest, 3 Dec, wants third, fourth and fifth floors growing into a sprawling network). `CFG.maxLevel` (5), `tierLinks`, `tierBld`, `tierR`. What stops levels above 1 today is upstream: batch 1 grows level-1 balconies only (`BALC.CFG.level` has heights for 1 and 2) and the batch 2 path grid stores decks and connectors as level 1 or 2 (`level===2?2:1`). Batch 7 lifts both; nothing in this group needs to change for it.
- **Building it.** One link site at a time (`CFG.maxSites`), two builders (`CFG.crew`): idle builders first, else one from a site that keeps at least one other. They walk to the sawpit, take beams from `ST.beam` (2 a trip, the carry module draws them on the shoulder), walk to the scaffold, climb it, set the load (2.2 s of work, slower when hungry or in bad weather), climb down, again. A 4 m bridge needs 10 beams. While they are on a link they are off their house site: a big network slows house building, the trade-off the design names. Work hours only. Cost 30 dr + 12 dr per metre through econ `pay()` (the balcony group's `payFor`: a household of either house, else the Hearth when it holds plenty), paid when the site opens; nobody can pay, no site.
- **Support rule art.** Frame first (bridge: two deep stringers following a small sag, iron straps over each deck's edge beam, cross ties, raking struts on stone pads under spans over 4.2 m; gallery: joists, wall brackets, timber posts to the Floor on stone pads with knee braces), then planks with 4.5 cm gaps (across a bridge, along a gallery), then posts, handrail and mid rail (rope on a bridge, slatted outer rail on a gallery) and a lantern on spans over 3 m. Scaffold poles, ledger and working plank while building. New timber is 6 to 10 % fresher and weathers in over 40 game days.
- **Rail openings.** Once the frame is up, the balcony's rail is cut where the link meets it (front rail for a bridge, end rail for a gallery): the batch-1 piece list is wrapped (`BALC.pieces`), rail pieces crossing the opening are split or dropped, the balcony is redrawn.
- **Public once linked.** A finished link sets `r.linked`, `r.pub=true` on both balconies and joins the path grid as deck `lk:<id>` (`UPW.deck`, hw 0.5 bridge, 0.6 gallery). The player can walk from a deck onto a link (the balcony group's deck check is wrapped so a link surface counts).
- **Household gate.** Seeded per house: 5, 15, 40 % for wealth tier 0, 1, 2. A gated household's link end gets a wicket gate, open by day, shut across the span from dusk to dawn (`dayF` > 0.83 or < 0.23), when the link is closed in the path grid. `r.gate=true` on that balcony.
- **Galleries.** A chain of three or more balconies joined by gallery runs is one gallery (`S.chains()`), logged once.
- **Decay and repair.** Only a link that is reachable from the Floor (a connector reaches its component) can go unwalked. Reachable and unwalked for 24 game days: roped off (rope and a board across both ends, closed in the path grid, greys). When its score is back above its threshold at a dawn, builders mend it with 30 % of the beams and it opens again. Nothing is deleted on a timer; a balcony that is gone takes its links with it.
- **Crowd spacing (the batch 2 note).** People on an upper layer keep a gap: someone walking the same way within 1.25 m ahead slows the follower to keep 0.8 m (1.0 m on stairs); someone oncoming or standing makes the walker slow and step 0.32 m to the right (0.2 m on a stair), moving the waypoint itself so it stays on the planks (`UPW.on`). After 2.5 s blocked they squeeze past at half speed, so nobody locks. Ladders: one at a time; on a meeting, the lower `wid` waits; never more than 4 s. Floor walking is untouched.

## Data (for later batches)

`window.__UWL.links` (saved as section `uwlinks`, order 69) holds one record per link: `id` (`k` + hash of the pair), `pid`, `a`, `b` (balcony ids), `level`, `kind` (`plank` | `gallery`), `len`, `dy`, `hw`, `sag`, `ea`, `eb` (deck-edge points `[x,y,z]`), `walk` (path-grid centre line, `[x,z,y]` like `UPW.deck`), `openA`, `openB` (rail openings), `state` (`site`, `done`, `closed`, `repair`), `prog`, `beams`, `got`, `cost`, `paid`, `bornT`, `useT`, `gateA`, `gateB`, `shift`, `flip`, `why` (score, threshold, crowd, trips at the time). Trips per pair and the gallery log flags are saved too.

Helpers: `UWL.classify(A,B)`, `UWL.score`, `UWL.pieces(k,{age,scaffold,groundY,gateAShut,gateBShut})`, `UWL.cut(pieces,r,openings)`, `UWL.along(k,u)`, `UWL.spacing`, `UWL.ladderWait`. QA: `__UWL.linkNow(n,{site,prog,noClear})`, `__UWL.reachSet()`, `__UWL.crewOf(k)`.

Batch 4 (connectors) can read `__UWL.links` for the busiest component without a way down. Batch 5 (air and light) can veto a span in `clear` (cover cap, sun hours) by wrapping `__UWL.clear`. Batch 6 can hang washing and lanterns on `ea`..`eb`.

## Tuning

All in `UWL.CFG`: gap, slope, gallery height step, frontage tolerance, head room, widths, score weights, threshold base and spread, trip radius, window and decay, sites, crew, beams per metre, cost, set time, second-tier gate, gate chances, idle days, repair share, weathering, crowd look-ahead, body width, gaps, waits, side step.

## QA results (3 Dec)

- `node modules/uwlinks.test.js`: 36 of 36.
- `node qa/check.js`: all pass (lint, compile, smoke, real frame loop, W key, three saves).
- `qa/uwlinks-orbit.js` on a test street of four hall clones (A and B across a 4 m lane, A, C, D on one frontage): the bridge and both gallery runs classify and pass clearance; the bridge built as a real site by two borrowed builders (beams from the sawpit, up the scaffold, 60 % set in about two game days of work hours); the gallery chain of three is found; ten walkers sent both ways over two placeholder stairs: pairs of moving people closer than 0.45 m fell from 26 % of samples (spacing off) to 6 % (spacing on) in one run, 8 % vs 12 % in another; the player walks deck A -> bridge (following the sag) -> deck B; at night the gated link closes for routing and still carries the player. 30 frames per run (lane views at 10 to 21 m from both open ends of the lane, on the bridge, on the gallery, under the bridge, dusk, night). Kept frames: project files `oort-game/shots/uwlinks-2026-12-03/`.
- The orbit cannot circle fully: hall rows close the lane's sides, so the ring passes through the two open ends at five angles each.

## Known limits

- Balconies only grow on two-storey halls today (batch 1 eligibility), and halls stand 15 m and more apart, so in test towns up to day 120 no pair came within 6 m and no link grew on its own. The review uses a test street of hall clones. Forest was asked (decision card, 3 Dec) whether houses and shops should get balconies too.
- No connectors yet (batch 4): nobody walks a link in a normal game until a stair or ladder reaches it, so decay never starts. The review adds two placeholder stairs.
- Link sites do not appear in the minimap or ledger goals; the chronicle logs start, finish, gallery, rope and repair.

## Batch 7 (3 Dec): the upper-level gate, retuned

`tierBld` 60 never happened: a lot here is a whole hall or tower, and towns have tens of lots, not hundreds. Now level L >= 2 links where level L-1 has 3 links (`tierLinks`) and more than 4 finished lots (`tierBld`) within 40 m. Batch 1 now grows decks on levels 1..5 (see balcony.ADOPT.md), so this group's levels come alive with no other change.
