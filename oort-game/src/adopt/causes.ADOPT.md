# causes (adopt/causes.py), thread E, 3 Dec 2026

Fixes #49, #148, #149 and explains #147. One module, window.__ECAUSE. Money never moves in it except one rescue (below); it watches pay() and mint().

- **Cause log fed.** OORT.cause now gets: a weekly Crown Chest digest (why it rose or fell: works budget to the Hearth, tithes, fees, relief, wages), a price cause whenever bread, stone or timber moves 10 percent (stores low or full, Steward levy, bad harvest), and a weekly founder's-share line. A short copy is saved in section `econcause` so busy toasts never push it out.
- **Ledger (L).** Town tab: "Your purse" says where the week's coin came from, "Chest, lately" and "Lately" rows. Stores tab: every price row says why.
- **Gossip.** Every third talk with an ordinary townsperson (not named quest people, not the guide, queen or smith) may be a line about a recent cause. Seeded, once per person per cause.
- **Tower cover.** Late game the Tower Fund reached -1,000 to -8,000 IOUs while the Hearth held 3,000 and more. A spare Hearth (above the sum it needs to open new sites) now lends a quarter of the spare a dawn to clear the Tower's debt.
- **Purse curve (Forest: Steady, 350 dr by day 30, 1,000 dr by day 100).** towngrow.py founder's share raised: stipend .04 to .3 dr per adult per dawn, home fee 10 to 40 dr, taper above taperAt 600 dr as (600/purse)^2 (retuned for the Relaxed 2400 s day). Still valve-scaled and paid only while the Chest stays above its relief line.
Test: `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js`; sampler in qa/econrun.js.
