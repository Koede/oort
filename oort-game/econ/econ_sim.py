#!/usr/bin/env python3
"""Kingdom of Oort economy simulator (daily aggregate model of Simulation Core Spec v1.2, 6, 7.5, 10A,
blacksmith page v1.0, artificer page v1.0, bazaar page v1.1).  Design tool only: it never touches the game.
Every number marked TG in the specs is a tuning guess; the extra assumptions made here are listed in README.md.
Money unit: dr (drip). Coin is conserved: only valves (mint/sink) change the total, checked each day."""
import math, random, copy

BAND = dict(farmer=6, miller=8, baker=8, quarrier=7, porter=6, cutter=6, paver=6, sawyer=8, mason=9, builder=9,
            warden=8, scholar=10, seer=14, guild=20, court=20, stallkeeper=9.5, merchant=12, smith=12)
TITHE = [0, .05, .06, .10, .15, .15]; RENT = [0, 1, 1, 2, 4, 0]; CAP = [0, 90, 120, 300, 800, 3000]
BASEP = dict(loaf=1.0, brick=.3, plank=4.0, log=2.3)
# workers per (brick/day) per trade at tool multiplier 1, from spec 6.1 and 12
COEF = dict(builder=1/80, mason=1/120, quarrier=1/56, porter=2/290, sawyer=(60/2300)/3, cutter=(8/2300+30/2300)/3)
BRICK_PLANKS, BRICK_LOGS = 60/2300, 8/2300
BUILD_MOD = [.9, 1.0, 1.1, 1.0]; FEE_F = [.6, 1.0, 1.4, 1.6]; PIL_F = [.8, 1.0, 1.0, .7]
MARKOV = [[.55,.40,.05,0],[.15,.60,.22,.03],[.03,.37,.45,.15],[0,.15,.50,.35]]
TOOLS = {'bronze': dict(q=1, m=1, c=1, s=1, b=1, f=1, p=1, up=.75),
         'iron':   dict(q=1.25, m=1.15, c=1.33, s=1.25, b=1.10, f=1.20, p=1.15, up=.65),
         'steel':  dict(q=1.50, m=1.30, c=1.67, s=1.50, b=1.20, f=1.40, p=1.30, up=.75)}
PATTERN = dict(iron=840, steel=2690)

DEF = dict(
 days=3650, seed=1, pop0=12, beds0=12, built0=3, hearth0=2600, tower0=3200, chest0=600, shops0=120,
 tills0=dict(quarry=260, yard=420, sawpit=300, bakery=380),
 fee_per_head=3.0, fee_tower_boost=0.0, tower_start_pop=60, tower_bricks=40000,
 court_pop=100, queen_stipend=120, tower_floor=250, floor_scales=False,
 pub_share=.1777, kids=.12, food_share=.18, merch_share=.07, stall_share=.045, pave_share=.05,
 festival_every=30, idle_pay=.5, job_gate=None, newcomer_purse=20, mstar=150,
 tools_on=True, iron_pop=120, steel_pop=180, steel_delay=60, art_on=True, steer_patterns_days=20,
 landmark_pil=True, bazaar_on=True, bf_subsidy=.5, wholesale=.70, import_on=True,
 fee_shock=None,   # (start_day, length, factor)
 harvest_sd=.12, famine=None, immig_cap=4, immig_pct=.02, pop_max=2000, works_floor_min=0,
 court_tell_fee=25, court_tells_per_day=0.0, seasons_farm=False, yield_mult=1.0, follow_max=30, seasons_labour=False, farm_rule='spec', plots0=3, max_plots=3000, plot_cost=250, import_mult=1.6, granary_cost=1400, granary_cap=1200, yield_shock=None, fish_on=False, fish_quay_force=None, fish_closure=None, fish_crew_cap=.25, fish_pcap=1.6, castle_on=False, castle_share=.35, castle_gate_shift=0, castle_roster=770, castle_roster_cap=.55, castle_labour=.25, sites_max_cap=8, hearth_spill=False, import_slope=.8, price_cover_ref=1.0, pil_rate=.15, works_frac=.2, reserve_days=8, relief_cap=.01, remit=.03, label='baseline')

class Sim:
    def __init__(s, **kw):
        c = copy.deepcopy(DEF); c.update(kw); s.c = c; s.food_now = None; s.farm_now = 0; s.mb_now = 0
        s.rng = random.Random(c['seed']); s.d = 0
        s.pop = float(c['pop0']); s.beds = float(c['beds0']); s.built = float(c['built0'])
        P = dict(chest=c['chest0'], hearth=c['hearth0'], tower=c['tower0'], bf=300, shops=c['shops0'], smith=50, work=0,
                 quarry=c['tills0']['quarry'], yard=c['tills0']['yard'], sawpit=c['tills0']['sawpit'], bakery=c['tills0']['bakery'])
        for k in range(1, 6): P['S%d' % k] = 0.0
        s.P = P; s.minted = {}; s.sunk = {}; s.fl = {}
        # seed purses by station mean (code gives [10,30,50,120,300,1200] dr)
        s.nst = s.stn_counts(s.pop)
        for k, m in zip(range(1, 6), [10, 30, 50, 120, 300]): P['S%d' % k] = m * s.nst[k - 1]
        s.total0 = s.total()
        s.flow = 1; s.wi = 1.0; s.Pr = dict(BASEP); s.sites = []; s.stock_loaf = 3 * 2 * s.pop
        s.tier = 'bronze'; s.t_iron = s.t_steel = None; s.art_day = None; s.art_streak = 0; s.pat_due = {}
        s.bz = 0; s.wb_hist = [0] * 5; s.cap_hist = []; s.req_hist = [1] * 5; s.harv = 1.0; s.famine_left = 0
        s.tower_done = 0.0; s.bazaar_done = 0; s.tower_site = None; s.log = []; s.series = []
        s.stats = dict(relief_days=0, alms=0.0, idle_cost=0.0, loans=0.0, mint_total=0.0, newcomer_mint=0.0, floor_paid=0.0)
        s.beds_building = 0; s.fboost = 0.1
        s.grain = 60 * 2 * s.pop; s.plots = float(c['plots0']); s.granaries = 1; s.imp_q = []; s.yq = dict(w=1.0, b=1.0); s.low_cov_days = 0
        s.stats.update(import_cost=0.0, import_days=0, short_days=0, export_income=0.0, plots_built=0, granaries_built=0)
        s.food_now = None; s.farm_now = 0; s.mb_now = 0; s.P['castle'] = 0.0; s.csites = []; s.cstage = {}; s.cin_prev = 0.0; s.prday = 0.0; s.cstart = None; s.frng = random.Random(c["seed"] + 7); s.fS = dict(R=1500., C=8000., O=12000.); s.quay = None; s.fqd = None; s.flanded = 0.0; s.fcrew = 0.0; s.fstats = dict(landed=0.0, days=0, crew_max=0.0, short_spring=0, peak_price=0.0, fish_le=0.0, cap_days=0); s.fprice = 1.0; s.cend = None; s.cprog = 0.0; s.cin10 = [0.0] * 10

    # ---- helpers
    def total(s): return sum(s.P.values())
    def t(s, a, b, x):
        if x <= 0: return 0
        s.P[a] -= x; s.P[b] += x; k = a + '>' + b; s.fl[k] = s.fl.get(k, 0) + x; return x
    def mint(s, to, x, why):
        s.P[to] += x; s.minted[why] = s.minted.get(why, 0) + x
    def sink(s, frm, x, why):
        s.P[frm] -= x; s.sunk[why] = s.sunk.get(why, 0) + x
    def stn_counts(s, pop):
        c = s.c; pub = c['pub_share'] * pop * min(1, pop / 150); food = c['food_share'] * pop
        if c['seasons_farm'] and s.food_now is not None: food = s.food_now
        kids = c['kids'] * pop; stall = c['stall_share'] * pop; merch = (c['merch_share'] - c['stall_share']) * pop
        Wc = pop - kids - pub - food - stall - merch
        f1, f2 = (s.farm_now, s.mb_now) if (c['seasons_farm'] and s.food_now is not None) else (.44 * food, .56 * food)
        s1 = f1 + .505 * Wc * (1 - c['pave_share']) + c['pave_share'] * Wc
        s2 = f2 + .495 * Wc * (1 - c['pave_share']) + stall
        return [s1, s2, .6 * pub + merch, .28 * pub, .12 * pub + (1 if pop >= c['court_pop'] else 0)]

    # ---- tools, artificer
    def tm(s, key): return TOOLS[s.tier][key] if s.c['tools_on'] else 1.0

    def step(s):
        c = s.c; P = s.P; d = s.d; pop = s.pop
        # flow, harvest
        row = MARKOV[s.flow]; r = s.rng.random(); acc = 0
        for i, p in enumerate(row):
            acc += p
            if r <= acc: nf = i; break
        s.flow = nf
        if d % 90 == 0: s.harv = min(1.3, max(.7, s.rng.gauss(1, c['harvest_sd'])))
        if c['famine'] and d == c['famine'][0]: s.famine_left = c['famine'][1]
        hv = s.harv * (.4 if s.famine_left > 0 else 1); s.famine_left = max(0, s.famine_left - 1)
        fb, ff, pf = BUILD_MOD[nf], FEE_F[nf], PIL_F[nf]
        cal = (150 + d) % 360; month = cal // 30; sn = month // 3     # the game opens on Greenledge 1 (month index 5); winter = Ashtide, Rimefall, Stillwane
        if c['seasons_labour']:
            pr_ = [.10, .18, .12, .15][sn]; dp_ = [.02, .03, .05, .03][sn]
            u = s.rng.random(); ps = [.45, .10, .10, .17]; tot = sum(ps) + pr_ + dp_; u *= tot; st_ = 5; acc = 0
            for i_, p_ in enumerate(ps + [pr_, dp_]):
                acc += p_
                if u <= acc: st_ = i_; break
            WX = dict(m=[1, .95, .9, 1, .6, 0], p=[1, 1, .95, 1, .8, .5], q=[1, .95, .9, 1, .75, 0], s=[1, 1, 1, 1, .9, .8])
            SM = dict(m=[.8, 1.0, .95, 1.05], p=[.85, .9, .9, 1.0], q=[.8, .95, 1.0, 1.05], s=[1.1, 1.0, .95, 1.1])
            sm_b = SM['m'][sn] * WX['m'][st_]; sm_m = sm_b; sm_q = SM['q'][sn] * WX['q'][st_]; sm_s = SM['s'][sn] * WX['s'][st_]; sm_p = SM['p'][sn] * WX['p'][st_]
            sm_b, sm_m, sm_q, sm_s, sm_p = [min(1.2, max(.4, x)) if x > 0 else 0.05 for x in (sm_b, sm_m, sm_q, sm_s, sm_p)]
        else: sm_b = sm_m = sm_q = sm_s = sm_p = 1.0
        # tool tiers and the artificer (spec gates)
        if c['tools_on']:
            if s.tier == 'bronze' and pop >= c['iron_pop']: s.tier = 'iron'; s.t_iron = d; s.pat_due[d + c['steer_patterns_days']] = PATTERN['iron']
            if s.tier == 'iron' and pop >= c['steel_pop'] and d >= (s.t_iron or 1e9) + c['steel_delay']:
                s.tier = 'steel'; s.t_steel = d; s.pat_due[d + c['steer_patterns_days']] = PATTERN['steel']
        if d in s.pat_due:
            x = s.pat_due[d]; s.t('chest', 'smith', x)   # the Steward pays the pattern fee after the player does not
        ok = (pop >= 250 and s.built >= 35 and sum(s.wb_hist) / 5 >= 300 and s.nst[1] >= 20)
        if c['art_on'] and s.art_day is None and s.tier == 'steel':
            s.art_streak = s.art_streak + 1 if ok else 0
            if s.art_streak >= 5:
                s.art_day = d; s.t('chest', 'work', 1500)  # ADVANCE
        art_a = 0.0; heron = 0.0; roller = 1.0
        if s.art_day is not None:
            age = d - s.art_day; art_a = min(.8, .5 + .1 * (age // 60)); heron = .8 if age > 120 else .5 if age > 30 else 0
            roller = 1 / 3 if age > 180 else 1.0
        # composition
        kids = c['kids'] * pop; pubn = c['pub_share'] * pop * min(1, pop / 150); food = c['food_share'] * pop * (1 + s.fboost)
        if c['seasons_farm']:
            mb = .56 * c['food_share'] * pop * (1 + s.fboost); farmers = s.plots * c['yield_mult'] / 4.5; food = mb + farmers
            if c['fish_on']:
                FK = dict(R=(1500, .12, [.6,.6,1,1.2,1.3,1.1,.8,.8,.9,1,.8,.7]), C=(8000, .08, [.5,.5,.6,.8,1,1.3,1.4,1.4,1.2,1,.7,.5]), O=(12000, .07, [.8,.8,.8,.8,.9,1.1,1.2,1.2,1.2,1.3,1,.9]))
                mo_ = (((150 + d) % 360) // 30)
                for z_, (K0_, r_, tab_) in FK.items():
                    K_ = K0_ * tab_[mo_]; S_ = s.fS[z_]; S_ += r_ * S_ * (1 - S_ / K_) - (s.flz.get(z_, 0) if hasattr(s, 'flz') else 0); s.fS[z_] = max(S_, .3 * K_)
                if s.quay is None and pop >= 100 and s.fqd is None: s.fqd = d + s.frng.randint(0, 60)
                if c['fish_quay_force'] is not None and d >= c['fish_quay_force']: s.quay = s.quay or d
                if s.fqd is not None and d >= s.fqd and s.quay is None and c['fish_quay_force'] is None: s.quay = d
                sea_ok = s.quay is not None
                cl_ = c['fish_closure']; cal_ = (150 + d) % 360
                if cl_ and cl_[0] <= cal_ < cl_[1]: sea_ok = False
                pidx = min(1.5, max(.75, s.Pr['loaf']))
                dem = pop * min(c['fish_pcap'], .3 + 1.2 * min(1, max(0, (pidx - 1.0) / .5))) * .85
                zone_sf = lambda z_: min(1.2, max(.35, s.fS[z_] / (FK[z_][0] * FK[z_][2][mo_]) / .6))
                seas_ = (.85, 1.10, 1.0, 1.15)[mo_ // 3]
                wx_ = 0 if s.frng.random() < .12 else s.frng.uniform(.9, 1.1)
                cap_cr = c['fish_crew_cap'] * mb
                need_cr = dem / 14.4
                crew = min(cap_cr, max(1.0, need_cr))
                supply = crew * 14.4 * seas_ * wx_
                zs = zone_sf('R') if not sea_ok else (.25 * zone_sf('R') + .45 * zone_sf('C') + .30 * zone_sf('O'))
                supply *= min(1.2, zs)
                if not sea_ok: supply = min(supply, 45 * zone_sf('R') * wx_ * (1 if crew > 1 else .3)); crew = min(crew, 4)
                landed = min(dem, supply)
                s.flz = dict(R=landed * (1 if not sea_ok else .1), C=landed * (0 if not sea_ok else .5), O=landed * (0 if not sea_ok else .4))
                s.flanded = landed; s.fcrew = crew; mb = max(.0, mb - crew); food = mb + farmers
                st_ = s.fstats; st_['landed'] += landed; st_['days'] += 1; st_['crew_max'] = max(st_['crew_max'], crew); st_['fish_le'] += landed * .5
                if crew >= cap_cr - 1e-9 and need_cr > cap_cr: st_['cap_days'] += 1
            else: s.flanded = 0.0; s.fcrew = 0.0
            s.food_now, s.farm_now, s.mb_now = food, farmers, mb
        stall = c['stall_share'] * pop; merch = (c['merch_share'] - c['stall_share']) * pop
        Wc = pop - kids - pubn - food - stall - merch; pave = c['pave_share'] * Wc * (roller * .5 + .5 if roller < 1 else 1)
        Wb = Wc - c['pave_share'] * Wc
        wi = s.wi
        # ---- valve 1: readings fee; valve 2: pilgrims
        seers = .22 * pubn; share = min(1, seers / max(1e-9, .03 * pop)) if pop > 0 else 0
        fee = c['fee_per_head'] * pop * ff * share * (1 + c['fee_tower_boost'] * s.tower_done)
        if c['fee_shock'] and c['fee_shock'][0] <= d < c['fee_shock'][0] + c['fee_shock'][1]: fee *= c['fee_shock'][2]
        s.mint('chest', fee * .7, 'readings'); s.mint('S4', fee * .3, 'readings')
        lm = min(30, .08 * s.built)  # finished landmarks (towers, halls): TG 8 percent of buildings, cap 30
        if c['court_tells_per_day']: s.mint('chest', c['court_tell_fee'] * c['court_tells_per_day'], 'court tell')  # Spec 10A.7: Vivid reading told to the Court, 25 dr once a day (Forest, 26 Nov)
        pil = c['pil_rate'] * pop * pf * ((1 + lm / 40) if c['landmark_pil'] else (1 + s.built / 120))
        s.mint('chest', pil * 2, 'pilgrim toll'); s.mint('shops', pil * 15, 'pilgrim spend')
        # ---- construction
        # pricing
        Pr = s.Pr
        tmb, tmm, tmq, tms, tmc, tmp = s.tm('b') * sm_b, s.tm('m') * sm_m, s.tm('q') * sm_q, s.tm('s') * sm_s, s.tm('c') * sm_s, s.tm('p') * sm_p
        porter_coef = COEF['porter'] * ((1 - art_a) + art_a * .0028 / COEF['porter']) / tmp
        chain = COEF['mason'] / tmm + COEF['quarrier'] / tmq + COEF['sawyer'] / tms + COEF['cutter'] / tmc + porter_coef
        sites_max = min(c['sites_max_cap'], 1 + int(Wb // 15))
        # tower site
        if s.tower_site is None and pop >= c['tower_start_pop']:
            s.tower_site = dict(kind='tower', client='tower', total=c['tower_bricks'], done=0, nb=12, h0=2, beds=0)
        # admit sites at dawn
        active = [x for x in s.sites]
        beds_future = s.beds + 4 * len([x for x in active if x['kind'] == 'house'])
        def site_rate(x):
            frac = x['done'] / x['total']; h = x['h0'] + (23 * frac if x['kind'] == 'tower' else 4)
            rel = heron if x['kind'] == 'tower' else (.5 * (heron > 0))
            return 80 * tmb * max(.5, 1 - .02 * h * (1 - rel))
        def unit_cost(x):
            r = site_rate(x) / (80 * tmb) if False else None
            return Pr['brick'] + BRICK_PLANKS * Pr['plank'] + BRICK_LOGS * Pr['log'] + (1 / site_rate(x) * BAND['builder'] + porter_coef * BAND['porter']) * wi
        if len(active) < sites_max:
            want = 'house' if beds_future < 1.15 * pop + 4 else 'other'
            if c['bazaar_on'] and pop >= 150 and s.bz < 1 and want != 'house': want = 'bazaar2'
            if c['bazaar_on'] and pop >= 600 and s.bz < 2 and s.bz >= 1 and want != 'house': want = 'bazaar3'
            spec = dict(house=(2300, 'hearth', 4), other=(3000, 'hearth', 0), bazaar2=(24000, 'bf', 0), bazaar3=(27000, 'bf', 0))[want]
            probe = dict(kind=want, client=spec[1], total=spec[0], done=0, nb=4, h0=1, beds=spec[2])
            cost2 = 2 * 290 * unit_cost(probe)
            fund = P[spec[1]] + (P['hearth'] * c['bf_subsidy'] if spec[1] == 'bf' else 0)
            if fund >= cost2 and (want in ('house', 'other') or want not in [x['kind'] for x in active]):
                s.sites.append(probe); active.append(probe)
                if want.startswith('bazaar'): s.bz = int(want[-1]) - 1 + 0.5
        # works allocation: house-like sites first by completion, tower gets leftover but at least one builder
        order = sorted(active, key=lambda x: -(x['done'] / x['total']))
        if c['castle_on'] and pop >= c['court_pop']:
            cum = sum(v for k_, v in s.fl.items() if k_.endswith('>chest')) + .7 * s.minted.get('readings', 0) + sum(s.minted.get(k_, 0) for k_ in ('pilgrim toll', 'relief', 'grain export', 'court tell'))
            cin = cum - s.cin_prev; s.cin_prev = cum; s.cin10 = (s.cin10 + [cin])[-10:]
            surplus10 = sum(s.cin10) / 10 - s.prday
            court_pay = c['queen_stipend'] + .12 * pubn * BAND['court'] * wi
            G = c['castle_gate_shift']
            STG = [('C1', 360, 6000, lambda: surplus10 >= 1.5 * court_pay), ('C2', 450, 18000, lambda: True), ('C3', 500, 11000, lambda: s.cstage.get('C2', 0) >= .6),
                   ('C4', 550, 11000, lambda: s.cstage.get('C2', 0) >= .6 and surplus10 >= 200), ('C5', 650, 14000, lambda: s.cstage.get('C3', 0) >= 1),
                   ('C6', 700, 6000, lambda: s.cstage.get('C5', 0) >= .5), ('C7', 700, 6000, lambda: s.cstage.get('C2', 0) >= 1)]
            for nm_, gp, pcs, ok_ in STG:
                if nm_ in s.cstage or len(s.csites) >= 2: continue
                if pop >= gp + G and ok_():
                    s.cstage[nm_] = 0.0; s.csites.append(dict(kind='castle', client='castle', total=pcs * .46 / .6, done=0, nb=12, h0=2, beds=0, id=nm_))
                    if s.cstart is None: s.cstart = d
            if s.csites:
                res_ = 8 * s.prday; bud = min(c['castle_share'] * max(0, surplus10), max(0, P['chest'] - res_)); s.t('chest', 'castle', bud)
        order += list(s.csites)
        if s.tower_site: order.append(s.tower_site)
        ws_b = ws_p = 0.0; labour = Wb; B_tot = 0; req_tot = 0; used_cost = 0; bsum = dict(b=0, m=0, q=0, s=0, c=0, p=0)
        spend = {'hearth': 0, 'tower': 0, 'bf': 0, 'castle': 0}; clab = 0.0; mat = dict(brick=0, plank=0, log=0)
        sub_used = 0
        for x in order:
            rate = site_rate(x); nb = x['nb']; req = min(nb * rate * fb, x['total'] - x['done'])
            req_tot += req
            lpb = 1 / rate + chain
            if x['kind'] == 'tower' and x is order[-1]: lpb_min = lpb
            lab_ok = labour / lpb
            if x['kind'] == 'tower': lab_ok = max(lab_ok, min(req, 80))  # never below one builder
            if x['kind'] == 'castle': lab_ok = min(lab_ok, max(0, c['castle_labour'] * Wb - clab) / lpb)
            uc = unit_cost(x)
            fund = P[x['client']] + 3 * req * uc if x['client'] != 'bf' else P['bf'] + P['hearth'] * c['bf_subsidy'] + 3 * req * uc
            if x['client'] != 'bf' and x['client'] != 'tower' and x['kind'] != 'tower': fund = P[x['client']] + 3 * req * uc - spend['hearth']
            if x['client'] == 'tower': fund = P['tower'] + 3 * req * uc - spend['tower']
            if x['client'] == 'castle': fund = P['castle'] - spend['castle']
            elif x['client'] == 'bf': fund = P['bf'] + P['hearth'] * c['bf_subsidy'] + 3 * req * uc - spend['bf']
            aff = max(0, fund) / uc
            B = max(0, min(req, lab_ok, aff))
            if B <= 0: continue
            if x['kind'] == 'castle': clab += B * lpb; s.cstage[x['id']] = (x['done'] + B) / x['total']
            labour -= B * lpb; B_tot += B; spend[x['client']] += B * uc
            x['done'] += B
            bsum['b'] += B / rate; bsum['m'] += B * COEF['mason'] / tmm; bsum['q'] += B * COEF['quarrier'] / tmq
            bsum['s'] += B * COEF['sawyer'] / tms; bsum['c'] += B * COEF['cutter'] / tmc; bsum['p'] += B * porter_coef
            mat['brick'] += B; mat['plank'] += B * BRICK_PLANKS; mat['log'] += B * BRICK_LOGS
            # pay: bricks to yard, planks/logs to sawpit, site wages to builders + porters (they are Station 2 and 1)
            cl = x['client']
            if cl == 'bf':
                need = B * uc; sub = max(0, need - max(0, P['bf'])) * 1.0
                sub = min(P['hearth'] * c['bf_subsidy'] if P['hearth'] > 0 else 0, need * c['bf_subsidy'])
                if sub > 0: s.t('hearth', 'bf', sub); sub_used += sub
            s.t(cl, 'yard', B * Pr['brick']); s.t(cl, 'sawpit', B * BRICK_PLANKS * Pr['plank'] + B * BRICK_LOGS * Pr['log'])
            wb_site = B / rate * BAND['builder'] * wi; wp_site = B * porter_coef * BAND['porter'] * wi
            s.t(cl, 'S2', wb_site); s.t(cl, 'S1', wp_site); ws_b += wb_site; ws_p += wp_site
            if x['done'] >= x['total'] - 1e-6:
                if x['kind'] == 'tower': s.tower_done = 1.0
                elif x['kind'] == 'castle':
                    s.csites.remove(x); s.cstage[x['id']] = 1.0; s.built += x['total'] / 3000
                    if len(s.cstage) == 7 and all(v >= 1 for v in s.cstage.values()) and s.cend is None: s.cend = d
                else:
                    s.sites.remove(x); s.beds += x['beds']; s.built += 1 if x['total'] <= 3000 else x['total'] / 3000
                    if x['kind'].startswith('bazaar'): s.bz = int(x['kind'][-1]) - 1 + 1.0
        if s.tower_site: s.tower_done = min(1.0, s.tower_site['done'] / s.tower_site['total'])
        s.req_hist = (s.req_hist + [max(1, req_tot)])[-5:]
        # chain wages (paid by tills at the payday)
        nq, nm, ns, nc = bsum['q'], bsum['m'], bsum['s'] , bsum['c']
        def pay(frm, to, x): return s.t(frm, to, x)
        # yard buys rough stone from quarry at wholesale
        stone = mat['brick'] / 4
        s.t('yard', 'quarry', stone * BASEP['rough'] * c['wholesale'] if 'rough' in BASEP else stone * .6 * c['wholesale'])
        w_q = nq * BAND['quarrier'] * wi; w_m = nm * BAND['mason'] * wi; w_s = ns * BAND['sawyer'] * wi; w_c = nc * BAND['cutter'] * wi
        s.t('quarry', 'S1', w_q); s.t('yard', 'S2', w_m); s.t('sawpit', 'S2', w_s); s.t('sawpit', 'S1', w_c)
        # tool upkeep: tills pay the smith; 45 percent of the price is imported iron
        workers_used = bsum['b'] + nq + nm + ns + nc + bsum['p']
        up = workers_used * TOOLS[s.tier]['up'] * (1 if c['tools_on'] else 0)
        if up > 0:
            sh = (nq * 1.0) / max(1e-9, workers_used)
            for frm, share in (('quarry', nq), ('yard', nm), ('sawpit', ns + nc)): s.t(frm, 'smith', up * share / workers_used)
            s.t('hearth', 'smith', up * (bsum['b'] + bsum['p']) / workers_used)
        # pavers and idle crews, paid by the Crown
        w_pave = pave * BAND['paver'] * wi * 1.5
        idle = max(0, labour - 0)  # unused labour of the brick chain
        s.cap_hist.append(Wb)
        idle_frac = idle / max(1, Wb)
        if pop >= c['tower_start_pop'] or True:
            idle_cost = idle * c['idle_pay'] * 7.5 * wi
        s.t('chest', 'S1', w_pave * .8); s.t('chest', 'S2', w_pave * .2)
        s.t('chest', 'S1', idle_cost * .5); s.t('chest', 'S2', idle_cost * .5); s.stats['idle_cost'] += idle_cost
        # smith wage: one smith per 25 dr of upkeep a day, at least one once iron exists
        nsm = max(1 if s.tier != 'bronze' else 0, up / 25)
        s.t('smith', 'S3', min(max(0, P['smith']) + 0, nsm * BAND['smith'] * wi))
        if P['smith'] > 400: s.t('smith', 'chest', (P['smith'] - 400) * .25)
        s.sink('smith', max(0, min(P['smith'], up * .45)) * .5, 'imports')
        # food: seasons farm model (grain, granary, plots) or the older bread-stock model
        if c['seasons_farm']:
            if cal == 0 or d == 0:
                yw = min(1.2, max(.3, s.rng.gauss(1, .18))); yb = min(1.2, max(.3, s.rng.gauss(1, .12)))
                if c['yield_shock'] and d // 360 == c['yield_shock'][0]: yw *= c['yield_shock'][1]; yb *= c['yield_shock'][1]
                s.yq = dict(w=yw, b=yb)
            inflow = 0.0
            if 199 <= cal < 265: inflow += s.plots * c['yield_mult'] * .7 * 2160 * s.yq['w'] / 66
            if 210 <= cal < 250: inflow += s.plots * c['yield_mult'] * .3 * 1730 * s.yq['b'] / 40
            s.grain = s.grain * (1 - .0005) + inflow
            gcap = c['granary_cap'] * s.granaries
            if s.grain > gcap:
                ex = s.grain - gcap; s.grain = gcap; inc_ = ex * .5 * BASEP['loaf']; s.mint('chest', inc_, 'grain export'); s.stats['export_income'] += inc_
            # arrivals of ordered grain
            for ar in [x for x in s.imp_q if x[0] <= d]: s.grain += ar[1]
            s.imp_q = [x for x in s.imp_q if x[0] > d]
            wind = .1 if nf == 0 else s.rng.uniform(.2, .9); mm = min(1.6, max(0, .3 + 1.4 * wind)) if wind >= .1 else 0
            capb = mb * 19.8 * mm
            bread = min(s.grain, capb); s.grain -= bread
            s.stock_loaf += bread - (2 * pop - .5 * s.flanded)
            if s.stock_loaf < 0:
                s.stats['short_days'] += 1; s.stock_loaf = 0
                if 2 <= (((150 + d) % 360) // 30) <= 4: s.fstats['short_spring'] += 1
            s.stock_loaf = min(s.stock_loaf, 3 * 2 * pop)
            gcov = (s.grain + s.stock_loaf) / max(1, 2 * pop); cov = gcov
            s.t('bakery', 'S1', (farmers * BAND['farmer'] + s.fcrew * 6) * wi); w_fish_ = 0; s.t('bakery', 'S2', mb * BAND['miller'] * wi); w_food = (farmers * BAND['farmer'] + mb * BAND['miller'] + s.fcrew * 6) * wi
            s.fboost = min(.4, max(0, s.fboost + (.01 if capb / max(1, 2 * pop) < 1.1 else -.005 if capb / max(1, 2 * pop) > 1.8 else 0)))
            # imports under 20 days of cover: 1.6 x base, six days by cart, paid by the Chest then the Hearth Fund
            if gcov < 20 and not s.imp_q:
                qty = (30 - gcov) * 2 * pop; unit = c['import_mult'] * BASEP['loaf']
                afford = max(0, P['chest']) + max(0, P['hearth']); q2 = min(qty, afford / unit)
                if q2 > 1:
                    cost = q2 * unit; fromc = min(max(0, P['chest']), cost); s.sink('chest', fromc, 'grain imports'); s.sink('hearth', cost - fromc, 'grain imports')
                    s.imp_q.append((d + 6 + (1 if nf == 3 else 0), q2)); s.stats['import_cost'] += cost; s.stats['import_days'] += 1
            # farm growth
            if c['farm_rule'] == 'spec':
                s.low_cov_days = s.low_cov_days + 1 if gcov < 40 else 0
                if s.low_cov_days >= 180 and s.plots < c['max_plots']:
                    s.plots += 2; s.low_cov_days = 0; s.stats['plots_built'] += 2
            elif c['farm_rule'] == 'follow' and d % 30 == 0:
                need = 2 * pop * 365 / (1950 * c['yield_mult']) * 1.05; add = min(c['follow_max'], max(0, need - s.plots), c['max_plots'] - s.plots)
                add = min(add, (max(0, P['hearth']) + max(0, P['chest'])) / c['plot_cost'])
                cost = add * c['plot_cost']
                if add >= 1:
                    fh = min(max(0, P['hearth']), cost); s.t('hearth', 'yard', fh * .5); s.t('hearth', 'sawpit', fh * .5)
                    s.t('chest', 'yard', (cost - fh) * .5); s.t('chest', 'sawpit', (cost - fh) * .5); s.plots += add; s.stats['plots_built'] += add
            if gcap < 20 * 2 * pop and P['hearth'] > c['granary_cost'] * 2 and s.granaries < 400:
                s.t('hearth', 'yard', c['granary_cost'] * .6); s.t('hearth', 'sawpit', c['granary_cost'] * .4); s.granaries += 1; s.stats['granaries_built'] += 1
        else:
            farm, mill, bake = .44 * food, .19 * food, .37 * food
            w_food = (farm * BAND['farmer'] + (mill + bake) * BAND['miller']) * wi
            s.t('bakery', 'S1', farm * BAND['farmer'] * wi); s.t('bakery', 'S2', (mill + bake) * BAND['miller'] * wi)
            prod = food * 11 * hv  # chain bottleneck: farmer 25 loaves, miller 60, baker 30 give about 11 loaves per food worker
            s.stock_loaf = max(0, s.stock_loaf + prod - 2 * pop)
            cov = s.stock_loaf / max(1, 2 * pop)
            s.fboost = min(.4, max(0, s.fboost + (.01 if cov < 1.2 else -.005 if cov > 2.5 else 0)))
            s.stock_loaf = min(s.stock_loaf, 6 * 2 * pop)

        # public payroll, queen, wardens etc. from the Crown Chest (85 percent when short)
        ppub = pubn
        w_pub = ppub * (.30 * BAND['warden'] + .30 * BAND['scholar'] + .22 * BAND['seer'] + .06 * BAND['guild'] + .12 * BAND['court']) * wi
        queen = c['queen_stipend'] if pop >= c['court_pop'] else 0
        wts = dict(C1=6000, C2=18000, C3=11000, C4=11000, C5=14000, C6=6000, C7=6000)
        s.cprog = sum(wts[k_] * v_ for k_, v_ in s.cstage.items()) / sum(wts.values())
        w_roster = 0.0
        if c['castle_on'] and s.cprog > 0:
            inc10 = max(1.0, sum(s.cin10) / 10); w_roster = max(0.0, min(c['castle_roster'] * s.cprog * wi, c['castle_roster_cap'] * inc10 - w_pub - queen))
        pr = w_pub + queen + w_roster
        pay_ratio = 1.0 if P['chest'] >= pr else .85
        pw = w_pub * pay_ratio
        s.t('chest', 'S3', w_roster * .75 * pay_ratio); s.t('chest', 'S5', w_roster * .25 * pay_ratio)
        s.t('chest', 'S3', ppub * (.30 * BAND['warden'] + .30 * BAND['scholar']) * wi * pay_ratio)
        s.t('chest', 'S4', ppub * (.22 * BAND['seer'] + .06 * BAND['guild']) * wi * pay_ratio)
        s.t('chest', 'S5', ppub * .12 * BAND['court'] * wi * pay_ratio + queen)
        # shops: merchants and stallkeepers take profit out of the till
        # ---- payday: tithe, rent, bread, spending (per Station pool)
        cnt = s.stn_counts(pop); s.nst = cnt
        inc = {k: 0.0 for k in range(1, 6)}
        # income this day is whatever flowed into each S pool since its last reading
        for k in range(1, 6): inc[k] = P['S%d' % k] - getattr(s, 'last_S%d' % k, P['S%d' % k])
        A = {}
        bread_price = Pr['loaf']; kidcost = kids * 2 * bread_price
        spend_total = 0; alms = 0
        for k in range(1, 6):
            n = max(1e-9, cnt[k - 1]); M = P['S%d' % k]
            if M <= 0: continue
            w = max(0, inc[k]) if True else 0
            tith = min(M, w * TITHE[k]); rent = min(M - tith, RENT[k] * n)
            s.t('S%d' % k, 'chest', tith); s.t('S%d' % k, 'hearth', rent)
            bread = n * 2 * bread_price + (kidcost * (cnt[k - 1] / max(1e-9, cnt[0] + cnt[1])) if k in (1, 2) else 0)
            M2 = P['S%d' % k]; paid = min(M2, bread); s.t('S%d' % k, 'bakery', paid); alms += max(0, bread - paid)
            M3 = P['S%d' % k]
            disp = max(0, w - tith - rent - bread)
            p = .35 + .30 * min(1, max(0, (M3 / n - 30) / 60))
            sp = p * disp + .05 * max(0, M3 - CAP[k] * n)
            sp = min(sp, max(0, M3)); s.t('S%d' % k, 'shops', sp); spend_total += sp
            A[k] = (w - tith) / max(1e-9, n) / (2 * bread_price + RENT[k]) if k < 3 else None
        if alms > 0:
            s.t('chest', 'bakery', min(alms * Pr['loaf'], max(0, P['chest']))); s.stats['alms'] += alms
        # shops: takings R = citizen spending + pilgrim spending. Imports leave (valve 3), market tithe, local suppliers, profit
        R = spend_total + pil * 15; nM, nS = merch, stall; wM, wS = nM * 12, nS * 9.5
        M_head = (sum(P['S%d' % k] for k in range(1, 6))) / max(1, pop)
        i = min(.6, max(.05, .20 + c['import_slope'] * (M_head - c['mstar']) / c['mstar'])) if c['import_on'] else 0
        def sh(x): return max(0, min(P['shops'], x))
        # spec 10A.7 valve 3: import share i of shop sales leaves; market tithe 10 percent; merchants keep a margin inside their band;
        # the rest pays local suppliers (artisans and workshop crews, not modelled one by one) so the till passes coin through
        m_oil = [1.35, 1.0, .85, 1.1][sn] if c['seasons_labour'] else 1.075   # 11A.6 lamp oil demand; oil is imported, so it moves the import share
        s.sink('shops', sh(R * max(0, i + .04 * (m_oil - 1.075))), 'imports')
        s.t('shops', 'chest', sh(R * .10))
        margin = sh(R * .25 * (1 - i)); capM = (nM * 30 + nS * 11) * wi; pay_m = min(margin, capM)
        if wM + wS > 0:
            s.t('shops', 'S3', sh(pay_m * wM / (wM + wS))); s.t('shops', 'S2', sh(pay_m * wS / (wM + wS)))
        s.t('shops', 'chest', sh(pay_m * .08))   # faction dues, 8 percent of the day's margin
        loc = sh(max(0, P['shops'] - R * .02))
        s.t('shops', 'S1', loc * .25); s.t('shops', 'S2', loc * .5); s.t('shops', 'S3', loc * .25)
        # remittance 3 percent
        s.sink('chest', max(0, min(P['chest'], (fee * .7 + 1) * c['remit'])), 'remittance')
        # till rules
        for k in ('quarry', 'yard', 'sawpit', 'bakery'):
            if P[k] > 800: s.t(k, 'chest', (P[k] - 800) * .25)
            if P[k] < 0: s.stats['loans'] += -P[k]; s.t('chest', k, -P[k])
        for k in ('hearth', 'tower'):
            pass
        # works budget: 0.2 * (Chest - Reserve); Tower floor
        prday = pr + w_pave; s.prday = prday
        wbud = max(0, (P['chest'] - c['reserve_days'] * prday) * c['works_frac'])
        s.wb_hist = (s.wb_hist + [wbud])[-5:]
        wb = sum(s.wb_hist) / 5 if True else wbud
        wb = min(wb, max(0, P['chest']))
        floor = c['tower_floor'] * (min(1, pop / 300) if c['floor_scales'] else 1) if s.tower_site else 0
        tw = max(wb * .4, floor); tw = min(tw, max(0, P['chest'] - wb * .6))
        tw = tw if P['tower'] < 5000 else 0
        s.t('chest', 'hearth', wb * .6); s.t('chest', 'tower', tw); s.stats['floor_paid'] += tw
        if c['hearth_spill'] and P['hearth'] > 20 * 1500: s.t('hearth', 'chest', (P['hearth'] - 30000) * .15)
        # tower and hearth funds in debt are covered by the Crown only for tills (spec); funds just wait
        # valve 4: relief and Jubilee
        if P['chest'] < 3 * prday:
            m = min(3 * prday - P['chest'], s.total() * c['relief_cap']); s.mint('chest', m, 'relief'); s.stats['relief_days'] += 1
        if P['chest'] > 16 * prday and prday > 0:
            jub = (P['chest'] - 16 * prday) * .1
            for k in (1, 2, 3): s.t('chest', 'S%d' % k, jub * cnt[k - 1] / max(1e-9, cnt[0] + cnt[1] + cnt[2]))
        # festival gift, Steward's review
        if c['festival_every'] and d % c['festival_every'] == 0 and d > 0:
            gift = (w_q + w_m + w_s + w_c + w_food + ws_b + ws_p) + w_pave
            s.t('chest', 'S1', gift * .5); s.t('chest', 'S2', gift * .5)
        if d % 7 == 0:
            s.wi = min(1.3, max(.9, s.wi + min(.03, max(-.03, (Pr['loaf'] - s.wi) / 2))))
        # prices
        cov_b = min(1.5, (Wb / max(1e-9, chain + 1 / 80)) / max(1, sum(s.req_hist) / 5)) if True else 1
        for k, cv in (('loaf', cov / c['price_cover_ref']), ('brick', cov_b), ('plank', cov_b), ('log', cov_b)):
            m = min(1.5, max(.75, max(.05, cv) ** -.35)); tg = BASEP[k] * m
            Pr[k] = min(Pr[k] * 1.04, max(Pr[k] * .96, tg))
        Pr['loaf'] = min(1.5, max(.75, Pr['loaf']))
        # immigration
        vac = s.beds - pop
        gate = True if c['job_gate'] is None else (idle_frac < c['job_gate'])
        if vac >= 1 and cov >= 1.5 and gate and pop < c['pop_max']:
            n = min(vac, max(1, c['immig_pct'] * pop), c['immig_cap']); s.pop += n
            s.mint('S1', n * c['newcomer_purse'], 'newcomers'); s.stats['newcomer_mint'] += n * c['newcomer_purse']
        # remember purse levels for next day's income reading, then series
        for k in range(1, 6): setattr(s, 'last_S%d' % k, P['S%d' % k])
        coin = s.total()
        err = coin - (s.total0 + sum(s.minted.values()) - sum(s.sunk.values()))
        s.series.append(dict(day=d, pop=s.pop, beds=s.beds, built=s.built, chest=P['chest'], hearth=P['hearth'], tower=P['tower'],
                             bf=P['bf'], coin_head=sum(P['S%d' % k] for k in range(1, 6)) / max(1, s.pop), coin_funds=(P['chest'] + P['hearth'] + P['tower'] + P['bf']), coin_shops=P['shops'], coin_total=coin, wi=s.wi, loaf=Pr['loaf'], brick=Pr['brick'], bricks=B_tot,
                             cap_bricks=Wb / max(1e-9, chain + 1 / 80), funded_frac=B_tot / max(1, Wb / max(1e-9, chain + 1 / 80)),
                             idle=idle_frac, fee=fee, wb=wb, tower_done=s.tower_done, tier=s.tier, art=s.art_day is not None,
                             minted=sum(s.minted.values()), sunk=sum(s.sunk.values()), imp=i, payroll=prday, flow=nf,
                             clab=clab, cprog=s.cprog, cfund=P['castle'], croster=w_roster, csites=len(s.csites), gcov=(s.grain + s.stock_loaf) / max(1, 2 * pop), grain=s.grain, plots=s.plots, granaries=s.granaries, sm_b=sm_b, A1=A.get(1, 0), A2=A.get(2, 0), err=err, till_q=P['quarry'], till_y=P['yard'], till_b=P['bakery'],
                             till_s=P['sawpit'], S1=P['S1'] / max(1, cnt[0]), S2=P['S2'] / max(1, cnt[1]), shops=P['shops'], bz=s.bz))
        s.d += 1

    def run(s):
        for _ in range(s.c['days']): s.step()
        return s

if __name__ == '__main__':
    import sys, time
    t0 = time.time(); r = Sim(days=3650).run(); sr = r.series
    print('10 years in %.2fs' % (time.time() - t0))
    for y in (1, 2, 3, 5, 10):
        x = sr[min(len(sr) - 1, y * 365 - 1)]; print(y, {k: (round(v, 1) if isinstance(v, float) else v) for k, v in x.items() if k in ('pop', 'beds', 'built', 'chest', 'hearth', 'tower', 'coin_head', 'wi', 'loaf', 'brick', 'idle', 'funded_frac', 'tier', 'err')})
