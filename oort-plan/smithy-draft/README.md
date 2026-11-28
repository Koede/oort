# Smithy upgrade: draft (not merged, not visually verified)

- smithy.py: adopt group. Renames pkForge to pkForgeBase and adds a procedural anvil and bellows on the forge yard (smyAnvil, smyBellows, smyDress). Sets window.__smy for QA. Do NOT copy into src/adopt until verified.
- smithy-orbit.js: headless orbit burst around the smithy (day and dusk, radii 7 and 14, one high pass, one close pass). Needs the private pack beside the built page (src/pack) and --allow-file-access-from-files.

Blocker: in headless QA the smithy never arrives (smArrive needs 20 agents; a run to day 40 reached 7 agents and 6 lots), so the orbit burst cannot see the smithy yet. Needs a populated-town run or a QA-only hook.
Pack pieces already on the forge yard (pkForge in pack.js): Furnace, Table3, ArmorStand, WeaponRack, Barrel4, the blacksmith sign with an anvil (mining.PP_Blacksmithing_Sign_03).
