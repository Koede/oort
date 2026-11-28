#!/usr/bin/env python3
"""Runs the scenario set, writes out/results.json, out/baseline.csv and charts/*.png. Usage: python3 run_scenarios.py [--seeds 10]"""
import json, csv, sys, statistics as st, os
sys.path.insert(0, os.path.dirname(__file__))
from econ_sim import Sim, DEF
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/out'; CH = HERE + '/charts'
NS = int(sys.argv[sys.argv.index('--seeds') + 1]) if '--seeds' in sys.argv else 10
D5 = 1825; D10 = 3650

LIVE = dict(pop0=76, beds0=76, built0=25)
SPEC = {}
CODE = dict(fee_per_head=8.0, tower_floor=60, landmark_pil=False)
# recommended tuning, found by the sweeps in this file (see report section 5)
TUNED = dict(floor_scales=True, tower_floor=250, court_pop=300, queen_stipend=120, sites_max_cap=12, idle_pay=.25, chest0=2000)
SC = {
 'A spec, hamlet start': SPEC,
 'B spec, live-game start (76)': LIVE,
 'C live-code numbers (fee 8/head, floor 60, old pilgrim rule)': CODE,
 'D recommended tuning': TUNED,
 'D2 tuning plus hearth spill, cover 2, import slope 1.6 (tested, not recommended)': dict(TUNED, hearth_spill=True, price_cover_ref=2.0, import_slope=1.6),
 'E queen paid from day 1': dict(court_pop=0),
 'F no tools, no artificer': dict(tools_on=False, art_on=False),
 'G tools only (no artificer)': dict(art_on=False),
 'H no bazaar projects': dict(bazaar_on=False),
 'I bazaar fully Crown funded': dict(bf_subsidy=1.0),
 'J idle crews unpaid': dict(idle_pay=0.0),
 'K immigration gated on funded jobs (idle<35%)': dict(job_gate=.35),
 'L reading fees collapse to 20% for 60 days (day 1000)': dict(fee_shock=(1000, 60, .2)),
 'M 10-day famine (day 500)': dict(famine=(500, 10)),
 'N fee 1.5 dr/head': dict(fee_per_head=1.5), 'O fee 2.3 dr/head': dict(fee_per_head=2.3),
 'P fee 4.7 dr/head': dict(fee_per_head=4.7), 'Q fee 6 dr/head': dict(fee_per_head=6.0),
 'R no newcomer coin': dict(newcomer_purse=0),
 'S tight money: fee 1.0, no pilgrims': dict(fee_per_head=1.0, pil_rate=0.0),
 'T very tight: fee 0.5, no pilgrims': dict(fee_per_head=.5, pil_rate=0.0),
 'U 12 sites at once': dict(sites_max_cap=12), 'V 16 sites at once': dict(sites_max_cap=16),
 'W tower fee boost +50%': dict(fee_tower_boost=.5),
 'X tight money, hamlet floor unscaled': dict(fee_per_head=1.0, pil_rate=0.0, floor_scales=False),
 'Y tight money, floor scaled': dict(fee_per_head=1.0, pil_rate=0.0, floor_scales=True),
}

def first(sr, key, thr):
    for r in sr:
        if r[key] >= thr: return r['day']
    return None

def metrics(r):
    sr = r.series; n = len(sr); at = lambda d, k: sr[min(n - 1, d)][k]
    late = sr[365:]
    mn = dict(pop90=at(90, 'pop'), pop365=at(365, 'pop'), pop730=at(730, 'pop'), pop1825=at(1824, 'pop'),
              built730=at(730, 'built'), built1825=at(1824, 'built'),
              d100=first(sr, 'pop', 100), d300=first(sr, 'pop', 300), d1000=first(sr, 'pop', 1000), d2000=first(sr, 'pop', 2000),
              coin_head_min=min(x['coin_head'] for x in late) if late else None, coin_head_max=max(x['coin_head'] for x in late) if late else None,
              coin_head_end=sr[-1]['coin_head'], relief_days=r.stats['relief_days'], idle_mean=st.mean(x['idle'] for x in late) if late else None,
              funded_mean=st.mean(x['funded_frac'] for x in late) if late else None, chest_min=min(x['chest'] for x in sr[30:]),
              chest_end=sr[-1]['chest'], hearth_end=sr[-1]['hearth'], hearth_max=max(x['hearth'] for x in sr), wi_min=min(x['wi'] for x in sr), wi_max=max(x['wi'] for x in sr),
              loaf_min=min(x['loaf'] for x in sr), loaf_max=max(x['loaf'] for x in sr), idle_cost_per_day=r.stats['idle_cost'] / n,
              newcomer_mint=r.stats['newcomer_mint'], loans=r.stats['loans'], minted=dict(r.minted), sunk=dict(r.sunk),
              tier_day=r.t_iron, steel_day=r.t_steel, art_day=r.art_day, A1_min=min(x['A1'] for x in late) if late else None,
              brick_min=min(x['brick'] for x in sr), brick_max=max(x['brick'] for x in sr), maxerr=max(abs(x['err']) for x in sr),
              pop_end=sr[-1]['pop'], tower_done_day=first(sr, 'tower_done', .999))
    return mn

def med(vals):
    v = [x for x in vals if x is not None]; return st.median(v) if v else None

if __name__ == '__main__':
    res = {}; runs = {}
    for name, kw in SC.items():
        ms = []; rr = []
        for sd in range(NS):
            r = Sim(days=D10, seed=sd + 1, **kw).run(); ms.append(metrics(r)); rr.append(r)
        agg = {}
        for k in ms[0]:
            if isinstance(ms[0][k], dict):
                agg[k] = {kk: med([m[k].get(kk, 0) for m in ms]) for kk in set().union(*[m[k] for m in ms])}
            else: agg[k] = med([m[k] for m in ms])
        res[name] = agg; runs[name] = rr
        print('%-62s pop1y %5.0f pop2y %5.0f pop5y %5.0f built5y %5.0f coin/head %4.0f..%4.0f idle %.2f relief %3.0f' % (name, agg['pop365'], agg['pop730'], agg['pop1825'], agg['built1825'], agg['coin_head_min'], agg['coin_head_max'], agg['idle_mean'], agg['relief_days']))
    json.dump(res, open(OUT + '/results.json', 'w'), indent=1, default=str)
    # --- tornado on pop at 2 years and chest at year 5, 4 seeds, +-30 percent
    base_keys = ['fee_per_head', 'pub_share', 'food_share', 'kids', 'works_frac', 'reserve_days', 'newcomer_purse', 'pil_rate', 'wholesale', 'immig_pct', 'remit', 'fee_tower_boost', 'queen_stipend', 'tower_floor']
    torn = []
    def avg(kw):
        v = []; ch = []
        for sd in range(4):
            r = Sim(days=D5, seed=sd + 11, **kw).run(); v.append(r.series[729]['pop']); ch.append(r.series[-1]['built'])
        return st.mean(v), st.mean(ch)
    b0 = avg({})
    for k in base_keys:
        lo = avg({k: DEF[k] * .7}); hi = avg({k: DEF[k] * 1.3})
        torn.append((k, lo[0] - b0[0], hi[0] - b0[0], lo[1] - b0[1], hi[1] - b0[1]))
    res['tornado'] = dict(base=b0, rows=torn); json.dump(res, open(OUT + '/results.json', 'w'), indent=1, default=str)
    # --- charts
    plt.rcParams.update({'font.size': 9, 'axes.spines.top': False, 'axes.spines.right': False, 'figure.dpi': 130})
    C = ['#2b6cb0', '#c05621', '#2f855a', '#805ad5', '#b83280', '#718096']
    def band(ax, name, key, col, label, fn=lambda x: x, days=D10, lw=1.6):
        arr = [[fn(x[key]) for x in r.series[:days]] for r in runs[name]]
        import numpy as np; a = np.array(arr); xs = np.arange(a.shape[1])
        ax.fill_between(xs, a.min(0), a.max(0), color=col, alpha=.15, lw=0); ax.plot(xs, np.median(a, 0), color=col, lw=lw, label=label)
    A = 'A spec, hamlet start'
    # 1 growth
    fig, ax = plt.subplots(1, 3, figsize=(12, 3.4))
    for nm, col, lab in ((A, C[0], 'hamlet start (12)'), ('B spec, live-game start (76)', C[1], 'live start (76)'), ('D recommended tuning', C[2], 'recommended tuning')):
        band(ax[0], nm, 'pop', col, lab, days=D5); band(ax[1], nm, 'built', col, lab, days=D5); band(ax[2], nm, 'bricks', col, lab, days=D5)
    ax[0].set_title('Population'); ax[1].set_title('Finished buildings'); ax[2].set_title('Bricks laid per day')
    for a in ax: a.set_xlabel('game day')
    ax[0].legend(frameon=False); fig.tight_layout(); fig.savefig(CH + '/01-growth.png'); plt.close(fig)
    # 2 treasury
    fig, ax = plt.subplots(1, 3, figsize=(12, 3.4))
    for nm, col, lab in ((A, C[0], 'spec as written'), ('D recommended tuning', C[2], 'recommended')):
        band(ax[0], nm, 'chest', col, lab, fn=lambda v: max(v, 1), days=D5); band(ax[1], nm, 'hearth', col, lab, fn=lambda v: max(v, 1), days=D5)
        band(ax[2], nm, 'coin_head', col, lab, days=D5)
    ax[0].set_yscale('log'); ax[1].set_yscale('log'); ax[0].set_title('Crown Chest (dr, log)'); ax[1].set_title('Hearth Fund (dr, log)'); ax[2].set_title('Coin per head in households (dr)')
    ax[2].axhspan(60, 250, color='#999', alpha=.12); ax[2].text(20, 252, 'allowed band 60 to 250', fontsize=8, color='#555')
    for a in ax: a.set_xlabel('game day')
    ax[0].legend(frameon=False); fig.tight_layout(); fig.savefig(CH + '/02-treasury.png'); plt.close(fig)
    # 3 prices, wages, labour
    fig, ax = plt.subplots(1, 4, figsize=(14, 3.4))
    for nm, col, lab in ((A, C[0], 'spec'), ('D recommended tuning', C[2], 'recommended')):
        band(ax[0], nm, 'loaf', col, lab, days=D5); band(ax[1], nm, 'wi', col, lab, days=D5); band(ax[2], nm, 'idle', col, lab, days=D5); band(ax[3], nm, 'A1', col, lab, days=D5)
    ax[0].set_title('Bread price (dr)'); ax[1].set_title('Wage index'); ax[2].set_title('Idle share of brick-chain labour'); ax[3].set_title('Labourer affordability A')
    ax[3].axhline(1.8, color='#999', lw=.8, ls='--'); ax[0].axhspan(.75, 1.5, color='#999', alpha=.08); ax[1].axhspan(.9, 1.3, color='#999', alpha=.08)
    for a in ax: a.set_xlabel('game day')
    ax[0].legend(frameon=False); fig.tight_layout(); fig.savefig(CH + '/03-prices-wages-labour.png'); plt.close(fig)
    # 4 valves cumulative in baseline (median seed 0)
    r0 = runs[A][0]; fig, ax = plt.subplots(1, 2, figsize=(10, 3.4))
    mm = r0.minted; ss = r0.sunk
    ax[0].barh(list(mm) + list(ss), list(mm.values()) + [-v for v in ss.values()], color=[C[2]] * len(mm) + [C[1]] * len(ss))
    ax[0].set_title('Coin created (+) and destroyed (-) in 10 years, dr'); ax[0].set_xscale('symlog')
    fl = sorted(((k, v) for k, v in r0.fl.items() if k.endswith('>chest')), key=lambda kv: -kv[1])[:8]
    ax[1].barh([k.replace('>chest', '') for k, v in fl][::-1], [v for k, v in fl][::-1], color=C[0]); ax[1].set_title('Who pays the Crown Chest, 10 years, dr'); ax[1].set_xscale('log')
    fig.tight_layout(); fig.savefig(CH + '/04-valves-and-crown-income.png'); plt.close(fig)
    # 5 fee sweep
    fig, ax = plt.subplots(1, 2, figsize=(9, 3.4)); fs = [('N fee 1.5 dr/head', 1.5), ('O fee 2.3 dr/head', 2.3), (A, 3.0), ('P fee 4.7 dr/head', 4.7), ('Q fee 6 dr/head', 6.0)]
    ax[0].plot([f for _, f in fs], [res[n]['pop730'] for n, _ in fs], 'o-', color=C[0], label='population, 2 years'); ax[0].plot([f for _, f in fs], [res[n]['pop1825'] for n, _ in fs], 's-', color=C[1], label='population, 5 years')
    ax[0].set_xlabel('reading fee per head per day (dr)'); ax[0].legend(frameon=False); ax[0].set_title('Fee income sets the speed')
    ax[1].plot([f for _, f in fs], [res[n]['idle_mean'] for n, _ in fs], 'o-', color=C[3]); ax[1].set_title('Idle labour share, years 2 to 10'); ax[1].set_xlabel('reading fee per head per day (dr)')
    fig.tight_layout(); fig.savefig(CH + '/05-fee-sweep.png'); plt.close(fig)
    # 6 shocks
    fig, ax = plt.subplots(1, 3, figsize=(12, 3.4))
    for nm, col, lab in (('L reading fees collapse to 20% for 60 days (day 1000)', C[1], 'fee collapse'), (A, C[0], 'baseline')):
        band(ax[0], nm, 'chest', col, lab, fn=lambda v: max(v, 1), days=1400); band(ax[1], nm, 'coin_head', col, lab, days=1400); band(ax[2], nm, 'wi', col, lab, days=1400)
    ax[0].set_yscale('log'); ax[0].set_title('Crown Chest, fee collapse at day 1000'); ax[1].set_title('Coin per head'); ax[2].set_title('Wage index')
    ax[0].legend(frameon=False); fig.tight_layout(); fig.savefig(CH + '/06-fee-shock.png'); plt.close(fig)
    # 7 tools and artificer
    fig, ax = plt.subplots(1, 3, figsize=(12, 3.4))
    for nm, col, lab in ((A, C[0], 'tools + artificer'), ('G tools only (no artificer)', C[2], 'tools only'), ('F no tools, no artificer', C[1], 'neither')):
        band(ax[0], nm, 'pop', col, lab, days=730); band(ax[1], nm, 'cap_bricks', col, lab, days=730); band(ax[2], nm, 'funded_frac', col, lab, days=730)
    ax[0].set_title('Population'); ax[1].set_title('Brick capacity of the crews per day'); ax[2].set_title('Share of capacity actually funded'); ax[0].legend(frameon=False)
    fig.tight_layout(); fig.savefig(CH + '/07-tools-artificer.png'); plt.close(fig)
    # 8 tornado
    rows = sorted(torn, key=lambda r: -max(abs(r[1]), abs(r[2]))); fig, ax = plt.subplots(figsize=(7, 4))
    for i, r in enumerate(rows[::-1]):
        ax.barh(i, r[2], color=C[0], height=.4); ax.barh(i, r[1], color=C[1], height=.4)
    ax.set_yticks(range(len(rows))); ax.set_yticklabels([r[0] for r in rows[::-1]]); ax.axvline(0, color='#333', lw=.8)
    ax.set_title('Population at day 730 vs baseline (%.0f): blue +30%%, orange -30%% of each key' % b0[0]); fig.tight_layout(); fig.savefig(CH + '/08-sensitivity.png'); plt.close(fig)
    with open(OUT + '/baseline.csv', 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(runs[A][0].series[0])); w.writeheader(); [w.writerow(x) for x in runs[A][0].series]
    print('done')
