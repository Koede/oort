# Kingdom of Oort: UI style guide and screen list (v0.1, 26 Nov 2026)

Clickable mock-up and the full guide: see the "Oort UI Kit" artifact. This file is the short text copy for the code thread.

## Direction
A diviner's notebook pinned to carved slate, lit by lantern gold, cooled by cave blue. Thin, mostly transparent panels so the cliff stays the hero. Ornament is small and structural: gold corner ticks (top-left, bottom-right), comet-eye mark. Anime-adjacent polish through soft gold glows, eased slides and one sparkle on reward moments. No copied assets.

## Tokens
Surfaces: night #0d1522, slate #16213a, slate2 #212e4a, line rgba(233,226,208,.2). Text: limestone #ece6d4, mist #9eacc2. Accent (focus, primary only): lantern #e6b862.
Flow (Figma): Still #9fb8d8 flat line, Steady #2fb5b0 waves, Swift #33c8e8 chevrons, Torrent #eafbff burst star. Each also has a word.
State: good #5fcf9d tick, thin #f0a23c dot (dotted pattern), short #ec7068 triangle (striped pattern), info #7fb2ff.
Station colours (placeholders, match Figma garb): Hands #c9a27a, Trades #d98a4e, Keepers #7fb3a0, Tower and Guild #8d9cff, Court #b9e4f2.
Palette modes: Standard, Red-green safe, Blue-yellow safe, High separation (see Accessibility page section 5).

## Type
Marcellus for titles only (16 px+). Atkinson Hyperlegible for everything else, tabular figures for numbers, Atkinson Mono for key caps. Body 14 px, line 1.5 (relaxed 1.6). HUD label max 18 chars. UI text size 90 to 200 percent scales all of it.

## Money
Three coins: drip dr, shell 10 dr, ring 100 dr. Largest coins first, zero parts hidden. Owed amounts use the word "owes" plus an icon.

## Rules
- DOM over the canvas, not drawn in Three.js. CSS variables carry colour, size, palette and contrast.
- Nothing by colour alone: shape, word or pattern with every state.
- Panels: slide 12 px, 160 ms in, 100 ms out. Reduce motion makes it instant. Max two panels deep. Esc closes top panel, else opens Pause.
- Touch targets 48 px; hover cards also open on look and hold E, and on press and hold.
- Panels read the simulation snapshot only. No panel computes economy.

## Screens
SC-01 HUD. SC-02 Hover card. SC-03 Ledger and treasury (L, proposed). SC-04 Needs overlay (N, proposed). SC-05 Shop and haggle. SC-06 Dialogue (1 to 9 or click). SC-07 Journal and who's who (J). SC-08 Build queue and blueprints (B, proposed). SC-09 Options (six tabs). Not yet mocked: SC-10 Pause, SC-11 Tutorial cards, SC-12 Cave reading, SC-13 Save, load, errors, SC-14 Map and fast travel, SC-15 Away summary, SC-16 Home customization.

## Open questions
1. Number keys 1 to 4 travel but 1 to 9 choose dialogue: assumed travel is off in conversations and shops.
2. Station UI colours are placeholders.
3. Haggling depth: mock uses an offer slider with Refuse, Counter, Accept zones. Home page says haggling is only at the counter.
4. Crown Chest shown read-only to the player.
