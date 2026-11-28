#!/usr/bin/env python3
"""Seasons scenarios (living-world spec 11A): grain stock, granary, plots, harvest glut, hungry gap, imports, oil demand."""
import json, sys, os, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from econ_sim import Sim
from run_scenarios import TUNED
import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
HERE = os.path.dirname(os.path.abspath(__file__)); NS = 8
SE = dict(seasons_labour=True, seasons_farm=True)
SC = {
 'SE0 seasons labour only (rates and weather, old bread model)': dict(seasons_labour=True),
 'SE1 farms as written (3 plots, +2 plots per 2 seasons)': dict(SE, farm_rule='spec'),
 'SE2 farms follow people, 30 plots a month': dict(SE, farm_rule='follow'),
 'SE3 farms follow people, 120 plots a month, 6 start plots': dict(SE, farm_rule='follow', follow_max=120, plots0=6),
 'SE4 as SE3 with plots 3 times as productive': dict(SE, farm_rule='follow', follow_max=120, plots0=6, yield_mult=3.0),
 'SE5 as SE4 plus the hamlet tuning': dict(SE, farm_rule='follow', follow_max=120, plots0=6, yield_mult=3.0, **TUNED),
 'SE6 as SE5, harvest halves in year 3': dict(SE, farm_rule='follow', follow_max=120, plots0=6, yield_mult=3.0, yield_shock=(2, .5), **TUNED),
 'SE7 as SE5, imports at 1.2 x base': dict(SE, farm_rule='follow', follow_max=120, plots0=6, yield_mult=3.0, import_mult=1.2, **TUNED),
 'SE8 as SE5, imports at 2.0 x base': dict(SE, farm_rule='follow', follow_max=120, plots0=6, yield_mult=3.0, import_mult=2.0, **TUNED),
}
res = {}; runs = {}
for n, kw in SC.items():
    ms = []; rr = []
    for sd in range(NS):
        r = Sim(days=2200, seed=sd + 1, **kw).run(); sr = r.series; rr.append(r)
        yrs = [sr[i:i + 360] for i in range(720, 2160, 360)]
        swing = st.mean(max(x['loaf'] for x in y) / min(x['loaf'] for x in y) for y in yrs)
        ms.append(dict(pop365=sr[364]['pop'], pop730=sr[729]['pop'], pop1100=sr[1099]['pop'], pop2190=sr[2190]['pop'], short_days=r.stats['short_days'],
                       import_per_day=r.stats['import_cost'] / 2200, import_days=r.stats['import_days'], export_income=r.stats['export_income'] / 2200,
                       plots=r.plots, granaries=r.granaries, relief_days=r.stats['relief_days'], swing=swing, gcov_min=min(x['gcov'] for x in sr[100:]),
                       loaf_mean=st.mean(x['loaf'] for x in sr[720:]), wi_mean=st.mean(x['wi'] for x in sr[720:]), A1=st.mean(x['A1'] for x in sr[720:]),
                       built=sr[2190]['built'], maxerr=max(abs(x['err']) for x in sr), sunk_imp=r.sunk.get('grain imports', 0) / 2200))
    res[n] = {k: st.median([m[k] for m in ms]) for k in ms[0]}; runs[n] = rr
    a = res[n]; print('%-62s pop1y %4.0f 2y %5.0f 3y %5.0f 6y %5.0f short %4.0f imp/day %6.0f plots %5.0f gran %3.0f relief %4.0f swing %.2f gcov_min %5.1f' % (n, a['pop365'], a['pop730'], a['pop1100'], a['pop2190'], a['short_days'], a['import_per_day'], a['plots'], a['granaries'], a['relief_days'], a['swing'], a['gcov_min']))
json.dump(res, open(HERE + '/out/seasons-results.json', 'w'), indent=1)
plt.rcParams.update({'font.size': 9, 'axes.spines.top': False, 'axes.spines.right': False, 'figure.dpi': 130})
C = ['#2b6cb0', '#c05621', '#2f855a', '#805ad5']
fig, ax = plt.subplots(1, 4, figsize=(15, 3.4))
for (n, col, lab) in (('SE2 farms follow people, 30 plots a month', C[1], 'SE2 slow farms'), ('SE5 as SE4 plus the hamlet tuning', C[2], 'SE5 3x plots + tuning'), ('SE6 as SE5, harvest halves in year 3', C[3], 'SE6 bad harvest yr 3')):
    for k, a in (('pop', ax[0]), ('gcov', ax[1]), ('loaf', ax[2]), ('plots', ax[3])):
        arr = np.array([[x[k] for x in r.series[:1800]] for r in runs[n]]); xs = np.arange(arr.shape[1])
        a.fill_between(xs, arr.min(0), arr.max(0), color=col, alpha=.12, lw=0); a.plot(xs, np.median(arr, 0), color=col, lw=1.4, label=lab)
ax[0].set_title('Population'); ax[1].set_title('Grain cover (days of bread)'); ax[1].set_yscale('symlog'); ax[2].set_title('Bread price (dr)'); ax[3].set_title('Farm plots'); ax[0].legend(frameon=False, fontsize=7)
for a in ax: a.set_xlabel('game day')
fig.tight_layout(); fig.savefig(HERE + '/charts/09-seasons-grain.png'); plt.close(fig)
fig, ax = plt.subplots(figsize=(9, 3.6)); names = list(SC); x = np.arange(len(names))
ax.bar(x - .2, [res[n]['pop1100'] for n in names], .4, color=C[0], label='population, day 1100'); ax.bar(x + .2, [res[n]['pop2190'] for n in names], .4, color=C[2], label='population, day 2190')
ax.set_xticks(x); ax.set_xticklabels([n.split(' ')[0] for n in names]); ax.legend(frameon=False); ax.set_title('Seasons scenarios: where the city ends up'); fig.tight_layout(); fig.savefig(HERE + '/charts/10-seasons-summary.png')
print('done')
