# Kingdom of Oort: QoL ship list for the first playable (v1.0, 26 Nov 2026)

For the game code thread. Design only. Full design: qol-and-synergy.md v1.2. Every number is a tuning guess (TG). Effort S under a day, M 1 to 3 days, L a week or more. Order is the build order. Each item is done when every acceptance line passes in the headless harness or a recorded play check.

Ground rules: panels read the snapshot only; nothing by colour alone; every timed prompt can be paused; low-spec never changes the simulation; same seed gives the same city.

## Must ship

| # | Item | Effort | Acceptance criteria |
| --- | --- | --- | --- |
| 1 | Autosave, resume, away summary (QoL 15, SC-15) | M | Saves at each dawn and every 5 min, 3 rolling backups, on close. Resume screen shows day, season, picture. After 1 game day or more away (or 3 real days) a card shows, max 6 lines, in this order: built, arrived or left, events, red needs, then where you left off. Away advance is capped at 8 game days and finishes in under 2 s in the harness. Storage failure warns once and play continues. Download and Load from file work. |
| 2 | Sprint and click-to-walk (3) | S | Shift sprints at x1.8 and is blocked in talk, with a quest item, and on ladders. Click on ground or door walks by the trail route, stops one body-width from an NPC, any movement key cancels. Path wear counts one visit per cell. |
| 3 | Time controls (7) | S | Pause, x1, x2, x4, x8, x16. Pause freezes the sim, not camera or UI. Auto-drops to x1 for events, conversations, festival start, first Torrent and new warnings, each switchable. Above x4 people draw as simple figures. No tick is ever shortened. |
| 4 | Omen forecast (10) | S | Tomorrow's flow shows at the pillar, seers' hall, journal and clock icon. 90 percent accurate by default and wrong readings never change the real flow. Torrent shows a text tip. |
| 5 | Quest log next step (9) | M | Each open quest has one plain next-step line, rewritten when the world changes, with an estimated wait for city-driven steps. Max 5 active. Pin button works. Tutorial strings (Tutorial 6.3) present. |
| 6 | Waypoint trail (2) | M | One active pin plus up to 5 saved. Shows next 40 m of route as light motes along the walkers' route, re-routes within 1 s if you leave, fades on arrival. A compass tick shows direction for off-screen targets. Uses the flow field, no extra search. Unmet people show a "last seen near" area. |
| 7 | Needs overlay (6, SC-04, key N) | M | Tabs Water, Food, Bricks, Workers. Green, amber at 1.5 days cover, red at 0.75, each with icon and pattern, in all four palettes. Hover shows the single number. Pulses once on first amber. Reads snapshot, computes nothing. |
| 8 | Accessibility and low-spec (16) | M | Text scale 90 to 250, palettes, reduced motion, Fade travel option, low-spec toggle with auto-suggest under 30 fps for 20 s. Low-spec drops shadows, drawn people to 150, pixel ratio to 1, particles and birds. Overlays and warnings still work in low-spec. |
| 9 | Gentle failure (11) | S | No building is destroyed or abandoned by a bad day and nobody leaves while cover is above 0 days. After 3 red days the next 2 dawns lower bad-event weights by 50 percent, with a 10-day cooldown. Every slowdown names its cause in words. Setting Gentle, Standard, Hard (default Gentle). |
| 10 | Settings page and presets (24) | S | Gameplay tab with difficulty, hints, autosave, speed auto-drops, money format, plus Relaxed, Standard and Hands-on presets. Flat keys, saved and restorable. Never changes the seed. |
| 11 | Ledger, basic (20, SC-03, key L) | M | Shows purse, today's income and spend lines, wages owed and paid, with coins largest first and "owes" wording. Crown Chest read-only. Every line comes from a transfer in the snapshot. |

## Should ship if time allows

| # | Item | Effort | Acceptance criteria |
| --- | --- | --- | --- |
| 12 | Who's who journal (8) | M | Card on first conversation. Fields unlock by play. Schedule text is generated from data. Last words stored by line id. Pin feeds the trail. |
| 13 | Price memory (17, memory only) | S | Each shop visit stores last price and day per good, shown as "was X" on change and "seen N days ago". Unvisited shops show unknown. |
| 14 | Overlay drill-down (18) | S | Clicking a red tab lists the 3 worst places with a plain cause and a Pin. Max one toast per need per 2 game days. |
| 15 | Undo (5, undo only) | S | Undo within 60 game minutes and before the first brick returns delivered goods and removes the site. Conservation check passes. |
| 16 | Queue readability (26) | S | Shop hover shows a queue wait in words from the queue spine and service time. |

## Not in the first playable

Needs overlay tabs Housing, Mood and Money, demolish refund, festival boosts, path synergy, landmark chatter, build queue and blueprints, chain view, smart pathing, map, fast travel, photo pause, away extras. Reason: they need more than one builder and several sites to matter, or a stable building catalogue.

## Decided (do not reopen)

Fast travel is a cart or lift ride with a skip. Gentle failure is default. Offline progress is capped at 8 game days. Coins are drip, shell (10 dr), ring (100 dr). Blueprints are per player only.
