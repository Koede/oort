# steer.js: the Founder's Stake (Forest's daily choice: "where the town grows")

From the broad-improvement thread, 27 Nov. Shareable-build safe (original geometry, no assets).

## What it does
- G (or the new Stake button in #ctl) plants one brass-capped stake with a blue pennant where the player stands outdoors. G beside it pulls it up.
- findSite is wrapped so sites near the stake score higher (2.4*exp(-d/22), zero past 60 m). It rides on the same bias term the omen uses, so the two add up.
- Each dawn while the stake stands, one walk is laid from the nearest finished lot to the stake (astar + walk), because findSite only takes worn cells.
- After two lots start within 32 m, the stake is spent and becomes a small boundary stone. The player then has a new stake.
- No day-number triggers. No src edits.

## Adopt
`exec(open('/mnt/project-files/oort-game/modules/steer.py',encoding='utf8').read())` after feel.py and hud.py (it uses fxToast if present, and edits the key list line after hud.py does; if the key-list rep fails, move it or drop that one line).
Anchors: the OORT.init worldSeed line, ` OORT.clock.scale=SPD[spI];OORT.frame(dt);`, and `O settings · L ledger ·`.

## Save
The module calls `svMod('stake',95,get,set)` itself if svMod is in scope at skInit time. If svMod is defined later or has another signature, please add the line in e4-game.js; state is `{s:{x,z,used}, st:[[x,z]...], n}`.

## Tested (headless, seed 20261126, town centre near -14,-36)
| Stake | New lots within 35 m of the stake, of the next 5 or 6 |
| --- | --- |
| none | spread east and far west as before |
| 40 m west | 3, stake spent after 2 |
| 40 m uphill | 2 |
| 40 m east | 2, stake spent |

## Not checked
Save and reload round trip (needs the engine in the test page). Touch layout of the extra #ctl button on narrow phones.
