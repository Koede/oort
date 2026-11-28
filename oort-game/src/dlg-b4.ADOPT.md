# dlg-b4 ADOPT: B4 dialogue engine (when/set/conditions/pop flag/picking/haggle2)

Files: `src/dlg-b4.js` (new, all new logic, wraps `gShow`, `shopG`, `dlgTick`). Nothing existing was edited. Tested on a scratch build (/tmp/b4).

## 1. Merge the data (real)
From /mnt/project-files/oort-game:
`python3 dlg/merge_b4.py --write`   (backs up to dialogue.pre-b4.json, replaces dialogue.json; 53 graphs, 10 haggle2, 0 errors)
Then copy to the build source: `cp dialogue.json src/dialogue.json` (src/dialogue.json is a copy of the top one; they were identical).
Safe before the engine lands (old engine ignores the new keys).

## 2. build.py: add before the final `open('kingdom-of-oort.html','w')` line
```python
# ---- B4 dialogue engine (dlg-b4.js) ----
rep("const DUSED=new Set;let dlgN=0;",open('dlg-b4.js').read()+"const DUSED=new Set;let dlgN=0;")
rep("const gs=(p.graphs||[]).filter(g=>!FLAGS[g.id]),intro=","const gs=b4Gs(a,p),intro=")
rep("const g=gs[0];FLAGS[g.id]='seen'","const g=b4Pick(gs);FLAGS[g.id]='seen'")
assert s.count("(S.disc?.9:1)")==3; s=s.replace("(S.disc?.9:1)","b4D(S)")   # 2 in dlg.js shopG, 1 in econ.js buy
rep("INV[g]=(INV[g]||0)+1;S.disc=0;","INV[g]=(INV[g]||0)+1;S.disc=0;S.dsc=0;")
```
(The 3-count line is a plain assert+replace because `rep` wants exactly one match.) Must come after the rep at line 12 that inlines dlg.js and econ.js.

## 3. What each piece does
- `b4Ok(cond,a)`: keys flow/time/flag/notflag/rank (rank >= name, ranks Stranger, Acquainted, Known, Trusted, Sworn; rank index = min(4, a.tk>>2), i.e. talks/4, since no rank system exists yet; swap `b4RankI` when one does). flow/time come from `dlgTrig`.
- Graph `when`: `b4Gs` = unseen graphs whose `when` passes. Picking: `b4Pick` = first of those (already unseen).
- Node `set`: flag sets FLAGS[name]=1; favour adds to `FLAGS.FAV[faction]` (once per node). There is no favour system in the game, so this is just a counter (`B4.fav`); hook it up there when one exists.
- Option 3rd element: filtered out in the `gShow` wrapper.
- `city_pop_high`: raised in the `dlgTick` wrapper when `agents.length>=40` or the bazaar floor (`BZ.floor`) is laid. Threshold is a guess, change if wanted.
- Haggle (`b4Haggle`, replaces node `h` of `shopG` when `S.haggle2` exists; old `haggle` is the fallback): three bids (Lowball 30 / Fair 15 / Small ask 5), up to 3 rounds, chance = base[temper][bid] + .10*rank + flowMod (superstitious doubled, vain +.25 after a Compliment option), clamped .05..95. Win: `S.dsc=fraction`, `haggle2.accept`, discount used by the next purchase only (`b4D(S)`, cleared in `buy`). Fail shows `rounds.low/mid/high`. After 3 failures `refuse`, locked for the day; `walkaway` on Leave. One success per shop per day. Keeper at Known+ may add `soft` (5%) unasked, 25% per visit.

## 4. Deviations and open points
- ADOPT.md said "two failed rounds: refuse" but also "three rounds". I used `B4.maxFail=3` (refuse after the third failure) so that a third round exists; set to 2 to follow the text literally.
- Festival no-stack: no festival price exists in the code; `B4.festival()` returns false, replace when one does.
- Compliment line ("You praise the work...") is mine, not in haggle.json.
- Rank/favour are stand-ins (see above).
