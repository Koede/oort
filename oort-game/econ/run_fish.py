import sys, json, statistics as st
sys.path.insert(0,'.')
from econ_sim import *
BASE=dict(seasons_farm=True, yield_mult=3.0, granary_cap=12000, import_mult=1.2)
SC=[('SF0 fish off',dict(BASE)),('SF1 fish on',dict(BASE,fish_on=True)),('SF2 boats shut 10d Thawmere',dict(BASE,fish_on=True,fish_closure=(60,70))),('SF3 Quay forced day 150',dict(BASE,fish_on=True,fish_quay_force=150))]
SC+= [('SF1 tuned D',dict(BASE,fish_on=True,floor_scales=True,tower_floor=250,court_pop=300,sites_max_cap=12,idle_pay=.25,chest0=2000)),('SF0 tuned D',dict(BASE,floor_scales=True,tower_floor=250,court_pop=300,sites_max_cap=12,idle_pay=.25,chest0=2000))]
out={}
for nm,kw in SC:
    R=[]
    for sd in range(1,9):
        r=Sim(days=1100,seed=sd,**kw).run();s=r.series;fs=r.fstats
        crown=sum(x['flow'].get('S1>chest',0)+x['flow'].get('S2>chest',0)+x['flow'].get('S3>chest',0)+x['flow'].get('S4>chest',0)+x['flow'].get('S5>chest',0) for x in s if isinstance(x.get('flow'),dict)) if False else None
        R.append(dict(p365=s[364]['pop'],p730=s[729]['pop'],p1095=s[1095-1]['pop'],short=r.stats['short_days'],spring=fs['short_spring'],peak=max(x['loaf'] for x in s),chest=s[-1]['chest'],landed=fs['landed']/max(1,fs['days']),crew=fs['crew_max'],capd=fs['cap_days'],err=max(abs(x['err']) for x in s),imp=r.stats['import_cost'],built=s[-1]['built']))
    med=lambda k: round(st.median(x[k] for x in R),2)
    out[nm]={k:med(k) for k in R[0]}; out[nm]['err']=max(x['err'] for x in R)
    print(nm,out[nm],flush=True)
json.dump(out,open('out/fish-results.json','w'),indent=1)
