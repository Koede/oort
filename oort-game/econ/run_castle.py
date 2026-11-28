import sys, json, statistics as st
sys.path.insert(0,'.')
from econ_sim import *
T=dict(floor_scales=True, tower_floor=250, court_pop=300, sites_max_cap=12, idle_pay=.25, chest0=2000)
V=[('A base',{}),('A castle .35',dict(castle_on=True)),('A castle .20',dict(castle_on=True,castle_share=.20)),('A castle .50',dict(castle_on=True,castle_share=.50)),('A castle gate+100',dict(castle_on=True,castle_gate_shift=100)),
   ('D base',T),('D castle .35',dict(T,castle_on=True)),('D castle .20',dict(T,castle_on=True,castle_share=.20)),('D castle .50',dict(T,castle_on=True,castle_share=.50)),('D castle gate+100',dict(T,castle_on=True,castle_gate_shift=100)),('D castle roster full',dict(T,castle_on=True,castle_roster_cap=1.0))]
out={}
for nm,kw in V:
    R=[]
    for sd in (1,2,3,4,5):
        r=Sim(days=1500,seed=sd,**kw).run(); s=r.series
        cs,ce=r.cstart,r.cend
        win=[x for x in s[(cs or 0):(ce or 0)+30]] if cs else []
        R.append(dict(p730=s[730]['pop'],p1100=s[1100]['pop'],built=s[1499]['built'],cs=cs,ce=ce,rel=r.stats['relief_days'],
          chestmin=min((x['chest'] for x in win),default=None),err=max(abs(x['err']) for x in s)))
    m=lambda k:[x[k] for x in R if x[k] is not None]
    f=lambda k:round(st.mean(m(k))) if m(k) else None
    out[nm]=dict(p730=f('p730'),p1100=f('p1100'),built=f('built'),cs=f('cs'),ce=f('ce'),dur=(f('ce')-f('cs')) if m('ce') else None,rel=f('rel'),chestmin=f('chestmin'),err=max(x['err'] for x in R))
    print(nm,out[nm],flush=True)
json.dump(out,open('out/castle-results.json','w'),indent=1)
